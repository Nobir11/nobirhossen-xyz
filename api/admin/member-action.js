// POST /api/admin/member-action {action, email, resource_slug, message}
// action: remove | restore | grant | revoke | invite   (admin only, audit logged)
// invite: records invite + grants access; sends real email only if RESEND_API_KEY
// is set, otherwise status stays "queued" — never claims sent when it was not.
const { sessionFromRequest, json } = require("../_lib/auth");
const {
  dbConfigured, sb, enc, normEmail, getProfileByEmail, audit, rateLimited, readBody,
  RESOURCE_SLUGS, resourceName,
} = require("../_lib/db");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function sendInviteEmail(to, slug, message) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "queued";
  const from = process.env.RESEND_FROM || "Nobir Hossen <onboarding@resend.dev>";
  const name = slug ? resourceName(slug) : "";
  const link = slug ? "https://nobirhossen.xyz/resources/" + slug + "/" : "https://nobirhossen.xyz/login/";
  const subject = slug ? "You have access: " + name : "You are invited to nobirhossen.xyz";
  const html =
    "<div style=\"font-family:Arial,sans-serif;color:#111;line-height:1.6\">" +
    "<h2 style=\"color:#FF6A00\">Nobir Hossen</h2>" +
    (message ? "<p>" + String(message).replace(/[<>&]/g, "") + "</p>" : "") +
    "<p>" + (slug
      ? "You have been given access to <strong>" + name + "</strong>."
      : "You are invited to join as a member.") + "</p>" +
    "<p><a href=\"" + link + "\" style=\"background:#FF6A00;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none\">Open it</a></p>" +
    "<p>Sign in with this Google email at <a href=\"https://nobirhossen.xyz/login/\">nobirhossen.xyz/login</a> to see it in your dashboard.</p></div>";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  return r.ok ? "sent" : "failed";
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method_not_allowed" });
  }
  const s = sessionFromRequest(req);
  if (!s) return json(res, 401, { error: "not_signed_in" });
  if (s.role !== "admin") return json(res, 403, { error: "admin_only" });
  if (!dbConfigured()) return json(res, 503, { error: "database_connecting" });
  if (rateLimited("admin:" + normEmail(s.email), 60, 10 * 60 * 1000)) {
    return json(res, 429, { error: "too_many_requests" });
  }
  const body = readBody(req);
  const action = String(body.action || "");
  const email = normEmail(body.email);
  const slug = String(body.resource_slug || "").trim();
  const message = String(body.message || "").trim().slice(0, 1000);
  if (!EMAIL_RE.test(email)) return json(res, 400, { error: "invalid_email" });
  if ((action === "grant" || action === "revoke") && !RESOURCE_SLUGS.has(slug)) {
    return json(res, 400, { error: "invalid_resource" });
  }
  if (action === "invite" && slug && !RESOURCE_SLUGS.has(slug)) {
    return json(res, 400, { error: "invalid_resource" });
  }
  try {
    if (action === "remove" || action === "restore") {
      if (email === normEmail(s.email)) return json(res, 400, { error: "cannot_remove_self" });
      const existing = await getProfileByEmail(email);
      if (!existing) return json(res, 404, { error: "member_not_found" });
      const status = action === "remove" ? "removed" : "active";
      await sb("profiles?email=eq." + enc(email), {
        method: "PATCH", body: { status, updated_at: new Date().toISOString() },
      });
      await audit(s.email, "member_" + action, email, "");
      return json(res, 200, { ok: true, email, status });
    }
    if (action === "grant") {
      await sb("access_grants?on_conflict=email,resource_slug", {
        method: "POST",
        prefer: "resolution=ignore-duplicates,return=representation",
        body: { email, resource_slug: slug, granted_by: normEmail(s.email) },
      });
      await audit(s.email, "grant", email, slug);
      return json(res, 200, { ok: true, email, resource_slug: slug });
    }
    if (action === "revoke") {
      await sb("access_grants?email=eq." + enc(email) + "&resource_slug=eq." + enc(slug), {
        method: "DELETE", prefer: "return=minimal",
      });
      await audit(s.email, "revoke", email, slug);
      return json(res, 200, { ok: true, email, resource_slug: slug });
    }
    if (action === "invite") {
      // Ensure a profile shell exists so the person appears in members.
      const existing = await getProfileByEmail(email);
      if (!existing) {
        await sb("profiles", {
          method: "POST",
          body: { id: "manual:" + email, email, name: String(body.name || "").trim().slice(0, 120), status: "active" },
        });
      } else if (existing.status === "removed") {
        await sb("profiles?email=eq." + enc(email), {
          method: "PATCH", body: { status: "active", updated_at: new Date().toISOString() },
        });
      }
      if (slug) {
        await sb("access_grants?on_conflict=email,resource_slug", {
          method: "POST",
          prefer: "resolution=ignore-duplicates,return=minimal",
          body: { email, resource_slug: slug, granted_by: normEmail(s.email) },
        });
      }
      let status = "queued";
      try { status = await sendInviteEmail(email, slug, message); } catch { status = "failed"; }
      await sb("invites", {
        method: "POST", prefer: "return=minimal",
        body: { email, resource_slug: slug, message, status, created_by: normEmail(s.email) },
      });
      await audit(s.email, "invite", email, (slug || "member") + " · " + status);
      return json(res, 200, {
        ok: true, email, resource_slug: slug || null, emailStatus: status,
        message: status === "sent" ? "Invite email sent."
          : status === "queued" ? "Access granted and invite recorded as queued. Email sending is not connected yet (RESEND_API_KEY), so no email was sent."
          : "Access granted, but the email failed to send.",
      });
    }
    return json(res, 400, { error: "unknown_action" });
  } catch { return json(res, 502, { error: "database_unreachable" }); }
};
