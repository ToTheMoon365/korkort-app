// The feedback of an answered question (S08, S15): the word, the explanation
// and the legal basis, with a question of the fixtures that cites two sections.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { StoredAnswer } from '@teoriproffs/local-store';
import { fireEvent, render, screen } from '@testing-library/react-native';

import * as access from '../access/useAccess';
import { partColours } from '../home/parts';
import { LanguageProvider } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import { answerTo, fixtureProvisions, questionWithImage } from '../test/questions';

import { PracticeFeedback } from './PracticeFeedback';

// The feedback stands alone here, without the app round it, so no lock can explain itself.
jest.mock('../access/LockProvider', () => ({
  useExplainLock: () => () => undefined,
}));

async function renderFeedback(answer: StoredAnswer | undefined, language: Language = 'sv') {
  const onOpenLaw = jest.fn();
  await render(
    <LanguageProvider>
      <PracticeFeedback
        question={questionWithImage}
        answer={answer}
        language={language}
        provisions={fixtureProvisions}
        look={partColours.exam}
        part="exam"
        onOpenLaw={onOpenLaw}
        onReport={() => undefined}
        reported={false}
      />
    </LanguageProvider>,
  );
  return onOpenLaw;
}

const answered = (optionId: string) => answerTo(questionWithImage, optionId);

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  jest.spyOn(access, 'useAccess').mockReturnValue('granted');
});

describe('explanation (SWR-APP-009, SWR-APP-021)', () => {
  it('says that the answer was wrong and explains the chosen option', async () => {
    await renderFeedback(answered('a'));

    expect(screen.getByRole('header', { name: 'Inte riktigt' })).toBeOnTheScreen();
    expect(screen.getByTestId('practice-explanation')).toHaveTextContent(
      'Fel. Du ska släppa fram den som kommer från höger.',
    );
  });

  it('says that the answer was right and explains the chosen option', async () => {
    await renderFeedback(answered('b'));

    expect(screen.getByRole('header', { name: 'Rätt' })).toBeOnTheScreen();
    expect(screen.getByTestId('practice-explanation')).toHaveTextContent(
      'Rätt. Den som har den andra till höger har väjningsplikt.',
    );
  });

  it('TC-APP-209 explains the right option of a question that the learner left without an answer', async () => {
    await renderFeedback(undefined);

    expect(screen.getByRole('header', { name: 'Inget svar' })).toBeOnTheScreen();
    expect(screen.getByTestId('practice-explanation')).toHaveTextContent(
      'Den som har den andra till höger har väjningsplikt.',
    );
  });

  it('explains the chosen option in the content language shown', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderFeedback(answered('a'), 'ar');

    expect(screen.getByText('خطأ. يجب أن تفسح الطريق لمن يأتي من اليمين.')).toHaveStyle({
      writingDirection: 'rtl',
    });
  });
});

describe('legal basis (SWR-APP-010, SWR-APP-011)', () => {
  it('TC-APP-008 names both source references with the name, the number and the section, and opens their wording', async () => {
    const onOpenLaw = await renderFeedback(answered('a'));

    const link = screen.getByRole('link', {
      name: /Trafikförordningen \(1998:1276\) 3 kap\. 18 §.*Trafikförordningen \(1998:1276\) 3 kap\. 22 §/u,
    });
    expect(link).toHaveTextContent('Trafikförordningen 3 kap. 18 § och 1 till');
    await fireEvent.press(link);
    expect(onOpenLaw).toHaveBeenCalledTimes(1);
  });

  it('writes the references in Swedish in every language, because they cite Swedish law', async () => {
    setDeviceLanguage('so');
    await renderFeedback(answered('b'), 'so');

    expect(
      screen.getByRole('link', { name: /Trafikförordningen \(1998:1276\) 3 kap\. 18 §/u }),
    ).toBeOnTheScreen();
  });
});
