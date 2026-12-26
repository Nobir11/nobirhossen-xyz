// POST /api/auth/google { credential } — verify Google ID token, upsert member
// profile in Supabase (when connected), block removed members, set session cookie.
const { configured, verifyGoogleIdToken, signSession, setSessionCookie, roleFor, json, sameOrigin } = require("../_lib/auth");
const { dbConfigured, upsertOnLogin, rateLimited, clientIp, readBody } = require("../_lib/db");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return json(res, 403, { error: "bad_origin" });
  if (!configured()) return json(res, 503, { error: "login_not_configured" });
  if (rateLimited("google:" + clientIp(req), 20, 10 * 60 * 1000)) {
    return json(res, 429, {
      error: "too_many_requests",
      message: "Too many sign-in attempts. Wait a few minutes, then try again.",
    });
  }
  const body = readBody(req);
  const credential = body.credential;
  if (!credential) return json(res, 400, { error: "missing_credential" });
  let p;
  try {
    p = await verifyGoogleIdToken(credential, typeof body.nonce === "string" ? body.nonce : null);
  } catch {
    return json(res, 401, {
      error: "invalid_token",
      message: "Google sign-in could not be verified. Please try again.",
    });
  }
  const user = { sub: p.sub, email: String(p.email).toLowerCase(), name: p.name || "", picture: p.picture || "" };
  let profile = null;
  if (dbConfigured()) {
    try {
      const result = await upsertOnLogin(user);
      if (result.removed) {
        return json(res, 403, {
          error: "account_removed",
          message: "This member account has been removed by the admin. Contact nobir.contact@gmail.com if you believe this is a mistake.",
        });
      }
      profile = result.profile;
      if (profile) {
        user.name = profile.name || user.name;
        user.picture = profile.picture_url || user.picture;
      }
    } catch {
      // Database hiccup must not lock members out; session still issues.
      profile = null;
    }
  }
  setSessionCookie(res, signSession(user));
  return json(res, 200, {
    ok: true,
    user: { ...user, role: roleFor(user.email) },
    profileComplete: profile ? Boolean(profile.phone && profile.profession && profile.about) : null,
    dbConfigured: dbConfigured(),
  });
};
