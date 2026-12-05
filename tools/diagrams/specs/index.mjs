// Aggregates every specs/*.mjs batch. Each batch exports { specs, skipped }.
// Round-2 batches (n*.mjs) are only applied for the figures the author approved (APPROVED_N).
import { readdirSync } from 'node:fs';
const APPROVED_N = new Set([1494, 1495, 1496, 1497, 1498, 1421, 1412, 1491, 1280, 1281, 1283, 1276, 372, 1487, 1492, 1267, 1409, 1057, 1054]);
const files = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.mjs') && f !== 'index.mjs' && !f.startsWith('_')).sort();
const mods = await Promise.all(files.map((f) => import('./' + f).then((m) => [f, m])));
export const specs = mods.flatMap(([f, m]) => (/^n\d/.test(f) ? m.specs.filter((s) => s.old.every((i) => APPROVED_N.has(i))) : m.specs));
export const skipped = mods.flatMap(([, m]) => m.skipped || []);
