// Supabase PostgREST helper — server only. Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Service-role key bypasses RLS; it must never reach the browser.
const { roleFor } = require("./auth");

function dbConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function sb(path, opts = {}) {
  if (!dbConfigured()) throw new Error("db_not_configured");
  const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(base + "/rest/v1/" + path, {
    method: opts.method || "GET",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      Prefer: opts.prefer || "return=representation",
    },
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
  dbConfigured, sb, enc, normEmail, getProfileByEmail, upsertOnLogin, audit,
  rateLimited, clientIp, readBody, RESOURCES, RESOURCE_SLUGS, resourceName,
};
