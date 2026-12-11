import { describe, expect, it } from 'vitest';

import {
  agent,
  approvedQuestion,
  approvedRoadSign,
  approvedTheorySection,
  changed,
  inAllLanguages,
  option,
  passedRecords,
  removed,
  source,
} from './fixtures.ts';
import { formatProblem, formatSourceReference, validateContent } from './index.ts';

/** The problems that the schema and the checks find, as the content checks print them. */
function problems(...items: unknown[]): string[] {
  return items.flatMap((item) => validateContent(item).problems.map(formatProblem));
}

describe('the complete fixtures', () => {
  it('pass every check', () => {
    expect(problems(approvedQuestion(), approvedRoadSign(), approvedTheorySection())).toEqual([]);
  });
});

describe('road signs', () => {
  it('TC-CMS-028 accepts a complete road sign, and names each field of the model that a copy lacks', () => {
    expect(problems(approvedRoadSign())).toEqual([]);
    const fields: [string[], string][] = [
      [['package'], 'SWR-CMS-049'],
      [['code'], 'SWR-CMS-049'],
      [['category'], 'SWR-CMS-049'],
      [['image'], 'SWR-CMS-049'],
      [['name'], 'SWR-CMS-049'],
      [['name', 'sv'], 'SWR-CMS-049'],
      [['meaning'], 'SWR-CMS-049'],
      [['meaning', 'sv'], 'SWR-CMS-049'],
      [['sources'], 'SWR-CMS-003'],
      [['version'], 'SWR-CMS-049'],
      [['state'], 'SWR-CMS-025'],
    ];
    for (const [path, requirement] of fields) {
      expect(problems(removed(approvedRoadSign(), ...path))).toEqual([
        `sign-1: ${path.join('.')}: is required (${requirement})`,
      ]);
    }
  });

  it('TC-CMS-028 rejects a sign category that is not an ID', () => {
    expect(problems(changed(approvedRoadSign(), ['category'], 'Warning signs'))).toEqual([
      'sign-1: category: must be lowercase letters and digits, joined by single hyphens (SWR-CMS-049)',
    ]);
  });
});

describe('answer options', () => {
  const withOptions = (count: number, correct: number): unknown =>
    changed(
      approvedQuestion(),
      ['options'],
      Array.from({ length: count }, (_, index) => option('abcdef'.charAt(index), index < correct)),
    );

  it('TC-CMS-001 accepts only 2 to 5 options with exactly one correct', () => {
    expect(problems(withOptions(1, 1))).toEqual([
      'q-1: options: a question needs 2 to 5 answer options, not 1 (SWR-CMS-001)',
    ]);
    expect(problems(withOptions(2, 1))).toEqual([]);
    expect(problems(withOptions(5, 1))).toEqual([]);
    expect(problems(withOptions(6, 1))).toEqual([
      'q-1: options: a question needs 2 to 5 answer options, not 6 (SWR-CMS-001)',
    ]);
    expect(problems(withOptions(4, 0))).toEqual([
      'q-1: options: a question needs exactly one correct option, not 0 (SWR-CMS-001)',
    ]);
    expect(problems(withOptions(4, 1))).toEqual([]);
    expect(problems(withOptions(4, 2))).toEqual([
      'q-1: options: a question needs exactly one correct option, not 2 (SWR-CMS-001)',
    ]);
  });

  it('needs a text or an image in each option, and unique option IDs', () => {
    expect(problems(removed(approvedQuestion(), 'options', 1, 'text'))).toEqual([
      'q-1: options[1]: option b needs a text or an image (SWR-CMS-023)',
    ]);
    expect(problems(changed(approvedQuestion(), ['options', 2, 'id'], 'a'))).toEqual([
      'q-1: options[2].id: option a appears twice (SWR-CMS-023)',
    ]);
  });
});

describe('explanations', () => {
  it('TC-CMS-002 rejects a release in which one option lacks its Somali explanation, and names it', () => {
    const release = [
      approvedQuestion('q-1'),
      removed(approvedQuestion('q-2'), 'options', 1, 'explanation', 'so'),
      approvedRoadSign(),
      approvedTheorySection(),
    ];
    expect(problems(...release)).toEqual([
      'q-2: options[1].explanation.so: the explanation of option b lacks Somali (SWR-CMS-002)',
    ]);
  });

  it('TC-CMS-002 rejects an approved option without an explanation', () => {
    expect(problems(removed(approvedQuestion(), 'options', 2, 'explanation'))).toEqual([
      'q-1: options[2].explanation: option c has no explanation (SWR-CMS-002)',
    ]);
  });
});

describe('source references', () => {
  it('TC-CMS-003 requires a source reference with the name, number and section of the provision', () => {
    expect(formatSourceReference(source)).toBe('Trafikförordningen (1998:1276) 3 kap. 18 §');
    expect(problems(approvedQuestion())).toEqual([]);
    expect(problems(removed(approvedQuestion(), 'sources'))).toEqual([
      'q-1: sources: is required (SWR-CMS-003)',
    ]);
    expect(problems(changed(approvedQuestion(), ['sources'], []))).toEqual([
      'q-1: sources: needs at least one source reference (SWR-CMS-003)',
    ]);
    for (const part of ['name', 'number', 'section']) {
      expect(problems(removed(approvedQuestion(), 'sources', 0, part))).toEqual([
        `q-1: sources[0].${part}: is required (SWR-CMS-003)`,
      ]);
    }
  });
});

describe('content languages', () => {
  it('TC-CMS-008 names each item whose road sign name, road sign meaning or theory section lacks Somali', () => {
    const release = [
      approvedQuestion(),
      removed(approvedRoadSign('sign-1'), 'name', 'so'),
      removed(approvedRoadSign('sign-2'), 'meaning', 'so'),
      removed(approvedTheorySection(), 'text', 'so'),
    ];
    expect(problems(...release)).toEqual([
      'sign-1: name.so: the name lacks Somali (SWR-CMS-013)',
      'sign-2: meaning.so: the meaning lacks Somali (SWR-CMS-013)',
      'theory-1: text.so: the text lacks Somali (SWR-CMS-013)',
    ]);
  });

  it('lets a draft road sign lack the translations of its name and meaning', () => {
    const draft = changed(approvedRoadSign(), ['state'], 'draft');
    expect(problems(removed(removed(draft, 'name', 'ar'), 'meaning', 'so'))).toEqual([]);
  });

  it('TC-CMS-008 requires every language in the question and its options', () => {
    const release = [
      removed(approvedQuestion('q-1'), 'text', 'en'),
      removed(approvedQuestion('q-2'), 'options', 0, 'text', 'ar'),
    ];
    expect(problems(...release)).toEqual([
      'q-1: text.en: the question text lacks English (SWR-CMS-013)',
      'q-2: options[0].text.ar: the text of option a lacks Arabic (SWR-CMS-013)',
    ]);
  });
});

describe('translation verification', () => {
  const isArabicAgainstOriginal = (record: { language: string; against: string }): boolean =>
    record.language === 'ar' && record.against === 'original';

  it('TC-CMS-009 rejects a translation verified against an older Swedish original until it passes again', () => {
    const renewedExceptArabic = passedRecords(2).filter(
      (record) => !isArabicAgainstOriginal(record),
    );
    let question = changed(approvedQuestion(), ['state'], 'verified');
    question = changed(question, ['version'], 2);
    question = changed(question, ['text', 'sv'], 'Which answer is right? (sv)');
    question = changed(question, ['verifications'], [...passedRecords(1), ...renewedExceptArabic]);
    expect(problems(question)).toEqual([
      'q-1: verifications: the Arabic version has no passed verification against the Swedish original of version 2 (SWR-CMS-014)',
    ]);

    const arabicRenewed = {
      ...passedRecords(2).find(isArabicAgainstOriginal),
      at: '2026-12-02T12:00:00Z',
    };
    question = changed(
      question,
      ['verifications'],
      [...passedRecords(1), ...renewedExceptArabic, arabicRenewed],
    );
    expect(problems(question)).toEqual([]);
  });

  it('TC-CMS-009 lets the latest verification decide, and a failure win a tie', () => {
    const arabic = passedRecords(1).find(isArabicAgainstOriginal);
    const failedLater = { ...arabic, result: 'failed', at: '2026-12-02T12:00:00Z' };
    const failedAtOnce = { ...arabic, result: 'failed' };
    const rejected = [
      'q-1: verifications: the Arabic version has no passed verification against the Swedish original of version 1 (SWR-CMS-014)',
    ];
    expect(
      problems(changed(approvedQuestion(), ['verifications'], [...passedRecords(1), failedLater])),
    ).toEqual(rejected);
    expect(
      problems(changed(approvedQuestion(), ['verifications'], [...passedRecords(1), failedAtOnce])),
    ).toEqual(rejected);
    const passedAgain = { ...arabic, at: '2026-12-03T12:00:00Z' };
    const records = [...passedRecords(1), failedLater, passedAgain];
    expect(problems(changed(approvedQuestion(), ['verifications'], records))).toEqual([]);
  });
});

describe('text alternatives', () => {
  const neededImage = {
    type: 'image',
    file: 'media/q-1.webp',
    neededToAnswer: true,
    alt: inAllLanguages('A bend'),
  };
  const imageOption = { file: 'media/q-1-a.webp', alt: inAllLanguages('Sign A1') };

  it('TC-CMS-010 names an image option and a needed question image without an Arabic text alternative', () => {
    let question = changed(approvedQuestion(), ['media'], neededImage);
    question = changed(question, ['options', 0, 'image'], imageOption);
    expect(problems(question)).toEqual([]);

    question = removed(question, 'media', 'alt', 'ar');
    question = removed(question, 'options', 0, 'image', 'alt', 'ar');
    expect(problems(question)).toEqual([
      'q-1: options[0].image.alt.ar: the text alternative of the image of option a lacks Arabic (SWR-CMS-015)',
      'q-1: media.alt.ar: the text alternative of the image lacks Arabic (SWR-CMS-015)',
    ]);
  });

  it('TC-CMS-010 requires a text alternative for every image option and needed image, also in a draft', () => {
    const draft = changed(approvedQuestion(), ['state'], 'draft');
    const withoutAlt = changed(draft, ['media'], {
      type: 'image',
      file: 'media/q-1.webp',
      neededToAnswer: true,
    });
    expect(problems(withoutAlt)).toEqual([
      'q-1: media.alt: the image is needed to answer but has no text alternative (SWR-CMS-015)',
    ]);
    expect(problems(changed(withoutAlt, ['media', 'neededToAnswer'], false))).toEqual([]);
    expect(problems(changed(draft, ['options', 0, 'image'], { file: 'media/q-1-a.webp' }))).toEqual(
      ['q-1: options[0].image.alt: is required (SWR-CMS-015)'],
    );
  });
});

describe('the question model', () => {
  it('TC-CMS-016 accepts a complete question and names the field that a copy lacks', () => {
    expect(problems(approvedQuestion())).toEqual([]);
    const fields = [
      'id',
      'package',
      'version',
      'state',
      'testArea',
      'knowledgePoint',
      'text',
      'options',
      'sources',
      'origin',
    ];
    for (const field of fields) {
      const found = validateContent(removed(approvedQuestion(), field)).problems;
      expect(found).toEqual([expect.objectContaining({ path: field, message: 'is required' })]);
    }
    const nested: [(string | number)[], string][] = [
      [['text', 'sv'], 'text.sv'],
      [['options', 0, 'id'], 'options[0].id'],
    ];
    for (const [path, named] of nested) {
      const found = validateContent(removed(approvedQuestion(), ...path)).problems;
      expect(found).toEqual([expect.objectContaining({ path: named, message: 'is required' })]);
    }
    expect(
      problems(changed(approvedQuestion(), ['media'], { type: 'image', neededToAnswer: false })),
    ).toEqual(['q-1: media.file: is required (SWR-CMS-023)']);
  });

  it('TC-CMS-016 rejects a field that the model does not have, and content of no known kind', () => {
    expect(problems(changed(approvedQuestion(), ['colour'], 'red'))).toEqual([
      'q-1: Unrecognized key: "colour" (SWR-CMS-023)',
    ]);
    expect(problems(changed(approvedQuestion(), ['kind'], 'quiz'))).toEqual([
      expect.stringMatching(/^q-1: kind: Invalid discriminator value/),
    ]);
    expect(problems('a question')).toEqual([
      'Invalid input: expected object, received string (SWR-CMS-024)',
    ]);
  });
});

describe('states and verification records', () => {
  it('TC-CMS-017 accepts the four states and rejects any other', () => {
    for (const state of ['draft', 'verified', 'approved', 'withdrawn']) {
      expect(problems(changed(approvedQuestion(), ['state'], state))).toEqual([]);
    }
    expect(problems(changed(approvedQuestion(), ['state'], 'published'))).toEqual([
      'q-1: state: Invalid option: expected one of "draft"|"verified"|"approved"|"withdrawn" (SWR-CMS-025)',
    ]);
  });

  it('TC-CMS-017 rejects a verified item whose Arabic version lacks a passed record for one cited provision', () => {
    const second = { name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 19 §' };
    const records = passedRecords(1, [source, second]).filter(
      (record) => !(record.language === 'ar' && record.against === formatSourceReference(second)),
    );
    let question = changed(approvedQuestion(), ['state'], 'verified');
    question = changed(question, ['sources'], [source, second]);
    question = changed(question, ['verifications'], records);
    expect(problems(question)).toEqual([
      'q-1: verifications: the Arabic version has no passed verification against Trafikförordningen (1998:1276) 3 kap. 19 § for version 1 (SWR-CMS-026)',
    ]);
  });

  it('TC-CMS-017 lets drafts and withdrawn items be incomplete and unverified', () => {
    for (const state of ['draft', 'withdrawn']) {
      let item = changed(approvedQuestion(), ['state'], state);
      item = removed(
        removed(removed(item, 'verifications'), 'text', 'so'),
        'options',
        0,
        'explanation',
      );
      expect(problems(item)).toEqual([]);
    }
  });

  it('TC-CMS-017 requires the result, the verifier with the model of an AI agent, and the time in every record', () => {
    const record = passedRecords(1)[0];
    const withRecord = (value: unknown): unknown =>
      changed(changed(approvedQuestion(), ['state'], 'draft'), ['verifications'], [value]);
    expect(problems(withRecord(record))).toEqual([]);
    expect(
      problems(withRecord({ ...record, verifier: { kind: 'person', name: 'Test Reviewer' } })),
    ).toEqual([]);
    expect(
      problems(withRecord({ ...record, verifier: { kind: 'agent', name: agent.name } })),
    ).toEqual(['q-1: verifications[0].verifier.model: is required (SWR-CMS-029)']);
    expect(problems(withRecord(removed(record, 'result')))).toEqual([
      'q-1: verifications[0].result: is required (SWR-CMS-029)',
    ]);
    expect(problems(withRecord(removed(record, 'at')))).toEqual([
      'q-1: verifications[0].at: is required (SWR-CMS-029)',
    ]);
    expect(problems(withRecord({ ...record, at: '1 December' }))).toEqual([
      'q-1: verifications[0].at: must be a time such as 2026-12-01T12:00:00Z (SWR-CMS-029)',
    ]);
  });
});

describe('origin', () => {
  it('TC-CMS-021 requires the origin and the flag for AI participation', () => {
    const withOrigin = (origin: unknown): unknown =>
      changed(approvedQuestion(), ['origin'], origin);
    expect(problems(withOrigin({ work: 'original', ai: false }))).toEqual([]);
    expect(
      problems(
        withOrigin({ work: 'free-source', source: 'Transportstyrelsen, Vägmärken', ai: false }),
      ),
    ).toEqual([]);
    expect(problems(removed(approvedQuestion(), 'origin'))).toEqual([
      'q-1: origin: is required (SWR-CMS-032)',
    ]);
    expect(problems(withOrigin({ work: 'original' }))).toEqual([
      'q-1: origin.ai: is required (SWR-CMS-032)',
    ]);
    expect(problems(withOrigin({ work: 'free-source', ai: true }))).toEqual([
      'q-1: origin.source: is required (SWR-CMS-032)',
    ]);
  });
});
