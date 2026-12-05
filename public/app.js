// Europe Trip 2027 — family trip app. Plain JS, no build step.
{
// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const fmt = (s, o) => s ? pd(s).toLocaleDateString('en-US', o || {weekday:'short', month:'short', day:'numeric'}) : 'Date not set';
const short = s => fmt(s, {month:'short', day:'numeric'});
const t12 = t => { const s = String(t || ''); if (!/^\d{1,2}:\d{2}$/.test(s)) return s; const [h, m] = s.split(':').map(Number); return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
const when = e => short(e.date) + (e.time ? ', ' + t12(e.time) : '');
const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const clock = tz => { try { return new Intl.DateTimeFormat('en-US', {hour:'numeric', minute:'2-digit', timeZone: tz}).format(new Date()); } catch (e) { return ''; } };
const money = n => { const v = Math.round(Number(n) * 100) / 100; return '$' + v.toLocaleString('en-US', {minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2}); };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, '');
const clone = o => JSON.parse(JSON.stringify(o));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const SS = { get(k, d) { try { const v = sessionStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

const ICON = {
  today:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  trip:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  tickets:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  money:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2"/>',
  more:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  pin:'<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  chev:'<path d="M9 6l6 6-6 6"/>', back:'<path d="M15 6l-6 6 6 6"/>',
  plane:'<path d="M2 16l20-6-20-6 4 6zM6 10h8"/>', walk:'<circle cx="13" cy="4" r="1.5"/><path d="M10 21l2-6 3 3v3M9 12l3-4 3 3 3 1M12 8l-2 5"/>',
  taxi:'<path d="M5 17h14v-5l-2-5H7l-2 5zM5 12h14M7 20v-3M17 20v-3"/>', home:'<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
  train:'<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l-2 2M15 20l2 2"/>', bus:'<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 20v-3M16 20v-3"/>', other:'<circle cx="12" cy="12" r="3"/>'
};
const svg = (k, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k] || ICON.other}</svg>`;
const TAGS = [['var(--skys)','var(--skyi)'],['var(--lavs)','var(--lavi)'],['var(--roses)','var(--rosei)']];
const PAL = ['var(--lav)','var(--rose)','var(--sky)'];
const STEPBG = {plane:'var(--sky)', walk:'var(--lavs)', taxi:'var(--rose)', home:'var(--lav)', train:'var(--sky)', bus:'var(--skys)', other:'var(--lavs)'};
const STATUS = {booked:['Booked','ok'], to_book:['To book','todo'], not_yet:['Not on sale yet','wait']};
const COUNTRY = {FR:'France', CH:'Schweiz', IT:'Italia'};
const LANGNAME = {FR:'French', CH:'German', IT:'Italian'};
const PHRASE = {FR:'Pouvez-vous nous emmener à cette adresse, s’il vous plaît ?', CH:'Bitte bringen Sie uns zu dieser Adresse.', IT:'Può portarci a questo indirizzo, per favore?', US:'Please take us to this address.'};
const VEGAN = {
  FR:[['Je suis végane.','I’m vegan.'],['Sans lait, œufs ni viande, s’il vous plaît.','No milk, eggs or meat, please.'],['Il y a du beurre ou du fromage ?','Is there butter or cheese in it?']],
  DE:[['Ich esse vegan.','I eat vegan.'],['Ohne Milch, Eier oder Fleisch, bitte.','No milk, eggs or meat, please.'],['Ist da Butter oder Käse drin?','Is there butter or cheese in it?']],
  IT:[['Sono vegana.','I’m vegan.'],['Senza latte, uova o carne, per favore.','No milk, eggs or meat, please.'],['C’è burro o formaggio?','Is there butter or cheese in it?']]
};
const CATS = ['Food','Drinks and snacks','Groceries','Souvenirs','Taxi, metro or bus','Trains and flights','Tickets and tours','Lodging','Tips and fees'];
const PAID = ['Venture','Reserve','Amex Gold','Cash'];
const SPENDERS = ['Jen','Charles'];

// ---------- state ----------
let S = LS.get('cache:state', null);            // last server state {me, trip, expenses, rates}
let lastSync = LS.get('cache:at', 0);
let netState = 'ok';                              // ok | offline | signin | error
let outbox = LS.get('outbox', []);               // queued changes made offline
const ui = { day: null, planB: {}, openRow: null, openStop: null, lang: 'FR', reveal: false, editing: false,
  form: { amount: '', cur: 'EUR', cat: 'Food', other: '', paid: 'Venture', who: '' }, suppressClick: false };
const D = () => S && S.trip ? S.trip.data : null;
const canEdit = () => !!(S && S.me && S.me.role === 'editor');
const saveOutbox = () => LS.set('outbox', outbox);
const today = () => ymd(new Date());

// ---------- server ----------
async function api(path, opts = {}) {
  let r;
  try { r = await fetch('/api/' + path, { credentials: 'same-origin', headers: { 'content-type': 'application/json' }, redirect: 'follow', ...opts }); }
  catch (e) { throw Object.assign(new Error('network'), { net: true }); }
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('json')) throw Object.assign(new Error('signin'), { signin: true });
  const b = await r.json();
  if (r.status === 401) throw Object.assign(new Error('signin'), { signin: true });
  if (!r.ok) throw Object.assign(new Error(b.error || 'Something went wrong'), { status: r.status, body: b });
  return b;
}

function applyOps(data, ops) {
  for (const o of ops) {
    const parent = o.p.slice(0, -1).reduce((a, k) => a == null ? a : a[k], data);
    const key = o.p[o.p.length - 1];
    if (parent == null) continue;
    if (o.t === 'set') parent[key] = o.v;
    else if (o.t === 'ins') { if (!Array.isArray(parent[key])) parent[key] = []; parent[key].splice(Math.min(o.i, parent[key].length), 0, o.v); }
    else if (o.t === 'del') { if (Array.isArray(parent[key])) parent[key].splice(o.i, 1); }
  }
  return data;
}

let flushing = false;
async function flush() {
  if (flushing || !outbox.length) return;
  flushing = true;
  try {
    while (outbox.length) {
      const job = outbox[0];
      try {
        if (job.kind === 'trip') {
          let attempt = 0;
          for (;;) {
            const fresh = await api('state');
            S = fresh;
            const data = applyOps(clone(fresh.trip.data), job.ops);
            try { const r = await api('trip', { method: 'PUT', body: JSON.stringify({ data, baseVersion: fresh.trip.version, summary: job.summary, via: 'app' }) }); S.trip.data = r.data; S.trip.version = r.version; break; }
            catch (e) { if (e.status === 409 && attempt++ < 2) continue; throw e; }
          }
        } else if (job.kind === 'exp') {
          if (job.op === 'delete') await api('expenses/' + job.id, { method: 'DELETE' });
          else await api('expenses/' + job.id, { method: 'PUT', body: JSON.stringify(job.body) });
        }
        outbox.shift(); saveOutbox();
      } catch (e) {
        if (e.net || e.signin) { netState = e.signin ? 'signin' : 'offline'; break; }
        toast('Could not save: ' + e.message);
        outbox.shift(); saveOutbox();
      }
    }
  } finally { flushing = false; }
}

async function sync(quiet) {
  await flush();
  try {
    const s = await api('state');
    S = s; LS.set('cache:state', s); lastSync = Date.now(); LS.set('cache:at', lastSync); netState = 'ok';
  } catch (e) { netState = e.signin ? 'signin' : (e.net ? 'offline' : 'error'); }
  if (!quiet) render();
}

// The view shows server data plus anything still waiting to be sent.
function viewData() {
  const base = D();
  if (!base) return null;
  const jobs = outbox.filter(j => j.kind === 'trip');
  return jobs.length ? jobs.reduce((d, j) => applyOps(d, j.ops), clone(base)) : base;
}
function viewExpenses() {
  const list = (S && S.expenses ? S.expenses : []).map(e => ({ ...e }));
  for (const j of outbox.filter(j => j.kind === 'exp')) {
    const i = list.findIndex(e => e.id === j.id);
    if (j.op === 'delete') { if (i >= 0) list.splice(i, 1); continue; }
    const r = (S && S.rates) || {};
    const rate = j.body.cur === 'USD' ? 1 : (r[j.body.cur] || null);
    const e = { ...j.body, id: j.id, usd: rate ? Math.round(j.body.amount * rate * 100) / 100 : null, pending: true };
    if (i >= 0) list[i] = e; else list.push(e);
  }
  return list;
}

function editTrip(ops, summary) {
  outbox.push({ kind: 'trip', ops, summary }); saveOutbox();
  render(); sync(true).then(() => { render(); if (netState === 'offline') toast('Saved on this phone. It will sync when you have signal.'); });
}
function saveExpense(id, body, isDelete) {
  outbox.push(isDelete ? { kind: 'exp', op: 'delete', id } : { kind: 'exp', op: 'put', id, body }); saveOutbox();
  render(); sync(true).then(() => render());
}

// ---------- surprises ----------
const FX = (() => {
  const layer = () => $('#fx');
  const add = (html, style, anim, ms) => { const el = document.createElement('div'); el.innerHTML = html; el.setAttribute('style', style + `;animation:${anim}`); layer().appendChild(el); setTimeout(() => el.remove(), ms + 200); return el; };
  const rand = (a, b) => a + Math.random() * (b - a);
  const skier = `<svg width="90" height="80" viewBox="0 0 90 80"><path d="M6 66 L84 74" stroke="#5B47A8" stroke-width="4" stroke-linecap="round"/><path d="M10 58 L80 66" stroke="#2E2A4A" stroke-width="3" stroke-linecap="round" opacity=".4"/><circle cx="46" cy="14" r="8" fill="#F7B7B2"/><path d="M38 12 q8 -10 16 0" fill="#B9DAF5"/><path d="M46 22 L44 44 L34 62 M44 44 L56 60" stroke="#2E2A4A" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M46 28 L30 38 M46 28 L62 34" stroke="#2E2A4A" stroke-width="4" stroke-linecap="round"/><path d="M28 30 L20 64 M64 28 L70 62" stroke="#5B47A8" stroke-width="2"/><path d="M40 22 h14 l-2 6 h-10z" fill="#F7B7B2"/></svg>`;
  const plane = `<svg width="120" height="60" viewBox="0 0 120 60"><path d="M10 32 Q60 22 110 30 Q116 32 110 34 Q60 42 10 36z" fill="#FFFFFF" stroke="#2E2A4A" stroke-width="2"/><path d="M52 31 L34 8 L44 8 L72 30z M52 35 L38 54 L48 54 L72 35z" fill="#CDBEF2" stroke="#2E2A4A" stroke-width="2"/><path d="M14 32 L6 18 L16 18 L24 31z" fill="#F7B7B2" stroke="#2E2A4A" stroke-width="2"/><circle cx="96" cy="31" r="2" fill="#2E2A4A"/><circle cx="88" cy="31" r="2" fill="#2E2A4A"/><circle cx="80" cy="31" r="2" fill="#2E2A4A"/></svg>`;
  const tix = c => `<svg width="46" height="26" viewBox="0 0 46 26"><path d="M2 2h42v7a4 4 0 0 0 0 8v7H2v-7a4 4 0 0 0 0-8z" fill="${c}" stroke="#2E2A4A" stroke-width="1.5"/><path d="M30 3v20" stroke="#2E2A4A" stroke-dasharray="2 2"/></svg>`;
  const train = `<svg width="260" height="70" viewBox="0 0 260 70"><g stroke="#2E2A4A" stroke-width="2"><path d="M10 54 h236" /><rect x="170" y="14" width="80" height="36" rx="12" fill="#F7B7B2"/><rect x="90" y="18" width="74" height="32" rx="6" fill="#CDBEF2"/><rect x="12" y="18" width="74" height="32" rx="6" fill="#B9DAF5"/></g><g fill="#FFFFFF"><rect x="186" y="22" width="16" height="12" rx="2"/><rect x="208" y="22" width="16" height="12" rx="2"/><rect x="100" y="25" width="14" height="10" rx="2"/><rect x="122" y="25" width="14" height="10" rx="2"/><rect x="22" y="25" width="14" height="10" rx="2"/><rect x="44" y="25" width="14" height="10" rx="2"/></g><g fill="#2E2A4A"><circle cx="190" cy="54" r="6"/><circle cx="232" cy="54" r="6"/><circle cx="108" cy="54" r="5"/><circle cx="146" cy="54" r="5"/><circle cx="30" cy="54" r="5"/><circle cx="68" cy="54" r="5"/></g></svg>`;
  const boat = `<svg width="170" height="70" viewBox="0 0 170 70"><path d="M8 40 h150 l-14 18 h-122z" fill="#FFFFFF" stroke="#2E2A4A" stroke-width="2"/><rect x="40" y="24" width="80" height="16" rx="4" fill="#B9DAF5" stroke="#2E2A4A" stroke-width="2"/><g fill="#FFFFFF" stroke="#2E2A4A"><rect x="48" y="28" width="12" height="8" rx="2"/><rect x="66" y="28" width="12" height="8" rx="2"/><rect x="84" y="28" width="12" height="8" rx="2"/><rect x="102" y="28" width="12" height="8" rx="2"/></g><path d="M0 64 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#5B47A8" stroke-width="2" fill="none"/></svg>`;
  const gondola = `<svg width="200" height="90" viewBox="0 0 200 90"><path d="M6 56 Q100 78 194 50 Q180 70 100 72 Q30 72 6 56z" fill="#2E2A4A"/><path d="M186 52 q10 -10 6 -22" stroke="#2E2A4A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="138" cy="18" r="6" fill="#F7B7B2"/><path d="M132 14 h12 l-2 -4 h-8z" fill="#FFFFFF" stroke="#2E2A4A"/><path d="M138 24 v22" stroke="#2E2A4A" stroke-width="5"/><g stroke="#A83C35" stroke-width="2"><path d="M134 28 h8M134 33 h8M134 38 h8"/></g><path d="M138 30 L120 74" stroke="#5B47A8" stroke-width="3"/><path d="M0 84 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" stroke="#B9DAF5" stroke-width="3" fill="none"/></svg>`;
  const star = c => `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${c}"/></svg>`;
  const flake = `<svg width="18" height="18" viewBox="0 0 24 24" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" style="filter:drop-shadow(0 0 1px #8fa9c9)"><path d="M12 2v20M3 7l18 10M3 17L21 7"/></svg>`;
  const coin = c => `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="#F4D58D" stroke="#B8902F" stroke-width="2"/><text x="17" y="23" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="800" font-size="16" fill="#8A6A1E">${c}</text></svg>`;
  const drop = `<svg width="8" height="18" viewBox="0 0 8 18"><path d="M4 0 C4 6 8 10 8 13 a4 4 0 0 1 -8 0 C0 10 4 6 4 0z" fill="#8DB8E8"/></svg>`;
  const umbrella = `<svg width="120" height="120" viewBox="0 0 120 120"><path d="M10 60 Q60 0 110 60 Q97 50 85 60 Q72 50 60 60 Q48 50 35 60 Q23 50 10 60z" fill="#F7B7B2" stroke="#2E2A4A" stroke-width="2"/><path d="M60 60 v42 q0 10 -10 8" stroke="#2E2A4A" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  const bag = `<svg width="110" height="120" viewBox="0 0 110 120"><path d="M14 38 h82 l-6 76 h-70z" fill="#CDBEF2" stroke="#2E2A4A" stroke-width="2"/><path d="M36 38 v-10 a19 19 0 0 1 38 0 v10" stroke="#2E2A4A" stroke-width="4" fill="none"/><path d="M40 70 l15 -12 15 12 -15 22z" fill="#F7B7B2"/></svg>`;
  const confettiBit = c => `<div style="width:9px;height:14px;border-radius:2px;background:${c}"></div>`;
  const colors = ['#CDBEF2','#F7B7B2','#B9DAF5','#F4D58D','#9FD9B4'];
  const rain = (n, html, dur) => { for (let i = 0; i < n; i++) add(html(i), `left:${rand(0, 96)}vw;top:0;--spin:${rand(-540, 540)}deg`, `fx-fall ${dur + rand(-0.6, 0.8)}s ${rand(0, 0.9)}s cubic-bezier(.3,.1,.6,1) both`, (dur + 2) * 1000); };
  // Themed sprites for the places on the trip.
  const eiffel = `<svg width="130" height="250" viewBox="0 0 130 250"><g fill="none" stroke="#4E3F8F" stroke-width="5" stroke-linejoin="round"><path d="M65 8 L58 60 L46 120 L24 248 M65 8 L72 60 L84 120 L106 248"/><path d="M52 92 h26 M40 150 h50 M30 205 h70"/><path d="M42 248 q23 -46 46 0"/><path d="M58 60 h14"/></g><path d="M58 60 l14 60 M72 60 l-14 60 M46 120 l38 85 M84 120 l-38 85" stroke="#CDBEF2" stroke-width="2"/><circle cx="65" cy="6" r="4" fill="#F4D58D"/></svg>`;
  const book = c => `<svg width="48" height="34" viewBox="0 0 48 34"><path d="M24 6 Q14 0 3 3 V30 Q14 27 24 32 Q34 27 45 30 V3 Q34 0 24 6z" fill="${c}" stroke="#2E2A4A" stroke-width="2"/><path d="M24 6 V32" stroke="#2E2A4A" stroke-width="2"/><path d="M8 10 h10 M8 16 h10 M30 10 h10 M30 16 h10" stroke="#FFFFFF" stroke-width="2"/></svg>`;
  const splat = c => `<svg width="60" height="60" viewBox="0 0 60 60"><path d="M30 6 C38 6 40 16 48 14 C56 12 56 26 50 30 C58 36 50 48 42 44 C40 54 26 56 24 46 C14 52 6 42 12 34 C4 28 8 16 18 18 C18 10 24 6 30 6z" fill="${c}"/></svg>`;
  const pigeon = `<svg width="64" height="40" viewBox="0 0 64 40"><path d="M6 24 Q20 10 40 18 Q52 14 58 20 Q50 24 44 24 Q36 36 14 32z" fill="#A7AEC2" stroke="#2E2A4A" stroke-width="1.5"/><path d="M24 20 Q30 0 44 4 Q38 14 34 20z" fill="#C9CEDB" stroke="#2E2A4A" stroke-width="1.5"/><circle cx="52" cy="19" r="1.6" fill="#2E2A4A"/><path d="M58 20 l5 1 -5 2z" fill="#E8A86B"/></svg>`;
  const note = c => `<svg width="30" height="40" viewBox="0 0 30 40"><path d="M12 4 L28 0 V26" stroke="${c}" stroke-width="3" fill="none"/><path d="M12 4 V32" stroke="${c}" stroke-width="3"/><ellipse cx="7" cy="32" rx="7" ry="5" fill="${c}"/><ellipse cx="23" cy="26" rx="7" ry="5" fill="${c}"/></svg>`;
  const fruit = c => `<svg width="34" height="38" viewBox="0 0 34 38"><circle cx="17" cy="22" r="14" fill="${c}" stroke="#2E2A4A" stroke-width="1.5"/><path d="M17 8 q6 -8 12 -4 q-6 6 -12 4z" fill="#5FA16B"/></svg>`;
  const grapes = `<svg width="34" height="44" viewBox="0 0 34 44"><g fill="#8A5FB5" stroke="#2E2A4A" stroke-width="1"><circle cx="10" cy="14" r="6"/><circle cx="22" cy="14" r="6"/><circle cx="16" cy="24" r="6"/><circle cx="6" cy="24" r="5"/><circle cx="26" cy="24" r="5"/><circle cx="16" cy="34" r="6"/></g><path d="M16 8 q2 -6 8 -6" stroke="#5FA16B" stroke-width="3" fill="none"/></svg>`;
  const croissant = `<svg width="56" height="34" viewBox="0 0 56 34"><path d="M4 26 Q10 4 28 4 Q46 4 52 26 Q42 20 36 30 Q28 22 20 30 Q14 20 4 26z" fill="#E7B66A" stroke="#9A6A2A" stroke-width="2"/><path d="M20 30 Q22 14 28 8 M36 30 Q34 14 28 8" stroke="#9A6A2A" stroke-width="1.5" fill="none"/></svg>`;
  const pizza = `<svg width="44" height="48" viewBox="0 0 44 48"><path d="M4 6 Q22 -2 40 6 L22 46z" fill="#F4D58D" stroke="#B8902F" stroke-width="2"/><path d="M4 6 Q22 -2 40 6 L38 10 Q22 3 6 10z" fill="#D9A55B"/><circle cx="16" cy="16" r="4" fill="#D9534F"/><circle cx="27" cy="20" r="4" fill="#D9534F"/><circle cx="21" cy="30" r="3.5" fill="#D9534F"/></svg>`;
  const gelato = c => `<svg width="34" height="54" viewBox="0 0 34 54"><path d="M6 22 L17 52 L28 22z" fill="#E7B66A" stroke="#9A6A2A" stroke-width="2"/><path d="M8 24 l18 8 M10 32 l14 -8" stroke="#9A6A2A" stroke-width="1"/><circle cx="17" cy="15" r="12" fill="${c}" stroke="#2E2A4A" stroke-width="1.5"/></svg>`;
  const pasta = `<svg width="54" height="40" viewBox="0 0 54 40"><path d="M4 18 h46 q-2 20 -23 20 q-21 0 -23 -20z" fill="#FFFFFF" stroke="#2E2A4A" stroke-width="2"/><path d="M10 18 q6 -12 12 -2 q6 -12 12 -2 q6 -12 10 0" stroke="#E7B66A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="20" cy="12" r="3" fill="#D9534F"/><circle cx="34" cy="13" r="3" fill="#D9534F"/></svg>`;
  const cheese = `<svg width="54" height="38" viewBox="0 0 54 38"><path d="M4 30 L50 30 L50 14 L4 30z M4 30 V36 H50 V30" fill="#F4D58D" stroke="#B8902F" stroke-width="2"/><circle cx="34" cy="22" r="3" fill="#E0B84F"/><circle cx="42" cy="26" r="2" fill="#E0B84F"/></svg>`;
  const skull = `<svg width="110" height="120" viewBox="0 0 110 120"><path d="M55 10 C25 10 14 34 18 58 C20 70 30 74 32 84 H78 C80 74 90 70 92 58 C96 34 85 10 55 10z" fill="#F7F4EA" stroke="#2E2A4A" stroke-width="2.5"/><ellipse cx="40" cy="56" rx="10" ry="12" fill="#2E2A4A"/><ellipse cx="70" cy="56" rx="10" ry="12" fill="#2E2A4A"/><circle cx="43" cy="53" r="3" fill="#FFFFFF"/><circle cx="73" cy="53" r="3" fill="#FFFFFF"/><path d="M50 72 l5 -8 5 8z" fill="#2E2A4A"/><path d="M38 84 v12 h34 v-12 M47 84 v12 M55 84 v12 M63 84 v12" stroke="#2E2A4A" stroke-width="2.5" fill="#F7F4EA"/><path d="M80 40 q8 -6 14 2" stroke="#F7B7B2" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  const crown = `<svg width="120" height="90" viewBox="0 0 120 90"><path d="M10 76 L14 22 L38 48 L60 10 L82 48 L106 22 L110 76z" fill="#F4D58D" stroke="#B8902F" stroke-width="3" stroke-linejoin="round"/><rect x="10" y="70" width="100" height="12" rx="3" fill="#E0B84F" stroke="#B8902F" stroke-width="2"/><circle cx="60" cy="56" r="7" fill="#CDBEF2"/><circle cx="34" cy="60" r="5" fill="#F7B7B2"/><circle cx="86" cy="60" r="5" fill="#B9DAF5"/></svg>`;
  const bell = `<svg width="100" height="110" viewBox="0 0 100 110"><path d="M50 8 C30 8 24 28 24 48 C24 66 16 74 10 82 H90 C84 74 76 66 76 48 C76 28 70 8 50 8z" fill="#E0B84F" stroke="#8A6A1E" stroke-width="3"/><circle cx="50" cy="92" r="9" fill="#8A6A1E"/><path d="M14 30 q-8 10 0 20 M86 30 q8 10 0 20" stroke="#CDBEF2" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  const helmet = `<svg width="110" height="110" viewBox="0 0 110 110"><path d="M20 70 C20 36 36 22 55 22 C74 22 90 36 90 70 L80 70 L80 96 L66 96 L66 70 L44 70 L44 96 L30 96 L30 70z" fill="#E0B84F" stroke="#8A6A1E" stroke-width="3" stroke-linejoin="round"/><path d="M30 26 Q55 -4 80 26 Q55 12 30 26z" fill="#D9534F" stroke="#8A1E1E" stroke-width="2"/><path d="M55 22 V70" stroke="#8A6A1E" stroke-width="3"/></svg>`;
  const houses = `<svg width="320" height="120" viewBox="0 0 320 120"><g stroke="#2E2A4A" stroke-width="2">${['#F7B7B2','#F4D58D','#B9DAF5','#9FD9B4','#CDBEF2','#F2A65A','#8DB8E8'].map((c, i) => `<path d="M${i * 46} 120 V${40 + (i % 3) * 12} L${i * 46 + 23} ${22 + (i % 3) * 12} L${i * 46 + 46} ${40 + (i % 3) * 12} V120z" fill="${c}"/><rect x="${i * 46 + 16}" y="${74 + (i % 2) * 6}" width="14" height="18" fill="#FFFFFF"/>`).join('')}</g></svg>`;
  const castle = `<svg width="140" height="120" viewBox="0 0 140 120"><g fill="#CDBEF2" stroke="#2E2A4A" stroke-width="2.5"><path d="M10 118 V40 h10 v-10 h10 v10 h10 v-10 h10 v10 h10 V118z"/><path d="M60 118 V60 h20 V118z"/><path d="M80 118 V40 h10 v-10 h10 v10 h10 v-10 h10 v10 h10 V118z"/></g><path d="M64 118 V92 a6 6 0 0 1 12 0 V118z" fill="#2E2A4A"/><path d="M35 30 V6 l18 6 -18 6" fill="#F7B7B2" stroke="#2E2A4A" stroke-width="2"/></svg>`;
  const sled = `<svg width="100" height="70" viewBox="0 0 100 70"><path d="M8 50 H82 Q94 50 94 40" stroke="#5B47A8" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="16" y="36" width="60" height="10" rx="3" fill="#F7B7B2" stroke="#2E2A4A" stroke-width="2"/><circle cx="44" cy="16" r="8" fill="#F7B7B2"/><path d="M36 14 q8 -10 16 0" fill="#B9DAF5"/><path d="M44 24 v12 M44 28 l14 6" stroke="#2E2A4A" stroke-width="5" stroke-linecap="round"/></svg>`;
  const bulb = c => `<svg width="30" height="39" viewBox="0 0 20 26"><rect x="6" y="0" width="8" height="6" rx="1" fill="#2E2A4A"/><circle cx="10" cy="15" r="9" fill="${c}" style="filter:drop-shadow(0 0 6px ${c})"/></svg>`;
  const beam = `<svg width="260" height="420" viewBox="0 0 260 420"><defs><linearGradient id="fxbeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4C2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF4C2" stop-opacity="0"/></linearGradient></defs><path d="M100 0 H160 L250 420 H10z" fill="url(#fxbeam)"/><circle cx="130" cy="8" r="26" fill="#FFF4C2"/></svg>`;
  const heart = c => `<svg width="30" height="28" viewBox="0 0 30 28"><path d="M15 26 C4 18 0 12 0 7 A7 7 0 0 1 15 5 A7 7 0 0 1 30 7 C30 12 26 18 15 26z" fill="${c}"/></svg>`;
  const rise = (n, html, dur, spread = [4, 92]) => { for (let i = 0; i < n; i++) add(html(i), `left:${rand(spread[0], spread[1])}vw;top:100vh`, `fx-rise ${dur + rand(-0.5, 0.8)}s ${rand(0, 1)}s ease-out both`, (dur + 2) * 1000); };
  const twinkleAt = (n, html, box) => { for (let i = 0; i < n; i++) add(html(i), `left:${rand(box[0], box[1])}vw;top:${rand(box[2], box[3])}vh`, `fx-twinkle 1.5s ${rand(0, 1.3)}s ease-in-out both`, 3000); };
  const gold = ['#F4D58D','#FFFFFF','#E0B84F'];
  const effects = {
    ski() { add(skier, 'left:0;top:0', 'fx-ski 2.6s ease-in both', 2600); for (let i = 0; i < 8; i++) { const x = 10 + i * 11, y = 8 + i * 10; add('<div style="width:26px;height:26px;border-radius:50%;background:#FFFFFF;box-shadow:0 0 0 1px #d9e4f2"></div>', `left:${x}vw;top:${y}vh`, `fx-puff .9s ${0.25 + i * 0.27}s ease-out both`, 3600); } },
    tickets() { add(plane, 'left:0;top:14vh', 'fx-across-bob 2.8s ease-in-out both', 2800); rain(12, i => tix(colors[i % 3]), 3.2); },
    train() { add(train, 'left:0;bottom:16vh', 'fx-across 2.6s cubic-bezier(.45,0,.55,1) both', 2600); },
    boat() { add(boat, 'left:0;bottom:15vh', 'fx-across-bob 4.2s linear both', 4200); },
    gondola() { add(gondola, 'left:0;bottom:14vh', 'fx-across-bob 4.6s linear both', 4600); },
    stars() { for (let i = 0; i < 22; i++) add(star(['#F4D58D','#CDBEF2','#FFFFFF','#B9DAF5'][i % 4]), `left:${rand(4, 92)}vw;top:${rand(6, 80)}vh`, `fx-twinkle 1.6s ${rand(0, 1.4)}s ease-in-out both`, 3200); },
    snow() { rain(30, () => flake, 4.2); },
    coins() { rain(14, i => coin(['€','$','₣'][i % 3]), 2.6); },
    bag() { add(bag, 'left:50%;top:28vh', 'fx-pop 2.2s ease-out both', 2200); },
    rain() { add(umbrella, 'left:50%;top:30vh', 'fx-pop 2.4s ease-out both', 2400); rain(40, () => drop, 1.6); },
    confetti() { rain(46, i => confettiBit(colors[i % colors.length]), 2.8); },
    sled() { add(sled, 'left:0;top:0', 'fx-ski 2.4s ease-in both', 2400); },
    eiffel() { add(eiffel, 'left:50%;bottom:0', 'fx-up 3.2s ease-in-out both', 3200); twinkleAt(18, i => star(gold[i % 3]), [25, 72, 20, 70]); },
    books() { rise(10, i => book(colors[i % colors.length]), 3.2); },
    paint() { twinkleAt(16, i => splat(colors[i % colors.length]), [2, 86, 8, 82]); },
    pigeons() { for (let i = 0; i < 7; i++) add(pigeon, `left:0;top:${rand(10, 70)}vh`, `fx-across-bob ${rand(2.4, 3.6)}s ${rand(0, 0.9)}s ease-in-out both`, 4800); },
    notes() { rise(14, i => note(['#5B47A8','#A83C35','#234C75'][i % 3]), 3.4); },
    market() { rain(16, i => fruit(['#F2A65A','#D9534F','#9FD9B4','#F4D58D'][i % 4]), 2.6); },
    grapes() { rain(12, () => grapes, 2.6); },
    croissant() { rain(12, () => croissant, 2.8); },
    pizza() { rain(12, () => pizza, 2.8); },
    gelato() { rain(12, i => gelato(['#F7B7B2','#9FD9B4','#F4D58D','#CDBEF2'][i % 4]), 2.8); },
    pasta() { rain(12, () => pasta, 2.8); },
    cheese() { rain(12, () => cheese, 2.8); },
    catacombs() { add(skull, 'left:50%;top:26vh', 'fx-pop 2.4s ease-out both', 2400); twinkleAt(8, () => '<div style="width:10px;height:16px;border-radius:50% 50% 40% 40%;background:#F4D58D;box-shadow:0 0 12px #F4D58D"></div>', [10, 85, 55, 85]); },
    versailles() { add(crown, 'left:50%;top:24vh', 'fx-pop 2.4s ease-out both', 2400); twinkleAt(20, i => star(gold[i % 3]), [6, 90, 8, 80]); },
    bells() { add(bell, 'left:50%;top:24vh', 'fx-pop 2.4s ease-out both', 2400); rise(8, i => note(['#5B47A8','#E0B84F'][i % 2]), 2.8, [20, 75]); },
    colosseum() { add(helmet, 'left:50%;top:24vh', 'fx-pop 2.4s ease-out both', 2400); rain(24, i => confettiBit(['#9FD9B4','#5FA16B','#E0B84F'][i % 3]), 2.6); },
    trevi() { rise(10, i => coin(['€','€','$'][i % 3]), 2.4, [30, 65]); rain(36, () => drop, 1.8); },
    pantheon() { add(beam, 'left:50%;top:0', 'fx-pop 2.8s ease-out both', 2800); },
    burano() { add(houses, 'left:50%;bottom:0', 'fx-up 3s ease-in-out both', 3000); },
    castle() { add(castle, 'left:50%;top:26vh', 'fx-pop 2.4s ease-out both', 2400); },
    lights() { for (let i = 0; i < 12; i++) add(bulb(colors[i % colors.length]), `left:${4 + i * 8}vw;top:${8 + Math.sin(i / 1.9) * 5}vh`, `fx-twinkle 2.2s ${i * 0.08}s ease-in-out both`, 3200); },
    hearts() { rise(14, i => heart(['#F7B7B2','#A83C35','#CDBEF2'][i % 3]), 3); }
  };
  // A little surprise every so often, never back to back.
  function maybe(kind, chance = 0.35) {
    if (!effects[kind] || !LS.get('fx:on', true)) return;
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    const last = LS.get('fx:last', 0);
    // Fires most of the time, but never twice within 30 seconds, so it stays a surprise.
    if (Date.now() - last < 30000 || Math.random() > Math.min(0.85, chance * 1.9)) return;
    LS.set('fx:last', Date.now());
    effects[kind]();
  }
  return { maybe, effects };
})();
window.tripFx = FX.effects; // lets the family (or a test) play one on demand
function fxForText(t) {
  t = String(t || '').toLowerCase();
  const map = [
    [/sled/, 'sled'], [/\bski/, 'ski'], [/velaris|acotar|starlight/, 'stars'], [/matterhorn|gornergrat|glacier/, 'snow'],
    [/eiffel/, 'eiffel'], [/catacomb/, 'catacombs'], [/versailles/, 'versailles'], [/library|bnf|oval room|ambrosiana|angelica/, 'books'],
    [/montmartre|brera|sistine|vatican|art museum|painting/, 'paint'], [/provins|castle|castel/, 'castle'],
    [/notre-dame|notre dame|duomo|basilica|cathedral|st\.? peter/, 'bells'], [/colosseum|forum|gladiator|arena di|caracalla/, 'colosseum'],
    [/arena|opera|concert/, 'notes'], [/trevi|fountain/, 'trevi'], [/pantheon/, 'pantheon'], [/burano/, 'burano'],
    [/gondola|rialto/, 'gondola'], [/seine|cruise|vaporetto|boat|canal/, 'boat'], [/navigli|trastevere/, 'lights'],
    [/st\.? mark|san marco|piazza navona|square/, 'pigeons'], [/erbe|market/, 'market'], [/wine|valpolicella|amarone/, 'grapes'],
    [/juliet/, 'hearts'], [/galleria|shopping|souvenir/, 'bag'], [/pasta/, 'pasta'], [/gelato/, 'gelato'], [/pizza/, 'pizza'],
    [/croissant|bakery|boulangerie/, 'croissant'], [/fondue|cheese|raclette/, 'cheese'],
    [/train|gare|station/, 'train'], [/flight|fly|air france|airport|cdg|plane|land at/, 'tickets']
  ];
  for (const [re, k] of map) if (re.test(t)) return k;
  return null;
}
const FX_CITY = { paris: 'eiffel', zermatt: 'snow', milan: 'pigeons', verona: 'notes', venice: 'gondola', rome: 'colosseum', atlanta: 'tickets' };
function fxFood(country) { return country === 'FR' ? 'croissant' : country === 'CH' ? 'cheese' : country === 'IT' ? ['pizza', 'gelato', 'pasta'][Math.floor(Math.random() * 3)] : 'coins'; }

// ---------- small UI pieces ----------
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); }
const stopById = (d, id) => d.stops.find(s => s.id === id);
const stopIdx = (d, id) => d.stops.findIndex(s => s.id === id);
function startDay(d) { const t = today(); const i = d.days.findIndex(x => x.date === t); if (i >= 0) return i; return t > d.trip.end ? d.days.length - 1 : 0; }
function ago(ms) { if (!ms) return 'never'; const m = Math.round((Date.now() - ms) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); return h < 24 ? h + ' hr ago' : Math.round(h / 24) + ' days ago'; }
function syncLine() {
  const waiting = outbox.length;
  if (netState === 'offline') return `<span class="pill todo">Offline · showing saved copy${waiting ? ' · ' + waiting + ' waiting to sync' : ''}</span>`;
  if (netState === 'signin') return `<span class="pill todo">Sign-in expired · <a href="/" style="text-decoration:underline">sign in</a></span>`;
  return `<span class="pill ok">${waiting ? waiting + ' waiting to sync · ' : 'Synced · '}updated ${esc(ago(lastSync))}</span>`;
}
const hero = (title, sub, extra) => `<header class="hero pad"><div class="blob" style="width:180px;height:180px;background:var(--rose);right:-50px;top:-40px;opacity:.85"></div><div class="blob" style="width:100px;height:100px;background:var(--sky);right:74px;top:86px;opacity:.9"></div>${extra || ''}<h1>${title}</h1>${sub ? `<p style="margin:4px 0 0;font-weight:500;max-width:72%">${sub}</p>` : ''}`;
const simpleHead = (title, sub, c1, c2) => `<header class="pad" style="position:relative;overflow:hidden;padding-top:calc(env(safe-area-inset-top,0px) + 28px);padding-bottom:6px"><div class="blob" style="width:150px;height:150px;background:${c1};right:-45px;top:-35px"></div><div class="blob" style="width:60px;height:60px;background:${c2};right:92px;top:56px"></div><div style="position:relative"><div style="font-size:12px;font-weight:700;letter-spacing:.06em;color:var(--lavi)">${sub}</div><h1 style="font-size:40px;line-height:1">${title}</h1></div></header>`;
const back = (href, label) => `<a class="back pad" href="#${href}">${svg('back', 18, 2.4)}${label}</a>`;
const addBtn = (label, edit) => canEdit() ? `<button class="btn plain" data-edit="${edit}" data-tap="1" style="width:100%;border:2px dashed var(--lav);background:transparent;color:var(--lavi)">+ ${esc(label)}</button>` : '';
const blank = v => v ? esc(v) : '<span class="empty">not added yet</span>';

// ---------- views ----------
function viewToday(d) {
  if (ui.day == null || ui.day >= d.days.length) ui.day = startDay(d);
  const di = ui.day, day = d.days[di], s = stopById(d, day.stop), total = d.days.length;
  const daysTo = Math.round((pd(d.trip.start) - pd(today())) / 864e5);
  const pre = daysTo > 0;
  const city = day.title && !s ? day.title : (day.title ? day.title + ' · ' + s.city : (s ? s.city : 'Trip day'));
  const extra = `<a class="sos" href="#safety" aria-label="Safety and emergency">SOS</a>
    <div class="row"><button class="chip" data-act="countdown">${pre ? daysTo + ' days to go' : 'Day ' + (di + 1) + ' of ' + total}</button><span style="font-size:13px;font-weight:600">${esc(fmt(day.date))}</span></div>`;
  const sub = s && s.stay ? 'Sleeping at ' + esc(s.stay.name) : (s && s.status === 'to_book' ? 'Place to stay not booked yet' : '');
  const local = s ? clock(s.tz) : '';
  let h = hero(esc(city), sub, extra) + `<div class="row" style="margin-top:8px"><span class="chip" style="background:var(--soft)">${esc(d.trip.homeLabel)} ${esc(clock(d.trip.homeTz))}</span>${local && s.tz !== d.trip.homeTz ? `<span class="chip" style="background:var(--soft)">${esc(s.city)} ${esc(local)}</span>` : ''}</div></header>`;
  h += `<div class="pad"><div class="sec">`;
  h += `<div class="row" style="justify-content:space-between"><button class="ibtn" data-act="prev" aria-label="Previous day" ${di ? '' : 'disabled style="opacity:.4"'}>${svg('back', 18, 2.4)}</button><span class="sub" style="font-weight:600">Browse days</span><button class="ibtn" data-act="next" aria-label="Next day" ${di < total - 1 ? '' : 'disabled style="opacity:.4"'}>${svg('chev', 18, 2.4)}</button></div>`;
  if (pre) {
    const up = d.deadlines.map((x, i) => ({ ...x, i })).filter(x => !x.done && x.date && x.date >= today()).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 3);
    if (up.length) h += `<a class="card" href="#bookings" style="display:flex;flex-direction:column;gap:8px;background:var(--roses)"><span class="t">Before we go</span>${up.map(x => `<span style="font-size:13px"><b>${esc(short(x.date))}:</b> ${esc(x.text)}</span>`).join('')}</a>`;
  }
  (day.headsUp || []).forEach((t, i) => { h += `<div class="note" data-edit="headsup:${di}:${i}"><span aria-hidden="true" style="color:var(--rosei);font-weight:800">!</span><span>${esc(t)}</span></div>`; });
  const hasB = (day.planB || []).length > 0;
  const listName = ui.planB[di] && hasB ? 'planB' : 'plan';
  const rows = day[listName] || [];
  h += `<div class="row" style="justify-content:space-between"><h2 class="h2">The plan</h2>${hasB ? `<div class="seg"><button data-act="planA" aria-pressed="${listName === 'plan'}">Plan A</button><button data-act="planB" aria-pressed="${listName === 'planB'}">Plan B</button></div>` : ''}</div>`;
  if (rows.length) {
    h += rows.map((r, i) => {
      const c = TAGS[i % 3], key = di + ':' + listName + ':' + i, open = ui.openRow === key;
      const q = r.mapQuery || [r.place, r.address].filter(Boolean).join(', ') || (r.title + (s ? ' ' + s.city : ''));
      return `<div class="box"><button class="rowbtn" data-act="row" data-key="${key}" data-edit="plan:${di}:${listName}:${i}" aria-expanded="${open}"><span class="tag" style="background:${c[0]};color:${c[1]}">${esc(r.when || 'Anytime')}</span><span class="grow"><span class="t">${esc(r.title)}</span>${r.note ? `<span class="sub" style="font-weight:600">${esc(r.note)}</span>` : ''}</span><span style="color:var(--muted);transform:rotate(${open ? 90 : 0}deg)">${svg('chev', 18, 2.4)}</span></button>${open ? `<div class="detail"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="grow"><span class="k">${esc((r.place || 'Location').toUpperCase())}</span><span style="font-size:14px;font-weight:600">${r.address ? esc(r.address) : '<span class="empty">address not added yet</span>'}</span></div><a class="btn" href="${maps(q)}">${svg('pin', 16)}Google Maps</a></div>${r.address ? `<button class="btn plain" data-driver="plan:${di}:${listName}:${i}">Show the driver</button>` : ''}</div>` : ''}</div>`;
    }).join('');
  } else h += `<div class="card sub">Nothing scheduled for this day yet.${s && s.doing.length ? ' Pick from the list below.' : ''}</div>`;
  h += addBtn('Add to ' + (listName === 'planB' ? 'Plan B' : 'the plan'), `plan-new:${di}:${listName}:${rows.length}`);
  if (s && (s.doing.length || s.maybe.length)) h += `<a class="box" href="#trip" data-act="openstop" data-stop="${esc(s.id)}"><span class="rowbtn"><span class="num" style="background:var(--lav)">${s.n}</span><span class="grow"><span class="t">Things to see in ${esc(s.city)}</span><span class="sub">${s.doing.length} planned · ${s.maybe.length} maybe</span></span>${svg('chev', 18, 2.4)}</span></a>`;
  if (s && s.stay) h += `<a class="box" href="#stay-${esc(s.id)}"><span class="rowbtn"><span class="num" style="background:var(--lav)">${svg('home', 20)}</span><span class="grow"><span class="t">Tonight: ${esc(s.stay.name)}</span><span class="sub">Show the driver · Wi-Fi · door code</span></span>${svg('chev', 18, 2.4)}</span></a>`;
  const nt = d.tickets.find(t => t.date && t.date > day.date);
  if (nt) h += `<div class="ticket"><div class="notch" style="top:-9px"></div><div class="notch" style="bottom:-9px"></div><div class="grow" style="padding:12px 16px"><span class="eyebrow">UP NEXT · ${esc(fmt(nt.date).toUpperCase())}</span><span class="disp" style="font-size:19px;font-weight:800">${esc(nt.title)}</span><span style="font-size:13px;font-weight:600">${esc(nt.time ? t12(nt.time) || nt.time : (STATUS[nt.status] || STATUS.to_book)[0])}</span></div><a class="stub" href="#tickets">${svg('tickets', 24)}Tickets</a></div>`;
  return h + `</div><p class="foot">${syncLine()}</p></div>`;
}

function sightsHtml(s, si) {
  const grp = (label, key, cls) => { const arr = s[key] || []; if (!arr.length && !canEdit()) return ''; return `<div><div class="lbl">${label}</div><div class="sights ${cls}">${arr.map((x, i) => `<a href="${maps(x + ' ' + s.city)}" data-edit="sight:${si}:${key}:${i}" data-fx="${esc(x)}">${esc(x)}</a>`).join('')}${canEdit() ? `<button class="sights" data-edit="sight-new:${si}:${key}" data-tap="1" style="font-size:13px;font-weight:700;padding:7px 11px;border-radius:999px;border:1px dashed var(--lav);color:var(--lavi)">+ Add</button>` : ''}</div></div>`; };
  return grp('Doing', 'doing', '') + grp('Maybe', 'maybe', 'maybe') + grp('Skipping', 'skip', 'skip');
}
function legsHtml(s, si) {
  const legs = s.legs || [];
  let h = '';
  if (!legs.length) h += `<span class="sub" style="background:var(--bg);border-radius:12px;padding:10px 12px">Door-to-door steps fill in once the hotel and trains are booked.</span>`;
  legs.forEach((g, li) => {
    h += `<div><div class="k" style="color:var(--lavi);margin:6px 0 8px" data-edit="leg:${si}:${li}">${esc((g.label || '').toUpperCase())}</div>`;
    h += (g.steps || []).map((p, pi) => `<div class="step" data-edit="step:${si}:${li}:${pi}" data-fx="${esc(p.title)}"><div class="rail"><div class="dot" style="background:${STEPBG[p.kind] || STEPBG.other}">${svg(p.kind, 18)}</div>${pi < g.steps.length - 1 ? '<div class="line"></div>' : ''}</div><div class="grow" style="padding-bottom:12px"><span class="t" style="font-size:14px;padding-top:6px">${esc(p.title)}</span>${p.note ? `<span class="sub">${esc(p.note)}</span>` : ''}${p.address ? `<span class="sub" style="color:var(--ink)">${esc(p.address)}</span>` : ''}<div class="row" style="margin-top:4px">${p.driver ? `<button class="btn" style="min-height:36px" data-driver="step:${si}:${li}:${pi}">Show the driver</button>` : ''}${p.address ? `<a class="btn plain" style="min-height:36px;background:var(--bg)" href="${maps(p.address)}">${svg('pin', 14)}Maps</a>` : ''}</div></div></div>`).join('');
    if (canEdit()) h += `<button class="sub" data-edit="step-new:${si}:${li}:${(g.steps || []).length}" data-tap="1" style="font-weight:700;color:var(--lavi);min-height:36px">+ Add a step</button>`;
    h += `</div>`;
  });
  if (canEdit()) h += `<button class="sub" data-edit="leg-new:${si}:${legs.length}" data-tap="1" style="font-weight:700;color:var(--lavi);min-height:36px;text-align:left">+ Add a section (like “Leaving · Sun, Mar 7”)</button>`;
  return h;
}
function viewTrip(d) {
  let h = simpleHead('The route', esc(short(d.trip.start)) + ' – ' + esc(fmt(d.trip.end, {month:'short', day:'numeric', year:'numeric'})) + ' · party of ' + d.trip.travelers.length, 'var(--sky)', 'var(--rose)');
  h += `<div class="pad"><p class="sub" style="margin:2px 0 0">Tap a stop for every step, door to door.</p><div class="sec">`;
  h += d.stops.map((s, i) => {
    const [lab, cls] = STATUS[s.status] || STATUS.to_book, nights = Math.round((pd(s.end) - pd(s.start)) / 864e5), open = ui.openStop === s.id;
    return `<div class="box"><button class="rowbtn" data-act="stop" data-stop="${esc(s.id)}" aria-expanded="${open}"><span class="num" style="background:${PAL[i % 3]}">${s.n}</span><span class="grow"><span class="t">${esc(s.city)}</span><span class="sub">${esc(short(s.start))}–${esc(fmt(s.end, {day:'numeric'}))} · ${nights} night${nights === 1 ? '' : 's'}</span></span><span class="pill ${cls}">${lab}</span><span style="color:var(--muted);transform:rotate(${open ? 90 : 0}deg)">${svg('chev', 18, 2.4)}</span></button>${open ? `<div class="list">${s.stay ? `<a href="#stay-${esc(s.id)}" class="box" style="background:var(--lavs)"><span class="rowbtn" style="min-height:48px"><span class="grow"><span class="t" style="font-size:14px">${esc(s.stay.name)}</span><span class="sub">${esc(s.stay.area || '')}</span></span>${svg('chev', 18, 2.4)}</span></a>` : `<span class="sub">${esc(s.estimate || '')}</span>${canEdit() ? `<button class="btn plain" style="background:var(--lavs)" data-edit="stay:${i}" data-tap="1">+ Add where we’re staying</button>` : ''}`}${legsHtml(s, i)}${sightsHtml(s, i)}</div>` : ''}</div>`;
  }).join('');
  return h + `</div><p class="foot">${syncLine()}</p></div>`;
}

function viewTickets(d) {
  let h = simpleHead('Tickets', 'Every ticket, by day', 'var(--sky)', 'var(--lav)');
  const groups = {};
  d.tickets.forEach((t, i) => { const k = t.date || 'zz'; (groups[k] = groups[k] || []).push({ ...t, i }); });
  h += `<div class="pad"><div class="sec">`;
  Object.keys(groups).sort().forEach((k, gi) => {
    h += `<div class="lbl" style="margin:6px 0 -4px">${k === 'zz' ? 'Date not set yet' : esc(fmt(k, {weekday:'long', month:'short', day:'numeric'}))}</div>`;
    h += groups[k].map(t => { const [lab, cls] = STATUS[t.status] || STATUS.to_book;
      return `<div class="card" style="display:flex;gap:12px;align-items:center" data-edit="ticket:${t.i}"><div style="width:8px;align-self:stretch;border-radius:999px;background:${PAL[gi % 3]}"></div><div class="grow"><span class="t">${esc(t.title)}</span><span class="sub">${[t.time ? (t12(t.time) || t.time) : '', t.ref ? 'Ref ' + t.ref : ''].filter(Boolean).map(esc).join(' · ')}</span>${t.where ? `<span class="sub">${esc(t.where)}</span>` : ''}</div><span class="pill ${cls}">${lab}</span></div>`; }).join('');
  });
  h += addBtn('Add a ticket', 'ticket-new');
  h += `<div class="card sub">QR codes and boarding passes stay in each company’s app. This screen tells you which app and which code.</div>`;
  return h + `</div><p class="foot">${syncLine()}</p></div>`;
}

function viewMoney(d) {
  const list = viewExpenses();
  const key = e => (e.date || '') + ' ' + (e.time || '');
  const sorted = list.slice().sort((a, b) => key(a) < key(b) ? 1 : -1);
  const total = list.reduce((a, e) => a + (Number(e.usd) || 0), 0);
  const last = sorted[0];
  const f = ui.form;
  if (!f.who && S && S.me && SPENDERS.includes(S.me.name)) f.who = S.me.name;
  let h = simpleHead('Money', 'Running total for the trip', 'var(--lav)', 'var(--rose)');
  h += `<div class="pad"><div style="margin-top:8px">${syncLine()}</div><div class="sec">`;
  h += `<div class="card" style="display:flex;flex-direction:column;gap:6px;padding:14px 16px"><div class="row" style="justify-content:space-between;align-items:baseline"><span class="big">${money(total)}</span><span class="sub" style="font-weight:600">${last ? 'as of ' + esc(when(last)) : 'nothing logged yet'}</span></div>${last ? `<span class="sub">Last transaction: <b style="color:var(--ink)">${esc(last.note || last.cat)}, ${last.usd != null ? money(last.usd) : esc(last.amount + ' ' + last.cur)}</b></span>` : ''}</div>`;
  if (canEdit()) {
    const sym = { EUR: '€', CHF: 'Fr', USD: '$' }[f.cur];
    const r = (S && S.rates) || {};
    const amt = parseFloat(f.amount);
    const conv = f.cur === 'USD' ? 'Saved in dollars' : (r[f.cur] ? (isNaN(amt) ? `1 ${f.cur} ≈ $${r[f.cur].toFixed(2)} today` : `≈ ${money(amt * r[f.cur])} at today’s rate`) : 'Converted when it syncs');
    h += `<form class="card" id="expform" style="display:flex;flex-direction:column;gap:10px;padding:14px 16px" autocomplete="off"><span class="disp" style="font-size:18px;font-weight:800">Log an expense</span>
      <div class="row" style="flex-wrap:nowrap"><label for="x-amt" style="position:absolute;left:-9999px">Amount</label><div style="position:relative;flex:1"><span style="position:absolute;left:12px;top:13px;font-weight:800;color:var(--lavi)">${sym}</span><input id="x-amt" class="amt" inputmode="decimal" placeholder="0.00" value="${esc(f.amount)}" style="padding-left:34px"></div><div class="seg" style="background:var(--lavs)">${['EUR','CHF','USD'].map(c => `<button type="button" data-act="cur" data-v="${c}" aria-pressed="${f.cur === c}">${c === 'EUR' ? '€' : c === 'CHF' ? 'CHF' : '$'}</button>`).join('')}</div></div>
      <span class="sub" id="x-conv">${esc(conv)}</span>
      <label class="field" for="x-cat">WHAT FOR<select id="x-cat">${CATS.map(c => `<option ${f.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__other" ${f.cat === '__other' ? 'selected' : ''}>Something else (type it in)</option></select></label>
      ${f.cat === '__other' ? `<label class="field" for="x-other">TYPE IT IN<input id="x-other" value="${esc(f.other)}" placeholder="What was it for?"></label>` : ''}
      <div class="field">PAID WITH<div class="row">${PAID.map(p => `<button type="button" class="opt" data-act="paid" data-v="${esc(p)}" aria-pressed="${f.paid === p}">${esc(p)}</button>`).join('')}</div></div>
      <div class="field">WHO<div class="row">${SPENDERS.map(p => `<button type="button" class="opt who" data-act="who" data-v="${esc(p)}" aria-pressed="${f.who === p}">${esc(p)}</button>`).join('')}</div></div>
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="sub">Date and time save on their own.</span><button class="btn rose" type="submit" style="min-width:96px">Save</button></div></form>`;
  }
  h += `<span class="lbl" style="margin:4px 0 -4px">${canEdit() ? 'Recent · tap one to fix it' : 'Recent'}</span>`;
  if (!sorted.length) h += `<div class="card sub">Nothing logged yet.</div>`;
  h += sorted.slice(0, 60).map(e => `<button class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left;width:100%" ${canEdit() ? `data-edit="expense:${esc(e.id)}" data-tap="1"` : ''}><span class="grow"><span style="font-weight:700">${esc(e.cat)}${e.note ? ' · ' + esc(e.note) : ''}</span><span class="sub">${esc([when(e), e.cur !== 'USD' ? (e.cur === 'EUR' ? '€' : 'CHF ') + e.amount : '', e.paidWith, e.who, e.city].filter(Boolean).join(' · '))}</span></span>${e.pending ? '<span class="pill todo">Waiting to sync</span>' : `<span class="t" style="white-space:nowrap">${e.usd != null ? money(e.usd) : ''}</span>`}</button>`).join('');
  return h + `</div></div>`;
}

function viewMore(d) {
  let h = simpleHead('More', 'Handy stuff', 'var(--rose)', 'var(--sky)');
  const cur = stopById(d, d.days[ui.day ?? startDay(d)].stop);
  const st = cur && cur.stay ? cur : d.stops.find(s => s.stay);
  const tiles = [['Show the driver','Address only','A','var(--lav)', st ? `data-driver="stay:${stopIdx(d, st.id)}"` : 'href="#trip"'],['Safety','112 · if we split up','!','var(--rose)','href="#safety"'],['Bookings','Codes · deadlines','#','var(--sky)','href="#bookings"'],['Journal','Best part of the day','★','var(--sky)','href="#journal"'],['Vegan near me','Opens Maps','V','var(--rose)',`href="${maps('vegan restaurant near me')}"`],['Packing','Your own checklist','✓','var(--lav)','href="#packing"']];
  h += `<div class="pad"><div class="sec"><div class="tiles">${tiles.map(t => `<${t[4].startsWith('href') ? 'a' : 'button'} class="tile" ${t[4]} style="background:${t[3]}"><span class="glyph" aria-hidden="true">${t[2]}</span><span class="grow"><span class="t" style="font-size:14px">${t[0]}</span><span style="font-size:11px;font-weight:600">${t[1]}</span></span></${t[4].startsWith('href') ? 'a' : 'button'}>`).join('')}</div>`;
  if (canEdit()) h += `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="grow"><span class="t">Edit mode</span><span class="sub">Long-press anything to change it. Or turn this on and just tap.</span></span><button class="btn ${ui.editing ? '' : 'plain'}" data-act="editmode" aria-pressed="${ui.editing}" style="${ui.editing ? '' : 'background:var(--lavs)'}">${ui.editing ? 'On' : 'Off'}</button></div>`;
  h += `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row" style="justify-content:space-between"><span class="disp" style="font-size:18px;font-weight:800">Ordering vegan</span><div class="seg" style="background:var(--lavs)">${['FR','DE','IT'].map(l => `<button data-act="lang" data-v="${l}" aria-pressed="${ui.lang === l}">${l}</button>`).join('')}</div></div>${VEGAN[ui.lang].map(p => `<div><div style="font-size:17px;font-weight:700">${esc(p[0])}</div><div class="sub">${esc(p[1])}</div></div>`).join('')}</div>`;
  h += `<div class="card" style="background:var(--skys);display:flex;flex-direction:column;gap:6px"><span class="disp" style="font-size:18px;font-weight:800">Which card?</span>${(d.cardTips || []).map(c => `<span style="font-size:14px"><b>${esc(c.k)}:</b> ${esc(c.v)}</span>`).join('')}</div>`;
  h += `<div class="card" style="background:var(--roses);display:flex;flex-direction:column;gap:6px"><span class="disp" style="font-size:18px;font-weight:800">Home base</span><span style="font-size:14px"><b>${esc(d.trip.homeLabel)} now:</b> ${esc(clock(d.trip.homeTz))}</span>${d.contacts.map((c, i) => /Grandma|boarding/i.test(c.label) ? `<span style="font-size:14px" data-edit="contact:${i}"><b>${esc(c.label)}:</b> ${c.phone ? `<a href="tel:${esc(c.phone)}" style="text-decoration:underline">${esc(c.phone)}</a>` : '<span class="empty">not added yet</span>'}</span>` : '').join('')}</div>`;
  const fxOn = LS.get('fx:on', true);
  h += `<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="grow"><span class="t">Little surprises</span><span class="sub">Every so often, tapping things sets off a small animation.</span></span><button class="btn" data-act="fx" aria-pressed="${fxOn}" style="${fxOn ? '' : 'background:var(--lavs)'}">${fxOn ? 'On' : 'Off'}</button></div>`;
  if (S && S.me) h += `<p class="foot">Signed in as ${esc(S.me.name)} · ${S.me.role === 'editor' ? 'can edit' : 'view only'}${S.me.role === 'editor' ? ' · <a href="#admin" style="text-decoration:underline">Trip data</a>' : ''}<br>${syncLine()}</p>`;
  return h + `</div></div>`;
}

function stayCtx(d, ref) {
  const [kind, ...a] = String(ref || '').split(':');
  if (kind === 'stay') { const s = d.stops[+a[0]]; return s && s.stay ? { name: s.stay.name, address: s.stay.address, country: s.country } : null; }
  if (kind === 'step') { const s = d.stops[+a[0]]; const p = s && s.legs && s.legs[+a[1]] && s.legs[+a[1]].steps[+a[2]]; if (!p) return null; const isStay = /taxi to the apartment|to the hotel|to the apartment/i.test(p.title) && s.stay; return { name: isStay ? s.stay.name : (p.place || p.note || p.title), address: p.address || (isStay ? s.stay.address : ''), country: s.country }; }
  if (kind === 'plan') { const day = d.days[+a[0]]; const r = day && day[a[1]] && day[a[1]][+a[2]]; const s = day && stopById(d, day.stop); return r ? { name: r.place || r.title, address: r.address, country: s ? s.country : 'US' } : null; }
  return null;
}
function viewStay(d, id) {
  const si = stopIdx(d, id), s = d.stops[si]; if (!s || !s.stay) return viewMore(d);
  const y = s.stay, f = (k, v) => `<div class="card"><span class="k">${k}</span><span class="v">${v ? esc(v) : '<span class="empty" style="font-size:14px">not added yet</span>'}</span></div>`;
  let h = back('today', 'Today') + `<div class="pad"><div class="sec" style="margin-top:4px" data-edit="stay:${si}">`;
  h += `<div><div class="k" style="color:var(--lavi)">${esc(short(s.start))}–${esc(short(s.end)).toUpperCase()}</div><h1 style="font-size:34px;line-height:1.05">${esc(y.name)}</h1><div class="sub" style="margin-top:4px">${esc([y.address, y.area].filter(Boolean).join(' · '))}</div></div>`;
  h += `<button data-driver="stay:${si}" style="position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;min-height:72px;padding:0 20px;border-radius:22px;background:var(--lav);text-align:left"><div class="blob" style="width:110px;height:110px;background:var(--rose);right:-30px;top:-40px;opacity:.85"></div><span style="position:relative;display:flex;flex-direction:column"><span class="disp" style="font-size:21px;font-weight:800">Show the driver</span><span style="font-size:12px;font-weight:600">Address only, in ${esc(LANGNAME[s.country] || 'English')} and English</span></span><span style="position:relative">${svg('chev', 22, 2.4)}</span></button>`;
  h += `<div class="row" style="flex-wrap:nowrap"><a class="btn sky" href="${maps(y.address || y.name + ' ' + s.city)}" style="flex:1;min-height:52px">${svg('pin', 18)}Directions</a>${y.hostPhone ? `<a class="btn plain" href="tel:${esc(y.hostPhone)}" style="flex:1;min-height:52px">Call ${esc(y.hostPhone)}</a>` : ''}</div>`;
  h += `<div class="kv">${f('CHECK-IN', y.checkIn)}${f('CHECKOUT', y.checkOut)}${f('WI-FI', y.wifi ? y.wifi + (y.wifiPass ? ' / ' + y.wifiPass : '') : '')}<button class="card" data-act="reveal" style="background:var(--roses)"><span class="k" style="color:var(--rosei)">DOOR CODE</span><span class="v">${y.doorCode ? (ui.reveal ? esc(y.doorCode) : '••••') : '<span class="empty" style="font-size:14px">not added yet</span>'}</span>${y.doorCode ? `<span class="sub">${ui.reveal ? 'Tap to hide' : 'Tap to show'}</span>` : ''}</button></div>`;
  h += `<div class="card" style="display:flex;flex-direction:column;gap:6px;font-size:14px">${[['Confirmation', y.conf], ['Booked', y.booked], ['Paid', y.cost], ['Pay at the door', y.payAtDoor], ['Cancellation', y.cancel], ['Here', y.features], ['Meeting spot nearby', s.meet]].filter(x => x[1]).map(x => `<span><b>${x[0]}:</b> ${esc(x[1])}</span>`).join('')}</div>`;
  if (canEdit()) h += `<p class="sub" style="text-align:center">Long-press anywhere here to edit the stay.</p>`;
  return h + `</div></div>`;
}
function viewDriver(d) {
  const t = SS.get('driver', null) && stayCtx(d, SS.get('driver', null));
  if (!t) return viewMore(d);
  const local = PHRASE[t.country] || PHRASE.US;
  return `<div style="min-height:100svh;background:var(--lav);padding:calc(env(safe-area-inset-top,0px) + 14px) max(22px,env(safe-area-inset-right,0px)) 40px max(22px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:24px"><button data-act="driverdone" class="back" style="margin-top:0;color:var(--ink);align-self:flex-start">${svg('back', 18, 2.4)}Done</button><div style="display:flex;flex-direction:column;gap:8px"><span class="disp" style="font-size:32px;font-weight:800;line-height:1.12">${esc(local)}</span>${local !== PHRASE.US ? `<span style="font-size:16px;font-weight:600;color:var(--lavi)">${esc(PHRASE.US)}</span>` : ''}</div><div style="background:var(--card);border-radius:26px;padding:24px 22px;display:flex;flex-direction:column;gap:8px"><span class="disp" style="font-size:34px;font-weight:800;line-height:1.08;overflow-wrap:anywhere">${esc(t.name)}</span><span style="font-size:26px;font-weight:700;line-height:1.25;overflow-wrap:anywhere">${t.address ? esc(t.address) : '<span class="empty" style="font-size:18px">Street address not added yet</span>'}</span>${COUNTRY[t.country] ? `<span style="font-size:20px;font-weight:600;color:var(--muted)">${esc(COUNTRY[t.country])}</span>` : ''}</div></div>`;
}
// Public numbers, shown until someone saves a different one.
const PUBLIC_PHONES = { 'U.S. Embassy Paris': '+33 1 43 12 22 22', 'U.S. Embassy Bern': '+41 31 357 70 11', 'U.S. Embassy Rome': '+39 06 46741', 'State Dept 24/7 (from abroad)': '+1 202 501 4444' };
const HELP_LABELS = ['U.S. Embassy Paris', 'U.S. Embassy Bern', 'U.S. Embassy Rome', 'State Dept 24/7 (from abroad)', 'Travel insurance claims', 'Travel insurance policy'];
const contactVal = (d, l) => { const c = d.contacts.find(x => x.label === l); return (c && c.phone) || PUBLIC_PHONES[l] || ''; };
const phoneLink = v => v ? (/^[+\d][\d\s().-]{5,}$/.test(v) ? `<a href="tel:${esc(v.replace(/[^\d+]/g, ''))}" style="text-decoration:underline">${esc(v)}</a>` : esc(v)) : '<span class="empty">not added</span>';
const editBtn = (spec, bg = 'var(--soft)') => canEdit() ? `<button class="btn plain" data-edit="${spec}" data-tap="1" style="position:relative;min-height:36px;background:${bg};font-size:12px">Edit</button>` : '';
function viewSafety(d) {
  const day = d.days[ui.day ?? startDay(d)];
  const s = stopById(d, day.stop) || d.stops.find(x => x.start >= day.date) || d.stops[0];
  let h = back('today', 'Today') + `<div class="pad"><h1 style="font-size:38px;margin-top:4px">Safety</h1><div class="sec">`;
  h += `<a href="tel:112" style="display:flex;gap:14px;align-items:center;background:var(--rose);border-radius:22px;padding:14px 16px"><span class="disp" style="font-size:40px;font-weight:800;line-height:1">112</span><span class="grow"><span class="t">Emergency, any of our countries</span><span style="font-size:13px;font-weight:600">France, Switzerland and Italy. Dial 112 if the button does nothing</span></span></a>`;
  h += `<div style="position:relative;overflow:hidden;background:var(--lav);border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:8px"><div class="blob" style="width:90px;height:90px;background:var(--sky);right:-24px;top:-24px"></div><div class="row" style="position:relative;justify-content:space-between;flex-wrap:nowrap"><span class="disp" style="font-size:20px;font-weight:800">If we get separated</span>${editBtn('safety-meet')}</div><span style="position:relative;font-size:14px">Stay put if you can. Otherwise go to the meeting spot and call or text.</span><div style="position:relative;background:var(--soft);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:4px;font-size:14px"><span><b>Meet in ${esc(s.city)}:</b> ${s.meet ? esc(s.meet) : '<span class="empty">spot not picked yet</span>'}</span><span><b>Sleeping at:</b> ${s.stay ? esc(s.stay.name) : '<span class="empty">not booked yet</span>'}</span><span><b>Dad:</b> ${phoneLink(contactVal(d, 'Charles'))}</span><span><b>Mom:</b> ${phoneLink(contactVal(d, 'Jen'))}</span></div></div>`;
  h += `<div class="card" style="display:flex;flex-direction:column;gap:6px;font-size:14px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="disp" style="font-size:18px;font-weight:800">Help numbers</span>${editBtn('safety-help', 'var(--lavs)')}</div>${HELP_LABELS.map(l => `<span><b>${esc(l)}:</b> ${phoneLink(contactVal(d, l))}</span>`).join('')}</div>`;
  h += `<div class="card" style="background:var(--skys);display:flex;flex-direction:column;gap:6px;font-size:14px"><span class="disp" style="font-size:18px;font-weight:800">Phone stolen?</span><span>1. Mark it lost in Find My from another phone</span><span>2. Change email and Claude passwords</span><span>3. File a police report. Insurance needs it</span></div>`;
  h += lostHtml();
  return h + `</div></div>`;
}
// Saves a set of contact values by label, adding any that don't exist yet.
function contactOps(d, pairs) {
  const ops = []; let next = d.contacts.length;
  for (const [label, val] of pairs) {
    const i = d.contacts.findIndex(c => c.label === label);
    if (i >= 0) { if ((d.contacts[i].phone || '') !== val) ops.push({ t: 'set', p: ['contacts', i, 'phone'], v: val }); }
    else if (val) ops.push({ t: 'ins', p: ['contacts'], i: next++, v: { label, phone: val } });
  }
  return ops;
}
function viewBookings(d) {
  let h = back('more', 'More') + `<div class="pad"><h1 style="font-size:38px;margin-top:4px">Bookings</h1><div class="sec"><h2 class="h2">Deadlines</h2>`;
  const dl = d.deadlines.map((x, i) => ({ ...x, i })).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1);
  h += `<div class="card" style="display:flex;flex-direction:column;gap:10px">${dl.map(x => `<div class="row" style="flex-wrap:nowrap;align-items:flex-start;${x.done || (x.date && x.date < today()) ? 'opacity:.5' : ''}" data-edit="deadline:${x.i}"><span class="pill ${x.date ? 'wait' : 'todo'}" style="min-width:62px;text-align:center">${x.date ? esc(short(x.date)) : 'Soon'}</span><span class="${x.done ? 'done' : ''}" style="font-size:14px">${esc(x.text)}</span></div>`).join('')}</div>`;
  h += addBtn('Add a deadline', 'deadline-new') + `<h2 class="h2">Confirmations</h2>`;
  h += d.stops.filter(s => s.stay).map((s, i) => `<a class="box" href="#stay-${esc(s.id)}"><span class="rowbtn"><span style="width:8px;align-self:stretch;border-radius:999px;background:${PAL[i % 3]}"></span><span class="grow"><span class="t">${esc(s.stay.name)}</span><span class="sub">${esc(s.stay.conf ? s.stay.conf : 'Confirmation in ' + (s.stay.booked || 'the booking app'))}${s.stay.cancel ? ' · ' + esc(s.stay.cancel) : ''}</span></span>${svg('chev', 18, 2.4)}</span></a>`).join('');
  h += d.tickets.filter(t => t.ref).map(t => `<div class="card"><span class="t">${esc(t.title)}</span><div class="sub">Ref ${esc(t.ref)} · ${esc(fmt(t.date))} ${esc(t12(t.time) || t.time || '')}</div></div>`).join('');
  return h + `</div></div>`;
}
function viewJournal(d) {
  let h = back('more', 'More') + `<div class="pad"><h1 style="font-size:38px;margin-top:4px">Best part of the day</h1><div class="sec">`;
  h += addBtn('Add a highlight', 'journal-new');
  if (!d.journal.length) h += `<div class="card" style="background:var(--lavs);display:flex;flex-direction:column;gap:6px"><span class="t">Nothing here yet</span><span class="sub" style="color:var(--ink)">Each night, everyone shares one favorite moment. It shows up here by day and becomes a trip journal when you get home.</span></div>`;
  const by = {}; d.journal.forEach((j, i) => (by[j.date] = by[j.date] || []).push({ ...j, i }));
  Object.keys(by).sort().reverse().forEach((k, gi) => { h += `<h2 class="h2" style="font-size:18px">${esc(fmt(k, {weekday:'long', month:'short', day:'numeric'}))}</h2>` + by[k].map((j, n) => `<div class="card" style="border-left:8px solid ${PAL[(gi + n) % 3]}" data-edit="journal:${j.i}"><span class="t">${esc(j.who)}</span><div style="margin-top:2px">${esc(j.text)}</div></div>`).join(''); });
  return h + `</div></div>`;
}
function viewPacking(d) {
  let h = back('more', 'More') + `<div class="pad"><h1 style="font-size:38px;margin-top:4px">Packing</h1><div class="sec"><p class="sub" style="margin:0">Checkmarks stay on your own phone, so everyone packs their own.</p>`;
  h += (d.packing || []).map((p, i) => { const on = LS.get('pack:' + p, false); return `<label class="check" data-edit="packing:${i}"><input type="checkbox" data-pack="${esc(p)}" ${on ? 'checked' : ''}><span class="${on ? 'done' : ''}">${esc(p)}</span></label>`; }).join('');
  if (!(d.packing || []).length) h += `<div class="card sub">No packing list yet.</div>`;
  h += addBtn('Add an item', 'packing-new');
  return h + `</div></div>`;
}
function viewAdmin(d) {
  if (!canEdit()) return viewMore(d);
  const appEdits = (d.changeLog || []).filter(c => c.via === 'app').slice(0, 15);
  let h = back('more', 'More') + `<div class="pad"><h1 style="font-size:34px;margin-top:4px">Trip data</h1><div class="sec">
  <p class="sub" style="margin:0">For Jen’s Claude: copy the current data, merge updates into it (keep the edits made in the app, listed below), paste the full result, then Save.</p>
  <div class="card" style="display:flex;flex-direction:column;gap:8px"><span class="t">Edits made in the app recently</span>${appEdits.length ? appEdits.map(c => `<span class="sub">${esc(new Date(c.at).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}))} · ${esc(c.by)} · ${esc(c.summary)}</span>`).join('') : '<span class="sub">None yet.</span>'}</div>
  <label class="field" for="trip-json">CURRENT TRIP DATA (version ${S.trip.version})<textarea id="trip-json" readonly style="min-height:160px;font:12px/1.4 ui-monospace,monospace">${esc(JSON.stringify(D(), null, 1))}</textarea></label>
  <button class="btn plain" id="copy-json" data-act="copyjson" style="background:var(--lavs)">Copy current data</button>
  <label class="field" for="new-json">PASTE UPDATED TRIP DATA<textarea id="new-json" style="min-height:160px;font:12px/1.4 ui-monospace,monospace" placeholder="Paste the full updated JSON here"></textarea></label>
  <label class="field" for="change-summary">WHAT CHANGED (ONE LINE)<input id="change-summary" placeholder="e.g. Added Rome hotel and train times"></label>
  <div class="row"><button class="btn sky" id="check-json" data-act="checkjson">Check</button><button class="btn" id="save-json" data-act="savejson">Save for everyone</button></div>
  <div id="admin-status" class="card" role="status" aria-live="polite">Ready.</div></div></div>`;
  return h;
}

// ---------- edit sheet ----------
const FIELDS = {
  plan: [['when','When (Morning, 9:30 AM…)'],['title','What'],['note','Note'],['place','Place name'],['address','Address (for Maps and the driver card)']],
  stay: [['name','Name'],['address','Street address'],['area','Area or neighborhood'],['checkIn','Check-in','time'],['checkOut','Checkout','time'],['wifi','Wi-Fi network'],['wifiPass','Wi-Fi password'],['doorCode','Door code'],['hostPhone','Host phone','tel'],['conf','Confirmation'],['booked','Booked through'],['cost','Paid'],['payAtDoor','Pay at the door'],['cancel','Cancellation'],['features','Good to know']],
  step: [['kind','Type','select',['plane','train','taxi','bus','walk','home','other']],['title','Step'],['note','Note'],['address','Address'],['driver','Show a “Show the driver” button','check']],
  ticket: [['date','Date','date'],['time','Time','time'],['title','What'],['ref','Booking reference'],['where','Where the ticket lives'],['status','Status','select',['booked','to_book','not_yet']]],
  deadline: [['date','Date','date'],['text','What'],['done','Done','check']],
  contact: [['label','Who'],['phone','Phone','tel']],
  journal: [['date','Date','date'],['who','Who','select',['Jen','Charles','Jocelyn','Caitlin']],['text','Best part of the day','textarea']],
};
function field(k, label, type, opts, v) {
  const id = 'f-' + k;
  if (type === 'check') return `<label class="field ck" for="${id}"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}>${esc(label)}</label>`;
  if (type === 'select') return `<label class="field" for="${id}">${esc(label.toUpperCase())}<select id="${id}">${opts.map(o => `<option value="${esc(o)}" ${String(v) === String(o) ? 'selected' : ''}>${esc((STATUS[o] || [o])[0])}</option>`).join('')}</select></label>`;
  if (type === 'textarea') return `<label class="field" for="${id}">${esc(label.toUpperCase())}<textarea id="${id}">${esc(v || '')}</textarea></label>`;
  return `<label class="field" for="${id}">${esc(label.toUpperCase())}<input id="${id}" type="${type || 'text'}" value="${esc(v ?? '')}" ${type === 'tel' ? 'inputmode="tel"' : ''}></label>`;
}
function readFields(defs) { const o = {}; for (const [k, , type] of defs) { const el = document.getElementById('f-' + k); if (el) o[k] = type === 'check' ? el.checked : el.value.trim(); } return o; }
function sheet(title, body, actions) {
  const el = $('#sheet');
  el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><div class="row" style="justify-content:space-between"><span class="disp" style="font-size:22px;font-weight:800">${esc(title)}</span><button class="btn plain" data-sheet="close" style="background:var(--lavs);min-height:38px">Close</button></div>${body}<div class="row" style="margin-top:4px">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-sheet="${i}" style="${a.grow ? 'flex:1 1 100%;min-height:50px;font-size:15px' : 'flex:1 1 auto'}">${esc(a.label)}</button>`).join('')}</div>${S && S.me ? '<span class="sub" style="text-align:center">Changes show on every phone.</span>' : ''}</div>`;
  el.hidden = false;
  el._actions = actions;
  const first = el.querySelector('input,select,textarea'); if (first && matchMedia('(pointer:fine)').matches) first.focus();
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; }

function openEditor(spec) {
  if (!canEdit()) { toast('View only. Ask Jen or Charles to change this.'); return; }
  const d = viewData(); const [kind, ...a] = spec.split(':');
  const A = a.map(x => /^\d+$/.test(x) ? +x : x);
  const simple = (title, defs, path, obj, opts = {}) => {
    sheet(title, defs.map(([k, l, t, o]) => field(k, l, t, o, obj[k])).join('') + (opts.extra || ''), [
      { label: opts.isNew ? 'Add' : 'Save for everyone', grow: 1, run: () => { const v = { ...obj, ...readFields(defs) }; if (opts.validate && !opts.validate(v)) return false; editTrip(opts.isNew ? [{ t: 'ins', p: path.slice(0, -1), i: path[path.length - 1], v }] : [{ t: 'set', p: path, v }], (opts.isNew ? 'Added ' : 'Edited ') + (v.title || v.text || v.label || v.name || title).toString().slice(0, 60)); if (opts.after) opts.after(v); } },
      ...(opts.isNew || opts.noDelete ? [] : [{ label: 'Delete', cls: 'danger', run: () => { if (!confirmTwice()) return false; editTrip([{ t: 'del', p: path.slice(0, -1), i: path[path.length - 1] }], 'Deleted ' + (obj.title || obj.text || obj.label || title)); } }])
    ]);
  };
  if (kind === 'plan' || kind === 'plan-new') {
    const [di, list, i] = A, isNew = kind === 'plan-new';
    const obj = isNew ? { when: '', title: '', note: '', place: '', address: '', mapQuery: '' } : d.days[di][list][i];
    const other = list === 'plan' ? 'planB' : 'plan';
    const dayOpts = `<label class="field" for="f-moveday">DAY<select id="f-moveday">${d.days.map((x, j) => `<option value="${j}" ${j === di ? 'selected' : ''}>${esc(fmt(x.date))}${x.stop ? ' · ' + esc(stopById(d, x.stop).city) : ''}</option>`).join('')}</select></label><label class="field" for="f-movelist">PLAN<select id="f-movelist"><option value="plan" ${list === 'plan' ? 'selected' : ''}>Plan A</option><option value="planB" ${list === 'planB' ? 'selected' : ''}>Plan B</option></select></label>`;
    sheet(isNew ? 'Add to the plan' : 'Edit this stop', FIELDS.plan.map(([k, l]) => field(k, l, 'text', null, obj[k])).join('') + dayOpts, [
      { label: isNew ? 'Add' : 'Save for everyone', grow: 1, run: () => {
        const v = { ...obj, ...readFields(FIELDS.plan) }; if (!v.title) { toast('Give it a name first.'); return false; }
        const nd = +$('#f-moveday').value, nl = $('#f-movelist').value;
        const ops = [];
        if (!isNew && (nd !== di || nl !== list)) { ops.push({ t: 'del', p: ['days', di, list], i }); ops.push({ t: 'ins', p: ['days', nd, nl], i: 999, v }); }
        else if (isNew) ops.push({ t: 'ins', p: ['days', nd, nl], i: nd === di && nl === list ? i : 999, v });
        else ops.push({ t: 'set', p: ['days', di, list, i], v });
        editTrip(ops, (isNew ? 'Added ' : 'Edited ') + v.title + ' (' + short(d.days[nd].date) + (nl === 'planB' ? ', Plan B' : '') + ')');
        const fx = fxForText(v.title); if (fx) FX.maybe(fx, 0.5);
      } },
      ...(isNew ? [] : [{ label: 'Move to ' + (other === 'planB' ? 'Plan B' : 'Plan A'), cls: 'plain', run: () => { editTrip([{ t: 'del', p: ['days', di, list], i }, { t: 'ins', p: ['days', di, other], i: 999, v: obj }], 'Moved ' + obj.title + ' to ' + (other === 'planB' ? 'Plan B' : 'Plan A')); } },
        { label: '+ Add after', cls: 'plain', run: () => { setTimeout(() => openEditor(`plan-new:${di}:${list}:${i + 1}`), 30); } },
        { label: 'Delete', cls: 'danger', run: () => { if (!confirmTwice()) return false; editTrip([{ t: 'del', p: ['days', di, list], i }], 'Deleted ' + obj.title); } }])
    ]);
    return;
  }
  if (kind === 'headsup') { const [di, i] = A; const obj = { text: d.days[di].headsUp[i] }; sheet('Edit heads-up', field('text', 'Heads-up', 'textarea', null, obj.text), [{ label: 'Save for everyone', grow: 1, run: () => { const t = $('#f-text').value.trim(); editTrip([{ t: 'set', p: ['days', di, 'headsUp', i], v: t }], 'Edited a heads-up'); } }, { label: 'Delete', cls: 'danger', run: () => { editTrip([{ t: 'del', p: ['days', di, 'headsUp'], i }], 'Deleted a heads-up'); } }]); return; }
  if (kind === 'stay') {
    const [si] = A; const s = d.stops[si]; const obj = s.stay || { name: '', area: '', address: '' };
    const defs = FIELDS.stay;
    sheet(s.stay ? 'Edit the stay' : 'Add where we’re staying', defs.map(([k, l, t]) => field(k, l, t, null, obj[k])).join('') + field('meet', 'Meeting spot if we get separated', 'text', null, s.meet), [
      { label: 'Save for everyone', grow: 1, run: () => { const v = { ...obj, ...readFields(defs) }; if (!v.name) { toast('Add a name first.'); return false; } const meet = $('#f-meet').value.trim(); editTrip([{ t: 'set', p: ['stops', si, 'stay'], v }, { t: 'set', p: ['stops', si, 'status'], v: 'booked' }, { t: 'set', p: ['stops', si, 'meet'], v: meet }], 'Updated the ' + s.city + ' stay'); FX.maybe('confetti', 0.3); } }
    ]);
    return;
  }
  if (kind === 'meet') { const [si] = A; const s = d.stops[si]; sheet('Meeting spot', field('meet', 'Meeting spot in ' + s.city, 'text', null, s.meet), [{ label: 'Save for everyone', grow: 1, run: () => { editTrip([{ t: 'set', p: ['stops', si, 'meet'], v: $('#f-meet').value.trim() }], 'Set the ' + s.city + ' meeting spot'); } }]); return; }
  if (kind === 'step' || kind === 'step-new') { const [si, li, i] = A; const isNew = kind === 'step-new'; const obj = isNew ? { kind: 'taxi', title: '', note: '', address: '', driver: false } : d.stops[si].legs[li].steps[i]; simple(isNew ? 'Add a step' : 'Edit this step', FIELDS.step, ['stops', si, 'legs', li, 'steps', i], obj, { isNew, validate: v => v.title || (toast('Name the step first.'), false), after: v => { const fx = fxForText(v.title + ' ' + v.kind); if (fx) FX.maybe(fx, 0.5); } }); return; }
  if (kind === 'leg' || kind === 'leg-new') { const [si, li] = A; const isNew = kind === 'leg-new'; const obj = isNew ? { label: '', steps: [] } : d.stops[si].legs[li]; simple(isNew ? 'Add a section' : 'Edit section', [['label', 'Section name (like “Getting there · Thu, Mar 4”)']], ['stops', si, 'legs', li], obj, { isNew, validate: v => v.label || (toast('Name it first.'), false) }); return; }
  if (kind === 'sight' || kind === 'sight-new') {
    const [si, list, i] = A; const isNew = kind === 'sight-new'; const s = d.stops[si]; const cur = isNew ? '' : s[list][i];
    sheet(isNew ? 'Add a place in ' + s.city : 'Edit place', field('name', 'Place', 'text', null, cur) + field('list', 'List', 'select', ['doing', 'maybe', 'skip'], list).replace(/>doing</, '>Doing<').replace(/>maybe</, '>Maybe<').replace(/>skip</, '>Skipping<'), [
      { label: isNew ? 'Add' : 'Save for everyone', grow: 1, run: () => { const n = $('#f-name').value.trim(), l = $('#f-list').value; if (!n) return false; const ops = isNew ? [] : [{ t: 'del', p: ['stops', si, list], i }]; ops.push(isNew || l !== list ? { t: 'ins', p: ['stops', si, l], i: 999, v: n } : { t: 'set', p: ['stops', si, list, i], v: n }); if (!isNew && l === list) ops.shift(); editTrip(ops, (isNew ? 'Added ' : 'Edited ') + n + ' in ' + s.city); } },
      ...(isNew ? [] : [{ label: 'Delete', cls: 'danger', run: () => { editTrip([{ t: 'del', p: ['stops', si, list], i }], 'Removed ' + cur); } }])
    ]); return;
  }
  if (kind === 'ticket' || kind === 'ticket-new') { const isNew = kind === 'ticket-new'; const i = isNew ? d.tickets.length : A[0]; const obj = isNew ? { date: '', time: '', title: '', ref: '', where: '', status: 'booked' } : d.tickets[i]; simple(isNew ? 'Add a ticket' : 'Edit ticket', FIELDS.ticket, ['tickets', i], obj, { isNew, validate: v => { v.date = v.date || null; return v.title || (toast('Name the ticket first.'), false); }, after: () => FX.maybe('tickets', 0.5) }); return; }
  if (kind === 'deadline' || kind === 'deadline-new') { const isNew = kind === 'deadline-new'; const i = isNew ? d.deadlines.length : A[0]; const obj = isNew ? { date: '', text: '', done: false } : d.deadlines[i]; simple(isNew ? 'Add a deadline' : 'Edit deadline', FIELDS.deadline, ['deadlines', i], obj, { isNew, validate: v => { v.date = v.date || null; return v.text || (toast('Say what it is first.'), false); }, after: v => { if (v.done && !obj.done) FX.maybe('confetti', 0.6); } }); return; }
  if (kind === 'safety-meet') {
    const body = `<p class="sub" style="margin:0">A landmark that's easy to find, like the front of the hotel or a fountain.</p>` + d.stops.filter(x => x.id !== 'atlanta').map(x => field('meet-' + x.id, 'Meeting spot in ' + x.city, 'text', null, x.meet)).join('') + field('dad', 'Dad’s phone', 'tel', null, (d.contacts.find(c => c.label === 'Charles') || {}).phone) + field('mom', 'Mom’s phone', 'tel', null, (d.contacts.find(c => c.label === 'Jen') || {}).phone);
    sheet('If we get separated', body, [{ label: 'Save for everyone', grow: 1, run: () => {
      const ops = [];
      d.stops.forEach((x, i) => { const el = document.getElementById('f-meet-' + x.id); if (el && el.value.trim() !== (x.meet || '')) ops.push({ t: 'set', p: ['stops', i, 'meet'], v: el.value.trim() }); });
      ops.push(...contactOps(d, [['Charles', $('#f-dad').value.trim()], ['Jen', $('#f-mom').value.trim()]]));
      if (ops.length) editTrip(ops, 'Updated meeting spots and phone numbers');
    } }]);
    return;
  }
  if (kind === 'safety-help') {
    const body = HELP_LABELS.map((l, i) => field('help' + i, l, /policy/i.test(l) ? 'text' : 'tel', null, contactVal(d, l))).join('');
    sheet('Help numbers', body, [{ label: 'Save for everyone', grow: 1, run: () => {
      const ops = contactOps(d, HELP_LABELS.map((l, i) => [l, $('#f-help' + i).value.trim()]));
      if (ops.length) editTrip(ops, 'Updated help numbers');
    } }]);
    return;
  }
  if (kind === 'contact') { const i = A[0]; simple('Edit contact', FIELDS.contact, ['contacts', i], d.contacts[i], { noDelete: true }); return; }
  if (kind === 'journal' || kind === 'journal-new') { const isNew = kind === 'journal-new'; const i = isNew ? d.journal.length : A[0]; const obj = isNew ? { date: today(), who: (S.me && S.me.name) || 'Jen', text: '' } : d.journal[i]; simple(isNew ? 'Best part of today' : 'Edit highlight', FIELDS.journal, ['journal', i], obj, { isNew, validate: v => v.text || (toast('Write a line first.'), false), after: () => FX.maybe('stars', 0.5) }); return; }
  if (kind === 'packing' || kind === 'packing-new') { const isNew = kind === 'packing-new'; const i = isNew ? (d.packing || []).length : A[0]; const cur = isNew ? '' : d.packing[i]; sheet(isNew ? 'Add to packing list' : 'Edit item', field('item', 'Item', 'text', null, cur), [{ label: isNew ? 'Add' : 'Save', grow: 1, run: () => { const v = $('#f-item').value.trim(); if (!v) return false; editTrip(isNew ? [{ t: 'ins', p: ['packing'], i, v }] : [{ t: 'set', p: ['packing', i], v }], (isNew ? 'Added ' : 'Edited ') + v + ' (packing)'); } }, ...(isNew ? [] : [{ label: 'Delete', cls: 'danger', run: () => { editTrip([{ t: 'del', p: ['packing'], i }], 'Removed ' + cur + ' (packing)'); } }])]); return; }
  if (kind === 'expense') {
    const id = a[0]; const e = viewExpenses().find(x => x.id === id); if (!e) return;
    const catOpts = CATS.includes(e.cat) ? CATS : [e.cat, ...CATS];
    sheet('Fix this expense', field('date', 'Date', 'date', null, e.date) + field('time', 'Time', 'time', null, e.time) + field('amount', 'Amount', 'text', null, e.amount) + field('cur', 'Currency', 'select', ['EUR', 'CHF', 'USD'], e.cur) + field('cat', 'What for', 'select', catOpts, e.cat) + field('note', 'Note', 'text', null, e.note) + field('paidWith', 'Paid with', 'select', PAID, e.paidWith || 'Cash') + field('who', 'Who', 'select', SPENDERS, e.who || 'Jen'), [
      { label: 'Save for everyone', grow: 1, run: () => { const v = readFields([['date'], ['time'], ['amount'], ['cur'], ['cat'], ['note'], ['paidWith'], ['who']]); v.amount = parseFloat(String(v.amount).replace(',', '.')); if (!(v.amount > 0)) { toast('Amount needs to be a number.'); return false; } saveExpense(id, { ...v, city: e.city || '' }); } },
      { label: 'Delete', cls: 'danger', run: () => { if (!confirmTwice()) return false; saveExpense(id, null, true); } }
    ]); return;
  }
}
let confirmAt = 0;
function confirmTwice() { if (Date.now() - confirmAt < 4000) { confirmAt = 0; return true; } confirmAt = Date.now(); toast('Tap Delete again to confirm.'); return false; }

// ---------- "I'm lost" alerts ----------
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushOn = () => pushSupported() && Notification.permission === 'granted' && LS.get('push:on', false);
const timeOf = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const myAlerts = () => ((S && S.alerts) || []).filter(a => S.me && a.byEmail === S.me.email);
const otherAlerts = () => ((S && S.alerts) || []).filter(a => !(S.me && a.byEmail === S.me.email));
function lostHtml() {
  let h = `<button class="lostbtn" data-act="lost"><span class="disp">I’m lost</span><span>Alert everyone in the family</span></button>`;
  let status;
  if (pushOn()) status = `<span class="t">Alerts are on for this phone ✓</span><span class="sub">If someone presses the button, this phone gets a notification even when the app is closed.</span>`;
  else if (isIOS() && !isInstalled()) status = `<span class="t">Turn on alerts for this phone</span><span class="sub" style="color:var(--ink)">On iPhone this only works from the Home Screen app. Tap Share, then Add to Home Screen, open the app from there, come back to this screen and tap the button below.</span>`;
  else if (!pushSupported()) status = `<span class="t">This phone can’t get alerts</span><span class="sub" style="color:var(--ink)">The browser doesn’t support notifications. Alerts still show inside the app when it’s open.</span>`;
  else if (Notification.permission === 'denied') status = `<span class="t">Notifications are blocked</span><span class="sub" style="color:var(--ink)">Turn on notifications for this app in your phone’s Settings, then tap the button below.</span>`;
  else status = `<span class="t">Turn on alerts for this phone</span><span class="sub" style="color:var(--ink)">So this phone buzzes if someone in the family presses the button. Everyone should do this once.</span>`;
  h += `<div class="card" style="background:var(--lavs);display:flex;flex-direction:column;gap:6px">${status}${pushOn() ? '' : `<button class="btn" data-act="pushon" style="margin-top:4px">Turn on alerts</button>`}${ui.pushWho ? `<span class="sub">Alerts on for: ${ui.pushWho.length ? esc(ui.pushWho.join(', ')) : 'nobody yet'}</span>` : ''}</div>`;
  if (!ui.pushWhoAt || Date.now() - ui.pushWhoAt > 60000) { ui.pushWhoAt = Date.now(); api('push/status').then(r => { const was = JSON.stringify(ui.pushWho); ui.pushWho = r.emails; if (was !== JSON.stringify(r.emails) && location.hash === '#safety') render(); }).catch(() => {}); }
  return h;
}
const b64ToU8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
async function enablePush(quiet) {
  if (!pushSupported()) { if (!quiet) toast(isIOS() ? 'Add the app to your Home Screen first, then open it from there.' : 'This browser can’t get notifications.'); return; }
  try {
    const perm = quiet ? Notification.permission : await Notification.requestPermission();
    if (perm !== 'granted') { if (!quiet) toast('Notifications were not allowed. You can turn them on in Settings.'); render(); return; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) { const { key } = await api('push/key'); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) }); }
    await api('push/subscribe', { method: 'POST', body: JSON.stringify(sub) });
    LS.set('push:on', true); ui.pushWhoAt = 0;
    if (!quiet) { toast('Alerts are on for this phone.'); render(); }
  } catch (e) { if (!quiet) toast(e.net ? 'No signal. Try again when you have data.' : 'Could not turn on alerts: ' + e.message); }
}
function openLost() {
  ui.lostPhoto = null;
  sheet('Alert everyone?', `<p style="margin:0;font-size:15px">Every other phone in the family gets an alert that you’re lost. Then stay where you are if it’s safe.</p>${field('lostnote', 'Where are you? (optional)', 'text')}<input type="file" id="lost-photo" accept="image/*" capture="environment" hidden><div id="lost-photo-box">${lostPhotoHtml()}</div><label class="check"><input type="checkbox" id="lost-loc" checked><span>Share where I am on a map</span></label>`, [
    { label: 'Send alert', cls: 'rose', grow: true, run: () => { sendAlert(($('#f-lostnote') || {}).value || '', ($('#lost-loc') || {}).checked, ui.lostPhoto); } }
  ]);
}
function lostPhotoHtml() {
  return ui.lostPhoto
    ? `<div class="row" style="flex-wrap:nowrap;gap:12px;align-items:center"><img src="${ui.lostPhoto}" alt="Photo to send" style="width:84px;height:84px;object-fit:cover;border-radius:14px"><span class="grow sub" style="color:var(--ink)">This photo goes with the alert.</span><button class="btn plain" data-act="lostphoto" style="background:var(--lavs)">Retake</button></div>`
    : `<button class="btn sky" data-act="lostphoto" style="width:100%">📷 Add a photo of where you are</button>`;
}
// Shrinks the photo so it sends fast on weak signal (about 1000 px, roughly 150 KB).
function shrinkPhoto(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { const k = Math.min(1, 1000 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); let q = 0.7, out = c.toDataURL('image/jpeg', q); while (out.length > 600000 && q > 0.3) { q -= 0.15; out = c.toDataURL('image/jpeg', q); } res(out); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read that photo.')); };
    img.src = url;
  });
}
function getLoc() {
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    const t = setTimeout(() => res(null), 9000);
    navigator.geolocation.getCurrentPosition(p => { clearTimeout(t); res({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }); }, () => { clearTimeout(t); res(null); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
  });
}
async function sendAlert(note, share, photo) {
  toast('Sending alert…');
  const body = { note: String(note).trim().slice(0, 200), ...(photo ? { photo } : {}), ...(share ? (await getLoc()) || {} : {}) };
  try {
    const r = await api('alert', { method: 'POST', body: JSON.stringify(body) });
    S.alerts = [r.alert, ...((S.alerts || []).filter(a => a.id !== r.alert.id))]; LS.set('alert:pending', null);
    toast('Alert sent. Stay where you are if it’s safe.'); render();
  } catch (e) {
    if (e.net) { LS.set('alert:pending', body); toast('No signal. It will send the moment you get signal. Call or text if you can.'); }
    else toast('Alert not sent: ' + e.message + '. Call or text instead.');
    render();
  }
}
async function clearAlert(id) {
  try { const r = await api('alert/' + id + '/clear', { method: 'POST', body: '{}' }); S.alerts = r.alerts; toast('Cleared for everyone.'); }
  catch (e) { toast(e.net ? 'No signal. Try again in a moment.' : e.message); }
  render();
}
function renderAlerts() {
  const el = $('#alert'); if (!el) return;
  const pending = LS.get('alert:pending', null);
  const others = otherAlerts(), mine = myAlerts();
  let h = '';
  for (const a of others) {
    const map = a.lat != null ? `<a class="abtn" href="${maps(a.lat + ',' + a.lng)}" target="_blank" rel="noopener">Where they are</a>` : '';
    h += `<div class="alertcard"><b class="disp" style="font-size:19px">${esc(a.by)} is lost and needs help</b><span>Sent at ${esc(timeOf(a.at))}${a.note ? ': “' + esc(a.note) + '”' : ''}${a.lat != null && a.acc ? ` · location within about ${esc(a.acc)} m` : ''}</span>${a.hasPhoto ? `<a href="/api/alert/${esc(a.id)}/photo" target="_blank" rel="noopener"><img class="alertphoto" src="/api/alert/${esc(a.id)}/photo" alt="Photo from ${esc(a.by)}"></a>` : ''}<span class="row" style="gap:8px">${map}<button class="abtn" data-act="alertclear" data-id="${esc(a.id)}">Found them</button></span></div>`;
  }
  for (const a of mine) h += `<div class="alertcard mine"><b>You sent an alert at ${esc(timeOf(a.at))}.</b><span>The family has been told. Stay put if it’s safe.</span><span class="row"><button class="abtn" data-act="alertclear" data-id="${esc(a.id)}">I found everyone</button></span></div>`;
  if (pending) h += `<div class="alertcard mine"><b>Your alert is waiting for signal.</b><span>It sends the moment the phone connects. Call or text if you can.</span></div>`;
  el.innerHTML = h; el.hidden = !h;
  // Buzz once for each new alert from someone else.
  const seen = LS.get('alert:seen', []);
  const fresh = others.filter(a => !seen.includes(a.id));
  if (fresh.length) { if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 800]); LS.set('alert:seen', [...seen, ...fresh.map(a => a.id)].slice(-50)); }
}
async function pollAlerts() {
  if (document.hidden || !S) return;
  const pending = LS.get('alert:pending', null);
  if (pending) { try { const r = await api('alert', { method: 'POST', body: JSON.stringify(pending) }); LS.set('alert:pending', null); S.alerts = [r.alert, ...(S.alerts || [])]; toast('Your alert was sent.'); } catch (e) {} }
  try { const r = await api('alerts/latest'); if (JSON.stringify(r.alerts) !== JSON.stringify(S.alerts || [])) { S.alerts = r.alerts; renderAlerts(); } } catch (e) {}
}

// ---------- render ----------
function render() {
  const d = viewData();
  const v = $('#view');
  const r = (location.hash || '#today').slice(1);
  document.body.classList.toggle('editing', ui.editing && canEdit());
  const banner = $('#banner');
  if (!d) {
    v.innerHTML = netState === 'signin' ? `<div class="pad" style="padding-top:60px"><h1 style="font-size:32px">Please sign in</h1><p>Your sign-in expired. <a href="/" style="text-decoration:underline;font-weight:700">Tap here to sign in again</a>.</p></div>` : `<div class="pad" style="padding-top:60px"><h1 style="font-size:32px">${netState === 'offline' ? 'No signal yet' : 'Loading the trip…'}</h1><p class="sub">${netState === 'offline' ? 'Open the app once with signal and it will work offline after that.' : ''}</p></div>`;
    $('#tabs').innerHTML = ''; return;
  }
  renderAlerts();
  banner.hidden = !(ui.editing && canEdit());
  banner.innerHTML = 'Edit mode: tap anything to change it. <button data-act="editmode">Done</button>';
  const tab = ['today','trip','tickets','money','more'].includes(r) ? r : (r === 'safety' || r.startsWith('stay-') ? 'today' : 'more');
  const scrollY = window.scrollY;
  v.innerHTML = r === 'trip' ? viewTrip(d) : r === 'tickets' ? viewTickets(d) : r === 'money' ? viewMoney(d) : r === 'more' ? viewMore(d) : r === 'driver' ? viewDriver(d) : r.startsWith('stay-') ? viewStay(d, r.slice(5)) : r === 'safety' ? viewSafety(d) : r === 'bookings' ? viewBookings(d) : r === 'journal' ? viewJournal(d) : r === 'packing' ? viewPacking(d) : r === 'admin' ? viewAdmin(d) : viewToday(d);
  window.scrollTo(0, scrollY);
  document.querySelector('nav.tabs').hidden = r === 'driver';
  $('#tabs').innerHTML = ['today','trip','tickets','money','more'].map(k => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${svg(k, 22)}${k[0].toUpperCase() + k.slice(1)}</a>`).join('');
}

// ---------- events ----------
let press = null;
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-edit]'); if (!el || !canEdit() || el.dataset.tap) return;
  press = { el, x: e.clientX, y: e.clientY, t: setTimeout(() => { el.classList.remove('pressing'); ui.suppressClick = true; if (navigator.vibrate) navigator.vibrate(15); openEditor(el.dataset.edit); press = null; }, 520) };
  el.classList.add('pressing');
});
const cancelPress = () => { if (press) { clearTimeout(press.t); press.el.classList.remove('pressing'); press = null; } };
document.addEventListener('pointerup', cancelPress);
document.addEventListener('pointercancel', cancelPress);
document.addEventListener('pointermove', e => { if (press && (Math.abs(e.clientX - press.x) > 10 || Math.abs(e.clientY - press.y) > 10)) cancelPress(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-edit]') && canEdit()) e.preventDefault(); });

document.addEventListener('click', e => {
  if (ui.suppressClick) { ui.suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
  const sh = e.target.closest('[data-sheet]');
  if (sh) { if (sh.dataset.sheet === 'close') return closeSheet(); const a = $('#sheet')._actions[+sh.dataset.sheet]; if (a && a.run() !== false) closeSheet(); return; }
  if (e.target.id === 'sheet') return closeSheet();
  const ed = e.target.closest('[data-edit]');
  if (ed && (ed.dataset.tap || (ui.editing && canEdit()))) { e.preventDefault(); openEditor(ed.dataset.edit); return; }
  const dr = e.target.closest('[data-driver]');
  if (dr) { e.preventDefault(); SS.set('driver', dr.dataset.driver); SS.set('driverBack', location.hash || '#today'); location.hash = 'driver'; return; }
  const fxEl = e.target.closest('[data-fx]'); if (fxEl) { const k = fxForText(fxEl.dataset.fx); if (k) FX.maybe(k); }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, d = viewData();
  if (a === 'prev' && ui.day > 0) ui.day--;
  else if (a === 'next' && ui.day < d.days.length - 1) ui.day++;
  else if (a === 'planA') ui.planB[ui.day] = false;
  else if (a === 'planB') { ui.planB[ui.day] = true; FX.maybe('rain'); }
  else if (a === 'row') { const k = b.dataset.key; const opening = ui.openRow !== k; ui.openRow = opening ? k : null; if (opening) { const [di, l, i] = k.split(':'); const it = d.days[+di][l][+i]; const fx = it && fxForText(it.title + ' ' + (it.note || '')); if (fx) FX.maybe(fx); } }
  else if (a === 'stop') { const opening = ui.openStop !== b.dataset.stop; ui.openStop = opening ? b.dataset.stop : null; if (opening && FX_CITY[b.dataset.stop]) FX.maybe(FX_CITY[b.dataset.stop]); }
  else if (a === 'openstop') { ui.openStop = b.dataset.stop; return; }
  else if (a === 'lost') { openLost(); return; }
  else if (a === 'pushon') { enablePush(); return; }
  else if (a === 'lostphoto') { const f = $('#lost-photo'); if (f) { f.value = ''; f.click(); } return; }
  else if (a === 'alertclear') { clearAlert(b.dataset.id); return; }
  else if (a === 'countdown') { FX.maybe('confetti', 0.5); return; }
  else if (a === 'reveal') ui.reveal = !ui.reveal;
  else if (a === 'lang') ui.lang = b.dataset.v;
  else if (a === 'editmode') ui.editing = !ui.editing;
  else if (a === 'fx') LS.set('fx:on', !LS.get('fx:on', true));
  else if (a === 'cur') { ui.form.cur = b.dataset.v; }
  else if (a === 'paid') { ui.form.paid = b.dataset.v; }
  else if (a === 'who') { ui.form.who = b.dataset.v; }
  else if (a === 'driverdone') { location.hash = (SS.get('driverBack', '#today') || '#today').slice(1); return; }
  else if (a === 'copyjson') { const t = $('#trip-json'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => adminStatus('Copied.'), () => adminStatus('Select the text above and copy it.')); return; }
  else if (a === 'checkjson') { checkJson(); return; }
  else if (a === 'savejson') { saveJson(); return; }
  else return;
  render();
});
document.addEventListener('input', e => {
  if (e.target.id === 'x-amt') { ui.form.amount = e.target.value; const c = $('#x-conv'); const r = (S && S.rates) || {}; const amt = parseFloat(e.target.value); if (c && ui.form.cur !== 'USD' && r[ui.form.cur]) c.textContent = isNaN(amt) ? `1 ${ui.form.cur} ≈ $${r[ui.form.cur].toFixed(2)} today` : `≈ ${money(amt * r[ui.form.cur])} at today’s rate`; }
  if (e.target.id === 'x-other') ui.form.other = e.target.value;
});
document.addEventListener('change', e => {
  if (e.target.id === 'lost-photo' && e.target.files && e.target.files[0]) { shrinkPhoto(e.target.files[0]).then(d => { ui.lostPhoto = d; const box = $('#lost-photo-box'); if (box) box.innerHTML = lostPhotoHtml(); }, err => toast(err.message)); return; }
  if (e.target.id === 'x-cat') { ui.form.cat = e.target.value; render(); if (ui.form.cat === '__other') setTimeout(() => { const o = $('#x-other'); if (o) o.focus(); }, 30); }
  const p = e.target.dataset && e.target.dataset.pack; if (p != null) { LS.set('pack:' + p, e.target.checked); e.target.nextElementSibling.className = e.target.checked ? 'done' : ''; }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'expform') return;
  e.preventDefault();
  const f = ui.form; const amount = parseFloat(String(f.amount).replace(',', '.'));
  if (!(amount > 0)) { toast('Type the amount first.'); return; }
  const cat = f.cat === '__other' ? (f.other.trim() || 'Other') : f.cat;
  if (!f.who) { toast('Tap who paid.'); return; }
  const d = viewData(); const now = new Date(); const t = ymd(now);
  const day = d.days.find(x => x.date === t); const s = day && stopById(d, day.stop);
  saveExpense(uid(), { date: t, time: hm(now), amount, cur: f.cur, cat, note: '', paidWith: f.paid, who: f.who, city: s ? s.city : '' });
  ui.form.amount = ''; ui.form.other = '';
  toast('Saved ' + ({ EUR: '€', CHF: 'CHF ', USD: '$' }[f.cur]) + amount);
  FX.maybe(cat === 'Souvenirs' ? 'bag' : cat === 'Food' || cat === 'Drinks and snacks' ? fxFood(s ? s.country : '') : cat === 'Trains and flights' ? 'train' : 'coins');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

function adminStatus(m) { const s = $('#admin-status'); if (s) s.textContent = m; }
function parseNew() { try { const o = JSON.parse($('#new-json').value); if (!o || !Array.isArray(o.days) || !Array.isArray(o.stops)) throw new Error('It needs days and stops.'); return o; } catch (err) { adminStatus('That isn’t valid trip data: ' + err.message); return null; } }
function checkJson() { const o = parseNew(); if (!o) return; const cur = D(); const changed = Object.keys({ ...cur, ...o }).filter(k => k !== 'changeLog' && JSON.stringify(cur[k]) !== JSON.stringify(o[k])); adminStatus(`Looks good: ${o.days.length} days, ${o.stops.length} stops. Changed sections: ${changed.length ? changed.join(', ') : 'none'}.`); }
async function saveJson() {
  const o = parseNew(); if (!o) return;
  adminStatus('Saving…');
  try { o.changeLog = D().changeLog || []; const r = await api('trip', { method: 'PUT', body: JSON.stringify({ data: o, baseVersion: S.trip.version, summary: ($('#change-summary').value || 'Updated from Claude').slice(0, 200), via: 'claude' }) }); S.trip.data = r.data; S.trip.version = r.version; LS.set('cache:state', S); adminStatus('Saved. Version ' + r.version + '. Everyone will see it within a minute.'); $('#trip-json').value = JSON.stringify(r.data, null, 1); }
  catch (err) { if (err.status === 409) { await sync(true); adminStatus('Someone changed the trip in the app while you were working. Copy the current data again, merge, and save.'); render(); } else adminStatus('Not saved: ' + (err.net ? 'no connection.' : err.message)); }
}

window.addEventListener('hashchange', () => { closeSheet(); ui.reveal = false; render(); window.scrollTo(0, 0); if (location.hash === '#tickets') FX.maybe('tickets', 0.3); });
window.addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden && $('#sheet').hidden && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) sync(); }, 30000);
setInterval(pollAlerts, 12000);
window.addEventListener('online', pollAlerts);
render();
sync().then(() => { if (pushOn()) enablePush(true); pollAlerts(); });
}
