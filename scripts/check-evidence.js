import { readFileSync } from 'node:fs';
import { checkEvidence } from '../src/evidence.js';

const list = JSON.parse(readFileSync(new URL('../data/list.json', import.meta.url), 'utf8'));
const problems = await checkEvidence(list, fetch, process.argv.includes('--show') ? console.log : undefined);
for (const p of problems) console.error(p);
console.log(problems.length ? `${problems.length} problem(s).` : 'All evidence pages mention their source.');
process.exitCode = problems.length ? 1 : 0;
