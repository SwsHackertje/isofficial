const ids = (entry) => entry.sources.map((s) => s.id);
const bare = (source) => /^(?:npm:(?:@[^/]+\/)?|pypi:)(.+)$/.exec(source ?? '')?.[1];

/** OK: known name from its maker. CHECK: known name from someone else. UNKNOWN: we cannot say. */
export function compare(item, list) {
  const names = new Set(item.names.map((n) => n.toLowerCase()));
  // For servers the package name also makes a claim, whatever the user called it.
  if (item.type === 'mcp' && bare(item.source)) names.add(bare(item.source));

  const entries = list.entries.filter((e) => e.type === item.type);
  const named = entries.filter((e) => [e.name, ...(e.aliases ?? [])].some((n) => names.has(n)));
  // One skills repository holds many skills, so a skill also has to match by name.
  const official = (item.type === 'mcp' ? entries : named).find((e) => ids(e).includes(item.source));

  // Two names, e.g. a folder and the name inside SKILL.md: all must agree.
  const other = named.find((e) => !ids(e).includes(item.source));
  if (official && !(item.type === 'skill' && other)) return { ...item, status: 'OK', publisher: official.sources.find((s) => s.id === item.source).publisher ?? official.publisher };
  if (other && item.source) return { ...item, status: 'CHECK', publisher: other.publisher, expected: ids(other) };
  if (item.source) return { ...item, status: 'UNKNOWN', note: 'not in the list yet' };
  return other
    ? { ...item, status: 'UNKNOWN', publisher: other.publisher, expected: ids(other), note: `no source recorded; ${other.publisher} has one with this name` }
    : { ...item, status: 'UNKNOWN', note: 'no source recorded' };
}
