#!/usr/bin/env python3
"""Generate /login/, /dashboard/, /admin/ — member + admin system UI."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import page, write, marquee, cta_panel, ALL_RES, esc, theme_icon, how_strip

VER = "20261226a"

def auth_page(path, title, desc, body):
    html = page(path, title, desc, body, "")
    html = html.replace('<meta name="robots" content="index,follow">',
                        '<meta name="robots" content="noindex,nofollow">')
    html = html.replace("styles.css?v=20261226a", f"styles.css?v={VER}")
    html = html.replace("main.js?v=20261226a", f"main.js?v={VER}")
    html = html.replace("</body>", f'<script src="/assets/auth.js?v={VER}" defer></script>\n</body>')
    return html

def hero(eyebrow, title_html, sub):
    return f'''<section class="page-hero auth-hero"><div class="shell">
  <div class="hero-art" aria-hidden="true"><span class="orb orb-a"></span><span class="orb orb-b"></span><span class="hero-ring"></span></div>
  <p class="eyebrow reveal-hero">{esc(eyebrow)}</p>
  <h1 class="page-title reveal-hero">{title_html}</h1>
  <p class="page-sub reveal-hero">{esc(sub)}</p>
</div></section>'''

# ---------------- Login ----------------
login_body = hero("Member login", 'Your resources,<br>one <span class="grad-text">sign-in</span><span class="dot">.</span>',
    "Sign in with Google to open your member dashboard: your profile, every tool, asset and piece of content in one personal hub. No password to create, nothing to remember.") + '''
<section class="section auth-section"><div class="shell">
  <div class="auth-card auth-card-premium reveal">
    <span class="auth-badge">Members</span>
    <h2 class="auth-title">Sign in to continue</h2>
    <p class="auth-copy">Use any Google account. Your name, photo and email come from Google, verified on the server. We never see your Google password.</p>
    <p id="login-signed-out" class="auth-success" role="status" hidden>You are signed out ✓ Sign in again any time below.</p>
    <div id="google-login" class="google-login" aria-label="Sign in with Google"></div>
    <p id="login-loading" class="auth-note" aria-live="polite">Loading Google sign-in…</p>
    <p id="login-error" class="auth-error" role="alert" hidden></p>
    <div id="login-setup" class="auth-setup" hidden>
      <strong>Login setup is finishing.</strong>
      <p>Google sign-in is being connected to this site. Everything else stays open: browse all resources without an account.</p>
      <a class="button button-dark" href="/resources/">Browse resources →</a>
    </div>
    <ul class="auth-points">
      <li>Your own member profile and dashboard</li>
      <li>All 11 tools + assets, plus access granted to you</li>
      <li>Secure server-verified session, sign out any time</li>
    </ul>
    <p class="auth-fine">By signing in you agree to the <a href="/terms/">Terms</a> and <a href="/privacy/">Privacy Policy</a>.</p>
  </div>
</div></section>
''' + marquee(["Member Dashboard", "Your Profile", "All Resources", "Granted Access", "One Sign-In"], "marquee-hero marquee-orange") + cta_panel()

write("/login/index.html", auth_page("/login/", "Member Login — Nobir Hossen",
    "Sign in with Google to open your member dashboard: profile, tools, assets and granted access in one hub.", login_body))

# ---------------- Dashboard ----------------
cards = ""
for slug, name, cat, promise, *_ in ALL_RES:
    cards += f'''<article class="dash-card themed reveal" data-resource="{slug}">
      {theme_icon(slug)}<span>{esc(cat)}</span><strong>{esc(name)}</strong><em>{esc(promise)}</em>
      {how_strip(slug)}
      <div class="dash-card-actions"><a href="/resources/{slug}/">Open page →</a>
      <button class="save-btn" type="button" aria-pressed="false">Save</button></div>
    </article>'''

def field(fid, label, req=False, typ="text", ph="", hint=""):
    star = ' <b class="req" aria-hidden="true">*</b>' if req else ""
    req_attr = " required" if req else ""
    hint_html = f'<small>{esc(hint)}</small>' if hint else ""
    return f'''<label class="form-field"><span>{esc(label)}{star}</span>
      <input id="pf-{fid}" name="{fid}" type="{typ}" placeholder="{esc(ph)}" autocomplete="off"{req_attr}>{hint_html}</label>'''

dash_body = f'''<section class="page-hero auth-hero"><div class="shell">
  <p class="eyebrow reveal-hero">Member dashboard</p>
  <div id="dashboard-root">
    <p id="dash-loading" class="auth-note" aria-live="polite">Checking your sign-in…</p>
    <div id="dash-removed" class="auth-error" role="alert" hidden>
      <p>This member account has been removed by the admin. Contact nobir.contact@gmail.com if you believe this is a mistake.</p>
      <button id="dash-removed-logout" class="button button-dark" type="button">Sign out</button>
    </div>
    <div id="dash-main" hidden>
      <div class="dash-head reveal-hero">
        <img id="dash-avatar" class="dash-avatar" alt="" width="72" height="72" referrerpolicy="no-referrer" hidden>
        <div>
          <h1 class="page-title dash-title" id="dash-greeting">Welcome.</h1>
          <p class="dash-meta"><span id="dash-email"></span> · <span id="dash-role" class="role-pill">Member</span></p>
        </div>
        <div class="dash-head-actions">
          <a id="dash-admin-link" class="button button-line" href="/admin/" hidden>Admin system →</a>
          <button id="dash-logout" class="button button-dark" type="button">Sign out</button>
        </div>
      </div>
      <div class="profile-progress reveal" id="profile-progress-box">
        <div class="profile-progress-head"><strong>Your profile</strong><span id="profile-progress-text">…</span></div>
        <div class="progress-track" role="progressbar" aria-label="Profile completion" aria-valuemin="0" aria-valuemax="100" id="profile-progressbar"><span id="profile-progress-fill"></span></div>
        <p class="auth-note" id="profile-progress-hint">Complete your profile so Nobir knows who you are and how to help.</p>
      </div>
    </div>
  </div>
</div></section>
<section class="section auth-section" id="dash-sections" hidden><div class="shell">
  <div class="section-label reveal"><span>Your profile</span><span>* mandatory</span></div>
  <form id="profile-form" class="profile-form reveal" novalidate>
    <p id="profile-db-note" class="auth-setup" hidden><strong>Database connecting.</strong> Profile saving activates once the member database is connected. You can still browse and save resources below.</p>
    <div class="profile-photo-row">
      <img id="pf-photo-preview" class="dash-avatar" alt="" width="88" height="88" referrerpolicy="no-referrer" hidden>
      <span id="pf-photo-fallback" class="dash-avatar avatar-fallback" aria-hidden="true">M</span>
      <div>
        <label class="button button-line photo-btn">Upload profile picture
          <input id="pf-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
        <p class="auth-note">Square crop is automatic. JPG, PNG or WebP, compressed for you.</p>
      </div>
    </div>
    <fieldset><legend>Contact &amp; work</legend><div class="form-grid">
      {field("name", "Full name", ph="Your name")}
      {field("phone", "Contact number", req=True, typ="tel", ph="+880 1XXX-XXXXXX", hint="Mandatory. Only Nobir sees this.")}
      {field("profession", "Profession", req=True, ph="e.g. Founder, Coach, Marketer", hint="Mandatory. What you do.")}
      {field("company", "Company / brand", ph="Where you work")}
      {field("website", "Website", typ="url", ph="https://your-site.com")}
      {field("city", "City", ph="Your city")}
      {field("country", "Country", ph="Your country")}
    </div></fieldset>
    <fieldset><legend>About you</legend>
      <label class="form-field"><span>About you <b class="req" aria-hidden="true">*</b></span>
        <textarea id="pf-about" name="about" rows="4" required placeholder="Who you are, what you are building, what you need help with…"></textarea>
        <small>Mandatory. A few honest lines beat a perfect bio.</small></label>
      <div class="form-grid">
      {field("skills", "Skills", ph="e.g. Content, Sales, Design")}
      {field("interests", "Interests", ph="e.g. AI tools, Personal branding")}
      </div>
      <label class="form-field"><span>Your goal here</span>
        <textarea id="pf-goals" name="goals" rows="3" placeholder="What do you want from these resources?"></textarea></label>
    </fieldset>
    <fieldset><legend>Social profiles <small>(optional)</small></legend><div class="form-grid">
      {field("social-linkedin", "LinkedIn", ph="linkedin.com/in/you")}
      {field("social-threads", "Threads", ph="@you")}
      {field("social-instagram", "Instagram", ph="@you")}
      {field("social-x", "X", ph="@you")}
      {field("social-facebook", "Facebook", ph="facebook.com/you")}
      {field("social-youtube", "YouTube", ph="youtube.com/@you")}
      {field("social-github", "GitHub", ph="github.com/you")}
    </div></fieldset>
    <p id="profile-error" class="auth-error" role="alert" hidden></p>
    <p id="profile-success" class="auth-success" role="status" hidden>Profile saved ✓ Nobir can now see your details in his system.</p>
    <button class="button button-dark" type="submit" id="profile-save">Save profile</button>
  </form>

  <div class="section-label reveal"><span>Access granted to you</span><span id="dash-grants-count"></span></div>
  <div id="dash-grants" class="saved-row"></div>
  <p id="dash-grants-empty" class="auth-note">No special access granted yet. When Nobir grants you a resource, it appears here.</p>

  <div class="section-label reveal"><span>Saved by you</span><span id="dash-saved-count">0 saved</span></div>
  <div id="dash-saved" class="saved-row"></div>
  <p id="dash-saved-empty" class="auth-note">Nothing saved yet. Tap Save on any resource below and it will live here.</p>
  <div class="section-label reveal"><span>Member hub</span><span>All tools, assets &amp; content</span></div>
  <div class="dash-grid">{cards}</div>
  <div class="dash-account reveal">
    <h2 class="auth-title">Your account</h2>
    <p>Signed in with Google. Your session lasts 7 days on this device and can be ended any time with Sign out. Your profile details are visible to Nobir in his admin system, never sold, never public.</p>
    <p><a href="/resources/">Browse the full resources index →</a> · <a href="/privacy/">Privacy Policy →</a></p>
  </div>
</div></section>
''' + cta_panel()

write("/dashboard/index.html", auth_page("/dashboard/", "Member Dashboard — Nobir Hossen",
    "Your member dashboard: profile, granted access, saved items and all tools and assets.", dash_body))

# ---------------- Admin ----------------
res_options = "".join(f'<option value="{slug}">{esc(name)}</option>' for slug, name, *_ in ALL_RES)
admin_body = f'''<section class="page-hero auth-hero"><div class="shell">
  <p class="eyebrow reveal-hero">Admin system</p>
  <h1 class="page-title reveal-hero">Site <span class="grad-text">control</span><span class="dot">.</span></h1>
  <p class="page-sub reveal-hero">Members, access and system status in one place. Only your allowlisted accounts can open this.</p>
  <div id="admin-root">
    <p id="admin-loading" class="auth-note" aria-live="polite">Checking admin access…</p>
    <div id="admin-denied" class="auth-card reveal" hidden>
      <span class="auth-badge">Admin only</span>
      <h2 class="auth-title">Access denied</h2>
      <p class="auth-copy">This system is only for the site admin. Your member dashboard has everything built for you.</p>
      <a class="button button-dark" href="/dashboard/">Go to member dashboard →</a>
      <button id="admin-denied-logout" class="button button-line" type="button">Sign out</button>
    </div>
    <div id="admin-main" hidden>
      <p class="dash-meta">Signed in as <strong id="admin-email"></strong> · <span class="role-pill">Admin</span>
        <button id="admin-logout" class="button button-dark button-small" type="button">Sign out</button></p>
      <p id="admin-db-note" class="auth-setup" hidden><strong>Database connecting.</strong> Member list, add/remove and access grants activate once Supabase env vars are set in Vercel and the schema is run. System status below is live.</p>
      <div class="admin-stats reveal" id="admin-stats"></div>

      <div class="admin-grid">
        <div class="admin-panel reveal">
          <h2 class="auth-title">Members</h2>
          <label class="search-box admin-search"><span class="sr-only">Search members</span>
            <input type="search" id="member-search" placeholder="Search name, email, profession, city…" autocomplete="off"></label>
          <div id="member-list" class="member-list" aria-live="polite"></div>
          <p id="member-empty" class="auth-note" hidden>No members match.</p>
        </div>
        <div class="admin-panel reveal" id="member-detail-panel">
          <h2 class="auth-title">Member detail</h2>
          <div id="member-detail"><p class="auth-note">Select a member to see their full profile, grants and actions.</p></div>
        </div>
      </div>

      <div class="admin-grid">
        <form class="admin-panel reveal" id="add-member-form">
          <h2 class="auth-title">Add member</h2>
          <label class="form-field"><span>Email <b class="req">*</b></span>
            <input id="add-email" type="email" required placeholder="member@example.com"></label>
          <label class="form-field"><span>Name</span>
            <input id="add-name" type="text" placeholder="Member name"></label>
          <button class="button button-dark" type="submit">Add member</button>
          <p class="auth-note" id="add-member-result" aria-live="polite"></p>
        </form>
        <form class="admin-panel reveal" id="invite-form">
          <h2 class="auth-title">Send access / invite</h2>
          <label class="form-field"><span>Email <b class="req">*</b></span>
            <input id="invite-email" type="email" required placeholder="person@example.com"></label>
          <label class="form-field"><span>Resource to grant</span>
            <select id="invite-resource"><option value="">Member invite only (no resource)</option>{res_options}</select></label>
          <label class="form-field"><span>Message</span>
            <textarea id="invite-message" rows="3" placeholder="A short personal note…"></textarea></label>
          <button class="button button-dark" type="submit">Grant + send invite</button>
          <p class="auth-note" id="invite-result" aria-live="polite"></p>
        </form>
      </div>

      <div class="admin-grid">
        <div class="admin-panel reveal">
          <h2 class="auth-title">System status</h2>
          <dl class="sys-list">
            <div><dt>Google login configured</dt><dd id="sys-auth">…</dd></div>
            <div><dt>Member database (Supabase)</dt><dd id="sys-db">…</dd></div>
            <div><dt>Email sending (Resend)</dt><dd id="sys-email">…</dd></div>
            <div><dt>Admin allowlist set</dt><dd id="sys-allowlist">…</dd></div>
            <div><dt>Tools / resources</dt><dd id="sys-tools">…</dd></div>
            <div><dt>Site status API</dt><dd id="sys-status">…</dd></div>
          </dl>
          <p class="auth-note">Counts above come from the real database. Nothing is estimated or invented.</p>
        </div>
        <div class="admin-panel reveal">
          <h2 class="auth-title">Quick links</h2>
          <ul class="admin-links">
            <li><a href="/dashboard/">Member dashboard →</a></li>
            <li><a href="/resources/">Resources index →</a></li>
            <li><a href="https://github.com/Nobir11/nobirhossen-xyz" target="_blank" rel="noopener noreferrer">GitHub repo ↗</a></li>
            <li><a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel dashboard ↗</a></li>
            <li><a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer">Supabase dashboard ↗</a></li>
            <li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Google Cloud credentials ↗</a></li>
            <li><a href="/api/status" target="_blank" rel="noopener noreferrer">Site status API ↗</a></li>
          </ul>
          <h2 class="auth-title">Recent invites</h2>
          <div id="invite-list"><p class="auth-note">…</p></div>
        </div>
      </div>
    </div>
  </div>
</div></section>
'''

write("/admin/index.html", auth_page("/admin/", "Admin — Nobir Hossen",
    "Admin system for nobirhossen.xyz. Allowlisted accounts only.", admin_body))
print("auth pages done")
