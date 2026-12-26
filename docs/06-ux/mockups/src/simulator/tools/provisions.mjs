// Writes the wording of the provisions that the scenes cite, from the package's own files (content/se-b):
//
//   node tools/provisions.mjs <file to write>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../../../../', import.meta.url)),
  folder = `${root}content/se-b/provisions/`,
  page = fileURLToPath(new URL('../page/', import.meta.url)),
  // Every provision that a scene, the teacher or a rule names.
  cited = new Set(
    readdirSync(page)
      .filter((f) => f.endsWith('.js'))
      .flatMap((f) => readFileSync(page + f, 'utf8').match(/\d+ kap\. \d+(?: [a-z])? §/g) || []),
  ),
  found = {};
for (const file of readdirSync(folder).filter((f) => f.startsWith('trafikforordningen-'))) {
  const text = readFileSync(folder + file, 'utf8'),
    of = (key) => text.match(new RegExp(`^${key}: (.+)$`, 'm'))[1],
    section = of('section');
  if (!cited.has(section)) continue;
  const wording = text
    .match(/^wording: \|-\n((?: {2}.*\n|\n)+)/m)[1]
    .split('\n')
    .map((q) => q.slice(2))
    .join('\n')
    .trim();
  found[section] = { law: of('name'), number: of('number'), wording, read: of('retrieved') };
}
const missing = [...cited].filter((q) => !found[q]);
if (missing.length) throw new Error(`The package has no provision ${missing.join(', ')}`);
writeFileSync(process.argv[2], JSON.stringify(found));
