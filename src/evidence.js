// Does the evidence page really mention the source it is evidence for?
export async function checkEvidence(list, get = fetch, show = () => {}) {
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
  // A long list has hundreds of pages: read a few at once, and still report in list order.
  const urls = [...new Set(list.entries.flatMap((e) => e.sources.map((s) => s.evidence)))];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let url; (url = urls.shift());) await load(url).catch(() => {});
  }));
  const problems = [];
  const done = new Set();
  for (const e of list.entries) {
    for (const { id, evidence } of e.sources) {
      // Many skills share one repository and one page: check and report that pair once.
      if (done.has(`${id} ${evidence}`)) continue;
      done.add(`${id} ${evidence}`);
      const wanted = id.slice(id.indexOf(':') + 1);
      try {
        const text = await load(evidence);
        const escaped = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // "owner/repo" must not be satisfied by "owner/repo-other".
        const found = new RegExp(`(^|[^a-z0-9._-])${escaped}(?![a-z0-9_-]|\\.(?!git\\b)[a-z0-9])`).exec(text);
        if (!found) problems.push(`${e.name}: ${evidence} does not mention ${wanted}`);
        else show(`${e.type} ${e.name} | ${id} | ${evidence} | ${text.slice(Math.max(0, found.index - 160), found.index + wanted.length + 60).replace(/<[^>]*>?|\s+/g, ' ').replace(/\p{Cc}/gu, '')}`);
      } catch (err) { problems.push(`${e.name}: ${evidence} ${err.message}`); }
    }
  }
  return problems;
}
