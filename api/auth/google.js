// POST /api/auth/google { credential } — verify Google ID token, set session cookie.
const { configured, verifyGoogleIdToken, signSession, setSessionCookie, roleFor, json } = require("../_lib/auth");
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  if (!configured()) return json(res, 503, { error: "login_not_configured" });
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const credential = body && body.credential;
  if (!credential) return json(res, 400, { error: "missing_credential" });
  try {
    const p = await verifyGoogleIdToken(credential);
    const user = { sub: p.sub, email: p.email, name: p.name || "", picture: p.picture || "" };
    setSessionCookie(res, signSession(user));
    return json(res, 200, { ok: true, user: { ...user, role: roleFor(user.email) } });
  } catch (e) {
    return json(res, 401, { error: "invalid_token" });
  }
};
