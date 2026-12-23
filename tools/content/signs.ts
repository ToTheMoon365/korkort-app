// Turns Transportstyrelsen's sign files into the SVG images that the app
// draws (ADR-011, D-152). Transportstyrelsen gives each road sign as an EPS
// file for print and a PNG file for the web, which may be used freely
// (content/README.md). Adobe Illustrator saved the EPS files, most of them in
// the simple PostScript of its version 8 and the others in that of version 11
// and later. Both draw paths of straight lines and Bézier curves, each filled
// or stroked with a CMYK colour. This module reads that drawing and writes the
// same paths as SVG, so the sign stays sharp at every zoom. Each colour becomes
// the nearest main colour of the sign's own PNG file, so the SVG shows exactly
// the colours of Transportstyrelsen's web file. A file that draws with
// anything else is refused with the reason.
import { inflateSync } from 'node:zlib';

import { codesOf, subsetFonts, type SubsetFont } from './type1.ts';

type Rgb = readonly [number, number, number];

/** A share of the PNG's opaque pixels that makes a colour one of the sign's main colours. */
const mainColourShare = 0.03;

/** The bytes of a pixel by the PNG's colour type: RGB, a place in the palette, and RGB with alpha. */
const pixelBytes = new Map([
  [2, 3],
  [3, 1],
  [6, 4],
]);

/**
 * The opaque colours of an 8-bit PNG in colour without interlacing, with the
 * number of pixels of each, as `r,g,b` keys.
 */
export function pngColours(png: Uint8Array): Map<string, number> {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((byte, index) => png[index] === byte)) throw new Error('is not a PNG');
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let position = 8;
  let width = 0;
  let height = 0;
  let bytes = 0;
  let palette: Uint8Array = new Uint8Array();
  let paletteAlpha: Uint8Array = new Uint8Array();
  const data: Uint8Array[] = [];
  while (position + 8 <= png.length) {
    const length = view.getUint32(position);
    const kind = String.fromCharCode(...png.subarray(position + 4, position + 8));
    const chunk = png.subarray(position + 8, position + 8 + length);
    if (kind === 'IHDR') {
      width = view.getUint32(position + 8);
      height = view.getUint32(position + 12);
      const [depth, colourType, , , interlace] = chunk.subarray(8, 13);
      bytes = pixelBytes.get(colourType ?? 0) ?? 0;
      if (depth !== 8 || bytes === 0 || interlace !== 0) {
        throw new Error('is not an 8-bit PNG in colour without interlacing');
      }
    } else if (kind === 'PLTE') palette = chunk;
    else if (kind === 'tRNS') paletteAlpha = chunk;
    else if (kind === 'IDAT') data.push(chunk);
    position += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * bytes;
  const colours = new Map<string, number>();
  let previous = new Uint8Array(stride);
  for (let row = 0; row < height; row += 1) {
    const start = row * (stride + 1);
    const filter = raw[start];
    const line = Uint8Array.from(raw.subarray(start + 1, start + 1 + stride));
    for (let x = 0; x < stride; x += 1) {
      const left = x >= bytes ? (line[x - bytes] ?? 0) : 0;
      const up = previous[x] ?? 0;
      const upLeft = x >= bytes ? (previous[x - bytes] ?? 0) : 0;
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
    for (let x = 0; x < stride; x += bytes) {
      const place = line[x] ?? 0;
      const [r, g, b, alpha = 255] =
        bytes === 1
          ? [...palette.subarray(place * 3, place * 3 + 3), paletteAlpha[place] ?? 255]
          : line.subarray(x, x + bytes);
      if (alpha === 255) {
        const key = `${String(r)},${String(g)},${String(b)}`;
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

type Point = readonly [x: number, y: number];

/** What the pen paints with, as PostScript keeps it. */
interface Pen {
  fill: readonly number[];
  stroke: readonly number[];
  width: number;
  /** 0 for butt, 1 for round and 2 for square ends of a line. */
  cap: number;
  /** 0 for mitred, 1 for round and 2 for bevelled corners. */
  join: number;
  miter: number;
  dash: readonly number[];
}

const black = [0, 0, 0, 1];
const firstPen: Pen = {
  fill: black,
  stroke: black,
  width: 1,
  cap: 0,
  join: 0,
  miter: 10,
  dash: [],
};

/** A step of a path to a point: a move, a straight line or a curve with its two control points, or back to its start. */
type Step = readonly ['M' | 'L' | 'C', ...Point[]] | readonly ['Z'];

/** One painted path. */
interface Shape {
  steps: readonly Step[];
  pen: Pen;
  filled: boolean;
  stroked: boolean;
}

/** The path under the pen and the shapes painted so far, with the axes of SVG: y grows downwards. */
class Drawing {
  readonly shapes: Shape[] = [];
  pen: Pen = firstPen;
  steps: Step[] = [];
  private at: Point = [0, 0];

  move(to: Point): void {
    this.steps.push(['M', to]);
    this.at = to;
  }

  line(to: Point): void {
    this.steps.push(['L', to]);
    this.at = to;
  }

  /** A curve. Without its first control point it leaves from where the pen is. */
  curve(first: Point | undefined, second: Point, to: Point): void {
    this.steps.push(['C', first ?? this.at, second, to]);
    this.at = to;
  }

  close(): void {
    this.steps.push(['Z']);
  }

  paint(filled: boolean, stroked: boolean): void {
    if (this.steps.length > 0) {
      this.shapes.push({ steps: this.steps, pen: this.pen, filled, stroked });
    }
    this.steps = [];
  }
}

type Token =
  | { kind: 'number'; value: number }
  | { kind: 'name' | 'text' | 'word'; text: string }
  | { kind: 'array'; items: number[] };

const tokenPattern =
  /%[^\n]*|\((?:\\[\s\S]|[^\\)])*\)|<<|>>|<[0-9A-Fa-f\s]*>|[[\]{}]|\/[^\s()<>[\]{}/%]*|[^\s()<>[\]{}/%]+/g;

/** The words, numbers, texts and lists of numbers of a PostScript drawing, without its comments. */
function* tokensOf(source: string): Generator<Token> {
  let list: number[] | undefined;
  for (const [part] of source.matchAll(tokenPattern)) {
    const value = Number(part);
    if (part.startsWith('%')) continue;
    if (part === '[') list = [];
    else if (part === ']') {
      yield { kind: 'array', items: list ?? [] };
      list = undefined;
    } else if (!Number.isNaN(value)) {
      if (list === undefined) yield { kind: 'number', value };
      else list.push(value);
    } else if (list !== undefined) continue;
    else if (part.startsWith('(')) yield { kind: 'text', text: part.slice(1, -1) };
    else if (part.startsWith('/')) yield { kind: 'name', text: part.slice(1) };
    else yield { kind: 'word', text: part };
  }
}

/** The numbers, names, texts and lists that a word of the drawing takes. */
class Operands {
  private tokens: Token[] = [];

  push(token: Token): void {
    this.tokens.push(token);
  }

  clear(): void {
    this.tokens = [];
  }

  /** The last `count` numbers before the word, or before its text, as the colour of an ink has. */
  numbers(count: number, word: string): number[] {
    const numbers = this.tokens.flatMap((token) => (token.kind === 'number' ? [token.value] : []));
    if (numbers.length < count) throw new Error(`has too few numbers before ${word}`);
    return numbers.slice(-count);
  }

  number(word: string): number {
    return this.numbers(1, word)[0] ?? 0;
  }

  names(): string[] {
    return this.tokens.flatMap((token) => (token.kind === 'name' ? [token.text] : []));
  }

  array(): number[] {
    return (
      this.tokens.flatMap((token) => (token.kind === 'array' ? [token.items] : [])).at(-1) ?? []
    );
  }

  text(): string {
    return this.tokens.flatMap((token) => (token.kind === 'text' ? [token.text] : [])).at(-1) ?? '';
  }
}

/** The words of Illustrator 8 that do not change how a sign looks: its layers, groups and overprinting. */
const plainWords8 = new Set(['A', 'Ap', 'LB', 'Lb', 'Ln', 'O', 'R', 'U', 'XT', 'u']);

/** Draws the layer of a file in the format of Illustrator 8, where y grows upwards. */
function drawIllustrator8(layer: string, left: number, top: number): Drawing {
  const drawing = new Drawing();
  const operands = new Operands();
  for (const token of tokensOf(layer)) {
    if (token.kind !== 'word') {
      operands.push(token);
      continue;
    }
    const word = token.text;
    const points = (count: number): Point[] => {
      const numbers = operands.numbers(count * 2, word);
      return Array.from({ length: count }, (_, index) => [
        (numbers[index * 2] ?? 0) - left,
        top - (numbers[index * 2 + 1] ?? 0),
      ]);
    };
    const point = (): Point => points(1)[0] ?? [0, 0];
    const pen = (change: Partial<Pen>) => {
      drawing.pen = { ...drawing.pen, ...change };
    };
    switch (word) {
      case 'm':
        drawing.move(point());
        break;
      case 'l':
      case 'L':
        drawing.line(point());
        break;
      case 'c':
      case 'C':
        drawing.curve(...(points(3) as [Point, Point, Point]));
        break;
      case 'v':
      case 'V':
        drawing.curve(undefined, ...(points(2) as [Point, Point]));
        break;
      case 'y':
      case 'Y': {
        const [first, to] = points(2) as [Point, Point];
        drawing.curve(first, to, to);
        break;
      }
      case 'k':
        pen({ fill: operands.numbers(4, word) });
        break;
      case 'K':
        pen({ stroke: operands.numbers(4, word) });
        break;
      // An ink: its colour in CMYK, its name and its tint, where 0 is the full ink.
      case 'x':
        pen({ fill: inkOf(operands, word) });
        break;
      case 'X':
        pen({ stroke: inkOf(operands, word) });
        break;
      case 'w':
        pen({ width: operands.number(word) });
        break;
      case 'J':
        pen({ cap: operands.number(word) });
        break;
      case 'j':
        pen({ join: operands.number(word) });
        break;
      case 'M':
        pen({ miter: operands.number(word) });
        break;
      case 'd':
        pen({ dash: operands.array() });
        break;
      case 'f':
      case 'F':
        drawing.close();
        drawing.paint(true, false);
        break;
      case 's':
      case 'S':
        if (word === 's') drawing.close();
        drawing.paint(false, true);
        break;
      case 'b':
      case 'B':
        if (word === 'b') drawing.close();
        drawing.paint(true, true);
        break;
      case 'n':
      case 'N':
        drawing.steps = [];
        break;
      case 'XR':
        if (operands.number(word) !== 0) throw new Error('fills by the even-odd rule');
        break;
      default:
        if (!plainWords8.has(word)) throw new Error(`uses the operator ${word}`);
    }
    operands.clear();
  }
  return drawing;
}

/** The colour of an ink of Illustrator 8. */
function inkOf(operands: Operands, word: string): number[] {
  const [c = 0, m = 0, y = 0, k = 0, tint = 0] = operands.numbers(5, word);
  if (tint !== 0) throw new Error('uses a tint of an ink');
  return [c, m, y, k];
}

/** The words of Illustrator 11 and later that do not change how a sign looks. */
const plainWords11 = new Set([
  ...['<<', '>>', 'add_res', 'ct_VMDictPut', 'ddf', 'false', 'findfont', 'get', 'get_csa_by_name'],
  ...['nf', 'null', 'restore', 'rp', 'sadj', 'save', 'sop', 'true', '{', '}'],
]);

/** Draws the page of a file in the format of Illustrator 11 and later, which turns the axes at its start. */
function drawIllustrator11(page: string): Drawing {
  const drawing = new Drawing();
  const operands = new Operands();
  const inks = new Map<string, number[]>();
  for (const [, name = '', body = ''] of page.matchAll(
    /\/(\d+)\s*<<((?:(?!>>)[\s\S])*)>>\s*\/CSD add_res/g,
  )) {
    const components = /\/Components \[([^\]]*)\]/.exec(body)?.[1];
    if (components !== undefined) inks.set(name, components.trim().split(/\s+/).map(Number));
  }
  const fonts = subsetFonts(page);
  const saved: { pen: Pen; steps: Step[] }[] = [];
  let ink: readonly number[] = black;
  /** The typeface that the drawing named last, and the one that it writes with. */
  let typeface = '';
  let font: { glyphs: SubsetFont; matrix: number[] } | undefined;
  let move: Point = [0, 0];
  let turned = false;
  let at: Point = [0, 0];

  const drawn = page.replace(/%ADOBeginSubsetFont[\s\S]*?%ADOEndSubsetFont/g, '');
  for (const token of tokensOf(drawn)) {
    if (token.kind !== 'word') {
      operands.push(token);
      continue;
    }
    const word = token.text;
    const points = (count: number): Point[] => {
      const numbers = operands.numbers(count * 2, word);
      return Array.from({ length: count }, (_, index) => [
        (numbers[index * 2] ?? 0) + move[0],
        (numbers[index * 2 + 1] ?? 0) + move[1],
      ]);
    };
    const point = (): Point => points(1)[0] ?? [0, 0];
    const colour = (cmyk: readonly number[]) => {
      drawing.pen = { ...drawing.pen, fill: cmyk, stroke: cmyk };
    };
    const pen = (change: Partial<Pen>) => {
      drawing.pen = { ...drawing.pen, ...change };
    };
    switch (word) {
      case 'scale': {
        const [x, y] = operands.numbers(2, word);
        if (x !== 1 || y !== -1 || turned) throw new Error('scales its drawing');
        turned = true;
        break;
      }
      case 'translate': {
        // y grows downwards from the top of the page once the axes are turned.
        const [x = 0] = operands.numbers(2, word);
        if (!turned || x !== 0) throw new Error('moves its drawing');
        move = [0, 0];
        break;
      }
      case 'concat':
      case 'ct':
        if (operands.array().join(' ') !== '1 0 0 1 0 0') throw new Error('turns its drawing');
        break;
      case 'gsave':
      case 'pgsv':
        saved.push({ pen: drawing.pen, steps: [...drawing.steps] });
        break;
      case 'grestore':
      case 'pgrs': {
        const before = saved.pop();
        if (before !== undefined) {
          drawing.pen = before.pen;
          drawing.steps = before.steps;
        }
        break;
      }
      case 'newpath':
      case 'np':
        drawing.steps = [];
        break;
      // The page clips the drawing to its own edges, and so does the SVG.
      case 'clp':
        drawing.steps = [];
        break;
      case 'mo':
        at = point();
        drawing.move(at);
        break;
      case 'li':
        drawing.line(point());
        break;
      case 'cv':
        drawing.curve(...(points(3) as [Point, Point, Point]));
        break;
      case 'cp':
        drawing.close();
        break;
      case 'f':
        drawing.paint(true, false);
        break;
      case '@':
        drawing.paint(false, true);
        break;
      case 'cmyk':
        colour(operands.numbers(4, word));
        break;
      case 'get_res':
        ink = inks.get(operands.names().at(-2) ?? '') ?? ink;
        break;
      case 'sepcs':
        break;
      case 'sep': {
        const tint = operands.number(word);
        colour(ink.map((share) => share * tint));
        break;
      }
      case 'lw':
        pen({ width: operands.number(word) });
        break;
      case 'lc':
        pen({ cap: operands.number(word) });
        break;
      case 'lj':
        pen({ join: operands.number(word) });
        break;
      case 'ml':
        pen({ miter: operands.number(word) });
        break;
      case 'dsh':
        pen({ dash: operands.array() });
        break;
      case 'msf': {
        const glyphs = fonts.get(typeface);
        font = glyphs === undefined ? undefined : { glyphs, matrix: operands.array() };
        break;
      }
      case 'sh':
        drawing.steps = [];
        // Words in any other typeface are notes on the drawing, beside the sign.
        if (font !== undefined) at = write(drawing, font, operands.text(), at);
        break;
      default:
        // Such as BKXQYF+TratexSvart*1, a subset of a typeface.
        if (/^[A-Z]{6}\+/.test(word)) typeface = word.slice(7).replace(/\*\d+$/, '');
        else if (!plainWords11.has(word) && word !== 'Adobe_AGM_Core') {
          throw new Error(`uses the operator ${word}`);
        }
    }
    operands.clear();
  }
  return drawing;
}

/** Draws the outlines of the letters from the point, and returns where the next letter comes. */
function write(
  drawing: Drawing,
  { glyphs, matrix }: { glyphs: SubsetFont; matrix: number[] },
  text: string,
  from: Point,
): Point {
  const [a = 1, , , d = 1] = matrix;
  let [x] = from;
  const [, y] = from;
  for (const code of codesOf(text)) {
    const glyph = glyphs.get(code);
    if (glyph === undefined) throw new Error(`lacks the letter ${String(code)} of a typeface`);
    const place = ([gx, gy]: Point): Point => [x + (gx * a) / 1000, y + (gy * d) / 1000];
    for (const [kind, ...points] of glyph.steps) {
      const [first, second, third] = points.map(place);
      if (kind === 'M' && first !== undefined) drawing.move(first);
      else if (kind === 'L' && first !== undefined) drawing.line(first);
      else if (kind === 'C' && second !== undefined && third !== undefined) {
        drawing.curve(first, second, third);
      } else drawing.close();
    }
    drawing.paint(true, false);
    x += (glyph.width * a) / 1000;
  }
  return [x, y];
}

/** How small a step of the SVG is: about a pixel of a phone that shows the sign at its largest zoom. */
const steps = 4000;

/**
 * The SVG of a sign from its EPS file, saved by Adobe Illustrator, and its
 * PNG file, whose main colours the SVG takes. Throws with the reason when the
 * EPS uses something that this reader does not draw.
 */
export function signSvg(eps: string, png: Uint8Array): string {
  const text = eps.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  if (!/^%%Creator: Adobe Illustrator\(R\)/m.test(text)) {
    throw new Error('is not an EPS file of Adobe Illustrator, which this reader takes');
  }
  const box = /^%%HiResBoundingBox: (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)$/m.exec(text);
  const layer = /\n%AI5_BeginLayer\n([\s\S]*?)\n%AI5_EndLayer/.exec(text)?.[1];
  const page = /\n%%EndPageSetup\n([\s\S]*?)\n%%PageTrailer/.exec(text)?.[1];
  if (box === null || (layer ?? page) === undefined) {
    throw new Error('has no bounding box or no drawing');
  }
  const [left, bottom, right, top] = box.slice(1).map(Number) as [number, number, number, number];
  const drawing =
    layer === undefined
      ? drawIllustrator11(
          (page ?? '').replace(/%ADOBeginClientInjection[\s\S]*?%ADOEndClientInjection[^\n]*/g, ''),
        )
      : drawIllustrator8(layer, left, top);
  const palette = mainColours(png);
  const decimals = Math.max(0, Math.ceil(Math.log10(steps / (right - left))));
  const size = [right - left, top - bottom].map((side) => short(side, decimals)).join(' ');
  const shapes = drawing.shapes.map((shape) => shapeSvg(shape, palette, decimals));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size}">${shapes.join('')}</svg>\n`;
}

/** A number with at most so many decimals, and without zeros at its end. */
function short(value: number, decimals: number): string {
  return String(Number(value.toFixed(decimals)) + 0);
}

function shapeSvg(
  { steps, pen, filled, stroked }: Shape,
  palette: Rgb[],
  decimals: number,
): string {
  const attributes = [`d="${pathData(steps, decimals)}"`];
  attributes.push(`fill="${filled ? nearestColour(pen.fill, palette) : 'none'}"`);
  if (stroked) {
    attributes.push(
      `stroke="${nearestColour(pen.stroke, palette)}"`,
      `stroke-width="${short(pen.width, decimals + 1)}"`,
    );
    if (pen.cap !== 0) attributes.push(`stroke-linecap="${pen.cap === 1 ? 'round' : 'square'}"`);
    if (pen.join !== 0) attributes.push(`stroke-linejoin="${pen.join === 1 ? 'round' : 'bevel'}"`);
    // A corner of SVG is cut at 4 unless the path says otherwise.
    else if (pen.miter !== 4) attributes.push(`stroke-miterlimit="${String(pen.miter)}"`);
    if (pen.dash.length > 0) {
      attributes.push(
        `stroke-dasharray="${pen.dash.map((part) => short(part, decimals + 1)).join(' ')}"`,
      );
    }
  }
  return `<path ${attributes.join(' ')}/>`;
}

/**
 * The path in the short form of SVG: from its first point, each step goes on
 * from where the last one ended. The points are rounded before their
 * distances are taken, so that the rounding never adds up.
 */
function pathData(path: readonly Step[], decimals: number): string {
  const scale = 10 ** decimals;
  const round = ([x, y]: Point): Point => [Math.round(x * scale), Math.round(y * scale)];
  let [x, y] = [0, 0];
  let start: Point = [0, 0];
  const data: string[] = [];
  const between = (...points: Point[]) =>
    points
      .flatMap(([toX, toY]) => [toX - x, toY - y])
      .map((distance) => short(distance / scale, decimals))
      .reduce((all, part) => all + (part.startsWith('-') || all === '' ? '' : ' ') + part, '');
  for (const [kind, ...points] of path) {
    const rounded = points.map(round);
    const to = rounded.at(-1);
    if (to === undefined) {
      data.push('z');
      [x, y] = start;
      continue;
    }
    if (kind === 'M') {
      data.push(`M${short(to[0] / scale, decimals)} ${short(to[1] / scale, decimals)}`);
      start = to;
    } else if (kind === 'C') data.push(`c${between(...rounded)}`);
    else if (to[0] === x && to[1] === y) continue;
    else if (to[1] === y) data.push(`h${short((to[0] - x) / scale, decimals)}`);
    else if (to[0] === x) data.push(`v${short((to[1] - y) / scale, decimals)}`);
    else data.push(`l${between(to)}`);
    [x, y] = to;
  }
  return data.join('');
}
