// The automated accessibility checks of TC-APP-053 and TC-APP-055. They walk
// the host elements that a screen renders and list every element that a
// screen reader or a large text size would fail on:
//
// - an interactive element without a role, an accessible name or, for a
//   radio button, a checkbox or a switch, its checked state (SWR-APP-070);
// - an interactive element or a text field whose touch target is not sure to
//   be at least 44 by 44 dp (SWR-APP-071);
// - an image without a text alternative that a screen reader can reach
//   (SWR-APP-072);
// - a text that does not follow the system text size up to 200 %, or that
//   lies outside the screen's scroll view, where a large text size could push
//   it off the screen (SWR-APP-073).
//
// The checks read the styles, because Jest has no layout. A target is sure to
// be large enough when its style sets the size, or when it stretches across a
// column. The system test cases on the emulator measure the real layout.
import { expect } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';

/** The smallest touch target, in dp (SWR-APP-071). */
const minTarget = 44;

/** The roles of the elements that the learner can activate. */
const interactiveRoles = new Set([
  'button',
  'link',
  'radio',
  'checkbox',
  'switch',
  'tab',
  'togglebutton',
  'menuitem',
  'imagebutton',
  'adjustable',
]);

/** The roles that a screen reader announces with a checked state. */
const checkedRoles = new Set(['radio', 'checkbox', 'switch']);

/** Host elements that scroll their content. */
const scrollTypes = new Set(['RCTScrollView', 'AndroidHorizontalScrollView']);

type Insets = number | { top?: number; bottom?: number; left?: number; right?: number } | null;

function isElement(node: TestInstance | string): node is TestInstance {
  return typeof node !== 'string';
}

/** Whether the element is hidden from screen readers, with its descendants. */
function hidden(element: TestInstance): boolean {
  for (let node: TestInstance | null = element; node !== null; node = node.parent) {
    const props = node.props;
    if (
      props.importantForAccessibility === 'no-hide-descendants' ||
      props.accessibilityElementsHidden === true ||
      props['aria-hidden'] === true
    ) {
      return true;
    }
    const style = StyleSheet.flatten(props.style as ViewStyle | undefined) as ViewStyle | undefined;
    if (style?.display === 'none') return true;
  }
  return false;
}

function role(element: TestInstance): string | undefined {
  const value = (element.props.role ?? element.props.accessibilityRole) as string | undefined;
  return value === 'none' ? undefined : value;
}

/** The text that the element and its descendants show. */
function textOf(element: TestInstance): string {
  return element.children
    .map((child) => (isElement(child) ? textOf(child) : child))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The name that a screen reader announces for the element. */
function accessibleName(element: TestInstance): string {
  const label = (element.props['aria-label'] ?? element.props.accessibilityLabel) as
    string | undefined;
  if (label !== undefined && label.trim() !== '') return label.trim();
  if (element.props['aria-labelledby'] !== undefined) return 'labelled by another element';
  if (element.props.accessibilityLabelledBy !== undefined) return 'labelled by another element';
  return textOf(element);
}

function isInteractive(element: TestInstance): boolean {
  const props = element.props;
  if (element.type === 'TextInput') return false;
  const activatable =
    typeof props.onClick === 'function' || typeof props.onResponderRelease === 'function';
  const named = role(element);
  return (
    (activatable && props.accessible === true) ||
    (named !== undefined && interactiveRoles.has(named) && props.accessible === true)
  );
}

function styleOf(element: TestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as ViewStyle | undefined) ?? {};
}

function size(value: ViewStyle['height']): number {
  return typeof value === 'number' ? value : 0;
}

function slop(insets: Insets, a: 'top' | 'left', b: 'bottom' | 'right'): number {
  if (insets === null) return 0;
  if (typeof insets === 'number') return 2 * insets;
  return (insets[a] ?? 0) + (insets[b] ?? 0);
}

/** Whether the element stretches across the width of a column, as a full-width button does. */
function stretchesAcross(element: TestInstance): boolean {
  const own = styleOf(element);
  if (own.alignSelf !== undefined && own.alignSelf !== 'stretch' && own.alignSelf !== 'auto') {
    return false;
  }
  if (typeof own.flex === 'number' && own.flex > 0) return true;
  if (typeof own.flexGrow === 'number' && own.flexGrow > 0) return true;
  const parent = element.parent;
  if (parent === null) return true;
  const style = styleOf(parent);
  const row = style.flexDirection === 'row' || style.flexDirection === 'row-reverse';
  const stretch = style.alignItems === undefined || style.alignItems === 'stretch';
  if (parent.type === 'RCTScrollView') {
    const content = StyleSheet.flatten(
      parent.props.contentContainerStyle as ViewStyle | undefined,
    ) as ViewStyle | undefined;
    const contentRow = content?.flexDirection === 'row';
    const contentStretch = content?.alignItems === undefined || content.alignItems === 'stretch';
    return !contentRow && contentStretch;
  }
  return !row && stretch;
}

/** What is wrong with the touch target of the element, if anything. */
function targetProblem(element: TestInstance): string | undefined {
  const style = styleOf(element);
  const insets = (element.props.hitSlop ?? null) as Insets;
  const height =
    Math.max(size(style.minHeight), size(style.height)) + slop(insets, 'top', 'bottom');
  const width = Math.max(size(style.minWidth), size(style.width)) + slop(insets, 'left', 'right');
  const problems: string[] = [];
  if (height < minTarget) problems.push(`height ${String(height)} dp`);
  if (width < minTarget && !stretchesAcross(element)) problems.push(`width ${String(width)} dp`);
  return problems.length === 0 ? undefined : problems.join(' and ');
}

/** A short description of the element for the report. */
function describeElement(element: TestInstance): string {
  const name = accessibleName(element);
  const testID = element.props.testID as string | undefined;
  const parts = [element.type, role(element) ?? 'no role'];
  if (name !== '') parts.push(`"${name.slice(0, 50)}"`);
  if (testID !== undefined) parts.push(`#${testID}`);
  return parts.join(' ');
}

function insideScrollView(element: TestInstance): boolean {
  for (let node = element.parent; node !== null; node = node.parent) {
    if (scrollTypes.has(node.type)) return true;
  }
  return false;
}

/** Whether the element lies in a part of the screen that may stay fixed, such as the back button. */
function inFixedPart(element: TestInstance): boolean {
  for (let node: TestInstance | null = element; node !== null; node = node.parent) {
    const testID = node.props.testID as string | undefined;
    if (testID !== undefined && fixedParts.includes(testID)) return true;
    if (node.type === 'Modal') return true;
  }
  return false;
}

/**
 * The test IDs of the parts that stay on the screen while the rest scrolls:
 * the back button, the bar at the top of a page of Teorikunskap, of a practice
 * session and of an exam, the clock of an exam under it, the bar with the main
 * action at the bottom, the coach's field for the question above the keyboard, and the head of Home,
 * which shrinks into a bar as Home scrolls (C36). They must stay short.
 */
const fixedParts = ['standing', 'back-button', 'book-bar', 'clock', 'action-bar', 'coach-bar'];

/** Every accessibility problem in the rendered tree, one line each. */
export function accessibilityProblems(root: TestInstance): string[] {
  const problems: string[] = [];

  function visit(element: TestInstance) {
    if (hidden(element)) return;
    const props = element.props;

    if (isInteractive(element)) {
      const elementRole = role(element);
      if (elementRole === undefined) problems.push(`${describeElement(element)}: no role`);
      if (accessibleName(element) === '') problems.push(`${describeElement(element)}: no name`);
      if (elementRole !== undefined && checkedRoles.has(elementRole)) {
        const state = props.accessibilityState as { checked?: unknown } | undefined;
        if (state?.checked === undefined && props['aria-checked'] === undefined) {
          problems.push(`${describeElement(element)}: no checked state`);
        }
      }
      const target = targetProblem(element);
      if (target !== undefined)
        problems.push(`${describeElement(element)}: touch target ${target}`);
    }

    if (element.type === 'TextInput') {
      if (accessibleName(element) === '') problems.push(`${describeElement(element)}: no label`);
      const target = targetProblem(element);
      if (target !== undefined)
        problems.push(`${describeElement(element)}: touch target ${target}`);
    }

    if (role(element) === 'image' && props.accessible === true && accessibleName(element) === '') {
      problems.push(`${describeElement(element)}: no text alternative`);
    }

    if (element.type === 'Text' || element.type === 'TextInput') {
      if (props.allowFontScaling === false) {
        problems.push(`${describeElement(element)}: does not follow the system text size`);
      }
      const multiplier = props.maxFontSizeMultiplier as number | undefined;
      if (multiplier !== undefined && multiplier !== 0 && multiplier < 2) {
        problems.push(
          `${describeElement(element)}: text size stops at ${String(multiplier * 100)} %`,
        );
      }
    }

    if (
      element.type === 'Text' &&
      textOf(element) !== '' &&
      !insideScrollView(element) &&
      !inFixedPart(element) &&
      element.parent?.type !== 'Text'
    ) {
      problems.push(`${describeElement(element)}: outside the scroll view`);
    }

    for (const child of element.children) {
      if (isElement(child)) visit(child);
    }
  }

  visit(root);
  return problems;
}

/** Fails the test with every accessibility problem of the screen that is shown. */
export function expectAccessible() {
  const root = screen.root;
  if (root === null) throw new Error('Nothing is rendered.');
  expect(accessibilityProblems(root)).toEqual([]);
}
