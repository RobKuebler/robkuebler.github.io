// Aggregates every specs/*.mjs batch. Each batch exports { specs, skipped }.
import { readdirSync } from 'node:fs';
const files = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.mjs') && f !== 'index.mjs' && !f.startsWith('_')).sort();
const mods = await Promise.all(files.map((f) => import('./' + f)));
export const specs = mods.flatMap((m) => m.specs);
export const skipped = mods.flatMap((m) => m.skipped || []);
