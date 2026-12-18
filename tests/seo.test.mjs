// node --test tests/
// worker/seo.mjs: the admin's SEO and AEO on the store's own addresses, and the ban stays.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bridge, feed, headFor, headTags } from '../worker/seo.mjs';
import { handle } from '../worker/handler.mjs';

const HOST = 'https://orderbase.mitchdesigns.com';
const API = 'https://api.test';

test('the sitemaps and llms files come from the admin at the addresses seo.md names', () => {
  assert.equal(feed('/sitemap.xml', 'eg'), '/public/seo/sitemap.xml');
  assert.equal(feed('/sitemaps/eg.xml', 'eg'), '/public/eg/seo/sitemap.xml');
  assert.equal(feed('/llms.txt', 'eg'), '/public/eg/aeo/llms.txt');
  assert.equal(feed('/llms-full.txt', 'eg'), '/public/eg/aeo/llms-full.txt');
  assert.equal(feed('/robots.txt', 'eg'), null);
});

test('the admin addresses open the page that shows them, Arabic included', () => {
  assert.equal(bridge('/eg-en', 'eg'), '/standard/index.html?lang=en');
  assert.equal(bridge('/eg-ar/', 'eg'), '/standard/index.html?lang=ar');
  assert.equal(bridge('/eg-en/products/red-velvet', 'eg'), '/standard/product.html?id=red-velvet&lang=en');
  assert.equal(bridge('/eg-ar/categories/cakes', 'eg'), '/standard/shop.html?cat=cakes&lang=ar');
  assert.equal(bridge('/sa-en', 'eg'), null);
});

test('home, a product and a category ask for their head; other pages keep their own', () => {
  const q = (s) => new URLSearchParams(s);
  assert.deepEqual(headFor('/standard/index.html', q('')), { kind: 'home' });
  assert.deepEqual(headFor('/premium/product.html', q('id=c02')), { kind: 'product', ref: 'c02' });
  assert.deepEqual(headFor('/standard/shop.html', q('cat=cakes')), { kind: 'category', slug: 'cakes' });
  assert.equal(headFor('/standard/cart.html', q('')), null);
  assert.equal(headFor('/standard/shop.html', q('')), null);
});

test('the head tags escape what the admin wrote and never close a JSON-LD script early', () => {
  const html = headTags({
    description: 'Cake "best" <b>', canonical: 'https://x/eg-en', alternates: { 'ar-EG': 'https://x/eg-ar' },
    og: { title: 'T' }, jsonLd: [{ '@type': 'Product', name: '</script><script>alert(1)' }],
  }, { '@type': 'FAQPage', mainEntity: [] });
  assert.match(html, /content="Cake &quot;best&quot; &lt;b&gt;"/);
  assert.match(html, /hreflang="ar-EG"/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
  assert.equal((html.match(/application\/ld\+json/g) || []).length, 2);
});

function env(files = []) {
  return {
    API_BASE: API, API_COUNTRY: 'eg',
    ASSETS: { fetch: async (req) => (files.includes(new URL(req.url).pathname) ? new Response('<html><head><title>x</title></head></html>') : new Response('', { status: 404 })) },
  };
}
function stub(map) {
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const hit = Object.keys(map).find((k) => String(url).startsWith(API + k));
    return hit ? map[hit]() : new Response('{"message":"Not found"}', { status: 404 });
  };
  return () => { globalThis.fetch = real; };
}

test('a path with no page asks the admin for a redirect, and keeps the noindex header', async () => {
  const undo = stub({ '/public/eg/seo/redirect': () => Response.json({ data: { to: '/eg-en/products/new', statusCode: 301 } }) });
  try {
    const res = await handle(new Request(`${HOST}/torta-store/old-cake.html`), env());
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), `${HOST}/torta-store/eg-en/products/new`);
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');
  } finally { undo(); }
});

test('no redirect is still a 404, and robots.txt still disallows everything', async () => {
  const undo = stub({});
  try {
    assert.equal((await handle(new Request(`${HOST}/torta-store/nope.html`), env())).status, 404);
    assert.equal(await (await handle(new Request(`${HOST}/torta-store/robots.txt`), env())).text(), 'User-agent: *\nDisallow: /\n');
  } finally { undo(); }
});

test('llms.txt is the admin\'s text, served from the store', async () => {
  const undo = stub({ '/public/eg/aeo/llms.txt': () => new Response('# Torta', { headers: { 'content-type': 'text/plain; charset=utf-8' } }) });
  try {
    const res = await handle(new Request(`${HOST}/torta-store/llms.txt`), env());
    assert.equal(res.status, 200);
    assert.equal(await res.text(), '# Torta');
  } finally { undo(); }
});

test('a page whose head the admin cannot give is served as it is', async () => {
  const undo = stub({});
  try {
    const res = await handle(new Request(`${HOST}/torta-store/standard/index.html`), env(['/standard/index.html']));
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<title>x<\/title>/);
  } finally { undo(); }
});

test('an admin product address opens the product under the store\'s own id', async () => {
  const undo = stub({ '/public/eg/products/red-velvet-royale': () => Response.json({ data: { id: 45, sku: 'TORTA-C02', slug: 'red-velvet-royale' } }) });
  try {
    const res = await handle(new Request(`${HOST}/torta-store/eg-en/products/red-velvet-royale`), env());
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), `${HOST}/torta-store/standard/product.html?id=c02&lang=en`);
  } finally { undo(); }
});
