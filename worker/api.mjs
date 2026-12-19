// /torta-store/api/* → the Orderbase prototype API (Torta FRD wave 5).
//
// Three doors, and the browser reaches only the ones listed here:
//
// - /api/public/...  → {API}/public/{cc}/...   The catalogue, open reads.
// - /api/shop/...    → {API}/api/{cc}/shop/... The shopper's own account,
//   passed through with the shopper's own token (Authorization: Bearer).
// - The checkout, the basket feed and its read-back, ad attribution, Contact us, the
//   newsletter, "tell me when you deliver here", the loyalty reads and
//   the gift-card balance check → {API}/integrations/{cc}/..., with
//   STOREFRONT_API_KEY added here. The shopper's token, when the browser
//   sends one, goes on as X-Shopper-Token, and the API takes the customer
//   from it. A `customerId` in the body is removed first: with the key, the
//   API would believe it, and the browser must never be able to name
//   another customer.
//
// Anything else under /api is a 404: the key opens more doors than these
// (a customer's loyalty by id, the CRM's demo logins), and none of them is
// the browser's to knock on.
//
// The country: API_COUNTRY unless the browser names another in
// X-Store-Country (the shopper's choice, shared/torta-content.js). Only its
// shape is checked here; a country the admin doesn't have is the API's 404.
// /api/public/countries is the one read with no country in its address.

/** Key-holding routes the browser may use: [method, path pattern]. */
const KEYED = [
  ['POST', /^\/checkout\/quote$/],
  ['POST', /^\/checkout\/orders$/],
  ['GET', /^\/carts\/[A-Za-z0-9-]{6,40}$/],
  ['PUT', /^\/carts\/[A-Za-z0-9-]{6,40}$/],
  ['POST', /^\/carts\/converted$/],
  ['POST', /^\/attribution$/],
  ['POST', /^\/forms\/contact$/],
  ['POST', /^\/expansion-requests$/],
  ['POST', /^\/forms\/subscribe$/],
  ['GET', /^\/loyalty$/],
  ['GET', /^\/loyalty\/products$/],
  ['POST', /^\/gift-cards\/balance$/],
];

/**
 * The catalogue's open doors are reads, with two exceptions: pricing a cake
 * or a box the shopper is building. Both are open in the API too (no key):
 * the server prices what it is sent and stores nothing.
 */
const PUBLIC_POSTS = [
  /^\/custom-cake\/price$/,
  /^\/builders\/[a-z0-9-]{1,40}\/price$/,
];

const SHOP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * @param {Request} request
 * @param {{ API_BASE?: string, API_COUNTRY?: string, STOREFRONT_API_KEY?: string }} env
 * @param {string} path what follows /torta-store/api
 * @param {string} search the query string, `?` included
 */
export async function proxy(request, env, path, search) {
  const base = (env.API_BASE ?? '').replace(/\/+$/, '');
  const cc = countryOf(request, env);
  if (!base) return json(503, { message: 'The store is not connected yet.' });
  const method = request.method;

  if (path === '/public/countries') {
    if (method !== 'GET') return json(405, { message: 'Method not allowed' });
    return pass(`${base}/public/countries${search}`, { method });
  }

  if (path.startsWith('/public/')) {
    const rest = path.slice('/public'.length);
    if (method === 'POST' && PUBLIC_POSTS.some((p) => p.test(rest))) {
      const body = await request.text();
      if (body.length > 20000) return json(413, { message: 'Too large.' });
      return pass(`${base}/public/${cc}${rest}${search}`, {
        method,
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body,
      });
    }
    if (method !== 'GET') return json(405, { message: 'Method not allowed' });
    return pass(`${base}/public/${cc}${rest}${search}`, { method });
  }

  if (path.startsWith('/shop/')) {
    if (!SHOP_METHODS.has(method)) {
      return json(405, { message: 'Method not allowed' });
    }
    const headers = new Headers({ accept: 'application/json' });
    const auth = request.headers.get('authorization');
    if (auth) headers.set('authorization', auth);
    const body = hasBody(method) ? await request.text() : undefined;
    if (body) headers.set('content-type', 'application/json');
    return pass(`${base}/api/${cc}${path}${search}`, { method, headers, body });
  }

  if (!KEYED.some(([m, pattern]) => m === method && pattern.test(path))) {
    return json(404, { message: 'Not found' });
  }
  if (!env.STOREFRONT_API_KEY) {
    return json(503, { message: 'The store is not connected yet.' });
  }
  const headers = new Headers({
    accept: 'application/json',
    authorization: `Bearer ${env.STOREFRONT_API_KEY}`,
  });
  const shopper = bearer(request.headers.get('authorization'));
  if (shopper) headers.set('x-shopper-token', shopper);
  // The balance check counts its tries per shopper's address; without this
  // every shopper would share the store worker's one.
  const client = request.headers.get('cf-connecting-ip');
  if (client) headers.set('x-client-ip', client);
  let body;
  if (hasBody(method)) {
    const sent = await request.json().catch(() => null);
    if (!sent || typeof sent !== 'object' || Array.isArray(sent)) {
      return json(422, { message: 'Send a JSON object.' });
    }
    delete sent.customerId;
    body = JSON.stringify(sent);
    headers.set('content-type', 'application/json');
  }
  return pass(`${base}/integrations/${cc}${path}${search}`, {
    method,
    headers,
    body,
  });
}

const hasBody = (method) => method !== 'GET' && method !== 'HEAD';

function countryOf(request, env) {
  const asked = (request.headers.get('x-store-country') ?? '').trim().toLowerCase();
  return /^[a-z]{2,3}$/.test(asked) ? asked : (env.API_COUNTRY ?? 'eg');
}

function bearer(header) {
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** The API's answer as it is, minus what only made sense between servers. */
async function pass(url, init) {
  const res = await fetch(url, init);
  const headers = new Headers(res.headers);
  for (const name of ['access-control-allow-origin', 'set-cookie']) {
    headers.delete(name);
  }
  return new Response(res.body, { status: res.status, headers });
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
