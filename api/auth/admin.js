// GET /api/auth/admin — admin-only system status. No secrets, real DB state.
const { sessionFromRequest, configured, json } = require("../_lib/auth");
const { dbConfigured, dbMode, sb } = require("../_lib/db");

module.exports = async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  if (s.role !== "admin") return json(res, 403, { error: "admin_only" });
  let memberDatabase = "not_connected";
  if (dbConfigured()) {
    try {
      await sb("profiles?select=email&limit=1");
      memberDatabase = "connected";
    } catch { memberDatabase = "error"; }
  }
  return json(res, 200, {
    admin: { email: s.email, name: s.name },
    system: {
      site: "nobirhossen.xyz",
      authConfigured: configured(),
      googleClientIdSet: Boolean(process.env.GOOGLE_CLIENT_ID),
      sessionSecretSet: Boolean(process.env.SESSION_SECRET),
      adminAllowlistSet: Boolean(process.env.ADMIN_EMAILS),
      supabaseUrlSet: Boolean(process.env.SUPABASE_URL),
      supabasePublishableKeySet: Boolean(process.env.SUPABASE_PUBLISHABLE_KEY),
      dbGatewaySecretSet: Boolean(process.env.DB_GATEWAY_SECRET),
      supabaseKeySet: Boolean(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
      dbMode: dbMode(),
      emailSendingSet: Boolean(process.env.RESEND_API_KEY),
      tools: 11,
      resources: 16,
      memberDatabase,
    },
  });
};
