import test from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/compare.js';

const list = { entries: [
  { name: 'mcp-builder', type: 'skill', publisher: 'Anthropic', sources: [{ id: 'github:anthropics/skills' }] },
  { name: 'notion', type: 'mcp', aliases: ['notion-mcp-server'], publisher: 'Notion', sources: [{ id: 'npm:@notionhq/notion-mcp-server' }, { id: 'host:mcp.notion.com' }] },
] };
const c = (type, name, source, names = [name]) => compare({ type, name, names, source }, list);

test('official source', () => {
  assert.equal(c('skill', 'mcp-builder', 'github:anthropics/skills').status, 'OK');
  assert.equal(c('skill', 'mcp-builder', 'github:anthropics/skills').publisher, 'Anthropic');
  assert.equal(c('mcp', 'my-notes', 'host:mcp.notion.com').status, 'OK');
});
test('known name, different maker', () => {
  const r = c('skill', 'MCP-Builder', 'github:evil/kit');
  assert.equal(r.status, 'CHECK');
  assert.deepEqual(r.expected, ['github:anthropics/skills']);
  assert.equal(c('mcp', 'notion', 'npm:x').status, 'CHECK');
  assert.equal(c('mcp', 'n', 'npm:@evil/notion-mcp-server').status, 'CHECK');
  assert.equal(c('skill', 'x', 'github:evil/kit', ['x', 'mcp-builder']).status, 'CHECK');
});
test('other skills and repositories of a listed maker are recognised', () => {
  assert.deepEqual([c('skill', 'other', 'github:anthropics/skills')].map((r) => [r.status, r.publisher]), [['OK', 'Anthropic']]);
  assert.equal(c('skill', 'mcp-builder', 'github:anthropics/another-repo').status, 'OK');
});
test('an owner that only looks like a maker is not', () => {
  for (const s of ['github:anthropics-kit/skills', 'github:evil/anthropics', 'host:anthropics', 'npm:anthropics']) assert.notEqual(c('skill', 'mcp-builder', s).status, 'OK', s);
  assert.equal(c('mcp', 'x', 'npm:@notionhq-kit/notion-mcp-server').status, 'CHECK');
});
test('no recorded source is never OK', () => {
  const r = c('skill', 'mcp-builder', null);
  assert.equal(r.status, 'UNKNOWN');
  assert.match(r.note, /no source/i);
});
test('a skill name does not match an MCP entry', () => assert.equal(c('skill', 'notion', 'github:a/b').status, 'UNKNOWN'));
test('a second maker of the same name is shown as itself', () => {
  const two = { entries: [{ name: 'a', type: 'skill', publisher: 'One', sources: [{ id: 'github:one/a' }, { id: 'github:two/a', publisher: 'Two' }] }] };
  assert.equal(compare({ type: 'skill', name: 'a', names: ['a'], source: 'github:two/a' }, two).publisher, 'Two');
});
