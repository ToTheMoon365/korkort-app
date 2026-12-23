import type { ContentPackage } from '@teoriproffs/content-schema';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { PassBar } from '../design/PassBar';
import { spacing } from '../design/tokens';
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
 * The line that says where the pass mark stands on the bars of the test
 * areas (SWR-APP-212), so that its words go with the tick on each bar.
 */
export function PassLine({ pass, testID }: { pass: number; testID?: string }) {
  const { t } = useTranslation();
  return (
    <AppText variant="muted" testID={testID}>
      {t('common.passLine', { percent: Math.round(100 * pass) })}
    </AppText>
  );
}

/** The bar of a test area's share against the pass mark, with room for its tick. */
export function AreaBar({ share, pass }: { share: number; pass: number }) {
  return <PassBar share={share} pass={pass} style={styles.bar} testID="area-bar" />;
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
  bar: {
    marginVertical: spacing.xs / 2,
  },
});
