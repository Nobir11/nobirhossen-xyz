// GET /api/my-access — resources granted to the signed-in member.
const { sessionFromRequest, json } = require("./_lib/auth");
const { dbConfigured, sb, enc, normEmail, resourceName } = require("./_lib/db");

module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  if (!dbConfigured()) return json(res, 200, { grants: [], dbConfigured: false });
  try {
    const rows = await sb("access_grants?email=eq." + enc(normEmail(s.email)) + "&select=resource_slug,created_at&order=created_at.desc");
    return json(res, 200, {
      dbConfigured: true,
      grants: (rows || []).map((r) => ({ slug: r.resource_slug, name: resourceName(r.resource_slug), grantedAt: r.created_at })),
    });
  } catch { return json(res, 502, { error: "database_unreachable" }); }
};
