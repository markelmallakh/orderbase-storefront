// node --test tests/
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { handle } from '../worker/handler.mjs';

const HOST = 'https://orderbase.mitchdesigns.com';
const API = 'https://api.example';
const ENV = {
  ASSETS: { fetch: async () => new Response('', { status: 404 }) },
  API_BASE: API,
  API_COUNTRY: 'eg',
  STOREFRONT_API_KEY: 'the-key',
};

/** Stands in for the API: records each call and answers 200 with `{}`. */
let calls = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  calls.push({
    url: String(url),
    method: init.method ?? 'GET',
    headers: Object.fromEntries(new Headers(init.headers ?? {})),
    body: init.body ?? null,
  });
  return new Response('{"data":{}}', {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'access-control-allow-origin': '*',
    },
  });
};
afterEach(() => {
  calls = [];
});
process.on('exit', () => {
  globalThis.fetch = realFetch;
});

const call = (path, init = {}, env = ENV) =>
  handle(new Request(HOST + '/torta-store/api' + path, init), env);

test('the catalogue goes to the public door of the country, query kept, no key', async () => {
  const res = await call('/public/products?sort=price&page=2');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  assert.equal(calls[0].url, `${API}/public/eg/products?sort=price&page=2`);
  assert.equal(calls[0].headers.authorization, undefined);
});

test('the shopper’s account goes through with the shopper’s own token, never the key', async () => {
  await call('/shop/me/addresses', {
    method: 'POST',
    headers: { authorization: 'Bearer shopper-jwt' },
    body: '{"districtId":1}',
  });
  assert.equal(calls[0].url, `${API}/api/eg/shop/me/addresses`);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers.authorization, 'Bearer shopper-jwt');
  assert.equal(calls[0].body, '{"districtId":1}');
});

test('the checkout gets the key, the shopper as X-Shopper-Token, and no customerId', async () => {
  await call('/checkout/orders', {
    method: 'POST',
    headers: { authorization: 'Bearer shopper-jwt' },
    body: JSON.stringify({ customerId: 99, channel: 'web' }),
  });
  assert.equal(calls[0].url, `${API}/integrations/eg/checkout/orders`);
  assert.equal(calls[0].headers.authorization, 'Bearer the-key');
  assert.equal(calls[0].headers['x-shopper-token'], 'shopper-jwt');
  assert.deepEqual(JSON.parse(calls[0].body), { channel: 'web' });
});

test('a guest’s checkout carries no shopper token', async () => {
  await call('/checkout/quote', { method: 'POST', body: '{"channel":"web"}' });
  assert.equal(calls[0].headers['x-shopper-token'], undefined);
});

test('the key opens only the listed doors', async () => {
  for (const [path, method] of [
    ['/loyalty/customers/20/convert', 'POST'],
    ['/demo-users', 'POST'],
    ['/checkout/orders', 'GET'],
    ['/carts/x', 'PUT'],
    ['/anything', 'GET'],
  ]) {
    const res = await call(path, {
      method,
      body: method === 'GET' ? undefined : '{}',
    });
    assert.equal(res.status, 404, `${method} ${path}`);
  }
  assert.deepEqual(calls, []);
});

test('the basket feed, Contact us and the loyalty reads are open to the browser', async () => {
  await call('/carts/CRT-ABC123', { method: 'PUT', body: '{"lines":[]}' });
  await call('/forms/contact', { method: 'POST', body: '{"message":"hi"}' });
  await call('/loyalty/products');
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    [
      `PUT ${API}/integrations/eg/carts/CRT-ABC123`,
      `POST ${API}/integrations/eg/forms/contact`,
      `GET ${API}/integrations/eg/loyalty/products`,
    ],
  );
});

test('without its key or its address the store says it is not connected', async () => {
  const keyless = await call(
    '/checkout/quote',
    { method: 'POST', body: '{}' },
    { ...ENV, STOREFRONT_API_KEY: undefined },
  );
  assert.equal(keyless.status, 503);
  const nowhere = await call('/public/store', {}, { ...ENV, API_BASE: '' });
  assert.equal(nowhere.status, 503);
  assert.deepEqual(calls, []);
});

test('a body that is not a JSON object is refused before the key is used', async () => {
  const res = await call('/checkout/orders', { method: 'POST', body: '[1]' });
  assert.equal(res.status, 422);
  assert.deepEqual(calls, []);
});
