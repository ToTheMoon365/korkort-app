// Turns Transportstyrelsen's sign files into the SVG images that the app
// draws (ADR-011, D-152). Transportstyrelsen gives each road sign as an EPS
// file for print, which may be used freely (content/README.md). Adobe
// Illustrator saved the files, most of them in the simple PostScript of its
// version 8 and the others in that of version 11 and later. Both draw paths of
// straight lines and Bézier curves, each filled or stroked with a CMYK colour.
// This module reads that drawing and writes the same paths as SVG, so the sign
// stays sharp at every zoom. A file that draws with anything else is refused
// with the reason.
import { codesOf, subsetFonts, type SubsetFont } from './type1.ts';

/**
 * The colours of the road signs: the ink that the EPS files print each with, in
 * CMYK, and the colour that it has in most of Transportstyrelsen's PNG files.
 * One table for all signs, so that the red of a warning sign is the same red on
 * every sign, though the PNG files differ a little.
 */
const signColours: readonly { name: string; ink: readonly number[]; colour: string }[] = [
  { name: 'black', ink: [0, 0, 0, 1], colour: '#000000' },
  { name: 'white', ink: [0, 0, 0, 0], colour: '#ffffff' },
  { name: 'red', ink: [0, 0.91, 0.76, 0], colour: '#ee3a42' },
  { name: 'yellow', ink: [0, 0.16, 1, 0], colour: '#ffd204' },
  { name: 'blue', ink: [1, 0.58, 0, 0.21], colour: '#005596' },
  { name: 'green', ink: [1, 0, 0.65, 0.3], colour: '#008065' },
  { name: 'orange', ink: [0, 0.51, 1, 0.01], colour: '#f4911d' },
  { name: 'brown', ink: [0, 0.52, 1, 0.62], colour: '#794500' },
  // The posts of the signs, the uniform of the police and its lighter folds.
  { name: 'grey', ink: [0.05, 0, 0, 0.45], colour: '#959ca1' },
  { name: 'light-grey', ink: [0.09, 0, 0.06, 0.16], colour: '#c5d2d0' },
];

/** How far an ink may be from a colour of the table, in steps of 0 to 255 of red, green and blue together. */
const inkTolerance = 70;

/** The red, green and blue of an ink on white paper, from 0 to 255. */
function rgbOf([c = 0, m = 0, y = 0, k = 0]: readonly number[]): number[] {
  return [c, m, y].map((share) => 255 * (1 - share) * (1 - k));
}

/** The sign colour of an ink. */
function colourOf(ink: readonly number[]): string {
  const rgb = rgbOf(ink);
  const [nearest] = signColours
    .map(({ ink: own, colour }) => ({
      colour,
      distance: Math.hypot(...rgbOf(own).map((value, index) => value - (rgb[index] ?? 0))),
    }))
    .sort((one, other) => one.distance - other.distance);
  if (nearest === undefined || nearest.distance > inkTolerance) {
    throw new Error(`has the ink ${ink.join(' ')}, which is no colour of a road sign`);
  }
  return nearest.colour;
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

/** The width in points under which a line is a mark for the printer, such as the cross beside a sign. */
const printersMark = 0.15;

/**
 * The width in points under which a line is a contour, which print shows and a
 * phone does not. A sign on its ground needs none. A white car or hand is its
 * contour, and gets lines of this share of the picture's longer side.
 */
const contour = { under: 0.2, share: 0.004 };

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

  /** Paints the path, and leaves out the marks for the printer. */
  paint(filled: boolean, stroked: boolean): void {
    const drawn = stroked && this.pen.width >= printersMark;
    if (this.steps.length > 0 && (filled || drawn)) {
      this.shapes.push({ steps: this.steps, pen: this.pen, filled, stroked: drawn });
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

/** The edges of a box: its left, top, right and bottom. */
type Box = readonly [left: number, top: number, right: number, bottom: number];

/** The box around everything that the drawing paints. */
function paintedBox(shapes: readonly Shape[]): Box {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { steps, pen, stroked } of shapes) {
    const around = stroked ? pen.width / 2 : 0;
    const reach = ([x, y]: Point) => {
      left = Math.min(left, x - around);
      top = Math.min(top, y - around);
      right = Math.max(right, x + around);
      bottom = Math.max(bottom, y + around);
    };
    let at: Point = [0, 0];
    for (const [kind, ...points] of steps) {
      const to = points.at(-1);
      if (to === undefined) continue;
      if (kind === 'C') curveTurns(at, points).forEach(reach);
      reach(to);
      at = to;
    }
  }
  return [left, top, right, bottom];
}

/** The points where a Bézier curve turns back in x or in y, since the curve reaches farthest there. */
function curveTurns(from: Point, points: readonly Point[]): Point[] {
  const [first = from, second = from, to = from] = points;
  const on = (axis: 0 | 1, t: number) =>
    (1 - t) ** 3 * from[axis] +
    3 * (1 - t) ** 2 * t * first[axis] +
    3 * (1 - t) * t ** 2 * second[axis] +
    t ** 3 * to[axis];
  return ([0, 1] as const).flatMap((axis) => {
    // The derivative is a t² + b t + c, apart from a factor of three.
    const a = to[axis] - 3 * second[axis] + 3 * first[axis] - from[axis];
    const b = 2 * (second[axis] - 2 * first[axis] + from[axis]);
    const c = first[axis] - from[axis];
    const root = Math.sqrt(b ** 2 - 4 * a * c);
    const turns = Math.abs(a) < 1e-9 ? [-c / b] : [(-b + root) / (2 * a), (-b - root) / (2 * a)];
    return turns.filter((t) => t > 0 && t < 1).map((t): Point => [on(0, t), on(1, t)]);
  });
}

/**
 * Paints a picture that its file only outlines, as Transportstyrelsen gives an
 * additional plate whose colours follow the sign that it is used under. Each
 * outline takes the colour of its depth, which is how many other shapes it lies
 * inside, such as the corners of the plate, its border, its ground, its text
 * and the holes of the letters. A shape with an ink of its own keeps it.
 */
function paintOutlines(shapes: readonly Shape[], colours: readonly string[]): Shape[] {
  const isOutline = ({ pen, filled }: Shape) => !filled || colourOf(pen.fill) === '#ffffff';
  // The file may fill a path with white and then draw its line: one outline in two shapes.
  const single = shapes
    .filter(
      ({ steps }, index) => JSON.stringify(steps) !== JSON.stringify(shapes[index + 1]?.steps),
    )
    .map((shape) => ({ shape, box: paintedBox([{ ...shape, stroked: false }]) }))
    .filter(({ box: [left, top, right, bottom] }) => right > left && bottom > top);
  let layer = 0;
  return single
    .map(({ shape, box }, index) => {
      if (!isOutline(shape)) {
        layer += 1;
        return { shape, layer: layer - 1, depth: Infinity };
      }
      const depth = single.filter((other, at) => {
        if (at === index || !liesIn(box, other.box)) return false;
        // What is painted later covers the outline, and of two equal outlines the first is outside.
        return at < index || (isOutline(other.shape) && !liesIn(other.box, box));
      }).length;
      const colour = signColours.find(({ name }) => name === colours[depth]);
      if (colour === undefined) throw new Error(`needs a colour for depth ${String(depth)}`);
      const pen: Pen = { ...shape.pen, fill: colour.ink };
      return { shape: { ...shape, pen, filled: true, stroked: false }, layer, depth };
    })
    .sort((one, other) =>
      one.layer === other.layer ? one.depth - other.depth : one.layer - other.layer,
    )
    .map(({ shape }) => shape);
}

/** Whether a box lies in another one, or reaches out of it by less than the thickness of a line. */
function liesIn(box: Box, other: Box): boolean {
  const [left, top, right, bottom] = box.map((edge, index) => edge - (other[index] ?? 0));
  return (left ?? 0) > -1 && (top ?? 0) > -1 && (right ?? 0) < 1 && (bottom ?? 0) < 1;
}

/** How small a step of the SVG is: about a pixel of a phone that shows the sign at its largest zoom. */
const steps = 4000;

/** How to draw a picture that would otherwise not be seen as on the road. */
interface SignLook {
  /** The colours of a picture that the file only outlines, from the outside in. */
  colours?: readonly string[];
  /** Draws the contours, thick enough for a phone. */
  contours?: boolean;
}

/**
 * The SVG of a sign from its EPS file, saved by Adobe Illustrator, cut to what
 * the sign paints. Throws with the reason when the EPS uses something that this
 * reader does not draw.
 */
export function signSvg(eps: string, { colours, contours = false }: SignLook = {}): string {
  const text = eps.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
  if (!/^%%Creator: Adobe Illustrator\(R\)/m.test(text)) {
    throw new Error('is not an EPS file of Adobe Illustrator, which this reader takes');
  }
  const page = /^%%HiResBoundingBox: (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)$/m.exec(text);
  const layer = /\n%AI5_BeginLayer\n([\s\S]*?)\n%AI5_EndLayer/.exec(text)?.[1];
  const drawn = /\n%%EndPageSetup\n([\s\S]*?)\n%%PageTrailer/.exec(text)?.[1];
  if (page === null || (layer ?? drawn) === undefined) {
    throw new Error('has no bounding box or no drawing');
  }
  const [x0, y0, x1, y1] = page.slice(1).map(Number) as [number, number, number, number];
  const drawing =
    layer === undefined
      ? drawIllustrator11(
          (drawn ?? '').replace(
            /%ADOBeginClientInjection[\s\S]*?%ADOEndClientInjection[^\n]*/g,
            '',
          ),
        )
      : drawIllustrator8(layer, x0, y1);
  const line = contours ? Math.max(x1 - x0, y1 - y0) * contour.share : 0;
  const shown = drawing.shapes.flatMap((shape) => {
    if (!shape.stroked || shape.pen.width >= contour.under) return [shape];
    const stroked = line > 0;
    return stroked || shape.filled
      ? [{ ...shape, stroked, pen: { ...shape.pen, width: line } }]
      : [];
  });
  const painted = colours === undefined ? shown : paintOutlines(shown, colours);
  // The page clips what the drawing paints beside it.
  const [left, top, right, bottom] = paintedBox(painted);
  const corner: Point = [Math.max(left, 0), Math.max(top, 0)];
  const size = [Math.min(right, x1 - x0) - corner[0], Math.min(bottom, y1 - y0) - corner[1]];
  if (!size.every((side) => side > 0)) throw new Error('paints nothing');
  const decimals = Math.max(0, Math.ceil(Math.log10(steps / Math.max(...size))));
  const shapes = painted.map((shape) => shapeSvg(shape, corner, decimals));
  const viewBox = size.map((side) => short(side, decimals)).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBox}">${shapes.join('')}</svg>\n`;
}

/** A number with at most so many decimals, and without zeros at its end. */
function short(value: number, decimals: number): string {
  return String(Number(value.toFixed(decimals)) + 0);
}

function shapeSvg({ steps, pen, filled, stroked }: Shape, corner: Point, decimals: number): string {
  const attributes = [`d="${pathData(steps, corner, decimals)}"`];
  attributes.push(`fill="${filled ? colourOf(pen.fill) : 'none'}"`);
  if (stroked) {
    attributes.push(
      `stroke="${colourOf(pen.stroke)}"`,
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
 * The path from the corner of the picture in the short form of SVG: from its
 * first point, each step goes on from where the last one ended. The points are
 * rounded before their distances are taken, so that the rounding never adds up.
 */
function pathData(path: readonly Step[], corner: Point, decimals: number): string {
  const scale = 10 ** decimals;
  const round = ([x, y]: Point): Point => [
    Math.round((x - corner[0]) * scale),
    Math.round((y - corner[1]) * scale),
  ];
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
