import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../src/validate.js';

const list = JSON.parse(readFileSync(new URL('../data/list.json', import.meta.url)));
const good = () => ({ version: 1, entries: [{ name: 'a', type: 'skill', publisher: 'A', sources: [{ id: 'github:a/b', evidence: 'https://a.com/x' }], checkedOn: '2026-12-28' }] });
const broken = (fn) => { const l = good(); fn(l.entries[0], l); return validate(l); };

test('the real list follows the rules', () => { assert.deepEqual(validate(list), []); assert.ok(list.entries.length >= 25); });
test('a correct entry passes', () => assert.deepEqual(validate(good()), []));
test('mistakes are caught', () => {
  assert.match(broken((e) => { delete e.sources[0].evidence; })[0], /evidence/);
  assert.match(broken((e) => { e.sources[0].evidence = 'http://a.com'; })[0], /evidence/);
  assert.match(broken((e) => { e.sources[0].id = 'github:A/b'; })[0], /source/);
  assert.match(broken((e) => { e.sources = []; })[0], /source/);
  assert.match(broken((e) => { e.checkedOn = '2026-13-40'; })[0], /checkedOn/);
  assert.match(broken((e) => { e.nmae = 1; })[0], /nmae/);
  assert.match(broken((e, l) => { l.entries.push({ ...e }); })[0], /twice/);
  assert.match(broken((e, l) => { l.entries.push({ ...e, name: 'b', aliases: ['a'] }); })[0], /twice/);
});
