# DEPLOY HANDOFF — nobirhossen.xyz directory site (Vercel-served, GitHub = code only)

Prepared 2026-12-12. For the main agent's browser steps. Nobir's rule: NOTHING served from
GitHub Pages; Vercel pulls from GitHub and serves everything, functions included.
Sequence is mandatory: build → deploy → verify → DNS switch → Pages off.
Do NOT disable Pages or change DNS before the Vercel deployment is verified live.

## Verified current state (2026-12-12 ~00:10 +06)

- `nobirhossen.xyz` + `www` currently served by **GitHub Pages** (Server: GitHub.com).
  Apex DNS A = 185.199.108.153 / .109.153 / .110.153 / .111.153 (Pages IPs, TTL 1800).
  `www` CNAME → `nobir11.github.io.` DNS host: Spaceship (SOA launch1.spaceship.net).
- Repo `Nobir11/nobir11.github.io` has Pages ON + `CNAME` file = `nobirhossen.xyz`.
- Repo `Nobir11/ai-visibility-audit` also has Pages ON; static copy live at
  `nobirhossen.xyz/ai-visibility-audit/` (200). This URL would 404 after DNS switch —
  the new site's `vercel.json` already carries a redirect for `/ai-visibility-audit`
  → `https://ai-visibility-audit-growthy.vercel.app/`, so it survives the switch.
- Existing Vercel projects already live:
  - `https://nobir11githubio.vercel.app/` — old site, byte-identical to Pages copy.
    Keep as rollback; do not attach the domain to it (new directory replaces it).
  - `https://ai-visibility-audit-growthy.vercel.app/` — audit tool; `/api/audit`
    verified alive (GET 405, POST validation 400). Second domain on same project:
    `racing-zircon-svi6qmo.vercel.app`. Do NOT use `ai-visibility-audit.vercel.app`
    (another team's, 404 DEPLOYMENT_NOT_FOUND).
- `nobirstrategy.online` is on Netlify, separate — do not touch.
- New directory site: local repo `~/workspace/nobirhossen-xyz/` (git init done,
  commit `d5f1fd2` + status.js tools-list fix after; static, no build step,
  `api/status.js` function, security headers in `vercel.json`).
- SSH push from VM is network-blocked (proxy resets ssh.github.com:443). Push route:
  GitHub connector `push_files` (approval card) or Nobir's own machine. HTTPS read works.

## Step 1 — Push directory code to GitHub (code only)

1. Create new public repo `Nobir11/nobirhossen-xyz` (no README/license init — repo
   already has commits locally; if creating via web UI, leave it empty).
2. Push `~/workspace/nobirhossen-xyz/` contents to `main`. Via connector `push_files`
   if SSH still blocked: files = index.html, assets/styles.css, assets/main.js,
   api/status.js, vercel.json, robots.txt, sitemap.xml, README.md, .gitignore,
   DEPLOY-HANDOFF.md.
3. Also sync waiting local fixes to their repos (see "GitHub sync queue" below).
4. Do NOT enable GitHub Pages on the new repo. Ever.

## Step 2 — Vercel project import

1. vercel.com → Add New → Project → Import `Nobir11/nobirhossen-xyz`.
2. Framework preset: **Other**. Root directory: `./`. No build command, no output
   directory override (static + `api/` functions auto-detected). No env vars needed.
3. Deploy. Verify on the `*.vercel.app` URL before touching domains:
   - `/` loads, title "Nobir Hossen — Social Media Marketing Strategist"
   - `/api/status` returns JSON `{"site":"nobirhossen.xyz",...,"tools":8,"status":"ok"}`
   - `/ai-visibility-audit` redirects to the audit tool
   - Response headers include X-Content-Type-Options, X-Frame-Options, CSP
   - Visual check on mobile width (no screenshot was possible in the VM)

## Step 3 — Add domains in Vercel

1. Project → Settings → Domains → Add `nobirhossen.xyz` (apex, primary).
2. Add `www.nobirhossen.xyz`, set it to **Redirect to nobirhossen.xyz** (308).
3. Vercel will show the exact DNS records it wants. **Copy those values from the
   dashboard** — do not rely on memory. Expected shape (verify against dashboard):
   - Apex: `A  @  76.76.21.21`
   - www: `CNAME  www  cname.vercel-dns.com`
   (Vercel may instead offer nameserver delegation — prefer the A/CNAME records so
   Spaceship stays DNS host and rollback stays one edit away.)

## Step 4 — DNS switch at Spaceship (only after Step 2 verified)

Spaceship → Domain List → nobirhossen.xyz → DNS / Advanced DNS:
1. DELETE the four apex A records pointing to 185.199.108–111.153 (GitHub Pages).
2. DELETE the `www` CNAME → `nobir11.github.io.`
3. ADD apex `A @ <value from Vercel dashboard>` (expected 76.76.21.21).
4. ADD `CNAME www <value from Vercel dashboard>` (expected cname.vercel-dns.com).
5. Leave MX/TXT/other records untouched. TTL: keep default (or 1800 to match current).
6. Wait for propagation (TTL 1800 → up to ~30 min), then verify:
   - `https://nobirhossen.xyz/` → 200, `Server: Vercel`, new directory content
   - `https://www.nobirhossen.xyz/` → 308 → apex
   - `https://nobirhossen.xyz/api/status` → JSON ok
   - `https://nobirhossen.xyz/ai-visibility-audit` → redirect to audit tool, loads
   - Vercel dashboard shows both domains "Valid Configuration" + SSL issued

## Step 5 — Turn GitHub Pages OFF (only after Step 4 verified live on Vercel)

For BOTH repos — `Nobir11/nobir11.github.io` and `Nobir11/ai-visibility-audit`:
1. Repo → Settings → Pages → Build and deployment → Source → **None** → Save.
2. Confirm `nobir11.github.io/` no longer serves the site (404/redirect gone) and
   `nobirhossen.xyz` still serves from Vercel (it must — DNS no longer points at Pages).
3. Optionally delete the `CNAME` file from `nobir11.github.io` repo afterwards
   (harmless either way once Pages is off; code stays in GitHub as archive).
4. Update repo homepage fields: `nobir11.github.io` repo → https://nobirhossen.xyz;
   `ai-visibility-audit` repo → https://ai-visibility-audit-growthy.vercel.app
   (already set). `nobir-portfolio` homepage points to a dead deployment
   (nobir-portfolio.vercel.app 404) — clear or fix it.

## Rollback (if anything breaks after DNS switch)

- Fastest: in Spaceship, restore apex A = 185.199.108.153/.109.153/.110.153/.111.153
  and www CNAME = nobir11.github.io. (Pages must still be ON — another reason
  Step 5 goes last.) Old site returns within TTL.
- Or attach domains to the existing `nobir11githubio` Vercel project (old site copy
  already live there) — serves old content from Vercel instead of Pages.

## GitHub sync queue (local fixes waiting to push, 2026-12-12)

SSH is blocked; use connector push_files with approval, per repo:
- `website-audit-cli`: package.json (main + files whitelist), .gitignore (.env coverage)
- `content-system-cli`: package.json (main + files), .gitignore — note local .git has
  no remote and remote HEAD 9aedc5fc is ahead (CI matrix); apply file contents, don't force
- `thread-splitter`, `hook-scorer`: package.json metadata + files, README npx lines, .gitignore
- `content-calendar-generator`, `linkedin-text-formatter`, `og-meta-checker`: .gitignore only
- `nobir11.github-io`: new .gitignore (also pull CNAME commit 03eac145 down locally)
- `ai-visibility-audit`: new .gitignore in deploy copy — CAUTION: local
  `~/workspace/ai-visibility-audit/serverless/` is an OLDER Netlify copy; the live
  Vercel `/api/audit` source lives in the GitHub repo (api/audit.js), not locally.
  Never redeploy the audit from the local serverless folder; it would lose /api/audit.
  The deploy copy at `~/workspace/sprint-7day/ai-visibility-audit-deploy/` also has a
  pre-existing uncommitted api/audit.js modification — review before any push.

## npm publish (after account + auth/token done by main agent)

All four names verified free on registry 2026-12-12 (404). Packages tested:
tests pass (27/27, 35/35, 10/10, 10/10), pack dry-runs clean, no secrets.
Decision first: thread-splitter + hook-scorer are v0.1.0 — bump to 1.0.0 before
first publish if Nobir wants uniform 1.0.0 (a published version can never be reused).

```bash
cd ~/workspace/sprint-7day/github-new-repos/website-audit-cli && npm publish --access public
cd ~/workspace/sprint-7day/github-new-repos/content-system-cli && npm publish --access public
cd ~/workspace/sprint-7day/github-new-repos/thread-splitter && npm publish --access public
cd ~/workspace/sprint-7day/github-new-repos/hook-scorer && npm publish --access public
# verify
npm view website-audit-cli version && npx -y website-audit-cli --help
npm view content-system-cli version && npx -y content-system-cli --help
npm view thread-splitter version && npx -y thread-splitter --help
npm view hook-scorer version && npx -y hook-scorer --help
```

After publish: update directory site badges "GitHub · npm soon" → "npm · GitHub"
(index.html, 4 cards) and push — Vercel auto-deploys from GitHub.

## Security notes carried over

- Full secret scan 2026-12-12: NO real secret in any repo/tool code; no rotation
  needed. Supabase publishable key in old site is public-by-design (RLS-governed).
- Two medium hardening items in the OLD Netlify audit functions (ai-pass.js CORS *
  no rate limit; fetch-site.js SSRF guard gaps) — only relevant if that Netlify copy
  is ever revived; live Vercel /api/audit is well-guarded (POST-only, caps, env key).
- .gitignore .env coverage added across all tool repos (in sync queue above).
