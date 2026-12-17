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

  /* ---------------- hero: isolated desserts on the page background ---------------- */
  // Each slide: one hero product (with a live price tag + add button) and two smaller ones around it,
  // all transparent cut-outs floating over a soft wash of the slide colour. The header sits on top, clear.
  var SLIDES = [
    { tab: "Cakes", tone: "#FF4F81", kicker: "Signature cakes", title: "Cakes that steal the table.", text: "Layered, dripped and finished by hand. Add a message and we’ll pipe it on.", link: "shop.html?cat=cakes", cta: "Shop cakes", main: "c05", back: "c03", front: "c01" },
    { tab: "Dessert jars", tone: "#FFB21E", kicker: "Dessert jars", title: "Layers you can see.", text: "Eight dessert jars, sealed fresh every morning and ready by the spoonful.", link: "shop.html?cat=jars", cta: "Shop dessert jars", main: "j05", back: "j01", front: "j06" },
    { tab: "Petits desserts", tone: "#9B7BFF", kicker: "Petits desserts", title: "Small bites, big finish.", text: "Macarons, éclairs and slices for the table, the office or a quiet treat.", link: "shop.html?cat=petits", cta: "Shop petits desserts", main: "d05", back: "d01", front: "d08" },
    { tab: "Biscuits", tone: "#2FC79A", kicker: "Biscuits & cookies", title: "Baked this morning.", text: "Cookies, sablés and maamoul, boxed while they are still warm.", link: "shop.html?cat=biscuits", cta: "Shop biscuits", main: "b01", back: "b05", front: "b06" }
  ];
  function cut(id) { return SHARED + "img/cutouts/" + id + ".webp"; }
  function hero() {
    var host = $("[data-tp-hero]");
    if (!host) return;
    var list = SLIDES.filter(function (s) { return byId(s.main); });
    if (!list.length) { host.hidden = true; return; }
    document.documentElement.classList.add("tp-has-hero");
    var i = 0, timer = null;
    function tag(p) {
      var variable = !!(p.sizes || p.colors);
      return '<div class="tp-tag"><a class="tp-tag__name" href="product.html?id=' + p.id + '">' + esc(p.name) + "</a>" +
        '<span class="tp-tag__price">' + (variable ? "<small>From</small> " : "") + esc(OB.money(p.price)) + "</span>" +
        (variable
          ? '<a class="tp-tag__add" href="product.html?id=' + p.id + '" aria-label="Choose a size for ' + esc(p.name) + '">' + plus() + "</a>"
          : '<button type="button" class="tp-tag__add" data-add="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart">' + plus() + "</button>") + "</div>";
    }
    function item(p, cls, k, main) {
      return '<a class="tp-item tp-item--' + cls + '" href="product.html?id=' + p.id + '" tabindex="-1" aria-hidden="true"><img src="' + cut(p.id) + '" alt="' + (main ? esc(p.name) : "") + '"' + (k ? ' loading="lazy"' : (main ? ' fetchpriority="high"' : "")) + "></a>";
    }
    host.innerHTML = '<div class="tp-hero__wash" aria-hidden="true"></div><div class="container tp-hero__inner"><div class="tp-hero__slides">' + list.map(function (s, k) {
      var m = byId(s.main), bk = byId(s.back) || m, fr = byId(s.front) || m;
      return '<div class="tp-slide' + (k ? "" : " is-on") + '" style="--tone:' + s.tone + '" role="group" aria-roledescription="slide" aria-label="' + esc(s.tab) + '"' + (k ? ' aria-hidden="true" inert' : "") + ">" +
        '<div class="tp-slide__copy"><span class="tp-slide__kicker">' + esc(s.kicker) + "</span>" +
        (k ? "<h2" : "<h1") + ' class="tp-slide__title">' + esc(s.title) + (k ? "</h2>" : "</h1>") +
        '<p class="tp-slide__text">' + esc(s.text) + "</p>" +
        '<div class="tp-slide__ctas"><a class="tp-btn" href="' + s.link + '">' + esc(s.cta) + '</a><a class="tp-link" href="shop.html">See all desserts</a></div></div>' +
        '<div class="tp-stage"><span class="tp-stage__disc" aria-hidden="true"></span>' +
        item(bk, "back", k) + item(m, "main", k, true) + item(fr, "front", k) + tag(m) + "</div></div>";
    }).join("") + "</div>" +
      '<div class="tp-tabs" role="tablist" aria-label="Featured collections">' + list.map(function (s, k) {
        return '<button type="button" role="tab" class="tp-tab" style="--tone:' + s.tone + '" data-tab="' + k + '" aria-selected="' + !k + '"><span>' + esc(s.tab) + '</span><i aria-hidden="true"></i></button>';
      }).join("") + "</div></div>";
    var slides = $$(".tp-slide", host), tabs = $$("[data-tab]", host);
    function setTone() { host.style.setProperty("--tone", list[i].tone); }
    function running(on) { host.classList.toggle("is-running", !!on); }
    function restart() { if (!REDUCED && !host.matches(":hover, :focus-within")) running(true); }
    function go(k) {
      k = (k + slides.length) % slides.length; if (k === i) return;
      slides[i].classList.toggle("is-on", false); slides[i].setAttribute("aria-hidden", "true"); slides[i].inert = true;
      i = k;
      slides[i].classList.toggle("is-on", true); slides[i].removeAttribute("aria-hidden"); slides[i].inert = false;
      tabs.forEach(function (t, n) { t.setAttribute("aria-selected", n === i); });
      setTone(); restart();
    }
    // the active tab's bar fills over 6.5s; when it ends, move on
    host.addEventListener("animationend", function (e) { if (e.animationName === "tpFill") go(i + 1); });
    tabs.forEach(function (t, n) {
      t.onclick = function () { go(n); };
      t.onkeydown = function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(i + (e.key === "ArrowRight" ? 1 : -1)); tabs[i].focus(); } };
    });
    host.addEventListener("mouseenter", function () { running(false); });
    host.addEventListener("mouseleave", restart);
    host.addEventListener("focusin", function () { running(false); });
    host.addEventListener("focusout", function () { setTimeout(restart, 0); });
    // gentle depth on pointer move
    if (!REDUCED && matchMedia("(pointer: fine)").matches) host.addEventListener("pointermove", function (e) {
      var r = host.getBoundingClientRect();
      host.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      host.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    setTone(); restart();
    // the header sits clear on top of the hero until the page scrolls
    var hdr = $(".header");
    function measure() { if (hdr) document.documentElement.style.setProperty("--tp-hdr", hdr.offsetHeight + "px"); }
    function onScroll() { document.documentElement.classList.toggle("tp-top", scrollY < 12); }
    measure(); onScroll();
    addEventListener("resize", measure); addEventListener("scroll", onScroll, { passive: true });
    if (window.ResizeObserver && hdr) new ResizeObserver(measure).observe(hdr);
  }
  function plus() { return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'; }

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
