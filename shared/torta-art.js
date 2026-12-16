/* =====================================================================
   Torta — product illustration engine
   Every product photo in this demo is drawn here, as layered SVG, from a
   small spec in torta-data.js. The same file runs in the browser (Premium
   inlines the SVG so it can animate cake layers, orbit toppings and fill
   jars) and in Node (tools/build-images.js writes the files Basic uses).

   TortaArt.render(spec)              → "<svg …>" 600×600, transparent
   TortaArt.banner(opts)              → wide composition with a backdrop
   Parts carry data-part="…" so a page can animate them:
     cake:  stand · layer[data-i] · coat · crown(top, drip, tp[data-a,data-r], msg)
     jar:   jl[data-i] (one per layer) · swirl · glass
   ===================================================================== */
(function (root) {
  "use strict";

  /* ---------- tiny utils ---------- */
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hex2rgb(h) { h = h.replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgb2hex(r) { return "#" + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function shade(c, t) { return t >= 0 ? mix(c, "#ffffff", t) : mix(c, "#000000", -t); }
  function f(n) { return Math.round(n * 10) / 10; }
  var uidN = 0;

  /* A render context: unique ids, deduped gradients, seeded randomness */
  function Ctx(seed) {
    this.id = "ta" + (uidN++).toString(36) + (seed % 1296).toString(36);
    this.rnd = rng(seed);
    this.defs = [];
    this.seen = {};
  }
  Ctx.prototype.r = function (a, b) { return a + (b - a) * this.rnd(); };
  Ctx.prototype.def = function (key, make) {
    var id = this.id + "-" + key.replace(/[^a-z0-9]/gi, "");
    if (!this.seen[id]) { this.seen[id] = 1; this.defs.push(make(id)); }
    return "url(#" + id + ")";
  };
  /* sphere-ish radial: light top-left → base → dark rim */
  Ctx.prototype.ball = function (c) {
    return this.def("b" + c, function (id) {
      return '<radialGradient id="' + id + '" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="' + shade(c, 0.45) + '"/><stop offset=".45" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -0.45) + '"/></radialGradient>';
    });
  };
  /* vertical: lighter top → base */
  Ctx.prototype.vgrad = function (c, top, bot) {
    return this.def("v" + c + (top || 0) + (bot || 0), function (id) {
      return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(c, top == null ? 0.25 : top) + '"/><stop offset="1" stop-color="' + shade(c, bot == null ? -0.12 : bot) + '"/></linearGradient>';
    });
  };
  /* cylinder shading overlay (works on any band thanks to bounding-box units) */
  Ctx.prototype.cyl = function () {
    return this.def("cyl", function (id) {
      return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".1" stop-color="#000" stop-opacity=".1"/>' +
        '<stop offset=".3" stop-color="#fff" stop-opacity=".2"/><stop offset=".42" stop-color="#fff" stop-opacity=".04"/>' +
        '<stop offset=".78" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>';
    });
  };
  Ctx.prototype.topLight = function (c) {
    return this.def("t" + c, function (id) {
      return '<radialGradient id="' + id + '" cx="42%" cy="40%" r="70%"><stop offset="0" stop-color="' + shade(c, 0.2) + '"/><stop offset=".7" stop-color="' + c + '"/><stop offset="1" stop-color="' + shade(c, -0.1) + '"/></radialGradient>';
    });
  };
  Ctx.prototype.shadow = function () {
    return this.def("sh", function (id) {
      return '<radialGradient id="' + id + '"><stop offset="0" stop-color="#2B140A" stop-opacity=".32"/><stop offset=".55" stop-color="#2B140A" stop-opacity=".12"/><stop offset="1" stop-color="#2B140A" stop-opacity="0"/></radialGradient>';
    });
  };
  function ground(C, cx, cy, rx, ry) { return '<ellipse data-part="shadow" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + C.shadow() + '"/>'; }

  /* ---------- cylinder geometry ---------- */
  function arcY(cx, rx, ry, y0, x) { var u = (x - cx) / rx; return y0 + ry * Math.sqrt(Math.max(0, 1 - u * u)); }
  /* a band of a cylinder between two depths (front half only) */
  function band(cx, rx, ry, y0, y1) {
    var L = f(cx - rx), R = f(cx + rx);
    return "M" + L + "," + f(y0) + " A" + f(rx) + "," + f(ry) + " 0 0 0 " + R + "," + f(y0) + " L" + R + "," + f(y1) + " A" + f(rx) + "," + f(ry) + " 0 0 1 " + L + "," + f(y1) + " Z";
  }
  function ell(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + fill + '"' + (extra || "") + "/>"; }

  /* dots scattered inside a band (pores, crumbs, seeds) */
  function bandDots(C, cx, rx, ry, y0, y1, n, color, rmin, rmax, op) {
    var s = "";
    for (var i = 0; i < n; i++) {
      var x = C.r(cx - rx + 8, cx + rx - 8), a = arcY(cx, rx, ry, y0, x) + 4, b = arcY(cx, rx, ry, y1, x) - 4;
      if (b <= a) continue;
      var y = C.r(a, b), r = C.r(rmin, rmax);
      s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(r) + '" ry="' + f(r * C.r(0.6, 1)) + '" fill="' + color + '" opacity="' + (op || 0.45) + '"/>';
    }
    return s;
  }
  /* dots scattered on an elliptical surface */
  function surfDots(C, cx, cy, rx, ry, n, colors, rmin, rmax, shape) {
    var s = "";
    for (var i = 0; i < n; i++) {
      var a = C.r(0, Math.PI * 2), d = Math.sqrt(C.rnd()) * 0.92, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, r = C.r(rmin, rmax), c = colors[i % colors.length];
      if (shape === "flake") {
        s += '<path d="M' + f(x - r) + "," + f(y) + " L" + f(x - r * 0.2) + "," + f(y - r * 0.7) + " L" + f(x + r) + "," + f(y - r * 0.2) + " L" + f(x + r * 0.3) + "," + f(y + r * 0.6) + 'Z" fill="' + c + '"/>';
      } else if (shape === "rod") {
        var ang = C.r(0, 180);
        s += '<rect x="' + f(x - r) + '" y="' + f(y - 1.6) + '" width="' + f(r * 2) + '" height="3.2" rx="1.6" fill="' + c + '" transform="rotate(' + f(ang) + " " + f(x) + " " + f(y) + ')"/>';
      } else {
        s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(r) + '" ry="' + f(r * 0.7) + '" fill="' + c + '"/>';
      }
    }
    return s;
  }

  /* ---------- toppings (origin = contact point, drawn upwards) ---------- */
  function lobed(cx, cy, R, lobes, inner) {
    var pts = [], n = lobes * 2;
    for (var i = 0; i <= n; i++) { var a = (i / n) * Math.PI * 2, r = i % 2 ? R * inner : R; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    var d = "M" + f(pts[0][0]) + "," + f(pts[0][1]);
    for (var j = 1; j < pts.length; j += 2) d += " Q" + f(pts[j][0] + (pts[j][0] - cx) * 0.6) + "," + f(pts[j][1] + (pts[j][1] - cy) * 0.6) + " " + f(pts[j + 1] ? pts[j + 1][0] : pts[0][0]) + "," + f(pts[j + 1] ? pts[j + 1][1] : pts[0][1]);
    return d + "Z";
  }
  var TOP = {
    cherry: function (C, c) {
      c = c || "#B0132C";
      return '<path d="M0,-28 C3,-46 12,-58 24,-66" stroke="#5A3A1C" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="0" cy="-16" r="17" fill="' + C.ball(c) + '"/><ellipse cx="-6" cy="-23" rx="5.5" ry="3.6" fill="#fff" opacity=".6" transform="rotate(-30 -6 -23)"/>';
    },
    raspberry: function (C, c) {
      c = c || "#C22A3A";
      var s = '<ellipse cx="0" cy="-17" rx="15" ry="17.5" fill="' + shade(c, -0.35) + '"/>';
      for (var row = -3; row <= 3; row++) for (var col = -2; col <= 2; col++) {
        var x = col * 7.2 + (row % 2 ? 3.6 : 0), y = -17 + row * 5.6;
        if ((x / 15) * (x / 15) + ((y + 17) / 17.5) * ((y + 17) / 17.5) > 0.92) continue;
        s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4.6" fill="' + (row < 0 ? shade(c, 0.12) : c) + '"/><circle cx="' + f(x - 1.4) + '" cy="' + f(y - 1.6) + '" r="1.5" fill="#fff" opacity=".5"/>';
      }
      return s;
    },
    strawberry: function (C, c) {
      c = c || "#D8283A";
      var s = '<path d="M0,-2 C-17,-8 -23,-31 -14,-42 C-8,-49 8,-49 14,-42 C23,-31 17,-8 0,-2Z" fill="' + C.ball(c) + '"/>';
      var seeds = [[-8, -32], [0, -36], [8, -31], [-10, -22], [-2, -25], [7, -21], [-4, -14], [4, -12], [0, -7]];
      seeds.forEach(function (p) { s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="1.3" ry="2" fill="#F4D35E"/>'; });
      return s + '<path d="M0,-44 L-12,-50 L-4,-47 L-6,-56 L0,-48 L6,-56 L4,-47 L12,-50Z" fill="#3E8A3A"/>';
    },
    blueberry: function (C) {
      return '<circle cx="0" cy="-9" r="9.5" fill="' + C.ball("#34407A") + '"/><circle cx="0" cy="-9" r="9.5" fill="#B9C3E6" opacity=".18"/><path d="M-3,-17 L0,-15 L3,-17 L2,-14 L-2,-14Z" fill="#1A1F3D"/>';
    },
    rosette: function (C, c) {
      c = c || "#F7EBDD";
      var g = C.vgrad(c, 0.35, -0.12), dk = shade(c, -0.18);
      return '<g transform="scale(1,.72)">' +
        '<path d="' + lobed(0, -14, 25, 7, 0.8) + '" fill="' + g + '" stroke="' + dk + '" stroke-opacity=".35"/>' +
        '<path d="' + lobed(0, -30, 18, 6, 0.78) + '" fill="' + g + '" stroke="' + dk + '" stroke-opacity=".35" transform="rotate(20 0 -30)"/>' +
        '<path d="' + lobed(0, -44, 11, 5, 0.75) + '" fill="' + g + '" stroke="' + dk + '" stroke-opacity=".35"/>' +
        '<path d="M-6,-50 Q0,-66 5,-50Z" fill="' + g + '"/></g>' +
        '<ellipse cx="-6" cy="-30" rx="4" ry="2.4" fill="#fff" opacity=".5"/>';
    },
    meringue: function (C, c) {
      c = c || "#FBF3E4";
      return '<path d="M-18,0 C-20,-14 -6,-22 -4,-34 C-2,-44 2,-50 4,-58 C6,-44 18,-34 18,-16 C18,-6 10,0 0,1Z" fill="' + C.vgrad("#C98A4A", 0.1, 0.75) + '"/>' +
        '<path d="M-14,-4 C-14,-14 -2,-20 0,-30 C4,-20 14,-14 14,-6Z" fill="' + c + '" opacity=".85"/>';
    },
    shard: function (C, c) {
      c = c || "#3A1D12";
      return '<path d="M-15,0 L-19,-44 L-3,-66 L17,-40 L12,0Z" fill="' + C.vgrad(c, 0.18, -0.2) + '"/><path d="M-19,-44 L-3,-66 L-1,-58 L-15,-40Z" fill="#fff" opacity=".22"/>';
    },
    macaron: function (C, c) {
      c = c || "#E9A6B8";
      return '<g transform="rotate(-14)"><path d="M-21,-20 C-21,-40 21,-40 21,-20Z" fill="' + C.vgrad(c, 0.25, -0.05) + '"/>' +
        '<path d="M-21,-20 L21,-20 L20,-15 L-20,-15Z" fill="' + shade(c, -0.12) + '"/>' +
        '<rect x="-18" y="-15" width="36" height="6" rx="2" fill="#FFF4E6"/>' +
        '<path d="M-20,-9 L20,-9 L21,-3 C21,1 -21,1 -21,-3Z" fill="' + shade(c, -0.06) + '"/>' +
        '<ellipse cx="-8" cy="-31" rx="6" ry="2.5" fill="#fff" opacity=".45"/></g>';
    },
    lotus: function (C) {
      var s = '<g transform="rotate(-9)"><rect x="-24" y="-40" width="48" height="36" rx="5" fill="' + C.vgrad("#B9662C", 0.15, -0.15) + '"/>' +
        '<rect x="-19" y="-35" width="38" height="26" rx="3" fill="none" stroke="#8E4A1C" stroke-width="1.6" stroke-dasharray="2 3"/>';
      for (var i = 0; i < 3; i++) s += '<path d="M' + (-12 + i * 12) + ',-28 l3,-3 l3,3 l-3,3Z" fill="#8E4A1C" opacity=".8"/>';
      return s + '<rect x="-24" y="-40" width="48" height="5" rx="2" fill="#fff" opacity=".18"/></g>';
    },
    mango: function (C) {
      return '<path d="M-10,-6 L0,-12 L10,-6 L0,0Z" fill="#FFC23D"/><path d="M-10,-6 L0,0 L0,-14 L-10,-20Z" transform="translate(0,6)" fill="#F29A1F"/><path d="M10,-6 L0,0 L0,-14 L10,-20Z" transform="translate(0,6)" fill="#F7AE2C"/>' +
        '<path d="M-10,-14 L0,-20 L10,-14 L0,-8Z" fill="#FFD56B"/>';
    },
    leaf: function (C) {
      return '<path d="M0,0 C-14,-6 -14,-26 2,-36 C14,-24 12,-6 0,0Z" fill="' + C.vgrad("#4C9A4A", 0.2, -0.2) + '"/><path d="M0,-2 Q0,-18 2,-33" stroke="#2E6B2E" stroke-width="1.4" fill="none"/>';
    },
    truffle: function (C, c) {
      c = c || "#5B2E16";
      return '<circle cx="0" cy="-15" r="15" fill="' + C.ball(c) + '"/>' +
        '<circle cx="-5" cy="-20" r="2" fill="#C9A36A"/><circle cx="4" cy="-23" r="1.6" fill="#C9A36A"/><circle cx="6" cy="-13" r="1.8" fill="#C9A36A"/><circle cx="-2" cy="-10" r="1.5" fill="#C9A36A"/>';
    },
    pistachio: function (C) {
      return '<ellipse cx="0" cy="-7" rx="12" ry="7" fill="' + C.ball("#8DB255") + '" transform="rotate(-20 0 -7)"/><path d="M-9,-9 Q0,-15 9,-6" stroke="#A9744C" stroke-width="2.2" fill="none" opacity=".7"/>';
    },
    lemon: function (C) {
      var s = '<g transform="scale(1,.42)"><circle cx="0" cy="-30" r="22" fill="#F2C21B"/><circle cx="0" cy="-30" r="18" fill="#FCEB8A"/>';
      for (var i = 0; i < 8; i++) { var a = (i / 8) * Math.PI * 2; s += '<line x1="0" y1="-30" x2="' + f(Math.cos(a) * 17) + '" y2="' + f(-30 + Math.sin(a) * 17) + '" stroke="#F2D24C" stroke-width="1.6"/>'; }
      return s + "</g>";
    },
    candle: function (C, c) {
      c = c || "#F1C6CF";
      return '<rect x="-4" y="-58" width="8" height="58" rx="2" fill="' + C.vgrad(c, 0.3, -0.1) + '"/><path d="M-4,-50 L4,-44 M-4,-38 L4,-32 M-4,-26 L4,-20" stroke="#fff" stroke-width="2" opacity=".7"/>' +
        '<path d="M0,-62 C-6,-70 -2,-80 0,-86 C2,-80 6,-70 0,-62Z" fill="#FFB52E"/><path d="M0,-64 C-2,-69 -1,-74 0,-77 C1,-74 2,-69 0,-64Z" fill="#FFF2B8"/>';
    },
    gold: function (C) {
      return '<path d="M-9,-2 L-3,-14 L8,-10 L5,0Z" fill="' + C.vgrad("#D9B25B", 0.4, -0.2) + '"/>';
    },
    ganacheDrop: function (C, c) {
      c = c || "#3A1D12";
      return '<path d="M-14,0 C-16,-12 -6,-16 0,-24 C6,-16 16,-12 14,0Z" fill="' + C.vgrad(c, 0.15, -0.1) + '"/><ellipse cx="-4" cy="-14" rx="3" ry="2" fill="#fff" opacity=".35"/>';
    }
  };
  function topping(C, t) { var fn = TOP[t.t] || TOP.rosette; return fn(C, t.c); }

  /* ================================================================
     CAKE
     ================================================================ */
  var STANDS = { porcelain: "#F3EEE8", gold: "#C9A36A", slate: "#3B3330", wood: "#A8774A", blush: "#EBC9C3" };
  function cake(C, s) {
    var cx = 300, rx = 172 * (s.w || 1), ry = rx * 0.3, H = s.h || 178, ty = s.ty || 238, by = ty + H, out = [];
    var standC = s.stand === false ? null : (STANDS[s.stand] || s.stand || STANDS.porcelain);
    var plateY = by + 2, prx = rx + 40, pry = prx * 0.3;
    out.push(ground(C, cx, standC ? 560 : by + ry + 8, standC ? 190 : rx + 40, standC ? 26 : 30));
    if (standC) {
      var st = C.vgrad(standC, 0.25, -0.2);
      out.push('<g data-part="stand">' +
        ell(cx, 548, 112, 22, shade(standC, -0.2)) + ell(cx, 542, 112, 22, st) +
        '<path d="M' + (cx - 30) + "," + (plateY + pry) + " C" + (cx - 26) + "," + (plateY + pry + 30) + " " + (cx - 64) + ",522 " + (cx - 78) + ",540 L" + (cx + 78) + ",540 C" + (cx + 64) + ",522 " + (cx + 26) + "," + (plateY + pry + 30) + " " + (cx + 30) + "," + (plateY + pry) + 'Z" fill="' + st + '"/>' +
        '<path d="M' + (cx - 30) + "," + (plateY + pry) + " C" + (cx - 26) + "," + (plateY + pry + 30) + " " + (cx - 64) + ",522 " + (cx - 78) + ",540 L" + (cx + 78) + ",540 C" + (cx + 64) + ",522 " + (cx + 26) + "," + (plateY + pry + 30) + " " + (cx + 30) + "," + (plateY + pry) + 'Z" fill="' + C.cyl() + '"/>' +
        '<path d="' + band(cx, prx, pry, plateY, plateY + 13) + '" fill="' + shade(standC, -0.08) + '"/><path d="' + band(cx, prx, pry, plateY, plateY + 13) + '" fill="' + C.cyl() + '"/>' +
        ell(cx, plateY, prx, pry, C.topLight(standC)) + ell(cx, plateY, prx - 12, pry - 4, "none", ' stroke="#fff" stroke-opacity=".35" stroke-width="2"') + "</g>");
    }
    /* layers, bottom first: each is a full disc so the cake can be exploded */
    var L = s.layers || [{ c: "#7B3F22", h: 1, t: "sponge" }], tot = 0;
    L.forEach(function (l) { tot += l.h || 1; });
    var y = by, discs = [];
    for (var i = L.length - 1; i >= 0; i--) {
      var l = L[i], h = (H * (l.h || 1)) / tot, y0 = y - h, g = "";
      g += '<path d="' + band(cx, rx, ry, y0, y) + '" fill="' + l.c + '"/>';
      if (l.t === "sponge") g += bandDots(C, cx, rx, ry, y0, y, Math.round(h * 1.6), shade(l.c, -0.35), 1.2, 2.8, 0.5) + bandDots(C, cx, rx, ry, y0, y, Math.round(h * 0.5), shade(l.c, 0.25), 1, 2, 0.4);
      else if (l.t === "cream") g += '<path d="' + band(cx, rx, ry, y0, y0 + 3) + '" fill="#fff" opacity=".35"/>';
      else if (l.t === "jam") g += '<path d="' + band(cx, rx, ry, y0 + 1, y0 + 4) + '" fill="#fff" opacity=".3"/>' + bandDots(C, cx, rx, ry, y0, y, Math.round(h), shade(l.c, -0.3), 1.5, 3.5, 0.6);
      else if (l.t === "crunch") g += bandDots(C, cx, rx, ry, y0, y, Math.round(h * 2.4), shade(l.c, 0.3), 1.2, 2.6, 0.75) + bandDots(C, cx, rx, ry, y0, y, Math.round(h), shade(l.c, -0.3), 1, 2, 0.6);
      else if (l.t === "fruit") g += bandDots(C, cx, rx, ry, y0, y, Math.round(h * 0.8), l.fc || "#E8455A", 3, 6, 0.9);
      g += '<path d="' + band(cx, rx, ry, y0, y) + '" fill="' + C.cyl() + '"/>';
      g += ell(cx, y0, rx, ry, C.topLight(shade(l.c, 0.05)));
      discs.unshift('<g data-part="layer" data-i="' + i + '" data-name="' + (l.name || "") + '" data-y0="' + f(y0) + '" data-y1="' + f(y) + '">' + g + "</g>");
      y = y0;
    }
    // bottom-most disc must be drawn first
    for (var k = discs.length - 1; k >= 0; k--) out.push(discs[k]);

    /* coat (frosting around the outside) */
    var coatC = s.coat;
    if (coatC) {
      var cg = '<path d="' + band(cx, rx + 2, (rx + 2) * 0.3, ty, by) + '" fill="' + coatC + '"' + (s.style === "semi" ? ' opacity=".32"' : "") + "/>";
      if (s.style === "semi") for (var sct = 0; sct < 5; sct++) { var yy = C.r(ty + 20, by - 10); cg += '<path d="' + band(cx, rx + 2, (rx + 2) * 0.3, yy, yy + C.r(3, 8)) + '" fill="' + coatC + '" opacity=".4"/>'; }
      else for (var ln = 1; ln < 6; ln++) { var yl = ty + (H * ln) / 6; cg += '<path d="M' + (cx - rx) + "," + f(yl) + " A" + f(rx) + "," + f(ry) + " 0 0 0 " + (cx + rx) + "," + f(yl) + '" stroke="#fff" stroke-opacity=".12" stroke-width="2" fill="none"/>'; }
      if (s.sideCrumbs) {
        var sc = "";
        for (var d = 0; d < 260; d++) { var x = C.r(cx - rx + 4, cx + rx - 4), yb = arcY(cx, rx, ry, by, x), yv = yb - Math.pow(C.rnd(), 1.8) * H * 0.55; sc += '<ellipse cx="' + f(x) + '" cy="' + f(yv) + '" rx="' + f(C.r(1.4, 3.4)) + '" ry="' + f(C.r(1, 2.4)) + '" fill="' + s.sideCrumbs[d % s.sideCrumbs.length] + '"/>'; }
        cg += sc;
      }
      cg += '<path d="' + band(cx, rx + 2, (rx + 2) * 0.3, ty, by) + '" fill="' + C.cyl() + '"/>';
      if (s.beads) { for (var bi = 0; bi <= 22; bi++) { var th = Math.PI - (bi / 22) * Math.PI, bx = cx + Math.cos(th) * (rx + 2), byy = by + Math.sin(th) * ry; cg += '<circle cx="' + f(bx) + '" cy="' + f(byy - 4) + '" r="7.5" fill="' + C.ball(s.beads) + '"/>'; } }
      out.push('<g data-part="coat">' + cg + "</g>");
    }

    /* crown: top face + drip + toppings + message, moves as one when exploded */
    var crown = "";
    var topC = s.top || coatC || L[0].c;
    if (s.drip) {
      var dr = s.drip, pts = [], N = 180, drips = [], nd = s.dripN || 12;
      for (var j = 0; j < nd; j++) {
        var long = C.rnd() < 0.5;
        drips.push({ x: cx - rx + 14 + ((j + C.r(0.15, 0.85)) / nd) * (rx * 2 - 28), L: long ? C.r(50, 96) : C.r(20, 44), w: C.r(8, 13) });
      }
      function off(x) {
        var d = 11;
        drips.forEach(function (q) {
          var u = Math.abs(x - q.x) / q.w, v;
          if (u < 1) v = q.L - q.w + q.w * Math.sqrt(1 - u * u);
          else if (u < 1.6) { var t = (u - 1) / 0.6; t = t * t * (3 - 2 * t); v = 11 + (q.L - q.w - 11) * (1 - t); }
          else v = 0;
          if (v > d) d = v;
        });
        return d;
      }
      for (var p = 0; p <= N; p++) { var th2 = Math.PI - (p / N) * Math.PI, xx = cx + Math.cos(th2) * (rx + 2.5), yy2 = ty + Math.sin(th2) * (ry + 0.8); pts.push([xx, yy2]); }
      var dp = "M" + f(pts[0][0]) + "," + f(pts[0][1] - 2);
      pts.forEach(function (q) { dp += " L" + f(q[0]) + "," + f(q[1] - 2); });
      for (var q2 = pts.length - 1; q2 >= 0; q2--) dp += " L" + f(pts[q2][0]) + "," + f(pts[q2][1] + off(pts[q2][0]));
      dp += "Z";
      var hl = "";
      drips.forEach(function (q) { if (q.L > 40) { var yb2 = arcY(cx, rx, ry, ty, q.x) + q.L - q.w * 0.9; hl += '<ellipse cx="' + f(q.x - q.w * 0.3) + '" cy="' + f(yb2) + '" rx="' + f(q.w * 0.22) + '" ry="' + f(q.w * 0.5) + '" fill="#fff" opacity=".4"/>'; } });
      crown += '<g data-part="drip"><path d="' + dp + '" fill="' + dr + '"/><path d="' + dp + '" fill="' + C.cyl() + '" opacity=".8"/>' + hl + "</g>";
      topC = s.top || dr;
    }
    crown += '<g data-part="top">' + ell(cx, ty, rx + 2.5, ry + 0.8, C.topLight(topC)) +
      ell(cx - rx * 0.25, ty - ry * 0.35, rx * 0.42, ry * 0.22, "#fff", ' opacity="' + (s.drip ? 0.2 : 0.12) + '"') + "</g>";
    if (s.drizzle) {
      var dz = "M" + (cx - rx * 0.75) + "," + (ty - ry * 0.5);
      for (var z = 0; z < 9; z++) dz += " L" + f(cx - rx * 0.75 + (z + 1) * (rx * 1.5 / 9)) + "," + f(ty + (z % 2 ? -ry * 0.55 : ry * 0.55));
      crown += '<path d="' + dz + '" stroke="' + s.drizzle + '" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>';
    }
    (s.scatter || []).forEach(function (sc2) { crown += surfDots(C, cx, ty, rx * 0.94, ry * 0.92, sc2.n || 80, sc2.c, sc2.min || 1.4, sc2.max || 3.4, sc2.shape); });
    crown += '<g data-part="msg" transform="translate(' + cx + "," + (ty + 2) + ') scale(1,.34)"></g>';
    /* toppings around a ring; data-a/data-r let a page orbit them */
    var tps = [];
    (s.toppings || []).forEach(function (t) {
      var n = t.n || 8, a0 = t.a0 == null ? C.r(0, 1) : t.a0, r = t.r == null ? 0.78 : t.r;
      for (var m = 0; m < n; m++) {
        var a = a0 + (m / n) * Math.PI * 2;
        tps.push({ a: a, r: r, t: t, sc: t.s || 1 });
      }
      if (t.center) tps.push({ a: Math.PI / 2, r: 0, t: { t: t.center, c: t.cc }, sc: t.cs || 1.3 });
    });
    tps.sort(function (A, B) { return Math.sin(A.a) * A.r - Math.sin(B.a) * B.r; });
    tps.forEach(function (o) {
      var x = cx + Math.cos(o.a) * rx * o.r, yv = ty + Math.sin(o.a) * ry * o.r, sc3 = o.sc * (0.9 + 0.1 * Math.sin(o.a) * o.r);
      crown += '<g data-part="tp" data-a="' + f(o.a * 1000) / 1000 + '" data-r="' + o.r + '" data-s="' + o.sc + '" transform="translate(' + f(x) + "," + f(yv) + ") scale(" + f(sc3 * 100) / 100 + ')">' + topping(C, o.t) + "</g>";
    });
    out.push('<g data-part="crown" data-cx="' + cx + '" data-ty="' + ty + '" data-rx="' + f(rx) + '" data-ry="' + f(ry) + '">' + crown + "</g>");
    return out.join("");
  }

  /* ================================================================
     JAR
     ================================================================ */
  function jar(C, s) {
    var x0 = 188, x1 = 412, top = 136, bot = 506, rad = 44, ix0 = x0 + 9, ix1 = x1 - 9, ibot = bot - 9, fill = s.fill || 196, out = [];
    var inner = "M" + ix0 + "," + (top + 22) + " L" + ix0 + "," + (ibot - rad + 9) + " Q" + ix0 + "," + ibot + " " + (ix0 + rad - 9) + "," + ibot + " L" + (ix1 - rad + 9) + "," + ibot + " Q" + ix1 + "," + ibot + " " + ix1 + "," + (ibot - rad + 9) + " L" + ix1 + "," + (top + 22) + "Z";
    var outer = "M" + x0 + "," + (top + 14) + " L" + x0 + "," + (bot - rad) + " Q" + x0 + "," + bot + " " + (x0 + rad) + "," + bot + " L" + (x1 - rad) + "," + bot + " Q" + x1 + "," + bot + " " + x1 + "," + (bot - rad) + " L" + x1 + "," + (top + 14) + "Z";
    var clip = C.def("jc", function (id) { return '<clipPath id="' + id + '"><path d="' + inner + '"/></clipPath>'; });
    out.push(ground(C, 300, bot + 8, 170, 22));
    out.push('<path d="' + outer + '" fill="#fff" opacity=".28"/>');
    /* layers bottom→top, each its own band between two wavy edges */
    var L = s.layers, tot = 0; L.forEach(function (l) { tot += l.h || 1; });
    var avail = ibot - fill, edges = [], y = ibot + 20;
    var phases = L.map(function () { return C.r(0, 6.28); });
    function wave(i, yy, x) { return yy + Math.sin(x / 26 + phases[i]) * 4.5 + Math.sin(x / 11 + phases[i] * 2) * 1.6; }
    var yy0 = ibot;
    var tops = [];
    for (var i = 0; i < L.length; i++) { yy0 -= (avail * (L[i].h || 1)) / tot; tops.push(yy0); }
    var layersSvg = "";
    for (var j = 0; j < L.length; j++) {
      var l = L[j], yt = tops[j], ybPrev = j === 0 ? ibot + 30 : null, d = "M" + ix0 + "," + f(wave(j, yt, ix0));
      for (var x = ix0; x <= ix1; x += 6) d += " L" + x + "," + f(wave(j, yt, x));
      if (j === 0) d += " L" + ix1 + "," + (ibot + 30) + " L" + ix0 + "," + (ibot + 30) + "Z";
      else { for (var x2 = ix1; x2 >= ix0; x2 -= 6) d += " L" + x2 + "," + f(wave(j - 1, tops[j - 1], x2) + 1); d += "Z"; }
      var ybot = j === 0 ? ibot : tops[j - 1], g = '<path d="' + d + '" fill="' + C.vgrad(l.c, 0.08, -0.08) + '"/>', hh = ybot - yt;
      function dots(n, col, rmin, rmax, op, shape) {
        var s2 = "";
        for (var k = 0; k < n; k++) {
          var xx = C.r(ix0 + 4, ix1 - 4), yv = C.r(yt + 7, ybot - 5), r = C.r(rmin, rmax);
          if (shape === "chunk") s2 += '<rect x="' + f(xx - r) + '" y="' + f(yv - r * 0.7) + '" width="' + f(r * 2) + '" height="' + f(r * 1.4) + '" rx="' + f(r * 0.4) + '" fill="' + col + '" opacity="' + op + '" transform="rotate(' + f(C.r(-30, 30)) + " " + f(xx) + " " + f(yv) + ')"/>';
          else s2 += '<ellipse cx="' + f(xx) + '" cy="' + f(yv) + '" rx="' + f(r) + '" ry="' + f(r * 0.75) + '" fill="' + col + '" opacity="' + op + '"/>';
        }
        return s2;
      }
      if (l.t === "crumb") g += dots(Math.round(hh * 7), shade(l.c, -0.3), 1.2, 3, 0.6) + dots(Math.round(hh * 4), shade(l.c, 0.3), 1, 2.4, 0.6);
      else if (l.t === "sponge") g += dots(Math.round(hh * 3), shade(l.c, -0.3), 1.5, 3.2, 0.45);
      else if (l.t === "fruit") g += dots(Math.round(hh * 0.9), l.fc || "#E14B5A", 4, 8, 0.95, "chunk");
      else if (l.t === "chunk") g += dots(Math.round(hh * 0.8), l.fc || shade(l.c, -0.25), 5, 10, 0.9, "chunk");
      else if (l.t === "mousse") g += dots(Math.round(hh * 1.2), "#fff", 1, 2.2, 0.25);
      if (l.t === "sauce" || l.t === "jelly") g += '<path d="M' + (ix0 + 6) + "," + f(yt + 6) + " L" + (ix1 - 30) + "," + f(yt + 6) + '" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/>';
      layersSvg += '<g data-part="jl" data-i="' + j + '" data-name="' + (l.name || "") + '" data-y0="' + f(yt) + '" data-y1="' + f(ybot) + '" clip-path="' + clip + '"><g class="jlc">' + g + "</g></g>";
    }
    out.push('<g data-part="jls">' + layersSvg + "</g>");
    /* spoon behind the swirl */
    if (s.spoon) out.push('<g data-part="spoon"><rect x="356" y="30" width="14" height="210" rx="7" fill="' + C.vgrad(s.spoon, 0.35, -0.2) + '" transform="rotate(18 363 135)"/></g>');
    /* swirl + toppings above the contents */
    var sw = "", topY = tops[tops.length - 1] + 2;
    if (s.swirl) sw += '<g transform="translate(300,' + f(topY) + ') scale(2.6)">' + TOP.rosette(C, s.swirl) + "</g>";
    (s.toppings || []).forEach(function (t, k) {
      var pos = t.pos || [[300, topY - (s.swirl ? 100 : 6)]];
      pos.forEach(function (p) { sw += '<g transform="translate(' + p[0] + "," + p[1] + ") scale(" + (t.s || 1.25) + ')">' + topping(C, t) + "</g>"; });
    });
    if (s.scatter) sw += surfDots(C, 300, topY + 4, 100, 10, s.scatter.n || 40, s.scatter.c, 1.4, 3, s.scatter.shape);
    out.push('<g data-part="swirl">' + sw + "</g>");
    /* glass */
    var gl = '<path d="' + outer + '" fill="none" stroke="#6E5A4C" stroke-opacity=".32" stroke-width="2.5"/>' +
      '<path d="' + inner + '" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>' +
      '<rect x="' + (x0 + 14) + '" y="' + (top + 40) + '" width="13" height="' + (bot - top - 110) + '" rx="6.5" fill="#fff" opacity=".55"/>' +
      '<rect x="' + (x0 + 33) + '" y="' + (top + 52) + '" width="4" height="' + (bot - top - 190) + '" rx="2" fill="#fff" opacity=".45"/>' +
      '<rect x="' + (x1 - 22) + '" y="' + (top + 46) + '" width="7" height="' + (bot - top - 130) + '" rx="3.5" fill="#fff" opacity=".22"/>' +
      '<path d="M' + (x0 + rad) + "," + (bot - 4) + " L" + (x1 - rad) + "," + (bot - 4) + '" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="' + (x0 - 6) + '" y="' + top + '" width="' + (x1 - x0 + 12) + '" height="20" rx="9" fill="#fff" fill-opacity=".35" stroke="#6E5A4C" stroke-opacity=".32" stroke-width="2"/>' +
      '<rect x="' + (x0 + 2) + '" y="' + (top + 4) + '" width="' + (x1 - x0 - 30) + '" height="4" rx="2" fill="#fff" opacity=".7"/>';
    if (s.ribbon) {
      gl += '<rect x="' + (x0 - 1) + '" y="' + (top + 22) + '" width="' + (x1 - x0 + 2) + '" height="13" fill="' + s.ribbon + '"/><rect x="' + (x0 - 1) + '" y="' + (top + 22) + '" width="' + (x1 - x0 + 2) + '" height="4" fill="#fff" opacity=".2"/>' +
        '<g transform="translate(' + (x1 - 10) + "," + (top + 34) + ') rotate(-8)"><path d="M0,0 L-6,44" stroke="#8B6B4A" stroke-width="1.5"/><rect x="-30" y="40" width="54" height="34" rx="4" fill="#E9D3B4" stroke="#B48A5E" stroke-width="1"/><circle cx="-24" cy="57" r="2.6" fill="#B48A5E"/>' +
        '<text x="0" y="62" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="13" fill="#512610">Torta</text></g>';
    }
    out.push('<g data-part="glass">' + gl + "</g>");
    return out.join("");
  }

  /* ================================================================
     COOKIES
     ================================================================ */
  function noisyCircle(C, R, amp, n) {
    var d = "", ph = C.r(0, 6), ph2 = C.r(0, 6);
    for (var i = 0; i <= n; i++) { var a = (i / n) * Math.PI * 2, r = R * (1 + amp * Math.sin(a * 5 + ph) * 0.6 + amp * Math.sin(a * 9 + ph2) * 0.4); d += (i ? " L" : "M") + f(Math.cos(a) * r) + "," + f(Math.sin(a) * r); }
    return d + "Z";
  }
  function scallop(R, n, depth) {
    var d = "";
    for (var i = 0; i < n; i++) {
      var a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      if (!i) d += "M" + f(Math.cos(a0) * R) + "," + f(Math.sin(a0) * R);
      d += " Q" + f(Math.cos(am) * (R + depth)) + "," + f(Math.sin(am) * (R + depth)) + " " + f(Math.cos(a1) * R) + "," + f(Math.sin(a1) * R);
    }
    return d + "Z";
  }
  function cookieFace(C, s, R) {
    var st = s.style || "chip", dough = s.dough || "#C88B4A", g = "", rg = C.def("cf" + dough, function (id) { return '<radialGradient id="' + id + '" cx="45%" cy="42%" r="62%"><stop offset="0" stop-color="' + shade(dough, 0.22) + '"/><stop offset=".75" stop-color="' + dough + '"/><stop offset="1" stop-color="' + shade(dough, -0.3) + '"/></radialGradient>'; });
    if (st === "chip" || st === "double") {
      g += '<path d="' + noisyCircle(C, R, 0.05, 72) + '" fill="' + rg + '"/>';
      for (var k = 0; k < 5; k++) { var a = C.r(0, 6.28), r = C.r(0.2, 0.75) * R; g += '<path d="M' + f(Math.cos(a) * r) + "," + f(Math.sin(a) * r) + " q" + f(C.r(-14, 14)) + "," + f(C.r(-6, 6)) + " " + f(C.r(-24, 24)) + "," + f(C.r(-10, 10)) + '" stroke="' + shade(dough, -0.3) + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".6"/>'; }
      var chips = s.chips || ["#3A1D12"];
      for (var c = 0; c < 13; c++) { var a2 = C.r(0, 6.28), r2 = Math.sqrt(C.rnd()) * R * 0.82, cx = Math.cos(a2) * r2, cy = Math.sin(a2) * r2, cs = C.r(7, 13), col = chips[c % chips.length]; g += '<path d="' + noisyCircle(C, cs, 0.18, 14) + '" transform="translate(' + f(cx) + "," + f(cy) + ')" fill="' + C.ball(col) + '"/>'; }
      if (s.salt) g += surfDots(C, 0, 0, R * 0.8, R * 0.8, 14, ["#FFFFFF"], 1.5, 3, "flake");
    } else if (st === "sable" || st === "linzer") {
      g += '<path d="' + scallop(R * 0.93, 16, R * 0.12) + '" fill="' + rg + '"/>';
      if (st === "linzer") {
        g += '<path d="' + scallop(R * 0.93, 16, R * 0.12) + '" fill="#FFFDF8" opacity=".82"/>' + surfDots(C, 0, 0, R * 0.9, R * 0.9, 60, ["#FFFFFF"], 1, 2.4);
        g += '<path d="M0,' + f(R * 0.32) + " C" + f(-R * 0.5) + "," + f(-R * 0.05) + " " + f(-R * 0.25) + "," + f(-R * 0.45) + " 0," + f(-R * 0.18) + " C" + f(R * 0.25) + "," + f(-R * 0.45) + " " + f(R * 0.5) + "," + f(-R * 0.05) + ' 0,' + f(R * 0.32) + 'Z" fill="' + C.ball(s.jam || "#B3132E") + '" stroke="' + shade(dough, -0.1) + '" stroke-width="3"/>';
      } else {
        g += '<circle r="' + f(R * 0.62) + '" fill="none" stroke="' + shade(dough, -0.18) + '" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>' + surfDots(C, 0, 0, R * 0.85, R * 0.85, 40, ["#FFF6E6", "#F3E0BF"], 1, 2.2);
      }
    } else if (st === "maamoul") {
      g += '<circle r="' + R + '" fill="' + rg + '"/>';
      for (var m = 0; m < 14; m++) { var a3 = (m / 14) * 6.28; g += '<path d="M' + f(Math.cos(a3) * R * 0.2) + "," + f(Math.sin(a3) * R * 0.2) + " L" + f(Math.cos(a3) * R * 0.92) + "," + f(Math.sin(a3) * R * 0.92) + '" stroke="' + shade(dough, -0.25) + '" stroke-width="5" stroke-linecap="round" opacity=".55"/>'; }
      g += '<circle r="' + R + '" fill="#fff" opacity=".35"/>' + surfDots(C, 0, 0, R * 0.95, R * 0.95, 90, ["#FFFFFF"], 1, 2.6);
    } else if (st === "sandwich") {
      g += '<circle r="' + R + '" fill="' + rg + '"/><circle r="' + f(R * 0.86) + '" fill="none" stroke="' + shade(dough, 0.15) + '" stroke-width="3"/>';
      for (var q = 0; q < 12; q++) { var a4 = (q / 12) * 6.28; g += '<path d="M' + f(Math.cos(a4) * R * 0.3) + "," + f(Math.sin(a4) * R * 0.3) + " L" + f(Math.cos(a4) * R * 0.74) + "," + f(Math.sin(a4) * R * 0.74) + '" stroke="' + shade(dough, 0.18) + '" stroke-width="3" stroke-linecap="round"/>'; }
      g += '<text y="6" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="' + f(R * 0.26) + '" fill="' + shade(dough, 0.22) + '">Torta</text>';
    }
    return g;
  }
  function cookies(C, s) {
    var out = [ground(C, 300, 520, 210, 26)], dough = s.dough || "#C88B4A", R = 104, k = 0.3, side = shade(dough, -0.28);
    var stack = "", n = s.stack || 4, baseY = 488;
    for (var i = 0; i < n; i++) {
      var cy = baseY - i * 26, cx = 350 + C.r(-7, 7), th = 20;
      if (s.style === "sandwich" && i % 2 === 1) { stack += '<path d="' + band(cx, R - 6, (R - 6) * k, cy + th - 10, cy + th + 2) + '" fill="' + (s.cream || "#FFF4E2") + '"/>'; }
      stack += '<path d="' + band(cx, R, R * k, cy, cy + th) + '" fill="' + side + '"/><path d="' + band(cx, R, R * k, cy, cy + th) + '" fill="' + C.cyl() + '"/>';
      stack += '<g transform="translate(' + f(cx) + "," + f(cy) + ") scale(1," + k + ")\">" + cookieFace(C, s, R) + "</g>";
    }
    out.push('<g data-part="stack">' + stack + "</g>");
    /* the hero cookie leaning in front */
    var lean = '<g transform="translate(232,372) rotate(-11)"><g transform="translate(9,11) scale(1,.94)"><circle r="' + (R + 14) + '" fill="' + shade(dough, -0.35) + '"/></g><g transform="scale(1,.94)">' + cookieFace(C, s, R + 14) + "</g></g>";
    if (s.style === "sandwich") lean = '<g transform="translate(232,372) rotate(-11)"><g transform="translate(16,18) scale(1,.94)"><circle r="' + (R + 14) + '" fill="' + shade(dough, -0.35) + '"/></g><g transform="translate(9,10) scale(1,.94)"><circle r="' + (R + 10) + '" fill="' + (s.cream || "#FFF4E2") + '"/></g><g transform="scale(1,.94)">' + cookieFace(C, s, R + 14) + "</g></g>";
    out.push('<g data-part="hero">' + lean + "</g>");
    return out.join("");
  }

  /* ================================================================
     MACARONS
     ================================================================ */
  function macaronSide(C, x, y, w, c, fillC) {
    var h = w * 0.62, s = "";
    s += '<path d="M' + f(x - w / 2) + "," + f(y - h * 0.42) + " C" + f(x - w / 2) + "," + f(y - h * 1.05) + " " + f(x + w / 2) + "," + f(y - h * 1.05) + " " + f(x + w / 2) + "," + f(y - h * 0.42) + 'Z" fill="' + C.vgrad(c, 0.28, -0.04) + '"/>';
    var feet = "M" + f(x - w / 2) + "," + f(y - h * 0.42);
    for (var i = 0; i <= 18; i++) feet += " L" + f(x - w / 2 + (i * w) / 18) + "," + f(y - h * 0.3 + (i % 2 ? 2.5 : -1));
    s += '<path d="' + feet + " L" + f(x + w / 2) + "," + f(y - h * 0.42) + 'Z" fill="' + shade(c, -0.1) + '"/>';
    s += '<rect x="' + f(x - w / 2 + 6) + '" y="' + f(y - h * 0.32) + '" width="' + f(w - 12) + '" height="' + f(h * 0.2) + '" rx="' + f(h * 0.08) + '" fill="' + C.vgrad(fillC, 0.15, -0.1) + '"/>';
    s += '<path d="M' + f(x - w / 2) + "," + f(y - h * 0.12) + " L" + f(x + w / 2) + "," + f(y - h * 0.12) + " L" + f(x + w / 2 - 2) + "," + f(y - h * 0.02) + " C" + f(x + w / 2) + "," + f(y + h * 0.12) + " " + f(x - w / 2) + "," + f(y + h * 0.12) + " " + f(x - w / 2 + 2) + "," + f(y - h * 0.02) + 'Z" fill="' + C.vgrad(c, 0.05, -0.15) + '"/>';
    s += '<ellipse cx="' + f(x - w * 0.18) + '" cy="' + f(y - h * 0.78) + '" rx="' + f(w * 0.16) + '" ry="' + f(h * 0.07) + '" fill="#fff" opacity=".45"/>';
    return s;
  }
  function macarons(C, s) {
    var cols = s.colors || ["#E9A6B8", "#B9D99A", "#F3D27A", "#C9A7E0", "#8C5A3C", "#F4C9A8"], fills = s.fills || ["#FFF1E6"], out = [ground(C, 300, 528, 220, 24)];
    var tower = "";
    for (var i = 0; i < 5; i++) tower += macaronSide(C, 340 + C.r(-6, 6), 500 - i * 72, 168, cols[i % cols.length], fills[i % fills.length]);
    out.push('<g data-part="tower">' + tower + "</g>");
    out.push('<g data-part="front">' + macaronSide(C, 168, 520, 120, cols[5 % cols.length], fills[0]) + '<g transform="rotate(-18 470 520)">' + macaronSide(C, 478, 524, 104, cols[2], fills[0]) + "</g></g>");
    return out.join("");
  }

  /* ================================================================
     TART
     ================================================================ */
  function tart(C, s) {
    var cx = 300, rx = 190, ry = 58, ty = 330, H = 50, out = [ground(C, cx, ty + H + ry + 6, rx + 30, 28)], crust = s.crust || "#D49A57";
    var side = '<path d="' + band(cx, rx, ry, ty, ty + H) + '" fill="' + C.vgrad(crust, 0.1, -0.2) + '"/>';
    for (var i = 1; i < 28; i++) { var th = Math.PI - (i / 28) * Math.PI, x = cx + Math.cos(th) * rx; side += '<path d="M' + f(x) + "," + f(arcY(cx, rx, ry, ty, x) + 2) + " L" + f(x) + "," + f(arcY(cx, rx, ry, ty + H, x) - 2) + '" stroke="' + shade(crust, -0.3) + '" stroke-width="2" opacity=".5"/>'; }
    side += '<path d="' + band(cx, rx, ry, ty, ty + H) + '" fill="' + C.cyl() + '"/>';
    out.push('<g data-part="crust">' + side + ell(cx, ty, rx, ry, C.topLight(shade(crust, 0.1))) + "</g>");
    var fillC = s.filling || "#F4D35E", frx = rx - 16, fry = ry - 6;
    var top = ell(cx, ty + 3, frx, fry, C.topLight(fillC)) + ell(cx - 50, ty - 12, 70, 10, "#fff", ' opacity=".22"');
    (s.scatter || []).forEach(function (sc) { top += surfDots(C, cx, ty + 3, frx * 0.9, fry * 0.85, sc.n || 50, sc.c, sc.min || 1.4, sc.max || 3.2, sc.shape); });
    var items = [];
    (s.toppings || []).forEach(function (t) {
      var n = t.n || 10;
      for (var k = 0; k < n; k++) {
        var a, d;
        if (t.ring != null) { a = (k / n) * 6.28 + (t.a0 || 0); d = t.ring; } else { a = C.r(0, 6.28); d = Math.sqrt(C.rnd()) * 0.8; }
        items.push({ x: cx + Math.cos(a) * frx * d, y: ty + 3 + Math.sin(a) * fry * d, t: t, s: (t.s || 1) * C.r(0.9, 1.1), a: a, d: d });
      }
      if (t.center) items.push({ x: cx, y: ty + 3, t: { t: t.center, c: t.cc }, s: t.cs || 1.4, a: 0, d: 0 });
    });
    items.sort(function (A, B) { return A.y - B.y; });
    items.forEach(function (o) { top += '<g data-part="tp" data-a="' + f(o.a * 1000) / 1000 + '" data-r="' + f(o.d * 100) / 100 + '" data-s="' + o.s + '" transform="translate(' + f(o.x) + "," + f(o.y) + ") scale(" + f(o.s * 100) / 100 + ')">' + topping(C, o.t) + "</g>"; });
    /* scalloped rim */
    var rim = "";
    for (var j = 0; j <= 40; j++) { var t2 = (j / 40) * Math.PI * 2, xr = cx + Math.cos(t2) * (rx - 4), yr = ty + Math.sin(t2) * (ry - 1); if (Math.sin(t2) < -0.2) rim += '<circle cx="' + f(xr) + '" cy="' + f(yr) + '" r="9" fill="' + C.ball(shade(crust, 0.05)) + '"/>'; }
    var rimF = "";
    for (var j2 = 0; j2 <= 40; j2++) { var t3 = (j2 / 40) * Math.PI * 2, xf = cx + Math.cos(t3) * (rx - 4), yf = ty + Math.sin(t3) * (ry - 1); if (Math.sin(t3) >= -0.2) rimF += '<circle cx="' + f(xf) + '" cy="' + f(yf) + '" r="9" fill="' + C.ball(shade(crust, 0.05)) + '"/>'; }
    out.push('<g data-part="crown" data-cx="' + cx + '" data-ty="' + (ty + 3) + '" data-rx="' + frx + '" data-ry="' + fry + '">' + rim + top + rimF + "</g>");
    return out.join("");
  }

  /* ================================================================
     ÉCLAIRS · CUPCAKES · SLICE · BROWNIES · BOX
     ================================================================ */
  function eclair(C, x, y, len, wid, glaze, deco, choux) {
    choux = choux || "#D9944A";
    var r = wid / 2, s = '<g transform="translate(' + x + "," + y + ') rotate(-16)">';
    s += '<rect x="' + (-len / 2 + 6) + '" y="' + (-r + 10) + '" width="' + len + '" height="' + wid + '" rx="' + r + '" fill="#2B140A" opacity=".16"/>';
    s += '<rect x="' + -len / 2 + '" y="' + -r + '" width="' + len + '" height="' + wid + '" rx="' + r + '" fill="' + C.vgrad(choux, 0.2, -0.25) + '"/>';
    for (var i = 1; i < 9; i++) s += '<path d="M' + f(-len / 2 + (i * len) / 9) + "," + f(r * 0.3) + " l" + f(len / 16) + "," + f(r * 0.5) + '" stroke="' + shade(choux, -0.3) + '" stroke-width="2" opacity=".45"/>';
    s += '<path d="M' + (-len / 2 + 6) + "," + f(-r * 0.15) + " C" + (-len / 2 + 6) + "," + f(-r - 6) + " " + (-len / 2 + r) + "," + f(-r - 4) + " " + (-len / 2 + r + 6) + "," + f(-r - 4) + " L" + (len / 2 - r - 6) + "," + f(-r - 4) + " C" + (len / 2 - r) + "," + f(-r - 4) + " " + (len / 2 - 6) + "," + f(-r - 6) + " " + (len / 2 - 6) + "," + f(-r * 0.15) + " Q" + (len / 2 - 30) + "," + f(r * 0.05) + " " + (len / 4) + "," + f(-r * 0.2) + " Q0," + f(r * 0.05) + " " + (-len / 4) + "," + f(-r * 0.2) + " Q" + (-len / 2 + 30) + "," + f(r * 0.05) + " " + (-len / 2 + 6) + "," + f(-r * 0.15) + 'Z" fill="' + C.vgrad(glaze, 0.2, -0.12) + '"/>';
    s += '<rect x="' + (-len / 2 + r) + '" y="' + f(-r - 1) + '" width="' + (len * 0.55) + '" height="5" rx="2.5" fill="#fff" opacity=".35"/>';
    if (deco === "drizzle") { var d = "M" + (-len / 2 + 24) + "," + f(-r * 0.4); for (var k = 0; k < 12; k++) d += " L" + f(-len / 2 + 24 + ((k + 1) * (len - 48)) / 12) + "," + f(k % 2 ? -r * 0.45 : -r * 0.95); s += '<path d="' + d + '" stroke="#FFF6EA" stroke-width="3" fill="none" stroke-linecap="round"/>'; }
    else if (deco === "gold") { for (var g = 0; g < 7; g++) s += '<circle cx="' + f(-len / 3 + (g * len) / 9) + '" cy="' + f(-r * 0.65) + '" r="' + (g % 2 ? 3 : 4.5) + '" fill="' + C.ball("#D9B25B") + '"/>'; }
    else if (deco === "pistachio") s += surfDots(C, 0, -r * 0.6, len * 0.4, r * 0.25, 40, ["#8DB255", "#6E9A3A", "#B7D27A"], 1.5, 3.4, "flake");
    else if (deco === "berries") { for (var b = 0; b < 4; b++) s += '<g transform="translate(' + f(-len / 3 + (b * len) / 4.5) + "," + f(-r * 0.6) + ') scale(.8)">' + TOP.raspberry(C) + "</g>"; }
    return s + "</g>";
  }
  function eclairs(C, s) {
    var g = s.glazes || ["#5B2E16", "#E8B4C0", "#9BC07A"], d = s.decos || ["gold", "drizzle", "pistachio"], out = [ground(C, 300, 510, 230, 30)];
    out.push(eclair(C, 330, 260, 330, 74, g[0], d[0]) + eclair(C, 300, 360, 330, 74, g[1 % g.length], d[1 % d.length]) + eclair(C, 270, 460, 330, 74, g[2 % g.length], d[2 % d.length]));
    return out.join("");
  }
  function cupcake(C, x, y, sc, s) {
    var liner = s.liner || "#C9A36A", cakeC = s.cake || "#7B3F22", frost = s.frost || "#F7EBDD", g = '<g transform="translate(' + x + "," + y + ") scale(" + sc + ')">';
    g += '<path d="M-62,-80 L62,-80 L48,0 L-48,0Z" fill="' + C.vgrad(liner, 0.15, -0.2) + '"/>';
    for (var i = -5; i <= 5; i++) g += '<path d="M' + i * 11.5 + ",-80 L" + f(i * 9) + ',0" stroke="' + shade(liner, -0.25) + '" stroke-width="2" opacity=".55"/>';
    g += '<path d="M-62,-80 L62,-80 L48,0 L-48,0Z" fill="' + C.cyl() + '"/>';
    g += '<path d="M-66,-80 C-66,-104 66,-104 66,-80Z" fill="' + C.vgrad(cakeC, 0.15, -0.1) + '"/>';
    var fg = C.vgrad(frost, 0.35, -0.12), dk = shade(frost, -0.2);
    g += '<g transform="scale(1,.62)"><path d="' + lobed(0, -148, 64, 8, 0.86) + '" fill="' + fg + '" stroke="' + dk + '" stroke-opacity=".3" stroke-width="1.5"/>' +
      '<path d="' + lobed(0, -190, 48, 7, 0.84) + '" fill="' + fg + '" stroke="' + dk + '" stroke-opacity=".3" stroke-width="1.5" transform="rotate(18 0 -190)"/>' +
      '<path d="' + lobed(0, -228, 30, 6, 0.8) + '" fill="' + fg + '" stroke="' + dk + '" stroke-opacity=".3" stroke-width="1.5"/>' +
      '<path d="M-14,-246 Q2,-290 12,-246Z" fill="' + fg + '"/></g>';
    g += '<ellipse cx="-18" cy="-122" rx="12" ry="5" fill="#fff" opacity=".45"/>';
    if (s.sprinkles) g += surfDots(C, 0, -125, 52, 30, 36, s.sprinkles, 3, 5, "rod");
    if (s.topper) g += '<g transform="translate(4,-170) scale(1.4)">' + topping(C, { t: s.topper, c: s.topperC }) + "</g>";
    return g + "</g>";
  }
  function cupcakes(C, s) {
    var out = [ground(C, 300, 530, 230, 26)];
    out.push(cupcake(C, 168, 470, 0.82, s) + cupcake(C, 432, 470, 0.82, s) + cupcake(C, 300, 528, 1.08, s));
    return out.join("");
  }
  function slice(C, s) {
    var out = [ground(C, 320, 520, 210, 30)], T = [118, 372], R = [470, 342], B = [410, 236], h = s.h || 132;
    var L = s.layers || [{ c: "#D9A867", h: 0.22, t: "crumb" }, { c: "#FBEFD9", h: 0.78, t: "cream" }], tot = 0;
    L.forEach(function (l) { tot += l.h; });
    var cpx = 520, cpy = 276;
    // outer curved face (behind the cut face)
    var rimP = "M" + R + " Q" + cpx + "," + cpy + " " + B + " L" + B[0] + "," + (B[1] + h) + " Q" + cpx + "," + (cpy + h) + " " + R[0] + "," + (R[1] + h) + "Z";
    out.push('<path d="' + rimP + '" fill="' + shade(L[L.length - 1].c, -0.12) + '"/>');
    var y = h, face = "", rimL = "";
    for (var i = 0; i < L.length; i++) {
      var l = L[i], hh = (h * l.h) / tot, y0 = y - hh;
      var p = "M" + T[0] + "," + (T[1] + y0) + " L" + R[0] + "," + (R[1] + y0) + " L" + R[0] + "," + (R[1] + y) + " L" + T[0] + "," + (T[1] + y) + "Z";
      face += '<path d="' + p + '" fill="' + C.vgrad(l.c, 0.06, -0.08) + '"/>';
      rimL += '<path d="M' + R[0] + "," + (R[1] + y0) + " Q" + cpx + "," + (cpy + y0) + " " + B[0] + "," + (B[1] + y0) + " L" + B[0] + "," + (B[1] + y) + " Q" + cpx + "," + (cpy + y) + " " + R[0] + "," + (R[1] + y) + 'Z" fill="' + shade(l.c, -0.14) + '"/>';
      if (l.t === "crumb") for (var k = 0; k < 70; k++) { var u = C.rnd(), xx = T[0] + (R[0] - T[0]) * u, yy = T[1] + (R[1] - T[1]) * u + C.r(y0 + 3, y - 3); face += '<circle cx="' + f(xx) + '" cy="' + f(yy) + '" r="' + f(C.r(1.2, 2.8)) + '" fill="' + shade(l.c, C.rnd() < 0.5 ? -0.3 : 0.25) + '" opacity=".7"/>'; }
      if (l.t === "sponge") for (var k2 = 0; k2 < 60; k2++) { var u2 = C.rnd(), x2 = T[0] + (R[0] - T[0]) * u2, y2 = T[1] + (R[1] - T[1]) * u2 + C.r(y0 + 3, y - 3); face += '<circle cx="' + f(x2) + '" cy="' + f(y2) + '" r="' + f(C.r(1.2, 2.6)) + '" fill="' + shade(l.c, -0.35) + '" opacity=".5"/>'; }
      y = y0;
    }
    out.push(rimL + face);
    var topC = s.top || L[0].c;
    var topP = "M" + T + " L" + R + " Q" + cpx + "," + cpy + " " + B + "Z";
    out.push('<path d="' + topP + '" fill="' + C.topLight(topC) + '"/>');
    if (s.sauce) {
      var sp = "M" + (T[0] + 40) + "," + (T[1] - 4) + " L" + (R[0] - 8) + "," + (R[1] - 2), dr = "";
      for (var dd = 0; dd < 6; dd++) { var uu = 0.12 + dd * 0.15, dx = T[0] + (R[0] - T[0]) * uu, dy = T[1] + (R[1] - T[1]) * uu, dl = C.r(12, 46); dr += '<path d="M' + f(dx - 7) + "," + f(dy - 1) + " L" + f(dx - 7) + "," + f(dy + dl) + " a7,7 0 0 0 14,0 L" + f(dx + 7) + "," + f(dy - 1) + 'Z" fill="' + s.sauce + '"/>'; }
      out.push('<path d="' + topP + '" fill="' + s.sauce + '"/>' + dr + '<path d="' + sp + '" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>');
    }
    var tp = "";
    (s.toppings || []).forEach(function (t) { (t.pos || [[400, 270]]).forEach(function (p) { tp += '<g transform="translate(' + p[0] + "," + p[1] + ") scale(" + (t.s || 1.2) + ')">' + topping(C, t) + "</g>"; }); });
    out.push('<g data-part="crown">' + tp + "</g>");
    return out.join("");
  }
  function cube(C, x, y, w, d, h, c) {
    var top = "M" + x + "," + y + " l" + w + "," + -w * 0.3 + " l" + d + "," + d * 0.45 + " l" + -w + "," + w * 0.3 + "Z";
    var left = "M" + x + "," + y + " l" + d + "," + d * 0.45 + " l0," + h + " l" + -d + "," + -d * 0.45 + "Z";
    var right = "M" + (x + d) + "," + (y + d * 0.45) + " l" + w + "," + -w * 0.3 + " l0," + h + " l" + -w + "," + w * 0.3 + "Z";
    return { top: top, left: left, right: right };
  }
  function brownies(C, s) {
    var c = s.color || "#4A2514", out = [ground(C, 300, 520, 220, 26)], g = "";
    [[150, 360, 1], [300, 410, 1], [215, 270, 1]].forEach(function (p, i) {
      var q = cube(C, p[0], p[1], 150, 70, 92, c);
      g += '<path d="' + q.left + '" fill="' + shade(c, -0.25) + '"/><path d="' + q.right + '" fill="' + shade(c, -0.1) + '"/><path d="' + q.top + '" fill="' + C.vgrad(c, 0.12, -0.05) + '"/>';
      for (var k = 0; k < 7; k++) g += '<path d="M' + f(p[0] + C.r(20, 150)) + "," + f(p[1] + C.r(-20, 20)) + " l" + f(C.r(-18, 18)) + "," + f(C.r(-5, 5)) + '" stroke="' + shade(c, 0.25) + '" stroke-width="1.6" opacity=".6"/>';
      if (s.nuts) for (var n = 0; n < 5; n++) g += '<ellipse cx="' + f(p[0] + C.r(30, 160)) + '" cy="' + f(p[1] + C.r(-14, 24)) + '" rx="6" ry="4" fill="' + s.nuts + '"/>';
      if (s.topping && i === 2) g += '<g transform="translate(' + (p[0] + 105) + "," + (p[1] - 5) + ') scale(1.3)">' + topping(C, { t: s.topping, c: s.toppingC }) + "</g>";
      for (var m = 0; m < 30; m++) g += '<circle cx="' + f(p[0] + d2(C, 6, 64)) + '" cy="' + f(p[1] + 20 + C.r(4, 90)) + '" r="' + f(C.r(1, 2.4)) + '" fill="' + shade(c, -0.45) + '" opacity=".6"/>';
    });
    out.push(g);
    return out.join("");
  }
  function d2(C, a, b) { return C.r(a, b); }
  function box(C, s) {
    var c = s.color || "#F3E6D6", rib = s.ribbon || "#C22A3A", out = [ground(C, 300, 520, 230, 30)];
    var x = 140, y = 300, w = 230, d = 150, h = 170, X = x - 10, Y = y - 30, W = w + 20, D = d + 14, lh = 40;
    var q = cube(C, x, y, w, d, h, c), lid = cube(C, X, Y, W, D, lh, c);
    out.push('<path d="' + q.left + '" fill="' + shade(c, -0.14) + '"/><path d="' + q.right + '" fill="' + shade(c, -0.05) + '"/>');
    // ribbon strips on the two visible faces of the box
    var lx = x + d / 2, ly = y + d * 0.225, rx = x + d + w / 2, ry = y + d * 0.45 - w * 0.15;
    out.push('<path d="M' + (lx - 10) + "," + (ly - 4.5) + " l20,9 l0," + h + " l-20,-9Z" + '" fill="' + shade(rib, -0.18) + '"/>');
    out.push('<path d="M' + (rx - 10) + "," + (ry + 3) + " l20,-6 l0," + h + " l-20,6Z" + '" fill="' + rib + '"/>');
    // logo on the right face, past the ribbon
    out.push('<g transform="translate(' + (x + d + w * 0.6) + "," + (y + d * 0.45 - w * 0.18 + 70) + ') skewY(-16.7)"><text x="0" y="0" font-family="Georgia,serif" font-style="italic" font-size="32" fill="' + (shade(c, 0).toLowerCase() < "#888888" ? "#F3E2CC" : "#512610") + '" opacity=".9">Torta</text><text x="2" y="17" font-family="Georgia,serif" font-size="8.5" letter-spacing="3.6" fill="#B8864C">PATISSERIE</text></g>');
    // lid
    out.push('<path d="' + lid.left + '" fill="' + shade(c, -0.18) + '"/><path d="' + lid.right + '" fill="' + shade(c, -0.08) + '"/><path d="' + lid.top + '" fill="' + C.vgrad(c, 0.2, 0) + '"/>');
    var llx = X + D / 2, lly = Y + D * 0.225, lrx = X + D + W / 2, lry = Y + D * 0.45 - W * 0.15;
    out.push('<path d="M' + (llx - 10) + "," + (lly - 4.5) + " l20,9 l0," + lh + " l-20,-9Z" + '" fill="' + shade(rib, -0.18) + '"/>');
    out.push('<path d="M' + (lrx - 10) + "," + (lry + 3) + " l20,-6 l0," + lh + " l-20,6Z" + '" fill="' + rib + '"/>');
    // the cross on the lid top
    out.push('<path d="M' + (llx - 10) + "," + (lly - 4.5) + " l" + W + "," + (-0.3 * W) + " l20,9 l" + -W + "," + (0.3 * W) + 'Z" fill="' + shade(rib, 0.08) + '"/>');
    out.push('<path d="M' + (X + W / 2 - 10) + "," + (Y - W * 0.15 + 3) + " l" + D + "," + (0.45 * D) + " l20,-6 l" + -D + "," + (-0.45 * D) + 'Z" fill="' + shade(rib, 0.02) + '"/>');
    // bow at the centre of the lid
    var bx = X + (W + D) / 2, by = Y + (-0.3 * W + 0.45 * D) / 2;
    out.push('<g transform="translate(' + f(bx) + "," + f(by) + ')"><path d="M0,0 C-40,-44 -76,-14 -52,6 C-36,18 -12,8 0,0Z" fill="' + C.vgrad(rib, 0.2, -0.2) + '"/><path d="M0,0 C40,-44 76,-14 52,6 C36,18 12,8 0,0Z" fill="' + C.vgrad(rib, 0.15, -0.25) + '"/><path d="M-4,2 L-24,44 L-10,40 L-2,52Z M4,2 L22,42 L10,40 L4,52Z" fill="' + shade(rib, -0.2) + '"/><ellipse rx="12" ry="9" fill="' + C.ball(rib) + '"/></g>');
    if (s.side) out.push('<g transform="translate(90,500) scale(.42)">' + macaronSide(C, 0, 0, 220, "#E9A6B8", "#FFF1E6") + macaronSide(C, 190, 26, 200, "#B9D99A", "#FFF1E6") + "</g>");
    return out.join("");
  }
  var KINDS = { cake: cake, jar: jar, cookies: cookies, macarons: macarons, tart: tart, eclairs: eclairs, cupcakes: cupcakes, slice: slice, brownies: brownies, box: box };

  function render(spec, opts) {
    opts = opts || {};
    var C = new Ctx(hash(spec.seed || spec.id || JSON.stringify(spec).slice(0, 80)));
    var body = (KINDS[spec.kind] || cake)(C, spec);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"' + (opts.cls ? ' class="' + opts.cls + '"' : "") + ' data-kind="' + spec.kind + '" role="img" aria-label="' + (opts.label || "") + '"><defs>' + C.defs.join("") + "</defs>" + body + "</svg>";
  }
  /* inner markup only (for composing several products in one SVG) */
  function inner(spec) {
    var C = new Ctx(hash(spec.seed || spec.id || "x"));
    var body = (KINDS[spec.kind] || cake)(C, spec);
    return "<defs>" + C.defs.join("") + "</defs>" + body;
  }
  /* wide banner: soft backdrop + products, used by Basic's hero & category tiles */
  function banner(o) {
    var w = o.w || 1600, h = o.h || 700, bg = o.bg || "#F3E6D6", s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="bgr" cx="' + (o.focus || 70) + '%" cy="55%" r="75%"><stop offset="0" stop-color="' + shade(bg, 0.28) + '"/><stop offset="1" stop-color="' + shade(bg, -0.08) + '"/></radialGradient></defs>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#bgr)"/>';
    if (o.arch) s += '<path d="M' + o.arch[0] + "," + h + " L" + o.arch[0] + "," + (o.arch[1] + o.arch[2]) + " A" + o.arch[2] + "," + o.arch[2] + " 0 0 1 " + (o.arch[0] + o.arch[2] * 2) + "," + (o.arch[1] + o.arch[2]) + " L" + (o.arch[0] + o.arch[2] * 2) + "," + h + 'Z" fill="' + shade(bg, -0.1) + '" opacity=".55"/>';
    (o.dots ? [1] : []).forEach(function () { for (var i = 0; i < 40; i++) { var r = rng(i * 99 + 7); s += '<circle cx="' + f(r() * w) + '" cy="' + f(r() * h) + '" r="' + f(1 + r() * 3) + '" fill="#fff" opacity=".35"/>'; } });
    (o.items || []).forEach(function (it) {
      s += '<svg x="' + it.x + '" y="' + it.y + '" width="' + it.s + '" height="' + it.s + '" viewBox="0 0 600 600">' + inner(it.spec) + "</svg>";
    });
    return s + "</svg>";
  }

  var api = { render: render, inner: inner, banner: banner, shade: shade, mix: mix, kinds: Object.keys(KINDS) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TortaArt = api;
})(typeof window !== "undefined" ? window : this);
