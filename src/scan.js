// Finds installed skills and configured MCP servers. Only reads files.
import { closeSync, openSync, readFileSync, readSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { skillSource, mcpSource } from './sources.js';

const SKILL_FOLDERS = ['.agents/skills', '.claude/skills', '.codex/skills', '.cursor/skills'];
const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

function readJson(file, label, warnings) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch (e) {
    if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') warnings.push(`Could not open ${label} (${e.code}).`);
    return {};
  }
  try {
    const data = JSON.parse(text.replace(/^\ufeff/, ''));
    if (isObject(data)) return data;
  } catch { /* reported below; the parser's message could quote a secret */ }
  warnings.push(`Could not read ${label}: it is not valid JSON.`);
  return {};
}

const folders = (dir) => {
  try { return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink()).map((d) => d.name); } catch { return []; }
};

function nameInSkill(file) {
  const start = Buffer.alloc(4096);
  try {
    const fd = openSync(file, 'r');
    try { readSync(fd, start, 0, start.length, 0); } finally { closeSync(fd); }
  } catch { return null; }
  const front = /^\ufeff?---\r?\n([\s\S]*?)(\r?\n---|$)/.exec(start.toString('utf8').replace(/\0+$/, ''));
  const line = front && /^name:[ \t]*(.+?)[ \t]*\r?$/m.exec(front[1]);
  return line ? line[1].replace(/^(["'])(.*)\1$/, '$2') : null;
}

function skills(root, lockFile, where, warnings) {
  const locked = readJson(lockFile, `the ${where} skills record`, warnings).skills;
  const record = isObject(locked) ? locked : {};
  const found = new Map();
  for (const folder of SKILL_FOLDERS) {
    for (const name of folders(join(root, folder))) {
      const file = join(root, folder, name, 'SKILL.md');
      if (!existsSync(file)) continue;
      const entry = Object.hasOwn(record, name) ? record[name] : null;
      const item = found.get(name) ?? { type: 'skill', name, names: [name], source: skillSource(entry), where };
      for (const other of [entry?.skillName, nameInSkill(file)]) {
        if (typeof other === 'string' && !item.names.includes(other)) item.names.push(other);
      }
      found.set(name, item);
    }
  }
  return [...found.values()];
}

function desktopConfigs(home, env, platform) {
  const file = 'claude_desktop_config.json';
  if (platform === 'darwin') return [join(home, 'Library/Application Support/Claude', file)];
  if (platform !== 'win32') return [];
  const packages = env.LOCALAPPDATA ? join(env.LOCALAPPDATA, 'Packages') : null;
  return [
    ...(env.APPDATA ? [join(env.APPDATA, 'Claude', file)] : []),
    // The Microsoft Store style install keeps its own copy.
    ...(packages ? folders(packages).filter((n) => n.startsWith('Claude_')).map((n) => join(packages, n, 'LocalCache/Roaming/Claude', file)) : []),
  ];
}

export function scan({ home, cwd, env = {}, platform = process.platform }) {
  const warnings = [];
  const items = [];
  const inProject = resolve(home) !== resolve(cwd);

  const state = env.XDG_STATE_HOME;
  items.push(...skills(home, state ? join(state, 'skills', '.skill-lock.json') : join(home, '.agents/.skill-lock.json'), 'global', warnings));
  if (inProject) items.push(...skills(cwd, join(cwd, 'skills-lock.json'), 'project', warnings));

  const servers = (map, where) => {
    for (const [name, server] of Object.entries(isObject(map) ? map : {})) {
      items.push({ type: 'mcp', name, names: [name], source: mcpSource(server), where });
    }
  };
  for (const file of desktopConfigs(home, env, platform)) servers(readJson(file, 'the Claude Desktop settings', warnings).mcpServers, 'Claude Desktop');
  const code = readJson(join(home, '.claude.json'), 'the Claude Code settings', warnings);
  servers(code.mcpServers, 'Claude Code');
  for (const project of Object.values(isObject(code.projects) ? code.projects : {})) servers(project?.mcpServers, 'Claude Code project');
  servers(readJson(join(home, '.cursor/mcp.json'), 'the Cursor settings', warnings).mcpServers, 'Cursor');
  if (inProject) {
    servers(readJson(join(cwd, '.mcp.json'), "this project's .mcp.json", warnings).mcpServers, 'project');
    servers(readJson(join(cwd, '.cursor/mcp.json'), "this project's Cursor settings", warnings).mcpServers, 'project (Cursor)');
  }
  return { items, warnings };
}
