// What every control of the app feels like (SWR-APP-261, D-190).
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { clearStoredChoices } from '../test/device';
import { takeHaptics } from '../test/haptics';

import { writeHaptics } from './haptics';
import { Pressable, type PressableProps } from './Pressable';

beforeEach(() => {
  clearStoredChoices();
  takeHaptics();
});

/** Presses a control with these props, and returns its haptics and how often it did its work. */
async function pressed(props: Partial<PressableProps>) {
  const onPress = jest.fn();
  await render(
    <Pressable onPress={onPress} testID="control" {...props}>
      <Text>Control</Text>
    </Pressable>,
  );
  await fireEvent.press(screen.getByTestId('control'));
  await screen.unmount();
  return { haptics: takeHaptics(), presses: onPress.mock.calls.length };
}

describe("the app's own Pressable", () => {
  it('TC-APP-217 gives every button, link and toggle the same thud', async () => {
    for (const role of ['button', 'link', 'togglebutton', 'imagebutton', undefined] as const) {
      expect([role, await pressed({ accessibilityRole: role })]).toEqual([
        role,
        { haptics: ['soft'], presses: 1 },
      ]);
    }
    // A button that shows where the learner is, such as the question on the overview, is no choice.
    expect(await pressed({ accessibilityState: { selected: true } })).toEqual({
      haptics: ['soft'],
      presses: 1,
    });
  });

  it('TC-APP-217 gives every choice the same click, and none for the option that is chosen already', async () => {
    const click = { haptics: ['rigid'], presses: 1 };
    const none = { haptics: [], presses: 1 };

    const radio = { accessibilityRole: 'radio' } as const;
    expect(await pressed({ ...radio, accessibilityState: { checked: false } })).toEqual(click);
    expect(await pressed({ ...radio, accessibilityState: { checked: true } })).toEqual(none);

    // A press on a checkbox always changes it.
    const checkbox = { accessibilityRole: 'checkbox' } as const;
    expect(await pressed({ ...checkbox, accessibilityState: { checked: false } })).toEqual(click);
    expect(await pressed({ ...checkbox, accessibilityState: { checked: true } })).toEqual(click);

    // Such as a day of the calendar, which is a button to screen readers.
    const day = { accessibilityRole: 'button', feel: 'choice' } as const;
    expect(await pressed({ ...day, accessibilityState: { selected: false } })).toEqual(click);
    expect(await pressed({ ...day, accessibilityState: { selected: true } })).toEqual(none);
  });

  it('TC-APP-217 gives none to a control that waits, that has no work or that has a haptic of its own', async () => {
    expect(await pressed({ disabled: true })).toEqual({ haptics: [], presses: 0 });
    expect(await pressed({ onPress: undefined })).toEqual({ haptics: [], presses: 0 });
    expect(await pressed({ feel: 'none' })).toEqual({ haptics: [], presses: 1 });
  });

  it('TC-APP-217 uses the haptics of the phone on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    expect((await pressed({ accessibilityRole: 'button' })).haptics).toEqual(['long-press']);
    expect((await pressed({ accessibilityRole: 'radio' })).haptics).toEqual(['keyboard-tap']);
    jest.restoreAllMocks();
  });

  it('TC-APP-217 gives none while Vibrationer is off, and does its work', async () => {
    writeHaptics(false);
    expect(await pressed({ accessibilityRole: 'button' })).toEqual({ haptics: [], presses: 1 });
    expect(await pressed({ accessibilityRole: 'radio' })).toEqual({ haptics: [], presses: 1 });
  });
});
