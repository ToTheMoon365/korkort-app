// A press that a finger holds, and the shape of its ground (C49, D-186): every
// control that fills when the learner presses it fills a shape with round
// corners, so that no square corner sticks out past the card or the button
// that it lies on.
import { expect, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';

/** What the press handlers of React Native read from a touch. */
function touch() {
  return {
    persist: () => undefined,
    currentTarget: { measure: () => undefined },
    nativeEvent: { pageX: 0, pageY: 0, locationX: 0, locationY: 0 },
  };
}

/** Puts a finger on the control and keeps it there. */
export async function hold(element: TestInstance) {
  await fireEvent(element, 'responderGrant', touch());
}

/** Takes the finger away without a tap, so that nothing opens. A press shows for 130 ms at least, which the clock skips. */
async function letGo(element: TestInstance) {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000);
  await fireEvent(element, 'responderTerminate', touch());
  clock.mockRestore();
}

function isElement(node: TestInstance | string): node is TestInstance {
  return typeof node !== 'string';
}

/** The element and everything in it. */
function within(element: TestInstance): TestInstance[] {
  return [element, ...element.children.filter(isElement).flatMap(within)];
}

function styleOf(element: TestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as ViewStyle | undefined) ?? {};
}

/** The controls whose press fills a shape with square corners, one line each. */
async function squarePresses(root: TestInstance): Promise<string[]> {
  const square: string[] = [];
  const controls = within(root).filter(
    (element) =>
      typeof element.props.onResponderGrant === 'function' && element.props.accessible !== false,
  );
  for (const control of controls) {
    const before = new Map(within(control).map((view) => [view, styleOf(view).backgroundColor]));
    await hold(control);
    for (const view of within(control)) {
      const { backgroundColor, borderRadius } = styleOf(view);
      const filled = backgroundColor !== undefined && backgroundColor !== before.get(view);
      if (filled && (typeof borderRadius !== 'number' || borderRadius < 4)) {
        const { testID, accessibilityLabel } = control.props as Record<string, unknown>;
        square.push(`${String(testID ?? accessibilityLabel)} fills a square ${view.type}`);
      }
    }
    await letGo(control);
  }
  return square;
}

/** Fails the test with every control on the screen whose press has square corners. */
export async function expectRoundPresses() {
  const root = screen.root;
  if (root === null) throw new Error('Nothing is rendered.');
  expect(await squarePresses(root)).toEqual([]);
}
