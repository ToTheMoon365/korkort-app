// A question in the colours of its part, in practice (S07), in an exam (S12)
// and in its review (S15).
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { StoredQuestion } from '@teoriproffs/local-store';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import * as images from '../content/images';
import { partColours } from '../home/parts';
import { LanguageProvider } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/languages';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import {
  fixtureImages,
  questionWithImage,
  questionWithImageOptions,
  questionWithTwoOptions,
} from '../test/questions';

import { PartQuestion } from './PartQuestion';

/** The question with the selection kept in state, as the session keeps it. */
function Selectable({ question, language }: { question: StoredQuestion; language: Language }) {
  const [selected, setSelected] = useState<string>();
  return (
    <PartQuestion
      question={question}
      language={language}
      look={partColours.practice}
      selected={selected}
      answered={undefined}
      onSelect={setSelected}
      onOpenImage={() => undefined}
    />
  );
}

async function renderQuestion(question: StoredQuestion, language: Language = 'sv') {
  await render(
    <LanguageProvider>
      <Selectable question={question} language={language} />
    </LanguageProvider>,
  );
}

/** The question once its answer shows, which was left without one when `answered` is undefined. */
async function renderAnswered(answered: string | undefined, onOpenImage = jest.fn()) {
  await render(
    <LanguageProvider>
      <PartQuestion
        question={questionWithImage}
        language="sv"
        look={partColours.exam}
        selected={undefined}
        answered={answered}
        revealed
        onSelect={() => undefined}
        onOpenImage={onOpenImage}
      />
    </LanguageProvider>,
  );
  return onOpenImage;
}

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  jest
    .spyOn(images, 'imageXml')
    .mockImplementation((packageId, file) => fixtureImages[packageId]?.[file]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const junction = 'En korsning utan vägmärken. En bil kommer från höger.';

describe('question screen (SWR-APP-003)', () => {
  it('TC-APP-002 shows the text, the image and all four options of a question with an image', async () => {
    await renderQuestion(questionWithImage);

    expect(
      screen.getByRole('header', { name: 'Vem ska släppa fram vem i korsningen på bilden?' }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('question-image')).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: junction })).toBeOnTheScreen();
    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Bilen från höger', 'Du', 'Den som kör fortast', 'Ingen']);
  });

  it('TC-APP-002 shows the text and both options of a question without an image', async () => {
    await renderQuestion(questionWithTwoOptions);

    expect(
      screen.getByRole('header', { name: 'Ska du hålla ett längre avstånd när det regnar?' }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('question-media')).not.toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('TC-APP-002 keeps exactly one option selected', async () => {
    await renderQuestion(questionWithImage);

    await fireEvent.press(screen.getByRole('radio', { name: 'Du' }));
    expect(screen.getByRole('radio', { name: 'Du' })).toBeChecked();

    await fireEvent.press(screen.getByRole('radio', { name: 'Ingen' }));
    expect(screen.getByRole('radio', { name: 'Ingen' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Du' })).not.toBeChecked();
    expect(screen.getAllByRole('radio', { checked: true })).toHaveLength(1);
  });

  it('shows the question in the content language, right to left in Arabic', async () => {
    await renderQuestion(questionWithImage, 'ar');

    const text = screen.getByRole('header', {
      name: 'من يجب أن يفسح الطريق لمن عند التقاطع في الصورة؟',
    });
    expect(text).toHaveStyle({ writingDirection: 'rtl' });
  });
});

describe('images (SWR-APP-003, SWR-APP-004, ADR-011)', () => {
  it('opens the image in full screen when the learner taps it', async () => {
    const openImage = await renderAnswered('b');

    const image = screen.getByRole('imagebutton', { name: junction });
    expect(image).toHaveProp('accessibilityHint', 'Öppnar bilden i helskärm, där du kan zooma in.');
    await fireEvent.press(image);
    expect(openImage).toHaveBeenCalledTimes(1);
  });

  it('draws the images of image options, with their text alternatives as labels', async () => {
    await renderQuestion(questionWithImageOptions);

    expect(screen.getByTestId('option-a-image')).toBeOnTheScreen();
    expect(screen.getByTestId('option-b-image')).toBeOnTheScreen();
    expect(
      screen.getAllByRole('radio').map((option) => option.props.accessibilityLabel as string),
    ).toEqual(['Stopp', 'Väjningsplikt']);
  });

  it('lets the text alternative stand in when the build lacks the image', async () => {
    jest.spyOn(images, 'imageXml').mockReturnValue(undefined);
    await renderQuestion(questionWithImage);

    expect(screen.getByTestId('question-image-missing')).toBeOnTheScreen();
    expect(screen.getByText(junction)).toBeOnTheScreen();
  });
});

describe('feedback marks (SWR-APP-005)', () => {
  it('marks the chosen wrong option and the correct option with an icon and a text', async () => {
    await renderAnswered('a');

    expect(screen.getByRole('radio', { name: 'Bilen från höger, Ditt svar' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeDisabled();
    expect(screen.getByTestId('option-a-wrong', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-b-right', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('option-c-closed', { includeHiddenElements: true })).toBeTruthy();
  });

  it('marks only the correct option when the answer was right', async () => {
    await renderAnswered('b');

    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeOnTheScreen();
    expect(screen.queryByText('Ditt svar')).not.toBeOnTheScreen();
  });

  it('TC-APP-209 marks only the correct option of a question that the learner left without an answer', async () => {
    await renderAnswered(undefined);

    expect(screen.getByRole('radio', { name: 'Du, Rätt svar' })).toBeDisabled();
    expect(screen.queryByText('Ditt svar')).not.toBeOnTheScreen();
    expect(screen.getByTestId('option-a-closed', { includeHiddenElements: true })).toBeTruthy();
  });
});
