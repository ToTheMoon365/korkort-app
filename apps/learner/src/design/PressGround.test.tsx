// The ground of a press (PressGround, C49): it comes with the press, has
// round corners and keeps as far from the card's sides on every card, and
// the check of the shape of a press finds one with square corners.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { setDeviceLanguage } from '../test/device';
import { expectRoundPresses, hold } from '../test/press';

import { FoldRow } from './FoldRow';
import { PressGround } from './PressGround';
import { colours } from './tokens';
import { BarRow, CardRow, WhiteCard } from './WhiteCard';

/** The style of the first view in the control, where its ground lies while it is pressed. */
function firstOf(testID: string): ViewStyle {
  const [first] = screen.getByTestId(testID).children;
  if (first === undefined || typeof first === 'string') throw new Error(`${testID} is empty.`);
  return StyleSheet.flatten(first.props.style as ViewStyle) ?? {};
}

describe('the ground of a press', () => {
  it('comes with the press, 8 dp from the sides of the card, and goes without a tap', async () => {
    setDeviceLanguage('sv');
    const open = jest.fn();
    await render(
      <LanguageProvider>
        <WhiteCard>
          <CardRow
            art={<View />}
            name="Fel svar"
            line="18"
            ink="#000"
            onPress={open}
            testID="row"
          />
        </WhiteCard>
        <WhiteCard title="Dina prov" padded>
          <BarRow name={<View />} meter={<View />} spoken="1 dec" onPress={open} testID="bar" />
          <FoldRow open={false} more="Visa alla" fewer="Visa färre" onToggle={open} testID="fold" />
        </WhiteCard>
      </LanguageProvider>,
    );
    expect(firstOf('row').backgroundColor).toBeUndefined();

    for (const [testID, start] of [
      ['row', 8],
      // The rows of a padded card start 16 dp in from its sides.
      ['bar', -8],
      ['fold', -8],
    ] as const) {
      await hold(screen.getByTestId(testID));
      expect(firstOf(testID)).toMatchObject({
        position: 'absolute',
        backgroundColor: colours.pressGround,
        borderRadius: 16,
        start,
        end: start,
      });
    }
    expect(open).not.toHaveBeenCalled();
  });

  it('fails the check of a page with a press that turns square', async () => {
    await render(
      <>
        <Pressable
          style={({ pressed }) => pressed && { backgroundColor: colours.pressed }}
          testID="square"
        >
          <Text>Rad</Text>
        </Pressable>
        <Pressable testID="round">
          {({ pressed }) => <PressGround pressed={pressed} start={0} end={0} />}
        </Pressable>
      </>,
    );
    await expect(expectRoundPresses()).rejects.toThrow('square fills a square');
    await fireEvent.press(screen.getByTestId('round'));
  });
});
