// The coach's conversations as AI-coachen shows them (S45, D-180).
import { describe, expect, it } from '@jest/globals';
import type { CoachExchange, StoredQuestion, StoredRoadSign } from '@teoriproffs/local-store';

import { questionWithImage, questionWithTwoOptions } from '../test/questions';

import {
  choicesOf,
  conversationsOf,
  inChoice,
  matches,
  roadSignRule,
  type Conversation,
} from './conversations';

const statute = { name: 'Vägmärkesförordningen', number: '2007:90' };

function inFour(text: string) {
  return { sv: text, en: text, ar: text, so: text };
}

/** A road sign of the package with its image and its provision. */
function roadSign(id: string, image: string, section: string): StoredRoadSign {
  return {
    kind: 'road-sign',
    id,
    package: 'fixture',
    version: 1,
    publishedAt: '2026-12-10T08:00:00.000Z',
    sources: [{ ...statute, section }],
    code: id.toUpperCase(),
    category: 'prohibitory',
    name: inFour(`Märket ${id}`),
    meaning: inFour(`Vad ${id} betyder`),
    similar: [],
    image,
  };
}

const signs = [
  roadSign('c35', 'media/sign-c35.svg', '2 kap. 4 §'),
  roadSign('b4', 'media/sign-b4.svg', '2 kap. 3 §'),
];

/** A question that is not about a road sign: no picture of a sign, and no provision of one. */
const plain: StoredQuestion = {
  ...questionWithTwoOptions,
  id: 'fixture-plain',
  testArea: 'environment',
  sources: [{ name: 'Trafikförordningen', number: '1998:1276', section: '3 kap. 53 §' }],
};

function exchange(question: string, answer: string, askedAt: number): CoachExchange {
  return { question, answer, sources: [], preview: false, askedAt };
}

describe('the conversations about road signs', () => {
  it('TC-APP-195 counts the questions that show or cite a road sign of the package (SWR-APP-238)', () => {
    const aboutRoadSigns = roadSignRule(signs);
    const picture: StoredQuestion = {
      ...questionWithImage,
      media: { type: 'image', file: 'media/sign-c35.svg', neededToAnswer: true },
    };
    const option: StoredQuestion = {
      ...plain,
      options: [
        { id: 'a', correct: true, image: { file: 'media/sign-b4.svg', alt: inFour('B4') } },
        { id: 'b', correct: false, text: inFour('Inget märke') },
      ],
    };
    const cites: StoredQuestion = {
      ...plain,
      sources: [...plain.sources, { ...statute, section: '2 kap. 4 §' }],
    };
    const otherSection: StoredQuestion = {
      ...plain,
      sources: [{ ...statute, section: '4 kap. 2 §' }],
    };
    expect(aboutRoadSigns(picture)).toBe(true);
    expect(aboutRoadSigns(option)).toBe(true);
    expect(aboutRoadSigns(cites)).toBe(true);
    expect(aboutRoadSigns(plain)).toBe(false);
    expect(aboutRoadSigns(questionWithImage)).toBe(false);
    // The same regulation in a section that no road sign cites is no road sign.
    expect(aboutRoadSigns(otherSection)).toBe(false);
    // A package without road signs has no conversations about them.
    expect(roadSignRule([])(picture)).toBe(false);
  });
});

describe('the conversations of AI-coachen', () => {
  const morning = Date.UTC(2026, 11, 22, 9);
  const signQuestion: StoredQuestion = {
    ...questionWithImage,
    media: { type: 'image', file: 'media/sign-b4.svg', neededToAnswer: true },
  };
  const conversations = conversationsOf(
    [
      {
        questionId: plain.id,
        exchanges: [exchange('Får jag parkera här?', 'Nej, inte inom tio meter.', morning)],
      },
      { questionId: 'withdrawn', exchanges: [exchange('Och nu?', 'Ett svar.', morning)] },
      {
        questionId: signQuestion.id,
        exchanges: [
          exchange('Vad betyder märket?', 'Det är en huvudled.', morning - 60_000),
          exchange('Och vid nästa korsning?', 'Huvudleden fortsätter.', morning - 30_000),
        ],
      },
    ],
    [plain, signQuestion],
    signs,
  );

  it('keeps the conversations whose question is in the package, in the order of the store (SWR-APP-235)', () => {
    expect(
      conversations.map((one) => [one.question.id, one.lastAsked, one.aboutRoadSigns]),
    ).toEqual([
      [plain.id, morning, false],
      [signQuestion.id, morning - 30_000, true],
    ]);
  });

  it('TC-APP-193 searches the question, the learner’s questions and the answers, regardless of capitals (SWR-APP-236)', () => {
    const found = (search: string) =>
      conversations
        .filter((one: Conversation) => matches(one, search, 'sv'))
        .map((one) => one.question.id);
    expect(found('')).toEqual([plain.id, signQuestion.id]);
    expect(found('HUVUDLEDEN')).toEqual([signQuestion.id]);
    expect(found('  parkera ')).toEqual([plain.id]);
    expect(found('korsningen på bilden')).toEqual([signQuestion.id]);
    expect(found('övergångsställe')).toEqual([]);
  });

  it('TC-APP-194 offers all, road signs and the test areas with conversations in the package’s order (SWR-APP-237)', () => {
    const testAreas = [{ id: 'traffic-rules' }, { id: 'environment' }, { id: 'traffic-safety' }];
    const choices = choicesOf(conversations, testAreas);
    expect(choices).toEqual([
      { kind: 'all' },
      { kind: 'road-signs' },
      { kind: 'test-area', id: 'traffic-rules' },
      { kind: 'test-area', id: 'environment' },
    ]);
    expect(
      choices.map((choice) =>
        conversations.filter((one) => inChoice(one, choice)).map((one) => one.question.id),
      ),
    ).toEqual([[plain.id, signQuestion.id], [signQuestion.id], [signQuestion.id], [plain.id]]);
    // Without a conversation about road signs, only the page from Vägmärken keeps the choice.
    const others = conversations.filter((one) => !one.aboutRoadSigns);
    expect(choicesOf(others, testAreas)).toEqual([
      { kind: 'all' },
      { kind: 'test-area', id: 'environment' },
    ]);
    expect(choicesOf(others, testAreas, { kind: 'road-signs' })).toEqual([
      { kind: 'all' },
      { kind: 'road-signs' },
      { kind: 'test-area', id: 'environment' },
    ]);
  });
});
