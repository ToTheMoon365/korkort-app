// Writes the SVG image of a road sign from Transportstyrelsen's EPS and PNG
// files of the sign (D-152, ADR-011), as content/README.md describes.
//
// Usage: node tools/content/sign.ts <sign.eps> <sign.png> <media/sign-a1-1.svg>
//
// It exits with 1 and the reason when the EPS uses something that the reader
// in signs.ts does not draw.
import { readFileSync, writeFileSync } from 'node:fs';

import { svgProblem } from './images.ts';
import { signSvg } from './signs.ts';

const [epsFile, pngFile, svgFile] = process.argv.slice(2);
if (epsFile === undefined || pngFile === undefined || svgFile === undefined) {
  console.error('Usage: node tools/content/sign.ts <sign.eps> <sign.png> <out.svg>');
  process.exit(1);
}
try {
  const svg = signSvg(readFileSync(epsFile, 'latin1'), readFileSync(pngFile));
  const problem = svgProblem(svg);
  if (problem !== undefined) throw new Error(problem);
  writeFileSync(svgFile, svg);
  console.log(`Wrote ${svgFile}.`);
} catch (error) {
  console.error(`${epsFile} ${error instanceof Error ? error.message : String(error)}.`);
  process.exit(1);
}
