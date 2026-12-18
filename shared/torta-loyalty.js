/* =====================================================================
   torta-loyalty.js — the wallet, points, gifting and gift-card balance,
   on both designs (Torta store gaps, 2026-12-19)
   Loaded with defer before assets/app.js, which calls it once its own
   helpers (money, icon, toast) exist; it draws only with the classes the
   designs already have.

   What the admin decides and the store only shows:
   - the wallet's rules (GET /shop/me/wallet → rules: maxBalance,
     expiryDays, cashbackPercent; each null when off), docs/api/wallet.md;
   - the points ledger (GET /shop/me/points → history) and the rate a
     shopper's tier converts at (tier.pointsPerCurrencyUnit: points per
     EGP 1), docs/api/shopper-accounts.md §6;
   - gifting (GET /public/gifting): the plugin's switch, the wrap fee, the
     greeting cards and whether a gift must have one, docs/api/gift-orders.md.

   API: window.TortaLoyalty { rate, rulesText, historyHTML, convert,
     gifting, cardsHTML, balance }
   ===================================================================== */
(function () {
  "use strict";
  var LIVE = window.TortaLive;
  if (!LIVE) return;
  // Sentences built here are translated one at a time, since the page holds them as one line
  function T(s) { return window.TortaI18n ? window.TortaI18n.t(s) : s; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------------- points ---------------- */
  // Points per EGP 1 at the shopper's tier; null when the brand does not convert (points_price)
  function rate() {
    var p = LIVE.account.points;
    if (!p || p.model !== "wallet" || !p.tier) return null;
    return p.tier.pointsPerCurrencyUnit || null;
  }
  var KIND = { manual: "Adjusted by the store", redemption: "Turned into wallet credit", refund: "Given back", expiry: "Expired" };
  function historyHTML(history, icon) {
    return (history || []).map(function (h) {
      var title = h.reason || (h.orderId ? "Order #" + h.orderId : KIND[h.type] || h.type);
      var d = h.date ? new Date(h.date).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "";
      var add = h.points > 0;
      return '<div class="tx"><span class="tx__icon ' + (add ? "tx__icon--in" : "tx__icon--out") + '">' + icon(add ? "star" : "wallet", "i-20") + '</span><div class="tx__body">' + esc(title) + "<small>" + esc(d) + '</small></div><span class="tx__amt ' + (add ? "text-success" : "text-error") + '">' + (add ? "+ " : "− ") + Math.abs(h.points).toLocaleString("en-US") + " points</span></div>";
    }).join("");
  }
  // Points → wallet credit, at the tier's rate; the account is read again so both balances show it
  function convert(points) {
    return LIVE.api("POST", "shop/me/points/convert", { points: points }).then(function (r) {
      return LIVE.reloadAccount().then(function () { return r.data; });
    });
  }

  /* ---------------- wallet ---------------- */
  function rulesText(rules, money) {
    var r = rules || {}, out = [];
    out.push(r.expiryDays ? "Credit expires " + r.expiryDays + " days after it’s added." : "Never expires.");
    if (r.maxBalance) out.push("Holds up to " + money(r.maxBalance) + ".");
    if (r.cashbackPercent) out.push("Get " + r.cashbackPercent + "% back on every delivered order.");
    out.push("Use it at checkout.");
    return out.map(T).join(" ");
  }

  /* ---------------- gifting ---------------- */
  var giftingAsk = null;
  function gifting() {
    return giftingAsk || (giftingAsk = LIVE.get("public/gifting").then(function (r) { return r.data; }, function () { return { enabled: false, cards: [] }; }));
  }
  // The greeting cards as the checkout's option rows; "No card" first unless the store asks for one
  function cardsHTML(g, chosen, money, icon) {
    var rows = g.cardRule === "required" ? [] : ['<button type="button" class="optrow' + (chosen == null ? " is-selected" : "") + '" data-gift-card=""><span class="optrow__icon">' + icon("close", "i-20") + '</span><span class="optrow__body"><span class="optrow__title">No card</span></span></button>'];
    return rows.concat(g.cards.map(function (c) {
      return '<button type="button" class="optrow' + (chosen === c.id ? " is-selected" : "") + (c.inStock ? "" : " is-disabled") + '" data-gift-card="' + c.id + '"' + (c.inStock ? "" : " disabled") + '><span class="optrow__icon">' + icon("gift", "i-20") + '</span><span class="optrow__body"><span class="optrow__title">' + esc(LIVE.txt(c.name)) + "</span>" + (c.message ? '<span class="optrow__sub">' + esc(LIVE.txt(c.message)) + "</span>" : "") + '</span><span class="optrow__meta">' + (!c.inStock ? "Out of stock" : c.price ? money(c.price) : "Free") + "</span></button>";
    })).join("");
  }

  /* ---------------- gift-card balance ---------------- */
  // The shopper's own check (POST /gift-cards/balance, ten tries per 15 minutes)
  function balance(box, money) {
    var input = box.querySelector("[data-gcb-input]"), msg = box.querySelector("[data-gcb-msg]"), btn = box.querySelector("[data-gcb-check]");
    function say(text, ok) { msg.hidden = false; msg.className = "promo__msg " + (ok ? "text-success" : "text-error"); msg.textContent = text; }
    function check() {
      var code = input.value.trim();
      if (!code) { say("Type the code on the gift card.", false); return; }
      btn.disabled = true;
      LIVE.api("POST", "gift-cards/balance", { code: code }).then(function (r) {
        var c = r.data;
        if (!c.spendable) say(c.status === "expired" ? "This gift card has expired." : c.balance > 0 ? "This gift card can’t be used right now." : "Nothing is left on this gift card.", false);
        else say(T(money(c.balance) + " left.") + (c.expiresAt ? " " + T("Valid until") + " " + new Date(c.expiresAt.replace(" ", "T")).toLocaleDateString(window.TortaI18n && window.TortaI18n.lang === "ar" ? "ar-EG" : "en-US", { month: "short", day: "2-digit", year: "numeric" }) + "." : ""), true);
      }, function (e) {
        say(e.status === 429 ? "Too many tries. Wait a few minutes and try again." : e.message, false);
      }).then(function () { btn.disabled = false; });
    }
    btn.addEventListener("click", check);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); check(); } });
    box.hidden = false;
  }

  window.TortaLoyalty = { rate: rate, rulesText: rulesText, historyHTML: historyHTML, convert: convert, gifting: gifting, cardsHTML: cardsHTML, balance: balance };
})();
