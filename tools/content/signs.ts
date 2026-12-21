// Turns Transportstyrelsen's sign files into the SVG images that the app
// draws (ADR-011, D-152). Transportstyrelsen gives each road sign as an EPS
// file for print and a PNG file for the web, which may be used freely
// (content/README.md). The EPS files of the classic signs are saved by Adobe
// Illustrator 8 in its own simple PostScript: paths of straight lines and
// Bézier curves, each filled or stroked with a CMYK colour. This module reads
// that drawing and writes the same paths as SVG, so the sign stays sharp at
// every zoom. Each colour becomes the nearest main colour of the sign's own
// PNG file, so the SVG shows exactly the colours of Transportstyrelsen's web
// file. A file in another format is refused with the reason.
import { inflateSync } from 'node:zlib';

type Rgb = readonly [number, number, number];

/** A share of the PNG's opaque pixels that makes a colour one of the sign's main colours. */
const mainColourShare = 0.03;

/**
 * The opaque colours of an 8-bit RGBA PNG without interlacing, with the
 * number of pixels of each, as `r,g,b` keys.
 */
export function pngColours(png: Uint8Array): Map<string, number> {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((byte, index) => png[index] === byte)) throw new Error('is not a PNG');
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let position = 8;
  let width = 0;
  let height = 0;
  const data: Uint8Array[] = [];
  while (position + 8 <= png.length) {
    const length = view.getUint32(position);
    const kind = String.fromCharCode(...png.subarray(position + 4, position + 8));
    const chunk = png.subarray(position + 8, position + 8 + length);
    if (kind === 'IHDR') {
      width = view.getUint32(position + 8);
      height = view.getUint32(position + 12);
      const [depth, colourType, , , interlace] = chunk.subarray(8, 13);
      if (depth !== 8 || colourType !== 6 || interlace !== 0) {
        throw new Error('is not an 8-bit RGBA PNG without interlacing');
      }
    } else if (kind === 'IDAT') {
      data.push(chunk);
    }
    position += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * 4;
  const colours = new Map<string, number>();
  let previous = new Uint8Array(stride);
  for (let row = 0; row < height; row += 1) {
    const start = row * (stride + 1);
    const filter = raw[start];
    const line = Uint8Array.from(raw.subarray(start + 1, start + 1 + stride));
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 4 ? (line[x - 4] ?? 0) : 0;
      const up = previous[x] ?? 0;
      const upLeft = x >= 4 ? (previous[x - 4] ?? 0) : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = Math.floor((left + up) / 2);
      else if (filter === 4) {
        const estimate = left + up - upLeft;
        const [toLeft, toUp, toUpLeft] = [left, up, upLeft].map((value) =>
          Math.abs(estimate - value),
        );
        predicted =
          (toLeft ?? 0) <= (toUp ?? 0) && (toLeft ?? 0) <= (toUpLeft ?? 0)
            ? left
            : (toUp ?? 0) <= (toUpLeft ?? 0)
              ? up
              : upLeft;
      }
      line[x] = ((line[x] ?? 0) + predicted) & 255;
    }
    for (let x = 0; x < stride; x += 4) {
      if (line[x + 3] === 255) {
        const key = `${String(line[x])},${String(line[x + 1])},${String(line[x + 2])}`;
        colours.set(key, (colours.get(key) ?? 0) + 1);
      }
    }
    previous = line;
  }
  return colours;
}

/** The colours of at least 3 % of the PNG's opaque pixels: the sign's own colours, without the edges' blends. */
function mainColours(png: Uint8Array): Rgb[] {
  const colours = pngColours(png);
  const total = [...colours.values()].reduce((sum, count) => sum + count, 0);
  return [...colours]
    .filter(([, count]) => count >= total * mainColourShare)
    .map(([key]) => {
      const [r = 0, g = 0, b = 0] = key.split(',').map(Number);
      return [r, g, b] as const;
    });
}

function hex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/** The main colour of the PNG nearest to a CMYK colour of the EPS. */
function nearestColour(cmyk: readonly number[], palette: readonly Rgb[]): string {
  const [c = 0, m = 0, y = 0, k = 0] = cmyk;
  const rgb = [c, m, y].map((value) => 255 * (1 - value) * (1 - k));
  let best: Rgb | undefined;
  let bestDistance = Infinity;
  for (const colour of palette) {
    const distance = colour.reduce(
      (sum, value, index) => sum + (value - (rgb[index] ?? 0)) ** 2,
      0,
    );
    if (distance < bestDistance) {
      best = colour;
      bestDistance = distance;
    }
  }
  if (best === undefined) throw new Error('the PNG has no main colour');
  return hex(best);
}

/**
 * The SVG of a sign from its EPS file, saved by Adobe Illustrator 8, and its
 * PNG file, whose main colours the SVG takes. Throws with the reason when the
 * EPS uses something that this reader does not draw.
 */
export function signSvg(eps: string, png: Uint8Array): string {
  const text = eps.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  if (!/^%%Creator: Adobe Illustrator\(R\) 8\.0$/m.test(text)) {
    throw new Error('is not an EPS file of Adobe Illustrator 8, which this reader takes');
  }
  const box = /^%%HiResBoundingBox: ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)$/m.exec(text);
  const layer = /\n%AI5_BeginLayer\n([\s\S]*?)\n%AI5_EndLayer/.exec(text)?.[1];
  if (box === null || layer === undefined) throw new Error('has no bounding box or drawing layer');
  const [left, bottom, right, top] = box.slice(1).map(Number) as [number, number, number, number];
  const palette = mainColours(png);
  const point = (x: string | undefined, y: string | undefined) =>
    `${(Number(x) - left).toFixed(2)} ${(top - Number(y)).toFixed(2)}`;

  let fill = '#000000';
  let stroke = '#000000';
  let width = 1;
  let path: string[] = [];
  const shapes: string[] = [];
  for (const line of layer.split('\n')) {
    const parts = line.trim().split(/\s+/);
    const operator = parts.at(-1) ?? '';
    const args = parts.slice(0, -1);
    switch (operator) {
      case 'm':
        path.push(`M${point(args[0], args[1])}`);
        break;
      case 'l':
      case 'L':
        path.push(`L${point(args[0], args[1])}`);
        break;
      case 'c':
      case 'C':
        path.push(
          `C${point(args[0], args[1])} ${point(args[2], args[3])} ${point(args[4], args[5])}`,
        );
        break;
      case 'x':
      case 'k':
        fill = nearestColour(args.slice(0, 4).map(Number), palette);
        break;
      case 'X':
      case 'K':
        stroke = nearestColour(args.slice(0, 4).map(Number), palette);
        break;
      case 'w':
        width = Number(args[0]);
        break;
      case 'f':
      case 'F':
      case 's':
      case 'S':
      case 'b':
      case 'B': {
        const d = path.join(' ') + ('fsb'.includes(operator) ? ' Z' : '');
        const strokeAttributes = `stroke="${stroke}" stroke-width="${String(width)}"`;
        if (operator === 'f' || operator === 'F') shapes.push(`<path d="${d}" fill="${fill}"/>`);
        else if (operator === 's' || operator === 'S') {
          shapes.push(`<path d="${d}" fill="none" ${strokeAttributes}/>`);
        } else shapes.push(`<path d="${d}" fill="${fill}" ${strokeAttributes}/>`);
        path = [];
        break;
      }
      case 'v':
      case 'V':
      case 'y':
      case 'Y':
      case 'u':
      case 'U':
      case '*u':
      case '*U':
      case 'q':
      case 'Q':
      case 'h':
      case 'H':
      case 'n':
      case 'N':
        throw new Error(`uses the operator ${operator}, which this reader does not draw`);
      default:
        break;
    }
  }
  const viewBox = `0 0 ${(right - left).toFixed(2)} ${(top - bottom).toFixed(2)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${shapes.join('')}</svg>\n`;
}
