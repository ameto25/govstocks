import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suspiciousEmpty } from '../lib/guards.js';

test('records returned: never suspicious', () => {
  assert.equal(suspiciousEmpty({ count: 5, prevCount: 4000, prevYear: 2026, year: 2026 }), false);
});
test('first run ever: empty is fine', () => {
  assert.equal(suspiciousEmpty({ count: 0, prevCount: 0, prevYear: null, year: 2026 }), false);
});
test('same year, suddenly empty: suspicious', () => {
  assert.equal(suspiciousEmpty({ count: 0, prevCount: 4074, prevYear: 2026, year: 2026 }), true);
});
test('January 1st: last year had trades, this year has none yet', () => {
  assert.equal(suspiciousEmpty({ count: 0, prevCount: 4074, prevYear: 2026, year: 2027 }), false);
});
test('unknown previous year: stay careful', () => {
  assert.equal(suspiciousEmpty({ count: 0, prevCount: 10, prevYear: undefined, year: 2027 }), true);
});
