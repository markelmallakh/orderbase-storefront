// node --test tests/
// shared/torta-slots.js: the admin's times and branch stock, as the checkout and cart read them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../shared/torta-slots.js', import.meta.url), 'utf8');

function load(answers) {
  const asked = [];
  const store = new Map();
  const window = {
    TortaLive: {
      get(path) {
        asked.push(path);
        const hit = Object.keys(answers).find((k) => path.startsWith(k));
        return hit ? Promise.resolve(answers[hit]) : Promise.reject(new Error('not covered'));
      },
      quoteLine: (l) => ({ productId: l.id, variationId: l.v ?? null }),
    },
  };
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
  };
  vm.runInNewContext(SRC, { window, localStorage, Date, JSON, Math });
  return { S: window.TortaSlots, asked, store };
}

const day = (over) => ({ date: '2027-01-07', closed: null, specialDay: null, slots: [], full: 0, ...over });

test('a holiday says it is closed, by the name the admin gave it', () => {
  const { S } = load({});
  assert.equal(S.why(day({ closed: 'special_day', specialDay: { label: 'Coptic Christmas', closed: true } })), 'Closed for Coptic Christmas');
  assert.equal(S.why(day({ closed: 'closed_day' })), 'We’re closed this day. Choose another.');
  assert.equal(S.why(day({ full: 3 })), 'Every time this day is taken. Choose another.');
  assert.equal(S.why(day({ slots: [{ start: 'x', end: 'y' }], specialDay: { label: 'New Year’s Eve', closed: false } })), 'Special hours for New Year’s Eve');
  assert.equal(S.why(day({ slots: [{ start: 'x', end: 'y' }] })), null);
});

test('a window reads in the branch’s own time zone', () => {
  const { S } = load({});
  const slot = { start: '2027-01-15T08:00:00.000Z', end: '2027-01-15T10:00:00.000Z' };
  assert.equal(S.label(slot, 'Africa/Cairo'), '10:00 AM – 12:00 PM');
});

test('delivery windows are asked for the pin; pickup times for the branch', async () => {
  const { S, asked } = load({ 'public/delivery-slots': { data: { days: [] } }, 'public/branches/4/pickup-slots': { data: { slotsOn: false, days: [] } } });
  const d = await S.delivery({ lat: 30.05, lng: 31.2 });
  await S.pickup(4);
  assert.deepEqual(asked, ['public/delivery-slots?lat=30.05&lng=31.2&days=7', 'public/branches/4/pickup-slots?days=7']);
  assert.equal(d.slotsOn, true);
});

test('a line the branch switched off is off — the whole product, or that size only', async () => {
  const { S } = load({ 'public/availability': { data: { branchId: 4, unavailable: [{ productId: 10, variationId: null }, { productId: 11, variationId: 2 }] } } });
  assert.equal(S.off({ id: 10 }), false, 'nothing known before the checkout asks');
  assert.equal(await S.check({ branchId: 4 }), 4);
  assert.equal(S.off({ id: 10, v: 5 }), true);
  assert.equal(S.off({ id: 11, v: 2 }), true);
  assert.equal(S.off({ id: 11, v: 3 }), false);
  assert.equal(S.off({ id: 12 }), false);
});

test('an address no branch serves forgets what an earlier branch had off', async () => {
  const { S, store } = load({ 'public/availability?branchId': { data: { branchId: 4, unavailable: [{ productId: 10, variationId: null }] } } });
  await S.check({ branchId: 4 });
  await assert.rejects(S.check({ lat: 1, lng: 1 }));
  assert.equal(S.off({ id: 10 }), false);
  assert.equal(store.get('ob-torta-unavailable'), 'null');
});
