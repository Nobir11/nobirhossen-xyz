// GET/PUT /api/profile — own profile only (server session). Mandatory on
// completion: phone, profession, about. Picture: compressed data URL <=300KB
// (documented choice; Supabase Storage bucket can replace this later).
const { sessionFromRequest, json } = require("./_lib/auth");
const { dbConfigured, sb, enc, normEmail, getProfileByEmail, ensureProfile, rateLimited, readBody } = require("./_lib/db");

const FIELDS = ["name", "phone", "profession", "about", "company", "website", "city", "country", "skills", "interests", "goals"];
const LIMITS = { name: 120, phone: 40, profession: 120, about: 2000, company: 160, website: 300, city: 120, country: 120, skills: 500, interests: 500, goals: 1000 };
const SOCIAL_KEYS = ["linkedin", "threads", "instagram", "x", "facebook", "youtube", "github"];

function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}
function completion(p) {
  const checks = [p && p.phone, p && p.profession, p && p.about, p && p.name, p && p.picture_url, p && p.city, p && p.skills];
  const done = checks.filter((v) => v && String(v).trim()).length;
  return { percent: Math.round((done / checks.length) * 100), complete: Boolean(p && p.phone && p.profession && p.about) };
}
function publicProfile(p, session) {
  if (!p) {
    return {
      email: session.email, name: session.name || "", picture_url: session.picture || "",
      phone: "", profession: "", about: "", company: "", website: "", socials: {},
      city: "", country: "", skills: "", interests: "", goals: "",
      status: "active", role: session.role,
    };
  }
  const { id, ...rest } = p;
  return rest;
}

module.exports = async (req, res) => {
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });

  if (req.method === "GET" || req.method === "HEAD") {
    if (!dbConfigured()) {
      const p = publicProfile(null, s);
      return json(res, 200, { profile: p, dbConfigured: false, completion: completion(p) });
    }
    try {
      const result = await ensureProfile(s);
      if (result.removed) return json(res, 403, { error: "account_removed" });
      const p = result.profile;
      const out = publicProfile(p, s);
      return json(res, 200, { profile: out, dbConfigured: true, completion: completion(out) });
    } catch { return json(res, 502, { error: "database_unreachable" }); }
  }

  if (req.method !== "PUT" && req.method !== "POST") {
    res.setHeader("Allow", "GET, PUT");
    return json(res, 405, { error: "method_not_allowed" });
  }
  if (rateLimited("profile:" + normEmail(s.email), 30, 10 * 60 * 1000)) {
    return json(res, 429, { error: "too_many_requests" });
  }
  if (!dbConfigured()) return json(res, 503, { error: "database_connecting" });

  const body = readBody(req);
  const patch = { updated_at: new Date().toISOString() };
  for (const f of FIELDS) if (body[f] !== undefined) patch[f] = clean(body[f], LIMITS[f]);
  if (body.socials && typeof body.socials === "object") {
    patch.socials = {};
    for (const k of SOCIAL_KEYS) if (body.socials[k] !== undefined) patch.socials[k] = clean(body.socials[k], 300);
  }
  if (body.picture_url !== undefined) {
    const pic = String(body.picture_url || "");
    if (pic === "") patch.picture_url = "";
    else if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(pic) && pic.length <= 400000) patch.picture_url = pic;
    else if (/^https:\/\//.test(pic) && pic.length <= 500) patch.picture_url = pic;
    else return json(res, 400, { error: "invalid_picture", message: "Picture must be a JPG/PNG/WebP image under 300KB." });
  }
  if (patch.website && !/^https?:\/\//i.test(patch.website)) patch.website = "https://" + patch.website;
  if (patch.phone && !/^[+()\-.\s\d]{6,40}$/.test(patch.phone)) {
    return json(res, 400, { error: "invalid_phone", message: "Enter a valid contact number." });
  }
  // Mandatory fields must be present in the merged profile.
  try {
    const existing = await getProfileByEmail(s.email);
    if (existing && existing.status === "removed") return json(res, 403, { error: "account_removed" });
    const merged = { ...(existing || {}), ...patch };
    const missing = ["phone", "profession", "about"].filter((f) => !String(merged[f] || "").trim());
    if (missing.length) {
      return json(res, 400, { error: "missing_mandatory", missing, message: "Contact number, profession and about are mandatory." });
    }
    let rows;
    if (existing) {
      rows = await sb("profiles?email=eq." + enc(normEmail(s.email)), { method: "PATCH", body: patch });
    } else {
      rows = await sb("profiles", {
        method: "POST",
        body: { id: s.sub, email: normEmail(s.email), name: s.name || "", picture_url: s.picture || "", role: s.role, status: "active", ...patch },
      });
    }
    const saved = Array.isArray(rows) && rows.length ? rows[0] : merged;
    const out = publicProfile(saved, s);
    return json(res, 200, { ok: true, profile: out, dbConfigured: true, completion: completion(out) });
  } catch { return json(res, 502, { error: "database_unreachable" }); }
};
