import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { LanguageProvider } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import { answerTo, fixtureProvisions, questionWithImage } from '../test/questions';

import { Feedback } from './Feedback';

async function renderFeedback(optionId: string, language: Language = 'sv', onOpen = jest.fn()) {
  await render(
    <LanguageProvider>
      <Feedback
        question={questionWithImage}
        answer={answerTo(questionWithImage, optionId)}
        language={language}
        provisions={fixtureProvisions}
        onOpenProvision={onOpen}
      />
    </LanguageProvider>,
  );
  return onOpen;
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('explanation of the chosen option (SWR-APP-009)', () => {
  it('says that the answer was wrong and explains the chosen option', async () => {
    await renderFeedback('a');

    expect(screen.getByRole('header', { name: 'Fel' })).toBeOnTheScreen();
    expect(
      screen.getByText('Fel. Du ska släppa fram den som kommer från höger.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Rätt\. Den som har/)).not.toBeOnTheScreen();
  });

  it('says that the answer was right and explains the chosen option', async () => {
    await renderFeedback('b');

    expect(screen.getByRole('header', { name: 'Rätt!' })).toBeOnTheScreen();
    expect(
      screen.getByText('Rätt. Den som har den andra till höger har väjningsplikt.'),
    ).toBeOnTheScreen();
  });

  it('explains the chosen option in the content language shown', async () => {
    setDeviceLanguage('ar', 'rtl');
    await renderFeedback('a', 'ar');

    expect(screen.getByText('خطأ. يجب أن تفسح الطريق لمن يأتي من اليمين.')).toHaveStyle({
      writingDirection: 'rtl',
    });
  });
});

describe('source references (SWR-APP-010, SWR-APP-011)', () => {
  it('TC-APP-008 shows both source references with the name, the number and the section', async () => {
    await renderFeedback('a');

    expect(screen.getByRole('header', { name: 'Lagstöd' })).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Trafikförordningen (1998:1276) 3 kap. 18 §' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Trafikförordningen (1998:1276) 3 kap. 22 §' }),
    ).toBeOnTheScreen();
  });

  it('opens the wording of the provision that a reference cites', async () => {
    const onOpen = await renderFeedback('a');

    await fireEvent.press(
      screen.getByRole('link', { name: 'Trafikförordningen (1998:1276) 3 kap. 22 §' }),
    );

    expect(onOpen).toHaveBeenCalledWith('trafikforordningen-3-22');
  });

  it('writes the references in Swedish in every language, because they cite Swedish law', async () => {
    setDeviceLanguage('so');
    await renderFeedback('b', 'so');

    expect(screen.getByRole('header', { name: 'Saldhigga sharciga' })).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Trafikförordningen (1998:1276) 3 kap. 18 §' }),
    ).toBeOnTheScreen();
  });
});
