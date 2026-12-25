import { Pressable as NativePressable, type PressableProps as NativeProps } from 'react-native';

import { choiceHaptic, pressHaptic } from './haptics';

/**
 * How a control feels as the learner presses it: a choice among options has a
 * short click, and everything else one soft thud. `none` is for a control
 * that gives a haptic of its own, such as Svara in practice.
 */
export type Feel = 'press' | 'choice' | 'none';

export interface PressableProps extends NativeProps {
  /** The haptic of the press, unless its role says it: a radio button, a checkbox and a switch are choices. */
  feel?: Feel | undefined;
}

const choiceRoles: readonly (string | undefined)[] = ['radio', 'checkbox', 'switch'];

/** The feel of the control. The option that is chosen already changes nothing, and gives none. */
function feelOf({
  feel,
  accessibilityRole: role,
  accessibilityState: state,
}: PressableProps): Feel {
  const own = feel ?? (choiceRoles.includes(role) ? 'choice' : 'press');
  const chosen = state?.selected === true || (role === 'radio' && state?.checked === true);
  return own === 'choice' && chosen ? 'none' : own;
}

/**
 * What every control of the app is made of (SWR-APP-261, D-190): React
 * Native's Pressable with the app's haptics, so that every button, icon, row
 * and link feels the same on every page, and no control is without. The lint
 * check lets no other file use React Native's own.
 */
export function Pressable({ feel, onPress, ...props }: PressableProps) {
  const felt = feelOf({ feel, ...props });
  return (
    <NativePressable
      {...props}
      onPress={
        onPress == null
          ? undefined
          : (event) => {
              if (felt === 'choice') choiceHaptic();
              else if (felt === 'press') pressHaptic();
              onPress(event);
            }
      }
    />
  );
}
