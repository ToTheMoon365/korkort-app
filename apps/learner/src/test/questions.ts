// Questions written for the component tests, so that a test states exactly
// what it renders. The flow tests use the test package instead.
import type { Provision } from '@kortklar/content-schema';
import type { StoredAnswer, StoredQuestion } from '@kortklar/local-store';

const published = '2026-12-10T08:00:00.000Z';

function inFour(sv: string, en: string, ar: string, so: string) {
  return { sv, en, ar, so };
}

/** A question with an image that is needed to answer, four options and two sources. */
export const questionWithImage: StoredQuestion = {
  kind: 'question',
  id: 'fixture-q-1',
  package: 'fixture',
  version: 2,
  publishedAt: published,
  testArea: 'traffic-rules',
  knowledgePoint: 'right-hand-rule',
  text: inFour(
    'Vem ska släppa fram vem i korsningen på bilden?',
    'Who must give way to whom at the junction in the image?',
    'من يجب أن يفسح الطريق لمن عند التقاطع في الصورة؟',
    'Yaa u banneeya yaa isgoyska sawirka ku jira?',
  ),
  media: {
    type: 'image',
    file: 'media/junction.svg',
    neededToAnswer: true,
    alt: inFour(
      'En korsning utan vägmärken. En bil kommer från höger.',
      'A junction without signs. A car comes from the right.',
      'تقاطع بلا إشارات. سيارة تأتي من اليمين.',
      'Isgoys aan calaamado lahayn. Baabuur ayaa ka imanaya midig.',
    ),
  },
  options: [
    {
      id: 'a',
      correct: false,
      text: inFour(
        'Bilen från höger',
        'The car from the right',
        'السيارة من اليمين',
        'Baabuurka midigta',
      ),
      explanation: inFour(
        'Fel. Du ska släppa fram den som kommer från höger.',
        'Incorrect. You must give way to the one coming from the right.',
        'خطأ. يجب أن تفسح الطريق لمن يأتي من اليمين.',
        'Khalad. Waa inaad u banneysaa kan midigta ka imanaya.',
      ),
    },
    {
      id: 'b',
      correct: true,
      text: inFour('Du', 'You', 'أنت', 'Adiga'),
      explanation: inFour(
        'Rätt. Den som har den andra till höger har väjningsplikt.',
        'Correct. Whoever has the other on their right must give way.',
        'صحيح. من يكون الآخر على يمينه عليه واجب إفساح الطريق.',
        'Sax. Qofka kan kale midigta kaga jiro ayaa waajib ku ah inuu u banneeyo.',
      ),
    },
    {
      id: 'c',
      correct: false,
      text: inFour(
        'Den som kör fortast',
        'Whoever drives fastest',
        'من يقود أسرع',
        'Kan ugu dhaqsaha badan',
      ),
      explanation: inFour('Fel.', 'Incorrect.', 'خطأ.', 'Khalad.'),
    },
    {
      id: 'd',
      correct: false,
      text: inFour('Ingen', 'Nobody', 'لا أحد', 'Midna'),
      explanation: inFour('Fel.', 'Incorrect.', 'خطأ.', 'Khalad.'),
    },
  ],
  sources: [
    { name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 18 §' },
    { name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 22 §' },
  ],
};

/** A question without an image and with two options. */
export const questionWithTwoOptions: StoredQuestion = {
  kind: 'question',
  id: 'fixture-q-2',
  package: 'fixture',
  version: 1,
  publishedAt: published,
  testArea: 'traffic-safety',
  knowledgePoint: 'following-distance',
  text: inFour(
    'Ska du hålla ett längre avstånd när det regnar?',
    'Should you keep a longer distance when it rains?',
    'هل يجب أن تترك مسافة أطول عندما تمطر؟',
    'Ma inaad dheereysaa masaafada marka roobku da’ayo?',
  ),
  options: [
    {
      id: 'a',
      correct: true,
      text: inFour('Ja', 'Yes', 'نعم', 'Haa'),
      explanation: inFour('Rätt.', 'Correct.', 'صحيح.', 'Sax.'),
    },
    {
      id: 'b',
      correct: false,
      text: inFour('Nej', 'No', 'لا', 'Maya'),
      explanation: inFour('Fel.', 'Incorrect.', 'خطأ.', 'Khalad.'),
    },
  ],
  sources: [{ name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 14 §' }],
};

/** A question whose options are images, as in name-to-sign questions. */
export const questionWithImageOptions: StoredQuestion = {
  ...questionWithTwoOptions,
  id: 'fixture-q-3',
  text: inFour(
    'Vilket märke betyder stopplikt?',
    'Which sign means a duty to stop?',
    'أي إشارة تعني واجب التوقف؟',
    'Calaamaddee macnaheedu yahay waajibka joogsiga?',
  ),
  options: [
    {
      id: 'a',
      correct: true,
      image: { file: 'media/stop.svg', alt: inFour('Stopp', 'Stop', 'قف', 'Joogso') },
      explanation: inFour('Rätt.', 'Correct.', 'صحيح.', 'Sax.'),
    },
    {
      id: 'b',
      correct: false,
      image: {
        file: 'media/give-way.svg',
        alt: inFour('Väjningsplikt', 'Give way', 'أفسح الطريق', 'Mudnaanta sii'),
      },
      explanation: inFour('Fel.', 'Incorrect.', 'خطأ.', 'Khalad.'),
    },
  ],
};

/** A question with a video, which the app does not play yet (SWR-APP-052). */
export const questionWithVideo: StoredQuestion = {
  ...questionWithTwoOptions,
  id: 'fixture-q-4',
  media: {
    type: 'video',
    file: 'media/overtaking.mp4',
    neededToAnswer: false,
    alt: inFour(
      'En bil kör om en lastbil.',
      'A car overtakes a lorry.',
      'سيارة تتجاوز شاحنة.',
      'Baabuur ayaa dhaafaya gaari xamuul.',
    ),
  },
};

/** The SVG text of the fixture images, as the build would carry them (ADR-011). */
export const fixtureImages: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  fixture: {
    'media/junction.svg':
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100" fill="#ddd"/></svg>',
    'media/stop.svg':
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="#c8102e"/></svg>',
    'media/give-way.svg':
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><polygon points="5,10 95,10 50,90" fill="#ffd200"/></svg>',
  },
};

/** The wording of the provisions that the fixture questions cite. */
export const fixtureProvisions: Provision[] = ['18', '22', '14'].map((section) => ({
  kind: 'provision',
  id: `trafikforordningen-3-${section}`,
  package: 'fixture',
  name: 'Trafikförordningen',
  number: '1998:1276',
  section: `3 kap. ${section} §`,
  wording: `Lydelsen av 3 kap. ${section} §.`,
  source: 'https://data.riksdagen.se/dokument/sfs-1998-1276',
  retrieved: '2026-12-08',
}));

/** A stored answer to a fixture question. */
export function answerTo(question: StoredQuestion, optionId: string): StoredAnswer {
  return {
    id: '019b0000-0000-7000-8000-000000000000',
    package: question.package,
    questionId: question.id,
    questionVersion: question.version,
    release: 1,
    answer: optionId,
    correct: question.options.find((option) => option.id === optionId)?.correct ?? false,
    sessionId: 'session',
    answeredAt: Date.UTC(2026, 11, 10, 9),
  };
}
