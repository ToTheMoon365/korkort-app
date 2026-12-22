// The flag (C42, SWR-APP-203), the automated part of TC-APP-159: each word in
// the colour of its meaning on its ground, with its dot or the symbol of a
// moment's state, and the states of a moment in the colours of their meaning.
import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { stateLooks, stateOrder } from '../book/bookColours';
import { colours, meaningColours, type Meaning } from '../design/tokens';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { contrast } from '../test/contrast';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { Flag, meaningOfState } from './Flag';

const meanings = Object.keys(meaningColours) as Meaning[];

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('the colours of meaning (SWR-APP-203)', () => {
  it('TC-APP-159 writes each flag at 4.5 to 1 on its ground, and draws its dot at 2 to 1 or more', () => {
    for (const look of Object.values(meaningColours)) {
      expect(contrast(look.ink, look.ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.mark, look.ground)).toBeGreaterThanOrEqual(2);
    }
  });

  it('TC-APP-159 writes the words of a bare flag at 4.5 to 1 on white and on the milk white, and draws its dot at 3 to 1 on white', () => {
    for (const look of Object.values(meaningColours)) {
      expect(contrast(look.ink, colours.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.ink, colours.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.mark, colours.surface)).toBeGreaterThanOrEqual(3);
    }
  });

  it('TC-APP-159 draws each state of a moment in the colours of its meaning', () => {
    expect(stateOrder.map((state) => meaningOfState[state])).toEqual([
      'good',
      'gap',
      'wrong',
      'quiet',
    ]);
    for (const state of stateOrder) {
      const { mark, ink, head } = meaningColours[meaningOfState[state]];
      expect(stateLooks[state]).toMatchObject({ mark, ink, head });
    }
  });

  it.each(meanings)(
    'TC-APP-159 writes a flag that means %s in its ink on its ground, with its dot',
    async (meaning) => {
      const look = meaningColours[meaning];
      await render(
        <LanguageProvider>
          <Flag meaning={meaning} text="2 att läsa igen" testID="flag" />
        </LanguageProvider>,
      );

      const flag = screen.getByTestId('flag');
      expect(flag).toHaveStyle({ backgroundColor: look.ground });
      expect(screen.getByText('2 att läsa igen')).toHaveStyle({ color: look.ink });
      expect(flag.children[0]).toHaveStyle({ backgroundColor: look.mark });
    },
  );

  it('TC-APP-159 leaves out the ground of a bare flag, on a tile or in a row, and keeps its dot and its ink', async () => {
    await render(
      <LanguageProvider>
        <Flag meaning="wrong" text="14 frågor" bare testID="flag" />
      </LanguageProvider>,
    );

    const flag = screen.getByTestId('flag');
    expect(flag).not.toHaveStyle({ backgroundColor: meaningColours.wrong.ground });
    expect(flag.children[0]).toHaveStyle({ backgroundColor: meaningColours.wrong.mark });
    expect(screen.getByText('14 frågor')).toHaveStyle({
      color: meaningColours.wrong.ink,
      fontSize: 14,
    });
  });
});
