// The symbol of a moment's state (C33, SWR-APP-164), the automated part of
// TC-APP-129, and the contrast of Boken's colours (SWR-APP-075). The system
// test case reads the symbols with TalkBack and in greyscale on a device.
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { colours } from '../design/tokens';
import { contrast } from '../test/contrast';

import { bookColours, stateLooks, stateOrder } from './bookColours';
import { sectorPath, StateSymbol } from './StateSymbol';

describe('the symbol of a state (SWR-APP-164)', () => {
  it('TC-APP-129 fills full, half, a quarter and nothing, so that the shape tells the state without the colour', () => {
    expect(stateOrder.map((state) => stateLooks[state].fill)).toEqual([1, 0.5, 0.25, 0]);
    // Half fills the end side from the top to the bottom, and a quarter the top quarter on the end side.
    expect(sectorPath(12, 10.4, 0.5)).toBe('M12 12V1.6A10.4 10.4 0 0 1 12 22.4Z');
    expect(sectorPath(12, 10.4, 0.25)).toBe('M12 12V1.6A10.4 10.4 0 0 1 22.4 12Z');
    expect(sectorPath(12, 10.4, 0.75)).toContain('0 1 1 ');
  });

  it('TC-APP-129 hides the symbol of every state from screen readers, which hear its word instead', async () => {
    await render(
      <>
        {stateOrder.map((state) => (
          <StateSymbol key={state} state={state} />
        ))}
      </>,
    );
    for (const state of stateOrder) {
      const symbol = screen.getByTestId(`state-${state.replaceAll(' ', '-')}`, {
        includeHiddenElements: true,
      });
      // Screen readers hear the word of the state beside the symbol, never the symbol.
      expect(symbol.props.accessibilityElementsHidden).toBe(true);
      expect(symbol.props.importantForAccessibility).toBe('no-hide-descendants');
    }
  });

  it('draws each symbol at 3 to 1 or more on white, and writes each word at 4.5 to 1 or more', () => {
    for (const state of stateOrder) {
      const { mark, ink } = stateLooks[state];
      expect(contrast(mark, colours.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(ink, colours.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, colours.background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('TC-APP-143 draws each symbol at 3 to 1 or more, and writes each word at 4.5 to 1 or more, on the head of its dialog', () => {
    for (const state of stateOrder) {
      const { mark, ink, head } = stateLooks[state];
      expect(contrast(mark, head)).toBeGreaterThanOrEqual(3);
      expect(contrast(ink, head)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("TC-APP-057 the contrast of Boken's colours (SWR-APP-075)", () => {
  it("writes Boken's texts at 4.5 to 1 or more on its tint and its pill", () => {
    expect(contrast(bookColours.ink, bookColours.tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(bookColours.ink, bookColours.pill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colours.text, bookColours.tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colours.mutedText, bookColours.tint)).toBeGreaterThanOrEqual(4.5);
  });

  it('TC-APP-144 writes Gör kontrollen at 4.5 to 1 or more on its track and on its fill while it waits', () => {
    expect(contrast(bookColours.ink, bookColours.readWait)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(bookColours.ink, bookColours.readFill)).toBeGreaterThanOrEqual(4.5);
  });

  it('draws the edge of an answer option and the green of a ring at 3 to 1 or more where it marks a state', () => {
    // The edge of an option is decoration: its text and its round say what it is.
    expect(contrast(bookColours.ring, colours.surface)).toBeGreaterThanOrEqual(3);
  });
});
