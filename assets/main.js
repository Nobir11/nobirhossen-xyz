(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Signed-in nav state: hint cookie only (no identity). The server still
     decides real access on /dashboard/ and /admin/. */
  var navLogin = document.querySelector("[data-auth-nav]");
  if (navLogin && /(?:^|;\s*)nh_signed_in=1(?:;|$)/.test(document.cookie)) {
    navLogin.textContent = "Dashboard";
    navLogin.setAttribute("href", "/dashboard/");
    var navSignOut = document.createElement("button");
    navSignOut.type = "button";
    navSignOut.className = "nav-login nav-signout";
    navSignOut.textContent = "Sign out";
    navSignOut.addEventListener("click", function () {
      if (navSignOut.disabled) return;
      navSignOut.disabled = true;
      navSignOut.textContent = "Signing out…";
      fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
        .catch(function () { return null; })
        .then(function () { location.replace("/login/?signed_out=1"); });
    });
    navLogin.parentNode.insertBefore(navSignOut, navLogin.nextSibling);
  }

  var nav = document.getElementById("nav");
  var progress = document.getElementById("progress-bar");
  function onScroll() {
    var y = window.scrollY || 0;
    if (nav) nav.classList.toggle("scrolled", y > 28);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function formatValue(el, value) {
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (el.getAttribute("data-format") === "comma") {
      return Math.round(value).toLocaleString("en-US") + suffix;
    }
    return value.toFixed(decimals) + suffix;
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = formatValue(el, target); return; }
    var duration = 1800;
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = formatValue(el, target * eased);
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = formatValue(el, target);
    }
    requestAnimationFrame(frame);
  }

  var reveals = document.querySelectorAll(".reveal");
  reveals.forEach(function (el) {
    var siblings = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList && c.classList.contains("reveal"); }) : [];
    var idx = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--d", Math.min(idx * 0.07, 0.42) + "s");
  });
  var counters = document.querySelectorAll("[data-count]");
  if (!("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
    counters.forEach(countUp);
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -36px 0px" });
    reveals.forEach(function (el) { revealObserver.observe(el); });

    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countUp(entry.target);
        countObserver.unobserve(entry.target);
      });
    }, { threshold: 0.42 });
    counters.forEach(function (el) { countObserver.observe(el); });
  }

  var hero = document.querySelector(".hero");
  var orbs = document.querySelectorAll(".hero .orb");
  if (hero && orbs.length && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("mousemove", function (e) {
      var x = (e.clientX / window.innerWidth - 0.5) * 2;
      var y = (e.clientY / window.innerHeight - 0.5) * 2;
      orbs.forEach(function (orb, i) {
        var depth = (i + 1) * 13;
        orb.style.translate = (x * depth) + "px " + (y * depth) + "px";
      });
    });
  }


  var finePointer = window.matchMedia("(pointer: fine)").matches;
  if (finePointer && !reduceMotion) {
    /* Cursor-follow orange glow (desktop only, lerped) */
    var glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    var gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, glowOn = false;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!glowOn) { glowOn = true; glow.classList.add("on"); }
    }, { passive: true });
    (function glowLoop() {
      gx += (tx - gx) * 0.08; gy += (ty - gy) * 0.08;
      glow.style.left = gx + "px"; glow.style.top = gy + "px";
      requestAnimationFrame(glowLoop);
    })();

    /* Magnetic buttons */
    document.querySelectorAll(".button, .nav-cta, .cta-panel a").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2;
        var y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + x * 0.22 + "px," + y * 0.32 + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transition = "transform .55s cubic-bezier(.34,1.56,.64,1)";
        el.style.transform = "";
        setTimeout(function () { el.style.transition = ""; }, 560);
      });
    });

    /* Card tilt (subtle, premium) */
    document.querySelectorAll(".resource, .asset, .vision-card, .proof-card, .process-card").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "perspective(900px) rotateX(" + (-py * 5) + "deg) rotateY(" + (px * 6) + "deg) translateY(-7px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  /* Scroll parallax: hero art drifts, flagship 36 slides */
  if (!reduceMotion) {
    var heroArt = document.querySelector(".hero-art");
    var flagCount = document.querySelector(".flagship-count");
    var ticking = false;
    function parallax() {
      ticking = false;
      var y = window.scrollY || 0;
      if (heroArt && y < innerHeight * 1.2) heroArt.style.transform = "translateY(" + y * 0.16 + "px)";
      if (flagCount) {
        var r = flagCount.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) {
          var p = 1 - (r.top + r.height) / (innerHeight + r.height);
          flagCount.style.transform = "translateX(" + (p * 46) + "px)";
        }
      }
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    }, { passive: true });
    parallax();
  }

  document.querySelectorAll('a[href^="http"]').forEach(function (a) {
    if (a.hostname && a.hostname !== location.hostname) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  });
})();

/* ---------- Multi-page interactions ---------- */
(function () {
  "use strict";
  /* Mobile menu */
  var menuBtn = document.getElementById("menu-btn");
  var primaryNav = document.getElementById("primary-nav");
  if (menuBtn && primaryNav) {
    function setMenu(open, focus) {
      primaryNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("menu-open", open);
      if (focus) {
        if (open) { var f = primaryNav.querySelector("a"); if (f) f.focus({ preventScroll: true }); }
        else menuBtn.focus({ preventScroll: true });
      }
    }
    menuBtn.addEventListener("click", function () {
      setMenu(!primaryNav.classList.contains("open"), true);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1100 && primaryNav.classList.contains("open")) setMenu(false, false);
    });
    primaryNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false, false);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && primaryNav.classList.contains("open")) setMenu(false, true);
    });
  }
  /* Resources dropdown (touch/click) */
  document.querySelectorAll(".nav-drop").forEach(function (drop) {
    var btn = drop.querySelector(".drop-btn");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = drop.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", function (e) {
      if (!drop.contains(e.target)) { drop.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
  });
  /* Copy buttons */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      function done() {
        var old = btn.textContent;
        btn.textContent = "Copied ✓";
        btn.classList.add("copied");
        setTimeout(function () { btn.textContent = old; btn.classList.remove("copied"); }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
      } else fallback();
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { btn.textContent = "Copy failed"; }
        document.body.removeChild(ta);
      }
    });
  });
  /* Resources search + filter */
  var grid = document.getElementById("resource-grid");
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".index-card"));
    var search = document.getElementById("resource-search");
    var count = document.getElementById("filter-count");
    var noResults = document.getElementById("no-results");
    var activeFilter = "all";
    function apply() {
      var q = (search.value || "").trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var okKind = activeFilter === "all" || card.getAttribute("data-kind") === activeFilter;
        var okText = !q || card.getAttribute("data-search").indexOf(q) !== -1;
        var show = okKind && okText;
        card.hidden = !show;
        if (show) { shown++; card.classList.add("in"); }
      });
      count.textContent = shown + " of " + cards.length + " resources";
      noResults.hidden = shown !== 0;
    }
    search.addEventListener("input", apply);
    document.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".filter-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        activeFilter = btn.getAttribute("data-filter");
        apply();
      });
    });
    var clear = document.getElementById("clear-search");
    if (clear) clear.addEventListener("click", function () { search.value = ""; apply(); search.focus(); });
    apply();
  }
  /* Back to top */
  var toTop = document.getElementById("to-top");
  if (toTop) {
    window.addEventListener("scroll", function () {
      toTop.classList.toggle("show", window.scrollY > 700);
    }, { passive: true });
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }
})();

/* Nav auth state: Login -> avatar/name + Dashboard (+ Admin for admin role) */
(function () {
  var link = document.querySelector("[data-auth-nav]");
  if (!link) return;
  fetch("/api/auth/me", { credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data || !data.user) return;
      var u = data.user;
      var first = (u.name || u.email || "Member").split(" ")[0];
      link.className = "nav-member";
      link.href = "/dashboard/";
      link.innerHTML = "";
      (function () {
        function fallback() {
          var initials = (u.name || u.email || "M").trim().split(/\s+/).slice(0, 2)
            .map(function (w) { return w.charAt(0).toUpperCase(); }).join("") || "M";
          var span = document.createElement("span");
          span.className = "avatar-fallback nav-avatar-fallback";
          span.textContent = initials;
          span.setAttribute("aria-hidden", "true");
          link.insertBefore(span, link.firstChild);
        }
        if (!u.picture) { fallback(); return; }
        var img = document.createElement("img");
        img.alt = ""; img.width = 30; img.height = 30;
        img.referrerPolicy = "no-referrer";
        img.onerror = function () { img.remove(); fallback(); };
        img.src = u.picture;
        link.appendChild(img);
        if (img.complete && img.naturalWidth === 0) { img.remove(); fallback(); }
      })();
      var span = document.createElement("span");
      span.textContent = first;
      link.appendChild(span);
      if (u.role === "admin") {
        var admin = document.createElement("a");
        admin.href = "/admin/";
        admin.textContent = "Admin";
        link.parentNode.insertBefore(admin, link.nextSibling);
      }
    })
    .catch(function () {});
})();
