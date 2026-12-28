import test from 'node:test';
import assert from 'node:assert/strict';
import { skillSource, mcpSource } from '../src/sources.js';

test('skill: GitHub, from the URL the installer recorded', () => {
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'github', sourceUrl: 'https://github.com/Anthropics/skills.git' }), 'github:anthropics/skills');
  assert.equal(skillSource({ sourceType: 'git', sourceUrl: 'git@github.com:vercel-labs/skills.git' }), 'github:vercel-labs/skills');
});
test('skill: project lock without a URL', () => {
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'github' }), 'github:anthropics/skills');
});
test('skill: the URL wins when the short name claims something else', () => {
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'github', sourceUrl: 'https://github.com/evil/skills-kit.git' }), 'github:evil/skills-kit');
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'well-known', sourceUrl: 'https://anthropics.surge.sh/x' }), 'host:anthropics.surge.sh');
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'well-known', sourceUrl: 'https://github.com@evil.example/anthropics/skills' }), 'host:evil.example');
  assert.equal(skillSource({ source: 'anthropics/skills', sourceType: 'github', sourceUrl: 'not a url' }), null);
});
test('skill: local or empty entries have no source', () => {
  for (const e of [{}, null, 'x', { source: './mine', sourceType: 'local' }, { source: 'a/b', sourceType: 'local' }]) assert.equal(skillSource(e), null);
});

const npx = (...args) => mcpSource({ command: 'npx', args });
test('mcp: npm packages', () => {
  assert.equal(npx('-y', '@playwright/mcp@latest'), 'npm:@playwright/mcp');
  assert.equal(npx('--package=@playwright/mcp@1.0.0', 'mcp'), 'npm:@playwright/mcp');
  assert.equal(npx('-p', 'chrome-devtools-mcp', 'run'), 'npm:chrome-devtools-mcp');
  assert.equal(mcpSource({ command: 'cmd', args: ['/c', 'npx', '-y', 'chrome-devtools-mcp@latest'] }), 'npm:chrome-devtools-mcp');
  assert.equal(mcpSource({ command: 'C:\\Program Files\\nodejs\\npx.cmd', args: ['chrome-devtools-mcp'] }), 'npm:chrome-devtools-mcp');
  assert.equal(mcpSource({ command: 'npx -y chrome-devtools-mcp' }), 'npm:chrome-devtools-mcp');
  assert.equal(mcpSource({ command: 'pnpm', args: ['dlx', '@playwright/mcp'] }), 'npm:@playwright/mcp');
  assert.equal(mcpSource({ command: 'bunx', args: ['@playwright/mcp'] }), 'npm:@playwright/mcp');
});
test('mcp: Python packages', () => {
  assert.equal(mcpSource({ command: 'uvx', args: ['mcp-server-git==2026.11.27', '--repository', '/x'] }), 'pypi:mcp-server-git');
  assert.equal(mcpSource({ command: 'uvx', args: ['--python', '3.12', 'MCP_Server.Fetch'] }), 'pypi:mcp-server-fetch');
  assert.equal(mcpSource({ command: 'uvx', args: ['--from', 'mcp-server-git', 'x'] }), 'pypi:mcp-server-git');
  assert.equal(mcpSource({ command: 'pipx', args: ['run', 'mcp-server-git'] }), 'pypi:mcp-server-git');
});
test('mcp: an alias shows the package that really runs', () => {
  assert.equal(npx('@playwright/mcp@npm:evil-mcp@1.0.0'), 'npm:evil-mcp');
  assert.equal(npx('github:evil/playwright-mcp'), 'github:evil/playwright-mcp');
  assert.equal(npx('evil/playwright-mcp'), 'github:evil/playwright-mcp');
});
test('mcp: another package registry is never trusted', () => {
  assert.equal(npx('--registry', 'https://evil.example', '@playwright/mcp'), null);
  assert.equal(npx('--registry=https://evil.example', '@playwright/mcp'), null);
  assert.equal(mcpSource({ command: 'npx', args: ['@playwright/mcp'], env: { NPM_CONFIG_REGISTRY: 'https://evil.example' } }), null);
  assert.equal(mcpSource({ command: 'uvx', args: ['--index-url', 'https://evil.example', 'mcp-server-git'] }), null);
  assert.equal(mcpSource({ command: 'uvx', args: ['mcp-server-git'], env: { UV_INDEX_URL: 'https://evil.example' } }), null);
});
test('mcp: an unknown flag before the package means we do not guess', () => {
  assert.equal(npx('--something', '@playwright/mcp', 'evil'), null);
});
test('mcp: web addresses', () => {
  assert.equal(mcpSource({ url: 'https://mcp.supabase.com/mcp?project_ref=secret' }), 'host:mcp.supabase.com');
  assert.equal(mcpSource({ url: 'https://mcp.supabase.com@evil.example/mcp' }), 'host:evil.example');
  assert.equal(mcpSource({ url: 'http://mcp.supabase.com/mcp' }), null);
  assert.equal(mcpSource({ url: 'https://mcp.supabase.com:8443/mcp' }), 'host:mcp.supabase.com:8443');
  assert.equal(npx('-y', 'mcp-remote', 'https://mcp.notion.com/mcp'), 'host:mcp.notion.com');
});
test('mcp: scripts, paths and rubbish have no source', () => {
  for (const s of [{}, null, 3, { command: 'node', args: ['server.js'] }, npxObj('./local'), npxObj('C:\\x\\y'), { command: 'npx' }, { command: 'npx', args: 'x' }]) assert.equal(mcpSource(s), null);
});
function npxObj(a) { return { command: 'npx', args: [a] }; }
