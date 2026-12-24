// GET /api/auth/config — public client ID for GIS button. Never returns secrets.
const { json } = require("../_lib/auth");
module.exports = (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const clientId = process.env.GOOGLE_CLIENT_ID || null;
  return json(res, 200, {
    configured: Boolean(clientId && process.env.SESSION_SECRET),
    clientId,
  });
};
