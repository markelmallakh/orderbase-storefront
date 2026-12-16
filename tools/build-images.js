// node tools/build-images.js → shared/img/products/<id>.svg, categories, banners
// Re-run after editing an `art` recipe in shared/torta-data.js.
const fs = require("fs"), path = require("path");
const Art = require("../shared/torta-art.js"), D = require("../shared/torta-data.js");
const out = path.join(__dirname, "..", "shared", "img");
for (const d of ["products", "categories", "banners"]) fs.mkdirSync(path.join(out, d), { recursive: true });
const byId = Object.fromEntries(D.PRODUCTS.map(p => [p.id, p]));
for (const p of D.PRODUCTS) fs.writeFileSync(path.join(out, "products", p.id + ".svg"), Art.render(p.art, { label: p.name }));
const catHero = { cakes: "c01", jars: "j02", biscuits: "b01", petits: "d02", gifts: "g01" };
for (const c of D.CATEGORIES) {
  const p = byId[catHero[c.slug]];
  fs.writeFileSync(path.join(out, "categories", c.slug + ".svg"), Art.banner({ w: 800, h: 800, bg: c.tone, focus: 50, items: [{ spec: p.art, x: 40, y: 60, s: 720 }] }));
}
const banners = [
  { name: "hero-1", bg: "#E3C3A8", arch: [880, 80, 330], items: [["c01", 820, 20, 700], ["j01", 1340, 330, 360], ["b01", 560, 380, 330]] },
  { name: "hero-2", bg: "#D9E3C4", arch: [880, 80, 330], items: [["c03", 820, 20, 700], ["j08", 1340, 330, 360], ["d05", 560, 380, 330]] },
  { name: "hero-3", bg: "#EBCFAE", arch: [880, 80, 330], items: [["j02", 860, 40, 640], ["c04", 1300, 300, 400], ["d09", 560, 380, 340]] },
  { name: "promo-1", bg: "#EFC9C6", items: [["c02", 760, 0, 700], ["d07", 1220, 260, 420]] },
  { name: "promo-2", bg: "#EED7B4", items: [["b01", 760, 40, 640], ["b03", 1200, 260, 420]] },
  { name: "promo-3", bg: "#EED3D3", items: [["g01", 820, 20, 660], ["d05", 1260, 300, 380]] }
];
for (const b of banners) fs.writeFileSync(path.join(out, "banners", b.name + ".svg"), Art.banner({ w: 1600, h: 700, bg: b.bg, arch: b.arch, focus: 70, items: b.items.map(([id, x, y, s]) => ({ spec: byId[id].art, x, y, s })) }));
console.log("Wrote", D.PRODUCTS.length, "products,", D.CATEGORIES.length, "categories,", banners.length, "banners");
