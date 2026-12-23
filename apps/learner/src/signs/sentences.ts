/** A text with each of its sentences on a row of its own, as the head of a page has them (D-185). */
export function sentenceRows(text: string): string {
  return text.replace(/([.!?؟])\s+/gu, '$1\n');
}
