/* Member auth frontend: Google login, member dashboard + profile, admin system.
   Admin UI elements exist only after server confirms role=admin. */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function api(path, opts) {
    opts = opts || {};
    opts.credentials = "same-origin";
    if (opts.body && typeof opts.body !== "string") {
      opts.method = opts.method || "POST";
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        return { status: r.status, ok: r.ok, data: data };
      });
    });
  }
  function meFull() {
    return api("/api/auth/me").catch(function () { return { status: 0, ok: false, data: {} }; });
  }
  function me() {
    return meFull().then(function (r) { return r.ok ? r.data : null; });
  }
  function safeNext(value) {
    return value === "/dashboard/" || value === "/admin/" ? value : "/dashboard/";
  }
  function logout(btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Signing out…"; }
    return api("/api/auth/logout", { method: "POST" })
      .catch(function () { return null; })
      .then(function () {
        // replace(), not href: Back must not restore a signed-in page.
        location.replace("/login/?signed_out=1");
      });
  }
  /* Back/forward cache must never resurrect a signed-in (or signed-out)
     auth page after sign-out / sign-in: reload so the server decides. */
  if ($("#google-login") || $("#dashboard-root") || $("#admin-root")) {
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) location.reload();
    });
  }
  window.NHAuth = { me: me, logout: logout };

  function initials(name, email) {
    return (name || email || "M").trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join("") || "M";
  }
  function setAvatar(img, fallbackEl, picture, name, email) {
    function showFallback() {
      if (img) img.hidden = true;
      if (fallbackEl) { fallbackEl.textContent = initials(name, email); fallbackEl.hidden = false; }
    }
    if (!picture) { showFallback(); return; }
    if (fallbackEl) fallbackEl.hidden = true;
    img.referrerPolicy = "no-referrer";
    img.onerror = showFallback;
    img.src = picture;
    img.hidden = false;
    if (img.complete && img.naturalWidth === 0) showFallback();
  }

  /* ---------- Login page: OAuth redirect flow, no third-party script ---------- */
  var loginBox = $("#google-login");
  if (loginBox) {
    var loginBtn = null;
    var query = new URLSearchParams(location.search);
    var nextPath = safeNext(query.get("next"));
    try {
      var storedNext = sessionStorage.getItem("nh-next");
      if (storedNext) nextPath = safeNext(storedNext);
    } catch (e) {}
    if (query.get("signed_out") === "1") {
      var outNote = $("#login-signed-out");
      if (outNote) outNote.hidden = false;
      history.replaceState(null, "", location.pathname);
    }
    function showError(msg) {
      $("#login-loading").hidden = true;
      var e = $("#login-error");
      e.textContent = msg;
      e.hidden = false;
      if (loginBtn) {
        loginBtn.disabled = false;
        var label = loginBtn.querySelector("span");
        if (label) label.textContent = "Sign in with Google";
      }
    }
    function randomNonce() {
      var a = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
      else a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
      return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    }
    function renderButton(cfg) {
      if (loginBtn) { loginBtn.disabled = false; return; }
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
        if (btn.disabled) return;
        btn.disabled = true;
        var label = btn.querySelector("span");
        if (label) label.textContent = "Opening Google…";
        var nonce = randomNonce(), state = randomNonce();
        try {
          sessionStorage.setItem("nh-oauth-nonce", nonce);
          sessionStorage.setItem("nh-oauth-state", state);
          sessionStorage.setItem("nh-next", nextPath);
        } catch (e) {}
        var params = new URLSearchParams({
          client_id: cfg.clientId,
          redirect_uri: location.origin + "/login/",
          response_type: "id_token",
          scope: "openid email profile",
          nonce: nonce, state: state, prompt: "select_account",
        });
        location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString();
      });
      loginBtn = btn;
      loginBox.appendChild(btn);
      $("#login-loading").hidden = true;
    }
    function loadButton() {
      return api("/api/auth/config").then(function (r) {
        var cfg = r.data || {};
        if (!cfg.configured || !cfg.clientId) {
          $("#login-setup").hidden = false;
          $("#login-loading").hidden = true;
          return;
        }
        renderButton(cfg);
      }).catch(function () {
        showError("Sign-in could not load. Check your connection and reload this page.");
      });
    }
    function verifyCredential(credential, nonce) {
      $("#login-loading").textContent = "Verifying with Google…";
      $("#login-loading").hidden = false;
      if (loginBtn) loginBtn.disabled = true;
      api("/api/auth/google", { body: { credential: credential, nonce: nonce || null } }).then(function (r) {
        if (r.ok) {
          try { sessionStorage.removeItem("nh-next"); } catch (e) {}
          location.replace(nextPath);
          return;
        }
        /* Never a dead end: show the reason AND bring the button back. */
        showError((r.data && r.data.message) ||
          (r.data && r.data.error === "account_removed"
            ? "This member account has been removed by the admin."
            : "Sign-in could not be verified. Please try again."));
        loadButton();
      }).catch(function () {
        showError("Sign-in could not be verified. Check your connection and try again.");
        loadButton();
      });
    }
    var frag = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (frag.get("id_token") || frag.get("error")) {
      var idToken = frag.get("id_token");
      var expectedState = null, expectedNonce = null;
      try {
        expectedState = sessionStorage.getItem("nh-oauth-state");
        expectedNonce = sessionStorage.getItem("nh-oauth-nonce");
      } catch (e) {}
      try { sessionStorage.removeItem("nh-oauth-state"); sessionStorage.removeItem("nh-oauth-nonce"); } catch (e) {}
      history.replaceState(null, "", location.pathname);
      if (!idToken) {
        showError("Google sign-in was cancelled. Tap Sign in with Google to try again.");
        loadButton();
      } else if (expectedState && frag.get("state") !== expectedState) {
        showError("Sign-in could not be verified. Please try again.");
        loadButton();
      } else verifyCredential(idToken, expectedNonce);
    } else {
      meFull().then(function (r) {
        if (r.ok && r.data.user) { location.replace(nextPath); return; }
        if (r.status === 403) {
          showError("This member account has been removed by the admin. You can sign in with a different Google account below.");
        }
        loadButton();
      });
    }
  }

  /* ---------- Member dashboard + profile ---------- */
  var dash = $("#dashboard-root");
  if (dash) {
    var removedLogout = $("#dash-removed-logout");
    if (removedLogout) removedLogout.addEventListener("click", function () { logout(removedLogout); });
    meFull().then(function (r) {
      if (r.status === 403) {
        $("#dash-loading").hidden = true;
        $("#dash-removed").hidden = false;
        return;
      }
      if (r.status === 0) {
        $("#dash-loading").textContent = "Connection problem. Check your internet, then reload this page.";
        return;
      }
      var data = r.ok ? r.data : null;
      if (!data || !data.user) { location.replace("/login/?next=/dashboard/"); return; }
      var u = data.user;
      $("#dash-loading").hidden = true;
      $("#dash-main").hidden = false;
      $("#dash-sections").hidden = false;
      var first = (u.name || u.email || "Member").split(" ")[0];
      $("#dash-greeting").textContent = "Welcome, " + first + ".";
      $("#dash-email").textContent = u.email;
      $("#dash-role").textContent = u.role === "admin" ? "Admin + Member" : "Member";
      /* Admin link exists ONLY for admin role. Normal members never see it. */
      if (u.role === "admin") $("#dash-admin-link").hidden = false;
      var dashLogout = $("#dash-logout");
      dashLogout.addEventListener("click", function () { logout(dashLogout); });

      var avatarImg = $("#dash-avatar");
      var avatarFallback = document.createElement("span");
      avatarFallback.className = "dash-avatar avatar-fallback";
      avatarFallback.hidden = true;
      avatarImg.parentNode.insertBefore(avatarFallback, avatarImg);
      setAvatar(avatarImg, avatarFallback, u.picture, u.name, u.email);

      /* ---- Profile form ---- */
      var SOCIALS = ["linkedin", "threads", "instagram", "x", "facebook", "youtube", "github"];
      var FIELDS = ["name", "phone", "profession", "company", "website", "city", "country", "skills", "interests"];
      var pendingPicture = null;
      function fillProfile(p) {
        FIELDS.forEach(function (f) { var el = $("#pf-" + f); if (el) el.value = p[f] || ""; });
        $("#pf-about").value = p.about || "";
        $("#pf-goals").value = p.goals || "";
        SOCIALS.forEach(function (k) {
          var el = $("#pf-social-" + k);
          if (el) el.value = (p.socials && p.socials[k]) || "";
        });
        setAvatar($("#pf-photo-preview"), $("#pf-photo-fallback"), p.picture_url || u.picture, p.name || u.name, u.email);
      }
      function renderProgress(c) {
        if (!c) return;
        $("#profile-progress-text").textContent = c.percent + "% complete";
        $("#profile-progress-fill").style.width = c.percent + "%";
        $("#profile-progressbar").setAttribute("aria-valuenow", String(c.percent));
        $("#profile-progress-hint").textContent = c.complete
          ? "Mandatory profile complete ✓ Add optional details any time."
          : "Mandatory: contact number, profession and about you. Complete them below.";
      }
      api("/api/profile").then(function (r) {
        if (r.status === 403) {
          $("#dash-main").hidden = true;
          $("#dash-sections").hidden = true;
          $("#dash-removed").hidden = false;
          return;
        }
        if (!r.ok) return;
        if (!r.data.dbConfigured) $("#profile-db-note").hidden = false;
        fillProfile(r.data.profile || {});
        renderProgress(r.data.completion);
      }).catch(function () {});

      $("#pf-photo").addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
          profileError("Picture must be JPG, PNG or WebP.");
          return;
        }
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var size = 512;
            var canvas = document.createElement("canvas");
            canvas.width = size; canvas.height = size;
            var ctx = canvas.getContext("2d");
            var side = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
            pendingPicture = canvas.toDataURL("image/jpeg", 0.82);
            setAvatar($("#pf-photo-preview"), $("#pf-photo-fallback"), pendingPicture, u.name, u.email);
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      function profileError(msg) {
        var el = $("#profile-error");
        el.textContent = msg;
        el.hidden = false;
        $("#profile-success").hidden = true;
      }
      $("#profile-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var body = { socials: {} };
        FIELDS.forEach(function (f) { body[f] = $("#pf-" + f).value.trim(); });
        body.about = $("#pf-about").value.trim();
        body.goals = $("#pf-goals").value.trim();
        SOCIALS.forEach(function (k) { body.socials[k] = $("#pf-social-" + k).value.trim(); });
        if (pendingPicture) body.picture_url = pendingPicture;
        if (!body.phone || !body.profession || !body.about) {
          profileError("Contact number, profession and about you are mandatory.");
          return;
        }
        var btn = $("#profile-save");
        btn.disabled = true;
        btn.textContent = "Saving…";
        api("/api/profile", { method: "PUT", body: body }).then(function (r) {
          btn.disabled = false;
          btn.textContent = "Save profile";
          if (!r.ok) {
            profileError((r.data && r.data.message) ||
              (r.data && r.data.error === "database_connecting"
                ? "Database is still connecting. Your profile will save once it is live."
                : "Profile could not be saved. Please try again."));
            return;
          }
          $("#profile-error").hidden = true;
          $("#profile-success").hidden = false;
          pendingPicture = null;
          if (r.data.profile) {
            fillProfile(r.data.profile);
            setAvatar(avatarImg, avatarFallback, r.data.profile.picture_url, r.data.profile.name, u.email);
          }
          renderProgress(r.data.completion);
        }).catch(function () {
          btn.disabled = false;
          btn.textContent = "Save profile";
          profileError("Profile could not be saved. Please try again.");
        });
      });

      /* ---- Granted access ---- */
      api("/api/my-access").then(function (r) {
        var grants = (r.ok && r.data.grants) || [];
        $("#dash-grants-count").textContent = grants.length ? grants.length + " granted" : "";
        $("#dash-grants-empty").hidden = grants.length !== 0;
        var wrap = $("#dash-grants");
        grants.forEach(function (g) {
          var a = document.createElement("a");
          a.className = "saved-chip grant-chip";
          a.href = "/resources/" + g.slug + "/";
          a.textContent = "★ " + g.name + " →";
          wrap.appendChild(a);
          var card = document.querySelector('[data-resource="' + g.slug + '"]');
          if (card) card.classList.add("granted");
        });
      }).catch(function () {});

      /* ---- Bookmarks (per member, this browser) ---- */
      var key = "nh-bookmarks:" + u.email.toLowerCase();
      var saved = [];
      try { saved = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { saved = []; }
      function renderSaved() {
        var wrap = $("#dash-saved");
        var cards = Array.prototype.slice.call(document.querySelectorAll("[data-resource]"));
        cards.forEach(function (card) {
          var slug = card.getAttribute("data-resource");
          var btn = card.querySelector(".save-btn");
          var isSaved = saved.indexOf(slug) !== -1;
          if (btn) {
            btn.textContent = isSaved ? "Saved ✓" : "Save";
            btn.classList.toggle("saved", isSaved);
            btn.setAttribute("aria-pressed", String(isSaved));
          }
        });
        wrap.innerHTML = "";
        var shown = 0;
        saved.forEach(function (slug) {
          var card = document.querySelector('[data-resource="' + slug + '"]');
          if (!card) return;
          shown++;
          var a = document.createElement("a");
          a.className = "saved-chip";
          a.href = "/resources/" + slug + "/";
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

  /* ---------- Admin system ---------- */
  var admin = $("#admin-root");
  if (admin) {
    var state = { members: [], selected: null, resources: [] };
    function statCard(value, label) {
      var num = typeof value === "number" && isFinite(value) ? String(value) : esc(value);
      return '<div class="admin-stat"><strong>' + num + "</strong><span>" + esc(label) + "</span></div>";
    }
    function memberAvatar(m, cls) {
      if (m.picture_url) {
        return '<img class="' + cls + '" src="' + esc(m.picture_url) + '" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=&quot;avatar-fallback&quot;>' + esc(initials(m.name, m.email)) + "</span>'\">";
      }
      return '<span class="avatar-fallback">' + esc(initials(m.name, m.email)) + "</span>";
    }
    function renderMembers() {
      var q = ($("#member-search").value || "").trim().toLowerCase();
      var list = $("#member-list");
      var members = state.members.filter(function (m) {
        return !q || [m.email, m.name, m.profession, m.company, m.city, m.country, m.phone].join(" ").toLowerCase().indexOf(q) !== -1;
      });
      $("#member-empty").hidden = members.length !== 0;
      list.innerHTML = members.map(function (m) {
        var pill = m.role === "admin" ? '<span class="status-pill admin">Admin</span>'
          : m.status === "removed" ? '<span class="status-pill removed">Removed</span>'
          : '<span class="status-pill">Member</span>';
        return '<button type="button" class="member-row' + (state.selected === m.email ? " selected" : "") +
          '" data-email="' + esc(m.email) + '">' + memberAvatar(m, "") +
          '<span class="m-main"><strong>' + esc(m.name || m.email) + "</strong><small>" +
          esc(m.email) + (m.profession ? " · " + esc(m.profession) : "") + "</small></span>" + pill + "</button>";
      }).join("");
      list.querySelectorAll(".member-row").forEach(function (row) {
        row.addEventListener("click", function () { selectMember(row.getAttribute("data-email")); });
      });
    }
    function detailRow(label, value) {
      if (!value) return "";
      return "<div><dt>" + esc(label) + "</dt><dd>" + esc(value) + "</dd></div>";
    }
    function selectMember(email) {
      state.selected = email;
      renderMembers();
      var m = state.members.filter(function (x) { return x.email === email; })[0];
      var box = $("#member-detail");
      if (!m) { box.innerHTML = '<p class="auth-note">Select a member.</p>'; return; }
      var socials = m.socials || {};
      var socialText = Object.keys(socials).filter(function (k) { return socials[k]; })
        .map(function (k) { return k + ": " + socials[k]; }).join(" · ");
      var grants = m.grants || [];
      var resOpts = state.resources.map(function (r) {
        return '<option value="' + esc(r[0]) + '">' + esc(r[1]) + "</option>";
      }).join("");
      box.innerHTML =
        '<div class="member-detail-head">' + memberAvatar(m, "") +
        "<div><strong>" + esc(m.name || m.email) + "</strong><br><small>" + esc(m.email) + " · " +
        esc(m.role) + " · " + esc(m.status) + "</small></div></div>" +
        '<dl class="detail-dl">' +
        detailRow("Phone", m.phone) + detailRow("Profession", m.profession) +
        detailRow("About", m.about) + detailRow("Company", m.company) +
        detailRow("Website", m.website) +
        detailRow("Location", [m.city, m.country].filter(Boolean).join(", ")) +
        detailRow("Skills", m.skills) + detailRow("Interests", m.interests) +
        detailRow("Goal", m.goals) + detailRow("Socials", socialText) +
        detailRow("Joined", m.created_at ? new Date(m.created_at).toLocaleDateString() : "") +
        detailRow("Last login", m.last_login_at ? new Date(m.last_login_at).toLocaleString() : "never") +
        "</dl>" +
        "<h3 class=\"mini-title\">Granted resources</h3>" +
        '<div class="grant-row">' + (grants.length
          ? grants.map(function (slug) {
              return '<span class="saved-chip grant-chip">' + esc(slug) +
                ' <button type="button" class="text-btn" data-revoke="' + esc(slug) + '" aria-label="Revoke ' + esc(slug) + '">✕</button></span>';
            }).join("")
          : '<span class="auth-note">None yet.</span>') + "</div>" +
        '<label class="form-field"><span>Grant a resource</span><select id="grant-resource">' + resOpts + "</select></label>" +
        '<div class="detail-actions">' +
        '<button type="button" class="button button-dark" id="grant-btn">Grant access</button>' +
        '<button type="button" class="button button-line" id="invite-member-btn">Send invite</button>' +
        (m.status === "removed"
          ? '<button type="button" class="button button-dark" id="restore-btn">Restore member</button>'
          : '<button type="button" class="button button-dark button-danger" id="remove-btn">Remove member</button>') +
        "</div>" +
        '<p class="auth-note" id="member-action-result" aria-live="polite"></p>';
      function result(msg) { $("#member-action-result").textContent = msg; }
      function action(body, done) {
        api("/api/admin/member-action", { body: body }).then(function (r) {
          if (!r.ok) { result("Failed: " + ((r.data && r.data.error) || r.status)); return; }
          done(r.data);
          loadMembers(false);
        }).catch(function () { result("Failed. Please try again."); });
      }
      $("#grant-btn").addEventListener("click", function () {
        action({ action: "grant", email: m.email, resource_slug: $("#grant-resource").value },
          function () { result("Access granted ✓"); });
      });
      box.querySelectorAll("[data-revoke]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          action({ action: "revoke", email: m.email, resource_slug: btn.getAttribute("data-revoke") },
            function () { result("Access revoked."); });
        });
      });
      $("#invite-member-btn").addEventListener("click", function () {
        $("#invite-email").value = m.email;
        $("#invite-form").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      var removeBtn = $("#remove-btn");
      if (removeBtn) removeBtn.addEventListener("click", function () {
        if (!confirm("Remove " + m.email + "? They will no longer be able to sign in.")) return;
        action({ action: "remove", email: m.email }, function () { result("Member removed."); });
      });
      var restoreBtn = $("#restore-btn");
      if (restoreBtn) restoreBtn.addEventListener("click", function () {
        action({ action: "restore", email: m.email }, function () { result("Member restored ✓"); });
      });
    }
    function loadMembers(keepSelection) {
      return api("/api/admin/members").then(function (r) {
        if (!r.ok) return;
        if (!r.data.dbConfigured) {
          $("#admin-db-note").hidden = false;
          $("#member-list").innerHTML = '<p class="auth-note">Database connecting — members will appear here.</p>';
          $("#admin-stats").innerHTML = statCard("—", "Members (database connecting)");
          return;
        }
        state.members = r.data.members || [];
        var st = r.data.stats || {};
        $("#admin-stats").innerHTML =
          statCard(st.total || 0, "Total members") +
          statCard(st.active || 0, "Active") +
          statCard(st.profileComplete || 0, "Profiles complete") +
          statCard(st.grants || 0, "Access grants") +
          statCard(st.removed || 0, "Removed") +
          statCard(st.invitesQueued || 0, "Invites queued");
        renderMembers();
        if (keepSelection !== false && state.selected) selectMember(state.selected);
        var invites = r.data.invites || [];
        $("#invite-list").innerHTML = invites.length
          ? invites.slice(0, 8).map(function (i) {
              return '<div class="invite-row">' + esc(i.email) +
                (i.resource_slug ? " · " + esc(i.resource_slug) : "") +
                ' <small>' + esc(i.status) + " · " + new Date(i.created_at).toLocaleDateString() + "</small></div>";
            }).join("")
          : '<p class="auth-note">No invites yet.</p>';
      }).catch(function () {});
    }
    var deniedLogout = $("#admin-denied-logout");
    if (deniedLogout) deniedLogout.addEventListener("click", function () { logout(deniedLogout); });
    api("/api/auth/admin").then(function (r) {
      if (r.status === 401) { location.replace("/login/?next=/admin/"); return; }
      $("#admin-loading").hidden = true;
      if (r.status !== 200) { $("#admin-denied").hidden = false; return; }
      $("#admin-main").hidden = false;
      $("#admin-email").textContent = r.data.admin.email;
      var sys = r.data.system;
      function row(id, val, ok) {
        var el = $(id);
        el.textContent = val;
        el.classList.toggle("ok", Boolean(ok));
      }
      row("#sys-auth", sys.authConfigured ? "Yes — live" : "No — env pending", sys.authConfigured);
      row("#sys-db", sys.memberDatabase === "connected" ? "Connected ✓"
        : sys.memberDatabase === "error" ? "Env set, connection error" : "Not connected — env pending",
        sys.memberDatabase === "connected");
      row("#sys-email", sys.emailSendingSet ? "Connected ✓" : "Not connected — invites queue", sys.emailSendingSet);
      row("#sys-allowlist", sys.adminAllowlistSet ? "Yes" : "No", sys.adminAllowlistSet);
      row("#sys-tools", sys.tools + " tools · " + sys.resources + " resources", true);
      var adminLogout = $("#admin-logout");
      adminLogout.addEventListener("click", function () { logout(adminLogout); });
      api("/api/status").then(function (st) {
        row("#sys-status", st.data.status + " · " + st.data.tools + " tools", st.ok);
      }).catch(function () { row("#sys-status", "unreachable", false); });
      /* Resource list for grant picker comes from the invite select options. */
      state.resources = Array.prototype.slice.call($("#invite-resource").options)
        .filter(function (o) { return o.value; })
        .map(function (o) { return [o.value, o.textContent]; });
      $("#member-search").addEventListener("input", renderMembers);
      loadMembers();
      $("#add-member-form").addEventListener("submit", function (e) {
        e.preventDefault();
        api("/api/admin/members", {
          body: { email: $("#add-email").value.trim(), name: $("#add-name").value.trim() },
        }).then(function (r2) {
          $("#add-member-result").textContent = r2.ok
            ? (r2.data.restored ? "Member restored ✓" : "Member added ✓ They can sign in with Google using this email.")
            : "Failed: " + ((r2.data && (r2.data.message || r2.data.error)) || r2.status);
          if (r2.ok) { e.target.reset(); loadMembers(); }
        }).catch(function () { $("#add-member-result").textContent = "Failed. Please try again."; });
      });
      $("#invite-form").addEventListener("submit", function (e) {
        e.preventDefault();
        $("#invite-result").textContent = "Working…";
        api("/api/admin/member-action", {
          body: {
            action: "invite",
            email: $("#invite-email").value.trim(),
            resource_slug: $("#invite-resource").value,
            message: $("#invite-message").value.trim(),
          },
        }).then(function (r2) {
          $("#invite-result").textContent = r2.ok
            ? (r2.data.message || "Done ✓")
            : "Failed: " + ((r2.data && r2.data.error) || r2.status);
          if (r2.ok) { e.target.reset(); loadMembers(); }
        }).catch(function () { $("#invite-result").textContent = "Failed. Please try again."; });
      });
    }).catch(function () {
      $("#admin-loading").textContent = "Connection problem. Check your internet, then reload this page.";
    });
  }
})();
