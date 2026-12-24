/* Member auth frontend: GIS login, dashboard, admin, nav state. */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function me() {
    return fetch("/api/auth/me", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function logout() {
    return fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" })
      .then(function () { location.href = "/"; });
  }
  window.NHAuth = { me: me, logout: logout };

  /* ---------- Login page ---------- */
  var loginBox = $("#google-login");
  if (loginBox) {
    me().then(function (data) {
      if (data && data.user) { location.href = "/dashboard/"; return; }
      fetch("/api/auth/config").then(function (r) { return r.json(); }).then(function (cfg) {
        if (!cfg.configured || !cfg.clientId) {
          $("#login-setup").hidden = false;
          $("#login-loading").hidden = true;
          return;
        }
        var s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true; s.defer = true;
        s.onload = function () {
          google.accounts.id.initialize({
            client_id: cfg.clientId,
            callback: function (resp) {
              $("#login-error").hidden = true;
              fetch("/api/auth/google", {
                method: "POST", credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ credential: resp.credential }),
              }).then(function (r) {
                if (!r.ok) throw new Error("login_failed");
                return r.json();
              }).then(function () { location.href = "/dashboard/"; })
                .catch(function () {
                  var e = $("#login-error");
                  e.textContent = "Sign-in could not be verified. Please try again.";
                  e.hidden = false;
                });
            },
          });
          google.accounts.id.renderButton(loginBox, {
            type: "standard", theme: "outline", size: "large",
            text: "signin_with", shape: "pill", logo_alignment: "left", width: 320,
          });
          $("#login-loading").hidden = true;
        };
        s.onerror = function () {
          $("#login-loading").hidden = true;
          var e = $("#login-error");
          e.textContent = "Google sign-in could not load. Check your connection and refresh.";
          e.hidden = false;
        };
        document.head.appendChild(s);
      }).catch(function () {
        $("#login-loading").hidden = true;
        $("#login-setup").hidden = false;
      });
    });
  }

  /* ---------- Dashboard ---------- */
  var dash = $("#dashboard-root");
  if (dash) {
    me().then(function (data) {
      if (!data || !data.user) { location.href = "/login/"; return; }
      var u = data.user;
      $("#dash-loading").hidden = true;
      $("#dash-main").hidden = false;
      var first = (u.name || u.email || "Member").split(" ")[0];
      $("#dash-greeting").textContent = "Welcome, " + first + ".";
      $("#dash-email").textContent = u.email;
      $("#dash-role").textContent = u.role === "admin" ? "Admin + Member" : "Member";
      if (u.picture) { var img = $("#dash-avatar"); img.src = u.picture; img.hidden = false; }
      if (u.role === "admin") $("#dash-admin-link").hidden = false;
      $("#dash-logout").addEventListener("click", logout);

      /* Bookmarks, per member email, localStorage */
      var key = "nh-bookmarks:" + u.email.toLowerCase();
      var saved = [];
      try { saved = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { saved = []; }
      function renderSaved() {
        var wrap = $("#dash-saved");
        var cards = Array.prototype.slice.call(document.querySelectorAll("[data-resource]"));
        var shown = 0;
        cards.forEach(function (card) {
          var slug = card.getAttribute("data-resource");
          var btn = card.querySelector(".save-btn");
          var isSaved = saved.indexOf(slug) !== -1;
          if (btn) { btn.textContent = isSaved ? "Saved ✓" : "Save"; btn.classList.toggle("saved", isSaved); btn.setAttribute("aria-pressed", String(isSaved)); }
        });
        wrap.innerHTML = "";
        saved.forEach(function (slug) {
          var card = document.querySelector('[data-resource="' + slug + '"]');
          if (!card) return;
          shown++;
          var a = document.createElement("a");
          a.className = "saved-chip";
          a.href = card.querySelector("a").href;
          a.textContent = card.querySelector("strong").textContent + " →";
          wrap.appendChild(a);
        });
        $("#dash-saved-empty").hidden = shown !== 0;
        $("#dash-saved-count").textContent = shown + " saved";
      }
      document.querySelectorAll(".save-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var slug = btn.closest("[data-resource]").getAttribute("data-resource");
          var i = saved.indexOf(slug);
          if (i === -1) saved.push(slug); else saved.splice(i, 1);
          localStorage.setItem(key, JSON.stringify(saved));
          renderSaved();
        });
      });
      renderSaved();
    });
  }

  /* ---------- Admin ---------- */
  var admin = $("#admin-root");
  if (admin) {
    fetch("/api/auth/admin", { credentials: "same-origin" }).then(function (r) {
      return r.json().then(function (data) { return { status: r.status, data: data }; });
    }).then(function (res) {
      $("#admin-loading").hidden = true;
      if (res.status === 401) { location.href = "/login/"; return; }
      if (res.status === 403) { $("#admin-denied").hidden = false; return; }
      if (res.status !== 200) { $("#admin-denied").hidden = false; return; }
      $("#admin-main").hidden = false;
      var sys = res.data.system;
      $("#admin-email").textContent = res.data.admin.email;
      function row(id, val) { var el = $(id); el.textContent = val; el.classList.toggle("ok", /^(Yes|Connected|ok)/.test(val)); }
      row("#sys-auth", sys.authConfigured ? "Yes — live" : "No — env pending");
      row("#sys-client", sys.googleClientIdSet ? "Yes" : "No");
      row("#sys-secret", sys.sessionSecretSet ? "Yes" : "No");
      row("#sys-allowlist", sys.adminAllowlistSet ? "Yes" : "No");
      row("#sys-tools", String(sys.tools) + " tools");
      row("#sys-db", "Phase 2 — no member database yet");
      $("#admin-logout").addEventListener("click", logout);
      fetch("/api/status").then(function (r) { return r.json(); }).then(function (st) {
        row("#sys-status", st.status + " · " + st.tools + " tools · " + st.timestamp);
      }).catch(function () { row("#sys-status", "unreachable"); });
    }).catch(function () {
      $("#admin-loading").hidden = true;
      $("#admin-denied").hidden = false;
    });
  }
})();
