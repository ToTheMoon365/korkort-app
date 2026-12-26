// The synthetic test package of the test plan, section 5. Every text file in
// content/ comes from here: change this file and run
// `pnpm --filter @teoriproffs/test-package generate`, never the files.
//
// The texts are synthetic. They cite a fictional statute, Testförordningen
// (2026:1), so that nobody mistakes them for real rules. Only the traffic
// situations, in traffic.ts, cite a real one.
import {
  againstOriginal,
  contentLanguages,
  formatSourceReference,
  originalLanguage,
  type ContentFileInput,
  type ContentLanguage,
} from '@teoriproffs/content-schema';
import { Document, isMap, isScalar, visit } from 'yaml';

import { trafficScenes, trafficStatute, trafficWordings } from './traffic.ts';

type Texts = Record<ContentLanguage, string>;
type Input<Kind extends ContentFileInput['kind']> = Extract<ContentFileInput, { kind: Kind }>;
type Source = Input<'question'>['sources'][number];

const testPackageId = 'test';

/** The numbers that the test plan, section 5, gives. */
export const shape = {
  testAreas: 3,
  questionsPerArea: 30,
  knowledgePointsPerArea: 15,
  roadSigns: 12,
  /**
   * The road signs in each road sign category, in order: signs 1 to 6, 7 to
   * 10, and 11 and 12. The last category has too few signs for practice to
   * take all three wrong choices from it.
   */
  roadSignsPerCategory: [6, 4, 2],
  theorySectionsPerArea: 2,
  /** Each moment teaches 5 knowledge points, so the 3 moments of a test area hold its 15. */
  momentsPerArea: 3,
} as const;

/** Files in content/ that the generator does not write, because they are binary. */
export const committedFiles: readonly string[] = ['media/test-video.mp4'];

const verifiedAt = '2026-12-01T12:00:00Z';
const verifier = { kind: 'agent', name: 'test-verifier', model: 'test-model' } as const;
const statute = { name: 'Testförordningen', number: '2026:1' };
const coursePlanSource = { name: 'Testkursplanen', number: '2026:2' };
const letters = ['A', 'B', 'C', 'D', 'E'];

/** Every file of the test package by its path in content/. */
export function testPackageFiles(): Map<string, string> {
  const files = new Map<string, string>([['package.yaml', toYaml(definition())]]);
  for (const area of range(shape.testAreas)) {
    for (const number of range(shape.questionsPerArea)) {
      const item = question(area, number);
      files.set(`questions/${item.id}.yaml`, toYaml(item));
    }
    for (const number of range(shape.theorySectionsPerArea)) {
      const item = theorySection(area, number);
      files.set(`theory/${item.id}.yaml`, toYaml(item));
    }
    for (const number of range(shape.momentsPerArea)) {
      const item = moment(area, number);
      files.set(`moments/${item.id}.yaml`, toYaml(item));
      const itsLesson = lesson(area, number);
      files.set(`lessons/${itsLesson.id}.yaml`, toYaml(itsLesson));
    }
  }
  const plan = coursePlan();
  files.set(`${plan.id}.yaml`, toYaml(plan));
  for (const number of range(shape.roadSigns)) {
    const item = roadSign(number);
    files.set(`road-signs/${item.id}.yaml`, toYaml(item));
    files.set(signFile(number), signSvg(number));
  }
  for (const item of situations()) files.set(`situations/${item.id}.yaml`, toYaml(item));
  for (const item of trafficProvisions()) files.set(`provisions/${item.id}.yaml`, toYaml(item));
  // The questions and theory sections cite chapters 1 to 3, and the road signs chapter 9.
  const sections = [
    ...range(shape.testAreas).flatMap((area) =>
      range(shape.knowledgePointsPerArea).map((point) => [area, point] as const),
    ),
    ...range(shape.roadSigns).map((number) => [9, number] as const),
  ];
  for (const [chapter, section] of sections) {
    const item = provision(chapter, section);
    files.set(`provisions/${item.id}.yaml`, toYaml(item));
  }
  return files;
}

/** The wording of one section of the fictional statute, which every release carries (SWR-CMS-004). */
function provision(chapter: number, section: number): Input<'provision'> {
  const reference = `${String(chapter)} kap. ${String(section)} §`;
  return {
    kind: 'provision',
    id: `testforordningen-${String(chapter)}-${String(section)}`,
    package: testPackageId,
    ...statute,
    section: reference,
    wording: `Detta är den påhittade lydelsen av ${reference} i Testförordningen (2026:1). Den finns bara för att testa appen.`,
    source: 'https://example.com/testforordningen-2026-1',
    retrieved: '2026-12-01',
  };
}

/** The provisions that decide the order of the traffic situations. */
function trafficProvisions(): Input<'provision'>[] {
  return [...trafficWordings].map(([section, wording]) => ({
    kind: 'provision',
    id: `test-trafikforordningen-${section
      .replaceAll(/[^0-9 ]/g, '')
      .trim()
      .split(/ +/)
      .join('-')}`,
    package: testPackageId,
    ...trafficStatute,
    section,
    wording,
    source: 'https://data.riksdagen.se/dokument/sfs-1998-1276.text',
    retrieved: '2026-12-10',
  }));
}

/** The traffic situations (SWR-CMS-067), each on a knowledge point of the first test area. */
function situations(): Input<'situation'>[] {
  return trafficScenes.map((scene, index) => ({
    kind: 'situation',
    id: `test-situation-${String(index + 1)}`,
    package: testPackageId,
    version: 1,
    state: 'approved',
    knowledgePoint: `kp-1-${pad(index + 1)}`,
    task: 'order',
    ...scene,
    origin: { work: 'original', ai: false },
    verifications: verifications(scene.sources),
  }));
}

/**
 * The free tier (SWR-CMS-038), drawn at random with the two road sign
 * questions in it: question 2 of test area 2, with sign options, is a
 * practice question, and question 1, whose sign is needed to answer, is in
 * the exam. The exam takes each knowledge point once and has the numbers of
 * the car B free exam (SYS-176), with 4, 3 and 3 questions from the three
 * test areas. The tests that change questions 1 to 10 of test area 1 leave
 * the free tier alone.
 */
const freeTier = {
  practiceQuestions: ['test-q-1-18', 'test-q-2-02', 'test-q-2-13', 'test-q-2-15', 'test-q-3-15'],
  examQuestions: [
    'test-q-1-12',
    'test-q-1-22',
    'test-q-1-23',
    'test-q-1-25',
    'test-q-2-01',
    'test-q-2-06',
    'test-q-2-22',
    'test-q-3-04',
    'test-q-3-05',
    'test-q-3-16',
  ],
  examFormat: {
    questions: 10,
    scored: 10,
    passMark: 8,
    timeLimitMinutes: 7,
    extendedTimeLimitsMinutes: [11, 13],
    questionsPerTestArea: { 'area-1': 4, 'area-2': 3, 'area-3': 3 },
  },
} satisfies NonNullable<Input<'package'>['freeTier']>;

function definition(): Input<'package'> {
  const areas = range(shape.testAreas).map((area) => ({ id: areaId(area), name: areaName(area) }));
  // The last category has no moment that teaches its signs, as a package may have (SWR-CMS-064).
  const categories = range(shape.roadSignsPerCategory.length).map((category) => ({
    id: categoryId(category),
    name: categoryName(category),
    about: categoryAbout(category),
    ...(category < shape.roadSignsPerCategory.length && {
      moment: `test-moment-1-${String(category)}`,
    }),
    sign: signId(range(shape.roadSigns).find((number) => signCategory(number) === category) ?? 0),
  }));
  return {
    kind: 'package',
    id: testPackageId,
    country: 'SE',
    licenceCategory: 'B',
    contentLanguages: [...contentLanguages],
    testAreas: areas,
    roadSignCategories: categories,
    examFormat: {
      questions: 12,
      scored: 10,
      passMark: 8,
      timeLimitMinutes: 10,
      extendedTimeLimitsMinutes: [15, 18],
      questionsPerTestArea: Object.fromEntries(areas.map(({ id }) => [id, 4])),
    },
    // A made-up record, as for the provisions: the test format follows no authority.
    examFormatCheck: {
      checkedOn: '2026-12-01',
      sources: ['https://example.com/test-exam-format'],
    },
    freeTier,
  };
}

/**
 * Question `number` of test area `area`. Two questions share each knowledge
 * point. Most questions have 3 or 4 options, and some 2 or 5. In test area 2,
 * question 1 has an image that is needed to answer and question 2 has image
 * options. Question 30 of test area 3 has the video.
 */
function question(area: number, number: number): Input<'question'> {
  const point = Math.ceil(number / 2);
  const rule = `${String(area)}.${String(point)}`;
  const source = { ...statute, section: `${String(area)} kap. ${String(point)} §` };
  const count = optionCount(number);
  const correct = (number - 1) % count;
  const imageOptions = area === 2 && number === 2;
  const options = letters
    .slice(0, count)
    .map((letter, index) =>
      answerOption(letter, index === correct, rule, imageOptions ? index + 2 : undefined),
    );
  return {
    kind: 'question',
    id: `test-q-${String(area)}-${pad(number)}`,
    package: testPackageId,
    version: 1,
    state: 'approved',
    testArea: areaId(area),
    knowledgePoint: `kp-${String(area)}-${pad(point)}`,
    text: {
      sv: `Testfråga ${String(number)} i testområde ${String(area)}: vilket svar är rätt?`,
      en: `Test question ${String(number)} in test area ${String(area)}: which answer is correct?`,
      ar: `سؤال الاختبار ${String(number)} في مجال الاختبار ${String(area)}: ما الإجابة الصحيحة؟`,
      so: `Su'aasha tijaabada ${String(number)} ee qaybta tijaabada ${String(area)}: jawaabtee ayaa sax ah?`,
    },
    ...media(area, number),
    options,
    sources: [source],
    origin: { work: 'original', ai: false },
    verifications: verifications([source]),
  };
}

function optionCount(number: number): number {
  if (number % 10 === 0) return 5;
  if (number % 10 === 5) return 2;
  return number % 2 === 1 ? 3 : 4;
}

function media(area: number, number: number): Pick<Input<'question'>, 'media'> {
  if (area === 2 && number === 1) {
    return { media: { type: 'image', file: signFile(1), neededToAnswer: true, alt: signName(1) } };
  }
  if (area === 3 && number === 30) {
    const alt: Texts = {
      sv: 'En kort testfilm i blått',
      en: 'A short blue test video',
      ar: 'فيديو اختبار قصير باللون الأزرق',
      so: 'Muuqaal tijaabo ah oo gaaban oo buluug ah',
    };
    return { media: { type: 'video', file: committedFiles[0] ?? '', neededToAnswer: false, alt } };
  }
  return {};
}

function answerOption(letter: string, correct: boolean, rule: string, sign?: number) {
  const explanation: Texts = correct
    ? {
        sv: `Svar ${letter} är rätt enligt testregel ${rule}.`,
        en: `Answer ${letter} is correct under test rule ${rule}.`,
        ar: `الإجابة ${letter} صحيحة وفق قاعدة الاختبار ${rule}.`,
        so: `Jawaabta ${letter} waa sax sida uu dhigayo xeerka tijaabada ${rule}.`,
      }
    : {
        sv: `Svar ${letter} är fel enligt testregel ${rule}.`,
        en: `Answer ${letter} is wrong under test rule ${rule}.`,
        ar: `الإجابة ${letter} خاطئة وفق قاعدة الاختبار ${rule}.`,
        so: `Jawaabta ${letter} waa khalad sida uu dhigayo xeerka tijaabada ${rule}.`,
      };
  const id = letter.toLowerCase();
  const flag = correct ? { correct: true } : {};
  if (sign !== undefined) {
    return { id, ...flag, image: { file: signFile(sign), alt: signName(sign) }, explanation };
  }
  const text: Texts = {
    sv: `Svar ${letter}`,
    en: `Answer ${letter}`,
    ar: `الإجابة ${letter}`,
    so: `Jawaabta ${letter}`,
  };
  return { id, ...flag, text, explanation };
}

/** The signs that a learner easily takes a sign for: two of its own category, and one of another (SWR-CMS-062). */
const similarSigns: Readonly<Record<number, readonly number[]>> = { 1: [2, 3], 7: [11] };

function roadSign(number: number): Input<'road-sign'> {
  const source = { ...statute, section: `9 kap. ${String(number)} §` };
  const similar = similarSigns[number]?.map(signId);
  return {
    kind: 'road-sign',
    id: signId(number),
    package: testPackageId,
    version: 1,
    state: 'approved',
    code: `Z${String(number)}`,
    category: categoryId(signCategory(number)),
    name: signName(number),
    meaning: signMeaning(number),
    image: signFile(number),
    ...(similar && { similar }),
    sources: [source],
    origin: { work: 'free-source', source: 'Testkällan: fria testmärken', ai: false },
    verifications: verifications([source]),
  };
}

/** Section 1 of each test area covers its test rules 1 to 8, and section 2 the rules 9 to 15. */
function theorySection(area: number, number: number): Input<'theory-section'> {
  const a = String(area);
  const n = String(number);
  const first = `${a}.${number === 1 ? '1' : '9'}`;
  const last = `${a}.${number === 1 ? '8' : String(shape.knowledgePointsPerArea)}`;
  const source = { ...statute, section: `${a} kap. 1 §` };
  return {
    kind: 'theory-section',
    id: `test-theory-${a}-${n}`,
    package: testPackageId,
    version: 1,
    state: 'approved',
    testArea: areaId(area),
    title: {
      sv: `Teori ${n} i testområde ${a}`,
      en: `Theory ${n} in test area ${a}`,
      ar: `النظرية ${n} في مجال الاختبار ${a}`,
      so: `Aragtida ${n} ee qaybta tijaabada ${a}`,
    },
    text: {
      sv: `Det här avsnittet förklarar testreglerna ${first} till ${last}.`,
      en: `This section explains test rules ${first} to ${last}.`,
      ar: `يشرح هذا القسم قواعد الاختبار من ${first} إلى ${last}.`,
      so: `Qaybtan waxay sharraxaysaa xeerarka tijaabada ${first} ilaa ${last}.`,
    },
    sources: [source],
    origin: { work: 'original', ai: false },
    verifications: verifications([source]),
  };
}

/**
 * Moment `number` of test area `area`, with 5 of the area's knowledge points
 * and one goal of the course plan, numbered like the area's moments. Moment 1
 * of test area 1 also covers the goal that is a dash. The plan takes the first
 * moment of each test area, then the second of each, and so on.
 */
function moment(area: number, number: number): Input<'moment'> {
  const a = String(area);
  const n = String(number);
  const first = (number - 1) * 5 + 1;
  const source = { ...statute, section: `${a} kap. ${String(first)} §` };
  return {
    kind: 'moment',
    id: `test-moment-${a}-${n}`,
    package: testPackageId,
    version: 1,
    state: 'approved',
    testArea: areaId(area),
    name: {
      sv: `Testmoment ${n} i testområde ${a}`,
      en: `Test moment ${n} in test area ${a}`,
      ar: `لحظة الاختبار ${n} في مجال الاختبار ${a}`,
      so: `Qaybta-hoosaadka tijaabada ${n} ee qaybta tijaabada ${a}`,
    },
    book: number,
    plan: (number - 1) * shape.testAreas + area,
    knowledgePoints: range(5).map((offset) => `kp-${a}-${pad(first + offset - 1)}`),
    goals: [`${a}-2-${n}`, ...(area === 1 && number === 1 ? ['1-3-1'] : [])],
    sources: [source],
    origin: { work: 'original', ai: false },
    verifications: verifications([source]),
  };
}

/**
 * The lesson of moment `number` of test area `area` (SWR-CMS-010): two
 * paragraphs that cite the moment's first section, with a scene between them,
 * and a check of three questions with three options each (SWR-CMS-058). The
 * lesson of moment 1 of each test area has a picture too.
 */
function lesson(area: number, number: number): Input<'lesson'> {
  const a = String(area);
  const n = String(number);
  const source = { ...statute, section: `${a} kap. ${String((number - 1) * 5 + 1)} §` };
  const texts = (sv: string, en: string): Texts => ({
    sv,
    en,
    ar: `${en} (بالعربية)`,
    so: `${en} (af Soomaali)`,
  });
  const check = range(3).map((place) => {
    const p = String(place);
    return {
      id: `test-check-${a}-${n}-${p}`,
      text: texts(
        `Kontrollfråga ${p} om testmoment ${n}?`,
        `Check question ${p} on test moment ${n}?`,
      ),
      options: ['a', 'b', 'c'].map((id) => ({
        id,
        text: texts(`Svar ${id}`, `Answer ${id}`),
        correct: id === letters[place - 1]?.toLowerCase(),
      })),
      explanation: texts(`Svaret står i ${source.section}.`, `The answer is in ${source.section}.`),
      sources: [source],
    };
  });
  return {
    kind: 'lesson',
    id: `test-lesson-${a}-${n}`,
    package: testPackageId,
    version: 1,
    state: 'approved',
    moment: `test-moment-${a}-${n}`,
    title: texts(`Lektionen om testmoment ${n}`, `The lesson on test moment ${n}`),
    blocks: [
      {
        type: 'paragraph',
        text: texts(
          `Det första stycket om testmoment ${n}.`,
          `The first paragraph on test moment ${n}.`,
        ),
        sources: [source],
      },
      {
        type: 'scene',
        scene: 'crossroads',
        alt: texts('En korsning sedd ovanifrån.', 'A crossroads seen from above.'),
      },
      ...(number === 1
        ? [
            {
              type: 'picture' as const,
              file: signFile(1),
              alt: texts('Testskylt 1.', 'Test sign 1.'),
            },
          ]
        : []),
      {
        type: 'paragraph',
        text: texts(
          `Det andra stycket om testmoment ${n}.`,
          `The second paragraph on test moment ${n}.`,
        ),
        sources: [source],
      },
    ],
    check,
    sources: [source],
    origin: { work: 'original', ai: false },
    verifications: verifications([source]),
  };
}

/**
 * The fictional course plan of the test package (SWR-CMS-056): one goal for
 * each moment, in section 2 of the test area's chapter, and one goal that is a
 * dash of section 3.
 */
function coursePlan(): Input<'course-plan'> {
  const goals = range(shape.testAreas).flatMap((area) =>
    range(shape.momentsPerArea).map((number) => ({
      id: `${String(area)}-2-${String(number)}`,
      section: `${String(area)} kap. 2 §`,
      point: number,
      wording: `redogör för testmål ${String(number)} i testområde ${String(area)}`,
    })),
  );
  return {
    kind: 'course-plan',
    id: 'test-course-plan',
    package: testPackageId,
    ...coursePlanSource,
    source: 'https://example.com/testkursplanen-2026-2',
    retrieved: '2026-12-01',
    goals: [
      ...goals,
      {
        id: '1-3-1',
        section: '1 kap. 3 §',
        dash: 1,
        wording: 'bedömer sin förmåga i testområde 1',
      },
    ],
  };
}

/** Passed records for every language version: against the provision, and for translations also against the Swedish original. */
function verifications(sources: Source[]): Input<'question'>['verifications'] {
  return contentLanguages.flatMap((language) => {
    const against = sources.map((source) => formatSourceReference(source));
    if (language !== originalLanguage) against.unshift(againstOriginal);
    return against.map((what) => ({
      version: 1,
      language,
      against: what,
      result: 'passed' as const,
      verifier,
      at: verifiedAt,
    }));
  });
}

function areaId(area: number): string {
  return `area-${String(area)}`;
}

function areaName(area: number): Texts {
  const a = String(area);
  return {
    sv: `Testområde ${a}`,
    en: `Test area ${a}`,
    ar: `مجال الاختبار ${a}`,
    so: `Qaybta tijaabada ${a}`,
  };
}

function signName(number: number): Texts {
  const code = `Z${String(number)}`;
  return {
    sv: `Testmärke ${code}`,
    en: `Test sign ${code}`,
    ar: `علامة الاختبار ${code}`,
    so: `Calaamadda tijaabada ${code}`,
  };
}

function signMeaning(number: number): Texts {
  const code = `Z${String(number)}`;
  const rule = `9.${String(number)}`;
  return {
    sv: `Testmärke ${code} visar testregel ${rule}.`,
    en: `Test sign ${code} shows test rule ${rule}.`,
    ar: `علامة الاختبار ${code} تبين قاعدة الاختبار ${rule}.`,
    so: `Calaamadda tijaabada ${code} waxay muujisaa xeerka tijaabada ${rule}.`,
  };
}

/** The road sign category of sign `number`, as shape.roadSignsPerCategory gives it. */
function signCategory(number: number): number {
  let last = 0;
  for (const [index, count] of shape.roadSignsPerCategory.entries()) {
    last += count;
    if (number <= last) return index + 1;
  }
  throw new Error(`Test sign ${String(number)} is in no road sign category.`);
}

function categoryId(category: number): string {
  return `sign-category-${String(category)}`;
}

function categoryName(category: number): Texts {
  const c = String(category);
  return {
    sv: `Testkategori ${c}`,
    en: `Test category ${c}`,
    ar: `فئة الاختبار ${c}`,
    so: `Kooxda tijaabada ${c}`,
  };
}

function categoryAbout(category: number): Texts {
  const c = String(category);
  return {
    sv: `Testmärkena i testkategori ${c} har en gul triangel med röd kant.`,
    en: `The test signs in test category ${c} have a yellow triangle with a red border.`,
    ar: `علامات الاختبار في فئة الاختبار ${c} لها مثلث أصفر بحافة حمراء.`,
    so: `Calaamadaha tijaabada ee kooxda tijaabada ${c} waxay leeyihiin saddex-xagal jaale ah oo gees cas leh.`,
  };
}

function signId(number: number): string {
  return `test-sign-${pad(number)}`;
}

function signFile(number: number): string {
  return `media/sign-z${String(number)}.svg`;
}

/** A yellow warning triangle with a red border and the sign's code: clearly a test sign. */
function signSvg(number: number): string {
  const code = `Z${String(number)}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Test sign ${code}">`,
    '  <polygon points="50,6 95,90 5,90" fill="#ffd200" stroke="#c8102e" stroke-width="7" stroke-linejoin="round"/>',
    `  <text x="50" y="78" font-family="sans-serif" font-size="24" text-anchor="middle">${code}</text>`,
    '</svg>',
    '',
  ].join('\n');
}

const header =
  ' Generated by packages/test-package/src/content.ts. Change the generator, not this file.';

/** YAML in block style, with the verifiers and lists of plain values on one line each. */
function toYaml(value: ContentFileInput): string {
  const document = new Document(value, { aliasDuplicateObjects: false });
  document.commentBefore = header;
  visit(document, {
    Pair(_, pair) {
      if (isScalar(pair.key) && pair.key.value === 'verifier' && isMap(pair.value)) {
        pair.value.flow = true;
      }
    },
    Seq(_, sequence) {
      if (sequence.items.every((item) => isScalar(item))) sequence.flow = true;
    },
  });
  return document.toString({ lineWidth: 0 });
}

function range(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

function pad(number: number): string {
  return String(number).padStart(2, '0');
}
