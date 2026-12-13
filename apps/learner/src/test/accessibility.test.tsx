// The checks of src/test/accessibility.ts find each kind of fault that they
// look for, so that a passing screen means something (TC-APP-053, TC-APP-055).
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { accessibilityProblems } from './accessibility';

const big = { minHeight: 48, minWidth: 48 };

/** The problems of the elements, rendered inside a scroll view as on a screen. */
async function problemsOf(element: ReactNode): Promise<string[]> {
  await render(<ScrollView>{element}</ScrollView>);
  const root = screen.root;
  if (root === null) throw new Error('Nothing is rendered.');
  return accessibilityProblems(root);
}

describe('the automated accessibility checks', () => {
  it('pass a labelled button of the required size', async () => {
    expect(
      await problemsOf(
        <Pressable accessibilityRole="button" onPress={() => undefined} style={big}>
          <Text>Svara</Text>
        </Pressable>,
      ),
    ).toEqual([]);
  });

  it('find an interactive element without a role or a name (SWR-APP-070)', async () => {
    const problems = await problemsOf(
      <>
        <Pressable onPress={() => undefined} style={big}>
          <Text>Svara</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => undefined} style={big} />
      </>,
    );
    expect(problems).toEqual(['View no role "Svara": no role', 'View button: no name']);
  });

  it('find a radio button without its checked state (SWR-APP-070)', async () => {
    const problems = await problemsOf(
      <>
        <Pressable accessibilityRole="radio" onPress={() => undefined} style={big}>
          <Text>A</Text>
        </Pressable>
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: false }}
          onPress={() => undefined}
          style={big}
        >
          <Text>B</Text>
        </Pressable>
      </>,
    );
    expect(problems).toEqual(['View radio "A": no checked state']);
  });

  it('find a touch target below 44 by 44 dp, unless hit slop or a column makes up for it (SWR-APP-071)', async () => {
    const problems = await problemsOf(
      <View style={{ flexDirection: 'row' }}>
        <Pressable accessibilityRole="button" onPress={() => undefined} style={{ minHeight: 40 }}>
          <Text>Låg</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => undefined}
          hitSlop={4}
          style={{ minHeight: 40, minWidth: 40 }}
        >
          <Text>Slop</Text>
        </Pressable>
      </View>,
    );
    expect(problems).toEqual(['View button "Låg": touch target height 40 dp and width 0 dp']);
    expect(
      await problemsOf(
        <View>
          <Pressable accessibilityRole="button" onPress={() => undefined} style={{ minHeight: 48 }}>
            <Text>Hela raden</Text>
          </Pressable>
        </View>,
      ),
    ).toEqual([]);
  });

  it('find a text field without a label (SWR-APP-070)', async () => {
    const problems = await problemsOf(<TextInput placeholder="E-post" style={big} />);
    expect(problems).toEqual(['TextInput no role: no label']);
  });

  it('find an image without a text alternative, but not a hidden one (SWR-APP-072)', async () => {
    const problems = await problemsOf(
      <>
        <View accessible accessibilityRole="image" testID="unlabelled" />
        <View accessible accessibilityRole="image" accessibilityLabel="Ett vägmärke" />
        <View importantForAccessibility="no-hide-descendants">
          <View accessible accessibilityRole="image" />
        </View>
      </>,
    );
    expect(problems).toEqual(['View image #unlabelled: no text alternative']);
  });

  it('find a text that stops below 200 % or does not scale (SWR-APP-073)', async () => {
    const problems = await problemsOf(
      <>
        <Text allowFontScaling={false}>Fast</Text>
        <Text maxFontSizeMultiplier={1.5}>Halvvägs</Text>
        <Text maxFontSizeMultiplier={2}>Dubbelt</Text>
      </>,
    );
    expect(problems).toEqual([
      'Text no role "Fast": does not follow the system text size',
      'Text no role "Halvvägs": text size stops at 150 %',
    ]);
  });

  it('find a text outside the scroll view, except in the fixed parts (SWR-APP-073)', async () => {
    await render(
      <View>
        <View testID="action-bar">
          <Text>Fast knapprad</Text>
        </View>
        <Text>Utanför</Text>
        <ScrollView>
          <Text>Inuti</Text>
        </ScrollView>
      </View>,
    );
    const root = screen.root;
    if (root === null) throw new Error('Nothing is rendered.');
    expect(accessibilityProblems(root)).toEqual([
      'Text no role "Utanför": outside the scroll view',
    ]);
  });
});
