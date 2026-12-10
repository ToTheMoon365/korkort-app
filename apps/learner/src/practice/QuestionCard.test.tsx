import { beforeEach, describe, expect, it } from '@jest/globals';
import type { StoredQuestion } from '@kortklar/local-store';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { LanguageProvider } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import { questionWithImage, questionWithTwoOptions } from '../test/questions';

import { QuestionCard } from './QuestionCard';

/** The card with the selection kept in state, as the session keeps it. */
function Selectable({ question, language }: { question: StoredQuestion; language: Language }) {
  const [selected, setSelected] = useState<string>();
  return (
    <QuestionCard
      question={question}
      language={language}
      selected={selected}
      answered={undefined}
      onSelect={setSelected}
    />
  );
}

async function renderCard(question: StoredQuestion, language: Language = 'sv') {
  await render(
    <LanguageProvider>
      <Selectable question={question} language={language} />
    </LanguageProvider>,
  );
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('question screen (SWR-APP-003)', () => {
  it('TC-APP-002 shows the text, the image and all four options of a question with an image', async () => {
    await renderCard(questionWithImage);

    expect(
      screen.getByRole('header', { name: 'Vem ska släppa fram vem i korsningen på bilden?' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('question-media')).toBeOnTheScreen();
    expect(
      screen.getByText('En korsning utan vägmärken. En bil kommer från höger.'),
    ).toBeOnTheScreen();
    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Bilen från höger', 'Du', 'Den som kör fortast', 'Ingen']);
  });

  it('TC-APP-002 shows the text and both options of a question without an image', async () => {
    await renderCard(questionWithTwoOptions);

    expect(
      screen.getByRole('header', { name: 'Ska du hålla ett längre avstånd när det regnar?' }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('question-media')).not.toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('TC-APP-002 keeps exactly one option selected', async () => {
    await renderCard(questionWithImage);

    await fireEvent.press(screen.getByRole('radio', { name: 'Du' }));
    expect(screen.getByRole('radio', { name: 'Du' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Ingen' }));
    expect(screen.getByRole('radio', { name: 'Ingen' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Du' })).not.toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  it('shows the question in the content language, right to left in Arabic', async () => {
    await renderCard(questionWithImage, 'ar');

    const text = screen.getByRole('header', {
      name: 'من يجب أن يفسح الطريق لمن عند التقاطع في الصورة؟',
    });
    expect(text).toHaveStyle({ writingDirection: 'rtl' });
  });
});

describe('feedback marks (SWR-APP-005)', () => {
  it('marks the chosen wrong option and the correct option with an icon and a text', async () => {
    await render(
      <LanguageProvider>
        <QuestionCard
          question={questionWithImage}
          language="sv"
          selected={undefined}
          answered="a"
          onSelect={() => undefined}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole('radio', { name: 'Bilen från höger, Ditt svar' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeDisabled();
    expect(screen.getByTestId('option-a-incorrect', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-b-correct', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-c-closed', { includeHiddenElements: true })).toBeTruthy();
  });

  it('marks only the correct option when the answer was right', async () => {
    await render(
      <LanguageProvider>
        <QuestionCard
          question={questionWithImage}
          language="sv"
          selected={undefined}
          answered="b"
          onSelect={() => undefined}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).not.toBeOnTheScreen();
  });
});
