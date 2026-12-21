// The SVG images of road signs from Transportstyrelsen's files (D-152, ADR-011).
import { deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { svgProblem } from './images.ts';
import { pngColours, signSvg } from './signs.ts';

/** A chunk of a PNG file, with a CRC that the reader does not check. */
function chunk(kind: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(Buffer.from(kind, 'latin1'), 4);
  out.set(data, 8);
  return out;
}

/**
 * An 8-bit RGBA PNG of rows of pixels. The first row is stored as it is and
 * the others with the filter "up", so that both filters are read.
 */
function png(rows: (readonly [number, number, number, number])[][]): Uint8Array {
  const width = rows[0]?.length ?? 0;
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, rows.length);
  header.set([8, 6, 0, 0, 0], 8);
  const raw: number[] = [];
  rows.forEach((row, index) => {
    const pixels = row.flat();
    const above = rows[index - 1]?.flat();
    if (above === undefined) raw.push(0, ...pixels);
    else raw.push(2, ...pixels.map((value, x) => (value - (above[x] ?? 0) + 256) & 255));
  });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from(raw))),
    chunk('IEND', new Uint8Array()),
  ]);
}

const red = [238, 58, 66, 255] as const;
const yellow = [255, 210, 4, 255] as const;
const black = [0, 0, 0, 255] as const;
const clear = [0, 0, 0, 0] as const;
/** A PNG whose main colours are the red, yellow and black of a warning sign, with one blended edge pixel. */
const signPng = png([
  [red, red, red, red, red],
  [red, yellow, yellow, yellow, red],
  [red, yellow, black, [128, 100, 30, 255], red],
  [clear, red, red, red, clear],
]);

/** An EPS of Adobe Illustrator 8 with a triangle, its yellow inside and a black stroke, as Transportstyrelsen's files are. */
const eps = [
  '%!PS-Adobe-3.0 EPSF-3.0',
  '%%Creator: Adobe Illustrator(R) 8.0',
  '%%HiResBoundingBox: 100 200 300 400',
  '%%EndSetup',
  '%AI5_BeginLayer',
  '0 0.91 0.76 0 (PANTONE 185 C) 0 x',
  '100 200 m',
  '300 200 L',
  '200 400 L',
  'f',
  '0 0.16 1 0 (PANTONE 116 C) 0 x',
  '150 250 m',
  '250 250 L',
  '200 300 250 350 200 350 c',
  'f',
  '0 0 0 1 K',
  '3 w',
  '180 280 m',
  '220 280 L',
  'S',
  '%AI5_EndLayer--',
].join('\r');

describe('the SVG of a road sign from its EPS and PNG files (D-152, ADR-011)', () => {
  it('counts the opaque colours of the PNG', () => {
    const colours = pngColours(signPng);
    expect(colours.get('238,58,66')).toBe(12);
    expect(colours.get('255,210,4')).toBe(4);
    expect(colours.has('0,0,0')).toBe(true);
    expect([...colours.values()].reduce((sum, count) => sum + count, 0)).toBe(18);
  });

  it("draws the paths of the drawing layer, flipped to the SVG's axes, in the PNG's own colours", () => {
    const svg = signSvg(eps, signPng);
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200.00 200.00">' +
        '<path d="M0.00 200.00 L200.00 200.00 L100.00 0.00 Z" fill="#ee3a42"/>' +
        '<path d="M50.00 150.00 L150.00 150.00 C100.00 100.00 150.00 50.00 100.00 50.00 Z" fill="#ffd204"/>' +
        '<path d="M80.00 120.00 L120.00 120.00" fill="none" stroke="#000000" stroke-width="3"/>' +
        '</svg>\n',
    );
    expect(svgProblem(svg)).toBeUndefined();
  });

  it('refuses a file of another program and a drawing that it cannot draw', () => {
    expect(() => signSvg(eps.replace('Illustrator(R) 8.0', 'Illustrator(R) 12'), signPng)).toThrow(
      'is not an EPS file of Adobe Illustrator 8',
    );
    expect(() => signSvg(eps.replace('\rf\r', '\r*u\rf\r'), signPng)).toThrow(
      'uses the operator *u',
    );
    expect(() => pngColours(new Uint8Array(8))).toThrow('is not a PNG');
  });
});
