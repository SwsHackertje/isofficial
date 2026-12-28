// The rules every entry in data/list.json must follow. Returns a list of mistakes.
const SOURCE = /^(github:[a-z0-9-]+\/[a-z0-9._-]+|npm:(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*|pypi:[a-z0-9]+(-[a-z0-9]+)*|host:[a-z0-9-]+(\.[a-z0-9-]+)+)$/;
const NAME = /^[a-z0-9]+([._-][a-z0-9]+)*$/;
const FIELDS = ['name', 'type', 'aliases', 'publisher', 'sources', 'checkedOn'];
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

export function validate(list) {
  if (list?.version !== 1 || !Array.isArray(list.entries)) return ['The list needs "version": 1 and "entries".'];
  const errors = [];
  const seen = new Set();
  for (const [i, e] of list.entries.entries()) {
    const bad = (text) => errors.push(`${e?.name ?? `entry ${i + 1}`}: ${text}`);
    if (e === null || typeof e !== 'object') { bad('is not an object'); continue; }
    for (const key of Object.keys(e)) if (!FIELDS.includes(key)) bad(`unknown field "${key}"`);
    if (!['skill', 'mcp'].includes(e.type)) bad('type must be "skill" or "mcp"');
    if (typeof e.publisher !== 'string' || !e.publisher.trim()) bad('publisher is missing');
    if (typeof e.checkedOn !== 'string' || !isDate(e.checkedOn)) bad('checkedOn must be a date like 2026-12-28');
    for (const name of [e.name, ...(Array.isArray(e.aliases) ? e.aliases : [])]) {
      if (typeof name !== 'string' || !NAME.test(name)) bad(`"${name}" is not a valid lower-case name`);
      const key = `${e.type} ${name}`;
      if (seen.has(key)) bad(`"${name}" is in the list twice`);
      seen.add(key);
    }
    if (!Array.isArray(e.sources) || e.sources.length === 0) { bad('needs at least one source'); continue; }
    for (const s of e.sources) {
      if (typeof s?.id !== 'string' || !SOURCE.test(s.id)) bad(`"${s?.id}" is not a valid source`);
      if (s?.publisher !== undefined && (typeof s.publisher !== 'string' || !s.publisher.trim())) bad(`source ${s.id} has an empty publisher`);
      if (typeof s?.evidence !== 'string' || !isHttps(s.evidence)) bad(`source ${s?.id} needs an https evidence link`);
    }
  }
  return errors;
}
