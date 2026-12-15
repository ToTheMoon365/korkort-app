// The wordmark of Kortklar (D-131): "kortklar" in Readex Pro SemiBold, the
// typeface of the Lexend family for easy reading, which also has Arabic. It
// is drawn as outlines with the font's own kerning and a tracking of
// -0.02 em, so it needs no font file and looks the same on Android and
// iOS. Each letter is a shape of its own, so that the launch screen can
// bring the letters in one by one. Readex Pro is under the SIL Open Font
// License 1.1, which allows a logo from its letters.
import Svg, { Path } from 'react-native-svg';

/** The box of the wordmark, in the font's units of 1000 to the em. */
const box = { width: 3719, height: 750 } as const;

/** A letter of the wordmark: where it starts in the box, its width and its outline. */
export interface WordmarkLetterShape {
  letter: string;
  x: number;
  width: number;
  viewBox: string;
  outline: string;
}

export const wordmarkLetters: readonly WordmarkLetterShape[] = [
  {
    letter: 'k',
    x: 0,
    width: 530,
    viewBox: '0 0 530 750',
    outline: 'M134 581 95 463 343 211H530ZM0 740V0H142V740ZM358 740 168 503 269 422 529 740Z',
  },
  {
    letter: 'o',
    x: 530,
    width: 560,
    viewBox: '0 0 560 750',
    outline:
      'M280 750Q199 750 136 714.5Q73 679 36.5 617Q0 555 0 476Q0 396 36.5 333.5' +
      'Q73 271 136 235.5Q199 200 280 200Q361 200 424 235.5Q487 271 523.5 333.5' +
      'Q560 396 560 476Q560 555 523.5 617Q487 679 424 714.5Q361 750 280 750Z' +
      'M280 627Q319 627 350 607Q381 587 398.5 553Q416 519 415 476' +
      'Q416 431 398.5 396.5Q381 362 350 342.5Q319 323 280 323Q241 323 209.5 343' +
      'Q178 363 160.5 397Q143 431 144 476Q143 519 160.5 553Q178 587 209.5 607' +
      'Q241 627 280 627Z',
  },
  {
    letter: 'r',
    x: 1177,
    width: 357,
    viewBox: '0 0 357 750',
    outline:
      'M0 740V211H137L142 381L118 345Q131 305 157.5 272Q184 239 220.5 219.5' +
      'Q257 200 297 200Q315 200 330.5 202.5Q346 205 357 210L319 365' +
      'Q308 360 290.5 355.5Q273 351 255 351Q232 351 211.5 359.5Q191 368 175.5 383.5' +
      'Q160 399 151.5 420Q143 441 143 467V740Z',
  },
  {
    letter: 't',
    x: 1567,
    width: 350,
    viewBox: '0 0 350 750',
    outline: 'M99 740V77H241V740ZM0 338V211H350V338Z',
  },
  {
    letter: 'k',
    x: 1989,
    width: 530,
    viewBox: '0 0 530 750',
    outline: 'M134 581 95 463 343 211H530ZM0 740V0H142V740ZM358 740 168 503 269 422 529 740Z',
  },
  {
    letter: 'l',
    x: 2572,
    width: 142,
    viewBox: '0 0 142 750',
    outline: 'M0 740V0H142V740Z',
  },
  {
    letter: 'a',
    x: 2797,
    width: 457,
    viewBox: '0 0 457 750',
    outline:
      'M323 740V409Q323 367 297.5 344.5Q272 322 229 322Q188 322 156 338' +
      'Q124 354 96 388L9 304Q57 254 116.5 227Q176 200 246 200Q310 200 357.5 220' +
      'Q405 240 431 280Q457 320 457 381V740ZM178 750Q128 750 87.5 730' +
      'Q47 710 23.5 674.5Q0 639 0 591Q0 550 15 518.5Q30 487 59.5 466.5' +
      'Q89 446 133.5 435Q178 424 237 424H393L384 519H235Q211 519 192.5 523' +
      'Q174 527 161.5 536Q149 545 142.5 557Q136 569 136 585Q136 602 145 615' +
      'Q154 628 169.5 635Q185 642 205 642Q234 642 260.5 632Q287 622 308 604' +
      'Q329 586 341 563L368 634Q347 668 317 694Q287 720 252 735Q217 750 178 750Z',
  },
  {
    letter: 'r',
    x: 3362,
    width: 357,
    viewBox: '0 0 357 750',
    outline:
      'M0 740V211H137L142 381L118 345Q131 305 157.5 272Q184 239 220.5 219.5' +
      'Q257 200 297 200Q315 200 330.5 202.5Q346 205 357 210L319 365' +
      'Q308 360 290.5 355.5Q273 351 255 351Q232 351 211.5 359.5Q191 368 175.5 383.5' +
      'Q160 399 151.5 420Q143 441 143 467V740Z',
  },
];

/** The height of the wordmark at a given width. */
export function wordmarkHeight(width: number): number {
  return (width * box.height) / box.width;
}

/** Where a letter starts and how wide it is, in a wordmark of the given width. */
export function letterPlace(
  shape: WordmarkLetterShape,
  width: number,
): { left: number; width: number } {
  const scale = width / box.width;
  return { left: shape.x * scale, width: shape.width * scale };
}

/** One letter of the wordmark, at its size in a wordmark of the given width. */
export function WordmarkLetter({
  shape,
  width,
  colour,
}: {
  shape: WordmarkLetterShape;
  width: number;
  colour: string;
}) {
  return (
    <Svg
      width={letterPlace(shape, width).width}
      height={wordmarkHeight(width)}
      viewBox={shape.viewBox}
    >
      <Path d={shape.outline} fill={colour} />
    </Svg>
  );
}
