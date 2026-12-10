import { describe, expect, it } from 'vitest';

import { removeContactDetails, removedDetail } from '../src/index.ts';

describe('contact details in coach questions (SWR-AI-023)', () => {
  it.each([
    'anna.svensson@example.se',
    'a+coach@mail.example.com',
    '070-123 45 67',
    '0701234567',
    '+46 70 123 45 67',
    '+46701234567',
    '0046 70 123 45 67',
    '08-123 456 78',
    '(08) 123 45 67',
    '031-12 34 56',
    '19850709-1234',
    '850709-1234',
    '850709+1234',
    '8507091234',
    '198507091234',
    '٠٧٠-١٢٣ ٤٥ ٦٧',
    '٨٥٠٧٠٩-١٢٣٤',
  ])('replaces %s', (detail) => {
    const text = `Kan du skicka svaret till ${detail} i stället?`;
    expect(removeContactDetails(text)).toBe(
      `Kan du skicka svaret till ${removedDetail} i stället?`,
    );
  });

  it.each([
    'Får jag köra i 50 km/h här?',
    'Gränsen är 0,2 promille.',
    'Vad säger Trafikförordningen (1998:1276) 3 kap. 18 §?',
    'Gäller regeln från 2027-03-28 klockan 02:00?',
    'Hur lång är bromssträckan vid 90 km/h och 110 km/h?',
    'Varför är svar A rätt men inte svar B?',
    'لماذا الإجابة A صحيحة؟',
    'هل السرعة ٥٠ كم/س هنا؟',
    'Maxaa jawaabta A u sax tahay?',
  ])('keeps %s', (text) => {
    expect(removeContactDetails(text)).toBe(text);
  });

  it('keeps the punctuation after an email address', () => {
    expect(
      removeContactDetails('Skriv till anna@example.se. Eller till bo@mail.example.com, tack.'),
    ).toBe(`Skriv till ${removedDetail}. Eller till ${removedDetail}, tack.`);
  });

  it('removes several details in one text, and changes nothing when applied again', () => {
    const text = 'Jag heter Anna, anna@example.se, 0701234567, 850709-1234.';
    const removed = removeContactDetails(text);
    expect(removed).toBe(`Jag heter Anna, ${removedDetail}, ${removedDetail}, ${removedDetail}.`);
    expect(removeContactDetails(removed)).toBe(removed);
  });
});
