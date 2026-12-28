import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEvidence } from '../src/evidence.js';

const list = (id) => ({ entries: [{ name: 'x', sources: [{ id, evidence: 'https://a.com/x' }] }] });
const page = (text, more = {}) => async () => ({ ok: true, url: 'https://a.com/x', text: async () => text, ...more });

test('finds the source on the page', async () => {
  assert.deepEqual(await checkEvidence(list('github:a/b'), page('<a href="https://github.com/A/B">')), []);
  assert.deepEqual(await checkEvidence(list('github:a/b'), page('git clone https://github.com/a/b.git')), []);
  assert.deepEqual(await checkEvidence(list('npm:@a/b'), page('npx @a/b@latest')), []);
  assert.deepEqual(await checkEvidence(list('npm:@a/b'), page('Use @a/b.')), []);
});
test('a longer name is not evidence', async () => {
  for (const t of ['github.com/a/b-kit', 'github.com/xa/b', 'nothing', 'a/b.evil']) assert.equal((await checkEvidence(list('github:a/b'), page(t))).length, 1, t);
});
test('dead pages and pages that moved to another site are reported', async () => {
  assert.match((await checkEvidence(list('github:a/b'), page('a/b', { ok: false, status: 404 })))[0], /404/);
  assert.match((await checkEvidence(list('github:a/b'), page('a/b', { url: 'https://evil.example/' })))[0], /evil\.example/);
  assert.match((await checkEvidence(list('github:a/b'), async () => { throw new Error('offline'); }))[0], /offline/);
});
