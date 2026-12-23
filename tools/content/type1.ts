// Reads the letters of a sign from the typeface in its EPS file. Some of
// Transportstyrelsen's newer files write a sign's words, such as MILJÖZON,
// with Tratex, the typeface of the road signs, and carry the outlines of the
// letters that they use as a Type 1 font. This module reads those outlines
// (Adobe Type 1 Font Format, chapters 6 and 7), so that signs.ts can draw the
// letters as paths and the SVG needs no typeface.

type Point = readonly [x: number, y: number];

/** An outline of a letter, in thousandths of its size, where y grows upwards. */
interface Glyph {
  steps: (readonly ['M' | 'L' | 'C', ...Point[]] | readonly ['Z'])[];
  /** How far it is to the next letter. */
  width: number;
}

/** The letters of a font by their codes. */
export type SubsetFont = ReadonlyMap<number, Glyph>;

/** The names of the road signs' own typeface start so. Its words belong to the sign. */
const signTypeface = 'Tratex';

/** The fonts of the road signs' typeface in the drawing, by their names, with the letters that the drawing uses. */
export function subsetFonts(page: string): Map<string, SubsetFont> {
  const fonts = new Map<string, Map<number, Glyph>>();
  for (const [, name = '', body = ''] of page.matchAll(
    /%ADOBeginSubsetFont: (\S+)([\s\S]*?)%ADOEndSubsetFont/g,
  )) {
    if (!name.startsWith(signTypeface)) continue;
    const outlines = new Map(
      [...body.matchAll(/\/([A-Za-z.]+) <([0-9A-Fa-f\s]+)> \|-/g)].map(([, glyph, hex]) => [
        glyph,
        glyphOf(decrypt(Buffer.from((hex ?? '').replaceAll(/\s/g, ''), 'hex'))),
      ]),
    );
    const letters = fonts.get(name) ?? new Map<number, Glyph>();
    for (const [, code, glyph] of body.matchAll(/dup (\d+) \/([A-Za-z.]+) put/g)) {
      const outline = outlines.get(glyph);
      if (outline !== undefined) letters.set(Number(code), outline);
    }
    fonts.set(name, letters);
  }
  return fonts;
}

/** The codes of the letters of a PostScript text, whose other letters stand as a backslash and three octal digits. */
export function codesOf(text: string): number[] {
  return [...text.matchAll(/\\(\d{3})|\\?([\s\S])/g)].map(([, octal, letter]) =>
    octal === undefined ? (letter ?? '').charCodeAt(0) : parseInt(octal, 8),
  );
}

/** Takes away the light encryption of every Type 1 outline, with its first four bytes, which say nothing. */
function decrypt(bytes: Uint8Array): number[] {
  let key = 4330;
  const plain = [...bytes].map((byte) => {
    const value = byte ^ (key >> 8);
    key = ((byte + key) * 52845 + 22719) & 0xffff;
    return value;
  });
  return plain.slice(4);
}

/** Runs the commands of an outline. Hints, which sharpen letters on old screens, are passed over. */
function glyphOf(bytes: readonly number[]): Glyph {
  const steps: Glyph['steps'] = [];
  let stack: number[] = [];
  let [x, y] = [0, 0];
  let width = 0;
  const by = (dx: number, dy: number): Point => {
    x += dx;
    y += dy;
    return [x, y];
  };
  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index] ?? 0;
    if (byte >= 32) {
      if (byte <= 246) stack.push(byte - 139);
      else if (byte < 255) {
        index += 1;
        const next = bytes[index] ?? 0;
        stack.push(
          byte <= 250 ? (byte - 247) * 256 + next + 108 : -(byte - 251) * 256 - next - 108,
        );
      } else {
        const [a = 0, b = 0, c = 0, d = 0] = bytes.slice(index + 1, index + 5);
        stack.push((a << 24) | (b << 16) | (c << 8) | d);
        index += 4;
      }
      continue;
    }
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = stack;
    switch (byte) {
      case 1: // hstem
      case 3: // vstem
      case 10: // callsubr, which here only changes the hints
        break;
      case 4:
        steps.push(['M', by(0, a)]);
        break;
      case 5:
        steps.push(['L', by(a, b)]);
        break;
      case 6:
        steps.push(['L', by(a, 0)]);
        break;
      case 7:
        steps.push(['L', by(0, a)]);
        break;
      case 8:
        steps.push(['C', by(a, b), by(c, d), by(e, f)]);
        break;
      case 9:
        steps.push(['Z']);
        break;
      case 13:
        [x, width] = [a, b];
        break;
      case 14:
        return { steps, width };
      case 21:
        steps.push(['M', by(a, b)]);
        break;
      case 22:
        steps.push(['M', by(a, 0)]);
        break;
      case 30:
        steps.push(['C', by(0, a), by(b, c), by(d, 0)]);
        break;
      case 31:
        steps.push(['C', by(a, 0), by(b, c), by(0, d)]);
        break;
      default:
        throw new Error(`has a letter with the command ${String(byte)}`);
    }
    stack = [];
  }
  return { steps, width };
}
