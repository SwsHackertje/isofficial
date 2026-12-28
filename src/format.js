// Names come from files anyone may have written: drop control, invisible and direction-changing characters.
export const clean = (text) => String(text).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').slice(0, 80);

const detail = (r) => {
  if (r.status === 'OK') return `${r.publisher} (${r.source})`;
  if (r.status === 'CHECK') return `from ${r.source}, but ${r.publisher} publishes it at ${r.expected.join(' or ')}`;
  return r.source ? `${r.source}, ${r.note}` : r.note;
};

export function formatText(results, warnings) {
  if (results.length === 0) return [...warnings.map((w) => `! ${w}`), 'No skills or MCP servers found.', ''].join('\n');
  const order = { CHECK: 0, OK: 1, UNKNOWN: 2 };
  const rows = [...results].sort((a, b) => order[a.status] - order[b.status]).map((r) => [r.status, clean(r.name), r.type, detail(r)]);
  const width = Math.min(32, Math.max(...rows.map((r) => r[1].length)));
  const count = results.filter((r) => r.status === 'CHECK').length;
  return [
    ...rows.map(([status, name, type, text]) => `${status.padEnd(8)} ${name.padEnd(width)}  ${type.padEnd(5)}  ${text}`),
    '',
    ...warnings.map((w) => `! ${w}`),
    count ? `${count} to check. A different maker can also be an honest copy: look at the source and decide.` : 'Nothing to check.',
    'OK means it comes from its maker. It does not mean the code is safe.',
    '',
  ].join('\n');
}
