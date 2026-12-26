import {
  parseRelease,
  type ContentPackage,
  type Lesson,
  type Moment,
  type Provision,
  type Question,
  type Released,
  type RoadSign,
  type Situation,
  type TheorySection,
} from '@teoriproffs/content-schema';

import type { Database } from './database.ts';

/** What only the content flow needs: the state and the records of origin and verification. */
type FlowField = 'state' | 'origin' | 'verifications';
const flowFields: ReadonlySet<string> = new Set<FlowField>(['state', 'origin', 'verifications']);

/** A question as the app shows it: the released version without what only the content flow needs. */
export type StoredQuestion = Omit<Released<Question>, FlowField>;
/** A road sign as the app shows it. */
export type StoredRoadSign = Omit<Released<RoadSign>, FlowField>;
/** A theory section as the app shows it. */
export type StoredTheorySection = Omit<Released<TheorySection>, FlowField>;
/** A moment of the book and the plan, as the app shows it. */
export type StoredMoment = Omit<Released<Moment>, FlowField>;
/** The lesson of a moment with its check, as the app shows it. */
export type StoredLesson = Omit<Released<Lesson>, FlowField>;
/** A traffic situation, as the app shows it. */
export type StoredSituation = Omit<Released<Situation>, FlowField>;

/** The content release of a package that the device holds. */
export interface InstalledRelease {
  package: string;
  /** The release format in which the release was stored. */
  format: number;
  number: number;
  builtAt: string;
  installedAt: string;
  definition: ContentPackage;
  provisions: Provision[];
}

interface ReleaseRow {
  package: string;
  format: number;
  number: number;
  built_at: string;
  installed_at: string;
  definition: string;
  provisions: string;
}

/**
 * Installs a content release of a package that comes from outside the store,
 * such as the release file in the app. It parses the release first, so it
 * refuses a release in another format or of another shape.
 *
 * It installs the release when the device holds no release of the package,
 * an older one, or one stored in another format by an earlier version of the
 * app. It replaces that release and all its items in one transaction, so the
 * app never sees two releases mixed. Answer events stay. Returns whether it
 * installed the release.
 *
 * A release that the device already holds, or an older one, is ignored
 * before it is parsed, so the app can offer its release at every start
 * without reading the whole release each time.
 */
export function installRelease(db: Database, data: unknown, installedAt: string): boolean {
  if (holdsAlready(db, data)) return false;
  const release = parseRelease(data);
  const packageId = release.package.id;

  db.withTransactionSync(() => {
    for (const table of [
      'questions',
      'road_signs',
      'theory_sections',
      'moments',
      'lessons',
      'situations',
      'releases',
    ]) {
      db.runSync(`DELETE FROM ${table} WHERE package = ?`, [packageId]);
    }
    db.runSync(
      `INSERT INTO releases (package, format, number, built_at, installed_at, definition, provisions)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        packageId,
        release.format,
        release.number,
        release.builtAt,
        installedAt,
        JSON.stringify(release.package),
        JSON.stringify(release.provisions),
      ],
    );
    for (const question of release.questions) {
      db.runSync(
        'INSERT INTO questions (package, id, version, test_area, content) VALUES (?, ?, ?, ?, ?)',
        [packageId, question.id, question.version, question.testArea, shown(question)],
      );
    }
    for (const sign of release.roadSigns) {
      db.runSync('INSERT INTO road_signs (package, id, version, content) VALUES (?, ?, ?, ?)', [
        packageId,
        sign.id,
        sign.version,
        shown(sign),
      ]);
    }
    for (const section of release.theorySections) {
      db.runSync(
        'INSERT INTO theory_sections (package, id, version, test_area, content) VALUES (?, ?, ?, ?, ?)',
        [packageId, section.id, section.version, section.testArea, shown(section)],
      );
    }
    for (const moment of release.moments) {
      db.runSync(
        'INSERT INTO moments (package, id, version, test_area, content) VALUES (?, ?, ?, ?, ?)',
        [packageId, moment.id, moment.version, moment.testArea, shown(moment)],
      );
    }
    for (const lesson of release.lessons) {
      db.runSync(
        'INSERT INTO lessons (package, id, version, moment, content) VALUES (?, ?, ?, ?, ?)',
        [packageId, lesson.id, lesson.version, lesson.moment, shown(lesson)],
      );
    }
    for (const situation of release.situations) {
      db.runSync('INSERT INTO situations (package, id, version, content) VALUES (?, ?, ?, ?)', [
        packageId,
        situation.id,
        situation.version,
        shown(situation),
      ]);
    }
  });
  return true;
}

/**
 * Whether the device holds the release, or a newer one, in the same format.
 * It reads only the release's format, number and package ID.
 */
function holdsAlready(db: Database, data: unknown): boolean {
  const field = (value: unknown, key: string): unknown =>
    typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
  const number = field(data, 'number');
  const packageId = field(field(data, 'package'), 'id');
  if (typeof number !== 'number' || typeof packageId !== 'string') return false;
  const installed = installedRelease(db, packageId);
  return (
    installed !== undefined &&
    installed.format === field(data, 'format') &&
    number <= installed.number
  );
}

/** The JSON of an item without what only the content flow needs. */
function shown(item: object): string {
  return JSON.stringify(
    Object.fromEntries(Object.entries(item).filter(([key]) => !flowFields.has(key))),
  );
}

/**
 * The IDs of the packages whose releases the device holds, in order. The app
 * offers study in these packages.
 */
export function installedPackages(db: Database): string[] {
  return db
    .getAllSync<{ package: string }>('SELECT package FROM releases ORDER BY package', [])
    .map((row) => row.package);
}

/** The release of the package that the device holds, if any. */
export function installedRelease(db: Database, packageId: string): InstalledRelease | undefined {
  const [row] = db.getAllSync<ReleaseRow>('SELECT * FROM releases WHERE package = ?', [packageId]);
  if (row === undefined) return undefined;
  return {
    package: row.package,
    format: row.format,
    number: row.number,
    builtAt: row.built_at,
    installedAt: row.installed_at,
    definition: JSON.parse(row.definition) as ContentPackage,
    provisions: JSON.parse(row.provisions) as Provision[],
  };
}

/**
 * The published questions of the package's release on the device, in the
 * order of their IDs, optionally of one test area only (SWR-APP-002). They
 * come from the device alone, without a network request.
 */
export function publishedQuestions(
  db: Database,
  packageId: string,
  testArea?: string,
): StoredQuestion[] {
  return contents(db, 'questions', packageId, testArea) as StoredQuestion[];
}

/** One published question of the package's release on the device. */
export function storedQuestion(
  db: Database,
  packageId: string,
  questionId: string,
): StoredQuestion | undefined {
  const rows = db.getAllSync<{ content: string }>(
    'SELECT content FROM questions WHERE package = ? AND id = ?',
    [packageId, questionId],
  );
  return rows.map((row) => JSON.parse(row.content) as StoredQuestion).at(0);
}

/** The published road signs of the package's release on the device, in the order of their IDs. */
export function publishedRoadSigns(db: Database, packageId: string): StoredRoadSign[] {
  return contents(db, 'road_signs', packageId) as StoredRoadSign[];
}

/**
 * The published theory sections of the package's release on the device, in
 * the order of their IDs, optionally of one test area only.
 */
export function publishedTheorySections(
  db: Database,
  packageId: string,
  testArea?: string,
): StoredTheorySection[] {
  return contents(db, 'theory_sections', packageId, testArea) as StoredTheorySection[];
}

/**
 * The moments of the package's release on the device, in the order of their
 * IDs (SWR-APP-047). The app orders them for the book or the plan.
 */
export function publishedMoments(db: Database, packageId: string): StoredMoment[] {
  return contents(db, 'moments', packageId) as StoredMoment[];
}

/** The traffic situations of the package's release on the device, in the order of their IDs (SWR-APP-350). */
export function publishedSituations(db: Database, packageId: string): StoredSituation[] {
  return contents(db, 'situations', packageId) as StoredSituation[];
}

/**
 * The IDs of the moments that have a lesson in the package's release on the
 * device. In the pilot, the lessons come a few at a time.
 */
export function momentsWithLessons(db: Database, packageId: string): Set<string> {
  const rows = db.getAllSync<{ moment: string }>('SELECT moment FROM lessons WHERE package = ?', [
    packageId,
  ]);
  return new Set(rows.map((row) => row.moment));
}

/** The lesson of a moment in the package's release on the device, if it has one (SWR-APP-159). */
export function lessonOf(
  db: Database,
  packageId: string,
  momentId: string,
): StoredLesson | undefined {
  const rows = db.getAllSync<{ content: string }>(
    'SELECT content FROM lessons WHERE package = ? AND moment = ?',
    [packageId, momentId],
  );
  return rows.map((row) => JSON.parse(row.content) as StoredLesson).at(0);
}

/**
 * The items of one table, as the store wrote them from a parsed release. A
 * change of the release format reinstalls the release (installRelease), so
 * the stored JSON always has the shape of the current format.
 */
function contents(
  db: Database,
  table: 'questions' | 'road_signs' | 'theory_sections' | 'moments' | 'situations',
  packageId: string,
  testArea?: string,
): unknown[] {
  const rows =
    testArea === undefined
      ? db.getAllSync<{ content: string }>(
          `SELECT content FROM ${table} WHERE package = ? ORDER BY id`,
          [packageId],
        )
      : db.getAllSync<{ content: string }>(
          `SELECT content FROM ${table} WHERE package = ? AND test_area = ? ORDER BY id`,
          [packageId, testArea],
        );
  return rows.map((row): unknown => JSON.parse(row.content));
}
