// Shared auth helpers: Google ID-token verification (JWKS) + signed session cookie.
// No secrets in code. Env: GOOGLE_CLIENT_ID, SESSION_SECRET, ADMIN_EMAILS.
const crypto = require("crypto");

const COOKIE = "nh_session";
// Non-sensitive UI hint so the nav can show Dashboard / Sign out without an
// API call on every page. Carries no identity; real auth is the session above.
const HINT_COOKIE = "nh_signed_in";
const SESSION_TTL = 7 * 24 * 60 * 60; // 7 days, seconds
const REFRESH_AFTER = 24 * 60 * 60; // sliding refresh once a session is a day old

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  return Buffer.from(str, "base64");
}

function configured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.SESSION_SECRET);
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}
function roleFor(email) {
  return adminEmails().includes(String(email || "").toLowerCase()) ? "admin" : "member";
}

// ---- Google ID token verification via Google JWKS ----
let jwksCache = { keys: null, at: 0 };
async function googleKeys(forceRefresh) {
  if (!forceRefresh && jwksCache.keys && Date.now() - jwksCache.at < 60 * 60 * 1000) return jwksCache.keys;
  const opts = {};
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opts.signal = AbortSignal.timeout(6000);
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs", opts);
  if (!r.ok) throw new Error("jwks_fetch_failed");
  const data = await r.json();
  jwksCache = { keys: data.keys || [], at: Date.now() };
  return jwksCache.keys;
}

async function verifyGoogleIdToken(token, expectedNonce) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("not_configured");
  if (typeof token !== "string" || token.split(".").length !== 3) throw new Error("bad_token");
  const [h, p, s] = token.split(".");
  let header, payload;
  try {
    header = JSON.parse(b64urlDecode(h).toString("utf8"));
    payload = JSON.parse(b64urlDecode(p).toString("utf8"));
  } catch { throw new Error("bad_token"); }
  if (header.alg !== "RS256") throw new Error("bad_alg");
  let keys = await googleKeys(false);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Google rotates signing keys; a cached key set must not lock sign-in out.
    keys = await googleKeys(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new Error("unknown_kid");
  const pub = crypto.createPublicKey({ key: jwk, format: "jwk" });
  const ok = crypto.verify("RSA-SHA256", Buffer.from(h + "." + p), pub, b64urlDecode(s));
  if (!ok) throw new Error("bad_signature");
  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== "accounts.google.com" && payload.iss !== "https://accounts.google.com") throw new Error("bad_iss");
  if (payload.aud !== clientId) throw new Error("bad_aud");
  if (payload.azp && payload.azp !== clientId) throw new Error("bad_azp");
  if (!payload.exp || payload.exp < now) throw new Error("expired");
  if (expectedNonce && payload.nonce !== expectedNonce) throw new Error("bad_nonce");
  if (payload.email_verified !== true && payload.email_verified !== "true") throw new Error("email_unverified");
  if (!payload.email || !payload.sub) throw new Error("missing_claims");
  return payload;
}

// ---- Session JWT (HS256) ----
function signSession(user) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("not_configured");
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({
    sub: user.sub, email: user.email, name: user.name || "", picture: user.picture || "",
    role: roleFor(user.email), iat: now, exp: now + SESSION_TTL,
  }));
  const sig = b64url(crypto.createHmac("sha256", secret).update(header + "." + body).digest());
  return header + "." + body + "." + sig;
}

function verifySession(token) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  const expected = b64url(crypto.createHmac("sha256", secret).update(h + "." + p).digest());
  const a = Buffer.from(s), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try { payload = JSON.parse(b64urlDecode(p).toString("utf8")); } catch { return null; }
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  // Role always re-derived server-side from the allowlist.
  payload.role = roleFor(payload.email);
  return payload;
}

function sessionFromRequest(req) {
  const raw = req.headers.cookie || "";
  // A stale duplicate cookie (e.g. an old Domain-scoped copy next to the
  // host-only one) must never shadow a valid session: try every copy.
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k !== COOKIE) continue;
    let token;
    try { token = decodeURIComponent(v.join("=")); } catch { continue; }
    const session = verifySession(token);
    if (session) return session;
  }
  return null;
}

// True when the request has no Origin (non-browser clients) or the Origin
// host matches the Host header. Blocks cross-site login/logout CSRF without
// breaking legitimate same-site posts.
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === String(req.headers.host || "");
  } catch { return false; }
}

function cookieAttrs(maxAge, httpOnly) {
  return `Path=/; ${httpOnly ? "HttpOnly; " : ""}Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function setSessionCookie(res, token) {
  res.setHeader("Set-Cookie", [
    `${COOKIE}=${encodeURIComponent(token)}; ${cookieAttrs(SESSION_TTL, true)}`,
    `${HINT_COOKIE}=1; ${cookieAttrs(SESSION_TTL, false)}`,
    // Drop any legacy Domain-scoped copies so duplicates cannot shadow these.
    `${COOKIE}=; Domain=.nobirhossen.xyz; ${cookieAttrs(0, true)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
    `${HINT_COOKIE}=; Domain=.nobirhossen.xyz; ${cookieAttrs(0, false)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
  ]);
}
function clearSessionCookie(res) {
  // Clear host-only AND Domain-scoped copies, session AND hint, with both
  // Max-Age=0 and a past Expires: sign-out must leave nothing behind.
  const dead = (name, httpOnly, domain) =>
    `${name}=; ${domain ? "Domain=.nobirhossen.xyz; " : ""}${cookieAttrs(0, httpOnly)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  res.setHeader("Set-Cookie", [
    dead(COOKIE, true, false),
    dead(HINT_COOKIE, false, false),
    dead(COOKIE, true, true),
    dead(HINT_COOKIE, false, true),
  ]);
}

function json(res, status, obj) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(status).json(obj);
}

module.exports = {
  configured, verifyGoogleIdToken, signSession, sessionFromRequest,
  setSessionCookie, clearSessionCookie, roleFor, json, sameOrigin,
  SESSION_TTL, REFRESH_AFTER,
};
