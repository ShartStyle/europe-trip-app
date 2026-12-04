# Europe Trip 2027 app

This is the family's phone app for the March 2027 trip (Paris, Zermatt, Milan, Verona, Venice, Rome). It shows:

- Today's plan, with a Plan A and Plan B for each day
- Door-to-door steps for every stop
- Tickets
- A shared expense log that converts euros and Swiss francs
- A "Show the driver" address screen
- Safety info and a few small surprise animations

Jen and Charles can edit anything by long-pressing it. The girls can view everything but can't change it.

## How it works

- **The website** is everything in `public/`. Cloudflare Pages hosts it and redeploys on its own whenever this repo changes.
- **The server code** is `functions/api/[[path]].js`. It stores the trip and the expenses in a Cloudflare D1 database. The database sets itself up on first use from `seed/trip.json` and `seed/expenses.json`.
- **The sign-in gate** is Cloudflare Access. Only the four family email addresses get in. Each person signs in with a one-time code sent to their email.
- **Exchange rates** come from the European Central Bank (via frankfurter.app), with open.er-api.com as a backup. They refresh every 6 hours.

All of this fits in Cloudflare's free tiers.

## One-time setup (about 20 minutes)

Cloudflare moves its buttons around now and then. If a name below doesn't match exactly, look for the closest thing.

### 1. Put the site on Cloudflare Pages

1. Sign in at dash.cloudflare.com, or create a free account.
2. Go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Connect GitHub and pick **ShartStyle/europe-trip-app**.
4. Use these build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Build output directory: `public`
5. Click **Save and Deploy**. Your address will be something like `europe-trip-app.pages.dev`. Write it down.

### 2. Create the database

1. Go to **Storage & Databases → D1 → Create database**. Name it `europe-trip`.
2. Open the Pages project and go to **Settings → Bindings → Add → D1 database**.
3. Set the variable name to `DB` (exactly that) and pick `europe-trip`. Save.

### 3. Lock it to the family (Cloudflare Access)

1. In the left menu, open **Zero Trust**. The first time, it asks for a team name, like `ourfamily`. That name becomes `ourfamily.cloudflareaccess.com`, so write it down.
   - Choose the **Free** plan. Cloudflare may ask for a card on file even for the free plan.
2. Go to **Access → Applications → Add an application → Self-hosted**.
3. Fill in the application:
   - **Name:** Europe Trip
   - **Session duration:** 1 month, so nobody has to sign in again mid-trip
   - **Domain:** your pages.dev address from step 1
   - Add a second domain, `*.europe-trip-app.pages.dev`, to cover preview copies
4. Add a policy:
   - **Name:** Family
   - **Action:** Allow
   - **Include → Emails:** all four family email addresses
5. For the login method, keep **One-time PIN**. Save.
6. Open the application again and copy the **Application Audience (AUD) Tag**.

### 4. Tell the app who's who

Go to the Pages project's **Settings → Variables and Secrets** and add these, for Production:

| Name | Value |
|---|---|
| `TEAM_DOMAIN` | `ourfamily.cloudflareaccess.com` (your team name) |
| `POLICY_AUD` | the AUD tag from step 3 |
| `EDITORS` | `jen@email.com,charles@email.com` |
| `NAMES` | `jen@email.com=Jen,charles@email.com=Charles,jocelyn@email.com=Jocelyn,caitlin@email.com=Caitlin` |

Then go to **Deployments**, open the latest one, and click **Retry deployment** so the settings take effect.

### 5. Put it on everyone's phone

1. Open the address on each phone.
2. Enter that person's email, then the code that arrives.
3. Add it to the home screen:
   - **iPhone:** Share → Add to Home Screen
   - **Android:** menu → Add to Home screen / Install app

After it has opened once with signal, it also works offline, showing the last saved copy.

## Updating the trip from Claude

Jen's Claude uses the hidden **Trip data** page at `/#admin`. You can also reach it from More → Trip data. It copies the current data, merges in what changed in her chats (keeping anything you edited in the app), pastes it back, and saves. Her `trip-app` skill explains the steps.

## Changing who can edit

Edit `EDITORS` in step 4, then retry the deployment.

## Local testing

```
npx wrangler pages dev public --d1 DB=europe-trip
```

Put `DEV_USER=you@email.com` and `EDITORS=you@email.com` in a `.dev.vars` file. This skips the sign-in check on your own computer only. Never set `DEV_USER` in Cloudflare.
