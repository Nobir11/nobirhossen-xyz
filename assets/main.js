(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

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
  reveals.forEach(function (el, i) { el.style.setProperty("--d", ((i % 3) * 0.08) + "s"); });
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

  document.querySelectorAll('a[href^="http"]').forEach(function (a) {
    if (a.hostname && a.hostname !== location.hostname) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  });
})();
