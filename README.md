# The Coldham Manor BnB 🦈

A Booking-style welcome guide for our guest room in Headington, Oxford. It's a parody, but it's also useful: guests can see the availability calendar, request dates on WhatsApp, read the house info and the Oxford guide, and unlock private details with a guest code.

- **Stack:** plain HTML/CSS/JS (no build step) + one Cloudflare Worker + Workers KV. Runs on the free tier.
- **Visitors** can only read. There are no accounts, comments or forms, apart from the guest-code box.
- **Hosts** edit everything at **`/admin`**: calendar, reviews, house info, Oxford guide, contact, and the private guest details.

## How the privacy works

| What | Where it lives | In this public repo? |
|---|---|---|
| Code, layout, public text (area, Shark, guide, reviews) | Repo (`src/seed.js`) until first save, then KV | Yes (nothing sensitive) |
| Full address, Wi-Fi name and password, UK phone numbers, extra details (door code…) | KV only, entered in `/admin` → 🔒 Guest details | **Never** |
| Uploaded photos | KV (public, like the rest of the listing) | No |
| `GUEST_CODE`, `ADMIN_PASSWORD`, `SESSION_SECRET` | Cloudflare Worker secrets | **Never** |
| Local test values | `.dev.vars` | **Never** (git-ignored) |

- Private details are sent to the browser only after the server checks the guest code. Viewing the page source or reading this repo shows nothing.
- Sessions are signed HttpOnly cookies: 14 days for guests, 12 hours for admin.
- Wrong codes and passwords are limited to 5 attempts per IP per 15 minutes.
- **Changing `GUEST_CODE` logs out every guest straight away.** That's handy after each visit.
- The site sends `noindex` headers, so search engines won't list it.

## Project layout

```
src/worker.js        API: /api/content, guest code, admin login + save, photo upload
src/seed.js          Starting content (public, so placeholders only for private bits)
public/              Static site served by Workers Static Assets
  index.html app.js styles.css
  admin/             The /admin editor
  img/               Photos (metadata already stripped)
  _headers           Security headers (CSP etc.)
wrangler.jsonc       Cloudflare config (Worker + assets + KV binding)
.dev.vars.example    Template for local secrets
```

## 1. One-time setup on your computer

You need **Node.js 20 or newer** (Wrangler 4 refuses to run on 18).

```bash
node -v                          # check the version first
# macOS: brew install node       # or install from https://nodejs.org (LTS)
cd coldham-manor
npm install
```

## 2. Run it locally

```bash
cp .dev.vars.example .dev.vars   # local-only passwords; edit if you like
npm run dev                      # → http://localhost:8787
```

- Site: http://localhost:8787
- Admin: http://localhost:8787/admin (password from `.dev.vars`, default `change-me-admin`)
- Guest code: `shark` locally

Local KV is a simulation stored in `.wrangler/`, so you can play freely.

## 3. Create a Cloudflare account and deploy (free)

1. Sign up at https://dash.cloudflare.com/sign-up (the free plan is enough).
2. Log Wrangler in. This opens a browser:
   ```bash
   npx wrangler login
   ```
3. Create the KV namespace:
   ```bash
   npx wrangler kv namespace create KV
   ```
   Copy the `id` it prints into `wrangler.jsonc`, replacing `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`. The id isn't a secret, so committing it is fine.
4. Deploy:
   ```bash
   npm run deploy
   ```
   Wrangler prints your URL, something like `https://coldham-manor.<your-subdomain>.workers.dev`.
5. Set the three secrets. Each command prompts you to type or paste the value, which isn't saved anywhere locally:
   ```bash
   npx wrangler secret put ADMIN_PASSWORD     # a strong password, only for you and Yael
   npx wrangler secret put GUEST_CODE         # something easy to text a guest, e.g. "biscuits42"
   openssl rand -base64 48                    # generates a random value…
   npx wrangler secret put SESSION_SECRET     # …paste it here
   ```
6. Open `https://…workers.dev/admin`, log in, and fill in:
   - **🔒 Guest details:** address, Wi-Fi name and password, UK numbers
   - **💬 Contact:** both WhatsApp numbers with the country code (`+972 …`)
   - **📅 Calendar:** delete the demo "bin day" entry and add real bookings

   Then click **Save changes**. Edits can take up to about a minute to appear everywhere, because KV caches at the edge.

### Day-to-day

- **Change the guest code** (for example after a visit): `npx wrangler secret put GUEST_CODE`
- **Add photos:** `/admin` → 🏠 Listing & room → Photos → **📷 Upload photos**, add a description, then **Save changes**. Photos are shrunk to 1600px in your browser, and the GPS/location data phones add is removed before upload. The first 4 show on the page; the rest appear under "Show all photos". Removing a photo and saving deletes it from storage too.
- **Door code, spare key, bin day…:** `/admin` → 🔒 Guest details → Extra details. Only people with the guest code can see these.
- **Code or style changes:** edit, then `npm run deploy`.

## 4. GitHub

The code lives at **https://github.com/guycold/coldham-manor**. It's safe to keep public: secrets and private details are never in the repo, and `.dev.vars` is git-ignored.

```bash
git add -A && git commit -m "Describe the change" && git push
```

Optional: in the Cloudflare dashboard, go to **Workers & Pages → coldham-manor → Settings → Build** and connect the GitHub repo. Every push to `main` then deploys automatically.

## 5. Custom domain (later)

Buy a domain (Cloudflare Registrar sells at cost, roughly £8–10 a year for a `.com`). Then go to **Workers & Pages → coldham-manor → Settings → Domains & Routes → Add → Custom domain**. Cloudflare sets up DNS and HTTPS for you.
