import {
  contentLanguages,
  languageNames,
  originalLanguage,
  type ContentLanguage,
} from './languages.ts';
import type { ContentProblem } from './problems.ts';
import {
  againstOriginal,
  type ContentItem,
  type ContentPackage,
  type ContentState,
  type LocalizedText,
  type Question,
  type RoadSign,
  type TheorySection,
  type VerificationRecord,
} from './schema.ts';
import { formatSourceReference } from './sources.ts';

type Report = (path: string, message: string, requirement: string) => void;

/**
 * Items in these states must be complete and verified: a verified item waits
 * for approval, and an approved item goes into the next content release.
 * Drafts may be incomplete, and withdrawn items stay out of releases
 * (SWR-CMS-034).
 */
function mustBeComplete(state: ContentState): boolean {
  return state === 'verified' || state === 'approved';
}

/** The checks on a single item that the schema cannot express. */
export function checkItem(item: ContentItem): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report: Report = (path, message, requirement) => {
    problems.push({ item: item.id, path, message, requirement });
  };
  switch (item.kind) {
    case 'question':
      checkQuestion(item, report);
      break;
    case 'road-sign':
      checkRoadSign(item, report);
      break;
    case 'theory-section':
      checkTheorySection(item, report);
      break;
  }
  if (mustBeComplete(item.state)) checkVerifications(item, report);
  return problems;
}

function checkQuestion(question: Question, report: Report): void {
  const { options } = question;
  if (options.length < 2 || options.length > 5) {
    report(
      'options',
      `a question needs 2 to 5 answer options, not ${String(options.length)}`,
      'SWR-CMS-001',
    );
  }
  const correct = options.filter((option) => option.correct).length;
  if (correct !== 1) {
    report(
      'options',
      `a question needs exactly one correct option, not ${String(correct)}`,
      'SWR-CMS-001',
    );
  }

  const ids = new Set<string>();
  options.forEach((option, index) => {
    const at = `options[${String(index)}]`;
    if (ids.has(option.id)) report(`${at}.id`, `option ${option.id} appears twice`, 'SWR-CMS-023');
    ids.add(option.id);
    if (option.text === undefined && option.image === undefined) {
      report(at, `option ${option.id} needs a text or an image`, 'SWR-CMS-023');
    }
  });

  const { media } = question;
  if (media?.neededToAnswer === true && media.alt === undefined) {
    report(
      'media.alt',
      `the ${media.type} is needed to answer but has no text alternative`,
      'SWR-CMS-015',
    );
  }

  if (!mustBeComplete(question.state)) return;
  requireAllLanguages(question.text, 'text', 'the question text', 'SWR-CMS-013', report);
  options.forEach((option, index) => {
    const at = `options[${String(index)}]`;
    if (option.text !== undefined) {
      requireAllLanguages(
        option.text,
        `${at}.text`,
        `the text of option ${option.id}`,
        'SWR-CMS-013',
        report,
      );
    }
    if (option.image !== undefined) {
      const what = `the text alternative of the image of option ${option.id}`;
      requireAllLanguages(option.image.alt, `${at}.image.alt`, what, 'SWR-CMS-015', report);
    }
    if (option.explanation === undefined) {
      report(`${at}.explanation`, `option ${option.id} has no explanation`, 'SWR-CMS-002');
    } else {
      const what = `the explanation of option ${option.id}`;
      requireAllLanguages(option.explanation, `${at}.explanation`, what, 'SWR-CMS-002', report);
    }
  });
  if (media?.alt !== undefined) {
    const requirement = media.neededToAnswer ? 'SWR-CMS-015' : 'SWR-CMS-013';
    requireAllLanguages(
      media.alt,
      'media.alt',
      `the text alternative of the ${media.type}`,
      requirement,
      report,
    );
  }
}

function checkRoadSign(sign: RoadSign, report: Report): void {
  if (!mustBeComplete(sign.state)) return;
  requireAllLanguages(sign.name, 'name', 'the name', 'SWR-CMS-013', report);
  requireAllLanguages(sign.meaning, 'meaning', 'the meaning', 'SWR-CMS-013', report);
}

function checkTheorySection(section: TheorySection, report: Report): void {
  if (!mustBeComplete(section.state)) return;
  requireAllLanguages(section.title, 'title', 'the title', 'SWR-CMS-013', report);
  requireAllLanguages(section.text, 'text', 'the text', 'SWR-CMS-013', report);
  section.images.forEach((image, index) => {
    const what = `the text alternative of image ${String(index + 1)}`;
    requireAllLanguages(image.alt, `images[${String(index)}].alt`, what, 'SWR-CMS-013', report);
  });
}

function requireAllLanguages(
  text: LocalizedText,
  path: string,
  what: string,
  requirement: string,
  report: Report,
): void {
  for (const language of contentLanguages) {
    if (text[language] === undefined) {
      report(`${path}.${language}`, `${what} lacks ${languageNames[language]}`, requirement);
    }
  }
}

/**
 * Every language version needs a passed verification against each cited
 * provision (SWR-CMS-026), and every translation also one against the Swedish
 * original (SWR-CMS-014), all for the item's current version.
 */
function checkVerifications(item: ContentItem, report: Report): void {
  const version = String(item.version);
  const text = mainText(item);
  for (const language of contentLanguages.filter((candidate) => text[candidate] !== undefined)) {
    const name = languageNames[language];
    if (language !== originalLanguage && !hasPassed(item, language, againstOriginal)) {
      const original = languageNames[originalLanguage];
      const message = `the ${name} version has no passed verification against the ${original} original of version ${version}`;
      report('verifications', message, 'SWR-CMS-014');
    }
    for (const source of item.sources) {
      const provision = formatSourceReference(source);
      if (!hasPassed(item, language, provision)) {
        const message = `the ${name} version has no passed verification against ${provision} for version ${version}`;
        report('verifications', message, 'SWR-CMS-026');
      }
    }
  }
}

/** The text whose language versions an item has: the question, the sign's name or the section's title. */
function mainText(item: ContentItem): LocalizedText {
  switch (item.kind) {
    case 'question':
      return item.text;
    case 'road-sign':
      return item.name;
    case 'theory-section':
      return item.title;
  }
}

/** The latest record for the item version, language and what it was checked against decides. */
function hasPassed(item: ContentItem, language: ContentLanguage, against: string): boolean {
  let latest: VerificationRecord | undefined;
  for (const record of item.verifications) {
    const matches =
      record.version === item.version && record.language === language && record.against === against;
    if (matches && (latest === undefined || isLater(record, latest))) latest = record;
  }
  return latest?.result === 'passed';
}

/** A failed record wins a tie, so that a doubtful item is never released. */
function isLater(record: VerificationRecord, than: VerificationRecord): boolean {
  const difference = Date.parse(record.at) - Date.parse(than.at);
  return difference > 0 || (difference === 0 && record.result === 'failed');
}

/** The checks on a package definition that the schema cannot express. */
export function checkPackage(definition: ContentPackage): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report = (path: string, message: string, requirement = 'SWR-CMS-036'): void => {
    problems.push({ item: definition.id, path, message, requirement });
  };
  const { contentLanguages: languages, testAreas, roadSignCategories, examFormat } = definition;

  if (!languages.includes(originalLanguage)) {
    report(
      'contentLanguages',
      `must include ${languageNames[originalLanguage]}, the language of the originals`,
    );
  }
  for (const language of duplicates(languages))
    report('contentLanguages', `lists ${language} twice`);
  for (const area of duplicates(testAreas.map(({ id }) => id)))
    report('testAreas', `lists ${area} twice`);

  testAreas.forEach((area, index) => {
    for (const language of languages) {
      if (area.name[language] === undefined) {
        const message = `the name of test area ${area.id} lacks ${languageNames[language]}`;
        report(`testAreas[${String(index)}].name.${language}`, message);
      }
    }
    if (!Object.hasOwn(examFormat.questionsPerTestArea, area.id)) {
      report('examFormat.questionsPerTestArea', `has no number for test area ${area.id}`);
    }
  });
  for (const area of Object.keys(examFormat.questionsPerTestArea)) {
    if (!testAreas.some(({ id }) => id === area)) {
      report(
        `examFormat.questionsPerTestArea.${area}`,
        `names test area ${area}, which the package does not have`,
      );
    }
  }
  for (const category of duplicates(roadSignCategories.map(({ id }) => id)))
    report('roadSignCategories', `lists ${category} twice`, 'SWR-CMS-050');
  roadSignCategories.forEach((category, index) => {
    for (const language of languages) {
      if (category.name[language] === undefined) {
        const message = `the name of road sign category ${category.id} lacks ${languageNames[language]}`;
        report(`roadSignCategories[${String(index)}].name.${language}`, message, 'SWR-CMS-050');
      }
    }
  });
  problems.push(...checkExamFormat(definition));
  return problems;
}

/**
 * The numbers of the exam format must fit together (SWR-CMS-005): the test
 * areas add up to the number of questions, and neither the scored questions
 * nor the pass mark exceed it. A pass mark above the scored questions could
 * never be reached, so it is rejected too.
 */
function checkExamFormat(definition: ContentPackage): ContentProblem[] {
  const { questions, scored, passMark, questionsPerTestArea } = definition.examFormat;
  const problems: ContentProblem[] = [];
  const report = (field: string, message: string): void => {
    problems.push({
      item: definition.id,
      path: `examFormat.${field}`,
      message,
      requirement: 'SWR-CMS-005',
    });
  };
  const total = Object.values(questionsPerTestArea).reduce((sum, count) => sum + count, 0);
  if (total !== questions) {
    report(
      'questionsPerTestArea',
      `adds up to ${String(total)}, but the format has ${String(questions)} questions`,
    );
  }
  if (scored > questions) {
    report('scored', `is ${String(scored)}, more than the ${String(questions)} questions`);
  }
  if (passMark > questions) {
    report('passMark', `is ${String(passMark)}, more than the ${String(questions)} questions`);
  } else if (passMark > scored) {
    report(
      'passMark',
      `is ${String(passMark)}, more than the ${String(scored)} scored questions, so no one could pass`,
    );
  }
  return problems;
}

function duplicates<T>(values: readonly T[]): T[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}
