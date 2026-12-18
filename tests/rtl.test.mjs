// The Arabic stylesheets are generated: they must match their source, and the flip must be right.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { flip, flipDecl, HEADER, SHEETS } from '../tools/rtl.mjs';

test('every .rtl.css is the current flip of its stylesheet (run node tools/rtl.mjs)', () => {
  for (const f of SHEETS) assert.equal(readFileSync(f.replace(/\.css$/, '.rtl.css'), 'utf8'), HEADER + flip(readFileSync(f, 'utf8')), f);
});

test('sides, shorthands, corners and slides are mirrored; selectors and variables are not', () => {
  assert.equal(flip('.drawer--left { left: 0; transform: translateX(-100%); }'), '.drawer--left { right: 0; transform: translateX(100%); }');
  assert.deepEqual(flipDecl('margin', '1px 2px 3px 4px'), ['margin', '1px 4px 3px 2px']);
  assert.deepEqual(flipDecl('border-radius', '1px 2px 3px 4px'), ['border-radius', '2px 1px 4px 3px']);
  assert.deepEqual(flipDecl('border-top-left-radius', '8px'), ['border-top-right-radius', '8px']);
  assert.deepEqual(flipDecl('text-align', 'left !important'), ['text-align', 'right !important']);
  assert.deepEqual(flipDecl('transform', 'translateX(var(--x))'), ['transform', 'translateX(calc(-1 * var(--x)))']);
  assert.deepEqual(flipDecl('--side', 'left'), ['--side', 'left']);
});
