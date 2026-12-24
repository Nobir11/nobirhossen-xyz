// GET /api/auth/me — current member + server-derived role, or 401.
// Role is always re-derived from ADMIN_EMAILS; removed members get 403.
const { sessionFromRequest, json } = require("../_lib/auth");
const { dbConfigured, getProfileByEmail } = require("../_lib/db");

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
      profile = await getProfileByEmail(s.email);
      if (profile && profile.status === "removed") {
        return json(res, 403, { error: "account_removed" });
      }
    } catch { profile = null; }
  }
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
