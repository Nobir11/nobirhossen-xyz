// POST /api/auth/logout — clear session cookie.
const { clearSessionCookie, json } = require("../_lib/auth");
module.exports = (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  clearSessionCookie(res);
  return json(res, 200, { ok: true });
};
