// node --test tests/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handle } from '../worker/handler.mjs';

const HOST = 'https://orderbase.mitchdesigns.com';

/** Stands in for the assets binding: serves the paths given, 404 otherwise,
 *  and records what it was asked for. */
function assets(files) {
  const asked = [];
  return {
    asked,
    ASSETS: {
      async fetch(req) {
        const { pathname } = new URL(req.url);
        asked.push(pathname);
        return files.includes(pathname)
          ? new Response(`file ${pathname}`, { status: 200 })
          : new Response('', { status: 404 });
      },
    },
  };
}

const get = (path, env) => handle(new Request(HOST + path), env);

test('/torta-store without a slash is a 301 to /torta-store/, query kept', async () => {
  const res = await get('/torta-store?utm=x', assets([]));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), `${HOST}/torta-store/?utm=x`);
});

test('the store root serves the repository index.html', async () => {
  const env = assets(['/index.html']);
  const res = await get('/torta-store/', env);
  assert.equal(res.status, 200);
  assert.deepEqual(env.asked, ['/index.html']);
});

test('a page is served from its tree as it is', async () => {
  const env = assets(['/standard/product.html', '/shared/logo.svg']);
  assert.equal((await get('/torta-store/standard/product.html?id=3', env)).status, 200);
  assert.equal((await get('/torta-store/shared/logo.svg', env)).status, 200);
  assert.deepEqual(env.asked, ['/standard/product.html', '/shared/logo.svg']);
});

test('a folder without its slash gets one, so relative links resolve', async () => {
  const res = await get('/torta-store/premium', assets([]));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), `${HOST}/torta-store/premium/`);
});

test('a folder with its slash serves its index.html', async () => {
  const env = assets(['/premium/index.html']);
  assert.equal((await get('/torta-store/premium/', env)).status, 200);
});

test('the api path never reaches the files (tests/api.test.mjs has the proxy)', async () => {
  const env = assets(['/api/products']);
  assert.notEqual((await get('/torta-store/api/products', env)).status, 200);
  assert.deepEqual(env.asked, []);
});

test('a path outside the prefix is not served', async () => {
  const env = assets(['/index.html']);
  assert.equal((await get('/torta-storefront/', env)).status, 404);
  assert.equal((await get('/', env)).status, 404);
  assert.deepEqual(env.asked, []);
});

test('a missing file is a 404', async () => {
  assert.equal((await get('/torta-store/nope.html', assets([]))).status, 404);
});

test('only GET and HEAD reach the files', async () => {
  const env = assets(['/index.html']);
  const res = await handle(new Request(`${HOST}/torta-store/`, { method: 'POST' }), env);
  assert.equal(res.status, 405);
});

// Torta is a demo store: no page of it may be indexed. The host's robots.txt
// belongs to mitchdesigns.com (the zone redirects it), so the ban rides on
// every response instead, and on a robots.txt under the store's own prefix.
test('every response says noindex — pages, redirects and 404s alike', async () => {
  const env = assets(['/index.html', '/standard/index.html']);
  for (const path of ['/torta-store/', '/torta-store/standard/', '/torta-store', '/torta-store/missing.html', '/torta-store/api/x']) {
    const res = await get(path, env);
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive', path);
  }
});

test('/torta-store/robots.txt disallows everything', async () => {
  const res = await get('/torta-store/robots.txt', assets([]));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /User-agent: \*\nDisallow: \//);
});
