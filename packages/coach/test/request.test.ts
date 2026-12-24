import { contentLanguages, type ContentRelease } from '@teoriproffs/content-schema';
import { describe, expect, it } from 'vitest';

import {
  coachInstructions,
  modelRequest,
  pilotModel,
  removedDetail,
  type CoachQuestion,
  type CoachTurn,
} from '../src/index.ts';

import { testRelease } from './releases.ts';

const release = testRelease();

function questionOf(id: string, from: ContentRelease = release) {
  const question = from.questions.find((each) => each.id === id);
  if (question === undefined) throw new Error(`The test release has no ${id}.`);
  return question;
}

function coachQuestion(changes: Partial<CoachQuestion> = {}): CoachQuestion {
  return {
    packageId: 'test',
    release: 1,
    questionId: 'test-q-1-01',
    language: 'en',
    text: 'What about C?',
    ...changes,
  };
}

function wordingOf(provisionId: string): string {
  const provision = release.provisions.find(({ id }) => id === provisionId);
  if (provision === undefined) throw new Error(`The test release has no ${provisionId}.`);
  return provision.wording;
}

function document(title: string, text: string) {
  return {
    type: 'document',
    source: { type: 'text', media_type: 'text/plain', data: text },
    title,
    citations: { enabled: true },
  };
}

const cachePoint = { type: 'ephemeral' };

const twoEarlierTurns: CoachTurn[] = [
  { question: 'Why is A right?', answer: 'Because of test rule 1.1.' },
  { question: 'And B?', answer: 'B breaks test rule 1.1.' },
];

describe('the model request (SWR-AI-002)', () => {
  it('TC-AI-002 holds only the instructions, the question, its explanations, its provisions and the earlier turns', () => {
    const { params, documents } = modelRequest(
      pilotModel,
      release,
      questionOf('test-q-1-01'),
      coachQuestion(),
      twoEarlierTurns,
    );

    expect(params).toEqual({
      model: 'eu.anthropic.claude-haiku-5-5',
      max_tokens: 1024,
      stream: true,
      system: [
        { type: 'text', text: coachInstructions(release.package, 'en'), cache_control: cachePoint },
      ],
      messages: [
        {
          role: 'user',
          content: [
            document('Explanation of option a', 'Answer A is correct under test rule 1.1.'),
            document('Explanation of option b', 'Answer B is wrong under test rule 1.1.'),
            document('Explanation of option c', 'Answer C is wrong under test rule 1.1.'),
            document('Testförordningen (2026:1) 1 kap. 1 §', wordingOf('testforordningen-1-1')),
            {
              type: 'text',
              text: [
                'Practice question: Test question 1 in test area 1: which answer is correct?',
                'Answer options:',
                'a) Answer A (correct)',
                'b) Answer B',
                'c) Answer C',
              ].join('\n'),
              cache_control: cachePoint,
            },
            { type: 'text', text: 'Why is A right?' },
          ],
        },
        { role: 'assistant', content: 'Because of test rule 1.1.' },
        { role: 'user', content: 'And B?' },
        { role: 'assistant', content: 'B breaks test rule 1.1.' },
        { role: 'user', content: 'What about C?' },
      ],
      thinking: { type: 'disabled' },
    });
    expect(documents).toEqual([
      { kind: 'explanation', optionId: 'a' },
      { kind: 'explanation', optionId: 'b' },
      { kind: 'explanation', optionId: 'c' },
      { kind: 'provision', provisionId: 'testforordningen-1-1' },
    ]);
  });

  it('starts every turn of a conversation with the same blocks, so that they stay cached', () => {
    const question = questionOf('test-q-1-01');
    const first = modelRequest(pilotModel, release, question, coachQuestion(), []);
    const third = modelRequest(pilotModel, release, question, coachQuestion(), twoEarlierTurns);
    const blocks = (request: typeof first) => {
      const [message] = request.params.messages;
      return Array.isArray(message?.content) ? message.content.slice(0, -1) : [];
    };
    expect(blocks(third)).toEqual(blocks(first));
    expect(third.params.system).toEqual(first.params.system);
  });

  it('gives the question and the explanations in the content language, and the provision in its own wording', () => {
    const { params } = modelRequest(
      pilotModel,
      release,
      questionOf('test-q-1-01'),
      coachQuestion({ language: 'ar', text: 'لماذا؟' }),
      [],
    );
    expect(params.messages[0]?.content).toEqual([
      document('Explanation of option a', 'الإجابة A صحيحة وفق قاعدة الاختبار 1.1.'),
      document('Explanation of option b', 'الإجابة B خاطئة وفق قاعدة الاختبار 1.1.'),
      document('Explanation of option c', 'الإجابة C خاطئة وفق قاعدة الاختبار 1.1.'),
      document('Testförordningen (2026:1) 1 kap. 1 §', wordingOf('testforordningen-1-1')),
      {
        type: 'text',
        text: [
          'Practice question: سؤال الاختبار 1 في مجال الاختبار 1: ما الإجابة الصحيحة؟',
          'Answer options:',
          'a) الإجابة A (correct)',
          'b) الإجابة B',
          'c) الإجابة C',
        ].join('\n'),
        cache_control: cachePoint,
      },
      { type: 'text', text: 'لماذا؟' },
    ]);
  });

  it('describes pictures by their text alternatives', () => {
    const withPicture = modelRequest(
      pilotModel,
      release,
      questionOf('test-q-2-01'),
      coachQuestion({ questionId: 'test-q-2-01' }),
      [],
    );
    expect(JSON.stringify(withPicture.params.messages)).toContain('Picture: Test sign Z1');

    const pictureOptions = modelRequest(
      pilotModel,
      release,
      questionOf('test-q-2-02'),
      coachQuestion({ questionId: 'test-q-2-02' }),
      [],
    );
    expect(JSON.stringify(pictureOptions.params.messages)).toContain(
      'a) Picture: Test sign Z2\\nb) Picture: Test sign Z3 (correct)',
    );
  });

  it('sends each cited provision once, and refuses a release without the wording of one', () => {
    const question = questionOf('test-q-1-01');
    const secondProvision = { name: 'Testförordningen', number: '2026:1', section: '1 kap. 2 §' };
    const citedTwice = {
      ...question,
      sources: [...question.sources, secondProvision, ...question.sources],
    };
    const { documents } = modelRequest(pilotModel, release, citedTwice, coachQuestion(), []);
    expect(documents.filter(({ kind }) => kind === 'provision')).toEqual([
      { kind: 'provision', provisionId: 'testforordningen-1-1' },
      { kind: 'provision', provisionId: 'testforordningen-1-2' },
    ]);

    const withoutWording = { ...release, provisions: [] };
    expect(() => modelRequest(pilotModel, withoutWording, question, coachQuestion(), [])).toThrow(
      'Release 1 of test has no wording for Testförordningen (2026:1) 1 kap. 1 §, which test-q-1-01 cites.',
    );
  });

  it('removes contact details from every text of the learner (SWR-AI-023)', () => {
    const { params } = modelRequest(
      pilotModel,
      release,
      questionOf('test-q-1-01'),
      coachQuestion({ text: 'Ring mig på 070-123 45 67.' }),
      [{ question: 'Svara till anna@example.se', answer: 'Jag svarar här.' }],
    );
    const sent = JSON.stringify(params);
    expect(sent).not.toContain('anna@example.se');
    expect(sent).not.toContain('070-123 45 67');
    expect(params.messages.at(-1)).toEqual({
      role: 'user',
      content: `Ring mig på ${removedDetail}.`,
    });
  });

  it('switches on adaptive thinking with its effort when the settings ask for it', () => {
    const { params } = modelRequest(
      { ...pilotModel, thinking: { type: 'adaptive', effort: 'low' } },
      release,
      questionOf('test-q-1-01'),
      coachQuestion(),
      [],
    );
    expect(params.thinking).toEqual({ type: 'adaptive' });
    expect(params.output_config).toEqual({ effort: 'low' });
  });
});

describe('the fixed instructions', () => {
  it('TC-AI-004 ask for the answer in the content language of the question', () => {
    const names = { sv: 'Swedish', en: 'English', ar: 'Arabic', so: 'Somali' };
    for (const language of contentLanguages) {
      const { params } = modelRequest(
        pilotModel,
        release,
        questionOf('test-q-1-01'),
        coachQuestion({ language }),
        [],
      );
      const instructions = Array.isArray(params.system) ? params.system[0]?.text : params.system;
      expect(instructions).toContain(
        `Always answer in ${names[language]}, even when the learner writes in another language.`,
      );
      for (const other of contentLanguages.filter((each) => each !== language)) {
        expect(instructions).not.toContain(`Always answer in ${names[other]}`);
      }
    }
  });

  it('TC-AI-005 tell the model to decline other topics with a short reason in the content language', () => {
    expect(coachInstructions(release.package, 'so')).toContain(
      '- Answer only questions about traffic, vehicles, driving and the driving licence process. Decline any other question in one or two sentences in Somali, and say that you can only help with the theory for the driving licence.',
    );
  });

  it('name the licence category and the country of the package', () => {
    expect(coachInstructions(release.package, 'sv')).toContain(
      'the theory test for a category B driving licence in Sweden.',
    );
  });
});
