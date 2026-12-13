// Premium directory interactions: scroll reveal, count-up stats, glass topbar.
// Progressive enhancement only — content is complete without JavaScript.
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Footer year
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Glass topbar on scroll
  var topbar = document.getElementById("topbar");
  function onScroll() {
    if (topbar) topbar.classList.toggle("scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Count-up
  function formatValue(el, value) {
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    var text = value.toFixed(decimals);
    if (el.getAttribute("data-format") === "comma") {
      text = Math.round(value).toLocaleString("en-US");
    }
    return text + suffix;
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = formatValue(el, target); return; }
    var duration = 1700;
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 4); // easeOutQuart
      el.textContent = formatValue(el, target * eased);
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = formatValue(el, target);
    }
    requestAnimationFrame(frame);
  }

  var counters = document.querySelectorAll("[data-count]");
  var revealEls = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
    counters.forEach(countUp);
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  revealEls.forEach(function (el) { io.observe(el); });

  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      cio.unobserve(entry.target);
    });
  }, { threshold: 0.45 });
  counters.forEach(function (el) { cio.observe(el); });

  // Subtle hero parallax on the blobs (desktop pointers only)
  var hero = document.querySelector(".hero");
  var blobs = document.querySelectorAll(".hero .blob");
  if (hero && blobs.length && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("mousemove", function (e) {
      var x = (e.clientX / window.innerWidth - 0.5) * 2;
      var y = (e.clientY / window.innerHeight - 0.5) * 2;
      blobs.forEach(function (blob, i) {
        var depth = (i + 1) * 9;
        blob.style.translate = (x * depth) + "px " + (y * depth) + "px";
      });
    });
  }
})();

// External links always open in a new tab; the directory stays open.
document.querySelectorAll('a[href^="http"]').forEach(function (a) {
  if (a.hostname && a.hostname !== location.hostname) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
});
