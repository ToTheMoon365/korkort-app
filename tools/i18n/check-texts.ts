// Fails the build when an interface text of the learner app lacks a
// translation in Swedish, English, Arabic or Somali, including every plural
// form of the language (SWR-APP-059).
//
// Usage: node tools/i18n/check-texts.ts [texts-folder]
//
// The folder defaults to apps/learner/src/i18n/texts. It exits with 1 and
// names every missing text when the texts are incomplete.
import { fileURLToPath } from 'node:url';

import { checkTexts, formatTextProblem, readTexts } from './texts.ts';

const defaultFolder = fileURLToPath(new URL('../../apps/learner/src/i18n/texts', import.meta.url));
const folder = process.argv[2] ?? defaultFolder;

const problems = checkTexts(await readTexts(folder));
if (problems.length > 0) {
  console.error(`The interface texts in ${folder} are incomplete:`);
  for (const problem of problems) console.error(`  ${formatTextProblem(problem)}`);
  process.exit(1);
}
console.log('The interface texts are complete in Swedish, English, Arabic and Somali.');
