# isofficial v1 Implementation Plan

**Goal:** An open list of who officially publishes well-known agent skills and MCP servers, plus a read-only command that compares a computer with that list.

**Architecture:** `data/list.json` is the product; everything else reads it. `src/sources.js` turns lock entries and MCP configs into a source id, `src/scan.js` finds what is installed, `src/compare.js` decides, `src/format.js` prints. The list ships inside the package, so a scan needs no network.

**Tech stack:** Node 20+, ES modules, `node:test`, no dependencies.

## Global constraints

- Read-only: never write, delete, run a skill, start a server or use the network during a scan.
- Never print arguments, environment values, headers, or anything of a URL except its host.
- Three outcomes only: `OK`, `CHECK`, `UNKNOWN`. Never the words "safe" or "malware" about an item.
- Every source in the list has its own evidence link on a page the publisher controls.
- Windows and macOS. MIT. English text.

## Source ids

`github:owner/repo` · `npm:package` · `pypi:package` · `host:name` (https only). Lower case.

## Review focus

1. A broken or half-written config file: warn and carry on with the rest.
2. Terminal escape codes in a skill or server name: strip them.
3. A secret in a server URL, argument or variable: never in any output.
4. A source that only looks official (`https://official@evil.host`, npm aliases, another package registry): never `OK`.
5. A skill copied by hand under a well-known name: `UNKNOWN` with a note, never `OK`.

## Tasks

1. `src/sources.js` — `skillSource(entry)`, `mcpSource(server)` -> `string | null`
2. `src/scan.js` — `scan({home, cwd, env, platform})` -> `{items, warnings}`; item = `{type, name, names, source, where}`
3. `src/compare.js` — `compare(item, list)` -> `{...item, status, publisher, expected, note}`
4. `src/format.js`, `bin/isofficial.js` — text, `--json`, exit 0 / 1 (something to check) / 2 (error)
5. `src/validate.js`, `scripts/` — list rules in tests and CI, evidence check over the network
6. `data/list.json` with 25 entries, README, contributing guide, workflow
