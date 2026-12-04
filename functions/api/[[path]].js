// Europe Trip 2027 API: one shared trip document plus an expenses table, in Cloudflare D1.
// Every request must come through Cloudflare Access (the family sign-in gate).
import seed from '../../seed/trip.json';
import seedExpenses from '../../seed/expenses.json';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
const now = () => new Date().toISOString();

let ready = null;
async function init(db) {
  if (!ready) ready = (async () => {
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS docs (key TEXT PRIMARY KEY, json TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at TEXT, updated_by TEXT)'),
      db.prepare('CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, date TEXT, time TEXT, amount REAL, cur TEXT, usd REAL, rate REAL, cat TEXT, note TEXT, paid_with TEXT, who TEXT, city TEXT, created_by TEXT, created_at TEXT, updated_at TEXT, deleted INTEGER NOT NULL DEFAULT 0)')
    ]);
    const has = await db.prepare("SELECT key FROM docs WHERE key = 'trip'").first();
    if (!has) {
      const stmts = [db.prepare("INSERT INTO docs (key, json, version, updated_at, updated_by) VALUES ('trip', ?, 1, ?, 'setup')").bind(JSON.stringify(seed), now())];
      for (const e of seedExpenses) {
        stmts.push(db.prepare('INSERT OR IGNORE INTO expenses (id, date, time, amount, cur, usd, rate, cat, note, paid_with, who, city, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(e.id, e.date, e.time || '', e.amount, e.cur, e.usd, 1, e.cat, e.note, e.paidWith || '', e.who || '', e.city || '', 'setup', now(), now()));
      }
      await db.batch(stmts);
    }
  })().catch(err => { ready = null; throw err; });
  return ready;
}

// ---- Cloudflare Access sign-in check ----
let certs = { at: 0, keys: [] };
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
async function verifyAccess(request, env) {
  if (env.DEV_USER) return String(env.DEV_USER).toLowerCase(); // local testing only, never set in Cloudflare
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || !env.TEAM_DOMAIN || !env.POLICY_AUD) return null;
  const team = String(env.TEAM_DOMAIN).replace(/^https?:\/\//, '').replace(/\/$/, '');
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return null;
  const header = JSON.parse(new TextDecoder().decode(b64u(h)));
  if (Date.now() - certs.at > 3600e3 || !certs.keys.find(k => k.kid === header.kid)) {
    const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
    certs = { at: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = certs.keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) return null;
  const claims = JSON.parse(new TextDecoder().decode(b64u(p)));
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(env.POLICY_AUD)) return null;
  // The signing keys come from our own team domain, so a valid signature already proves the token is ours.
  // (The issuer name is not compared, so renaming the team domain doesn't lock everyone out.)
  if (!claims.exp || claims.exp * 1000 < Date.now()) return null;
  return String(claims.email || '').toLowerCase() || null;
}
const listOf = v => String(v || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
function person(email, env) {
  const editors = listOf(env.EDITORS);
  const names = {};
  listOf(env.NAMES).forEach(pair => { const [e, n] = pair.split('='); if (e && n) names[e.trim()] = n.trim(); });
  const name = names[email] ? names[email].replace(/^./, c => c.toUpperCase()) : email.split('@')[0];
  return { email, name, role: editors.includes(email) ? 'editor' : 'viewer' };
}

// ---- Exchange rates (dollars per 1 EUR / CHF), refreshed every 6 hours ----
async function rates(db) {
  const row = await db.prepare("SELECT json, updated_at FROM docs WHERE key = 'rates'").first();
  if (row && Date.now() - Date.parse(row.updated_at) < 6 * 3600e3) return JSON.parse(row.json);
  let r = null;
  try {
    const a = await (await fetch('https://api.frankfurter.app/latest?from=USD&to=EUR,CHF')).json();
    if (a && a.rates && a.rates.EUR && a.rates.CHF) r = { EUR: 1 / a.rates.EUR, CHF: 1 / a.rates.CHF, source: 'European Central Bank via Frankfurter', date: a.date };
  } catch (e) {}
  if (!r) try {
    const b = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
    if (b && b.rates && b.rates.EUR && b.rates.CHF) r = { EUR: 1 / b.rates.EUR, CHF: 1 / b.rates.CHF, source: 'open.er-api.com', date: (b.time_last_update_utc || '').slice(5, 16) };
  } catch (e) {}
  if (!r) return row ? JSON.parse(row.json) : { EUR: null, CHF: null };
  r.at = now();
  await db.prepare("INSERT INTO docs (key, json, version, updated_at, updated_by) VALUES ('rates', ?, 1, ?, 'rates') ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at").bind(JSON.stringify(r), r.at).run();
  return r;
}

const CURS = ['USD', 'EUR', 'CHF'];
const str = (v, n = 200) => String(v ?? '').slice(0, n);
function cleanExpense(b) {
  const amount = Number(b.amount);
  if (!isFinite(amount) || amount <= 0 || amount > 100000) throw new Error('Amount must be a number above zero.');
  const cur = CURS.includes(b.cur) ? b.cur : 'USD';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))) throw new Error('Date must look like 2027-03-08.');
  if (b.time && !/^\d{2}:\d{2}$/.test(String(b.time))) throw new Error('Time must look like 14:05.');
  return { amount, cur, date: b.date, time: str(b.time, 5), cat: str(b.cat, 60) || 'Other', note: str(b.note, 200), paidWith: str(b.paidWith, 40), who: str(b.who, 40), city: str(b.city, 60) };
}
const rowOut = r => ({ id: r.id, date: r.date, time: r.time, amount: r.amount, cur: r.cur, usd: r.usd, rate: r.rate, cat: r.cat, note: r.note, paidWith: r.paid_with, who: r.who, city: r.city, createdBy: r.created_by, updatedAt: r.updated_at });

export async function onRequest(ctx) {
  const { request, env, params } = ctx;
  if (!env.DB) return json({ error: 'The database is not connected yet. See the setup steps (D1 binding named DB).' }, 500);
  const email = await verifyAccess(request, env).catch(() => null);
  if (!email) return json({ error: 'Not signed in.' }, 401);
  const me = person(email, env);
  const db = env.DB;
  await init(db);
  const path = (params.path || []).join('/');
  const method = request.method;
  const mustEdit = () => { if (me.role !== 'editor') throw Object.assign(new Error('View only. Ask Jen or Charles to make this change.'), { status: 403 }); };

  try {
    if (path === 'state' && method === 'GET') {
      const t = await db.prepare("SELECT json, version, updated_at, updated_by FROM docs WHERE key = 'trip'").first();
      const ex = await db.prepare('SELECT * FROM expenses WHERE deleted = 0 ORDER BY date, time').all();
      return json({ me, trip: { data: JSON.parse(t.json), version: t.version, updatedAt: t.updated_at, updatedBy: t.updated_by }, expenses: ex.results.map(rowOut), rates: await rates(db), serverTime: now() });
    }
    if (path === 'rates' && method === 'GET') return json(await rates(db));

    if (path === 'trip' && method === 'PUT') {
      mustEdit();
      const b = await request.json();
      if (!b || typeof b.data !== 'object' || Array.isArray(b.data) || !Array.isArray(b.data.days) || !Array.isArray(b.data.stops)) return json({ error: 'That does not look like the trip data (it needs days and stops).' }, 400);
      const body = JSON.stringify(b.data);
      if (body.length > 900000) return json({ error: 'Trip data is too large.' }, 400);
      const cur = await db.prepare("SELECT version FROM docs WHERE key = 'trip'").first();
      if (Number(b.baseVersion) !== cur.version) {
        const t = await db.prepare("SELECT json, version, updated_at, updated_by FROM docs WHERE key = 'trip'").first();
        return json({ error: 'Someone else saved a change first.', conflict: true, trip: { data: JSON.parse(t.json), version: t.version, updatedAt: t.updated_at, updatedBy: t.updated_by } }, 409);
      }
      const data = b.data;
      data.changeLog = Array.isArray(data.changeLog) ? data.changeLog : [];
      data.changeLog.unshift({ at: now(), by: me.name, via: str(b.via, 20) || 'app', summary: str(b.summary, 200) || 'Updated the trip' });
      data.changeLog = data.changeLog.slice(0, 100);
      const res = await db.prepare("UPDATE docs SET json = ?, version = version + 1, updated_at = ?, updated_by = ? WHERE key = 'trip' AND version = ?").bind(JSON.stringify(data), now(), me.name, cur.version).run();
      if (!res.meta.changes) return json({ error: 'Someone else saved a change first.', conflict: true }, 409);
      return json({ ok: true, version: cur.version + 1, data });
    }

    const m = path.match(/^expenses(?:\/([A-Za-z0-9_-]{6,64}))?$/);
    if (m) {
      mustEdit();
      const id = m[1];
      if (method === 'DELETE' && id) {
        await db.prepare('UPDATE expenses SET deleted = 1, updated_at = ? WHERE id = ?').bind(now(), id).run();
        return json({ ok: true });
      }
      if ((method === 'POST' && !id) || (method === 'PUT' && id)) {
        const b = await request.json();
        const e = cleanExpense(b);
        const eid = id || (/^[A-Za-z0-9_-]{6,64}$/.test(String(b.id || '')) ? b.id : crypto.randomUUID());
        const old = await db.prepare('SELECT * FROM expenses WHERE id = ?').bind(eid).first();
        let rate = 1;
        if (e.cur !== 'USD') {
          if (old && old.cur === e.cur && old.rate) rate = old.rate;
          else { const r = await rates(db); rate = r[e.cur]; }
          if (!rate) return json({ error: 'Could not get today’s exchange rate. Try again in a minute.' }, 503);
        }
        const usd = Math.round(e.amount * rate * 100) / 100;
        await db.prepare(`INSERT INTO expenses (id, date, time, amount, cur, usd, rate, cat, note, paid_with, who, city, created_by, created_at, updated_at, deleted)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0)
          ON CONFLICT(id) DO UPDATE SET date=excluded.date, time=excluded.time, amount=excluded.amount, cur=excluded.cur, usd=excluded.usd, rate=excluded.rate, cat=excluded.cat, note=excluded.note, paid_with=excluded.paid_with, who=excluded.who, city=excluded.city, updated_at=excluded.updated_at`)
          .bind(eid, e.date, e.time, e.amount, e.cur, usd, rate, e.cat, e.note, e.paidWith, e.who, e.city, me.name, now(), now()).run();
        const row = await db.prepare('SELECT * FROM expenses WHERE id = ?').bind(eid).first();
        return json({ ok: true, expense: rowOut(row) });
      }
    }
    return json({ error: 'Not found.' }, 404);
  } catch (err) {
    return json({ error: err.message || 'Something went wrong.' }, err.status || 400);
  }
}
