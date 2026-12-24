// GET /api/status — health/info endpoint. No secrets, no user input echoed.
const TOOLS = [
  "Growthy Content OS (agent skills)",
  "Scroll-Stopping Design (agent skill)",
  "Short-Form Clip System (agent skill)",
  "AI Visibility Audit",
  "website-audit-cli",
  "content-system-cli",
  "thread-splitter",
  "hook-scorer",
  "content-calendar-generator",
  "linkedin-text-formatter",
  "og-meta-checker",
];

module.exports = (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ status: "method_not_allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(200).json({
    site: "nobirhossen.xyz",
    owner: "Nobir Hossen",
    tools: TOOLS.length,
    timestamp: new Date().toISOString(),
    status: "ok",
  });
};
