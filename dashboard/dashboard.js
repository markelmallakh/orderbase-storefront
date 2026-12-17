/* OrderBase dashboard — drives the Torta demo storefront through TortaCtl */
(function () {
  "use strict";
  var Ctl = window.TortaCtl, D = window.TortaData;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var S = Ctl.get();
  var F = Ctl.FEATURES;
  var IMG = "../shared/img/products/";

  var toastT;
  function toast(m) { var t = $(".toast"); t.textContent = m; t.classList.add("is-on"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2200); }

  /* ---------- overview ---------- */
  $("#kpis").innerHTML = [["Orders today", "128", "+14% vs last Tuesday"], ["Revenue today", "EGP 184,300", "+9%"], ["Average basket", "EGP 1,440", "+3%"], ["Conversion", "3.8%", "+0.6 pts"]]
    .map(function (k) { return '<div class="kpi"><small>' + k[0] + "</small><b>" + k[1] + "</b><em>" + k[2] + "</em></div>"; }).join("");

  /* ---------- design ---------- */
  function designs() {
    var tb = '<div class="design__thumb tb"><div class="tb__bar"></div><div class="tb__hdr"><img src="../shared/logo.svg" alt=""><span><i></i><i></i><i></i></span></div><div class="tb__hero" style="background-image:url(../shared/img/banners/hero-1.svg)"></div><div class="tb__grid">' +
      ["j01", "b01", "d02", "c02"].map(function (id) { return '<div><img src="' + IMG + id + '.jpg" alt=""></div>'; }).join("") + "</div></div>";
    var tp = '<div class="design__thumb tp"><div><h4>Midnight Chocolate Fudge</h4><small></small></div><img src="' + IMG.replace('products', 'cutouts') + 'c01.webp" alt=""></div>';
    $("#designs").innerHTML =
      '<button class="design" role="radio" data-design="basic" aria-checked="' + (S.design === "basic") + '">' + tb + '<div class="design__name"><b>Standard</b><span style="display:flex;gap:8px;align-items:center"><span class="tag">Included</span><span class="tick"></span></span></div><p>The OrderBase storefront template in Torta’s colours and logo. Fast to launch, every feature supported.</p></button>' +
      '<button class="design" role="radio" data-design="premium" aria-checked="' + (S.design === "premium") + '">' + tp + '<div class="design__name"><b>Premium</b><span style="display:flex;gap:8px;align-items:center"><span class="tag tag--prem">Tailored</span><span class="tick"></span></span></div><p>Tailored to the brand: bright flavour colours, cut-out desserts that float and move, handwritten callouts, stickers and a scroll story.</p></button>';
    $$(".design").forEach(function (b) { b.onclick = function () { var d = b.getAttribute("data-design"); if (d === S.design) return; Ctl.set({ design: d }); toast("Storefront switched to " + (d === "basic" ? "Standard" : "Premium")); }; });
    $("#demoBar").setAttribute("aria-checked", !!S.demoBar);
  }
  $("#demoBar").onclick = function () { Ctl.set({ demoBar: !S.demoBar }); };

  /* ---------- plans + features ---------- */
  function currentPlan() {
    var on = F.filter(function (f) { return S.features[f.key]; }).map(function (f) { return f.key; }).sort().join(",");
    for (var k in Ctl.PLANS) if (Ctl.PLANS[k].on.slice().sort().join(",") === on) return k;
    return "";
  }
  function plans() {
    var cur = currentPlan();
    $("#plans").innerHTML = Object.keys(Ctl.PLANS).map(function (k) { return '<button data-plan="' + k + '" aria-pressed="' + (cur === k) + '" title="' + esc(Ctl.PLANS[k].note) + '">' + Ctl.PLANS[k].label + "</button>"; }).join("");
    $$("[data-plan]").forEach(function (b) { b.onclick = function () { Ctl.setPlan(b.getAttribute("data-plan")); toast(Ctl.PLANS[b.getAttribute("data-plan")].label + " plan applied"); }; });
    var n = F.filter(function (f) { return S.features[f.key]; }).length;
    $("#featCount").textContent = n + " of " + F.length + " switched on" + (cur ? " · matches the " + Ctl.PLANS[cur].label + " plan" : " · custom setup");
    $("#sidePlan").innerHTML = "<b>" + (cur ? Ctl.PLANS[cur].label + " plan" : "Custom plan") + '</b><span class="muted">' + n + " of " + F.length + ' features on</span><div class="bar" style="--p:' + (n / F.length) * 100 + '%"><i></i></div><span class="muted">' + (S.design === "premium" ? "Premium design" : "Standard design") + "</span>";
  }
  var groups = [];
  F.forEach(function (f) { if (groups.indexOf(f.group) < 0) groups.push(f.group); });
  function features() {
    $("#featureGroups").innerHTML = groups.map(function (g) {
      var list = F.filter(function (f) { return f.group === g; });
      return '<div class="fgroup"><div class="fgroup__h"><h3>' + g + '</h3><button data-all="' + esc(g) + '">' + (list.every(function (f) { return S.features[f.key]; }) ? "Turn all off" : "Turn all on") + "</button></div>" +
        list.map(function (f) {
          return '<div class="feat" data-row="' + f.key + '"><div><b>' + f.label + "</b><p>" + f.desc + '</p><div class="where">' + f.where.map(function (w) { return "<span>" + w + "</span>"; }).join("") + "</div></div>" +
            '<button class="show" data-show="' + f.key + '">Show me</button><button class="switch" role="switch" data-f="' + f.key + '" aria-checked="' + !!S.features[f.key] + '" aria-label="' + esc(f.label) + '"></button></div>';
        }).join("") + "</div>";
    }).join("");
    $$("[data-f]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-f"), on = !S.features[k], f = F.filter(function (x) { return x.key === k; })[0];
        Ctl.setFeature(k, on);
        hint(f.label + (on ? " is on" : " is off") + ". Shows on: " + f.where.join(", ") + ".");
      };
    });
    $$("[data-show]").forEach(function (b) { b.onclick = function () { showFeature(b.getAttribute("data-show")); }; });
    $$("[data-all]").forEach(function (b) {
      b.onclick = function () {
        var g = b.getAttribute("data-all"), list = F.filter(function (f) { return f.group === g; }), on = !list.every(function (f) { return S.features[f.key]; }), m = {};
        list.forEach(function (f) { m[f.key] = on; });
        Ctl.setFeatures(m);
        toast(g + (on ? " switched on" : " switched off"));
      };
    });
  }
  function paintFeatureSwitches() {
    $$("[data-f]").forEach(function (b) { b.setAttribute("aria-checked", !!S.features[b.getAttribute("data-f")]); });
    groups.forEach(function (g) { var b = $('[data-all="' + g + '"]'); if (b) b.textContent = F.filter(function (f) { return f.group === g; }).every(function (f) { return S.features[f.key]; }) ? "Turn all off" : "Turn all on"; });
  }
  /* which preview page shows a feature best */
  var FEATURE_PAGE = { personalize: "product", nutrition: "product", related: "product", pickup: "checkout", schedule: "checkout", giftOrder: "checkout", cod: "checkout", card: "checkout", wallet: "checkout", points: "product", promo: "cart", freeShipBar: "cart", vouchers: "account", accounts: "account", reviews: "home", quickAdd: "shop", badges: "shop", wishlist: "shop", flashSale: "home", newsletter: "home", branches: "home", blog: "home", announcement: "home", whatsapp: "home", search: "home" };
  function showFeature(k) {
    var page = FEATURE_PAGE[k] || "home";
    $("#pvPage").value = page;
    load(page, function () {
      setTimeout(function () {
        try {
          var w = $("#pv").contentWindow, doc = w.document, el = doc.querySelector('[data-feat~="' + k + '"]');
          if (el && el.offsetParent !== null) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("tc-flash"); setTimeout(function () { el.classList.remove("tc-flash"); }, 1900); }
          else if (!S.features[k]) hint("That feature is off, so there’s nothing to see. Switch it on to show it.");
        } catch (e) {}
      }, 600);
    });
    openPreview();
  }

  /* ---------- products ---------- */
  $("#pCat").innerHTML = '<option value="">All categories</option>' + D.CATEGORIES.map(function (c) { return '<option value="' + c.slug + '">' + c.name + "</option>"; }).join("");
  function catName(s) { return (D.CATEGORIES.filter(function (c) { return c.slug === s; })[0] || {}).name; }
  function products() {
    var q = $("#pSearch").value.trim().toLowerCase(), c = $("#pCat").value;
    $("#pRows").innerHTML = D.PRODUCTS.filter(function (p) { return (!c || p.cat === c) && (!q || p.name.toLowerCase().indexOf(q) > -1); }).map(function (p) {
      var o = S.products[p.id] || {}, changed = o.price != null && o.price !== "";
      return '<tr data-id="' + p.id + '" class="' + (o.hidden ? "is-hidden" : "") + '"><td><div class="pcell"><i style="--t:' + p.tone + '"><img src="' + IMG + p.id + '.jpg" alt="" loading="lazy"></i><span><b>' + esc(p.name) + "</b><small>" + p.id.toUpperCase() + (p.sizes ? " · " + p.sizes.length + " sizes" : "") + "</small></span></div></td>" +
        "<td>" + catName(p.cat) + "</td>" +
        '<td><label class="sr" for="pr-' + p.id + '">Price of ' + esc(p.name) + '</label><input class="input price-in' + (changed ? " is-changed" : "") + '" id="pr-' + p.id + '" inputmode="numeric" data-price="' + p.id + '" value="' + (changed ? o.price : p.price) + '"></td>' +
        '<td><button class="switch" role="switch" data-sold="' + p.id + '" aria-checked="' + !!o.soldOut + '" aria-label="' + esc(p.name) + ' sold out"></button></td>' +
        '<td><button class="switch" role="switch" data-vis="' + p.id + '" aria-checked="' + !o.hidden + '" aria-label="' + esc(p.name) + ' visible"></button></td>' +
        '<td><button class="star" data-feat-p="' + p.id + '" aria-pressed="' + !!o.featured + '" aria-label="Feature ' + esc(p.name) + ' on the home page">★</button></td></tr>';
    }).join("");
  }
  $("#pSearch").oninput = products;
  $("#pCat").onchange = products;
  $("#pRows").addEventListener("click", function (e) {
    var b = e.target.closest("[data-sold],[data-vis],[data-feat-p]"); if (!b) return;
    var id, o;
    if ((id = b.getAttribute("data-sold"))) { o = S.products[id] || {}; Ctl.setProduct(id, { soldOut: !o.soldOut }); toast(nameOf(id) + (!o.soldOut ? " marked sold out" : " back in stock")); }
    else if ((id = b.getAttribute("data-vis"))) { o = S.products[id] || {}; Ctl.setProduct(id, { hidden: !o.hidden }); toast(nameOf(id) + (!o.hidden ? " hidden from the store" : " visible again")); }
    else if ((id = b.getAttribute("data-feat-p"))) { o = S.products[id] || {}; Ctl.setProduct(id, { featured: !o.featured }); toast(nameOf(id) + (!o.featured ? " featured on the home page" : " no longer featured")); }
  });
  $("#pRows").addEventListener("change", function (e) {
    var id = e.target.getAttribute("data-price"); if (!id) return;
    var base = D.PRODUCTS.filter(function (p) { return p.id === id; })[0].price, v = parseInt(String(e.target.value).replace(/\D/g, ""), 10);
    if (!v || v === base) { Ctl.setProduct(id, { price: null }); e.target.value = base; toast(nameOf(id) + " back to EGP " + base.toLocaleString()); }
    else { Ctl.setProduct(id, { price: v }); toast(nameOf(id) + " now EGP " + v.toLocaleString()); }
  });
  $("#pRows").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches("[data-price]")) e.target.blur(); });
  function nameOf(id) { return D.PRODUCTS.filter(function (p) { return p.id === id; })[0].name; }

  /* ---------- settings ---------- */
  function settings() {
    var st = S.store, cfg = D.CONFIG;
    $("#settingsForm").innerHTML =
      '<label class="fld full"><span>Announcement bar</span><input class="input" data-s="announcement" value="' + esc(st.announcement || "") + '" placeholder="' + esc(cfg.announcement.replace(/<[^>]+>/g, "")) + '"><small>Leave empty to use the default. Turn the bar on or off under Features → Marketing.</small></label>' +
      '<label class="fld"><span>Delivery fee (EGP)</span><input class="input" inputmode="numeric" data-s="deliveryFee" value="' + (st.deliveryFee != null ? st.deliveryFee : "") + '" placeholder="' + cfg.deliveryFee + '"></label>' +
      '<label class="fld"><span>Free delivery from (EGP)</span><input class="input" inputmode="numeric" data-s="freeShippingAt" value="' + (st.freeShippingAt != null ? st.freeShippingAt : "") + '" placeholder="' + cfg.freeShippingAt + '"></label>' +
      '<p class="subhead">Flash sale ' + (S.features.flashSale ? '<span class="tag" style="background:var(--ok-bg);color:var(--ok)">Running</span>' : '<span class="tag">Off · switch it on under Features</span>') + "</p>" +
      '<label class="fld"><span>Category on sale</span><select class="input" data-s="flashCat">' + D.CATEGORIES.map(function (c) { return '<option value="' + c.slug + '"' + (st.flashCat === c.slug ? " selected" : "") + ">" + c.name + "</option>"; }).join("") + "</select></label>" +
      '<label class="fld"><span>Discount</span><select class="input" data-s="flashPercent">' + [10, 15, 20, 25, 30, 40].map(function (n) { return '<option value="' + n + '"' + (+st.flashPercent === n ? " selected" : "") + ">" + n + "% off</option>"; }).join("") + "</select></label>" +
      '<label class="fld"><span>Runs for</span><select class="input" data-s="flashHours">' + [1, 3, 6, 8, 12, 24, 48].map(function (n) { return '<option value="' + n + '"' + (+st.flashHours === n ? " selected" : "") + ">" + n + " hour" + (n > 1 ? "s" : "") + "</option>"; }).join("") + "</select></label>" +
      '<div class="fld"><span>Countdown</span><button class="btn btn--ghost" type="button" id="restartFlash">Restart from the top</button></div>' +
      '<p class="subhead">Promo codes</p><div class="fld full"><div class="codes">' + Object.keys(D.PROMO_CODES).map(function (k) { var c = D.PROMO_CODES[k]; return "<code>" + k + " · " + (c.type === "percent" ? c.value + "% off" : "EGP " + c.value + " off") + "</code>"; }).join("") + "</div><small>Customers can use these while Promo codes is switched on.</small></div>";
    $$("[data-s]").forEach(function (i) {
      i.onchange = function () {
        var k = i.getAttribute("data-s"), v = i.value, p = {};
        if (k === "deliveryFee" || k === "freeShippingAt") v = v === "" ? null : +String(v).replace(/\D/g, "");
        if (k === "flashPercent" || k === "flashHours") v = +v;
        p[k] = v;
        if (k === "flashHours") p.flashStart = Date.now();
        Ctl.setStore(p);
        toast("Saved");
      };
      if (i.tagName === "INPUT") i.onkeydown = function (e) { if (e.key === "Enter") i.blur(); };
    });
    $("#restartFlash").onclick = function () { Ctl.setStore({ flashStart: Date.now() }); toast("Flash sale countdown restarted"); };
  }

  /* ---------- preview ---------- */
  var dev = "desktop", pending = null;
  function src(page) {
    var parts = page.split(":"), p = parts[0], id = parts[1] || (p === "product" ? "c01" : "");
    return Ctl.urlFor(S.design, p, id ? { id: id } : null);
  }
  function load(page, cb) {
    var f = $("#pv");
    pending = cb || null;
    f.onload = function () { $(".live").classList.remove("is-sync"); if (pending) { var c = pending; pending = null; c(); } };
    $(".live").classList.add("is-sync");
    f.src = src(page);
  }
  function fit() {
    var stage = $("#pvStage"), fr = $("#pvFrame"), W = stage.clientWidth - 28, H = stage.clientHeight - 28;
    if (W <= 0 || H <= 0) return;
    if (dev === "desktop") {
      var w = 1280, s = Math.min(1, W / w);
      fr.style.width = w + "px"; fr.style.height = H / s + "px"; fr.style.transform = "translateX(-50%) scale(" + s + ")";
      fr.classList.remove("is-mobile");
    } else {
      var mw = 390, mh = 844, s2 = Math.min(1, H / (mh + 20), W / (mw + 20));
      fr.style.width = mw + 20 + "px"; fr.style.height = mh + 20 + "px"; fr.style.transform = "translateX(-50%) scale(" + s2 + ")";
      fr.classList.add("is-mobile");
    }
  }
  addEventListener("resize", fit);
  $$("[data-dev]").forEach(function (b) { b.onclick = function () { dev = b.getAttribute("data-dev"); $$("[data-dev]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); fit(); }; });
  $("#pvPage").onchange = function () { load(this.value); };
  $("#pvReload").onclick = function () { load($("#pvPage").value); };
  function hint(t) { $("#pvHint").textContent = t; }
  function openPreview() { if (innerWidth <= 1180) { $("#preview").classList.add("is-open"); $("#pvToggle").setAttribute("aria-expanded", "true"); setTimeout(fit, 360); } }
  $("#pvToggle").onclick = function () { var o = $("#preview").classList.toggle("is-open"); this.setAttribute("aria-expanded", o); setTimeout(fit, 360); };

  /* ---------- top actions ---------- */
  function storeLink() { $("#openStore").href = Ctl.urlFor(S.design, "home"); }
  $("#resetAll").onclick = function () {
    if (!confirm("Reset the demo? This turns every feature back on, restores prices and stock, and empties the demo cart.")) return;
    Object.keys(localStorage).forEach(function (k) { if (k.indexOf("ob-torta-") === 0) localStorage.removeItem(k); });
    Ctl.reset();
    load($("#pvPage").value);
    toast("Demo reset");
  };

  /* ---------- scrollspy ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) $$(".side a").forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("href") === "#" + e.target.id); }); }); }, { rootMargin: "-30% 0px -60% 0px" });
    $$(".panel").forEach(function (p) { io.observe(p); });
  }

  /* ---------- live sync ---------- */
  Ctl.on(function (state, prev, changed) {
    S = state;
    if (changed.indexOf("design") > -1) { designs(); storeLink(); hint((S.design === "premium" ? "Premium" : "Standard") + " design is live. The preview follows."); }
    if (changed.indexOf("demoBar") > -1) $("#demoBar").setAttribute("aria-checked", !!S.demoBar);
    if (changed.some(function (c) { return c.indexOf("f:") === 0; })) {
      paintFeatureSwitches();
      changed.forEach(function (c) { if (c.indexOf("f:") === 0) { var r = $('[data-row="' + c.slice(2) + '"]'); if (r) { r.classList.remove("is-flash"); void r.offsetWidth; r.classList.add("is-flash"); } } });
      if (changed.indexOf("f:flashSale") > -1) settings();
    }
    plans();
    if (changed.indexOf("products") > -1 && !(document.activeElement && document.activeElement.matches("[data-price]"))) products();
    if (changed.indexOf("store") > -1 && !(document.activeElement && document.activeElement.matches("[data-s]"))) settings();
  });

  designs(); plans(); features(); products(); settings(); storeLink();
  fit(); load("home");
  hint("Flip any switch and watch the storefront change. “Show me” jumps the preview to where a feature appears.");
})();
