const ids = (entry) => entry.sources.map((s) => s.id);
const bare = (source) => /^(?:npm:(?:@[^/]+\/)?|pypi:)(.+)$/.exec(source ?? '')?.[1];

/** The part of a source that only its maker can publish under, or undefined. */
function home(source) {
  const [, org] = /^(github:[^/]+)\//.exec(source) ?? /^(npm:@[^/]+)\//.exec(source) ?? [];
  // mcp.eu.notion.com, mcp-eu.notion.com and docs.mcp.notion.com belong with mcp.notion.com.
  // Other subdomains do not count: some makers let customers publish there.
  const [, domain] = /^host:(?:mcp(?:-[a-z0-9]+)?|mcp\.[a-z0-9-]+|[a-z0-9-]+\.mcp)\.([a-z0-9-]+\.[a-z]{2,})$/.exec(source) ?? [];
  // "com.au" is not a maker.
  return org ?? (domain && !/^(com?|net|org|gov|edu|ac)\./.test(domain) ? `host:${domain}` : undefined);
}

/** Who is behind this source, according to the list? */
function makerOf(source, entries) {
  if (!source) return undefined;
  const known = entries.flatMap((e) => e.sources.map((s) => ({ id: s.id, publisher: s.publisher ?? e.publisher })));
  const exact = known.find((s) => s.id === source);
  if (exact) return exact.publisher;
  const at = home(source);
  // docs.mcp.example.com alone proves nothing: a hosting company gives every customer such a name.
  const own = known.filter((s) => at && home(s.id) === at && !/^host:(?!mcp[.-])/.test(s.id));
  const makers = new Set(own.map((s) => s.publisher));
  return makers.size === 1 ? [...makers][0] : undefined;
}

/** OK: from a maker in the list. CHECK: a known name from someone else. UNKNOWN: we cannot say. */
export function compare(item, list) {
  const names = new Set(item.names.map((n) => n.toLowerCase()));
  // For servers the package name also makes a claim, whatever the user called it.
  if (item.type === 'mcp' && bare(item.source)) names.add(bare(item.source));
  const named = list.entries.filter((e) => e.type === item.type && [e.name, ...(e.aliases ?? [])].some((n) => names.has(n)));

  // Two makers can use the same name: prefer the entry that lists this source.
  const publisher = makerOf(item.source, named) ?? makerOf(item.source, list.entries);
  if (publisher) return { ...item, status: 'OK', publisher };
  const [other] = named;
  if (other && item.source) return { ...item, status: 'CHECK', publisher: other.publisher, expected: ids(other) };
  if (item.source) return { ...item, status: 'UNKNOWN', note: 'not in the list yet' };
  return other
    ? { ...item, status: 'UNKNOWN', publisher: other.publisher, expected: ids(other), note: `no source recorded; ${other.publisher} has one with this name` }
    : { ...item, status: 'UNKNOWN', note: 'no source recorded' };
}
