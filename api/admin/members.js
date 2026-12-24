// GET /api/admin/members?q=  — list/search members (admin only)
// POST /api/admin/members {email,name} — add member (admin only)
const { sessionFromRequest, json, roleFor } = require("../_lib/auth");
const { dbConfigured, sb, enc, normEmail, getProfileByEmail, ensureProfile, audit, rateLimited, readBody } = require("../_lib/db");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async (req, res) => {
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  if (s.role !== "admin") return json(res, 403, { error: "admin_only" });
  if (!dbConfigured()) return json(res, 200, { dbConfigured: false, members: [], stats: null });

  if (req.method === "GET" || req.method === "HEAD") {
    try {
      // Admin's own pre-DB session must appear in the list too.
      await ensureProfile(s).catch(() => null);
      const q = String((req.query && req.query.q) || "").trim().toLowerCase().slice(0, 120);
      const [profiles, grants, invites] = await Promise.all([
        sb("profiles?select=*&order=created_at.desc&limit=1000"),
        sb("access_grants?select=email,resource_slug,created_at&order=created_at.desc&limit=2000"),
        sb("invites?select=email,resource_slug,status,created_at&order=created_at.desc&limit=200"),
      ]);
      const grantsBy = {};
      for (const g of grants || []) (grantsBy[normEmail(g.email)] = grantsBy[normEmail(g.email)] || []).push(g.resource_slug);
      let members = (profiles || []).map((p) => {
        const { id, ...rest } = p;
        return { ...rest, role: roleFor(p.email), grants: grantsBy[normEmail(p.email)] || [] };
      });
      if (q) members = members.filter((m) =>
        [m.email, m.name, m.profession, m.company, m.city, m.country, m.phone].join(" ").toLowerCase().includes(q));
      const all = profiles || [];
      return json(res, 200, {
        dbConfigured: true,
        members,
        invites: invites || [],
        stats: {
          total: all.length,
          active: all.filter((p) => p.status === "active").length,
          removed: all.filter((p) => p.status === "removed").length,
          admins: all.filter((p) => roleFor(p.email) === "admin").length,
          profileComplete: all.filter((p) => p.phone && p.profession && p.about).length,
          grants: (grants || []).length,
          invitesQueued: (invites || []).filter((i) => i.status === "queued").length,
        },
      });
    } catch { return json(res, 502, { error: "database_unreachable" }); }
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  if (rateLimited("admin:" + normEmail(s.email), 60, 10 * 60 * 1000)) {
    return json(res, 429, { error: "too_many_requests" });
  }
  const body = readBody(req);
  const email = normEmail(body.email);
  const name = String(body.name || "").trim().slice(0, 120);
  if (!EMAIL_RE.test(email)) return json(res, 400, { error: "invalid_email" });
  try {
    const existing = await getProfileByEmail(email);
    if (existing) {
      if (existing.status === "removed") {
        const rows = await sb("profiles?email=eq." + enc(email), {
          method: "PATCH", body: { status: "active", name: name || existing.name, updated_at: new Date().toISOString() },
        });
        await audit(s.email, "member_restore", email, "restored via add member");
        return json(res, 200, { ok: true, restored: true, member: (rows || [])[0] || null });
      }
      return json(res, 409, { error: "member_exists", message: "This member already exists." });
    }
    const rows = await sb("profiles", {
      method: "POST",
      body: { id: "manual:" + email, email, name, role: roleFor(email), status: "active" },
    });
    await audit(s.email, "member_add", email, name);
    return json(res, 201, { ok: true, member: (rows || [])[0] || null });
  } catch { return json(res, 502, { error: "database_unreachable" }); }
};
