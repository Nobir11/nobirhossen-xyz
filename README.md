# nobirhossen.xyz — portfolio directory

A static-first directory site for **Nobir Hossen**, Social Media Marketing
Strategist (Dhaka, Bangladesh), founder of Growthy Social. One page that
collects the tools, assets/products, social profiles and verified proof
numbers, and points to the main site at https://nobirstrategy.online.

Positioning: "I build content systems that turn attention into trust &
client conversations."

## Hosting model (important)

- **GitHub = code only.** Nothing is served from GitHub Pages.
- **Vercel serves everything**, static files and the `/api/status`
  serverless function included. Vercel pulls from the GitHub repo on push.
- There are no GitHub Pages links anywhere on the site. Tool links go to
  GitHub repositories, npm, or the live Vercel API only.

## Structure

```
.
├── index.html          # the whole page (hero, tools, assets, follow, proof)
├── assets/
│   ├── styles.css      # brand: white, orange #FF6A00, #111111, #6B7280, #ECECEC
│   └── main.js         # tiny progressive enhancement; page works without JS
├── api/
│   └── status.js       # Vercel serverless function: GET /api/status
├── vercel.json         # clean URLs, security + cache headers
├── robots.txt
├── sitemap.xml
├── .gitignore
└── README.md
```

No build step. Plain HTML/CSS/JS, mobile-first. Fonts: Inter + Poppins from
Google Fonts with `display=swap` and system-font fallbacks. Favicon is an
inline SVG orange dot/monogram (data URI in `index.html`).

## API

`GET /api/status` returns JSON, no secrets, no user input echoed:

```json
{"site":"nobirhossen.xyz","owner":"Nobir Hossen","tools":5,"timestamp":"…","status":"ok"}
```

Non-GET/HEAD methods return `405`.

## Deploy (cutover sequence — order matters)

Do not touch the old site until the new one is verified live.

1. Push this folder to its GitHub repository (code hosting only).
2. In Vercel: **Add New → Project → Import** that GitHub repo.
   Framework preset: **Other**. No build command, no output directory
   override (root is served as-is). Deploy.
3. In the Vercel project: **Settings → Domains**, add both
   `nobirhossen.xyz` and `www.nobirhossen.xyz`. Set the apex
   (`nobirhossen.xyz`) as the primary domain and let Vercel redirect
   `www` to it at the domain level (that is why `vercel.json` carries no
   www redirect — Vercel handles it once both domains are attached).
4. At **Spaceship** (DNS host for the domain), add the DNS records Vercel
   shows for the apex and `www` exactly as displayed in the Vercel
   dashboard. Do not guess record values; copy them from Vercel.
5. Wait for DNS to propagate, then verify live:
   - `https://nobirhossen.xyz/` loads this page over HTTPS.
   - `https://www.nobirhossen.xyz/` redirects to the apex.
   - `https://nobirhossen.xyz/api/status` returns the JSON above.
   - Response headers include the security headers from `vercel.json`.
6. **Only after the live check passes:** disable GitHub Pages on the old
   repository (old repo → Settings → Pages → unpublish/disable), so
   nothing is served from GitHub Pages anymore. Keep the old repo itself
   as code/history unless Nobir says otherwise.

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000/
```

Note: the plain Python server does not run `api/status.js`; that function
runs on Vercel (or locally via `vercel dev` if the Vercel CLI is installed).

## Content rules

- Only verified facts and numbers, each proof figure labelled with source
  and check date.
- No invented metrics, handles, testimonials or URLs.
- Social section is a follow/updates directory, not a live feed.
