// The synthetic test package of the test plan, section 5, for the tests of
// every subsystem. It is never shipped.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import {
  formatProblem,
  type ContentPackage,
  type ContentProblem,
  type CoursePlan,
  type Lesson,
  type Moment,
  type Provision,
  type Question,
  type RoadSign,
  type Situation,
  type TheorySection,
} from '@teoriproffs/content-schema';
import { readContentFile } from '@teoriproffs/content-schema/files';

/** The folder with the files of the test package, laid out as a content folder. */
export const testPackageFolder = path.join(import.meta.dirname, '..', 'content');

export interface TestPackage {
  definition: ContentPackage;
  questions: Question[];
  roadSigns: RoadSign[];
  theorySections: TheorySection[];
  moments: Moment[];
  lessons: Lesson[];
  situations: Situation[];
  provisions: Provision[];
  coursePlan: CoursePlan;
}

/** Reads and checks every content file of the test package, and throws with every problem if one fails. */
export function loadTestPackage(folder: string = testPackageFolder): TestPackage {
  const problems: ContentProblem[] = [];
  const questions: Question[] = [];
  const roadSigns: RoadSign[] = [];
  const theorySections: TheorySection[] = [];
  const moments: Moment[] = [];
  const lessons: Lesson[] = [];
  const situations: Situation[] = [];
  const provisions: Provision[] = [];
  let definition: ContentPackage | undefined;
  let coursePlan: CoursePlan | undefined;

  const files = listFiles(folder).filter((name) => name.endsWith('.yaml'));
  for (const file of files) {
    const result = readContentFile(file, readFileSync(path.join(folder, file), 'utf8'));
    problems.push(...result.problems);
    const { content } = result;
    if (content === undefined) continue;
    switch (content.kind) {
      case 'package':
        definition = content;
        break;
      case 'question':
        questions.push(content);
        break;
      case 'road-sign':
        roadSigns.push(content);
        break;
      case 'theory-section':
        theorySections.push(content);
        break;
      case 'moment':
        moments.push(content);
        break;
      case 'lesson':
        lessons.push(content);
        break;
      case 'situation':
        situations.push(content);
        break;
      case 'provision':
        provisions.push(content);
        break;
      case 'course-plan':
        coursePlan = content;
        break;
    }
  }

  if (definition === undefined || coursePlan === undefined || problems.length > 0) {
    const missing = [
      ...(files.includes('package.yaml') ? [] : ['package.yaml is missing']),
      ...(coursePlan === undefined ? ['the course plan is missing'] : []),
    ];
    const lines = [...missing, ...problems.map(formatProblem)];
    throw new Error(`The test package fails the content checks:\n${lines.join('\n')}`);
  }
  return {
    definition,
    questions,
    roadSigns,
    theorySections,
    moments,
    lessons,
    situations,
    provisions,
    coursePlan,
  };
}

/** Every file below `folder` as a relative path with forward slashes, in a stable order. */
export function listFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => statSync(path.join(folder, file)).isFile())
    .map((file) => file.split(path.sep).join('/'))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
