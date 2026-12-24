#!/usr/bin/env python3
"""Generate /login/, /dashboard/, /admin/ pages reusing build_pages shell."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import page, write, marquee, cta_panel, ALL_RES, esc

VER = "20261224f"

def auth_page(path, title, desc, body):
    html = page(path, title, desc, body, "")
    html = html.replace('<meta name="robots" content="index,follow">',
                        '<meta name="robots" content="noindex,nofollow">')
    html = html.replace("styles.css?v=20261224b", f"styles.css?v={VER}")
    html = html.replace("main.js?v=20261224b", f"main.js?v={VER}")
    html = html.replace("</body>", f'<script src="/assets/auth.js?v={VER}" defer></script>\n</body>')
    return html

def hero(eyebrow, title_html, sub):
    return f'''<section class="page-hero auth-hero"><div class="shell">
  <p class="eyebrow reveal-hero">{esc(eyebrow)}</p>
  <h1 class="page-title reveal-hero">{title_html}</h1>
  <p class="page-sub reveal-hero">{esc(sub)}</p>
</div></section>'''

# ---------------- Login ----------------
login_body = hero("Member login", 'Your resources,<br>one <span class="grad-text">sign-in</span><span class="dot">.</span>',
    "Sign in with Google to open your member dashboard: every tool, asset and piece of content in one personal hub. No password to create, nothing to remember.") + '''
<section class="section auth-section"><div class="shell">
  <div class="auth-card reveal">
    <span class="auth-badge">Members</span>
    <h2 class="auth-title">Sign in to continue</h2>
    <p class="auth-copy">Use any Google account. Your name, photo and email come from Google, verified on the server. We never see your Google password.</p>
    <div id="google-login" class="google-login" aria-label="Sign in with Google"></div>
    <p id="login-loading" class="auth-note" aria-live="polite">Loading Google sign-in…</p>
    <p id="login-error" class="auth-error" role="alert" hidden></p>
    <div id="login-setup" class="auth-setup" hidden>
      <strong>Login setup is finishing.</strong>
      <p>Google sign-in is being connected to this site. Everything else stays open: browse all resources without an account.</p>
      <a class="button button-dark" href="/resources/">Browse resources →</a>
    </div>
    <ul class="auth-points">
      <li>Member dashboard with all 11 tools + assets</li>
      <li>Save the resources you use most</li>
      <li>Secure session, sign out any time</li>
    </ul>
  </div>
</div></section>
''' + marquee(["Member Dashboard", "All Resources", "Saved Items", "One Sign-In", "Content Systems"], "marquee-hero marquee-orange") + cta_panel()

write("/login/index.html", auth_page("/login/", "Member Login — Nobir Hossen",
    "Sign in with Google to open your member dashboard: all tools, assets and content in one personal hub.", login_body))

# ---------------- Dashboard ----------------
cards = ""
for slug, name, cat, promise, *_ in ALL_RES:
    cards += f'''<article class="dash-card reveal" data-resource="{slug}">
      <span>{esc(cat)}</span><strong>{esc(name)}</strong><em>{esc(promise)}</em>
      <div class="dash-card-actions"><a href="/resources/{slug}/">Open page →</a>
      <button class="save-btn" type="button" aria-pressed="false">Save</button></div>
    </article>'''

dash_body = f'''<section class="page-hero auth-hero"><div class="shell">
  <p class="eyebrow reveal-hero">Member dashboard</p>
  <div id="dashboard-root">
    <p id="dash-loading" class="auth-note" aria-live="polite">Checking your sign-in…</p>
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
    </div>
  </div>
</div></section>
<section class="section auth-section"><div class="shell">
  <div class="section-label reveal"><span>Saved by you</span><span id="dash-saved-count">0 saved</span></div>
  <div id="dash-saved" class="saved-row"></div>
  <p id="dash-saved-empty" class="auth-note">Nothing saved yet. Tap Save on any resource below and it will live here.</p>
  <div class="section-label reveal"><span>Member hub</span><span>All tools, assets &amp; content</span></div>
  <div class="dash-grid">{cards}</div>
  <div class="dash-account reveal">
    <h2 class="auth-title">Your account</h2>
    <p>Signed in with Google. Your session lasts 7 days on this device and can be ended any time with Sign out. Saved items are stored in this browser for your email.</p>
    <p><a href="/resources/">Browse the full resources index →</a> · <a href="/follow/">Follow the work →</a></p>
  </div>
</div></section>
''' + cta_panel()

write("/dashboard/index.html", auth_page("/dashboard/", "Member Dashboard — Nobir Hossen",
    "Your member dashboard: all tools, assets and content, plus your saved resources.", dash_body))

# ---------------- Admin ----------------
admin_body = '''<section class="page-hero auth-hero"><div class="shell">
  <p class="eyebrow reveal-hero">Admin system</p>
  <h1 class="page-title reveal-hero">Site <span class="grad-text">control</span><span class="dot">.</span></h1>
  <p class="page-sub reveal-hero">Separate from the member dashboard. Only allowlisted admin accounts can open this system.</p>
  <div id="admin-root">
    <p id="admin-loading" class="auth-note" aria-live="polite">Checking admin access…</p>
    <div id="admin-denied" class="auth-card reveal" hidden>
      <span class="auth-badge">Admin only</span>
      <h2 class="auth-title">Access denied</h2>
      <p class="auth-copy">This system is only for the site admin. If you are a member, your dashboard has everything built for you.</p>
      <a class="button button-dark" href="/dashboard/">Go to member dashboard →</a>
    </div>
    <div id="admin-main" hidden>
      <p class="dash-meta">Signed in as <strong id="admin-email"></strong> · <span class="role-pill">Admin</span></p>
      <div class="admin-grid">
        <div class="admin-panel reveal">
          <h2 class="auth-title">System status</h2>
          <dl class="sys-list">
            <div><dt>Google login configured</dt><dd id="sys-auth">…</dd></div>
            <div><dt>GOOGLE_CLIENT_ID set</dt><dd id="sys-client">…</dd></div>
            <div><dt>SESSION_SECRET set</dt><dd id="sys-secret">…</dd></div>
            <div><dt>Admin allowlist set</dt><dd id="sys-allowlist">…</dd></div>
            <div><dt>Tools published</dt><dd id="sys-tools">…</dd></div>
            <div><dt>Member database</dt><dd id="sys-db">…</dd></div>
            <div><dt>Site status API</dt><dd id="sys-status">…</dd></div>
          </dl>
          <p class="auth-note">Member list and counts need a database (phase 2). Nothing here is estimated or invented.</p>
          <button id="admin-logout" class="button button-dark" type="button">Sign out</button>
        </div>
        <div class="admin-panel reveal">
          <h2 class="auth-title">Quick links</h2>
          <ul class="admin-links">
            <li><a href="https://github.com/Nobir11/nobirhossen-xyz" target="_blank" rel="noopener noreferrer">GitHub repo ↗</a></li>
            <li><a href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Vercel dashboard ↗</a></li>
            <li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Google Cloud credentials ↗</a></li>
            <li><a href="/api/status" target="_blank" rel="noopener noreferrer">Site status API ↗</a></li>
            <li><a href="/resources/">Resources index →</a></li>
            <li><a href="/dashboard/">Member dashboard →</a></li>
          </ul>
          <h2 class="auth-title">Pages</h2>
          <p class="auth-copy">25 public pages: home, about, what I do, principles, resources + 16 resource pages, process, proof, follow. Member areas: /login/, /dashboard/, /admin/.</p>
        </div>
      </div>
    </div>
  </div>
</div></section>
'''

write("/admin/index.html", auth_page("/admin/", "Admin — Nobir Hossen",
    "Admin system for nobirhossen.xyz. Allowlisted accounts only.", admin_body))
print("auth pages done")
