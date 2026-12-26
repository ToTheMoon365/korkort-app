import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  buildRelease,
  checkPackage,
  formatProblem,
  formatSourceReference,
  releaseFormat,
  type ContentPackage,
  type ContentRelease,
  type FreeTier,
  type PackageContent,
} from '@teoriproffs/content-schema';
import { testPackageFolder } from '@teoriproffs/test-package';
import { afterEach, describe, expect, it } from 'vitest';

import {
  latestRelease,
  prepareRelease,
  releaseFile,
  writeRelease,
  type PreparedRelease,
} from './archive.ts';
import {
  developmentReleaseFile,
  nextDevelopmentRelease,
  readDevelopmentRelease,
} from './development.ts';
import { readPackageFolder } from './folder.ts';
import {
  nextPreviewRelease,
  previewPackageFolder,
  previewPackageId,
  previewReleaseFile,
} from './preview.ts';
import { drawReviewSample, reviewSampleSize } from './sample.ts';

const firstBuild = '2026-12-10T08:00:00.000Z';
const secondBuild = '2026-12-17T08:00:00.000Z';
const folders: string[] = [];

/** A new empty folder that is removed after the test. */
function temporaryFolder(): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-content-'));
  folders.push(folder);
  return folder;
}

/** A copy of the test package that a test may change. */
function packageCopy(): string {
  const folder = temporaryFolder();
  cpSync(testPackageFolder, folder, { recursive: true });
  return folder;
}

/** Changes a content file of a package copy with a text replacement. */
function edit(folder: string, file: string, from: string | RegExp, to: string): void {
  const full = path.join(folder, file);
  const text = readFileSync(full, 'utf8');
  const next = text.replace(from, to);
  if (next === text) throw new Error(`${file} does not contain ${String(from)}.`);
  writeFileSync(full, next);
}

function testPackage() {
  const { content, problems } = readPackageFolder(testPackageFolder);
  if (content === undefined || problems.length > 0)
    throw new Error('The test package has problems.');
  return content;
}

/** The release that was prepared, or a failure that lists the problems. */
function built(prepared: PreparedRelease): ContentRelease {
  if (prepared.release === undefined) {
    throw new Error(
      `The release has problems:\n${prepared.problems.map(formatProblem).join('\n')}`,
    );
  }
  return prepared.release;
}

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('provisions', () => {
  it('TC-CMS-004 puts the wording of every provision that a released item cites into the release', () => {
    const { release, problems } = prepareRelease({
      packageFolder: testPackageFolder,
      archiveFolder: temporaryFolder(),
      builtAt: firstBuild,
      seed: 4,
    });
    expect(problems).toEqual([]);
    const wording = new Map(
      release?.provisions.map((provision) => [formatSourceReference(provision), provision.wording]),
    );
    const items = [
      ...(release?.questions ?? []),
      ...(release?.roadSigns ?? []),
      ...(release?.theorySections ?? []),
      ...(release?.moments ?? []),
    ];
    const missing = items.flatMap((item) =>
      item.sources.map(formatSourceReference).filter((reference) => !wording.has(reference)),
    );
    expect(items).toHaveLength(117);
    expect(missing).toEqual([]);

    const content = testPackage();
    const withoutOne = {
      ...content,
      provisions: content.provisions.filter(({ id }) => id !== 'testforordningen-1-1'),
    };
    const { problems: found } = buildRelease(withoutOne, { builtAt: firstBuild });
    expect(found.map(({ item, requirement }) => `${item} ${requirement}`)).toEqual([
      'test-lesson-1-1 SWR-CMS-004',
      'test-moment-1-1 SWR-CMS-004',
      'test-q-1-01 SWR-CMS-004',
      'test-q-1-02 SWR-CMS-004',
      'test-theory-1-1 SWR-CMS-004',
      'test-theory-1-2 SWR-CMS-004',
    ]);
  });
});

describe('road sign categories', () => {
  it('TC-CMS-028 accepts the test package definition, and rejects a category name without Arabic and a sign in a category that the package lacks', () => {
    const { definition } = testPackage();
    expect(checkPackage(definition)).toEqual([]);
    expect(definition.roadSignCategories.map(({ id }) => id)).toEqual([
      'sign-category-1',
      'sign-category-2',
      'sign-category-3',
    ]);

    const withoutArabic = packageCopy();
    edit(withoutArabic, 'package.yaml', /^ {6}ar: فئة الاختبار 2\n/m, '');
    expect(readPackageFolder(withoutArabic).problems.map(formatProblem)).toEqual([
      'test: roadSignCategories[1].name.ar: the name of road sign category sign-category-2 lacks Arabic (SWR-CMS-050)',
    ]);

    const unknownCategory = packageCopy();
    edit(
      unknownCategory,
      'road-signs/test-sign-03.yaml',
      'category: sign-category-1',
      'category: sign-category-9',
    );
    const { release, problems } = prepareRelease({
      packageFolder: unknownCategory,
      archiveFolder: temporaryFolder(),
      builtAt: firstBuild,
      seed: 28,
    });
    expect(release).toBeUndefined();
    expect(problems.map(formatProblem)).toEqual([
      'test-sign-03: category: names road sign category sign-category-9, which the package does not have (SWR-CMS-051)',
    ]);
  });

  it('TC-CMS-038, TC-CMS-039 rejects a release with an easily confused sign or a moment of a category that it lacks', () => {
    const folder = packageCopy();
    edit(folder, 'road-signs/test-sign-07.yaml', '[ test-sign-11 ]', '[ test-sign-99 ]');
    edit(folder, 'package.yaml', 'moment: test-moment-1-2', 'moment: test-moment-1-9');
    // A sign of another category cannot stand for this one.
    edit(folder, 'package.yaml', 'sign: test-sign-11', 'sign: test-sign-01');
    const { release, problems } = prepareRelease({
      packageFolder: folder,
      archiveFolder: temporaryFolder(),
      builtAt: firstBuild,
      seed: 28,
    });
    expect(release).toBeUndefined();
    expect(problems.map(formatProblem)).toEqual([
      'test: roadSignCategories[1].moment: names moment test-moment-1-9, which the release does not contain (SWR-CMS-065)',
      'test: roadSignCategories[2].sign: names road sign test-sign-01, which the release does not have in the category (SWR-CMS-065)',
      'test-sign-07: similar[0]: names road sign test-sign-99, which the release does not contain (SWR-CMS-065)',
    ]);
  });
});

describe('moments and the course plan (WP-124)', () => {
  type Item = PackageContent['items'][number];

  /** The test package with each item that `change` returns in place of the item. */
  function changedItems(change: (item: Item) => Item): PackageContent {
    const content = testPackage();
    return { ...content, items: content.items.map(change) };
  }

  /** The release problems that break `requirement`, as the content checks print them. */
  function problemsOf(content: PackageContent, requirement: string): string[] {
    return buildRelease(content, { builtAt: firstBuild })
      .problems.filter((problem) => problem.requirement === requirement)
      .map(formatProblem);
  }

  it('puts the moments into the release, and keeps the course plan in the content folder', () => {
    const { release, problems } = buildRelease(testPackage(), { builtAt: firstBuild });
    expect(problems).toEqual([]);
    expect(release.moments.map(({ id }) => id)).toEqual([
      'test-moment-1-1',
      'test-moment-1-2',
      'test-moment-1-3',
      'test-moment-2-1',
      'test-moment-2-2',
      'test-moment-2-3',
      'test-moment-3-1',
      'test-moment-3-2',
      'test-moment-3-3',
    ]);
    expect(release.moments.every(({ publishedAt }) => publishedAt === firstBuild)).toBe(true);
    expect(Object.keys(release)).not.toContain('coursePlan');
  });

  it("TC-CMS-034 puts each moment's lesson with its check into the release, and no check question into the question bank", () => {
    const { release, problems } = buildRelease(testPackage(), { builtAt: firstBuild });
    expect(problems).toEqual([]);
    expect(release.lessons.map(({ moment }) => moment)).toEqual(
      release.moments.map(({ id }) => id),
    );
    const checkQuestions = new Set(
      release.lessons.flatMap(({ check }) => check.map(({ id }) => id)),
    );
    expect(checkQuestions.size).toBe(27);
    expect(release.questions.filter(({ id }) => checkQuestions.has(id))).toEqual([]);
  });

  it('TC-CMS-007 rejects a release with a lesson of a moment that it does not have, or two lessons of one moment', () => {
    const missing = changedItems((item) =>
      item.id === 'test-lesson-1-1' ? { ...item, moment: 'test-moment-1-9' } : item,
    );
    expect(problemsOf(missing, 'SWR-CMS-010')).toEqual([
      'test-lesson-1-1: moment: teaches moment test-moment-1-9, which the release does not have (SWR-CMS-010)',
    ]);
    const twice = changedItems((item) =>
      item.id === 'test-lesson-1-2' ? { ...item, moment: 'test-moment-1-1' } : item,
    );
    expect(problemsOf(twice, 'SWR-CMS-010')).toEqual([
      'test-lesson-1-2: moment: teaches moment test-moment-1-1, as lesson test-lesson-1-1 does (SWR-CMS-010)',
    ]);
  });

  it('TC-CMS-033 rejects a release in which no moment covers a goal of the course plan, and names the goal', () => {
    const content = testPackage();
    expect(problemsOf(content, 'SWR-CMS-057')).toEqual([]);
    const withoutOne = {
      ...content,
      items: content.items.filter(({ id }) => id !== 'test-moment-2-1'),
    };
    expect(problemsOf(withoutOne, 'SWR-CMS-057')).toEqual([
      'test-course-plan: goals[3]: has goal 2-2-1 (2 kap. 2 §), which no moment covers (SWR-CMS-057)',
    ]);
  });

  it('TC-CMS-007 rejects a release in which the knowledge point of a question belongs to no moment, and one in which it belongs to two moments', () => {
    const noMoment = changedItems((item) =>
      item.id === 'test-q-1-01' ? { ...item, knowledgePoint: 'kp-1-99' } : item,
    );
    expect(problemsOf(noMoment, 'SWR-CMS-011')).toEqual([
      'test-q-1-01: knowledgePoint: has knowledge point kp-1-99, which belongs to no moment (SWR-CMS-011)',
    ]);
    const twoMoments = changedItems((item) =>
      item.id === 'test-moment-1-2' && item.kind === 'moment'
        ? { ...item, knowledgePoints: [...item.knowledgePoints, 'kp-1-01'] }
        : item,
    );
    expect(problemsOf(twoMoments, 'SWR-CMS-011')).toEqual([
      'test-moment-1-2: knowledgePoints[5]: lists knowledge point kp-1-01, which moment test-moment-1-1 lists too (SWR-CMS-011)',
    ]);
  });

  it('needs a place of its own in the plan and in the book of the test area, and a test area of the package', () => {
    const content = changedItems((item) => {
      if (item.kind !== 'moment') return item;
      if (item.id === 'test-moment-1-2') return { ...item, plan: 1 };
      if (item.id === 'test-moment-2-2') return { ...item, book: 1 };
      if (item.id === 'test-moment-3-3') return { ...item, testArea: 'area-9' };
      return item;
    });
    expect(problemsOf(content, 'SWR-CMS-055')).toEqual([
      'test-moment-1-2: plan: has place 1 in the plan, as moment test-moment-1-1 has (SWR-CMS-055)',
      'test-moment-2-2: book: has place 1 in the book in test area area-2, as moment test-moment-2-1 has (SWR-CMS-055)',
      'test-moment-3-3: testArea: names test area area-9, which the package does not have (SWR-CMS-055)',
    ]);
  });

  it('needs goals that the course plan has, at least one in each moment, and no goals without a course plan', () => {
    const content = changedItems((item) => {
      if (item.kind !== 'moment') return item;
      if (item.id === 'test-moment-3-2') return { ...item, goals: ['3-2-2', '9-2-1'] };
      if (item.id === 'test-moment-3-3') return { ...item, goals: [] };
      return item;
    });
    expect(problemsOf(content, 'SWR-CMS-056')).toEqual([
      'test-moment-3-2: goals[1]: names goal 9-2-1, which the course plan does not have (SWR-CMS-056)',
      'test-moment-3-3: goals: covers no goal of the course plan (SWR-CMS-056)',
    ]);
    expect(problemsOf(content, 'SWR-CMS-057')).toEqual([
      'test-course-plan: goals[8]: has goal 3-2-3 (3 kap. 2 §), which no moment covers (SWR-CMS-057)',
    ]);

    const { definition, items, provisions, coursePlan } = testPackage();
    if (coursePlan === undefined) throw new Error('The test package has no course plan.');
    const otherPackage = {
      definition,
      items,
      provisions,
      coursePlan: { ...coursePlan, package: 'other' },
    };
    expect(problemsOf(otherPackage, 'SWR-CMS-056')).toEqual([
      'test-course-plan: package: belongs to package other, but the folder holds package test (SWR-CMS-056)',
    ]);
    const withoutPlan = problemsOf({ definition, items, provisions }, 'SWR-CMS-056');
    expect(withoutPlan).toHaveLength(9);
    expect(withoutPlan[0]).toBe(
      'test-moment-1-1: goals: names goals, but the package has no course plan (SWR-CMS-056)',
    );
  });

  it('reads one course plan from the package folder and refuses a second', () => {
    expect(testPackage().coursePlan?.goals).toHaveLength(10);
    const folder = packageCopy();
    const second = readFileSync(path.join(folder, 'test-course-plan.yaml'), 'utf8').replace(
      'id: test-course-plan',
      'id: a-course-plan',
    );
    writeFileSync(path.join(folder, 'a-course-plan.yaml'), second);
    expect(readPackageFolder(folder).problems.map(formatProblem)).toEqual([
      'test-course-plan: is a second course plan, but the package folder may have only one, and has a-course-plan (SWR-CMS-056)',
    ]);
  });
});

describe('traffic situations (WP-102)', () => {
  /** The test package with a change to the situation without signs. */
  const withSituation = (changes: object): PackageContent => {
    const content = testPackage();
    return {
      ...content,
      items: content.items.map((item) =>
        item.id === 'test-situation-1' ? { ...item, ...changes } : item,
      ),
    };
  };

  it('TC-CMS-044 puts the approved situations into the release, with the provisions that they cite', () => {
    const { release, problems } = buildRelease(testPackage(), { builtAt: firstBuild });
    expect(problems).toEqual([]);
    expect(release.format).toBe(7);
    expect(release.situations).toHaveLength(9);
    expect(release.situations[0]).toMatchObject({
      id: 'test-situation-1',
      publishedAt: firstBuild,
      order: ['taxi', 'you', 'truck'],
    });
    const cited = release.provisions.filter(({ name }) => name === 'Trafikförordningen');
    expect(cited.map(({ section }) => section)).toEqual([
      '3 kap. 18 §',
      '3 kap. 19 §',
      '3 kap. 21 §',
      '3 kap. 24 §',
    ]);

    const draft = buildRelease(withSituation({ state: 'draft' }), { builtAt: firstBuild });
    expect(draft.release.situations.map(({ id }) => id)).not.toContain('test-situation-1');
    // Its published version stays while a new one is a draft.
    const kept = buildRelease(withSituation({ state: 'draft', version: 2 }), {
      builtAt: secondBuild,
      previous: release,
    });
    expect(kept.release.situations[0]).toMatchObject({ id: 'test-situation-1', version: 1 });
  });

  it('TC-CMS-044 rejects a situation of another package, or with a knowledge point that no moment has', () => {
    const strange = withSituation({ package: 'other', knowledgePoint: 'kp-9-99' });
    const { problems } = buildRelease(strange, { builtAt: firstBuild });
    expect(problems.map(formatProblem)).toEqual([
      'test-situation-1: package: belongs to package other, but the folder holds package test (SWR-CMS-067)',
      'test-situation-1: knowledgePoint: has knowledge point kp-9-99, which belongs to no moment (SWR-CMS-074)',
    ]);
  });
});

describe('exam format', () => {
  it('TC-CMS-005 rejects a format that does not add up, a scored count or pass mark above the total, and too few knowledge points', () => {
    const { definition } = testPackage();
    expect(checkPackage(definition)).toEqual([]);

    const withFormat = (change: Partial<ContentPackage['examFormat']>): ContentPackage => ({
      ...definition,
      examFormat: { ...definition.examFormat, ...change },
    });
    const messages = (changed: ContentPackage) =>
      checkPackage(changed).map(({ path: field, requirement }) => `${field} ${requirement}`);
    expect(messages(withFormat({ questions: 13 }))).toEqual([
      'examFormat.questionsPerTestArea SWR-CMS-005',
    ]);
    expect(messages(withFormat({ scored: 13 }))).toEqual(['examFormat.scored SWR-CMS-005']);
    expect(messages(withFormat({ passMark: 13 }))).toEqual(['examFormat.passMark SWR-CMS-005']);
    expect(messages(withFormat({ passMark: 11 }))).toEqual(['examFormat.passMark SWR-CMS-005']);

    const content = testPackage();
    const fewPoints = {
      ...content,
      items: content.items.map((item) =>
        item.kind === 'question' && item.testArea === 'area-2'
          ? { ...item, knowledgePoint: item.id.endsWith('1') ? 'kp-x' : 'kp-y' }
          : item,
      ),
    };
    // The new knowledge points belong to no moment either, which SWR-CMS-011 rejects too.
    const { problems } = buildRelease(fewPoints, { builtAt: firstBuild });
    expect(problems.filter(({ requirement }) => requirement === 'SWR-CMS-009')).toEqual([
      {
        item: 'test',
        path: 'examFormat.questionsPerTestArea.area-2',
        message:
          'takes 4 questions from test area area-2, but its released questions have only 2 knowledge points',
        requirement: 'SWR-CMS-009',
      },
    ]);
  });
});

describe('the free tier (WP-085)', () => {
  /** The free tier of the test package. */
  function freeTierOf(content: PackageContent): FreeTier {
    const { freeTier } = content.definition;
    if (freeTier === undefined) throw new Error('The test package has no free tier.');
    return freeTier;
  }

  /** The test package with a changed free tier. */
  function withFreeTier(change: Partial<FreeTier>): PackageContent {
    const content = testPackage();
    const freeTier = { ...freeTierOf(content), ...change };
    return { ...content, definition: { ...content.definition, freeTier } };
  }

  /** The problems of the package definition and of its release, as `path requirement`. */
  function messages(content: PackageContent): string[] {
    const { problems } = buildRelease(content, { builtAt: firstBuild });
    return [...checkPackage(content.definition), ...problems].map(
      ({ path: field, requirement }) => `${field} ${requirement}`,
    );
  }

  it('TC-CMS-024 lists exactly the marked questions and the fixed exam as the free tier of the release', () => {
    const content = testPackage();
    const freeTier = freeTierOf(content);
    expect(buildRelease(content, { builtAt: firstBuild })).toMatchObject({
      problems: [],
      release: { package: { freeTier } },
    });

    const practiceQuestions = content.items
      .filter((item) => item.kind === 'question' && !freeTier.examQuestions.includes(item.id))
      .map(({ id }) => id)
      .slice(0, 50);
    expect(practiceQuestions).toHaveLength(50);
    const { release, problems } = buildRelease(withFreeTier({ practiceQuestions }), {
      builtAt: firstBuild,
    });
    expect(problems).toEqual([]);
    expect(release.package.freeTier).toEqual({ ...freeTier, practiceQuestions });
  });

  it('TC-CMS-030 carries the free exam format beside the full one, and rejects a format that does not add up and an exam that does not match its format', () => {
    const content = testPackage();
    const { release } = buildRelease(content, { builtAt: firstBuild });
    expect(release.package.examFormat).toMatchObject({ questions: 12, timeLimitMinutes: 10 });
    expect(release.package.freeTier?.examFormat).toEqual({
      questions: 10,
      scored: 10,
      passMark: 8,
      timeLimitMinutes: 7,
      extendedTimeLimitsMinutes: [11, 13],
      questionsPerTestArea: { 'area-1': 4, 'area-2': 3, 'area-3': 3 },
    });

    const format = freeTierOf(content).examFormat;
    const withFormat = (change: Partial<FreeTier['examFormat']>) =>
      withFreeTier({ examFormat: { ...format, ...change } });
    // The checks of the full format cover the free one (SWR-CMS-005).
    expect(messages(withFormat({ questions: 11 }))).toEqual([
      'freeTier.examFormat.questionsPerTestArea SWR-CMS-005',
      'freeTier.examQuestions SWR-CMS-053',
    ]);
    expect(messages(withFormat({ passMark: 11 }))).toEqual([
      'freeTier.examFormat.passMark SWR-CMS-005',
    ]);
    expect(messages(withFormat({ questionsPerTestArea: { 'area-1': 4, 'area-2': 6 } }))).toEqual([
      'freeTier.examFormat.questionsPerTestArea SWR-CMS-053',
      'freeTier.examQuestions SWR-CMS-053',
      'freeTier.examQuestions SWR-CMS-053',
    ]);

    // An exam whose questions do not match its format.
    const exam = freeTierOf(content).examQuestions;
    const fromArea1 = exam.map((id) => (id === 'test-q-3-16' ? 'test-q-1-30' : id));
    const { problems } = buildRelease(withFreeTier({ examQuestions: fromArea1 }), {
      builtAt: firstBuild,
    });
    expect(problems.map(formatProblem)).toEqual([
      'test: freeTier.examQuestions: has 5 questions from test area area-1, but its format takes 4 (SWR-CMS-053)',
      'test: freeTier.examQuestions: has 2 questions from test area area-3, but its format takes 3 (SWR-CMS-053)',
    ]);
    expect(messages(withFreeTier({ examQuestions: exam.slice(0, 9) }))).toEqual([
      'freeTier.examQuestions SWR-CMS-053',
      'freeTier.examQuestions SWR-CMS-053',
    ]);
  });

  it('needs a free tier in every release, with released questions that it lists once', () => {
    const content = testPackage();
    const definition: ContentPackage = { ...content.definition };
    delete definition.freeTier;
    expect(buildRelease({ ...content, definition }, { builtAt: firstBuild }).problems).toEqual([
      {
        item: 'test',
        path: 'freeTier',
        message: 'is missing, but a release needs the free tier of the package',
        requirement: 'SWR-CMS-038',
      },
    ]);

    const withdrawn = ['test-q-2-13', 'test-q-2-01'];
    const { problems } = buildRelease(
      {
        ...content,
        items: content.items.map((item) =>
          withdrawn.includes(item.id) ? { ...item, state: 'withdrawn' as const } : item,
        ),
      },
      { builtAt: firstBuild },
    );
    expect(problems.map(formatProblem)).toEqual([
      'test: freeTier.practiceQuestions[2]: names question test-q-2-13, which the release does not contain (SWR-CMS-038)',
      'test: freeTier.examQuestions[4]: names question test-q-2-01, which the release does not contain (SWR-CMS-038)',
    ]);

    const { practiceQuestions, examQuestions } = freeTierOf(content);
    const twice = withFreeTier({
      practiceQuestions: [...practiceQuestions, 'test-q-1-18', 'test-q-2-01'],
    });
    expect(checkPackage(twice.definition).map(formatProblem)).toEqual([
      'test: freeTier.practiceQuestions: lists test-q-1-18 twice (SWR-CMS-038)',
      'test: freeTier.examQuestions: names test-q-2-01, which is a free practice question too (SWR-CMS-038)',
    ]);
    expect(examQuestions).toContain('test-q-2-01');
  });
});

describe('the check of the exam format against the authority (SWR-CMS-007)', () => {
  // The test package's made-up record is dated 2026-12-01.
  const prepare = (folder: string, archive: string, builtAt: string) =>
    prepareRelease({ packageFolder: folder, archiveFolder: archive, builtAt, seed: 1 });
  const messages = (prepared: PreparedRelease) => prepared.problems.map(formatProblem);

  it('TC-CMS-006 needs a check made since the previous release, and not after the build, for every change of the format', () => {
    const folder = packageCopy();
    const archive = temporaryFolder();
    const first = built(prepare(folder, archive, firstBuild));
    // The record stays in the content folder, so the release format stays the same.
    expect(first.package).not.toHaveProperty('examFormatCheck');
    writeRelease(first, folder, archive);

    // A release that keeps the format needs no new check.
    expect(prepare(folder, archive, secondBuild).problems).toEqual([]);

    edit(folder, 'package.yaml', /^ {2}timeLimitMinutes: 10$/m, '  timeLimitMinutes: 12');
    expect(messages(prepare(folder, archive, secondBuild))).toEqual([
      'test: examFormatCheck: is dated 2026-12-01, before release 1 was built on 2026-12-10, so it does not cover the change of the exam format since release 1 (SWR-CMS-007)',
    ]);
    edit(folder, 'package.yaml', 'checkedOn: 2026-12-01', 'checkedOn: 2026-12-18');
    expect(messages(prepare(folder, archive, secondBuild))).toEqual([
      'test: examFormatCheck: is dated 2026-12-18, after the build on 2026-12-17 (SWR-CMS-007)',
    ]);
    edit(folder, 'package.yaml', 'checkedOn: 2026-12-18', 'checkedOn: 2026-12-16');
    const second = built(prepare(folder, archive, secondBuild));
    expect(second.package.examFormat.timeLimitMinutes).toBe(12);
  });

  it('needs a record with the first release of a package, with a date and https sources', () => {
    const without = packageCopy();
    edit(without, 'package.yaml', /^examFormatCheck:\n(?: .*\n)+/m, '');
    expect(messages(prepare(without, temporaryFolder(), firstBuild))).toEqual([
      "test: examFormatCheck: is missing, but the first release of the package needs the record of the check against the authority's current format (SWR-CMS-007)",
    ]);

    const invalid = packageCopy();
    edit(invalid, 'package.yaml', 'checkedOn: 2026-12-01', 'checkedOn: 1 December');
    edit(invalid, 'package.yaml', 'https://example.com/', 'http://example.com/');
    expect(readPackageFolder(invalid).problems.map(formatProblem)).toEqual([
      'test: examFormatCheck.checkedOn: must be a date such as 2026-12-13 (SWR-CMS-036)',
      'test: examFormatCheck.sources[0]: must be the https address of the source (SWR-CMS-036)',
      'the package folder has no package.yaml with a valid package definition (SWR-CMS-036)',
    ]);
  });
});

describe('releases and the archive', () => {
  it('TC-CMS-018 releases only approved item versions, publishes them from their first release, and keeps every version in the archive', () => {
    const folder = packageCopy();
    const archive = temporaryFolder();
    edit(folder, 'questions/test-q-1-01.yaml', 'state: approved', 'state: draft');
    edit(folder, 'questions/test-q-1-02.yaml', 'state: approved', 'state: verified');
    edit(folder, 'questions/test-q-1-03.yaml', 'state: approved', 'state: withdrawn');

    const first = prepareRelease({
      packageFolder: folder,
      archiveFolder: archive,
      builtAt: firstBuild,
      seed: 1,
    });
    expect(first.problems).toEqual([]);
    const release1 = built(first);
    const ids = release1.questions.map(({ id }) => id);
    expect(ids).toHaveLength(87);
    expect(ids).not.toContain('test-q-1-01');
    expect(ids).not.toContain('test-q-1-02');
    expect(ids).not.toContain('test-q-1-03');
    expect(release1.questions.every(({ publishedAt }) => publishedAt === firstBuild)).toBe(true);
    writeRelease(release1, folder, archive);

    // A new version with its verification records for that version.
    edit(folder, 'questions/test-q-1-05.yaml', /^version: 1$/m, 'version: 2');
    edit(folder, 'questions/test-q-1-05.yaml', /- version: 1$/gm, '- version: 2');
    edit(folder, 'questions/test-q-1-05.yaml', /^( {2}sv: ".*)"$/m, '$1 Ändrad."');
    const second = prepareRelease({
      packageFolder: folder,
      archiveFolder: archive,
      builtAt: secondBuild,
      seed: 1,
    });
    expect(second.problems).toEqual([]);
    expect(second.newOrChanged).toEqual(['question/test-q-1-05']);
    const release2 = built(second);
    writeRelease(release2, folder, archive);

    const changed = release2.questions.find(({ id }) => id === 'test-q-1-05');
    expect(changed).toMatchObject({ version: 2, publishedAt: secondBuild });
    const unchanged = release2.questions.find(({ id }) => id === 'test-q-1-06');
    expect(unchanged).toMatchObject({ version: 1, publishedAt: firstBuild });
    expect(Object.keys(release2.published['question/test-q-1-05'] ?? {})).toEqual(['1', '2']);

    const archived = (number: number) =>
      JSON.parse(
        readFileSync(path.join(archive, String(number), releaseFile), 'utf8'),
      ) as ContentRelease;
    expect(archived(1).questions.find(({ id }) => id === 'test-q-1-05')?.version).toBe(1);
    expect(archived(2).questions.find(({ id }) => id === 'test-q-1-05')?.version).toBe(2);
    expect(latestRelease(archive)?.number).toBe(2);
  });

  it('rejects a changed item without a new version number, and a version number that goes back', () => {
    const folder = packageCopy();
    const archive = temporaryFolder();
    const release = (builtAt: string) => {
      const prepared = prepareRelease({
        packageFolder: folder,
        archiveFolder: archive,
        builtAt,
        seed: 1,
      });
      return prepared;
    };
    writeRelease(built(release(firstBuild)), folder, archive);
    const original = readFileSync(path.join(folder, 'questions/test-q-1-07.yaml'), 'utf8');
    edit(folder, 'questions/test-q-1-07.yaml', /^version: 1$/m, 'version: 2');
    edit(folder, 'questions/test-q-1-07.yaml', /- version: 1$/gm, '- version: 2');
    edit(folder, 'questions/test-q-1-07.yaml', /^( {2}sv: ".*)"$/m, '$1 Ändrad."');
    writeRelease(built(release(secondBuild)), folder, archive);

    edit(folder, 'questions/test-q-1-06.yaml', /^( {2}sv: ".*)"$/m, '$1 Ändrad."');
    writeFileSync(path.join(folder, 'questions/test-q-1-07.yaml'), original);
    const third = release('2026-12-24T08:00:00.000Z');
    expect(third.release).toBeUndefined();
    expect(third.problems).toEqual([
      {
        item: 'test-q-1-06',
        path: 'version',
        message: 'changed after version 1 was published, so it needs version 2',
        requirement: 'SWR-CMS-033',
      },
      {
        item: 'test-q-1-07',
        path: 'version',
        message: 'is version 1, but version 2 is already published, so it needs version 3',
        requirement: 'SWR-CMS-033',
      },
    ]);
  });

  it('keeps the published version of an item while its new version waits for approval, and drops a withdrawn item', () => {
    const folder = packageCopy();
    const archive = temporaryFolder();
    const release = (builtAt: string) =>
      built(prepareRelease({ packageFolder: folder, archiveFolder: archive, builtAt, seed: 1 }));
    writeRelease(release(firstBuild), folder, archive);

    const file = 'questions/test-q-1-08.yaml';
    edit(folder, file, /^version: 1$/m, 'version: 2');
    edit(folder, file, /- version: 1$/gm, '- version: 2');
    edit(folder, file, /^( {2}sv: ".*)"$/m, '$1 Ändrad."');
    edit(folder, file, 'state: approved', 'state: verified');
    edit(folder, 'questions/test-q-1-09.yaml', 'state: approved', 'state: withdrawn');
    const second = release(secondBuild);
    writeRelease(second, folder, archive);
    const eighth = (release: ContentRelease) =>
      release.questions.find(({ id }) => id === 'test-q-1-08');
    expect(eighth(second)).toMatchObject({ version: 1, publishedAt: firstBuild });
    expect(second.questions.map(({ id }) => id)).not.toContain('test-q-1-09');

    edit(folder, file, 'state: verified', 'state: approved');
    const thirdBuild = '2026-12-24T08:00:00.000Z';
    expect(eighth(release(thirdBuild))).toMatchObject({ version: 2, publishedAt: thirdBuild });
  });

  it('never overwrites a release in the archive', () => {
    const archive = temporaryFolder();
    const release = built(
      prepareRelease({
        packageFolder: testPackageFolder,
        archiveFolder: archive,
        builtAt: firstBuild,
        seed: 1,
      }),
    );
    writeRelease(release, testPackageFolder, archive);
    expect(() => {
      writeRelease(release, testPackageFolder, archive);
    }).toThrow('The archive already has release 1');
  });

  it('refuses to build on an archived release that it cannot read, and says why', () => {
    const archive = temporaryFolder();
    const release = built(
      prepareRelease({
        packageFolder: testPackageFolder,
        archiveFolder: archive,
        builtAt: firstBuild,
        seed: 1,
      }),
    );
    const file = path.join(writeRelease(release, testPackageFolder, archive), releaseFile);

    writeFileSync(file, JSON.stringify({ ...release, format: 1 }));
    expect(() => latestRelease(archive)).toThrow(
      `is not a release that this build can read. The release has format 1, but this code reads format ${String(releaseFormat)}.`,
    );
    writeFileSync(file, JSON.stringify({ ...release, questions: [{ id: 'q-1' }] }));
    expect(() => latestRelease(archive)).toThrow(/does not match the release schema/);
    writeFileSync(file, JSON.stringify({ ...release, number: 3 }));
    expect(() => latestRelease(archive)).toThrow('is release 3, not release 1.');
  });
});

describe('review sample', () => {
  it('TC-CMS-020 samples 10 %, at least 20 or all items, and repeats with the same seed', () => {
    const keys = (count: number) =>
      Array.from({ length: count }, (_, index) => `question/q-${String(index)}`);
    expect([10, 150, 1000].map((count) => drawReviewSample(keys(count), 31).length)).toEqual([
      10, 20, 100,
    ]);
    expect([0, 20, 21, 200, 201].map(reviewSampleSize)).toEqual([0, 20, 20, 20, 21]);

    const many = keys(1000);
    const sample = drawReviewSample(many, 31);
    expect(drawReviewSample(many, 31)).toEqual(sample);
    expect(drawReviewSample(many.toReversed(), 31)).toEqual(sample);
    expect(drawReviewSample(many, 32)).not.toEqual(sample);
    expect(sample.every((key) => many.includes(key))).toBe(true);
  });
});

describe('the command', () => {
  const command = path.join(import.meta.dirname, 'release.ts');
  const run = (...args: string[]) =>
    execFileSync(process.execPath, [command, ...args], { encoding: 'utf8', stdio: 'pipe' });

  it('checks without writing, lists the sample with its seed, and fails with the problems of broken content', () => {
    const archive = temporaryFolder();
    const output = run(testPackageFolder, '--archive', archive, '--seed', '5', '--check');
    expect(output).toContain('Release 1 of package test: 90 questions, 12 road signs');
    expect(output).toContain('Review sample with seed 5: 20 of 135 new or changed items.');
    expect(latestRelease(archive)).toBeUndefined();

    const folder = packageCopy();
    rmSync(path.join(folder, 'provisions', 'testforordningen-9-1.yaml'));
    expect(() => run(folder, '--archive', archive)).toThrow(
      /test-sign-01: sources\[0\]: cites Testförordningen \(2026:1\) 9 kap\. 1 §/,
    );
  });
});

describe('the development release of the learner app (WP-006)', () => {
  it('has the content of the test package', () => {
    const previous = readDevelopmentRelease();
    expect(
      previous,
      `${developmentReleaseFile} is missing or in an older format. Run \`pnpm content:dev-release\`.`,
    ).toBeDefined();
    const next = nextDevelopmentRelease({ previous, builtAt: secondBuild });
    expect(next.problems.map(formatProblem)).toEqual([]);
    expect(
      next.changed,
      'The test package changed. Run `pnpm content:dev-release` to update the release in the app.',
    ).toBe(false);
  });

  it('keeps the release while the test package stays the same, and takes the next number when it changes', () => {
    const first = nextDevelopmentRelease({ previous: undefined, builtAt: firstBuild });
    expect(first).toMatchObject({ problems: [], changed: true, release: { number: 1 } });
    const same = nextDevelopmentRelease({ previous: first.release, builtAt: secondBuild });
    expect(same).toEqual({ release: first.release, problems: [], changed: false });

    // An item that leaves the package changes the release, though nothing is new.
    const folder = packageCopy();
    rmSync(path.join(folder, 'road-signs', 'test-sign-12.yaml'));
    const fewer = nextDevelopmentRelease({
      previous: first.release,
      builtAt: secondBuild,
      packageFolder: folder,
    });
    expect(fewer).toMatchObject({ problems: [], changed: true, release: { number: 2 } });
    expect(fewer.release?.roadSigns.map(({ id }) => id)).not.toContain('test-sign-12');

    // A release in an older format is no base for the next one, and one in a
    // newer format is refused.
    const file = path.join(temporaryFolder(), 'release.json');
    writeFileSync(file, JSON.stringify({ ...first.release, format: releaseFormat - 1 }));
    expect(readDevelopmentRelease(file)).toBeUndefined();
    const newer = releaseFormat + 1;
    writeFileSync(file, JSON.stringify({ ...first.release, format: newer }));
    expect(() => readDevelopmentRelease(file)).toThrow(`The release has format ${String(newer)}`);
    writeFileSync(file, JSON.stringify(first.release));
    expect(readDevelopmentRelease(file)).toEqual(first.release);

    // A changed item needs a new version number, as in the content build.
    edit(folder, 'questions/test-q-1-01.yaml', 'Svar A är rätt', 'Svar A stämmer');
    const unversioned = nextDevelopmentRelease({
      previous: first.release,
      builtAt: secondBuild,
      packageFolder: folder,
    });
    expect(unversioned.release).toBeUndefined();
    expect(unversioned.problems.map(({ item, requirement }) => `${item} ${requirement}`)).toEqual([
      'test-q-1-01 SWR-CMS-033',
    ]);
  });
});

describe('the preview of the car B drafts in the learner app (WP-045)', () => {
  /** A copy of the car B folder that a test may change. */
  function carBCopy(): string {
    const folder = temporaryFolder();
    cpSync(previewPackageFolder, folder, { recursive: true });
    return folder;
  }

  it('has the content of the car B folder', () => {
    const previous = readDevelopmentRelease(previewReleaseFile);
    expect(
      previous,
      `${previewReleaseFile} is missing or in an older format. Run \`pnpm content:dev-release\`.`,
    ).toBeDefined();
    const next = nextPreviewRelease({ previous, builtAt: secondBuild });
    expect(next.problems.map(formatProblem)).toEqual([]);
    expect(
      next.changed,
      'The car B content changed. Run `pnpm content:dev-release` to update the preview in the app.',
    ).toBe(false);
  });

  it('holds every item that is not withdrawn as an approved item of the preview package, with the cited provisions', () => {
    const folder = carBCopy();
    edit(folder, 'questions/se-b-q-0002.yaml', /^state: [a-z]+$/m, 'state: withdrawn');
    const { content } = readPackageFolder(folder);
    const shown = (content?.items ?? []).filter(({ state }) => state !== 'withdrawn');
    expect(shown.length).toBeGreaterThan(0);

    const { release, problems } = nextPreviewRelease({
      previous: undefined,
      builtAt: firstBuild,
      packageFolder: folder,
    });

    expect(problems.map(formatProblem)).toEqual([]);
    expect(release?.package.id).toBe(previewPackageId('se-b'));
    const ids = (kind: string): string[] =>
      shown.flatMap((item) => (item.kind === kind ? [item.id] : [])).sort();
    expect(release?.questions.map(({ id }) => id)).toEqual(ids('question'));
    expect(release?.questions.map(({ id }) => id)).not.toContain('se-b-q-0002');
    expect(release?.roadSigns.map(({ id }) => id)).toEqual(ids('road-sign'));
    expect(release?.moments.map(({ id }) => id)).toEqual(ids('moment'));
    expect(release?.lessons.map(({ id }) => id)).toEqual(ids('lesson'));
    expect(ids('lesson').length).toBeGreaterThan(0);
    const released = [
      ...(release?.questions ?? []),
      ...(release?.roadSigns ?? []),
      ...(release?.moments ?? []),
      ...(release?.lessons ?? []),
    ];
    // The situations are those of the test package, until car B has its own (WP-106).
    expect(ids('situation')).toEqual([]);
    expect(release?.situations.map(({ id }) => id)).toEqual(
      testPackage()
        .items.filter(({ kind }) => kind === 'situation')
        .map(({ id }) => id),
    );
    const items = [...released, ...(release?.situations ?? []), ...(release?.provisions ?? [])];
    expect(new Set(items.map((item) => item.package))).toEqual(new Set(['se-b-preview']));
    expect(new Set(released.map(({ state }) => state))).toEqual(new Set(['approved']));
    const cited = new Set(
      [...released, ...(release?.situations ?? [])].flatMap(({ sources }) =>
        sources.map(formatSourceReference),
      ),
    );
    expect(new Set(release?.provisions.map(formatSourceReference))).toEqual(cited);
  });

  it('lets the drafts leave test areas empty and go without a free tier', () => {
    const { content } = readPackageFolder(previewPackageFolder);
    // Drafts that leave a test area empty would fail the content build on SWR-CMS-009.
    const oneAreaEmpty = carBCopy();
    edit(oneAreaEmpty, 'package.yaml', /^freeTier:[\s\S]*/m, '');
    for (const item of content?.items ?? []) {
      if (item.kind === 'question' && item.testArea === 'environment') {
        rmSync(path.join(oneAreaEmpty, 'questions', `${item.id}.yaml`));
      }
    }
    const withoutArea = nextPreviewRelease({
      previous: undefined,
      builtAt: firstBuild,
      packageFolder: oneAreaEmpty,
    });
    expect(withoutArea.problems.map(formatProblem)).toEqual([]);
    expect(withoutArea.release?.package.freeTier).toBeUndefined();
    expect(withoutArea.release?.questions.some(({ testArea }) => testArea === 'environment')).toBe(
      false,
    );
  });

  it('keeps the rule that a cited provision has its wording', () => {
    const folder = carBCopy();
    rmSync(path.join(folder, 'provisions', 'trafikforordningen-3-18.yaml'));
    const missing = nextPreviewRelease({
      previous: undefined,
      builtAt: firstBuild,
      packageFolder: folder,
    });
    expect(missing.release).toBeUndefined();
    expect(new Set(missing.problems.map(({ requirement }) => requirement))).toEqual(
      new Set(['SWR-CMS-004']),
    );
  });

  it('keeps the rule that a free tier names questions of the release', () => {
    const wrongFreeTier = carBCopy();
    edit(wrongFreeTier, 'package.yaml', 'se-b-q-0098', 'se-b-q-0999');
    const wrong = nextPreviewRelease({
      previous: undefined,
      builtAt: firstBuild,
      packageFolder: wrongFreeTier,
    });
    expect(wrong.problems.map(formatProblem)).toEqual([
      'se-b-preview: freeTier.practiceQuestions[0]: names question se-b-q-0999, which the release does not contain (SWR-CMS-038)',
    ]);
  });

  it('stays the same while the content does', () => {
    const first = nextPreviewRelease({ previous: undefined, builtAt: firstBuild });
    expect(first).toMatchObject({ problems: [], changed: true, release: { number: 1 } });
    const same = nextPreviewRelease({ previous: first.release, builtAt: secondBuild });
    expect(same).toEqual({ release: first.release, problems: [], changed: false });
  });

  it('takes the next number when the content changes, and needs no new version number for a changed draft', () => {
    const first = nextPreviewRelease({ previous: undefined, builtAt: firstBuild });
    const folder = carBCopy();
    edit(folder, 'questions/se-b-q-0001.yaml', 'Vem ska släppa fram vem?', 'Vem ska väja?');
    const changed = nextPreviewRelease({
      previous: first.release,
      builtAt: secondBuild,
      packageFolder: folder,
    });
    expect(changed).toMatchObject({ problems: [], changed: true, release: { number: 2 } });
    const question = changed.release?.questions.find(({ id }) => id === 'se-b-q-0001');
    expect(question?.version).toBe(1);
    expect(question?.text.sv).toContain('Vem ska väja?');
  });
});
