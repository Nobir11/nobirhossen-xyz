// Progressive enhancement only: the page is complete without JavaScript.
// Marks the current year in the footer if a [data-year] element is added later.
(function () {
  "use strict";
  var el = document.querySelector("[data-year]");
  if (el) el.textContent = String(new Date().getFullYear());
})();
