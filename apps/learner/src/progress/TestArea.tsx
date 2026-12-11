import type { ContentPackage } from '@kortklar/content-schema';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { colours } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

export type TestAreas = ContentPackage['testAreas'];

/**
 * The name of a test area in the content language, or its ID when the
 * package does not name it.
 */
export function TestAreaName({ id, testAreas }: { id: string; testAreas: TestAreas }) {
  const { language } = useLanguage();
  const name = testAreas.find((area) => area.id === id)?.name;
  if (name === undefined) return <AppText style={styles.name}>{id}</AppText>;
  const shown = textIn(name, language);
  return (
    <ContentText language={shown.language} style={styles.name}>
      {shown.text}
    </ContentText>
  );
}

/**
 * A bar of a share between 0 and 1. A text next to it always gives the
 * share, so screen readers skip the bar.
 */
export function ShareBar({ share }: { share: number }) {
  return (
    <View style={styles.track} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.fill, { width: `${String(Math.round(100 * share))}%` }]} />
    </View>
  );
}

/** The given areas in the order of the package's test areas, and any other area after them. */
export function inPackageOrder<T extends { testArea: string }>(
  areas: readonly T[],
  testAreas: TestAreas,
): T[] {
  const position = (area: T) => {
    const index = testAreas.findIndex((candidate) => candidate.id === area.testArea);
    return index === -1 ? testAreas.length : index;
  };
  return [...areas].sort((a, b) => position(a) - position(b));
}

const styles = StyleSheet.create({
  name: {
    alignSelf: 'flex-start',
    fontWeight: '600',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colours.divider,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    backgroundColor: colours.accent,
  },
});
