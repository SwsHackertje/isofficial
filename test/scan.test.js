import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { scan } from '../src/scan.js';

function world(files) {
  const root = mkdtempSync(join(tmpdir(), 'isofficial-'));
  for (const d of ['home', 'project']) mkdirSync(join(root, d));
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), typeof c === 'string' ? c : JSON.stringify(c));
  }
  return { home: join(root, 'home'), cwd: join(root, 'project'), env: {}, platform: 'linux', root };
}
const lock = (name, repo) => ({ version: 3, skills: { [name]: { source: repo, sourceType: 'github', sourceUrl: `https://github.com/${repo}.git` } } });
const pick = (r) => r.items.map((i) => [i.type, i.name, i.source]);

test('skills: recorded source, and hand-copied skills without one', () => {
  const r = scan(world({
    'home/.agents/.skill-lock.json': lock('frontend-design', 'anthropics/skills'),
    'home/.claude/skills/frontend-design/SKILL.md': '---\nname: frontend-design\n---\n',
    'home/.agents/skills/frontend-design/SKILL.md': '---\nname: frontend-design\n---\n',
    'home/.claude/skills/mine/SKILL.md': '---\nname: "mcp-builder"\n---\n',
  }));
  assert.deepEqual(pick(r), [['skill', 'frontend-design', 'github:anthropics/skills'], ['skill', 'mine', null]]);
  assert.deepEqual(r.items[1].names, ['mine', 'mcp-builder']);
});
test('skills: a project skill is not covered by the global record', () => {
  const r = scan(world({
    'home/.agents/.skill-lock.json': lock('frontend-design', 'anthropics/skills'),
    'home/.claude/skills/frontend-design/SKILL.md': 'x',
    'project/.claude/skills/frontend-design/SKILL.md': 'x',
  }));
  assert.deepEqual(r.items.map((i) => i.source).sort(), ['github:anthropics/skills', null].sort());
});
test('skills: a renamed skill keeps its original name', () => {
  const l = lock('ui', 'anthropics/skills'); l.skills.ui.skillName = 'frontend-design';
  const r = scan(world({ 'project/skills-lock.json': l, 'project/.agents/skills/ui/SKILL.md': 'x' }));
  assert.deepEqual(r.items[0].names, ['ui', 'frontend-design']);
});
test('skills: XDG_STATE_HOME moves the global record', () => {
  const w = world({ 'state/skills/.skill-lock.json': lock('a', 'x/y'), 'home/.claude/skills/a/SKILL.md': 'x' });
  assert.equal(scan({ ...w, env: { XDG_STATE_HOME: join(w.root, 'state') } }).items[0].source, 'github:x/y');
});
test('mcp: reads every client, on Mac and Windows', () => {
  const s = (p) => ({ mcpServers: { [p]: { command: 'npx', args: ['-y', p] } } });
  const files = {
    'home/Library/Application Support/Claude/claude_desktop_config.json': s('mac-one'),
    'home/AppData/Claude/claude_desktop_config.json': s('win-one'),
    'home/Local/Packages/Claude_abc/LocalCache/Roaming/Claude/claude_desktop_config.json': s('store-one'),
    'home/.cursor/mcp.json': s('cursor-one'),
    'project/.mcp.json': s('project-one'),
  };
  const w = world(files);
  writeFileSync(join(w.home, '.claude.json'), JSON.stringify({ ...s('code-one'), projects: { [w.cwd]: s('code-project'), '/other': s('other-project') } }));
  const names = (o) => scan({ ...w, ...o }).items.map((i) => i.name).sort();
  assert.deepEqual(names({ platform: 'darwin' }), ['code-one', 'code-project', 'cursor-one', 'mac-one', 'other-project', 'project-one']);
  assert.deepEqual(names({ platform: 'win32', env: { APPDATA: join(w.home, 'AppData'), LOCALAPPDATA: join(w.home, 'Local') } }),
    ['code-one', 'code-project', 'cursor-one', 'other-project', 'project-one', 'store-one', 'win-one']);
});
test('a broken file gives a warning and the rest is still read', () => {
  const r = scan(world({
    'home/.cursor/mcp.json': '{ "mcpServers": ',
    'home/.agents/.skill-lock.json': '[]',
    'project/.mcp.json': '\ufeff{"mcpServers":{"ok":{"command":"npx","args":["a"]},"bad":null}}',
  }));
  assert.equal(r.warnings.length, 2);
  assert.match(r.warnings.join(), /Cursor/);
  assert.deepEqual(r.items.map((i) => i.name), ['ok', 'bad']);
});
test('an empty computer is fine', () => assert.deepEqual(scan(world({})), { items: [], warnings: [] }));
