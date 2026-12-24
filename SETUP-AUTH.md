# Google Member Login + Admin — Setup (nobirhossen.xyz)

Code is live-ready. Login activates when 3 environment variables are set in Vercel.
Until then `/login/` honestly shows "Login setup is finishing" — no fake login.

## Architecture
- `/login/` — Google Identity Services button (client ID from `GET /api/auth/config`)
- `POST /api/auth/google` — server verifies the Google ID token (JWKS signature,
  issuer, audience, expiry, verified email), then sets a signed session cookie
  (HS256 JWT, httpOnly + Secure + SameSite=Lax, 7 days)
- `GET /api/auth/me` — member profile + role, or 401
- `POST /api/auth/logout` — clears the session cookie
- `GET /api/auth/admin` — admin-only system status (403 for members)
- `/dashboard/` — member hub (all resources, saved items per member email)
- `/admin/` — separate admin system (allowlist only)
- Roles are decided server-side only: any Google account = member;
  email in `ADMIN_EMAILS` = admin. No client secret is needed for this flow.
- No member database yet (phase 2): member list/counts are not shown or invented.

## Step 1 — Create the Google OAuth client (Nobir, ~5 minutes, his own sign-in)
1. Open https://console.cloud.google.com/apis/credentials and sign in with the
   Google account that should own the app (recommended: nobir.contact@gmail.com).
2. Create/select a project, e.g. `nobirhossen-xyz`.
3. Configure the OAuth consent screen: External, app name `Nobir Hossen`,
   support email = your email, developer contact = your email. Publish it
   (or add test users while in Testing).
4. Create credentials → OAuth client ID → Web application.
   Name: `nobirhossen.xyz web`.
   Authorized JavaScript origins:
   - `https://nobirhossen.xyz`
   - `https://www.nobirhossen.xyz`
   Authorized redirect URIs: none needed for this flow.
5. Copy the Client ID (ends with `.apps.googleusercontent.com`).
   The client secret is NOT needed by this site — do not paste it anywhere here.

## Step 2 — Set Vercel environment variables
Vercel → project `nobirhossen-xyz` → Settings → Environment Variables
(Production + Preview), then redeploy:
- `GOOGLE_CLIENT_ID` = the Client ID from Step 1
- `SESSION_SECRET` = a long random string (32+ characters; generate one and
  paste it only into Vercel, never into chat or the repo)
- `ADMIN_EMAILS` = `nobir.contact@gmail.com` (comma-separated for more admins)

## Step 3 — Verify
1. Open https://nobirhossen.xyz/login/ — the Google button appears.
2. Sign in with any Google account → lands on `/dashboard/` with name/photo.
3. Sign in with an `ADMIN_EMAILS` account → nav shows Admin, `/admin/` opens.
4. A non-admin member opening `/admin/` sees Access denied.
5. Sign out → `/dashboard/` redirects back to `/login/`.
