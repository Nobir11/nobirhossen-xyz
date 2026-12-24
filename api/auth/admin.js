// GET /api/auth/admin — admin-only system status. No secrets, no invented stats.
const { sessionFromRequest, configured, json } = require("../_lib/auth");
module.exports = (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  if (s.role !== "admin") return json(res, 403, { error: "admin_only" });
  return json(res, 200, {
    admin: { email: s.email, name: s.name },
    system: {
      site: "nobirhossen.xyz",
      authConfigured: configured(),
      googleClientIdSet: Boolean(process.env.GOOGLE_CLIENT_ID),
      sessionSecretSet: Boolean(process.env.SESSION_SECRET),
      adminAllowlistSet: Boolean(process.env.ADMIN_EMAILS),
      tools: 11,
      memberDatabase: "not_connected_phase_2",
    },
  });
};
