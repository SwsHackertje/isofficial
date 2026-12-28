// Turns "how was this installed" into one source id:
//   github:owner/repo · npm:package · pypi:package · host:name
// null means we cannot tell. When in doubt this file answers null, never a guess.

const REPO = /^[a-z0-9-]+\/[a-z0-9._-]+$/i;
const NPM_NAME = /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/i;
const PYPI_NAME = /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/i;

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const github = (path) => {
  const repo = path.replace(/^\/+/, '').split(/[/#?]/).slice(0, 2).join('/').replace(/\.git$/i, '');
  return REPO.test(repo) ? `github:${repo.toLowerCase()}` : null;
};

function fromUrl(text) {
  const ssh = /^(?:ssh:\/\/)?git@github\.com[:/](.+)$/i.exec(text);
  if (ssh) return github(ssh[1]);
  let url;
  try { url = new URL(text.replace(/^git\+/, '')); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  return url.host === 'github.com' ? github(url.pathname) : `host:${url.host}`;
}

/** Source of a skill, from its entry in the lock file of the `skills` installer. */
export function skillSource(entry) {
  if (!isObject(entry) || entry.sourceType === 'local') return null;
  // The URL is what was really downloaded; `source` is only a label.
  if (typeof entry.sourceUrl === 'string' && entry.sourceUrl) return fromUrl(entry.sourceUrl);
  if (typeof entry.source !== 'string') return null;
  if (entry.sourceType === 'github' && REPO.test(entry.source)) return github(entry.source);
  return /^https:\/\//.test(entry.source) ? fromUrl(entry.source) : null;
}

function npm(spec) {
  const alias = spec.indexOf('npm:');
  if (alias !== -1) spec = spec.slice(alias + 4); // "nice-name@npm:real-package"
  if (/^github:/i.test(spec)) return github(spec.slice(7));
  if (/^(git\+|git@|ssh:|https?:)/i.test(spec)) return fromUrl(spec);
  if (/^[.~/]|\\|^[a-z]:/i.test(spec)) return null;
  if (!spec.startsWith('@') && spec.includes('/')) return github(spec); // npm's owner/repo shorthand
  const name = spec.replace(/(?!^)@.*$/, '');
  return NPM_NAME.test(name) ? `npm:${name.toLowerCase()}` : null;
}

function pypi(spec) {
  if (/^(git\+|https?:)/i.test(spec)) return fromUrl(spec);
  const name = spec.replace(/\[.*$|[@=<>!~; ].*$/, '');
  return PYPI_NAME.test(name) ? `pypi:${name.toLowerCase().replace(/[-_.]+/g, '-')}` : null;
}

const NODE = { parse: npm, plain: ['-y', '--yes', '-q', '--quiet', '--silent', '--bun'], value: [], pkg: ['-p', '--package'] };
const PYTHON = { parse: pypi, plain: ['-q', '--quiet', '--isolated', '--refresh'], value: ['--python', '-p', '--with'], pkg: ['--from', '--spec'] };
const RUNNERS = {
  npx: NODE, bunx: NODE, uvx: PYTHON,
  'pnpm dlx': NODE, 'yarn dlx': NODE, 'npm exec': NODE, 'bun x': NODE,
  'pipx run': PYTHON, 'uv tool run': PYTHON,
};

function words(server) {
  if (typeof server.command !== 'string') return [];
  const args = Array.isArray(server.args) ? server.args.filter((a) => typeof a === 'string') : [];
  // Some people put the whole line in "command".
  const command = args.length === 0 ? server.command.trim().split(/\s+/) : [server.command];
  const all = [...command, ...args];
  const base = (w) => w.split(/[\\/]/).pop().toLowerCase().replace(/\.(cmd|exe|ps1)$/, '');
  if (base(all[0]) === 'cmd' && /^\/c$/i.test(all[1] ?? '')) all.splice(0, 2);
  if (all.length) all[0] = base(all[0]);
  return all;
}

/** Source of an MCP server, from its entry in a client's settings. */
export function mcpSource(server) {
  if (!isObject(server)) return null;
  if (typeof server.url === 'string') return fromUrl(server.url);
  // Packages from another registry can carry any name, also an official one.
  if (isObject(server.env) && Object.keys(server.env).some((k) => /registry|index/i.test(k) && /^(npm|bun|yarn|pnpm|uv|pip)/i.test(k))) return null;

  const all = words(server);
  const size = [3, 2, 1].find((n) => all.length > n && Object.hasOwn(RUNNERS, all.slice(0, n).join(' ')));
  if (!size) return null;
  const runner = RUNNERS[all.slice(0, size).join(' ')];
  const args = all.slice(size);

  let source;
  for (let i = 0; i < args.length && source === undefined; i++) {
    const [flag, inline] = args[i].startsWith('--') ? args[i].split(/=(.*)/s) : [args[i]];
    if (runner.pkg.includes(flag)) source = runner.parse(inline ?? args[i + 1] ?? '');
    else if (runner.value.includes(flag)) i += inline === undefined ? 1 : 0;
    else if (args[i].startsWith('-')) { if (!runner.plain.includes(flag)) return null; }
    else source = runner.parse(args[i]);
  }
  if (source === 'npm:mcp-remote') { // a bridge: what counts is the address behind it
    const address = args.find((a) => /^https?:\/\//.test(a));
    return address ? fromUrl(address) : source;
  }
  // A registry flag can also follow the package when --package is used.
  if (args.some((a) => /^--(registry|index|index-url|default-index|extra-index-url)(=|$)/.test(a))) return null;
  return source ?? null;
}
