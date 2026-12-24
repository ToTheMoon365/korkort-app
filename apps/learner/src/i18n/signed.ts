import type { Direction } from './languages';

/** Keeps a number from left to right with its sign before it, inside a text from right to left. */
const leftToRight = '\u200e';

/** A change in points with its sign, such as +9 and −2, or ±0. */
export function signed(points: number, direction: Direction): string {
  const text = points === 0 ? '±0' : `${points > 0 ? '+' : '−'}${String(Math.abs(points))}`;
  return direction === 'rtl' ? leftToRight + text : text;
}
