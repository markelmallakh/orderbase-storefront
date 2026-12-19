/* =====================================================================
   torta-recipes.js — the admin's Recipes, on both designs. Loaded with
   defer on recipes.html and recipe.html, after assets/app.js.

   - recipes.html: every published recipe (GET public/recipes, docs/api/
     storefront.md §4.2), the newest as the blog's feature, the rest as its
     post cards.
   - recipe.html?slug=…: one recipe (GET public/recipes/{slug}) laid out as
     a blog article: the description, the ingredients and the numbered
     method, then the gallery and three more recipes.

   While the Recipes plugin is off the API lists none and opens none, so
   the pages say there are no recipes rather than showing the store's own.
   The header's "Recipes" link is app.js's, shown only while it is on.

   The look is the designer's blog: .page-head, .blog-feature, .post-card,
   .post-meta, .article and .article__body, with no styles of its own. The
   description and ingredients go through TortaLive.richText, the product
   description's filter. The words are swapped into Arabic by torta-i18n.js.

   API: window.TortaRecipes { card(r), feature(r), page(r) } — HTML strings.
   ===================================================================== */
(function () {
  "use strict";
  var L = window.TortaLive;
  if (!L) return;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ob() { return window.OB || {}; }
  function icon(n, c) { return ob().icon ? ob().icon(n, c) : ""; }
  function $(s, r) { return (r || document).querySelector(s); }
  function href(r) { return "recipe.html?slug=" + encodeURIComponent(r.slug); }

  // The photo inside the .ph box that owns its aspect ratio, as app.js draws the admin's images
  function photo(src, ar) {
    if (!src) return '<div class="ph is-in" data-obm="1" style="aspect-ratio:' + ar + ';display:grid;place-items:center">' + icon("note", "i-28") + "</div>";
    return '<div class="ph ph--photo is-in" data-obm="1" style="aspect-ratio:' + ar + '"><img class="is-loaded" src="' + esc(src) + '" alt="" loading="lazy" decoding="async"></div>';
  }
  function meta(r) {
    var bits = ['<span class="pill pill--brand">Recipe</span>'];
    if (r.totalTime != null) bits.push("<span>" + r.totalTime + " min</span>");
    if (r.servings) bits.push("<span>·</span><span>Serves " + esc(r.servings) + "</span>");
    return '<div class="post-meta">' + bits.join("") + "</div>";
  }

  function card(r) {
    return '<a class="post-card" href="' + href(r) + '">' + photo(r.image, "3 / 2") + meta(r) + "<h3>" + esc(r.title) + "</h3>" +
      '<span class="link post-card__more">See the recipe ' + icon("arrow", "i-16") + "</span></a>";
  }
  function feature(r) {
    return '<a class="blog-feature" href="' + href(r) + '">' + photo(r.image, "16 / 10") + "<div>" + meta(r) + "<h2>" + esc(r.title) + "</h2>" +
      '<span class="btn btn--primary" style="margin-top:20px">See the recipe ' + icon("arrow", "i-18") + "</span></div></a>";
  }

  function times(r) {
    return [["Prep", r.preparationTime], ["Cook", r.cookingTime], ["Total", r.totalTime]]
      .filter(function (t) { return t[1] != null; })
      .map(function (t) { return "<span>" + t[0] + " " + t[1] + " min</span>"; });
  }
  function page(r) {
    var bits = ['<span class="pill pill--brand">Recipe</span>'].concat(times(r));
    if (r.servings) bits.push("<span>Serves " + esc(r.servings) + "</span>");
    var rich = L.richText || function (h) { return esc(h); };
    var body = rich(r.description) +
      (r.ingredients ? "<h2>Ingredients</h2>" + rich(r.ingredients) : "") +
      ((r.steps || []).length ? "<h2>Method</h2><ol>" + r.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" : "");
    var gallery = (r.gallery || []).length
      ? '<div class="grid g-3" style="max-width:1000px;margin:32px auto 0;gap:24px">' + r.gallery.map(function (src) { return photo(src, "3 / 2"); }).join("") + "</div>"
      : "";
    return '<article class="article"><nav class="crumbs"><a href="index.html">Home</a><span data-i="right"></span><a href="recipes.html">Recipes</a><span data-i="right"></span><span>' + esc(r.title) + "</span></nav>" +
      '<div class="post-meta" style="margin-top:20px">' + bits.join("<span>·</span>") + "</div><h1>" + esc(r.title) + "</h1></article>" +
      '<div style="max-width:1000px;margin:32px auto 0">' + photo(r.image, "2 / 1") + "</div>" +
      '<article class="article"><div class="article__body">' + body + "</div></article>" + gallery;
  }

  var LOADING = '<div class="empty" role="status"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><p class="muted">Loading…</p></div>';
  function none(words) {
    return '<div class="empty"><p class="muted">' + words + '</p><a class="btn btn--primary" href="shop.html">Shop cakes &amp; treats</a></div>';
  }
  // recipes.html's box sits between the page head and the footer; its messages take a section of their own
  function section(html) { return '<section class="section"><div class="container">' + html + "</div></section>"; }
  function hydrate(box) {
    var ui = window.TortaUI;
    if (ui && ui.hydrateIcons) ui.hydrateIcons(box);
  }

  function listPage(box) {
    box.innerHTML = section(LOADING);
    L.get("public/recipes").then(function (res) {
      var list = res.data || [];
      if (!list.length) { box.innerHTML = section(none("No recipes published yet.")); return; }
      box.innerHTML = '<section class="section--tight"><div class="container">' + feature(list[0]) + "</div></section>" +
        (list.length > 1
          ? '<section class="section" style="padding-top:24px"><div class="container"><div class="section-head"><h2>More recipes</h2></div>' +
            '<div class="grid g-3" style="gap:32px 24px">' + list.slice(1).map(card).join("") + "</div></div></section>"
          : "");
      hydrate(box);
    }, function () { box.innerHTML = section(none("Recipes can’t be loaded right now.")); });
  }

  function recipePage(box) {
    var slug = new URLSearchParams(location.search).get("slug");
    if (!slug) { box.innerHTML = none("We couldn’t find that recipe."); return; }
    box.innerHTML = LOADING;
    L.get("public/recipes/" + encodeURIComponent(slug)).then(function (res) {
      var r = res.data;
      document.title = r.title + " — " + document.title.split(" — ").pop();
      box.innerHTML = page(r);
      hydrate(box);
      var more = $("[data-recipe-more]");
      if (!more) return;
      L.get("public/recipes").then(function (all) {
        var others = (all.data || []).filter(function (x) { return x.slug !== r.slug; }).slice(0, 3);
        if (!others.length) return;
        $("[data-recipe-more-list]", more).innerHTML = others.map(card).join("");
        more.hidden = false;
        hydrate(more);
      }, function () {});
    }, function () { box.innerHTML = none("We couldn’t find that recipe."); });
  }

  window.TortaRecipes = { card: card, feature: feature, page: page };

  L.ready(function () {
    var list = $("[data-recipes]"), one = $("[data-recipe]");
    if (list) listPage(list);
    if (one) recipePage(one);
  });
})();
