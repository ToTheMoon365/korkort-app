import { describe, expect, it } from '@jest/globals';

import { sentenceRows } from './sentences';

describe('the sentences of a text on rows of their own (D-185)', () => {
  it('gives each sentence a row, also a question and one in Arabic', () => {
    expect(sentenceRows('Oftast runda. De förbjuder något.')).toBe(
      'Oftast runda.\nDe förbjuder något.',
    );
    expect(sentenceRows('Vet du? Bra! Läs mer.')).toBe('Vet du?\nBra!\nLäs mer.');
    expect(sentenceRows('هل تعرف؟ اقرأ المزيد.')).toBe('هل تعرف؟\nاقرأ المزيد.');
  });

  it('keeps one sentence, and a full stop inside a word, on its row', () => {
    expect(sentenceRows('De visar vägen.')).toBe('De visar vägen.');
    expect(sentenceRows('Högst 3.5 ton får passera.')).toBe('Högst 3.5 ton får passera.');
  });
});
