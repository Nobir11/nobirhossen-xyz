// GET /api/auth/me — current member + server-derived role, or 401.
// Role is always re-derived from ADMIN_EMAILS; removed members get 403.
const { sessionFromRequest, signSession, setSessionCookie, clearSessionCookie, json } = require("../_lib/auth");
const { dbConfigured, ensureProfile } = require("../_lib/db");

module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  let profile = null;
  if (dbConfigured()) {
    try {
      // Backfill row for pre-DB sessions so members appear in admin.
      const result = await ensureProfile(s);
      if (result.removed) {
        // Kill the session too, so a removed member is not stuck half-in.
        clearSessionCookie(res);
        return json(res, 403, { error: "account_removed" });
      }
      profile = result.profile;
    } catch { profile = null; }
  }
  // Sliding session: re-issue for a fresh 7 days on each visit to an auth
  // page, so active members are never signed out mid-use. Also sets the nav
  // hint cookie for sessions created before it existed.
  try { setSessionCookie(res, signSession(s)); } catch { /* keep old session */ }
  return json(res, 200, {
    user: {
      sub: s.sub, email: s.email,
      name: (profile && profile.name) || s.name,
      picture: (profile && profile.picture_url) || s.picture,
      role: s.role,
    },
    dbConfigured: dbConfigured(),
    profileComplete: profile ? Boolean(profile.phone && profile.profession && profile.about) : null,
  });
};
