/* =====================================================================
   Torta · Premium design layer
   The bespoke moments on top of the OrderBase template:
   - the flavour stage hero (colour field + floating cut-out + handwritten callouts)
   - flavour colour on product pages and category tiles
   Everything reads the live catalogue (window.OB), so dashboard changes show here too.
   ===================================================================== */
(function () {
  "use strict";
  var D = window.TortaData, OB = window.OB;
  if (!D || !OB) return;
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SHARED = "../shared/";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function byId(id) { return OB.PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function raw(id) { return D.PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  var POP = D.POP;

  /* ---------------- hero: simple photo banner slider ---------------- */
  // Banners come from TortaData.BANNERS (kind "hero"): bright set photos with room on the left for copy.
  function hero() {
    var host = $("[data-tp-hero]");
    if (!host) return;
    var cats = {}; D.CATEGORIES.forEach(function (c) { cats[c.slug] = c.name; });
    var list = (D.BANNERS || []).filter(function (b) { return b.kind === "hero"; });
    if (!list.length) { host.hidden = true; return; }
    var i = 0, timer = null;
    host.innerHTML = '<div class="tp-hero__track">' + list.map(function (b, k) {
      var m = (b.link || "").match(/cat=([a-z]+)/), kicker = b.kicker || (m && cats[m[1]]) || "Torta";
      return '<div class="tp-slide' + (k ? "" : " is-on") + '" style="--bg:' + (b.tone || "#FF4F81") + '" role="group" aria-roledescription="slide" aria-label="' + (k + 1) + " of " + list.length + '"' + (k ? ' aria-hidden="true"' : "") + ">" +
        '<img class="tp-slide__img" src="' + SHARED + b.src + '" alt="' + esc(b.alt || "") + '"' + (k ? ' loading="lazy"' : ' fetchpriority="high"') + ">" +
        '<div class="container tp-slide__copy"><span class="tp-slide__kicker">' + esc(kicker) + "</span>" +
        (k ? "<h2" : "<h1") + ' class="tp-slide__title">' + esc(b.title || "") + (k ? "</h2>" : "</h1>") +
        '<p class="tp-slide__text">' + esc(b.text || "") + "</p>" +
        '<a class="btn tp-slide__cta" href="' + esc(b.link || "shop.html") + '"' + (k ? ' tabindex="-1"' : "") + ">Shop " + esc(kicker.toLowerCase()) + "</a></div></div>";
    }).join("") + "</div>" +
      '<div class="container tp-hero__nav"><button type="button" class="tp-hero__arrow" data-prev aria-label="Previous banner">' + chev(-1) + '</button><div class="tp-hero__dots" role="tablist" aria-label="Banners">' +
      list.map(function (b, k) { return '<button type="button" role="tab" data-dot="' + k + '" aria-label="Banner ' + (k + 1) + '" aria-selected="' + !k + '"></button>'; }).join("") +
      '</div><button type="button" class="tp-hero__arrow" data-next aria-label="Next banner">' + chev(1) + "</button></div>";
    var slides = $$(".tp-slide", host), dots = $$("[data-dot]", host);
    function go(k) {
      k = (k + slides.length) % slides.length; if (k === i) return;
      slides[i].classList.remove("is-on"); slides[i].setAttribute("aria-hidden", "true"); $(".tp-slide__cta", slides[i]).tabIndex = -1;
      i = k;
      slides[i].classList.add("is-on"); slides[i].removeAttribute("aria-hidden"); $(".tp-slide__cta", slides[i]).removeAttribute("tabindex");
      dots.forEach(function (d, n) { d.setAttribute("aria-selected", n === i); });
    }
    function auto() { clearInterval(timer); if (!REDUCED) timer = setInterval(function () { go(i + 1); }, 6000); }
    $("[data-prev]", host).onclick = function () { go(i - 1); auto(); };
    $("[data-next]", host).onclick = function () { go(i + 1); auto(); };
    dots.forEach(function (d, n) { d.onclick = function () { go(n); auto(); }; });
    host.addEventListener("mouseenter", function () { clearInterval(timer); });
    host.addEventListener("mouseleave", auto);
    host.addEventListener("focusin", function () { clearInterval(timer); });
    auto();
  }
  function chev(d) { return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="' + (d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }

  /* ---------------- flavour colour on product pages ---------------- */
  function productTone() {
    if (document.body.getAttribute("data-page") !== "product") return;
    var id = new URLSearchParams(location.search).get("id"), r = raw(id) || D.PRODUCTS[0];
    document.documentElement.style.setProperty("--tone", r.tone);
    document.body.classList.add("tp-toned");
  }

  /* ---------------- category tiles: each counter in its own colour ---------------- */
  function catTones() {
    var map = {}; D.CATEGORIES.forEach(function (c) { map[c.slug] = c; });
    $$('a[href*="shop.html?cat="]').forEach(function (a) {
      var m = a.getAttribute("href").match(/cat=([a-z]+)/), c = m && map[m[1]];
      if (c && a.closest(".cats-tiles, .cats-grid, .cats, .cats-rail, .cat-page")) { a.style.setProperty("--tone", c.tone); a.style.setProperty("--tint", c.tint); a.classList.add("tp-cat"); }
    });
  }

  function boot() { hero(); productTone(); catTones(); setTimeout(catTones, 400); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
