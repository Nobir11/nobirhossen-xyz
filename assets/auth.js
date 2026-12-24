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

  /* ---------- Login page ----------
     Google OAuth redirect flow (response_type=id_token). No third-party
     script: the GIS client script failed to load in some browsers
     (extensions/network), so sign-in is a plain link to Google and the
     ID token returns in the URL fragment, verified server-side. */
  var loginBox = $("#google-login");
  if (loginBox) {
    function showError(msg) {
      $("#login-loading").hidden = true;
      var e = $("#login-error");
      e.textContent = msg;
      e.hidden = false;
    }
    function randomNonce() {
      var a = new Uint8Array(16);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a)
        : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
      return Array.prototype.map.call(a, function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    }
    function verifyCredential(credential) {
      $("#login-loading").textContent = "Verifying with Google…";
      $("#login-loading").hidden = false;
      fetch("/api/auth/google", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credential }),
      }).then(function (r) {
        if (!r.ok) throw new Error("login_failed");
        return r.json();
      }).then(function () { location.href = "/dashboard/"; })
        .catch(function () {
          showError("Sign-in could not be verified. Please try again.");
        });
    }
    /* Returning from Google: #id_token=...&state=... or #error=... */
    var frag = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (frag.get("id_token") || frag.get("error")) {
      var idToken = frag.get("id_token");
      var expectedState = null;
      try { expectedState = sessionStorage.getItem("nh-oauth-state"); } catch (e) {}
      try {
        sessionStorage.removeItem("nh-oauth-state");
        sessionStorage.removeItem("nh-oauth-nonce");
      } catch (e) {}
      history.replaceState(null, "", location.pathname);
      if (!idToken) {
        showError("Google sign-in was cancelled or failed. Please try again.");
      } else if (expectedState && frag.get("state") !== expectedState) {
        showError("Sign-in could not be verified. Please try again.");
      } else {
        verifyCredential(idToken);
      }
    } else {
      me().then(function (data) {
        if (data && data.user) { location.href = "/dashboard/"; return; }
        fetch("/api/auth/config").then(function (r) { return r.json(); }).then(function (cfg) {
          if (!cfg.configured || !cfg.clientId) {
            $("#login-setup").hidden = false;
            $("#login-loading").hidden = true;
            return;
          }
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "google-btn";
          btn.innerHTML =
            '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">' +
            '<path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>' +
            '<path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>' +
            '<path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>' +
            '<path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>' +
            "<span>Sign in with Google</span>";
          btn.addEventListener("click", function () {
            var nonce = randomNonce();
            var state = randomNonce();
            try {
              sessionStorage.setItem("nh-oauth-nonce", nonce);
              sessionStorage.setItem("nh-oauth-state", state);
            } catch (e) {}
            var params = new URLSearchParams({
              client_id: cfg.clientId,
              redirect_uri: location.origin + "/login/",
              response_type: "id_token",
              scope: "openid email profile",
              nonce: nonce,
              state: state,
              prompt: "select_account",
            });
            location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString();
          });
          loginBox.appendChild(btn);
          $("#login-loading").hidden = true;
        }).catch(function () {
          $("#login-loading").hidden = true;
          $("#login-setup").hidden = false;
        });
      });
    }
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
      (function () {
        var img = $("#dash-avatar");
        function fallback() {
          var initials = (u.name || u.email || "M").trim().split(/\s+/).slice(0, 2)
            .map(function (w) { return w.charAt(0).toUpperCase(); }).join("") || "M";
          var span = document.createElement("span");
          span.className = "dash-avatar avatar-fallback";
          span.textContent = initials;
          span.setAttribute("aria-hidden", "true");
          img.replaceWith(span);
        }
        if (!u.picture) { fallback(); return; }
        img.referrerPolicy = "no-referrer";
        img.onerror = fallback;
        img.src = u.picture;
        img.hidden = false;
        if (img.complete && img.naturalWidth === 0) fallback();
      })();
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
