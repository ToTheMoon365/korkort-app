import { describe, expect, it } from 'vitest';

import {
  agent,
  approvedLesson,
  approvedMoment,
  approvedQuestion,
  approvedRoadSign,
  approvedTheorySection,
  changed,
  checkQuestion,
  coursePlan,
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
    expect(
      problems(
        approvedQuestion(),
        approvedRoadSign(),
        approvedTheorySection(),
        approvedMoment(),
        approvedLesson(),
        coursePlan(),
      ),
    ).toEqual([]);
  });
});

describe('lessons and their checks (WP-129)', () => {
  const lesson = approvedLesson();
  const other = { name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 21 §' };

  it('TC-CMS-007 accepts a lesson in every language with its paragraphs, picture, scene and the sources of each paragraph, and names each field that a copy lacks', () => {
    expect(problems(lesson)).toEqual([]);
    const fields: [(string | number)[], string][] = [
      [['moment'], 'lesson-1: moment: is required (SWR-CMS-010)'],
      [['title'], 'lesson-1: title: is required (SWR-CMS-010)'],
      [['blocks'], 'lesson-1: blocks: is required (SWR-CMS-010)'],
      [['check'], 'lesson-1: check: is required (SWR-CMS-058)'],
      [['blocks', 1, 'alt'], 'lesson-1: blocks[1].alt: is required (SWR-CMS-010)'],
      [['blocks', 2, 'file'], 'lesson-1: blocks[2].file: is required (SWR-CMS-010)'],
      [['check', 0, 'explanation'], 'lesson-1: check[0].explanation: is required (SWR-CMS-058)'],
    ];
    for (const [path, problem] of fields) {
      expect(problems(removed(lesson, ...path))).toEqual([problem]);
    }
  });

  it('TC-CMS-007 lets a draft lesson lack its translations, and requires them from the state verified on', () => {
    const swedishOnly = changed(
      changed(lesson, ['blocks', 0, 'text'], { sv: 'När du ska väja' }),
      ['state'],
      'draft',
    );
    expect(problems(swedishOnly)).toEqual([]);
    expect(problems(changed(swedishOnly, ['state'], 'verified'))).toEqual([
      'lesson-1: blocks[0].text.en: the text of block 1 lacks English (SWR-CMS-013)',
      'lesson-1: blocks[0].text.ar: the text of block 1 lacks Arabic (SWR-CMS-013)',
      'lesson-1: blocks[0].text.so: the text of block 1 lacks Somali (SWR-CMS-013)',
    ]);
  });

  it('TC-CMS-034 accepts a check of three and of five questions, and rejects one of two and one of six', () => {
    const withQuestions = (count: number): unknown =>
      changed(
        lesson,
        ['check'],
        Array.from({ length: count }, (_, index) => checkQuestion(`check-${String(index + 1)}`)),
      );
    expect(problems(withQuestions(3))).toEqual([]);
    expect(problems(withQuestions(5))).toEqual([]);
    expect(problems(withQuestions(2))).toEqual([
      'lesson-1: check: a check needs 3 to 5 questions, not 2 (SWR-CMS-059)',
    ]);
    expect(problems(withQuestions(6))).toEqual([
      'lesson-1: check: a check needs 3 to 5 questions, not 6 (SWR-CMS-059)',
    ]);
  });

  it('TC-CMS-034 requires each check question to have one right answer, options of its own and an ID of its own', () => {
    expect(problems(changed(lesson, ['check', 0, 'options', 0, 'correct'], true))).toEqual([
      'lesson-1: check[0].options: question check-1 needs exactly one right answer, not 2 (SWR-CMS-058)',
    ]);
    expect(problems(changed(lesson, ['check', 1, 'options', 2, 'id'], 'a'))).toEqual([
      'lesson-1: check[1].options: question check-2 has option a twice (SWR-CMS-058)',
    ]);
    expect(problems(changed(lesson, ['check', 2, 'id'], 'check-1'))).toEqual([
      'lesson-1: check: has question check-1 twice (SWR-CMS-058)',
    ]);
  });

  it('TC-CMS-035 rejects a lesson with a paragraph that references no source, and names the paragraph', () => {
    expect(problems(changed(lesson, ['blocks', 3, 'sources'], []))).toEqual([
      'lesson-1: blocks[3].sources: paragraph 2 references no source (SWR-CMS-060)',
    ]);
    expect(problems(removed(lesson, 'blocks', 0, 'sources'))).toEqual([
      'lesson-1: blocks[0].sources: paragraph 1 references no source (SWR-CMS-060)',
    ]);
  });

  it('TC-CMS-035 requires the lesson to list every source that a paragraph or a check question cites', () => {
    const cited = formatSourceReference(other);
    expect(problems(changed(lesson, ['blocks', 0, 'sources'], [other]))).toEqual([
      `lesson-1: blocks[0].sources: paragraph 1 cites ${cited}, which the lesson's sources do not list (SWR-CMS-003)`,
    ]);
    expect(problems(changed(lesson, ['check', 1, 'sources'], [other]))).toEqual([
      `lesson-1: check[1].sources: question check-2 cites ${cited}, which the lesson's sources do not list (SWR-CMS-003)`,
    ]);
  });
});

describe('moments and the course plan', () => {
  it('TC-CMS-032 accepts a complete moment, and names each field of the model that a copy lacks', () => {
    expect(problems(approvedMoment())).toEqual([]);
    const fields: [string[], string][] = [
      [['package'], 'SWR-CMS-055'],
      [['testArea'], 'SWR-CMS-055'],
      [['name'], 'SWR-CMS-055'],
      [['name', 'sv'], 'SWR-CMS-055'],
      [['book'], 'SWR-CMS-055'],
      [['plan'], 'SWR-CMS-055'],
      [['knowledgePoints'], 'SWR-CMS-055'],
      [['sources'], 'SWR-CMS-003'],
      [['version'], 'SWR-CMS-055'],
      [['state'], 'SWR-CMS-025'],
    ];
    for (const [path, requirement] of fields) {
      expect(problems(removed(approvedMoment(), ...path))).toEqual([
        `moment-1: ${path.join('.')}: is required (${requirement})`,
      ]);
    }
    // A moment may cover no goal, as in a package without a course plan.
    expect(problems(removed(approvedMoment(), 'goals'))).toEqual([]);
  });

  it('TC-CMS-032 rejects a moment without knowledge points, a place below 1, and a knowledge point or goal listed twice', () => {
    expect(problems(changed(approvedMoment(), ['knowledgePoints'], []))).toEqual([
      'moment-1: knowledgePoints: needs at least one knowledge point (SWR-CMS-055)',
    ]);
    expect(problems(changed(approvedMoment(), ['plan'], 0))).toEqual([
      'moment-1: plan: must be 1 or more (SWR-CMS-055)',
    ]);
    expect(problems(changed(approvedMoment(), ['book'], 1.5))).toEqual([
      'moment-1: book: must be a whole number (SWR-CMS-055)',
    ]);
    const twice = changed(
      changed(approvedMoment(), ['knowledgePoints'], ['kp-1', 'kp-2', 'kp-1']),
      ['goals'],
      ['1-2-1', '1-2-1'],
    );
    expect(problems(twice)).toEqual([
      'moment-1: knowledgePoints: lists knowledge point kp-1 twice (SWR-CMS-055)',
      'moment-1: goals: lists goal 1-2-1 twice (SWR-CMS-056)',
    ]);
  });

  it('TC-CMS-032 lets a draft moment lack the translations of its name, and requires them from the state verified on', () => {
    const swedishOnly = changed(approvedMoment(), ['name'], { sv: 'Väjningsplikt' });
    expect(problems(changed(swedishOnly, ['state'], 'draft'))).toEqual([]);
    expect(problems(changed(swedishOnly, ['state'], 'verified'))).toEqual([
      'moment-1: name.en: the name lacks English (SWR-CMS-013)',
      'moment-1: name.ar: the name lacks Arabic (SWR-CMS-013)',
      'moment-1: name.so: the name lacks Somali (SWR-CMS-013)',
    ]);
  });

  it('TC-CMS-032 accepts the goals of a course plan with their chapters and sections, and names what a copy lacks', () => {
    expect(problems(coursePlan())).toEqual([]);
    const fields = [
      ['name'],
      ['number'],
      ['source'],
      ['retrieved'],
      ['goals'],
      ['goals', 0, 'id'],
      ['goals', 0, 'section'],
      ['goals', 0, 'wording'],
    ];
    for (const path of fields) {
      const at = path
        .map((key, index) =>
          typeof key === 'number' ? `[${String(key)}]` : index === 0 ? key : `.${key}`,
        )
        .join('');
      expect(problems(removed(coursePlan(), ...path))).toEqual([
        `test-course-plan: ${at}: is required (SWR-CMS-056)`,
      ]);
    }
    expect(problems(changed(coursePlan(), ['goals'], []))).toEqual([
      'test-course-plan: goals: needs at least one goal (SWR-CMS-056)',
    ]);
    expect(problems(changed(coursePlan(), ['goals', 1, 'id'], '1-2-1'))).toEqual([
      'test-course-plan: goals: has goal 1-2-1 twice (SWR-CMS-056)',
    ]);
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

  it('TC-CMS-038 accepts a sign that no other sign is easily taken for, and rejects one that names itself or a sign twice', () => {
    expect(problems(removed(approvedRoadSign(), 'similar'))).toEqual([]);
    expect(problems(changed(approvedRoadSign(), ['similar'], ['sign-2', 'sign-3']))).toEqual([]);
    expect(
      problems(changed(approvedRoadSign(), ['similar'], ['sign-1', 'sign-2', 'sign-2'])),
    ).toEqual([
      'sign-1: similar: lists road sign sign-2 twice (SWR-CMS-062)',
      'sign-1: similar: names the sign itself (SWR-CMS-062)',
    ]);
    expect(problems(changed(approvedRoadSign(), ['similar'], ['A2']))).toEqual([
      'sign-1: similar[0]: must be lowercase letters and digits, joined by single hyphens (SWR-CMS-062)',
    ]);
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

describe('provisions', () => {
  /** A provision of a source with the given name, and a short name when one is given. */
  function provision(name: string, short?: string): unknown {
    return {
      kind: 'provision',
      id: 'p-1',
      package: 'test',
      ...source,
      name,
      ...(short === undefined ? {} : { short }),
      wording: 'The wording of the provision.',
      source: 'https://example.org/provision',
      retrieved: '2026-12-01',
    };
  }

  it('TC-CMS-037 requires a short name of at most 24 characters for a name longer than 24', () => {
    const name24 = 'N'.repeat(24);
    const name25 = 'N'.repeat(25);
    expect(problems(provision(name24))).toEqual([]);
    expect(problems(provision(name25))).toEqual([
      'p-1: short: the name is longer than 24 characters, so it needs a short name (SWR-CMS-061)',
    ]);
    expect(problems(provision(name25, 'S'.repeat(24)))).toEqual([]);
    expect(problems(provision(name24, 'S'.repeat(25)))).toEqual([
      'p-1: short: is longer than 24 characters (SWR-CMS-061)',
    ]);
  });
});
