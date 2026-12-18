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
    ['/carts/x', 'GET'],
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

test('the basket feed and its read-back, Contact us, the newsletter and the loyalty reads are open to the browser', async () => {
  await call('/carts/CRT-ABC123', { method: 'PUT', body: '{"lines":[]}' });
  await call('/carts/CRT-ABC123');
  await call('/forms/contact', { method: 'POST', body: '{"message":"hi"}' });
  await call('/forms/subscribe', { method: 'POST', body: '{"email":"a@b.co"}' });
  await call('/loyalty/products');
  assert.deepEqual(
    calls.map((c) => `${c.method} ${c.url}`),
    [
      `PUT ${API}/integrations/eg/carts/CRT-ABC123`,
      `GET ${API}/integrations/eg/carts/CRT-ABC123`,
      `POST ${API}/integrations/eg/forms/contact`,
      `POST ${API}/integrations/eg/forms/subscribe`,
      `GET ${API}/integrations/eg/loyalty/products`,
    ],
  );
});

test('"tell me when you deliver here" gets the key and the shopper, and only as a POST', async () => {
  await call('/expansion-requests', {
    method: 'POST',
    headers: { authorization: 'Bearer shopper-jwt' },
    body: JSON.stringify({ areaName: 'Sheikh Zayed', latitude: 30, longitude: 31, customerId: 7 }),
  });
  assert.equal(calls[0].url, `${API}/integrations/eg/expansion-requests`);
  assert.equal(calls[0].headers.authorization, 'Bearer the-key');
  assert.equal(calls[0].headers['x-shopper-token'], 'shopper-jwt');
  assert.equal(JSON.parse(calls[0].body).customerId, undefined);
  const read = await call('/expansion-requests');
  assert.equal(read.status, 404);
  assert.equal(calls.length, 1);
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

test('pricing a cake or a box goes to the public door, without the key or the shopper', async () => {
  const body = '{"design":{"shapeId":1}}';
  await call('/public/custom-cake/price?lang=ar', { method: 'POST', headers: { authorization: 'Bearer shopper-jwt' }, body });
  assert.equal(calls[0].url, `${API}/public/eg/custom-cake/price?lang=ar`);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].body, body);
  assert.equal(calls[0].headers.authorization, undefined);
  await call('/public/builders/gift-box/price', { method: 'POST', body: '{"sizeId":8}' });
  assert.equal(calls[1].url, `${API}/public/eg/builders/gift-box/price`);
});

test('no other public door takes a POST', async () => {
  for (const path of ['/public/products', '/public/custom-cake/options', '/public/builders/gift-box', '/public/builders/../checkout/price']) {
    const res = await call(path, { method: 'POST', body: '{}' });
    assert.equal(res.status, 405, path);
  }
  assert.equal(calls.length, 0);
});

test('the gift-card balance check gets the key and the shopper’s address for its limit', async () => {
  await call('/gift-cards/balance', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '203.0.113.7' },
    body: '{"code":"GC-1"}',
  });
  assert.equal(calls[0].url, `${API}/integrations/eg/gift-cards/balance`);
  assert.equal(calls[0].headers.authorization, 'Bearer the-key');
  assert.equal(calls[0].headers['x-client-ip'], '203.0.113.7');
  const res = await call('/gift-cards/balance');
  assert.equal(res.status, 404);
});

test('the gifting settings are a public read', async () => {
  await call('/public/gifting?lang=ar');
  assert.equal(calls[0].url, `${API}/public/eg/gifting?lang=ar`);
  assert.equal(calls[0].headers.authorization, undefined);
});

test('the shopper’s country choice picks the country on every door; a malformed one is ignored', async () => {
  await call('/public/store', { headers: { 'x-store-country': 'SA' } });
  await call('/forms/subscribe', { method: 'POST', body: '{"email":"a@b.co"}', headers: { 'x-store-country': 'sa' } });
  await call('/shop/me', { headers: { 'x-store-country': 'sa' } });
  await call('/public/store', { headers: { 'x-store-country': '../x' } });
  assert.deepEqual(calls.map((c) => c.url), [
    `${API}/public/sa/store`,
    `${API}/integrations/sa/forms/subscribe`,
    `${API}/api/sa/shop/me`,
    `${API}/public/eg/store`,
  ]);
});

test('the list of countries is read with no country in its address, and only read', async () => {
  await call('/public/countries?lang=ar');
  assert.equal(calls[0].url, `${API}/public/countries?lang=ar`);
  assert.equal((await call('/public/countries', { method: 'POST', body: '{}' })).status, 405);
});

