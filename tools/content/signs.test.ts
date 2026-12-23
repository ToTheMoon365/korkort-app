// The SVG images of road signs from Transportstyrelsen's files (D-152, ADR-011).
import { describe, expect, it } from 'vitest';

import { svgProblem } from './images.ts';
import { signSvg } from './signs.ts';

/** The inks of the signs' red, yellow and black, as the files of Illustrator 8 name them. */
const red = '0 0.91 0.76 0 (PANTONE 185 C) 0 x';
const yellow = '0 0.16 1 0 (PANTONE 116 C) 0 x';

/** A file of Adobe Illustrator 8, as most of Transportstyrelsen's files are, with the lines of its drawing. */
function eps8(...drawing: string[]): string {
  return [
    '%!PS-Adobe-3.0 EPSF-3.0',
    '%%Creator: Adobe Illustrator(R) 8.0',
    '%%HiResBoundingBox: 100 200 300 400',
    '%%EndSetup',
    '%AI5_BeginLayer',
    ...drawing,
    '%AI5_EndLayer--',
  ].join('\r');
}

/** A file of Adobe Illustrator 11 or later on a page of 200 by 100 points, with the lines of its drawing. */
function eps11(...drawing: string[]): string {
  return [
    '%!PS-Adobe-3.1 EPSF-3.0',
    '%%Creator: Adobe Illustrator(R) 24.0',
    '%%HiResBoundingBox: 0 0 200 100',
    '%%EndPageSetup',
    '1 -1 scale 0 -100 translate',
    'pgsv',
    '[1 0 0 1 0 0 ]ct',
    ...drawing,
    'pgrs',
    '%%PageTrailer',
  ].join('\n');
}

/** A Type 1 outline from its bytes, encrypted as every such outline is, in hexadecimal digits. */
function encrypted(outline: readonly number[]): string {
  let key = 4330;
  return [0, 0, 0, 0, ...outline]
    .map((value) => {
      const byte = value ^ (key >> 8);
      key = ((byte + key) * 52845 + 22719) & 0xffff;
      return byte.toString(16).padStart(2, '0');
    })
    .join('');
}

/** A number from 108 to 1131 as an outline writes it. */
function large(value: number): number[] {
  return [247 + Math.floor((value - 108) / 256), (value - 108) % 256];
}

/** The paths of an SVG, each as its attributes. */
function pathsOf(svg: string): string[] {
  return [...svg.matchAll(/<path ([^>]*)\/>/g)].map(([, attributes = '']) => attributes);
}

describe('the SVG of a road sign from its EPS file (D-152, ADR-011)', () => {
  it("draws the paths of the drawing layer in the signs' colours, with the axes of SVG", () => {
    const svg = signSvg(
      eps8(
        red,
        ...['100 200 m', '300 200 L', '200 400 L', 'f'],
        yellow,
        ...['150 250 m', '250 250 L', '200 300 250 350 200 350 c', 'f'],
        ...['0 0 0 1 K', '3 w', '180 280 m', '220 280 L', 'S'],
      ),
    );
    expect(svg).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
        '<path d="M0 200h200l-100-200z" fill="#ee3a42"/>' +
        '<path d="M50 150h100c-50-50 0-100-50-100z" fill="#ffd204"/>' +
        '<path d="M80 120h40" fill="none" stroke="#000000" stroke-width="3" stroke-miterlimit="10"/>' +
        '</svg>\n',
    );
    expect(svgProblem(svg)).toBeUndefined();
  });

  it('cuts the picture to the sign, without the marks for the printer', () => {
    const svg = signSvg(
      eps8(
        // A cross of thin lines beside the sign, and a path that is never painted.
        ...['0.572549 0 0.137255 0 K', '0.14 w', '110 210 m', '110 230 L', 'S'],
        ...['100 220 m', '120 220 L', 'S', '100 200 m', '300 400 L', 'n'],
        // A round sign from 200 to 260 and from 300 to 360, whose control points reach farther.
        yellow,
        ...['200 330 m', '200 370 260 370 260 330 c', '260 290 200 290 200 330 c', 'f'],
      ),
    );
    expect(svg).toContain('viewBox="0 0 60 60"');
    expect(pathsOf(svg)).toEqual(['d="M0 30c0-40 60-40 60 0c0 40-60 40-60 0z" fill="#ffd204"']);
  });

  it('draws the contours of a white car or hand only when asked, thick enough for a phone', () => {
    const car = eps8(
      // A yellow square of 100 points with a contour around it, and an arm beside it that is a contour only.
      ...[yellow, '0 0 0 1 K', '0.176 w', '100 200 m', '200 200 L', '200 300 L', '100 300 L', 'b'],
      ...['220 250 m', '260 250 L', 'S'],
    );
    expect(pathsOf(signSvg(car))).toEqual(['d="M0 100h100v-100h-100z" fill="#ffd204"']);
    const drawn = signSvg(car, { contours: true });
    expect(pathsOf(drawn)).toHaveLength(2);
    const widths = [...drawn.matchAll(/stroke-width="([^"]*)"/g)].map((width) => Number(width[1]));
    expect(widths).toHaveLength(2);
    const longerSide = Math.max(
      ...(/viewBox="0 0 (\S+) (\S+)"/.exec(drawn)?.slice(1).map(Number) ?? []),
    );
    for (const width of widths) expect(width / longerSide).toBeGreaterThan(0.004);
  });

  it('keeps the settings of a line and the short forms of a curve', () => {
    const svg = signSvg(
      eps8(
        ...['0 0 0 1 K', '4 w', '1 J', '1 j', '[8 4 ]0 d'],
        ...['120 300 m', '160 340 200 300 v', '240 340 280 300 y', 'S'],
        ...['2 J', '2 j', '[]0 d', '120 260 m', '280 260 L', 'S'],
      ),
    );
    const [curves, line] = pathsOf(svg);
    // Each curve reaches 17.78 above its ends, and half the line more.
    expect(curves).toContain('d="M2 19.78c0 0 40-40 80 0c40-40 80 0 80 0"');
    expect(curves).toContain('stroke-linecap="round" stroke-linejoin="round"');
    expect(curves).toContain('stroke-dasharray="8 4"');
    expect(line).toContain('stroke-linecap="square" stroke-linejoin="bevel"');
    expect(line).not.toContain('dasharray');
  });

  it('gives inks that are nearly the same one colour, and refuses any other ink', () => {
    const square = ['100 200 m', '300 200 L', '300 400 L', '100 400 L', 'f'];
    const colourOf = (ink: string) => /fill="([^"]*)"/.exec(signSvg(eps8(ink, ...square)))?.[1];
    expect(colourOf('0 1 1 0 k')).toBe(colourOf(red));
    expect(colourOf('0 0.15 0.94 0 k')).toBe(colourOf(yellow));
    expect(colourOf('1 0 0.65 0.3 k')).toBe('#008065');
    expect(() => colourOf('0 0.5 0 0 k')).toThrow('has the ink 0 0.5 0 0, which is no colour');
    expect(() => colourOf('0 0.91 0.76 0 (PANTONE 185 C) 0.5 x')).toThrow('uses a tint of an ink');
  });

  it('draws the format of Illustrator 11 and later', () => {
    const svg = signSvg(
      eps11(
        ...['np', '0 0 mo', '0 100 li', '200 100 li', '200 0 li', 'cp', 'clp'],
        ...['/0 ', '<<', '/Name (PANTONE 294 C)', '/Components [ 1 .58 0 .21 ] ', '>>'],
        ...['/CSD add_res', '1 /0 /CSD get_res sepcs', '1 sep'],
        ...['20 10 mo', '180 10 li', '180 90 li', '20 90 li', 'cp', 'f'],
        ...['gsave', '0 0 0 0 cmyk', '6 lw', '1 lc', '1 lj', '[4 2 ]0 dsh'],
        ...['40 50 mo', '40 20 80 20 80 50 cv', '@', 'grestore'],
        ...['100 40 mo', '120 40 li', '120 60 li', 'cp', 'f'],
      ),
    );
    expect(svg).toContain('viewBox="0 0 160 80"');
    expect(pathsOf(svg)).toEqual([
      'd="M0 0h160v80h-160z" fill="#005596"',
      'd="M20 40c0-30 40-30 40 0" fill="none" stroke="#ffffff" stroke-width="6"' +
        ' stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="4 2"',
      // The pen is as it was before gsave.
      'd="M80 30h20v20z" fill="#005596"',
    ]);
  });

  it("writes the words of a sign with the letters of the file's own typeface, and no other words", () => {
    // The letter I: 500 wide, with a bar from 200 to 300 that is 700 high.
    const letter = encrypted([
      ...[139, ...large(500), 13],
      ...[...large(200), 22, 239, 6, ...large(700), 7, 39, 6, 9, 14],
    ]);
    const svg = signSvg(
      eps11(
        ...['%ADOBeginSubsetFont: TratexSvart Initial', 'dup 73 /I put', 'dup 214 /Odieresis put'],
        ...[`/I <${letter}> |-`, `/Odieresis <${letter}> |-`, '%ADOEndSubsetFont'],
        ...['0 0 0 1 cmyk', 'BKXQYF+TratexSvart*1 [20 0 0 -20 0 0 ]msf'],
        ...['50 80 mo', '(I\\326)sh'],
        ...['XYZABC+Helvetica*1 [20 0 0 -20 0 0 ]msf', '10 95 mo', '(Skala 1:10)sh'],
      ),
    );
    expect(svg).toContain('viewBox="0 0 12 14"');
    expect(pathsOf(svg).map((path) => /d="([^"]*)"/.exec(path)?.[1])).toEqual([
      'M0 14h2v-14h-2z',
      'M10 14h2v-14h-2z',
    ]);
  });

  it('paints a plate that the file only outlines in the colours given, from the outside in', () => {
    const box = (left: number, bottom: number, right: number, top: number) => [
      `${String(left)} ${String(bottom)} m`,
      ...[`${String(right)} ${String(bottom)} L`, `${String(right)} ${String(top)} L`],
      `${String(left)} ${String(top)} L`,
    ];
    const plate = eps8(
      ...['0 0 0 1 K', '1 w'],
      // The hole of a letter, before the letter and the plate that it lies in.
      ...[...box(140, 240, 150, 250), 's', ...box(130, 230, 160, 260), 's'],
      // The plate and its border, which reach equally far, and its ground, which is white at first.
      ...[...box(100, 200, 300, 300), 's', ...box(300, 200, 100, 300), 's'],
      ...['0 0 0 0 k', ...box(110, 210, 290, 290), 'f', ...box(110, 210, 290, 290), 's'],
      // A letter with an ink of its own and a hole.
      ...[red, ...box(200, 230, 230, 260), 'f', '0 0 0 0 k', ...box(210, 240, 220, 250), 'f'],
    );
    const colours = ['yellow', 'red', 'yellow', 'black', 'yellow'];
    expect(pathsOf(signSvg(plate, { colours }))).toEqual([
      'd="M0 100h200v-100h-200z" fill="#ffd204"',
      'd="M200 100h-200v-100h200z" fill="#ee3a42"',
      'd="M10 90h180v-80h-180z" fill="#ffd204"',
      'd="M30 70h30v-30h-30z" fill="#000000"',
      'd="M40 60h10v-10h-10z" fill="#ffd204"',
      'd="M100 70h30v-30h-30z" fill="#ee3a42"',
      'd="M110 60h10v-10h-10z" fill="#ffd204"',
    ]);
    expect(() => signSvg(plate, { colours: colours.slice(0, 4) })).toThrow(
      'needs a colour for depth 4',
    );
    expect(() => signSvg(plate, { colours: [...colours.slice(0, 4), 'pink'] })).toThrow(
      'needs a colour',
    );
  });

  it('refuses a file of another program and a drawing that it cannot draw', () => {
    const triangle = [red, '100 200 m', '300 200 L', '200 400 L'];
    expect(() => signSvg(eps8(...triangle, 'f').replace('Adobe Ill', 'Another Ill'))).toThrow(
      'is not an EPS file of Adobe Illustrator',
    );
    expect(() => signSvg(eps8(...triangle, '*u', 'f'))).toThrow('uses the operator *u');
    expect(() => signSvg(eps8(...triangle, 'n'))).toThrow('paints nothing');
    expect(() => signSvg(eps11('2 2 scale'))).toThrow('scales its drawing');
  });
});
