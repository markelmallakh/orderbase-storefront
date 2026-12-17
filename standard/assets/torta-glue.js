/* =====================================================================
   torta-glue.js — Torta Pâtisserie · OrderBase storefront
   The Torta-specific glue that sits beside the template's app.js (kept out of it so the same
   app.js changes can be replayed onto another design). Loads deferred after store.js and BEFORE
   app.js, so it runs on the parsed page before app.js renders:
     • images      [data-img-cat="slug"], [data-img-banner="n"], [data-img-brand="n"] → data-src,
                   read from OB_STORE (store.js, built from TortaData). No image paths in the pages.
     • blog        blog-post.html?id=… fills the article from POSTS below
     • page gates  a page whose feature is off (wallet, blog, accounts…) says so instead of breaking
     • store copy  [data-cfg-fee] / [data-cfg-free] show the dashboard's delivery fee and threshold
     • live        catalogue / store settings / flash sale, and the logic features of the page being
                   viewed, re-render with a soft reload that keeps the scroll position
   Pure show/hide is CSS: torta-control.js sets data-f-<key>="on|off" on <html> and hides every
   [data-feat~="<key>"] that is off.
   ===================================================================== */
// Starts once torta-live.js has the admin's catalogue (and the shopper's account)
TortaLive.ready(function () {
  "use strict";
  var S = window.OB_STORE || {}, CFG = S.config || {}, C = window.TortaCtl;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function on(k) { return !C || C.feature(k) !== false; }
  function money(n) {
    var v = Math.round(n * 100) / 100;
    return (CFG.currency || "EGP") + " " + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
  var PAGE = document.body.dataset.page;

  /* ---------- images: always from the data, never a path in the page ---------- */
  var cats = {};
  (S.categories || []).forEach(function (c) { cats[c.slug] = c.img; });
  function pick(list, n) { return list && list.length ? list[(+n || 0) % list.length] : ""; }
  function imgFor(spec) {
    if (!spec) return "";
    if (spec.cat) return cats[spec.cat] || "";
    if (spec.banner != null) return pick(S.banners, spec.banner) || pick(S.brandImages, spec.banner);
    if (spec.brand != null) return pick(S.brandImages, spec.brand) || pick(S.banners, spec.brand);
    return "";
  }
  function paintImages(root) {
    $$("[data-img-cat], [data-img-banner], [data-img-brand]", root).forEach(function (el) {
      var src = imgFor({ cat: el.getAttribute("data-img-cat"), banner: el.getAttribute("data-img-banner"), brand: el.getAttribute("data-img-brand") });
      if (src) el.setAttribute("data-src", src);
    });
  }

  /* ---------- blog article ---------- */
  var POSTS = {
    "perfect-layer-cake": { tag: "Behind the counter", date: "Dec 02, 2026", read: "6 min", img: { brand: 0 }, title: "Twelve layers before sunrise: how a Torta cake is built", lead: "From the first sponge out of the oven at 4 AM to the last ganache drip, a morning in our Cairo kitchen.",
      body: "<p>The Zamalek kitchen wakes up at four. By the time the first branch opens, every sponge for the day has been baked, cooled and levelled by hand.</p><h2>1. Sponges first, always</h2><p>A <a class=\"link\" href=\"product.html?id=c01\">Midnight Chocolate Fudge</a> has three layers of 70% cocoa sponge. We bake them the night before the cake is finished, so they settle and slice cleanly.</p><blockquote>“A cake is only as good as its worst layer, so we taste every batch.” — Laila, founder</blockquote><h2>2. Fillings made in small pots</h2><p>Salted caramel, ganache and fruit curds are cooked in batches of a few litres, never more, so they are always fresh that morning.</p><h2>3. Finished to order</h2><p>Decoration and messages are piped after you order. That is why you can pick a size and add a message on the cake right on the product page.</p><div><a class=\"btn btn--primary btn--lg\" href=\"shop.html?cat=cakes\">Shop cakes <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" },
    "cake-size-guide": { tag: "Guides", date: "Nov 18, 2026", read: "4 min", img: { banner: 0 }, title: "6, 8 or 10 inches? A cake size guide for every party", lead: "How many slices each size really gives, and when a box of jars beats a cake.",
      body: "<p>Every Torta cake comes in three sizes. Here is how to pick without ending up with half a cake in the fridge, or not enough to go round.</p><h2>6 inches: 6 to 8 people</h2><p>Perfect for a family dinner or a small birthday. It is our base price on every cake.</p><h2>8 inches: 10 to 14 people</h2><p>The most popular size for birthdays at home. You see the exact price for each size on the cake’s page.</p><h2>10 inches: 16 to 20 people</h2><p>For office celebrations and big family gatherings. It costs less than two 6-inch cakes.</p><blockquote>Hosting more than twenty? Mix one large cake with a box of dessert jars so everyone gets their favourite.</blockquote><div><a class=\"btn btn--primary btn--lg\" href=\"shop.html?cat=cakes\">Choose a cake <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" },
    "tiramisu-at-home": { tag: "Recipes", date: "Oct 30, 2026", read: "5 min", img: { banner: 1 }, title: "Our tiramisu jar, adapted for your kitchen", lead: "The espresso soak, the mascarpone ratio and the one step people always skip.",
      body: "<p>Our <a class=\"link\" href=\"product.html?id=j01\">Tiramisu Jar</a> is the best-selling jar we make. This is the home version, scaled down for six glasses.</p><h2>The soak</h2><p>Brew 200 ml of strong espresso and let it cool completely. Dip each ladyfinger for one second per side; any longer and it falls apart.</p><h2>The cream</h2><p>Whisk 250 g mascarpone with 3 yolks and 60 g sugar, then fold in 200 ml of softly whipped cream. Keep it light: this is where most home tiramisu goes heavy.</p><h2>The step people skip</h2><p>Rest the glasses in the fridge for at least six hours. The layers need time to become one dessert. Dust with cocoa only just before serving.</p><div><a class=\"btn btn--primary btn--lg\" href=\"shop.html?cat=jars\">Or let us make it <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" },
    "cookie-box-guide": { tag: "Guides", date: "Oct 14, 2026", read: "3 min", img: { banner: 2 }, title: "Building the perfect cookie box", lead: "Six flavours, one box: how we pair textures so every cookie still tastes like itself.",
      body: "<p>A good cookie box is about contrast. We pair one soft, one crisp and one buttery cookie in every row.</p><h2>Soft and chewy</h2><p>Brown-butter chocolate chip and red velvet sit in the middle, where they stay soft the longest.</p><h2>Crisp and buttery</h2><p>Shortbread and ghorayeba go on the outside; they keep their snap and don’t pick up flavours from their neighbours.</p><h2>Keep it fresh</h2><p>Close the lid after every visit and the box stays perfect for five days.</p><div><a class=\"btn btn--primary btn--lg\" href=\"shop.html?cat=biscuits\">Shop cookie boxes <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" },
    "arkan-branch": { tag: "News", date: "Sep 28, 2026", read: "2 min", img: { brand: 1 }, title: "Torta is now open at Arkan Plaza, Sheikh Zayed", lead: "Pickup, same-day delivery and the full menu, now closer to home for the west side of the city.",
      body: "<p>Our fifth branch is open at Arkan Plaza, Building 3, from 9 AM to 1 AM every day.</p><h2>The full menu</h2><p>Every cake, jar and gift box is available at Arkan, with a counter of petits desserts baked in the branch each afternoon.</p><h2>Faster delivery west of the Nile</h2><p>Orders to Sheikh Zayed and 6th of October now leave from Arkan, so same-day delivery arrives sooner. You can also choose Arkan for pickup at checkout.</p><div><a class=\"btn btn--primary btn--lg\" href=\"branches.html\">See all branches <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" },
    "torta-club": { tag: "Torta Club", date: "Sep 10, 2026", read: "3 min", img: { brand: 2 }, title: "Torta Club, explained in two minutes", lead: "How you earn points on every order and turn them into wallet credit at checkout.",
      body: "<p>Torta Club is our loyalty programme. It is free, and every account is a member.</p><h2>Earn on every order</h2><p>You earn points on every pound you spend online or in a branch. Your balance shows in My account.</p><h2>Redeem into wallet credit</h2><p>Turn points into wallet credit whenever you like, then use the wallet at checkout to pay for part or all of an order.</p><h2>Climb the tiers</h2><p>The more you order in a year, the higher your tier, with birthday treats and early access to seasonal desserts.</p><div><a class=\"btn btn--primary btn--lg\" href=\"my-account-points.html\">See my points <span data-i=\"arrow\" class=\"i-18\"></span></a></div>" }
  };
  function blogPost() {
    var body = $("[data-post-body]");
    if (!body) return;
    var id = new URLSearchParams(location.search).get("id"), post = POSTS[id];
    if (!post) { id = Object.keys(POSTS)[0]; post = POSTS[id]; }
    document.title = post.title + " — " + (CFG.brand || "Torta") + " Pâtisserie";
    $$("[data-post-tag]").forEach(function (el) { el.textContent = post.tag; });
    $("[data-post-date]").textContent = post.date;
    $("[data-post-read]").textContent = post.read + " read";
    $("[data-post-title]").textContent = post.title;
    $("[data-post-lead]").textContent = post.lead;
    var cover = $("[data-post-cover] [data-ph]"), src = imgFor(post.img);
    if (cover && src) cover.setAttribute("data-src", src);
    body.innerHTML = post.body;
    // "Keep reading": the three other newest articles
    var shown = 0;
    $$("[data-post-more] .post-card").forEach(function (a) {
      var mine = a.getAttribute("href").indexOf("id=" + id) > -1;
      if (mine || shown >= 3) a.remove(); else shown++;
    });
  }

  /* ---------- page gates ---------- */
  var GATES = {
    "login.html": "accounts", "register.html": "accounts", "forgot-password.html": "accounts", "reset-password.html": "accounts",
    "my-account-favorites.html": "wishlist", "my-account-wallet.html": "wallet", "my-account-points.html": "points", "my-account-vouchers.html": "vouchers",
    "branches.html": "branches", "blog.html": "blog", "blog-post.html": "blog"
  };
  var GATE_COPY = {
    accounts: ["user", "Customer accounts", "Shoppers check out as guests in this store, so there’s no sign-in, order history or saved addresses."],
    wishlist: ["heart", "Favourites", "Saving treats to a favourites list is switched off for this store."],
    wallet: ["wallet", "The wallet", "Store credit isn’t offered in this store, so there’s no balance to show."],
    points: ["coins", "Loyalty points", "This store doesn’t run a points programme right now."],
    vouchers: ["ticket", "Vouchers", "Gift and reward vouchers are switched off for this store."],
    branches: ["store", "The branch locator", "This store doesn’t list its branches online."],
    blog: ["note", "The blog", "Stories and recipes from the kitchen aren’t published in this store."]
  };
  function pageFile() { return location.pathname.split("/").pop() || "index.html"; }
  // The features this page depends on, outermost first (an account page needs accounts, then its own)
  function pageNeeds() {
    var f = pageFile(), need = [];
    if (/^my-account/.test(f)) need.push("accounts");
    if (GATES[f] && need.indexOf(GATES[f]) < 0) need.push(GATES[f]);
    return need;
  }
  function gatedBy() { var n = pageNeeds(); for (var i = 0; i < n.length; i++) if (!on(n[i])) return n[i]; return null; }
  // Replaces the page body with a friendly card; app.js then sees data-page="gate" and renders
  // only the header and footer around it.
  function renderGate(k) {
    var c = GATE_COPY[k], main = $("main");
    if (!main || !c) return;
    main.innerHTML = '<section class="section gate-sec"><div class="container"><div class="gate">' +
      '<span class="gate__icon"><span data-i="' + c[0] + '" class="i-28"></span></span><span class="eyebrow">Not enabled</span>' +
      "<h1>" + c[1] + " isn’t enabled for this store</h1><p class=\"muted\">" + c[2] + "</p>" +
      '<div class="row wrap gate__ctas"><a class="btn btn--primary btn--lg" href="shop.html">Shop cakes &amp; treats</a><a class="btn btn--secondary btn--lg" href="index.html">Back to home</a></div></div></div></section>';
    document.body.dataset.page = "gate";
    delete document.body.dataset.account;
    delete document.body.dataset.section;
  }

  /* ---------- store copy ---------- */
  function paintConfig() {
    $$("[data-cfg-fee]").forEach(function (el) { el.textContent = money(CFG.deliveryFee); });
    $$("[data-cfg-free]").forEach(function (el) { el.textContent = money(CFG.freeShippingAt); });
  }

  /* ---------- live updates ---------- */
  var SCROLL_KEY = "torta-basic-scroll";
  function softReload() {
    try { sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ u: location.pathname + location.search, y: Math.round(scrollY) })); } catch (e) {}
    location.reload();
  }
  function restoreScroll() {
    var s = null;
    try { s = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || "null"); sessionStorage.removeItem(SCROLL_KEY); } catch (e) {}
    if (!s || s.u !== location.pathname + location.search || !s.y) return;
    var go = function () { window.scrollTo({ top: s.y, behavior: "instant" }); };
    go(); requestAnimationFrame(go); setTimeout(go, 120);
  }
  // Features with logic on a given page (everything else is CSS show/hide and needs no reload)
  var LIVE = {
    checkout: ["pickup", "schedule", "giftOrder", "promo", "cod", "card", "wallet", "points"],
    payment: ["card"]
  };
  function initLive() {
    if (!C) return;
    var mine = (LIVE[PAGE] || []).concat(pageNeeds());
    C.on(function (state, prev, changed) {
      if (changed.indexOf("design") > -1) return; // torta-control.js is already moving to the other design
      var reload = changed.some(function (c) {
        if (c === "products" || c === "store" || c === "f:flashSale") return true;
        return c.indexOf("f:") === 0 && mine.indexOf(c.slice(2)) > -1;
      });
      if (reload) softReload();
      // (theme.js reads the flash-sale switch on load; keep the attribute honest until the reload lands)
      if (changed.indexOf("f:flashSale") > -1) document.documentElement.setAttribute("data-ly-flash", C.feature("flashSale") ? "on" : "off");
    });
  }

  /* ---------- run (before app.js; scroll restore after it has rendered) ---------- */
  var gate = gatedBy();
  if (gate) renderGate(gate);
  else { paintImages(document); blogPost(); }
  paintConfig();
  initLive();
  if (document.readyState !== "loading") setTimeout(restoreScroll, 0);
  else document.addEventListener("DOMContentLoaded", restoreScroll);
  window.TortaGlue = { imgFor: imgFor, paintImages: paintImages, paintConfig: paintConfig, softReload: softReload };
});
