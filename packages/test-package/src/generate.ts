// Writes the files of the test package from content.ts and removes text files
// that it no longer writes: `pnpm --filter @teoriproffs/test-package generate`.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { committedFiles, testPackageFiles } from './content.ts';
import { listFiles, testPackageFolder } from './index.ts';

const files = testPackageFiles();
mkdirSync(testPackageFolder, { recursive: true });
for (const file of listFiles(testPackageFolder)) {
  if (!files.has(file) && !committedFiles.includes(file))
    rmSync(path.join(testPackageFolder, file));
}
for (const [file, text] of files) {
  const target = path.join(testPackageFolder, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
}
console.log(`Wrote ${String(files.size)} files to packages/test-package/content.`);
