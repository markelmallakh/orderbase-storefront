// shared/torta-i18n.js: what the Arabic store says for the store's own words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

function load(stored, search = '') {
  const store = { 'ob-torta-lang': stored };
  const links = [{ h: 'assets/styles.css', getAttribute() { return this.h; }, setAttribute(_, v) { this.h = v; } },
                 { h: 'https://fonts.googleapis.com/css2?x', getAttribute() { return this.h; }, setAttribute(_, v) { this.h = v; } }];
  const ctx = { window: {}, location: { search, href: 'https://x/a' + search },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { documentElement: {}, readyState: 'loading', addEventListener() {}, querySelectorAll: () => links }, URL };
  vm.createContext(ctx);
  for (const f of ['shared/torta-ar.js', 'shared/torta-i18n.js']) vm.runInContext(readFileSync(f, 'utf8'), ctx);
  return { ...ctx, links, store };
}

test('English by default: nothing changes', () => {
  const c = load(null);
  assert.equal(c.document.documentElement.dir, 'ltr');
  assert.equal(c.window.TortaI18n.t('Add to cart'), 'Add to cart');
  assert.equal(c.links[0].h, 'assets/styles.css');
});

test('?lang=ar is remembered, turns the page right-to-left and loads the mirrored sheets', () => {
  const c = load(null, '?lang=ar');
  assert.equal(c.store['ob-torta-lang'], 'ar');
  assert.equal(c.document.documentElement.lang, 'ar');
  assert.equal(c.document.documentElement.dir, 'rtl');
  assert.equal(c.links[0].h, 'assets/styles.rtl.css');
  assert.equal(c.links[1].h, 'https://fonts.googleapis.com/css2?x');
});

test('words, prices, counts and names inside sentences all translate; unknown words stay', () => {
  const { t } = load('ar').window.TortaI18n;
  assert.equal(t('Add to cart'), load('ar').window.TortaAR['Add to cart']);
  assert.equal(t('EGP 1,100'), '1,100 ج.م');
  assert.equal(t('Shop all تورت'), 'تسوّق كل تورت');
  assert.equal(t('4.2 · 17 reviews'), '4.2 · 17 تقييمات');
  assert.equal(t('Something nobody wrote down'), 'Something nobody wrote down');
});
