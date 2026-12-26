#!/usr/bin/env python3
"""Generate multi-page nobirhossen.xyz from homepage source. Run: python3 build_pages.py"""
import base64, html, os, re, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://nobirhossen.xyz"
PHOTO = base64.b64encode(open(os.path.expanduser("~/workspace/profile-images/user-profile-reference.jpg"), "rb").read()).decode()
PHOTO_URI = "data:image/jpeg;base64," + PHOTO

# slug, name, category, promise, description, features[], command, ext_url, ext_label, system_stage, who
TOOLS = [
 ("growthy-content-os","Growthy Content OS","Flagship · 36 Agent Skills · Free",
  "36 agent skills that turn attention into trust and client conversations.",
  "36 agent skills that turn attention into trust and client conversations: positioning, pain mining, hooks, scripts, faceless and talking-head reels, carousels, every platform OS, repurposing, grading and analytics diagnosis. 30 themes, 60 effects, 60 hook patterns, 7 tested scripts. Original work, MIT.",
  ["Positioning and pain mining","Hooks and scripts","Faceless and talking-head reels","Carousels and every platform OS","Repurposing, grading and analytics diagnosis","30 themes · 60 effects · 60 hook patterns · 7 tested scripts"],
  "npx skills add Nobir11/growthy-content-os","https://github.com/Nobir11/growthy-content-os","Get the skills on GitHub","Position → Content → Trust → Client","Founders, creators and marketers who run AI agents and want one complete content system instead of scattered prompts."),
 ("short-form-clip-system","Short-Form Clip System","Agent Skill v2.0 · Free",
  "A complete short-form editing system for Claude and every AI agent.",
  "A complete short-form editing system for Claude and every AI agent: hook-scored moment mining, retention architecture, sound design, karaoke captions, platform variants, and 6 tested scripts that cut, trim and normalize the clips for real. Optimized for Claude, works everywhere.",
  ["Hook-scored moment mining","Retention architecture","Sound design","Karaoke captions","Platform variants","6 tested scripts that cut, trim and normalize"],
  "npx skills add Nobir11/short-form-clip-system","https://github.com/Nobir11/short-form-clip-system","Get the skill on GitHub","Content","Creators and editors turning long content into short-form clips with an AI agent."),
 ("scroll-stopping-design","Scroll-Stopping Design","Agent Skill · Free",
  "Result-driven social media and ad design, scored before it ships.",
  "An AI agent skill for result-driven social media and ad design: Pinterest-studied patterns, 10 psychological triggers, 14 layout archetypes, color and type systems, a critique rubric that scores every creative, and tested scripts that render real cards. Optimized for Claude, works with every agent.",
  ["Pinterest-studied patterns","10 psychological triggers","14 layout archetypes","Color and type systems","Critique rubric that scores every creative","Tested scripts that render real cards"],
  "npx skills add Nobir11/scroll-stopping-design","https://github.com/Nobir11/scroll-stopping-design","Get the skill on GitHub","Content → Trust","Marketers and designers who want every creative to earn the stop, the click and the save."),
 ("ai-visibility-audit","AI Visibility Audit","Live API · Live tool",
  "See how visible your brand is to AI answers.",
  "Checks how visible a brand or site is to AI answers, so you can see what AI systems can find, read and cite about you.",
  ["Checks brand/site visibility to AI answers","Shows what AI systems can find","Shows what AI systems can read and cite","Live tool with an API at /api/audit"],
  None,"https://nobirhossen.xyz/ai-visibility-audit","Open the live tool","Trust","Founders and marketers who want to know whether AI answers can find, read and cite their brand."),
 ("website-audit-cli","website-audit-cli","GitHub · npm soon",
  "Audit any public website URL from the command line.",
  "Audit any public website URL from the command line: reachability, HTTPS, SEO basics, Open Graph and Twitter Card tags, images, links, favicon, robots.txt and sitemap, with a scored report in the terminal, Markdown or JSON. No API key, no dependencies.",
  ["Reachability and HTTPS checks","SEO basics","Open Graph and Twitter Card tags","Images, links and favicon","robots.txt and sitemap","Scored report: terminal, Markdown or JSON","No API key, no dependencies"],
  "npx website-audit-cli https://example.com","https://github.com/Nobir11/website-audit-cli","View on GitHub","Trust","Anyone shipping a website who wants a fast, honest technical check before sharing the link."),
 ("content-system-cli","content-system-cli","GitHub · npm soon",
  "Generate a complete content system for a business from the command line.",
  "Generate a complete content system for a business from the command line: positioning, four content pillars mapped to Position, Content, Trust and Client, ready-to-use hooks, a 30-day content calendar and post templates for LinkedIn, Threads, Instagram and X. No API key, no dependencies.",
  ["Positioning output","Four pillars mapped to Position, Content, Trust and Client","Ready-to-use hooks","30-day content calendar","Post templates for LinkedIn, Threads, Instagram and X","No API key, no dependencies"],
  "npx content-system-cli","https://github.com/Nobir11/content-system-cli","View on GitHub","Position → Content","Founders and solo operators who need a starting content system today, not another blank doc."),
 ("thread-splitter","thread-splitter","GitHub · npm soon",
  "Split long text into Threads-safe and X-safe chunks, sentence-aware.",
  "Split long text into Threads-safe (500 chars) and X-safe (280 chars) chunks. Sentence-aware: whole sentences are packed first, then words, and a word is never broken unless it is longer than the limit itself.",
  ["Threads-safe 500-character chunks","X-safe 280-character chunks","Sentence-aware packing","Words are never broken mid-word"],
  None,"https://github.com/Nobir11/thread-splitter","View on GitHub","Content","Writers repurposing long posts into Threads and X without breaking sentences."),
 ("hook-scorer","hook-scorer","GitHub · npm soon",
  "Score a social-media hook from 0 to 100, with one concrete fix.",
  "Score a social-media hook from 0 to 100 on length, clarity, curiosity signals, question presence and banned clickbait patterns, with a breakdown and one concrete fix. The rules are transparent, so every point can be explained.",
  ["0–100 hook score","Length and clarity checks","Curiosity signals","Question presence","Banned clickbait pattern detection","Breakdown plus one concrete fix"],
  None,"https://github.com/Nobir11/hook-scorer","View on GitHub","Content","Creators who want to know why a hook works before they publish it."),
 ("content-calendar-generator","content-calendar-generator","GitHub",
  "Generate a 30-day content calendar from pillars, cadence and a start date.",
  "Generate a 30-day content calendar (Markdown table + CSV) from content pillars, a cadence and a start date. Deterministic: the same input always produces the same calendar.",
  ["30-day calendar","Markdown table output","CSV output","Built from pillars, cadence and start date","Deterministic: same input, same calendar"],
  None,"https://github.com/Nobir11/content-calendar-generator","View on GitHub","Content","Marketers planning a month of content who want structure without spreadsheet wrestling."),
 ("linkedin-text-formatter","linkedin-text-formatter","GitHub",
  "Convert Markdown to LinkedIn and Threads-safe plain text.",
  "Convert Markdown to LinkedIn / Threads-safe plain text: Unicode bold and italic, proper line breaks, links as plain URLs, with a character counter.",
  ["Markdown to plain text","Unicode bold and italic","Proper line breaks","Links as plain URLs","Character counter"],
  None,"https://github.com/Nobir11/linkedin-text-formatter","View on GitHub","Content","Writers drafting in Markdown and publishing on LinkedIn or Threads."),
 ("og-meta-checker","og-meta-checker","GitHub",
  "Report which Open Graph and Twitter Card tags are present vs missing.",
  "Fetch a URL and report which Open Graph and Twitter Card tags are present vs missing, with a pass/fail summary. Pure Node fetch, no API key, no dependencies.",
  ["Open Graph tag report","Twitter Card tag report","Present vs missing, clearly listed","Pass/fail summary","Pure Node fetch, no API key, no dependencies"],
  None,"https://github.com/Nobir11/og-meta-checker","View on GitHub","Trust","Anyone who shares links and wants the preview card to look right every time."),
]

ASSETS = [
 ("content-to-client-playbook","Content-to-Client Playbook","Working playbook · Interactive",
  "Four systems — Position, Content, Trust, Client — that turn attention into client conversations.",
  "Four systems — Position, Content, Trust, Client — that turn attention into client conversations. Fill it in, download your answers.",
  ["Position system","Content system","Trust system","Client system","Fill it in and download your answers"],
  None,"/playbook/","Open the playbook","Position → Content → Trust → Client","Founders and service businesses who want the whole system on one working page."),
 ("content-to-conversation-scorecard","Content-to-Conversation Scorecard","Lead magnet · PDF",
  "Find where content leaks attention before it becomes a conversation.",
  "Content-to-Conversation Scorecard + 30-Day Leak Tracker. A lead-magnet PDF for finding where content leaks attention before it becomes a conversation. Available via the main site.",
  ["Content-to-Conversation Scorecard","30-Day Leak Tracker","Finds where attention leaks before conversation"],
  None,"https://nobirstrategy.online","Get it via the main site","Trust → Client","Marketers getting views but not conversations, who need to find the leak."),
 ("ai-habit-system","AI Habit System","Digital product · Gumroad · Visual edition",
  "A digital product on Gumroad, visual edition.",
  "Digital product on Gumroad, visual edition.",
  ["Digital product","Visual edition","Available on Gumroad"],
  None,"https://nobirhossen.gumroad.com/l/ai-habit-system-visual-edition","See it on Gumroad","Content","People building a daily AI habit who learn visually."),
 ("growthy-social","Growthy Social","Agency · Live",
  "The agency. Turn attention into clients.",
  "The agency site. Turn attention into clients. Growthy Social is Nobir Hossen's agency identity, built on the same Position, Content, Trust, Client system this site documents.",
  ["Agency identity of Nobir Hossen","Tagline: Turn attention into clients","Built on Position, Content, Trust, Client"],
  None,"https://growthysocial.com","Visit the agency","Client","Founders, coaches, consultants and service businesses who want the system done with them."),
 ("nobirstrategy-online","nobirstrategy.online","Main website · Live",
  "The main website: services, work and contact. Start here to work together.",
  "The main website: services, work and contact. Start here to work together.",
  ["Services","Work","Contact","The starting point to work together"],
  None,"https://nobirstrategy.online","Visit the main site","Client","Anyone ready to talk about bringing the content system to their brand."),
]

ALL_RES = TOOLS + ASSETS
BY_SLUG = {r[0]: r for r in ALL_RES}


# slug -> (motif class, icon svg inner, [3 how-it-works steps])
THEMES = {
 "growthy-content-os": ("orbit", '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.6"/><ellipse cx="12" cy="12" rx="10" ry="4.6" transform="rotate(60 12 12)"/>', ["Position the brand", "Run 36 skills as one system", "Turn attention into conversations"]),
 "short-form-clip-system": ("film", '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M3 15h18M8 5v14M16 5v14"/>', ["Mine hook-scored moments", "Cut for retention + captions", "Ship platform variants"]),
 "scroll-stopping-design": ("poster", '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3.4"/><path d="M7 17h10"/>', ["Pick a proven pattern", "Design with triggers", "Score before it ships"]),
 "ai-visibility-audit": ("radar", '<circle cx="12" cy="12" r="2"/><path d="M12 12L19 5"/><path d="M5.6 18.4a9 9 0 1 1 12.8 0"/>', ["Enter your brand/site", "AI checks what it can find", "See what it can cite"]),
 "website-audit-cli": ("terminal", '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/>', ["Run one command", "Checks SEO, OG, links", "Scored report out"]),
 "content-system-cli": ("grid", '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>', ["Describe the business", "Get pillars + hooks", "30-day calendar ready"]),
 "thread-splitter": ("split", '<path d="M4 6h16M4 12h10M4 18h13"/><path d="M18 10l2 2-2 2"/>', ["Paste long text", "Sentence-aware packing", "Threads/X-safe chunks"]),
 "hook-scorer": ("gauge", '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4.5-5"/><circle cx="12" cy="16" r="1.6"/>', ["Paste your hook", "Scored 0–100", "One concrete fix"]),
 "content-calendar-generator": ("calendar", '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="8.5" cy="14.5" r="1.3"/><circle cx="12" cy="14.5" r="1.3"/><circle cx="15.5" cy="14.5" r="1.3"/>', ["Set pillars + cadence", "Pick a start date", "30 days, table + CSV"]),
 "linkedin-text-formatter": ("type", '<path d="M5 5h14M12 5v14M9 19h6"/>', ["Write in Markdown", "Convert formatting", "Paste clean on LinkedIn"]),
 "og-meta-checker": ("tag", '<path d="M3 12V4h8l9 9-8 8-9-9z"/><circle cx="8" cy="9" r="1.8"/>', ["Fetch any URL", "OG + Twitter tags listed", "Pass/fail summary"]),
 "content-to-client-playbook": ("book", '<path d="M5 3h13a1 1 0 0 1 1 1v17H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M8 8h7M8 12h5"/>', ["Fill four systems", "Position to Client", "Download your answers"]),
 "content-to-conversation-scorecard": ("score", '<path d="M5 20V10M12 20V4M19 20v-7"/>', ["Score your content", "Find the leak", "Track 30 days"]),
 "ai-habit-system": ("habit", '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v5h-5"/>', ["One small AI habit", "Visual daily system", "Compound every day"]),
 "growthy-social": ("growth", '<path d="M4 19L9 12l4 3 7-9"/><path d="M15 6h5v5"/>', ["Position clearly", "Content that trusts", "Clients follow"]),
 "nobirstrategy-online": ("home", '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>', ["See services + work", "Check the proof", "Start a conversation"]),
}
def theme_icon(slug):
    motif, inner, steps = THEMES.get(slug, ("orbit", '<circle cx="12" cy="12" r="8"/>', []))
    return f'<span class="theme-icon theme-{motif}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{inner}</svg></span>'
def how_strip(slug):
    steps = THEMES.get(slug, ("", "", []))[2]
    if not steps: return ""
    items = "".join(f'<li><b>{i+1}</b><span>{esc(st)}</span></li>' for i, st in enumerate(steps))
    return f'<ol class="how-strip" aria-label="How it works">{items}</ol>'

NAV_ITEMS = [("About","/about/"),("What I do","/what-i-do/"),("Resources","/resources/"),("Process","/process/"),("Proof","/proof/"),("Follow","/follow/")]

def esc(s): return html.escape(s, quote=True)

def nav(active=""):
    links = ""
    for label, href in NAV_ITEMS:
        cls = ' class="active" aria-current="page"' if href == active else ""
        if label == "Resources":
            links += f'''<span class="nav-drop"><a href="/resources/"{cls}>Resources</a><button class="drop-btn" aria-expanded="false" aria-haspopup="true" aria-label="Resources menu">▾</button><span class="drop-menu" role="menu">
            <a href="/resources/" role="menuitem">All resources</a>
            <a href="/resources/growthy-content-os/" role="menuitem">Growthy Content OS</a>
            <a href="/resources/short-form-clip-system/" role="menuitem">Short-Form Clip System</a>
            <a href="/resources/scroll-stopping-design/" role="menuitem">Scroll-Stopping Design</a>
            <a href="/resources/ai-visibility-audit/" role="menuitem">AI Visibility Audit</a>
            <a href="/resources/content-to-client-playbook/" role="menuitem">Content-to-Client Playbook</a>
            </span></span>'''
        else:
            links += f'<a href="{href}"{cls}>{label}</a>'
    return f'''<header class="nav" id="nav">
  <a class="brand" href="/" aria-label="Nobir Hossen home"><span class="brand-mark">N</span><span>Nobir Hossen<small>Growthy Social</small></span></a>
  <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="primary-nav" aria-label="Open menu"><span></span><span></span><span></span></button>
  <nav id="primary-nav" aria-label="Primary">{links}
    <a class="nav-login" href="/login/" data-auth-nav>Login</a>
    <span class="nav-social"><span class="nav-social-label">Follow Nobir</span><span class="soc-row soc-row-menu"><a class="soc-btn" href="https://www.linkedin.com/in/nobir-hossen" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-3a2.5 2.5 0 0 1 5 0v3"/></svg><span>LinkedIn</span></a><a class="soc-btn" href="https://www.instagram.com/nobir.smm" target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg><span>Instagram</span></a><a class="soc-btn" href="https://www.threads.net/@nobir.smm" target="_blank" rel="noopener noreferrer" aria-label="Threads (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 9.2c-.7-1-1.9-1.5-3.2-1.4-2 .2-3.4 1.9-3.3 4 .1 2.2 1.6 3.7 3.6 3.7 1.5 0 2.7-.9 3.2-2.3.4-1.2-.2-2.5-1.4-2.8-1-.3-2 .3-2.3 1.3"/></svg><span>Threads</span></a><a class="soc-btn" href="https://x.com/Nobir_smm" target="_blank" rel="noopener noreferrer" aria-label="X (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg><span>X</span></a><a class="soc-btn" href="https://facebook.com/nobir.wiplox" target="_blank" rel="noopener noreferrer" aria-label="Facebook (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h-2.5A3.5 3.5 0 0 0 9 7.5V10H6.5v3.5H9V21h3.8v-7.5h2.7l.5-3.5h-3.2V7.8c0-.5.4-.8.9-.8H15z"/></svg><span>Facebook</span></a><a class="soc-btn" href="https://github.com/Nobir11" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4 1.2-4-2-5.5-2.5M12 3a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.5.5-3-1.2-3-1.2-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4.9 1.4.9.8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.4 0-1 .3-1.8.9-2.4-.1-.2-.4-1.1.1-2.3 0 0 .7-.2 2.4.9a8.3 8.3 0 0 1 4.4 0c1.7-1.1 2.4-.9 2.4-.9.5 1.2.2 2.1.1 2.3.6.6.9 1.4.9 2.4 0 3.4-2.1 4.2-4.1 4.4.3.3.6.8.6 1.7v2.5c0 .2.2.5.6.4A9 9 0 0 0 12 3z"/></svg><span>GitHub</span></a></span></span>
    <a class="nav-cta" href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">Work with me <span aria-hidden="true">↗</span></a>
  </nav>
</header>'''

FOOTER = '''<footer>
  <div class="shell footer-grid">
    <div><a class="brand footer-brand" href="/"><span class="brand-mark">N</span><span>Nobir Hossen<small>Growthy Social</small></span></a><p>Social Media Marketing Strategist<br>Founder, Growthy Social<br>Dhaka, Bangladesh</p></div>
    <nav aria-label="Footer pages"><a href="/about/">About</a><a href="/what-i-do/">What I do</a><a href="/principles/">Principles</a><a href="/resources/">Resources</a><a href="/process/">Process</a><a href="/proof/">Proof</a><a href="/follow/">Follow</a><a href="/login/">Member login</a><a href="/dashboard/">Dashboard</a><a href="/privacy/">Privacy Policy</a><a href="/terms/">Terms of Service</a></nav>
    <div class="footer-links"><a href="mailto:nobir.contact@gmail.com">nobir.contact@gmail.com</a><a href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">nobirstrategy.online</a><a href="https://growthysocial.com" target="_blank" rel="noopener noreferrer">growthysocial.com</a><a href="https://github.com/Nobir11" target="_blank" rel="noopener noreferrer">github.com/Nobir11</a></div>
  </div>
  <div class="shell footer-fine"><span>© <span data-year>2026</span> Nobir Hossen</span><span>Content systems that turn attention into trust &amp; client conversations.</span><a href="#top">Back to top ↑</a></div>
</footer>
<button class="to-top" id="to-top" aria-label="Back to top">↑</button>'''

HEAD_TAIL = '''<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23FF6A00'/%3E%3Ccircle cx='47' cy='17' r='7' fill='%23111111'/%3E%3Ctext x='29' y='46' font-family='Arial,sans-serif' font-size='34' font-weight='700' fill='%23FFFFFF' text-anchor='middle'%3EN%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css?v=20261226a">'''

def page(path, title, desc, body, active="", schema=""):
    url = SITE + path
    return f'''<!doctype html>
<html lang="en">
<head>
<script>document.documentElement.classList.add("js")</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nobir Hossen">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="theme-color" content="#FFFFFF">
{HEAD_TAIL}
{schema}
</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>
{nav(active)}
<main id="main">
{body}
</main>
{FOOTER}
<script src="/assets/main.js?v=20261226a" defer></script>
</body>
</html>
'''

def marquee(words, cls="marquee-hero"):
    seq = "".join(f"<span>{esc(w)}</span><i>✦</i>" for w in words)
    return f'<div class="marquee {cls}" aria-hidden="true"><div class="marquee-track">{seq}{seq}</div></div>'

def cta_panel():
    return '''<section class="section cta-section"><div class="shell"><div class="cta-panel reveal">
      <p>Want this system on your brand?</p>
      <a href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">Start at nobirstrategy.online <span aria-hidden="true">↗</span></a>
    </div></div></section>'''

def related(slug, n=3):
    idx = [r[0] for r in ALL_RES].index(slug)
    picks = [ALL_RES[(idx + k) % len(ALL_RES)] for k in (1, 2, 3)][:n]
    cards = "".join(f'''<a class="related-card themed reveal" href="/resources/{r[0]}/">{theme_icon(r[0])}<span>{esc(r[2])}</span><strong>{esc(r[1])}</strong><em>{esc(r[3])}</em>{how_strip(r[0])}<b>Open page →</b></a>''' for r in picks)
    return f'''<section class="section related"><div class="shell">
    <div class="section-label reveal"><span>Keep exploring</span><span>Related resources</span></div>
    <div class="related-grid">{cards}</div></div></section>'''

def detail_page(r):
    slug, name, cat, promise, desc, feats, cmd, ext, ext_label, stage, who = r
    ext_attr = '' if ext.startswith("/") else ' target="_blank" rel="noopener noreferrer"'
    feat_cards = "".join(f'<article class="feature-card reveal"><span>{i+1:02d}</span><p>{esc(f)}</p></article>' for i, f in enumerate(feats))
    cmd_block = ""
    if cmd:
        cmd_block = f'''<div class="command-box reveal"><div class="command-head"><span>Install / run</span><button class="copy-btn" data-copy="{esc(cmd)}" aria-label="Copy command">Copy</button></div><code>{esc(cmd)}</code></div>'''
    body = f'''
<section class="page-hero">
  <div class="hero-art" aria-hidden="true"><span class="orb orb-a"></span><span class="orb orb-b"></span><span class="hero-ring"></span><span class="hero-lines"></span></div>
  <div class="shell hero-shell">
    <nav class="crumbs reveal-hero" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/resources/">Resources</a><span aria-hidden="true">/</span><span aria-current="page">{esc(name)}</span></nav>
    <p class="eyebrow reveal-hero">{theme_icon(slug)} {esc(cat)}</p>
    <h1 class="page-title"><span class="line-mask"><span>{esc(name)}<span class="dot">.</span></span></span></h1>
    <p class="hero-intro reveal-hero">{esc(promise)}</p>
    <div class="hero-actions page-actions reveal-hero">
      <a class="button button-dark" href="{esc(ext)}"{ext_attr}>{esc(ext_label)} <span aria-hidden="true">↗</span></a>
      <a class="button button-line" href="/resources/">All resources <span aria-hidden="true">→</span></a>
    </div>
    <p class="three-words reveal-hero">System stage <i>·</i> {esc(stage)}</p>
  </div>
  {marquee([name, "Position", "Content", "Trust", "Client"])}
</section>

<section class="section">
  <div class="shell detail-grid">
    <div>
      <div class="section-label reveal"><span>What it does</span><span>{esc(cat)}</span></div>
      <p class="lead reveal">{esc(desc)}</p>
      <div class="how-box reveal"><h2 class="mini-title">How it works</h2>{how_strip(slug)}</div>
      {cmd_block}
      <div class="who-box reveal"><h2 class="mini-title">Who it is for</h2><p>{esc(who)}</p></div>
      <div class="who-box reveal"><h2 class="mini-title">How it fits the system</h2><p>Position → Content → Trust → Client. This resource works at the <strong>{esc(stage)}</strong> stage: the part of the system where attention becomes trust, and trust becomes a conversation. See the full <a href="/process/">process</a> or browse <a href="/resources/">every resource</a>.</p></div>
    </div>
    <div>
      <div class="section-label reveal"><span>Key features</span><span>{len(feats):02d} points</span></div>
      <div class="feature-grid">{feat_cards}</div>
    </div>
  </div>
</section>
{related(slug)}
{cta_panel()}
'''
    schema = f'<script type="application/ld+json">{{"@context":"https://schema.org","@type":"CreativeWork","name":{esc(name)!r},"description":{esc(promise)!r},"url":"{SITE}/resources/{slug}/","author":{{"@type":"Person","name":"Nobir Hossen"}}}}</script>'.replace("'", '"')
    return page(f"/resources/{slug}/", f"{name} — Nobir Hossen", promise, body, "/resources/", schema)

def write(path, content):
    full = os.path.join(ROOT, path.lstrip("/"))
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(content)
    print("wrote", path)

PROOF_CARDS = '''
        <article class="proof-card reveal"><strong><span data-count="2.6" data-decimals="1" data-suffix="M">2.6M</span></strong><p>Threads views from 1 Nov to 25 Dec 2026 (2,593,815), 99.69% from non-followers, 68% from the USA. About 490 followers. Small audience, outsized reach.</p><small>Source: Threads analytics, 1 Nov–25 Dec 2026.</small></article>
        <article class="proof-card reveal"><strong><span data-count="1201" data-format="comma">1,201</span></strong><p>LinkedIn impressions from one post, with 21 comments, 4 DMs and 1 client in 7 hours. No paid promotion.</p><small>Source: LinkedIn post analytics, as recorded by Nobir.</small></article>
        <article class="proof-card reveal"><strong><span data-count="127">127</span></strong><p>Product orders at 14.3% conversion. Content that sells, not just content that scrolls.</p><small>Source: product sales dashboard, as reported by Nobir, Dec 2026.</small></article>
        <article class="proof-card reveal"><strong><span data-count="99.69" data-decimals="2" data-suffix="%">99.69%</span></strong><p>of Threads views came from non-followers, 1 Nov to 25 Dec 2026. Discovery, not just followers.</p><small>Source: Threads analytics, 1 Nov–25 Dec 2026.</small></article>
        <article class="proof-card reveal"><strong><span data-count="1166123" data-format="comma">1,166,123</span></strong><p>Facebook views in 28 days.</p><small>Source: Facebook insights, verified 2026-11-27.</small></article>'''

SOCIALS = '''
      <a class="social reveal" href="https://www.threads.net/@nobir.smm" target="_blank" rel="noopener noreferrer"><span class="social-name">Threads</span><span class="social-handle">@nobir.smm</span><span class="social-desc">Daily hooks and conversation · 2.6M views, about 490 followers (1 Nov–25 Dec 2026)</span><span aria-hidden="true">↗</span></a>
      <a class="social reveal" href="https://www.linkedin.com/in/nobir-hossen" target="_blank" rel="noopener noreferrer"><span class="social-name">LinkedIn</span><span class="social-handle">in/nobir-hossen</span><span class="social-desc">Professional profile and posts</span><span aria-hidden="true">↗</span></a>
      <a class="social reveal" href="https://www.instagram.com/nobir.smm" target="_blank" rel="noopener noreferrer"><span class="social-name">Instagram</span><span class="social-handle">@nobir.smm</span><span class="social-desc">Reels and visual content</span><span aria-hidden="true">↗</span></a>
      <a class="social reveal" href="https://x.com/Nobir_smm" target="_blank" rel="noopener noreferrer"><span class="social-name">X</span><span class="social-handle">@Nobir_smm</span><span class="social-desc">Short posts and takes</span><span aria-hidden="true">↗</span></a>
      <a class="social reveal" href="https://facebook.com/nobir.wiplox" target="_blank" rel="noopener noreferrer"><span class="social-name">Facebook</span><span class="social-handle">nobir.wiplox</span><span class="social-desc">Personal profile posts and videos</span><span aria-hidden="true">↗</span></a>'''

def page_hero(crumb, eyebrow, title_html, intro, words):
    return f'''
<section class="page-hero">
  <div class="hero-art" aria-hidden="true"><span class="orb orb-a"></span><span class="orb orb-b"></span><span class="hero-ring"></span><span class="hero-lines"></span></div>
  <div class="shell hero-shell">
    <nav class="crumbs reveal-hero" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">{esc(crumb)}</span></nav>
    <p class="eyebrow reveal-hero">{esc(eyebrow)}</p>
    <h1 class="page-title"><span class="line-mask"><span>{title_html}</span></span></h1>
    <p class="hero-intro reveal-hero">{intro}</p>
  </div>
  {marquee(words)}
</section>'''

def section_pages():
    # ABOUT with photo
    body = page_hero("About", "01 / Who I am", 'Who I am<span class="dot">.</span>',
        "I am Nobir Hossen, a Social Media Marketing Strategist building from Dhaka for founders, coaches, consultants, creators and service businesses who are good at what they do, but not yet visible for it.",
        ["Nobir Hossen", "Growthy Social", "Dhaka", "Content Systems", "Trust"]) + f'''
<section class="section about"><div class="shell">
  <div class="about-page-grid">
    <figure class="portrait-card reveal">
      <img src="{PHOTO_URI}" alt="Portrait of Nobir Hossen" width="150" height="150" loading="eager">
      <figcaption><strong>Nobir Hossen</strong><span>Social Media Marketing Strategist</span><span>Founder, Growthy Social · Dhaka, Bangladesh</span></figcaption>
    </figure>
    <div>
      <p class="lead reveal">Since February 2023, my work has stayed on one problem: expertise that stays invisible does not create conversations.</p>
      <p class="reveal">So I build the system around it: clear positioning, content people remember, proof people can check, and a path from attention to a real conversation. I build content systems that turn attention into trust &amp; client conversations.</p>
      <div class="about-stats reveal" aria-label="Current numbers">
        <div><strong><span data-count="2.6" data-decimals="1" data-suffix="M">2.6M</span></strong><span>Threads views</span><small>about 490 followers · 1 Nov–25 Dec 2026</small></div>
        <div><strong><span data-count="127">127</span></strong><span>Product orders</span><small>14.3% conversion</small></div>
        <div><strong><span data-count="11">11</span></strong><span>Tools built</span><small>1 live API · open resources</small></div>
      </div>
    </div>
  </div>
  <div class="vision-grid">
    <article class="vision-card reveal"><span class="number">01</span><h3>Vision</h3><p>A world where the best operator in the room is also the easiest one to find, understand and trust.</p></article>
    <article class="vision-card reveal"><span class="number">02</span><h3>Mission</h3><p>Turn scattered posting into a content system that compounds: position clearly, publish with intent, earn trust, start client conversations.</p></article>
    <article class="vision-card reveal"><span class="number">03</span><h3>Where to start</h3><p>See <a href="/what-i-do/">what I do</a>, check the <a href="/proof/">proof</a>, or open the <a href="/resources/growthy-content-os/">Growthy Content OS</a>.</p></article>
  </div>
</div></section>
<section class="section proof"><div class="shell">
  <div class="section-label reveal"><span>Proof, with receipts</span><span>Checked numbers</span></div>
  <div class="proof-grid">{PROOF_CARDS}</div>
</div></section>
{cta_panel()}'''
    write("/about/index.html", page("/about/", "About Nobir Hossen — Social Media Marketing Strategist",
        "Nobir Hossen, Social Media Marketing Strategist in Dhaka, founder of Growthy Social. Vision, mission and checked proof.", body, "/about/"))

    # WHAT I DO
    services = [("Positioning","I make invisible expertise easy to understand."),("Hooks","I turn one clear problem into content people stop for."),
     ("Content system","I build pillars around problem, process and proof."),("Personal brand","I design profiles that convert curiosity into trust."),
     ("AI marketing","I use AI for speed, never as a substitute for judgment."),("Conversation","I turn views into replies, DMs and qualified conversations."),
     ("Diagnosis","I measure the floor, not only the viral ceiling."),("Build in public","I ship tools that make the system easier to run.")]
    rows = "".join(f'<li class="reveal"><span>{i+1:02d}</span><p>{esc(d)}</p><em>{esc(n)}</em></li>' for i, (n, d) in enumerate(services))
    body = page_hero("What I do", "02 / The work", 'Systems, not random posts<span class="dot">.</span>',
        "Eight parts of one system. Each one exists to move attention closer to a client conversation.",
        ["Positioning","Hooks","Content Strategy","Personal Brand","AI Workflows","Trust"]) + f'''
<section class="section work"><div class="shell">
  <div class="section-label dark-label reveal"><span>What I do</span><span>01–08</span></div>
  <ol class="service-list">{rows}</ol>
  <p class="lead reveal">The tools behind this work are open: start with the <a href="/resources/growthy-content-os/">Growthy Content OS</a>, then browse <a href="/resources/">every resource</a>.</p>
</div></section>
{cta_panel()}'''
    write("/what-i-do/index.html", page("/what-i-do/", "What I Do — Nobir Hossen",
        "Positioning, hooks, content systems, personal brand, AI marketing, conversation, diagnosis and building in public.", body, "/what-i-do/"))

    # PRINCIPLES
    body = page_hero("Principles", "03 / What I stand for", 'Three ideas I refuse to compromise<span class="dot">.</span>',
        "The rules under every post, tool and client system on this site.",
        ["Proof over claims","Systems over posts","Trust over reach"]) + f'''
<section class="section principles"><div class="shell">
  <div class="principle-grid">
    <article class="principle reveal"><span>01</span><h3>Proof over claims</h3><p>Numbers carry a source and a date. If it cannot be checked, it does not become a headline. See the <a href="/proof/">proof page</a>.</p></article>
    <article class="principle reveal"><span>02</span><h3>Systems over posts</h3><p>One good post is luck. A repeatable system is an asset a business can actually grow on. See the <a href="/process/">process</a>.</p></article>
    <article class="principle reveal"><span>03</span><h3>Trust over reach</h3><p>Reach opens the door. Trust is what makes the right person walk through it and start a conversation.</p></article>
  </div>
</div></section>
{cta_panel()}'''
    write("/principles/index.html", page("/principles/", "Principles — Nobir Hossen",
        "Proof over claims, systems over posts, trust over reach. Three ideas Nobir Hossen refuses to compromise.", body, ""))

    # PROCESS
    steps = [("Position","Name the problem, the buyer and the reason to choose you. Clarity first, volume second."),
     ("Content","Publish around problem, process and proof, in formats native to each platform."),
     ("Trust","Show the work, the numbers and the thinking. Let people verify before they believe."),
     ("Client","Make the next step obvious, then turn replies and DMs into qualified conversations.")]
    cards = "".join(f'<article class="process-card reveal"><span>{i+1:02d}</span><h3>{n}</h3><p>{d}</p></article>' for i, (n, d) in enumerate(steps))
    body = page_hero("Process", "05 / How it works", 'How attention becomes a conversation<span class="dot">.</span>',
        "Position, Content, Trust, Client. Four stages, in order, every time.",
        ["Position","Content","Trust","Client","Growthy Social"]) + f'''
<section class="section process"><div class="shell">
  <div class="process-grid">{cards}</div>
  <p class="lead reveal">Want it as a working document? Open the <a href="/resources/content-to-client-playbook/">Content-to-Client Playbook</a> and fill in your own four systems.</p>
</div></section>
{cta_panel()}'''
    write("/process/index.html", page("/process/", "Process — Position, Content, Trust, Client | Nobir Hossen",
        "How attention becomes a conversation: Position, Content, Trust, Client.", body, "/process/"))

    # PROOF
    body = page_hero("Proof", "06 / Proof, with receipts", 'Numbers checked, not claimed<span class="dot">.</span>',
        "Every figure below carries its source and the date it was checked. If it cannot be checked, it does not become a headline.",
        ["Proof","Receipts","Sources","Dates","Trust"]) + f'''
<section class="section proof"><div class="shell">
  <div class="proof-grid">{PROOF_CARDS}</div>
</div></section>
{cta_panel()}'''
    write("/proof/index.html", page("/proof/", "Proof — Checked Numbers | Nobir Hossen",
        "Threads, LinkedIn, product and Facebook numbers with sources and dates, checked before they are claimed.", body, "/proof/"))

    # FOLLOW / CONTACT
    body = page_hero("Follow", "07 / Be part of it", 'Be part of what’s next<span class="dot">.</span>',
        "Five profiles, one system. Follow the build in public, or bring the system to your brand.",
        ["Threads","LinkedIn","Instagram","X","Facebook"]) + f'''
<section class="section follow"><div class="shell">
  <div class="social-list">{SOCIALS}</div>
  <div class="who-box reveal"><h2 class="mini-title">Contact</h2>
  <p>Email: <a href="mailto:nobir.contact@gmail.com">nobir.contact@gmail.com</a> · Main website: <a href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">nobirstrategy.online</a> · Agency: <a href="https://growthysocial.com" target="_blank" rel="noopener noreferrer">growthysocial.com</a> · GitHub: <a href="https://github.com/Nobir11" target="_blank" rel="noopener noreferrer">github.com/Nobir11</a></p></div>
</div></section>
{cta_panel()}'''
    write("/follow/index.html", page("/follow/", "Follow & Contact — Nobir Hossen",
        "Threads, LinkedIn, Instagram, X and Facebook profiles, plus email and work-with-me contact.", body, "/follow/"))

def resources_index():
    def card(r, kind):
        slug, name, cat, promise = r[0], r[1], r[2], r[3]
        search = esc((name + " " + cat + " " + promise).lower())
        return f'''<a class="index-card themed reveal" href="/resources/{slug}/" data-kind="{kind}" data-search="{search}">
          {theme_icon(slug)}<span class="index-cat">{esc(cat)}</span><strong>{esc(name)}</strong><em>{esc(promise)}</em>{how_strip(slug)}<b>Open page →</b></a>'''
    cards = "".join(card(r, "tool") for r in TOOLS) + "".join(card(r, "asset") for r in ASSETS)
    body = page_hero("Resources", "04 / Resources", 'Building the toolkit<span class="dot">.</span>',
        "Every tool, asset and product in one place. Search it, filter it, open any page. Small, focused, no fluff.",
        ["Growthy Content OS","Agent Skills","CLI Tools","Playbook","Products"]) + f'''
<section class="section resources"><div class="shell">
  <div class="filter-bar reveal" role="search">
    <label class="search-box"><span class="sr-only">Search resources</span>
      <input type="search" id="resource-search" placeholder="Search tools, skills, products…" autocomplete="off"></label>
    <div class="filter-btns" role="group" aria-label="Filter resources">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="tool">Tools</button>
      <button class="filter-btn" data-filter="asset">Assets &amp; products</button>
    </div>
    <p class="filter-count" id="filter-count" aria-live="polite"></p>
  </div>
  <div class="index-grid" id="resource-grid">{cards}</div>
  <p class="no-results" id="no-results" hidden>No resource matches that search. <button class="text-btn" id="clear-search">Clear search</button></p>
</div></section>
{cta_panel()}'''
    write("/resources/index.html", page("/resources/", "Resources — Tools, Skills & Products | Nobir Hossen",
        "All 11 tools plus assets and products: Growthy Content OS, agent skills, CLI tools, playbook and more, each with its own page.", body, "/resources/"))

def legal_section(num, title, inner):
    return f'<h2><span class="num">{num}</span>{title}</h2>{inner}'

def legal_pages():
    mail = '<a href="mailto:nobir.contact@gmail.com">nobir.contact@gmail.com</a>'
    privacy_body = page_hero("Privacy Policy", "Privacy", 'Privacy Policy<span class="dot">.</span>',
        "Plain language, no fine-print games: what Google shares when you sign in, what this site stores, and what it never does with your data.",
        ["Privacy", "Google Sign-In", "Your Data", "No Selling", "Trust"]) + f'''
<section class="section"><div class="shell"><div class="legal-wrap">
  <span class="legal-updated reveal">Last updated · December 24, 2026</span>
  <div class="legal-card reveal">
  {legal_section("01", "Who runs this site", f"""
    <p>nobirhossen.xyz is run by <strong>Nobir Hossen</strong>, a Social Media Marketing Strategist based in Dhaka, Bangladesh, and founder of Growthy Social. This is a personal site, not a large company. For anything in this policy, contact {mail}.</p>""")}
  {legal_section("02", "What Google shares when you sign in", """
    <p>Member login uses <strong>Sign in with Google</strong>. When you choose to sign in, Google shares only your basic profile with this site:</p>
    <ul>
      <li>Your <strong>name</strong></li>
      <li>Your <strong>email address</strong> (and whether Google has verified it)</li>
      <li>Your <strong>profile photo</strong> URL</li>
      <li>A Google account identifier used to recognise your sign-in</li>
    </ul>
    <p>This site never sees or receives your Google password. It does not ask for access to your Gmail, Drive, contacts, or any other Google data.</p>""")}
  {legal_section("03", "How that information is used", """
    <p>Your name, email and photo are used only to:</p>
    <ul>
      <li>Sign you in and show your member dashboard</li>
      <li>Recognise the site administrator account, which is matched against a private allowlist</li>
      <li>Reply to you if you contact Nobir directly</li>
      <li>Show your member profile to Nobir in his private admin system</li>
    </ul>
    <p>When you sign in, a member profile is stored in a private database (Supabase) controlled by Nobir: your name, email, photo, sign-in dates, any profile details you choose to add (such as phone, profession and about), and any resource access granted to you. It is <strong>never public</strong> and never sold. Only Nobir's admin account can see member details.</p>""")}
  {legal_section("04", "The session cookie", """
    <p>After Google sign-in, the site sets one cookie, <strong>nh_session</strong>, so you stay signed in. It is a signed token containing your name, email, photo URL and member/admin role. It is <strong>HttpOnly</strong> (page scripts cannot read it), sent only over HTTPS, and it <strong>expires after 7 days</strong>. Signing out clears it immediately. This cookie exists only to keep you logged in; it is not used for advertising or cross-site tracking.</p>""")}
  {legal_section("05", "Your profile and bookmarks", """
    <p>Profile details you add on your dashboard (contact number, profession, about, photo and optional fields) are stored in the member database so Nobir can know who his members are and grant the right access. Contact number, profession and about are mandatory to complete your profile; everything else is optional. Resources you save (bookmarks) stay in your own browser's local storage on that device.</p>""")}
  {legal_section("06", "What this site does not do", """
    <ul>
      <li>Your data is <strong>never sold</strong> or rented to anyone.</li>
      <li>There are <strong>no ads</strong> on this site.</li>
      <li>The site code contains <strong>no analytics or advertising tracking scripts</strong>.</li>
      <li>You will not be added to a mailing list just for signing in.</li>
    </ul>""")}
  {legal_section("07", "Hosting and technical logs", """
    <p>The site is hosted on Vercel. Like almost every host, Vercel's infrastructure may process standard technical data such as IP address, browser type and request logs to serve pages and keep the service secure. Google processes your sign-in under Google's own privacy policy. Pages also load fonts from Google Fonts, and links to GitHub, Gumroad and social profiles lead to services with their own policies.</p>""")}
  {legal_section("08", "Your choices and data deletion", f"""
    <p>You can sign out at any time, clear the session cookie and bookmarks in your browser, and revoke this site's access from your Google Account's third-party access settings. To request deletion of any information connected with your sign-in, or to ask what is held about you, email {mail} from the address you signed in with. On request, Nobir will delete your member profile and access grants from the database.</p>""")}
  {legal_section("09", "Children", """
    <p>This site and its member login are intended for adults and working professionals. It is not directed at children.</p>""")}
  {legal_section("10", "Changes to this policy", f"""
    <p>If how data is handled changes, for example if a member database or analytics is added later, this page will be updated and the date above will change. Questions about this policy: {mail}.</p>""")}
  <div class="legal-note"><p>Short version: Google shares your name, email and photo so you can sign in. Your member profile is stored privately for Nobir's admin system, never public, never sold. A 7-day cookie keeps you logged in. No ads, no tracking scripts.</p></div>
  </div>
</div></div></section>''' + cta_panel()
    write("/privacy/index.html", page("/privacy/", "Privacy Policy — Nobir Hossen",
        "How nobirhossen.xyz handles Google sign-in data: name, email and profile photo, a 7-day session cookie, browser-local bookmarks, no selling data, no ads, no tracking scripts.",
        privacy_body, ""))

    terms_body = page_hero("Terms of Service", "Terms", 'Terms of Service<span class="dot">.</span>',
        "The simple rules for using this site, its resources and member login. Written plainly, so there are no surprises.",
        ["Terms", "Resources", "Member Login", "Fair Use", "Trust"]) + f'''
<section class="section"><div class="shell"><div class="legal-wrap">
  <span class="legal-updated reveal">Last updated · December 24, 2026</span>
  <div class="legal-card reveal">
  {legal_section("01", "About these terms", f"""
    <p>These terms cover nobirhossen.xyz, run by <strong>Nobir Hossen</strong>, a Social Media Marketing Strategist based in Dhaka, Bangladesh, and founder of Growthy Social. By using this site, its resources, or member login, you agree to these terms. If you do not agree, please do not use the site. Contact: {mail}.</p>""")}
  {legal_section("02", "Resources and content", """
    <p>The tools, skills, playbooks and other resources listed here are provided to help you build better content systems. You may use them for your own work and business, following any licence stated on the resource itself. Where a resource is open source, its repository licence (for example MIT) is the licence that applies. Content on this site, including text and design, belongs to Nobir Hossen unless a licence or credit says otherwise; please do not republish it as your own.</p>""")}
  {legal_section("03", "Member accounts", """
    <p>Anyone may sign in with a Google account to use the member dashboard. You are responsible for activity under your Google account, so keep your Google account secure. Member access is a convenience for reaching resources and content; it does not create a client relationship, a paid subscription, or a guarantee that any specific resource will remain available.</p>""")}
  {legal_section("04", "Admin rights", """
    <p>A separate admin system is reserved for Nobir Hossen. Nobir may change, move or remove any page or resource, update these terms, and restrict or remove member access for anyone who abuses the site, without prior notice. Nothing here obliges Nobir to keep any feature running.</p>""")}
  {legal_section("05", "Acceptable use", """
    <p>Please do not:</p>
    <ul>
      <li>Try to break, overload, scrape aggressively, or gain unauthorised access to the site, member dashboards, or the admin system</li>
      <li>Impersonate Nobir Hossen, Growthy Social, or another member</li>
      <li>Use the resources or content for spam, fraud, or anything unlawful</li>
      <li>Resell or redistribute paid products in breach of their licence or store terms</li>
    </ul>""")}
  {legal_section("06", "Products and external services", """
    <p>Some resources link to external services such as GitHub, Gumroad and social platforms. Purchases, downloads and accounts on those services are governed by their own terms. Nobir is not responsible for third-party services he does not control.</p>""")}
  {legal_section("07", "No warranty", """
    <p>Resources and content are provided <strong>as is</strong>, in good faith and with checked numbers where numbers are shown, but without warranties of any kind. Marketing results depend on your market, offer and execution; nothing on this site guarantees views, followers, clients or revenue. Test tools before relying on them in production.</p>""")}
  {legal_section("08", "Limitation of liability", """
    <p>To the extent allowed by law, Nobir Hossen is not liable for indirect or consequential losses arising from using, or being unable to use, this site or its resources. Your remedy for dissatisfaction with the site is to stop using it and, for paid products, to use the refund route of the store you bought from.</p>""")}
  {legal_section("09", "Privacy", """
    <p>How sign-in data is handled is explained in the <a href="/privacy/">Privacy Policy</a>, which forms part of these terms.</p>""")}
  {legal_section("10", "Changes and contact", f"""
    <p>These terms may be updated as the site grows; the date above will change when they do. Continuing to use the site after an update means you accept the updated terms. Questions: {mail}.</p>""")}
  <div class="legal-note"><p>Short version: use the resources fairly, respect licences, do not abuse member login, and understand results are never guaranteed. Admin access stays with Nobir.</p></div>
  </div>
</div></div></section>''' + cta_panel()
    write("/terms/index.html", page("/terms/", "Terms of Service — Nobir Hossen",
        "Terms for using nobirhossen.xyz, its tools and resources, and member Google login: fair use, licences, admin rights, no warranty, and contact details.",
        terms_body, ""))

def not_found():
    body = page_hero("404", "Page not found", 'This page does not exist<span class="dot">.</span>',
        "The link may be old, or the page may have moved. Everything that exists is one click away.",
        ["404","Home","Resources","About","Proof"]) + f'''
<section class="section"><div class="shell">
  <div class="related-grid">
    <a class="related-card reveal" href="/"><span>Start</span><strong>Homepage</strong><em>Attention in. Trust out. Clients follow.</em><b>Go home →</b></a>
    <a class="related-card reveal" href="/resources/"><span>Toolkit</span><strong>All resources</strong><em>11 tools, assets and products, each with its own page.</em><b>Browse →</b></a>
    <a class="related-card reveal" href="/about/"><span>Person</span><strong>About Nobir</strong><em>Who I am, vision, mission and proof.</em><b>Read →</b></a>
  </div>
</div></section>'''
    write("/404.html", page("/404.html", "Page Not Found — Nobir Hossen", "This page does not exist. Go to the homepage or browse all resources.", body, ""))


def theme_homepage(s):
    # Add themed icon + how strip to homepage resource/flagship/asset cards once.
    if 'theme-icon' in s:
        return s
    slugs = ["short-form-clip-system","scroll-stopping-design","ai-visibility-audit","website-audit-cli",
             "content-system-cli","thread-splitter","hook-scorer","content-calendar-generator",
             "linkedin-text-formatter","og-meta-checker"]
    arts = list(re.finditer(r'<article class="resource reveal">', s))
    if len(arts) == 10:
        out, last = [], 0
        for m, slug in zip(arts, slugs):
            out.append(s[last:m.start()])
            out.append(f'<article class="resource themed reveal">{theme_icon(slug)}')
            last = m.end()
        out.append(s[last:])
        s = "".join(out)
        # how strip before each page-link inside resource cards
        for slug in slugs:
            s = s.replace(f'<a class="page-link" href="/resources/{slug}/">',
                          how_strip(slug) + f'<a class="page-link" href="/resources/{slug}/">', 1)
    s = s.replace('<article class="flagship reveal">',
                  f'<article class="flagship themed reveal">{theme_icon("growthy-content-os")}', 1)
    s = s.replace('<a class="text-link" href="/resources/growthy-content-os/">',
                  how_strip("growthy-content-os") + '<a class="text-link" href="/resources/growthy-content-os/">', 1)
    for slug in ["nobirstrategy-online","growthy-social","content-to-client-playbook","ai-habit-system"]:
        s = re.sub(r'(<a class="asset [^"]*reveal" href="/resources/' + slug + r'/">)',
                   r'\1' + theme_icon(slug).replace('\\','\\\\'), s, count=1)
    return s

SHOWCASE_HTML = '<div class="hero-showcase reveal-hero">\n      <div class="showcase-skills">\n        <p class="showcase-label"><span class="live-dot" aria-hidden="true"></span>What I do best</p>\n        <ul class="skill-grid"><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg></span><span class="skill-txt"><strong>Content Systems</strong><small>Position · Content · Trust · Client</small></span></li><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg></span><span class="skill-txt"><strong>Personal Branding</strong><small>Invisible expertise, made visible</small></span></li><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/><circle cx="12" cy="12" r="1.6"/></svg></span><span class="skill-txt"><strong>AI Marketing</strong><small>Speed with human judgment</small></span></li><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4.5 13.5H11L9.5 22 19 10h-6.5L13 2z"/></svg></span><span class="skill-txt"><strong>Hooks & Scripts</strong><small>First line earns the second</small></span></li><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 9.5l5 2.5-5 2.5z"/></svg></span><span class="skill-txt"><strong>Short-Form Video</strong><small>Reels built for retention</small></span></li><li class="skill-chip"><span class="skill-ico"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4.5"/></svg></span><span class="skill-txt"><strong>Client Conversations</strong><small>Views into qualified DMs</small></span></li></ul>\n      </div>\n      <div class="showcase-social">\n        <p class="showcase-label">Find me everywhere</p>\n        <div class="soc-row"><a class="soc-btn" href="https://www.linkedin.com/in/nobir-hossen" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-3a2.5 2.5 0 0 1 5 0v3"/></svg><span>LinkedIn</span></a><a class="soc-btn" href="https://www.instagram.com/nobir.smm" target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg><span>Instagram</span></a><a class="soc-btn" href="https://www.threads.net/@nobir.smm" target="_blank" rel="noopener noreferrer" aria-label="Threads (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 9.2c-.7-1-1.9-1.5-3.2-1.4-2 .2-3.4 1.9-3.3 4 .1 2.2 1.6 3.7 3.6 3.7 1.5 0 2.7-.9 3.2-2.3.4-1.2-.2-2.5-1.4-2.8-1-.3-2 .3-2.3 1.3"/></svg><span>Threads</span></a><a class="soc-btn" href="https://x.com/Nobir_smm" target="_blank" rel="noopener noreferrer" aria-label="X (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg><span>X</span></a><a class="soc-btn" href="https://facebook.com/nobir.wiplox" target="_blank" rel="noopener noreferrer" aria-label="Facebook (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h-2.5A3.5 3.5 0 0 0 9 7.5V10H6.5v3.5H9V21h3.8v-7.5h2.7l.5-3.5h-3.2V7.8c0-.5.4-.8.9-.8H15z"/></svg><span>Facebook</span></a><a class="soc-btn" href="https://github.com/Nobir11" target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in new tab)"><svg class="" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4 1.2-4-2-5.5-2.5M12 3a9 9 0 0 0-2.8 17.5c.4.1.6-.2.6-.4v-1.6c-2.5.5-3-1.2-3-1.2-.4-1-1-1.3-1-1.3-.8-.6.1-.6.1-.6.9.1 1.4.9 1.4.9.8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.4 0-1 .3-1.8.9-2.4-.1-.2-.4-1.1.1-2.3 0 0 .7-.2 2.4.9a8.3 8.3 0 0 1 4.4 0c1.7-1.1 2.4-.9 2.4-.9.5 1.2.2 2.1.1 2.3.6.6.9 1.4.9 2.4 0 3.4-2.1 4.2-4.1 4.4.3.3.6.8.6 1.7v2.5c0 .2.2.5.6.4A9 9 0 0 0 12 3z"/></svg><span>GitHub</span></a></div>\n        <p class="showcase-note">Five profiles, one system. Follow the build in public.</p>\n      </div>\n    </div>\n    '

def patch_homepage():
    p = os.path.join(ROOT, "index.html")
    s = open(p, encoding="utf-8").read()
    if 'id="primary-nav"' in s:
        s = re.sub(r'<header class="nav" id="nav">.*?</header>', nav("").replace("\\", "\\\\"), s, count=1, flags=re.S)
        s = re.sub(r'<footer>.*?</footer>', FOOTER.replace("\\", "\\\\"), s, count=1, flags=re.S)
        s = re.sub(r'\?v=2026122[456][a-z]', '?v=20261226a', s)

        if 'hero-showcase' not in s:
            s = s.replace('<div class="marquee marquee-hero"', SHOWCASE_HTML + '<div class="marquee marquee-hero"', 1)
        s = s.replace('<section class="hero" id="top"', '<section class="hero"', 1)
        # collapse duplicated back-to-top buttons left by repeated footer refreshes
        s = re.sub(r'(<button class="to-top" id="to-top" aria-label="Back to top">↑</button>\s*)+',
                   '<button class="to-top" id="to-top" aria-label="Back to top">↑</button>\n', s)
        s = theme_homepage(s)
        open(p, "w", encoding="utf-8").write(s)
        print("homepage footer refreshed")
        return
    # nav -> shared primary nav
    s = re.sub(r'<header class="nav" id="nav">.*?</header>', nav("").replace("\\", "\\\\"), s, count=1, flags=re.S)
    s = s.replace('<body>', '<body id="top">', 1)
    # hero portrait chip + actions to pages
    s = s.replace('<a class="button button-dark" href="#resources">Explore the resources',
                  '<a class="button button-dark" href="/resources/">Explore the resources')
    s = s.replace('<p class="three-words reveal-hero">Position <i>·</i> Content <i>·</i> Trust</p>',
                  f'''<p class="three-words reveal-hero">Position <i>·</i> Content <i>·</i> Trust</p>
    <a class="hero-portrait reveal-hero" href="/about/"><img src="{PHOTO_URI}" alt="Portrait of Nobir Hossen" width="150" height="150"><span><strong>Nobir Hossen</strong><small>Social Media Marketing Strategist · Founder, Growthy Social</small></span><b>About me →</b></a>''')
    # section labels link to pages
    for anchor, href, label in [("about","/about/","About"),("work","/what-i-do/","What I do"),
                                ("resources","/resources/","Our ventures"),("process","/process/","Our process"),
                                ("proof","/proof/","The workspace"),("follow","/follow/","Follow / updates")]:
        s = s.replace(f'<span>{label}</span>', f'<span><a class="label-link" href="{href}">{label} →</a></span>', 1)
    s = s.replace('<span>What I stand for</span>', '<span><a class="label-link" href="/principles/">What I stand for →</a></span>', 1)
    # flagship internal link
    s = s.replace('<a class="text-link" href="https://github.com/Nobir11/growthy-content-os"',
                  '<a class="text-link" href="/resources/growthy-content-os/">Open the Growthy Content OS page <span aria-hidden="true">→</span></a>\n        <a class="text-link" href="https://github.com/Nobir11/growthy-content-os"')
    # resource cards: add internal page link before external link
    card_slugs = ["short-form-clip-system","scroll-stopping-design","ai-visibility-audit","website-audit-cli",
                  "content-system-cli","thread-splitter","hook-scorer","content-calendar-generator",
                  "linkedin-text-formatter","og-meta-checker"]
    # insert after each </code> or </p> inside resource articles: simplest, before external <a ...>View/Get/Open
    ext_links = list(re.finditer(r'<a href="https://(?:github\.com/Nobir11|nobirhossen\.xyz/ai-visibility-audit)[^"]*"[^>]*>(?:Get the skill on GitHub|Open the live tool|View on GitHub) ↗</a>', s))
    assert len(ext_links) == 10, len(ext_links)
    out, last = [], 0
    for m, slug in zip(ext_links, card_slugs):
        out.append(s[last:m.start()])
        out.append(f'<a class="page-link" href="/resources/{slug}/">Open page →</a>')
        last = m.start()
    out.append(s[last:])
    s = "".join(out)
    # asset cards -> detail pages
    swaps = [
      ('<a class="asset asset-orange reveal" href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">',
       '<a class="asset asset-orange reveal" href="/resources/nobirstrategy-online/">'),
      ('<em>Visit the main site ↗</em>', '<em>Open page →</em>'),
      ('<a class="asset asset-charcoal reveal" href="https://growthysocial.com" target="_blank" rel="noopener noreferrer">',
       '<a class="asset asset-charcoal reveal" href="/resources/growthy-social/">'),
      ('<em>Visit the agency ↗</em>', '<em>Open page →</em>'),
      ('<a class="asset asset-cream reveal" href="/playbook/">',
       '<a class="asset asset-cream reveal" href="/resources/content-to-client-playbook/">'),
      ('<a class="asset asset-dark reveal" href="https://nobirhossen.gumroad.com/l/ai-habit-system-visual-edition" target="_blank" rel="noopener noreferrer">',
       '<a class="asset asset-dark reveal" href="/resources/ai-habit-system/">'),
      ('<em>See it on Gumroad ↗</em>', '<em>Open page →</em>'),
    ]
    for a, b in swaps:
        assert a in s, a[:60]
        s = s.replace(a, b, 1)
    # scorecard article -> add page link
    s = s.replace('Available via the <a href="https://nobirstrategy.online" target="_blank" rel="noopener noreferrer">main site</a>.</span></article>',
                  'Available via the main site.</span><em><a href="/resources/content-to-conversation-scorecard/">Open page →</a></em></article>', 1)
    # footer -> shared footer + to-top
    s = re.sub(r'<footer>.*?</footer>', FOOTER.replace("\\", "\\\\"), s, count=1, flags=re.S)
    open(p, "w", encoding="utf-8").write(s)
    print("homepage patched")

def sitemap_robots():
    urls = ["/", "/about/", "/what-i-do/", "/principles/", "/resources/", "/process/", "/proof/", "/follow/", "/privacy/", "/terms/"]
    urls += [f"/resources/{r[0]}/" for r in ALL_RES]
    items = ""
    for u in urls:
        pr = "1.0" if u == "/" else ("0.9" if u == "/resources/" else "0.8")
        items += f"  <url>\n    <loc>{SITE}{u}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>{pr}</priority>\n  </url>\n"
    write("/sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{items}</urlset>\n')
    write("/robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")

if __name__ == "__main__":
    for r in ALL_RES:
        write(f"/resources/{r[0]}/index.html", detail_page(r))
    resources_index()
    section_pages()
    legal_pages()
    not_found()
    patch_homepage()
    sitemap_robots()
    print("done:", len(ALL_RES), "resource pages")
