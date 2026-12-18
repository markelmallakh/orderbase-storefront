/* =====================================================================
   torta-popup.js — the admin's popup (Banners → Popups), on both designs
   Loaded with defer on every page, after torta-live.js.

   The API gives the live popup (docs/api/storefront.md §10): its image, the
   image's alt text, a link or null, and the dates it runs between, on the
   store's clock (Africa/Cairo). When it opens and how often is the store's
   choice, since the admin keeps no rule for it. These are the rules:

   - Never while the shopper is paying or signing in: checkout, payment,
     thank-you and the sign-in pages show no popup.
   - Only inside its dates by Cairo's clock, rechecked here because the
     API's answer may be a minute old.
   - It opens after OPEN_AFTER ms on a page, and only when nothing else is
     open (the cart, the menu, the location prompt); if something is, it
     waits until that closes.
   - At most once per visit (browser session).
   - Closed (the ×, the backdrop or Escape): it stays away for
     QUIET_DAYS days. Followed (its link): it never comes back. Both are
     remembered per popup, so a new campaign is shown afresh.
   - The link: one of the store's pages opens in the same tab, a web
     address on another site in a new one, and anything else is no link.
     With no link the picture is not clickable.
   - An image that fails to load is never shown as a broken popup.
   ===================================================================== */
(function () {
  "use strict";
  if (!window.TortaLive) return;
  var OPEN_AFTER = 5000, QUIET_DAYS = 7;
  var SEEN = "ob-torta-popup-seen", DONE = "ob-torta-popup-";
  var NOT_HERE = { checkout: 1, payment: 1, thankyou: 1, auth: 1 };

  function store(kind) { try { return window[kind]; } catch (e) { return null; } }
  function get(kind, k) { var s = store(kind); try { return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function set(kind, k, v) { var s = store(kind); try { if (s) s.setItem(k, v); } catch (e) {} }

  // "2026-12-19 14:05:00" on Cairo's wall clock, comparable with the admin's dates as text
  function cairoNow() {
    try {
      return new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
        .format(new Date()).replace("T", " ");
    } catch (e) { return null; }
  }
  function running(p) {
    var now = cairoNow();
    if (!now) return true;
    return (!p.startsAt || String(p.startsAt) <= now) && (!p.endsAt || String(p.endsAt) >= now);
  }
  function keyOf(p) { return DONE + String(p.image || "").split("/").pop() + "|" + (p.startsAt || ""); }
  function wanted(p) {
    var mark = get("localStorage", keyOf(p));
    if (!mark) return true;
    if (mark === "followed") return false;
    return Date.now() - Number(mark) > QUIET_DAYS * 864e5;
  }
  function linkOf(u) {
    u = String(u || "").trim();
    if (!u) return null;
    if (/^https?:/i.test(u)) return { href: u, away: u.indexOf(location.origin + "/") !== 0 };
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || /^\/\//.test(u)) return null;
    return { href: u, away: false };
  }

  var CSS = ".tpop{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:20px;background:rgba(20,14,12,.55);opacity:0;transition:opacity .25s}" +
    ".tpop.is-open{opacity:1}" +
    ".tpop__card{position:relative;width:min(460px,100%);max-height:calc(100vh - 40px);border-radius:var(--r-lg,20px);overflow:hidden;background:var(--paper,#fff);box-shadow:var(--shadow-lg,0 30px 60px -20px rgba(0,0,0,.45));transform:translateY(12px) scale(.98);transition:transform .3s cubic-bezier(.2,.8,.2,1)}" +
    ".tpop.is-open .tpop__card{transform:none}" +
    ".tpop__card img{display:block;width:100%;height:auto;max-height:calc(100vh - 40px);object-fit:cover}" +
    ".tpop__card a{display:block}" +
    ".tpop__close{position:absolute;top:10px;inset-inline-end:10px;width:38px;height:38px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;background:rgba(255,255,255,.92);color:#1d1b26;box-shadow:0 2px 8px rgba(0,0,0,.18)}" +
    ".tpop__close:hover{background:#fff}" +
    ".tpop__close svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}" +
    "@media (prefers-reduced-motion:reduce){.tpop,.tpop__card{transition:none}}";

  function busy() {
    // Another overlay is open (cart, menu, location, a sheet) or the page has locked its scroll
    return !!document.querySelector("[data-overlay].is-open, [data-modal].is-open") || document.body.classList.contains("no-scroll");
  }

  function show(p, picture) {
    var link = linkOf(p.link), key = keyOf(p), last = document.activeElement;
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    var root = document.createElement("div");
    root.className = "tpop";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", p.text || "Offer");
    var card = document.createElement("div");
    card.className = "tpop__card";
    picture.alt = p.text || "";
    if (link) {
      var a = document.createElement("a");
      a.href = link.href;
      if (link.away) { a.target = "_blank"; a.rel = "noopener"; }
      a.appendChild(picture);
      a.addEventListener("click", function () { set("localStorage", key, "followed"); close(true); });
      card.appendChild(a);
    } else card.appendChild(picture);
    var x = document.createElement("button");
    x.type = "button";
    x.className = "tpop__close";
    x.setAttribute("aria-label", "Close");
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    card.appendChild(x);
    root.appendChild(card);
    document.body.appendChild(root);
    var closed = false;
    function close(followed) {
      if (closed) return;
      closed = true;
      if (!followed) set("localStorage", key, String(Date.now()));
      document.removeEventListener("keydown", onKey);
      root.classList.remove("is-open");
      setTimeout(function () { root.remove(); style.remove(); }, 260);
      if (last && last.focus) try { last.focus({ preventScroll: true }); } catch (e) {}
    }
    function onKey(e) {
      if (e.key === "Escape") close(false);
      if (e.key === "Tab") { e.preventDefault(); (document.activeElement === x && link ? card.querySelector("a") : x).focus(); }
    }
    x.addEventListener("click", function () { close(false); });
    root.addEventListener("click", function (e) { if (e.target === root) close(false); });
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(function () { root.classList.add("is-open"); x.focus({ preventScroll: true }); });
  }

  TortaLive.ready(function () {
    var list = (window.TortaData && window.TortaData.POPUPS) || [];
    var p = list.filter(function (x) { return x && x.image; })[0];
    if (!p || NOT_HERE[document.body.dataset.page] || get("sessionStorage", SEEN) || !running(p) || !wanted(p)) return;
    var picture = new Image();
    var loaded = new Promise(function (ok, no) { picture.onload = ok; picture.onerror = no; });
    picture.src = p.image;
    loaded.then(function () {
      var started = Date.now();
      (function attempt() {
        // Wait out the first seconds on the page, then anything else that is open
        if (Date.now() - started < OPEN_AFTER || busy()) { setTimeout(attempt, Date.now() - started < OPEN_AFTER ? OPEN_AFTER - (Date.now() - started) : 1500); return; }
        if (!running(p) || get("sessionStorage", SEEN)) return;
        set("sessionStorage", SEEN, "1");
        show(p, picture);
      })();
    }, function () { /* no picture, no popup */ });
  });
})();
