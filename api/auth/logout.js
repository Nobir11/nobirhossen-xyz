// POST /api/auth/logout — clear every session cookie copy (host-only and
// Domain-scoped, session and UI hint) so sign-out really signs out.
const { clearSessionCookie, json, sameOrigin } = require("../_lib/auth");
module.exports = (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return json(res, 403, { error: "bad_origin" });
  clearSessionCookie(res);
  return json(res, 200, { ok: true, signedOut: true });
};
