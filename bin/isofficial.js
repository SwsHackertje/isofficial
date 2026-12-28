#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { scan } from '../src/scan.js';
import { compare } from '../src/compare.js';
import { clean, formatText } from '../src/format.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const HELP = `isofficial: do your agent skills and MCP servers come from the maker you think they do?

Usage: isofficial [--json]

  --json       print the result as JSON
  --version    print the version
  --help       print this text

Read-only: it changes nothing, runs nothing it finds and uses no network.
Exit code 0: nothing to check. 1: something to check. 2: error.
`;

const args = process.argv.slice(2);
const unknown = args.find((a) => !['--json', '--help', '-h', '--version'].includes(a));
if (unknown) {
  process.stderr.write(`Unknown option: ${clean(unknown)}\n\n${HELP}`);
  process.exitCode = 2;
} else if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(HELP);
} else if (args.includes('--version')) {
  process.stdout.write(`${load('../package.json').version}\n`);
} else {
  try {
    const list = load('../data/list.json');
    const { items, warnings } = scan({ home: homedir(), cwd: process.cwd(), env: process.env });
    const results = items.map((item) => compare(item, list));
    process.stdout.write(args.includes('--json')
      ? `${JSON.stringify({ items: results.map((r) => ({ ...r, name: clean(r.name), names: r.names.map(clean) })), warnings }, null, 2)}\n`
      : formatText(results, warnings));
    process.exitCode = results.some((r) => r.status === 'CHECK') ? 1 : 0;
  } catch (e) {
    process.stderr.write(`isofficial stopped: ${clean(e.message)}\n`);
    process.exitCode = 2;
  }
}
