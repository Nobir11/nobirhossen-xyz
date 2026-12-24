// GET /api/auth/me — current member profile + role, or 401.
const { sessionFromRequest, json } = require("../_lib/auth");
module.exports = (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  return json(res, 200, {
    user: { sub: s.sub, email: s.email, name: s.name, picture: s.picture, role: s.role },
  });
};
