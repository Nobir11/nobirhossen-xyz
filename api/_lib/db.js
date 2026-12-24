// Supabase PostgREST helper — server only.
// Preferred: SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY (public sb_publishable key)
// + DB_GATEWAY_SECRET (shared secret sent as x-gateway-secret header; RLS
// policies in supabase/schema.sql allow access only when it matches, so the
// publishable key alone can read/write nothing). No service_role key needed.
// Fallback: SUPABASE_SERVICE_ROLE_KEY if set (bypasses RLS, server only).
const { roleFor } = require("./auth");

function dbMode() {
  if (!process.env.SUPABASE_URL) return null;
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return "service_role";
  if (process.env.SUPABASE_PUBLISHABLE_KEY && process.env.DB_GATEWAY_SECRET) return "gateway";
  return null;
}

function dbConfigured() {
  return dbMode() !== null;
}

async function sb(path, opts = {}) {
  const mode = dbMode();
  if (!mode) throw new Error("db_not_configured");
  const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
  const key = mode === "service_role"
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.SUPABASE_PUBLISHABLE_KEY;
  const headers = {
    apikey: key,
    Authorization: "Bearer " + key,
    "Content-Type": "application/json",
    Prefer: opts.prefer || "return=representation",
  };
  if (mode === "gateway") headers["x-gateway-secret"] = process.env.DB_GATEWAY_SECRET;
  const r = await fetch(base + "/rest/v1/" + path, {
    method: opts.method || "GET",
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!r.ok) {
    const err = new Error("db_error_" + r.status);
    err.status = r.status;
    err.detail = data && (data.message || data.code) ? String(data.message || data.code) : "";
    throw err;
  }
  return data;
}

const enc = encodeURIComponent;
const normEmail = (e) => String(e || "").trim().toLowerCase();

async function getProfileByEmail(email) {
  const rows = await sb("profiles?email=eq." + enc(normEmail(email)) + "&select=*&limit=1");
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

// Called on every Google login. Returns profile row, or {removed:true}.
async function upsertOnLogin(user) {
  const email = normEmail(user.email);
  const existing = await getProfileByEmail(email);
  const now = new Date().toISOString();
  if (existing) {
    if (existing.status === "removed") return { removed: true, profile: existing };
    const patch = {
      id: user.sub,
      name: existing.name || user.name || "",
      // Keep a member-uploaded picture; only fill from Google when empty.
      picture_url: existing.picture_url && !existing.picture_url.includes("googleusercontent")
        ? existing.picture_url
        : (user.picture || existing.picture_url || ""),
      role: roleFor(email),
      last_login_at: now,
      updated_at: now,
    };
    const rows = await sb("profiles?email=eq." + enc(email), { method: "PATCH", body: patch });
    return { profile: Array.isArray(rows) && rows.length ? rows[0] : { ...existing, ...patch } };
  }
  const row = {
    id: user.sub, email, name: user.name || "", picture_url: user.picture || "",
    role: roleFor(email), status: "active", last_login_at: now, updated_at: now,
  };
  const rows = await sb("profiles", { method: "POST", body: row });
  return { profile: Array.isArray(rows) && rows.length ? rows[0] : row };
}

// Backfill for sessions issued before the DB existed (or any missing row):
// create the profile from the verified session if absent, so existing
// signed-in members appear in admin without re-login. Existing rows are
// returned untouched except role/name/picture gaps; removed stays removed.
async function ensureProfile(session) {
  const email = normEmail(session.email);
  const existing = await getProfileByEmail(email);
  if (existing) {
    if (existing.status === "removed") return { removed: true, profile: existing };
    const patch = {};
    if (existing.role !== roleFor(email)) patch.role = roleFor(email);
    if (!existing.name && session.name) patch.name = session.name;
    if (!existing.picture_url && session.picture) patch.picture_url = session.picture;
    if (!existing.last_login_at) patch.last_login_at = new Date().toISOString();
    if (!Object.keys(patch).length) return { profile: existing };
    patch.updated_at = new Date().toISOString();
    const rows = await sb("profiles?email=eq." + enc(email), { method: "PATCH", body: patch });
    return { profile: Array.isArray(rows) && rows.length ? rows[0] : { ...existing, ...patch } };
  }
  const now = new Date().toISOString();
  const row = {
    id: session.sub, email, name: session.name || "", picture_url: session.picture || "",
    role: roleFor(email), status: "active", last_login_at: now, updated_at: now,
  };
  try {
    const rows = await sb("profiles", { method: "POST", body: row });
    return { profile: Array.isArray(rows) && rows.length ? rows[0] : row, created: true };
  } catch (e) {
    // Concurrent insert (parallel /me + /profile): re-read the winner's row.
    if (e && e.status === 409) {
      const again = await getProfileByEmail(email);
      if (again) return again.status === "removed" ? { removed: true, profile: again } : { profile: again };
    }
    throw e;
  }
}

async function audit(actor, action, target, detail) {
  try {
    await sb("admin_audit", {
      method: "POST", prefer: "return=minimal",
      body: { actor: normEmail(actor), action, target: String(target || ""), detail: String(detail || "").slice(0, 500) },
    });
  } catch { /* audit must never break the action */ }
}

// Best-effort in-memory rate limit (per warm serverless instance).
const buckets = new Map();
function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 5000) buckets.clear();
  return arr.length > limit;
}

function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
}

function readBody(req) {
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  return body && typeof body === "object" ? body : {};
}

const RESOURCES = [
  ["growthy-content-os", "Growthy Content OS"], ["short-form-clip-system", "Short-Form Clip System"],
  ["scroll-stopping-design", "Scroll-Stopping Design"], ["ai-visibility-audit", "AI Visibility Audit"],
  ["website-audit-cli", "website-audit-cli"], ["content-system-cli", "content-system-cli"],
  ["thread-splitter", "thread-splitter"], ["hook-scorer", "hook-scorer"],
  ["content-calendar-generator", "content-calendar-generator"], ["linkedin-text-formatter", "linkedin-text-formatter"],
  ["og-meta-checker", "og-meta-checker"], ["content-to-client-playbook", "Content-to-Client Playbook"],
  ["content-to-conversation-scorecard", "Content-to-Conversation Scorecard"], ["ai-habit-system", "AI Habit System"],
  ["growthy-social", "Growthy Social"], ["nobirstrategy-online", "nobirstrategy.online"],
];
const RESOURCE_SLUGS = new Set(RESOURCES.map((r) => r[0]));
const resourceName = (slug) => (RESOURCES.find((r) => r[0] === slug) || [])[1] || slug;

module.exports = {
  dbConfigured, dbMode, sb, enc, normEmail, getProfileByEmail, upsertOnLogin, ensureProfile, audit,
  rateLimited, clientIp, readBody, RESOURCES, RESOURCE_SLUGS, resourceName,
};
