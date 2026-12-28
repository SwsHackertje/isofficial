<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SwsHackertje/isofficial/main/docs/logo-dark.svg">
    <img alt="isofficial" src="https://raw.githubusercontent.com/SwsHackertje/isofficial/main/docs/logo-light.svg" height="84">
  </picture>
</h1>

<p align="center"><b>Do your agent skills and MCP servers come from the maker you think they do?</b></p>

<p align="center">
  <a href="https://www.npmjs.com/package/isofficial"><img alt="npm version" src="https://img.shields.io/npm/v/isofficial.svg"></a>
  <a href="https://github.com/SwsHackertje/isofficial/actions/workflows/check.yml"><img alt="Check" src="https://github.com/SwsHackertje/isofficial/actions/workflows/check.yml/badge.svg"></a>
  <a href="https://github.com/SwsHackertje/isofficial/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen.svg">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#limits">Limits</a> ·
  <a href="#use-the-list-in-your-own-tool">Use the list</a> ·
  <a href="#contributing">Contributing</a>
</p>

Anyone can publish a skill or MCP server under a well-known name. In December 2026, [JFrog reported about 9,100 malicious skills](https://letsdatascience.com/news/jfrog-finds-9100-malicious-skills-on-skillssh-spreading-wind-260d4c7b) on one public directory, and many copied popular names.

isofficial is two things:

- **[An open list](https://github.com/SwsHackertje/isofficial/blob/main/data/list.json)** of who really publishes well-known skills and MCP servers, with evidence for every source.
- **A small command** that compares your computer with that list.

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npx isofficial@latest
```

```
CHECK    notion           mcp    from npm:notion-mcp-kit, but Notion publishes it at host:mcp.notion.com or npm:@notionhq/notion-mcp-server
OK       frontend-design  skill  Anthropic (github:anthropics/skills)
OK       playwright       mcp    Microsoft (npm:@playwright/mcp)
UNKNOWN  my-skill         skill  no source recorded

1 to check. A different maker can also be an honest copy: look at the source and decide.
OK means it comes from its maker. It does not mean the code is safe.
```

| Result | Meaning | What to do |
| --- | --- | --- |
| `OK` | It comes from a maker in the list. The maker is shown, so check that it is the one you expect. | Nothing. |
| `CHECK` | A known name from someone else. | Look at the source. It can be an honest copy. |
| `UNKNOWN` | Not in the list, or no source was recorded. | Look it up yourself, or [suggest it](https://github.com/SwsHackertje/isofficial/issues/new/choose). |

### Options

| Option | What it does |
| --- | --- |
| `--json` | Prints the result as JSON, for scripts. |
| `--help` | Shows the help text. |
| `--version` | Shows the version. |

The exit code is `0` when there is nothing to check, `1` when there is, and `2` after an error.

## How it works

```mermaid
flowchart LR
  A["Installed skills<br/>and their recorded source"] --> C{"Compare"}
  B["MCP settings<br/>package or web address"] --> C
  L["data/list.json<br/>makers + evidence"] --> C
  C --> O["OK"]
  C --> K["CHECK"]
  C --> U["UNKNOWN"]
```

- **Skills:** the [`skills`](https://www.npmjs.com/package/skills) installer records where each skill came from. isofficial reads that record for skills in `.agents`, `.claude`, `.codex` and `.cursor`.
- **MCP servers:** isofficial reads the package name or web address from the settings of Claude Desktop, Claude Code and Cursor.
- **Makers:** a GitHub organization or an npm scope belongs to one maker. If `expo/skills` is in the list, other repositories of `expo` are recognised as Expo too. The same goes for regional addresses: with `mcp.notion.com` in the list, `mcp.eu.notion.com` is Notion.
- **Tricks:** npm aliases, addresses such as `https://mcp.notion.com@evil.example` and packages from another registry are never reported as `OK`.

## Privacy

A check is read-only. It changes nothing, runs nothing it finds and uses no network, because the list is part of the package. Arguments, keys and full web addresses from your settings are never printed.

## Limits

- **`OK` does not mean safe.** isofficial never looks inside the code.
- It trusts the installer's record. It does not notice files that were changed afterwards, and malware already on a computer could change that record.
- Skills copied by hand have no recorded source, so they are always `UNKNOWN`.
- It does not see skills inside plugins, servers in Codex's TOML settings, connectors you added on a website, or a package registry set in `.npmrc`.
- The list is young: 2,694 skills and 137 MCP servers from 229 makers so far.

## Use the list in your own tool

```js
import list from 'isofficial/list.json' with { type: 'json' };
```

[`data/list.json`](https://github.com/SwsHackertje/isofficial/blob/main/data/list.json) is plain JSON under the MIT license. An entry looks like this:

```json
{
  "name": "playwright",
  "type": "mcp",
  "aliases": ["playwright-mcp"],
  "publisher": "Microsoft",
  "sources": [
    { "id": "npm:@playwright/mcp", "evidence": "https://playwright.dev/docs/getting-started-mcp" }
  ],
  "checkedOn": "2026-12-28"
}
```

A source is `github:owner/repo`, `npm:package`, `pypi:package` or `host:mcp.example.com`.

## Contributing

The list gets better with every maker that is added. It takes one entry and one link to the maker's own page.

- **No code:** [suggest a maker or report a mistake](https://github.com/SwsHackertje/isofficial/issues/new/choose).
- **With a pull request:** read [CONTRIBUTING.md](https://github.com/SwsHackertje/isofficial/blob/main/CONTRIBUTING.md) first.

To work on the program:

```sh
git clone https://github.com/SwsHackertje/isofficial.git
cd isofficial
npm test
```

Found a security problem? See [SECURITY.md](https://github.com/SwsHackertje/isofficial/blob/main/SECURITY.md).

## About

isofficial is an independent community project. It is not affiliated with the makers in the list, and being listed is not an endorsement. Maintained by [@SwsHackertje](https://github.com/SwsHackertje) and built with help from Claude.

[MIT license](https://github.com/SwsHackertje/isofficial/blob/main/LICENSE)
