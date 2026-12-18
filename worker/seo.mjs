// SEO and AEO from the Orderbase admin (orderbase-prototype docs/api/seo.md, aeo.md).
//
// Torta is a demo and stays out of search engines: handler.mjs keeps the
// noindex header on every answer and robots.txt disallows everything. What
// is served here is ready for the day the store goes public:
//
// - the sitemap index and the country sitemap, at /sitemap.xml and
//   /sitemaps/{cc}.xml, as seo.md §2.1 asks;
// - llms.txt and llms-full.txt (aeo.md §2);
// - the admin's addresses (/eg-en, /eg-en/products/{slug},
//   /eg-en/categories/{slug}) sent to the pages that show them, so a
//   canonical or a sitemap entry never points at a page that does not exist;
// - the admin's redirects, asked before a page-not-found (seo.md §2.2);
// - each page's head — title, description, canonical, hreflang, Open Graph
//   and JSON-LD (seo.md §2.3) — plus FAQPage JSON-LD on a product page
//   (aeo.md §3). When the admin does not answer, the page keeps its own head.

const DESIGNS = /^\/(standard|premium)\//;

/** Files the admin serves as they are: [store path, API path]. */
export function feed(path, cc) {
  if (path === '/sitemap.xml') return '/public/seo/sitemap.xml';
  if (path === `/sitemaps/${cc}.xml`) return `/public/${cc}/seo/sitemap.xml`;
  const llms = /^\/llms(-full)?\.txt$/.exec(path);
  if (llms) return `/public/${cc}/aeo/llms${llms[1] || ''}.txt`;
  return null;
}

/** The admin's storefront addresses → the page that shows them, or null. */
export function bridge(path, cc) {
  const m = new RegExp(`^/${cc}-(en|ar)(?:/(products|categories)/([^/]+))?/?$`).exec(path);
  if (!m) return null;
  // Both languages are said out loud: the store otherwise falls back to the
  // language this browser last chose, so /eg-en could open in Arabic.
  const lang = `?lang=${m[1]}`;
  const join = (q) => `${q}&lang=${m[1]}`;
  if (m[2] === 'products') return `/standard/product.html${join(`?id=${m[3]}`)}`;
  if (m[2] === 'categories') return `/standard/shop.html${join(`?cat=${m[3]}`)}`;
  return `/standard/index.html${lang}`;
}

/** The store's own id for the admin's product slug (TORTA-C02 → c02), or the slug when it has none. */
export async function productId(base, cc, slug) {
  const p = await getJson(`${base}/public/${cc}/products/${encodeURIComponent(slug)}`).catch(() => null);
  return p && /^TORTA-/i.test(p.sku || '') ? p.sku.slice(6).toLowerCase() : slug;
}

/** Which head a page asks for: { kind, ref } or null. */
export function headFor(path, params) {
  if (!DESIGNS.test(path)) return null;
  const page = path.replace(DESIGNS, '');
  if (page === '' || page === 'index.html') return { kind: 'home' };
  if (page === 'product.html' && params.get('id')) return { kind: 'product', ref: params.get('id') };
  if (page === 'shop.html' && params.get('cat')) return { kind: 'category', slug: params.get('cat') };
  return null;
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// JSON inside <script> must never close the tag
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

/** The tags the admin's head answer adds to <head>. */
export function headTags(h, faq) {
  const out = [];
  if (h.description) out.push(`<meta name="description" content="${esc(h.description)}">`);
  if (h.canonical) out.push(`<link rel="canonical" href="${esc(h.canonical)}">`);
  for (const [lang, href] of Object.entries(h.alternates || {})) {
    out.push(`<link rel="alternate" hreflang="${esc(lang)}" href="${esc(href)}">`);
  }
  const og = h.og || {};
  if (og.title) out.push(`<meta property="og:title" content="${esc(og.title)}">`);
  if (og.description) out.push(`<meta property="og:description" content="${esc(og.description)}">`);
  if (og.image) out.push(`<meta property="og:image" content="${esc(og.image)}">`);
  if (h.canonical) out.push(`<meta property="og:url" content="${esc(h.canonical)}">`);
  for (const item of h.jsonLd || []) out.push(ld(item));
  if (faq) out.push(ld(faq));
  return out.join('\n');
}

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) return null;
  return (await res.json()).data ?? null;
}

/** The admin's head (and a product's FAQ) for this page, or null. */
export async function loadHead(base, cc, want, lang) {
  let slug = want.slug, faq = null;
  if (want.kind === 'product') {
    const ref = /^[a-z]\d{2}$/i.test(want.ref) ? `TORTA-${want.ref.toUpperCase()}` : want.ref;
    const p = await getJson(`${base}/public/${cc}/products/${encodeURIComponent(ref)}`);
    if (!p) return null;
    slug = p.slug;
    faq = await getJson(`${base}/public/${cc}/aeo/faq/products/${p.id}?locale=${lang}`).catch(() => null);
  }
  const q = new URLSearchParams({ kind: want.kind, lang });
  if (slug) q.set('slug', slug);
  const head = await getJson(`${base}/public/${cc}/seo/head?${q}`);
  return head ? { head, faq } : null;
}

/** The page with the admin's head in place of its own title and description. */
export function withHead(res, got) {
  if (typeof HTMLRewriter === 'undefined' || !got) return res;
  const tags = headTags(got.head, got.faq);
  return new HTMLRewriter()
    .on('title', { element: (el) => { if (got.head.title) el.setInnerContent(got.head.title); } })
    .on('meta[name="description"]', { element: (el) => { if (got.head.description) el.remove(); } })
    .on('head', { element: (el) => el.append(tags, { html: true }) })
    .transform(res);
}

/** An admin redirect for a path that has no page: a Response, or null. */
export async function redirectFor(base, cc, path, origin, prefix) {
  const res = await fetch(`${base}/public/${cc}/seo/redirect?path=${encodeURIComponent(path)}`);
  if (!res.ok) return null;
  const { data } = await res.json();
  if (!data || !data.to) return null;
  const to = /^https?:\/\//.test(data.to) ? data.to : `${origin}${prefix}${data.to.startsWith('/') ? '' : '/'}${data.to}`;
  return new Response(null, { status: data.statusCode === 302 ? 302 : 301, headers: { location: to } });
}
