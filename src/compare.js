const ids = (entry) => entry.sources.map((s) => s.id);
const bare = (source) => /^(?:npm:(?:@[^/]+\/)?|pypi:)(.+)$/.exec(source ?? '')?.[1];
const owner = (source) => /^github:([^/]+)\//.exec(source ?? '')?.[1];

/** Who is behind this source, according to the list? */
function makerOf(source, entries) {
  if (!source) return undefined;
  const known = entries.flatMap((e) => e.sources.map((s) => ({ id: s.id, publisher: s.publisher ?? e.publisher })));
  const exact = known.find((s) => s.id === source);
  if (exact) return exact.publisher;
  // Only the maker can put a repository in its own GitHub organization.
  return owner(source) && known.find((s) => owner(s.id) === owner(source))?.publisher;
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
