# Member + Admin System — Setup (nobirhossen.xyz)

Live architecture:
- `/login/` Google OAuth redirect flow (no third-party script), server verifies ID token
- `/dashboard/` member profile (mandatory phone/profession/about), granted access, saved, all resources
- `/admin/` admin-only: members list/search/detail, add/remove/restore, grant/revoke resource,
  send access/invite, system status, quick links. Normal members never see any admin link.
- Roles server-side only from `ADMIN_EMAILS`. Removed members cannot sign in.
- APIs: `/api/profile`, `/api/my-access`, `/api/admin/members`, `/api/admin/member-action`,
  `/api/auth/google|me|config|logout|admin`. Admin APIs 403 for members, audit-logged.

## Env vars (Vercel → nobirhossen-xyz → Settings → Environment Variables, Production+Preview, redeploy)
Already set: `GOOGLE_CLIENT_ID`, `SESSION_SECRET`, `ADMIN_EMAILS`
(nobir.contact@gmail.com, nobirdhaka610@gmail.com, nobirhossen075@gmail.com)

Still needed for member database:
- `SUPABASE_URL` = https://<project-ref>.supabase.co
- `SUPABASE_SERVICE_ROLE_KEY` = service_role key (server only, never browser/chat/repo)
Optional email sending:
- `RESEND_API_KEY`, `RESEND_FROM` (verified sender). Without it invites are recorded
  as `queued` and access is still granted; no email is claimed sent.

## Supabase steps
1. Create/select project, open SQL Editor, run `supabase/schema.sql` once
   (profiles, access_grants, invites, admin_audit; RLS on, no public policies).
2. Project Settings → API: copy Project URL + service_role key into Vercel env above.
3. Redeploy. Verify: admin `/admin/` shows Member database = Connected,
   member login creates a profile row, profile save works.

## Profile picture
Compressed square data URL (512px JPEG, <=300KB) stored in `profiles.picture_url`.
No Storage bucket needed; can migrate to Supabase Storage later.

## Security notes
- Session cookie httpOnly+Secure+SameSite=Lax, 7 days; role re-derived every request.
- CSP allows Google profile images only (`*.googleusercontent.com`); frame-ancestors none.
- Basic in-memory rate limits on auth/profile/admin POSTs (per warm instance).
- Service-role key bypasses RLS: keep it only in Vercel env.
