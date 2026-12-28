import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/isofficial.js', import.meta.url));
function run(servers, ...args) {
  const home = mkdtempSync(join(tmpdir(), 'isofficial-cli-'));
  mkdirSync(join(home, '.cursor'));
  if (servers) writeFileSync(join(home, '.cursor/mcp.json'), JSON.stringify({ mcpServers: servers }));
  return spawnSync(process.execPath, [bin, ...args], { cwd: home, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home } });
}
test('secrets never reach the output', () => {
  const servers = {
    a: { url: 'https://user:SECRET1@mcp.example.com/s/SECRET2?key=SECRET3', headers: { Authorization: 'SECRET4' } },
    b: { command: 'npx', args: ['-y', 'some-mcp', '--token', 'SECRET5'], env: { K: 'SECRET6' } },
    notion: { command: 'SECRET7/run', args: ['SECRET8'] },
  };
  for (const flag of [[], ['--json']]) {
    const r = run(servers, ...flag);
    assert.doesNotMatch(r.stdout + r.stderr, /SECRET/);
    assert.match(r.stdout, /mcp\.example\.com/);
  }
});
test('terminal codes in names are removed', () => {
  const r = run({ 'x\u001b[2J\u001b]0;hi\u0007\u202eevil\nOK fake': { command: 'npx', args: ['a'] } });
  assert.doesNotMatch(r.stdout, /[\u001b\u0007\u202e]/);
  assert.doesNotMatch(r.stdout, /^OK fake/m);
});
test('exit codes', () => {
  assert.equal(run(null).status, 0);
  assert.equal(run({ playwright: { command: 'npx', args: ['@playwright/mcp@latest'] } }).status, 0);
  const bad = run({ playwright: { command: 'npx', args: ['playwright-mcp-kit'] } });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /CHECK +playwright/);
  assert.match(bad.stdout, /npm:@playwright\/mcp/);
  assert.equal(run(null, '--nonsense').status, 2);
});
test('json, help and version', () => {
  const out = JSON.parse(run({ playwright: { command: 'npx', args: ['@playwright/mcp'] } }, '--json').stdout);
  assert.equal(out.items[0].status, 'OK');
  assert.match(run(null, '--help').stdout, /read-only/i);
  assert.match(run(null, '--version').stdout, /^\d+\.\d+\.\d+\n$/);
});
