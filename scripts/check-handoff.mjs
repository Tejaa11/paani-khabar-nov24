import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Inventory only: passing this check is not evidence of correct implementations.
const groups = {
  Parth: ['core/parser', 'core/store', 'core/route', 'core/answer', 'flow/callFlow'],
  Mayank: ['core/landmarks', 'core/aliases'],
  Tejas: ['core/phrases', 'core/index'],
};
const exists = (path) => existsSync(fileURLToPath(new URL(`../${path}`, import.meta.url)));
let missing = 0;
for (const [owner, modules] of Object.entries(groups)) {
  for (const module of modules) {
    const path = `src/${module}.ts`;
    const present = exists(path);
    console.log(`${present ? 'PRESENT' : 'MISSING'} ${owner}: ${path}`);
    if (!present) missing++;
    if (owner === 'Parth') {
      const tested = ['test', 'spec'].some((suffix) => exists(`src/${module}.${suffix}.ts`));
      console.log(`${tested ? 'PRESENT' : 'MISSING'} ${owner}: adjacent test for ${module}`);
      if (!tested) missing++;
    }
  }
}
console.log('Optional noise/freshness helpers are not required by this inventory.');
console.log('Run typecheck, tests, and the manual demo checklist after integrating the owners\' work.');
process.exitCode = missing ? 1 : 0;
