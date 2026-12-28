// Does the evidence page really mention the source it is evidence for?
export async function checkEvidence(list, get = fetch) {
  const pages = new Map();
  const load = (url) => {
    if (!pages.has(url)) pages.set(url, (async () => {
      const r = await get(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'isofficial-evidence-check' } });
      if (!r.ok) throw new Error(`answered ${r.status}`);
      if (r.url && new URL(r.url).hostname !== new URL(url).hostname) throw new Error(`now leads to ${new URL(r.url).hostname}`);
      return (await r.text()).toLowerCase();
    })());
    return pages.get(url);
  };
  const problems = [];
  for (const e of list.entries) {
    for (const { id, evidence } of e.sources) {
      const wanted = id.slice(id.indexOf(':') + 1);
      try {
        const text = await load(evidence);
        const escaped = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // "owner/repo" must not be satisfied by "owner/repo-other".
        if (!new RegExp(`(^|[^a-z0-9._-])${escaped}(?![a-z0-9_-]|\\.(?!git\\b)[a-z0-9])`).test(text)) problems.push(`${e.name}: ${evidence} does not mention ${wanted}`);
      } catch (err) { problems.push(`${e.name}: ${evidence} ${err.message}`); }
    }
  }
  return problems;
}
