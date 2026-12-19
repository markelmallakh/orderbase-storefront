/* =====================================================================
   torta-after.js — what a shopper does with an order after placing it
   (both designs). Loaded on my-account-order.html after assets/app.js,
   and on cart.html for a recovery email's link.

   • Get help with this order, and Ask for a refund or return: an order
     ticket in the admin's Customer Service, and its replies read back here.
     Staff decide every refund; nothing here moves money.
   • Cancel: only inside the admin's window (cancellableUntil — 10 minutes
     after placing, while Preparing). The admin cancels and refunds.
   • Download invoice: the admin's own invoice, which opens the print
     dialog, so Save as PDF is the download.
   • The rider on a map while the order is on its way, from Dispatch.
   • cart.html?ref=…: a recovery email's link refills this browser's basket
     from the admin's copy of it, and keeps feeding the same cart.

   Uses window.TortaLive (the API) and window.OB (the design's toast,
   overlays and icons). Every word is English here and swapped for Arabic
   by torta-i18n.js from shared/torta-ar.js as it appears.
   ===================================================================== */
(function () {
  "use strict";
  var LIVE = window.TortaLive;
  if (!LIVE) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function locale() { return document.documentElement.lang === "ar" ? "ar-EG" : "en-GB"; }
  function when(iso) { return new Date(iso).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  function clock(iso) { return new Date(iso).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }); }

  /* ---------------- the order page ---------------- */
  function orderPage() {
    var OB = window.OB, ref = param("id");
    if (!OB || !ref || !$("[data-o-help]")) return;
    var path = "shop/me/orders/" + encodeURIComponent(ref);
    var order = null;

    LIVE.api("GET", path).then(function (r) {
      order = r.data;
      cancelButton();
      threads();
      track();
    }, function () { /* app.js already says the order can't be found */ });

    // ---- Cancel ----
    function cancelButton() {
      var btn = $("[data-o-cancel]"), until = order.cancellableUntil && Date.parse(order.cancellableUntil);
      if (!btn) return;
      btn.hidden = !until || until <= Date.now();
      if (btn.hidden) return;
      // The window closes on its own while the page is open
      setTimeout(function () { btn.hidden = true; }, until - Date.now());
      btn.onclick = function () {
        $("[data-cancel-until]").textContent = clock(order.cancellableUntil);
        OB.openOverlay("order-cancel");
      };
    }
    var confirmBtn = $("[data-cancel-confirm]");
    if (confirmBtn) confirmBtn.addEventListener("click", function () {
      confirmBtn.disabled = true;
      LIVE.api("POST", path + "/cancel").then(function (r) {
        OB.closeOverlay();
        OB.toast(r.refunded ? "<span>Order cancelled.</span> " + OB.money(r.refunded) + " <span>is on its way back to you.</span>" : "Order cancelled");
        setTimeout(function () { location.reload(); }, 1400);
      }, function (e) {
        confirmBtn.disabled = false;
        OB.closeOverlay();
        OB.toast(esc(e.message), "error");
        $("[data-o-cancel]").hidden = true;
      });
    });

    // ---- Invoice ----
    var inv = $("[data-o-invoice]");
    if (inv) inv.addEventListener("click", function (e) {
      e.preventDefault();
      // Opened now, while the click still counts, so the browser doesn't block it
      var win = window.open("", "_blank");
      LIVE.page(path + "/invoice").then(function (html) {
        var url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
        if (win) win.location.href = url; else location.href = url;
      }, function (err) {
        if (win) win.close();
        OB.toast(esc(err.message), "error");
      });
    });

    // ---- Get help / refund or return ----
    var TOPICS = {
      help: [
        ["Something is missing", "complaint"],
        ["Something is wrong or damaged", "complaint"],
        ["It's late", "complaint"],
        ["A question about my order", "question"],
        ["Something else", "support"]
      ],
      refund: [
        ["Refund", "complaint"],
        ["Return", "complaint"],
        ["Replace an item", "complaint"]
      ]
    };
    var modal = $('[data-modal="order-help"]'), form = modal && $("form", modal), mode = "help";
    function openHelp(m) {
      mode = m;
      form.reset();
      $("[data-help-title]", modal).textContent = m === "refund" ? "Ask for a refund or return" : "Get help with this order";
      $("[data-help-sub]", modal).textContent = m === "refund" ? "Tell us what happened. Our team looks at it and replies here." : "Tell us what went wrong. Our team replies here and by email.";
      var sel = form.elements.topic;
      sel.innerHTML = TOPICS[m].map(function (t, i) { return '<option value="' + i + '">' + esc(t[0]) + "</option>"; }).join("");
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      OB.openOverlay("order-help");
    }
    var helpBtn = $("[data-o-help-open]"), refundBtn = $("[data-o-refund-open]");
    if (helpBtn) helpBtn.addEventListener("click", function () { openHelp("help"); });
    if (refundBtn) refundBtn.addEventListener("click", function () { openHelp("refund"); });
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var topic = TOPICS[mode][Number(form.elements.topic.value) || 0], send = $("button:not([data-close])", form.querySelector(".modal__foot"));
      var subject = mode === "refund" ? "Refund or return request: " + topic[0] : topic[0];
      send.disabled = true;
      LIVE.api("POST", path + "/tickets", { subject: subject, type: topic[1], message: form.elements.message.value.trim() }).then(function () {
        send.disabled = false;
        OB.closeOverlay();
        OB.toast("Sent. We'll reply here and by email.");
        threads();
      }, function (err) {
        send.disabled = false;
        OB.toast(esc(err.message), "error");
      });
    });

    var STATUS = { new: "Sent", open: "Being looked at", pending: "Being looked at", waiting_customer: "Waiting for you", resolved: "Resolved", closed: "Closed" };
    function threads() {
      var box = $("[data-o-threads]");
      if (!box) return;
      LIVE.api("GET", path + "/tickets").then(function (r) {
        box.innerHTML = r.data.map(function (t) {
          var done = t.status === "resolved" || t.status === "closed";
          return '<div class="panel__head" style="margin-top:18px"><h3>' + esc(t.subject) + '</h3><span class="pill ' + (done ? "pill--success" : "pill--brand") + '">' + esc(STATUS[t.status] || t.status) + "</span></div>" +
            t.messages.map(function (m) {
              var mine = m.authorType === "customer";
              return '<div class="tx"><span class="tx__icon ' + (mine ? "tx__icon--out" : "tx__icon--in") + '">' + OB.icon(mine ? "user" : "chat", "i-20") + '</span><div class="tx__body">' + esc(m.body) +
                "<small><span>" + (mine ? "You" : "Torta team") + "</span> · " + esc(when(m.createdAt)) + "</small></div></div>";
            }).join("");
        }).join("");
      }, function () { box.innerHTML = ""; });
    }

    // ---- The rider on the map ----
    var map = null, rider = null, timer = null;
    function track() {
      if (order.status !== "out_for_delivery" || !window.TortaMap) return;
      LIVE.api("GET", path + "/tracking").then(function (r) { paint(r.data); }, function () {});
    }
    function pin(L, name) {
      return L.divIcon({ className: "", html: '<span class="tmap__pin-head">' + OB.icon(name, "i-20") + "</span>", iconSize: [44, 44], iconAnchor: [22, 52] });
    }
    function paint(t) {
      var panel = $("[data-o-live]");
      clearTimeout(timer);
      if (!t.live) { panel.hidden = true; return; }
      panel.hidden = false;
      var eta = t.eta ? '<span>Arriving around</span> ' + esc(clock(t.eta)) : "<span>On the way to you</span>";
      var before = t.stopsBefore === 1 ? " · <span>1 drop before yours</span>" : t.stopsBefore > 1 ? " · <span>" + t.stopsBefore + " drops before yours</span>" : "";
      $("[data-o-live-info]").innerHTML = OB.icon("truck") + "<div><b>" + esc(t.rider.name) + "</b> <span>has your order</span>" + '<p class="muted" style="font-size:14px">' + eta + before + "</p></div>";
      TortaMap.leaflet().then(function (L) {
        var at = t.position || t.branch || t.destination;
        if (!map && at) {
          map = L.map($("[data-o-live-map]"), { zoomControl: false, attributionControl: true }).setView([at.lat, at.lng], 14);
          L.tileLayer(TortaMap.TILES, { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
          if (t.destination) L.marker([t.destination.lat, t.destination.lng], { icon: pin(L, "home"), interactive: false }).addTo(map);
        }
        if (map && t.position) {
          if (rider) rider.setLatLng([t.position.lat, t.position.lng]);
          else rider = L.marker([t.position.lat, t.position.lng], { icon: pin(L, "truck"), interactive: false }).addTo(map);
          var pts = [[t.position.lat, t.position.lng]];
          if (t.destination) pts.push([t.destination.lat, t.destination.lng]);
          map.fitBounds(pts, { padding: [60, 60], maxZoom: 16 });
        }
      }, function () { $("[data-o-live-map]").hidden = true; });
      // Dispatch moves the rider; read again while the order is on its way
      timer = setTimeout(function () {
        LIVE.api("GET", path + "/tracking").then(function (r) { paint(r.data); }, function () { timer = setTimeout(track, 30000); });
      }, 25000);
    }
  }

  /* ---------------- cart.html?ref= : a recovery email refills the basket ---------------- */
  function restoreCart() {
    var ref = param("ref");
    if (!ref || !/^[A-Za-z0-9-]{6,40}$/.test(ref)) return;
    var D = window.TortaData || {}, back = function () { location.replace(location.pathname); };
    LIVE.api("GET", "carts/" + encodeURIComponent(ref)).then(function (r) {
      var lines = [];
      r.data.lines.forEach(function (l) {
        var p = (D.PRODUCTS || []).filter(function (x) { return x.apiId === l.productId; })[0];
        if (!p) return;
        var i = p.sizeIds ? p.sizeIds.indexOf(l.variationId) : -1;
        var v = i >= 0 ? p.sizes[i] : p.sizes ? p.sizes[0] : undefined;
        var msg = /^Cake message: "(.*)"$/.exec(l.note || "");
        if (msg) v = (v ? v + " · " : "") + "Message: " + msg[1];
        lines.push({ id: p.id, qty: l.quantity, v: v });
      });
      try {
        localStorage.setItem("ob-torta-cart", JSON.stringify(lines));
        // The admin's cart goes on under the same reference, so ordering it closes that one
        localStorage.setItem("ob-torta-cart-ref", ref);
      } catch (e) {}
      back();
    }, function () {
      if (window.OB) window.OB.toast("That basket has already been ordered or has closed.", "error");
      history.replaceState(null, "", location.pathname);
    });
  }

  LIVE.ready(function () {
    function run() {
      if (document.body.dataset.section === "order") orderPage();
      if (document.body.dataset.page === "cart") restoreCart();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  });
})();
