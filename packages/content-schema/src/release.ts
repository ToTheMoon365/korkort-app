import { z } from 'zod';

import type { ContentProblem } from './problems.ts';
import {
  lessonSchema,
  momentSchema,
  packageSchema,
  provisionSchema,
  questionSchema,
  roadSignSchema,
  situationSchema,
  theorySectionSchema,
  type ContentItem,
  type ContentPackage,
  type CoursePlan,
  type Lesson,
  type Moment,
  type Provision,
  type Question,
  type RoadSign,
  type Situation,
} from './schema.ts';
import { formatSourceReference } from './sources.ts';

/**
 * Grows when the shape of a release changes, so that a reader can tell the
 * shapes apart. Format 2 added the category and meaning of each road sign and
 * the road sign categories of the package (WP-014), format 3 the free tier
 * of the package (WP-085), format 4 its moments (WP-124), format 5 the
 * lessons of the moments with their checks (WP-129), format 6 the signs that
 * are easily confused, and the description and the moment of each road sign
 * category (WP-154), and format 7 the traffic situations (WP-102).
 */
export const releaseFormat = 7;

/** An item version in a release, with the time from which it is published (SWR-CMS-028). */
export type Released<Item> = Item & { publishedAt: string };

const time = z.iso.datetime({ offset: true, error: 'must be a time such as 2026-12-01T12:00:00Z' });
const publishedAt = { publishedAt: time };

const publishedVersionSchema = z.strictObject({
  /** The build time of the first release that contained the version (SWR-CMS-028). */
  at: time,
  /** A fingerprint of the version's content, which shows a change without a new version number (SWR-CMS-033). */
  fingerprint: z.string().min(1),
});

/** One item version that a release of the package has published. */
export type PublishedVersion = z.output<typeof publishedVersionSchema>;

/** A content release of one package. The app installs it, and the release archive keeps it. */
export const releaseSchema = z.strictObject({
  format: z.literal(releaseFormat),
  /** 1 for the first release of the package, and one more for each release after it. */
  number: z.int().min(1),
  /** When the release was built, in ISO 8601. */
  builtAt: time,
  /** The package definition without the record of the format check, which stays in the content folder. */
  package: packageSchema.omit({ examFormatCheck: true }),
  questions: z.array(questionSchema.extend(publishedAt)),
  roadSigns: z.array(roadSignSchema.extend(publishedAt)),
  theorySections: z.array(theorySectionSchema.extend(publishedAt)),
  /** The moments of the book and the plan (SWR-CMS-055). */
  moments: z.array(momentSchema.extend(publishedAt)),
  /** The lessons of the moments, each with its check (SWR-CMS-010, SWR-CMS-058). */
  lessons: z.array(lessonSchema.extend(publishedAt)),
  /** The traffic situations of the simulator (SWR-CMS-073). */
  situations: z.array(situationSchema.extend(publishedAt)),
  /** The wording of every provision that the released items cite (SWR-CMS-004). */
  provisions: z.array(provisionSchema),
  /**
   * Every item version that a release of the package has published, this
   * release included, by item key and version number. Versions stay in it
   * after their item changes or is withdrawn.
   */
  published: z.record(z.string(), z.record(z.string(), publishedVersionSchema)),
});

/** A content release of one package. The app installs it, and the release archive keeps it. */
export type ContentRelease = z.output<typeof releaseSchema>;

/**
 * Reads a release that comes from outside the code, such as a file in the
 * release archive or in the app, because content is parsed and never trusted
 * (tools landscape, section 4.4). A release in another format, for example
 * from a newer content build, is refused before its shape is checked, so the
 * message says what is wrong.
 */
export function parseRelease(data: unknown): ContentRelease {
  const format: unknown =
    typeof data === 'object' && data !== null ? Reflect.get(data, 'format') : undefined;
  if (format !== releaseFormat) {
    throw new Error(
      `The release has format ${String(format)}, but this code reads format ${String(releaseFormat)}.`,
    );
  }
  const result = releaseSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      `The release does not match the release schema:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

/** What a package folder holds: the definition, the items in any state, the provisions and the course plan. */
export interface PackageContent {
  definition: ContentPackage;
  items: ContentItem[];
  provisions: Provision[];
  /** The goals that the moments cover (SWR-CMS-056). A package may have none. */
  coursePlan?: CoursePlan;
}

export interface ReleaseResult {
  release: ContentRelease;
  problems: ContentProblem[];
  /** The keys of the released item versions that no earlier release contained. */
  newOrChanged: string[];
}

/**
 * Builds the next release of a package from the content of its folder.
 *
 * - Only item versions in the state approved go in (SWR-CMS-027), so drafts
 *   and verified items stay out. An item whose new version is not approved
 *   yet keeps its published version, so that it does not disappear while it
 *   is changed. A withdrawn item leaves the release (SWR-CMS-034).
 * - An item version is published from the first release that contains it
 *   (SWR-CMS-028).
 * - An item that changed since its version was published must have a new
 *   version number, and a version number never goes back (SWR-CMS-033).
 * - The release carries the wording of every provision that a released item
 *   cites (SWR-CMS-004).
 * - Every test area has at least as many knowledge points among the released
 *   questions as the exam format takes questions from it (SWR-CMS-009).
 * - Every released question belongs to the package and to one of its test
 *   areas (SWR-CMS-023).
 * - Every released road sign is in one of the package's road sign categories
 *   (SWR-CMS-051).
 * - The package has a free tier whose questions are released questions
 *   (SWR-CMS-038), and the free exam takes from each test area the number of
 *   questions that its format gives (SWR-CMS-053).
 * - Every released moment belongs to the package and to one of its test
 *   areas, and has a place in the book and in the plan of its own
 *   (SWR-CMS-055).
 * - The knowledge point of every released question belongs to exactly one
 *   released moment (SWR-CMS-011), and so does that of every released traffic
 *   situation (SWR-CMS-074).
 * - Every moment covers goals of the package's course plan, and every goal
 *   is covered by a released moment (SWR-CMS-056, SWR-CMS-057).
 *
 * The caller writes the release only when there are no problems.
 */
export function buildRelease(
  content: PackageContent,
  options: { builtAt: string; previous?: ContentRelease },
): ReleaseResult {
  const { definition } = content;
  const { builtAt, previous } = options;
  const problems: ContentProblem[] = [];
  const published = copyPublished(previous?.published ?? {});
  const newOrChanged: string[] = [];
  const released: Released<ContentItem>[] = [];

  for (const item of byId(content.items.filter(({ state }) => state === 'approved'))) {
    const key = itemKey(item);
    const versions = published[key] ?? {};
    const fingerprint = fingerprintOf(item);
    const earlier = versions[String(item.version)];
    const latest = Math.max(0, ...Object.keys(versions).map(Number));
    // Going back to an older version is a change too, so it needs a new number.
    if (item.version < latest) {
      const message = `is version ${String(item.version)}, but version ${String(latest)} is already published, so it needs version ${String(latest + 1)}`;
      problems.push({ item: item.id, path: 'version', message, requirement: 'SWR-CMS-033' });
      continue;
    }
    if (earlier !== undefined && earlier.fingerprint !== fingerprint) {
      const message = `changed after version ${String(item.version)} was published, so it needs version ${String(latest + 1)}`;
      problems.push({ item: item.id, path: 'version', message, requirement: 'SWR-CMS-033' });
      continue;
    }
    if (earlier === undefined) {
      published[key] = { ...versions, [String(item.version)]: { at: builtAt, fingerprint } };
      newOrChanged.push(key);
    }
    released.push({ ...item, publishedAt: earlier?.at ?? builtAt });
  }
  released.push(...stillPublished(previous, content.items, released));

  const questions = byId(released.filter((item) => item.kind === 'question'));
  const roadSigns = byId(released.filter((item) => item.kind === 'road-sign'));
  const moments = byId(released.filter((item) => item.kind === 'moment'));
  const lessons = byId(released.filter((item) => item.kind === 'lesson'));
  const situations = byId(released.filter((item) => item.kind === 'situation'));
  problems.push(...checkQuestionsBelong(definition, questions));
  problems.push(...checkKnowledgePoints(definition, questions));
  problems.push(...checkSignCategories(definition, roadSigns, moments));
  problems.push(...checkSimilarSigns(roadSigns));
  problems.push(...checkFreeTier(definition, questions));
  problems.push(...checkMoments(definition, moments));
  problems.push(...checkMomentsOfQuestions(questions, moments));
  problems.push(...checkCoursePlan(definition, content.coursePlan, moments));
  problems.push(...checkLessons(definition, lessons, moments));
  problems.push(...checkSituations(definition, situations, moments));
  const provisions = citedProvisions(released, content.provisions, problems);

  const release: ContentRelease = {
    format: releaseFormat,
    number: (previous?.number ?? 0) + 1,
    builtAt,
    package: releasedDefinition(definition),
    questions,
    roadSigns,
    theorySections: byId(released.filter((item) => item.kind === 'theory-section')),
    moments,
    lessons,
    situations,
    provisions,
    published,
  };
  return { release, problems, newOrChanged };
}

/** The package definition as a release holds it: without the record of the format check (SWR-CMS-007). */
function releasedDefinition(definition: ContentPackage): ContentRelease['package'] {
  const released: ContentPackage = { ...definition };
  delete released.examFormatCheck;
  return released;
}

/** The key of an item in the archive index, for example `question/se-b-q-0001`. */
export function itemKey(item: Pick<ContentItem, 'kind' | 'id'>): string {
  return `${item.kind}/${item.id}`;
}

/**
 * The items of the previous release whose folder now holds a version that is
 * not approved yet, such as a draft of the next version. They stay published
 * as they were until the new version is approved. Withdrawn items and items
 * whose file is gone leave the release.
 */
function stillPublished(
  previous: ContentRelease | undefined,
  items: ContentItem[],
  released: ContentItem[],
): Released<ContentItem>[] {
  if (previous === undefined) return [];
  const inFolder = new Map(items.map((item) => [itemKey(item), item]));
  const releasing = new Set(released.map(itemKey));
  const earlier = [
    ...previous.questions,
    ...previous.roadSigns,
    ...previous.theorySections,
    ...previous.moments,
    ...previous.lessons,
    ...previous.situations,
  ];
  return earlier.filter((item) => {
    const key = itemKey(item);
    const now = inFolder.get(key);
    return (
      !releasing.has(key) &&
      now !== undefined &&
      (now.state === 'draft' || now.state === 'verified')
    );
  });
}

/**
 * A lesson belongs to the package and teaches a released moment, and no two
 * lessons teach the same moment (SWR-CMS-010).
 */
function checkLessons(
  definition: ContentPackage,
  lessons: Lesson[],
  moments: Moment[],
): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report = (item: string, path: string, message: string): void => {
    problems.push({ item, path, message, requirement: 'SWR-CMS-010' });
  };
  const released = new Set(moments.map(({ id }) => id));
  const taught = new Map<string, string>();
  for (const lesson of lessons) {
    if (lesson.package !== definition.id) {
      const message = `belongs to package ${lesson.package}, but the folder holds package ${definition.id}`;
      report(lesson.id, 'package', message);
    }
    if (!released.has(lesson.moment)) {
      report(
        lesson.id,
        'moment',
        `teaches moment ${lesson.moment}, which the release does not have`,
      );
    }
    const before = taught.get(lesson.moment);
    if (before !== undefined) {
      report(lesson.id, 'moment', `teaches moment ${lesson.moment}, as lesson ${before} does`);
    }
    taught.set(lesson.moment, lesson.id);
  }
  return problems;
}

/**
 * A traffic situation belongs to the package (SWR-CMS-067), and its knowledge
 * point to a released moment, so that it counts there and opens its lesson
 * (SWR-CMS-074).
 */
function checkSituations(
  definition: ContentPackage,
  situations: Situation[],
  moments: Moment[],
): ContentProblem[] {
  const taught = new Set(moments.flatMap(({ knowledgePoints }) => knowledgePoints));
  return situations.flatMap((situation) => {
    const { id, package: owner, knowledgePoint } = situation;
    const problems: ContentProblem[] = [];
    if (owner !== definition.id) {
      const message = `belongs to package ${owner}, but the folder holds package ${definition.id}`;
      problems.push({ item: id, path: 'package', message, requirement: 'SWR-CMS-067' });
    }
    if (!taught.has(knowledgePoint)) {
      const message = `has knowledge point ${knowledgePoint}, which belongs to no moment`;
      problems.push({ item: id, path: 'knowledgePoint', message, requirement: 'SWR-CMS-074' });
    }
    return problems;
  });
}

/** A question belongs to the package and to one of its test areas (SWR-CMS-023). */
function checkQuestionsBelong(definition: ContentPackage, questions: Question[]): ContentProblem[] {
  const areas = new Set(definition.testAreas.map(({ id }) => id));
  return questions.flatMap((question) => {
    const problems: ContentProblem[] = [];
    if (question.package !== definition.id) {
      const message = `belongs to package ${question.package}, but the folder holds package ${definition.id}`;
      problems.push({ item: question.id, path: 'package', message, requirement: 'SWR-CMS-023' });
    }
    if (!areas.has(question.testArea)) {
      const message = `names test area ${question.testArea}, which the package does not have`;
      problems.push({ item: question.id, path: 'testArea', message, requirement: 'SWR-CMS-023' });
    }
    return problems;
  });
}

/**
 * Every released package has a free tier (SYS-095), and a learner without an
 * account can open each of its questions (SWR-CMS-038). The free exam takes
 * from each test area exactly the number of questions that its format gives
 * (SWR-CMS-053), as the full exam does.
 */
function checkFreeTier(definition: ContentPackage, questions: Question[]): ContentProblem[] {
  const { freeTier } = definition;
  const report = (path: string, message: string, requirement = 'SWR-CMS-038'): ContentProblem => ({
    item: definition.id,
    path,
    message,
    requirement,
  });
  if (freeTier === undefined) {
    return [report('freeTier', 'is missing, but a release needs the free tier of the package')];
  }
  const released = new Map(questions.map((question) => [question.id, question]));
  const problems: ContentProblem[] = [];
  const lists = [
    ['practiceQuestions', freeTier.practiceQuestions],
    ['examQuestions', freeTier.examQuestions],
  ] as const;
  for (const [list, ids] of lists) {
    ids.forEach((id, index) => {
      if (!released.has(id)) {
        const message = `names question ${id}, which the release does not contain`;
        problems.push(report(`freeTier.${list}[${String(index)}]`, message));
      }
    });
  }

  // A missing question is reported above, and would only skew the counts.
  if (!freeTier.examQuestions.every((id) => released.has(id))) return problems;
  const perArea = new Map<string, number>();
  for (const id of new Set(freeTier.examQuestions)) {
    const area = released.get(id)?.testArea;
    if (area !== undefined) perArea.set(area, (perArea.get(area) ?? 0) + 1);
  }
  const { questionsPerTestArea } = freeTier.examFormat;
  const areas = new Set([...Object.keys(questionsPerTestArea), ...perArea.keys()]);
  for (const area of areas) {
    const has = perArea.get(area) ?? 0;
    const takes = questionsPerTestArea[area] ?? 0;
    if (has !== takes) {
      const message = `has ${String(has)} questions from test area ${area}, but its format takes ${String(takes)}`;
      problems.push(report('freeTier.examQuestions', message, 'SWR-CMS-053'));
    }
  }
  return problems;
}

/**
 * A sign in a category that the package does not define would be missing from
 * the library (SWR-CMS-051). A category whose moment is not in the release would
 * open no lesson, and one whose sign is not among its own would have no picture
 * (SWR-CMS-065).
 */
function checkSignCategories(
  definition: ContentPackage,
  signs: RoadSign[],
  moments: Moment[],
): ContentProblem[] {
  const categories = new Set(definition.roadSignCategories.map(({ id }) => id));
  const categoryOf = new Map(signs.map(({ id, category }) => [id, category]));
  const released = new Set(moments.map(({ id }) => id));
  const problems: ContentProblem[] = signs
    .filter(({ category }) => !categories.has(category))
    .map((sign) => ({
      item: sign.id,
      path: 'category',
      message: `names road sign category ${sign.category}, which the package does not have`,
      requirement: 'SWR-CMS-051',
    }));
  definition.roadSignCategories.forEach(({ id, moment, sign }, index) => {
    const report = (field: string, message: string): void => {
      problems.push({
        item: definition.id,
        path: `roadSignCategories[${String(index)}].${field}`,
        message,
        requirement: 'SWR-CMS-065',
      });
    };
    if (moment !== undefined && !released.has(moment)) {
      report('moment', `names moment ${moment}, which the release does not contain`);
    }
    if (categoryOf.get(sign) !== id) {
      report('sign', `names road sign ${sign}, which the release does not have in the category`);
    }
  });
  return problems;
}

/** Practice sets a sign against the signs that it is easily taken for, so they are in the release too (SWR-CMS-065). */
function checkSimilarSigns(signs: RoadSign[]): ContentProblem[] {
  const released = new Set(signs.map(({ id }) => id));
  return signs.flatMap((sign) =>
    sign.similar.flatMap((other, index) =>
      released.has(other)
        ? []
        : [
            {
              item: sign.id,
              path: `similar[${String(index)}]`,
              message: `names road sign ${other}, which the release does not contain`,
              requirement: 'SWR-CMS-065',
            },
          ],
    ),
  );
}

/**
 * A moment belongs to the package and to one of its test areas, and no two
 * moments share a place in the plan, or a place in the book within their test
 * area, so both orders are clear (SWR-CMS-055).
 */
function checkMoments(definition: ContentPackage, moments: Moment[]): ContentProblem[] {
  const areas = new Set(definition.testAreas.map(({ id }) => id));
  const problems: ContentProblem[] = [];
  const report = (item: string, path: string, message: string): void => {
    problems.push({ item, path, message, requirement: 'SWR-CMS-055' });
  };
  const inPlan = new Map<number, string>();
  const inBook = new Map<string, string>();
  for (const moment of moments) {
    if (moment.package !== definition.id) {
      const message = `belongs to package ${moment.package}, but the folder holds package ${definition.id}`;
      report(moment.id, 'package', message);
    }
    if (!areas.has(moment.testArea)) {
      report(
        moment.id,
        'testArea',
        `names test area ${moment.testArea}, which the package does not have`,
      );
    }
    const before = inPlan.get(moment.plan);
    if (before !== undefined) {
      report(
        moment.id,
        'plan',
        `has place ${String(moment.plan)} in the plan, as moment ${before} has`,
      );
    }
    inPlan.set(moment.plan, moment.id);
    const place = `${moment.testArea} ${String(moment.book)}`;
    const beforeInBook = inBook.get(place);
    if (beforeInBook !== undefined) {
      const message = `has place ${String(moment.book)} in the book in test area ${moment.testArea}, as moment ${beforeInBook} has`;
      report(moment.id, 'book', message);
    }
    inBook.set(place, moment.id);
  }
  return problems;
}

/**
 * The knowledge point of every question belongs to exactly one moment, so a
 * question opens exactly one lesson (SWR-CMS-011). A knowledge point that two
 * moments list is rejected even before a question tests it.
 */
function checkMomentsOfQuestions(questions: Question[], moments: Moment[]): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const owners = new Map<string, string>();
  for (const moment of moments) {
    moment.knowledgePoints.forEach((point, index) => {
      const owner = owners.get(point);
      if (owner === undefined) {
        owners.set(point, moment.id);
      } else if (owner !== moment.id) {
        problems.push({
          item: moment.id,
          path: `knowledgePoints[${String(index)}]`,
          message: `lists knowledge point ${point}, which moment ${owner} lists too`,
          requirement: 'SWR-CMS-011',
        });
      }
    });
  }
  for (const question of questions) {
    if (!owners.has(question.knowledgePoint)) {
      problems.push({
        item: question.id,
        path: 'knowledgePoint',
        message: `has knowledge point ${question.knowledgePoint}, which belongs to no moment`,
        requirement: 'SWR-CMS-011',
      });
    }
  }
  return problems;
}

/**
 * The moments cover the goals of the package's course plan: each moment names
 * goals that the course plan has (SWR-CMS-056), and each goal is covered by at
 * least one released moment (SWR-CMS-057). Without a course plan, a moment
 * names no goals.
 */
function checkCoursePlan(
  definition: ContentPackage,
  coursePlan: CoursePlan | undefined,
  moments: Moment[],
): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const report = (
    item: string,
    path: string,
    message: string,
    requirement = 'SWR-CMS-056',
  ): void => {
    problems.push({ item, path, message, requirement });
  };
  if (coursePlan === undefined) {
    for (const moment of moments.filter(({ goals }) => goals.length > 0)) {
      report(moment.id, 'goals', 'names goals, but the package has no course plan');
    }
    return problems;
  }
  if (coursePlan.package !== definition.id) {
    const message = `belongs to package ${coursePlan.package}, but the folder holds package ${definition.id}`;
    report(coursePlan.id, 'package', message);
  }
  const goals = new Set(coursePlan.goals.map(({ id }) => id));
  const covered = new Set<string>();
  for (const moment of moments) {
    if (moment.goals.length === 0) report(moment.id, 'goals', 'covers no goal of the course plan');
    moment.goals.forEach((goal, index) => {
      if (goals.has(goal)) covered.add(goal);
      else
        report(
          moment.id,
          `goals[${String(index)}]`,
          `names goal ${goal}, which the course plan does not have`,
        );
    });
  }
  coursePlan.goals.forEach((goal, index) => {
    if (!covered.has(goal.id)) {
      const message = `has goal ${goal.id} (${goal.section}), which no moment covers`;
      report(coursePlan.id, `goals[${String(index)}]`, message, 'SWR-CMS-057');
    }
  });
  return problems;
}

function checkKnowledgePoints(definition: ContentPackage, questions: Question[]): ContentProblem[] {
  return Object.entries(definition.examFormat.questionsPerTestArea).flatMap(([area, needed]) => {
    const points = new Set(
      questions
        .filter(({ testArea }) => testArea === area)
        .map(({ knowledgePoint }) => knowledgePoint),
    );
    if (points.size >= needed) return [];
    return [
      {
        item: definition.id,
        path: `examFormat.questionsPerTestArea.${area}`,
        message: `takes ${String(needed)} questions from test area ${area}, but its released questions have only ${String(points.size)} knowledge points`,
        requirement: 'SWR-CMS-009',
      },
    ];
  });
}

/** The provisions that the released items cite, in the order of their IDs. */
function citedProvisions(
  released: ContentItem[],
  provisions: Provision[],
  problems: ContentProblem[],
): Provision[] {
  const byReference = new Map<string, Provision>();
  for (const provision of provisions) {
    const reference = formatSourceReference(provision);
    const other = byReference.get(reference);
    if (other !== undefined) {
      const message = `has the same reference as provision ${other.id}: ${reference}`;
      problems.push({ item: provision.id, path: '', message, requirement: 'SWR-CMS-004' });
    }
    byReference.set(reference, provision);
  }

  const cited = new Map<string, Provision>();
  for (const item of released) {
    item.sources.forEach((source, index) => {
      const reference = formatSourceReference(source);
      const provision = byReference.get(reference);
      if (provision === undefined) {
        const message = `cites ${reference}, but the package has no provision with its wording`;
        problems.push({
          item: item.id,
          path: `sources[${String(index)}]`,
          message,
          requirement: 'SWR-CMS-004',
        });
      } else {
        cited.set(provision.id, provision);
      }
    });
  }
  return byId([...cited.values()]);
}

function byId<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function copyPublished(
  published: ContentRelease['published'],
): Record<string, Record<string, PublishedVersion>> {
  return Object.fromEntries(
    Object.entries(published).map(([key, versions]) => [key, { ...versions }]),
  );
}

/** A fingerprint of everything in an item but its verification records, which do not change its content. */
function fingerprintOf(item: ContentItem): string {
  return hash53(canonicalJson({ ...item, verifications: undefined }));
}

/** JSON with the keys of every object in sorted order, so that the order in the file does not matter. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([, child]) => child !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, child]) => `${JSON.stringify(key)}:${canonicalJson(child)}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * A 53-bit hash of a text as 14 hex digits (cyrb53, public domain). It finds
 * accidental changes; it is not a cryptographic hash.
 */
function hash53(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}
