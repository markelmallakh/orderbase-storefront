/* =====================================================================
   torta-slots.js — when an order can be had, and what a branch has
   Loaded after torta-live.js on checkout and cart, in both designs.

   The admin decides the times, not this page. Delivery windows come from
   public/delivery-slots: the branch that serves the pin, its opening
   hours, the brand's special days, the notice the kitchen needs and how
   many orders one window takes. Pickup times come from the branch's own
   public/branches/{id}/pickup-slots. The order is checked against the
   same rule when it is placed, so a time this page offers is a time the
   admin accepts (docs/api/storefront.md §5 in the admin repository).

   A product a branch has switched off comes from public/availability.
   The last answer is kept in this browser, so the cart can say what the
   checkout found without knowing the pin itself.

   API: window.TortaSlots {
     delivery(loc) · pickup(branchId) → Promise<{ branchId, timeZone, slotsOn, days }>
     chip(day, i, selected) · label(slot, timeZone) · when(day, slot, timeZone) · why(day) → text or HTML
     check(loc | { branchId }) → Promise<branchId> · off(cartLine) → bool
   }
   ===================================================================== */
(function () {
  "use strict";
  var LIVE = window.TortaLive;
  var OFF = "ob-torta-unavailable";

  function query(loc) {
    if (loc.branchId) return "branchId=" + loc.branchId;
    return "lat=" + loc.lat + "&lng=" + loc.lng;
  }
  function delivery(loc) {
    return LIVE.get("public/delivery-slots?" + query(loc) + "&days=7").then(function (r) { r.data.slotsOn = true; return r.data; });
  }
  function pickup(branchId) {
    return LIVE.get("public/branches/" + branchId + "/pickup-slots?days=7").then(function (r) { return r.data; });
  }

  function lang() { return window.TortaI18n && window.TortaI18n.lang === "ar" ? "ar-EG" : "en-US"; }
  // A day is the branch's local date (YYYY-MM-DD): read at noon so no time zone moves it a day
  function dayOf(date) { return new Date(date + "T12:00:00"); }
  function name(day) {
    var d = dayOf(day.date), today = new Date(); today.setHours(12, 0, 0, 0);
    var off = Math.round((d - today) / 864e5);
    return { label: off === 0 ? "Today" : off === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short" }), sub: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), off: off };
  }
  function chip(day, i, sel) {
    var n = name(day);
    return '<button type="button" class="day-chip' + (i === sel ? " is-selected" : "") + '" data-day="' + i + '">' + n.label + "<small>" + n.sub + "</small></button>";
  }
  function label(slot, timeZone) {
    var o = { hour: "numeric", minute: "2-digit", timeZone: timeZone };
    return new Date(slot.start).toLocaleTimeString(lang(), o) + " – " + new Date(slot.end).toLocaleTimeString(lang(), o);
  }
  // "Tomorrow | 2:00 PM – 4:00 PM", "Sat Jan 17 | …": the line the checkout shows once a time is picked
  function when(day, slot, timeZone) {
    var n = name(day);
    return n.label + (n.off > 1 ? " " + n.sub : "") + " | " + label(slot, timeZone);
  }
  // Why a day has nothing to offer, or what is special about it
  function why(day) {
    var s = day.specialDay;
    if (s && s.closed) return "Closed for " + s.label;
    if (day.closed) return "We’re closed this day. Choose another.";
    if (!day.slots.length) return day.full ? "Every time this day is taken. Choose another." : "No times left this day. Choose another.";
    if (s) return "Special hours for " + s.label;
    return null;
  }

  function remember(v) { try { localStorage.setItem(OFF, JSON.stringify(v)); } catch (e) {} }
  function check(loc) {
    return LIVE.get("public/availability?" + query(loc)).then(function (r) {
      remember({ branchId: r.data.branchId, off: r.data.unavailable, at: Date.now() });
      return r.data.branchId;
    }, function (e) { remember(null); throw e; });
  }
  // A cart line is off when its product (or the variation picked) is switched off at that branch
  function off(line) {
    var q = LIVE.quoteLine(line), v;
    try { v = JSON.parse(localStorage.getItem(OFF) || "null"); } catch (e) { v = null; }
    // an hour on, the branch may have switched it back on: the checkout asks again
    if (!q || !v || Date.now() - v.at > 36e5) return false;
    return v.off.some(function (u) { return u.productId === q.productId && (u.variationId == null || u.variationId === q.variationId); });
  }

  window.TortaSlots = { delivery: delivery, pickup: pickup, chip: chip, label: label, when: when, why: why, check: check, off: off };
})();
