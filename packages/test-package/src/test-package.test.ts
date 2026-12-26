import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { formatProblem, validateContent } from '@teoriproffs/content-schema';
import { RightOfWay, lights, ordersOf, prioritySigns, weathers } from '@teoriproffs/simulator';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { committedFiles, shape, testPackageFiles } from './content.ts';
import { listFiles, loadTestPackage, testPackageFolder } from './index.ts';

describe('the test package', () => {
  it('passes every content check', () => {
    expect(() => loadTestPackage()).not.toThrow();
  });

  it('has the shape that the test plan, section 5, gives', () => {
    const { definition, questions, roadSigns, theorySections } = loadTestPackage();
    expect(definition.contentLanguages).toEqual(['sv', 'en', 'ar', 'so']);
    expect(definition.testAreas).toHaveLength(shape.testAreas);
    for (const area of definition.testAreas) {
      const inArea = questions.filter((question) => question.testArea === area.id);
      expect(inArea).toHaveLength(shape.questionsPerArea);
      expect(new Set(inArea.map((question) => question.knowledgePoint)).size).toBe(
        shape.knowledgePointsPerArea,
      );
      expect(theorySections.filter((section) => section.testArea === area.id)).toHaveLength(
        shape.theorySectionsPerArea,
      );
    }
    expect(roadSigns).toHaveLength(shape.roadSigns);
    const perCategory = definition.roadSignCategories.map(
      (category) => roadSigns.filter((sign) => sign.category === category.id).length,
    );
    expect(perCategory).toEqual(shape.roadSignsPerCategory);
    expect(questions.filter((question) => question.media?.type === 'video')).toHaveLength(1);
    expect(definition.examFormat).toEqual({
      questions: 12,
      scored: 10,
      passMark: 8,
      timeLimitMinutes: 10,
      extendedTimeLimitsMinutes: [15, 18],
      questionsPerTestArea: { 'area-1': 4, 'area-2': 4, 'area-3': 4 },
    });
    const items = [...questions, ...roadSigns, ...theorySections];
    expect(items.every((item) => item.state === 'approved')).toBe(true);
  });

  it('TC-CMS-038 names signs that are easily confused, and TC-CMS-039 the moment of two sign categories', () => {
    const { definition, moments, roadSigns } = loadTestPackage();
    const ids = new Set(roadSigns.map(({ id }) => id));
    const named = roadSigns.flatMap(({ similar }) => similar);
    expect(named).toEqual(['test-sign-02', 'test-sign-03', 'test-sign-11']);
    expect(named.every((id) => ids.has(id))).toBe(true);
    const teaching = definition.roadSignCategories.map(({ moment }) => moment);
    expect(teaching).toEqual(['test-moment-1-1', 'test-moment-1-2', undefined]);
    expect(moments.map(({ id }) => id)).toEqual(expect.arrayContaining(teaching.slice(0, 2)));
    const faces = definition.roadSignCategories.map(({ sign }) => sign);
    expect(faces).toEqual(['test-sign-01', 'test-sign-07', 'test-sign-11']);
  });

  it('TC-CMS-032 has 3 moments in each test area with its 15 knowledge points, and a course plan whose goals they cover', () => {
    const { definition, questions, moments, coursePlan } = loadTestPackage();
    for (const area of definition.testAreas) {
      const inArea = moments.filter((moment) => moment.testArea === area.id);
      expect(inArea).toHaveLength(shape.momentsPerArea);
      expect(inArea.map(({ book }) => book).sort()).toEqual([1, 2, 3]);
      const points = questions
        .filter((question) => question.testArea === area.id)
        .map(({ knowledgePoint }) => knowledgePoint);
      expect(inArea.flatMap(({ knowledgePoints }) => knowledgePoints).sort()).toEqual(
        [...new Set(points)].sort(),
      );
    }
    expect(moments.map(({ plan }) => plan).sort((a, b) => a - b)).toEqual(
      Array.from({ length: moments.length }, (_, index) => index + 1),
    );
    expect(moments.every((moment) => moment.state === 'approved')).toBe(true);
    const covered = new Set(moments.flatMap(({ goals }) => goals));
    expect(coursePlan.goals.map(({ id }) => id).filter((goal) => !covered.has(goal))).toEqual([]);
    expect(coursePlan.goals.some(({ dash }) => dash !== undefined)).toBe(true);
  });

  it('TC-CMS-034 has a lesson for each moment, with a check of 3 questions', () => {
    const { moments, lessons } = loadTestPackage();
    expect(lessons.map(({ moment }) => moment).sort()).toEqual(moments.map(({ id }) => id).sort());
    expect(lessons.every(({ check }) => check.length === 3)).toBe(true);
  });

  it('TC-CMS-040 has nine traffic situations, and in some of them two may drive at once', () => {
    const { situations, provisions } = loadTestPackage();
    const orders = situations.map((situation) => {
      const task = new RightOfWay(situation);
      const ids = situation.roadUsers.map(({ id }) => id);
      return ordersOf(ids).filter((order) => task.mistakeIn(order) === undefined).length;
    });
    expect(orders).toEqual([1, 1, 2, 1, 1, 1, 2, 2, 1]);
    // Every light, every weather and every sign that the simulator can draw has one.
    expect(new Set(situations.map(({ light }) => light))).toEqual(new Set(lights));
    expect(new Set(situations.map(({ weather }) => weather))).toEqual(new Set(weathers));
    const signs = situations.flatMap(({ place }) => Object.values(place.signs));
    expect(new Set(signs)).toEqual(new Set(prioritySigns));
    expect(provisions.filter(({ name }) => name === 'Trafikförordningen')).toHaveLength(4);
  });

  it('has a free tier of 5 practice questions and an exam of 10 others, with both road sign questions', () => {
    const { definition, questions } = loadTestPackage();
    const { practiceQuestions = [], examQuestions = [], examFormat } = definition.freeTier ?? {};
    expect(practiceQuestions).toHaveLength(5);
    expect(examQuestions).toHaveLength(10);
    expect(examFormat).toEqual({
      questions: 10,
      scored: 10,
      passMark: 8,
      timeLimitMinutes: 7,
      extendedTimeLimitsMinutes: [11, 13],
      questionsPerTestArea: { 'area-1': 4, 'area-2': 3, 'area-3': 3 },
    });
    const exam = questions.filter(({ id }) => examQuestions.includes(id));
    expect(new Set(exam.map(({ knowledgePoint }) => knowledgePoint)).size).toBe(10);
    const signs = questions.filter(
      ({ media, options }) =>
        media?.type === 'image' || options.some((option) => option.image !== undefined),
    );
    expect(signs.map(({ id }) => id)).toEqual(['test-q-2-01', 'test-q-2-02']);
    expect(examQuestions).toContain('test-q-2-01');
    expect(practiceQuestions).toContain('test-q-2-02');
  });

  it('covers 2 to 5 options, a needed image, image options and a video', () => {
    const { questions } = loadTestPackage();
    expect(new Set(questions.map((question) => question.options.length))).toEqual(
      new Set([2, 3, 4, 5]),
    );
    expect(questions.some((question) => question.media?.neededToAnswer === true)).toBe(true);
    expect(questions.some((question) => question.options.some((option) => option.image))).toBe(
      true,
    );
  });

  it('holds exactly the files that the generator writes', () => {
    const generated = testPackageFiles();
    const expected = [...generated.keys(), ...committedFiles];
    expect(new Set(listFiles(testPackageFolder))).toEqual(new Set(expected));
    for (const [file, text] of generated) {
      expect(readFileSync(path.join(testPackageFolder, file), 'utf8'), file).toBe(text);
    }
  });

  it('has every media file that its content names', () => {
    const { questions, roadSigns } = loadTestPackage();
    const named = [
      ...questions.flatMap((question) => [
        question.media?.file,
        ...question.options.map((option) => option.image?.file),
      ]),
      ...roadSigns.map((sign) => sign.image),
    ].filter((file) => file !== undefined);
    for (const file of new Set(named)) {
      expect(existsSync(path.join(testPackageFolder, file)), file).toBe(true);
    }
  });

  it('TC-CMS-022 requires the country, licence category, content languages, test areas and exam format', () => {
    const definition: unknown = parse(
      readFileSync(path.join(testPackageFolder, 'package.yaml'), 'utf8'),
    );
    expect(validateContent(definition).problems).toEqual([]);
    for (const field of [
      'country',
      'licenceCategory',
      'contentLanguages',
      'testAreas',
      'examFormat',
    ]) {
      const copy = { ...(definition as Record<string, unknown>) };
      Reflect.deleteProperty(copy, field);
      expect(validateContent(copy).problems.map(formatProblem)).toEqual([
        `test: ${field}: is required (SWR-CMS-036)`,
      ]);
    }
  });
});

describe('loadTestPackage', () => {
  it('throws with every problem when a file fails the checks', () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-test-package-'));
    try {
      writeFileSync(path.join(folder, 'package.yaml'), 'kind: package\nid: test\n');
      expect(() => loadTestPackage(folder)).toThrow(
        /fails the content checks:\nthe course plan is missing\ntest: country: is required \(SWR-CMS-036\)/,
      );
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('throws when the package definition is missing', () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-test-package-'));
    try {
      expect(() => loadTestPackage(folder)).toThrow(/package\.yaml is missing/);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
