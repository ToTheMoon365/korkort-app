import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { memo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { Screen } from '../design/Screen';
import { colours, fontSizes, minTouchSize, spacing } from '../design/tokens';
// Written by `pnpm notices` from the packages that the production bundle
// contains, and kept up to date by `pnpm check:licences` (SWR-APP-142).
import native from '../legal/native-libraries.json';
import notices from '../legal/open-source.json';

type Notice = (typeof notices)[number];

/**
 * The libraries that Gradle adds to the Android build, written by
 * `pnpm notices:native`. Many share one licence text, which the file holds
 * once. A library with NOTICE files shows their attribution notices after
 * its licence text, as Apache-2.0 asks.
 */
const nativeTexts: Record<string, string> = native.texts;
const nativeNotices: Notice[] = native.libraries.map((library) => ({
  name: library.name,
  version: library.version,
  licence: library.licence,
  text: [library.text, library.notice]
    .map((key) => (key === undefined ? undefined : nativeTexts[key]))
    .filter((text) => text !== undefined)
    .join('\n\n'),
}));

/**
 * The open-source software that the app contains, with the name, version and
 * licence of each package, and then of each native library of the Android
 * build. A package or library opens to show its full licence text, which
 * keeps its original language (SWR-APP-142).
 */
export function OpenSourceScreen() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  // One function for every row, so that only the row that opens or closes
  // renders again, which matters with more than 200 rows.
  const toggle = useCallback((name: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  }, []);

  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header" style={styles.title}>
          {t('openSource.title')}
        </AppText>
        <AppText>{t('openSource.intro')}</AppText>
        <AppText variant="muted" style={styles.note}>
          {t('openSource.originalLanguage')}
        </AppText>
        {notices.map((notice) => (
          <NoticeRow
            key={notice.name}
            notice={notice}
            expanded={open.has(notice.name)}
            onToggle={toggle}
          />
        ))}
        <AppText accessibilityRole="header" style={styles.nativeTitle}>
          {t('openSource.nativeTitle')}
        </AppText>
        <AppText style={styles.note}>{t('openSource.nativeIntro')}</AppText>
        {nativeNotices.map((notice) => (
          <NoticeRow
            key={notice.name}
            notice={notice}
            expanded={open.has(notice.name)}
            onToggle={toggle}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

interface NoticeRowProps {
  notice: Notice;
  expanded: boolean;
  /** Opens or closes the row of the package or library with this name. */
  onToggle: (name: string) => void;
}

/**
 * One package or library. The names, versions and licence texts are in
 * English, so they are written from left to right also in Arabic, starting at
 * the start edge of the interface (SWR-APP-061). It renders again only when
 * its own props change.
 */
const NoticeRow = memo(function NoticeRow({ notice, expanded, onToggle }: NoticeRowProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.notice}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => {
          onToggle(notice.name);
        }}
        style={styles.row}
      >
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={-10} end={-10} top={2} bottom={2} />
            <View style={styles.names}>
              <ContentText language="en" style={styles.start}>
                {notice.name}
              </ContentText>
              <AppText variant="muted" style={styles.start}>
                {t('openSource.versionAndLicence', {
                  version: notice.version,
                  licence: notice.licence,
                })}
              </AppText>
            </View>
            <Icon icon={expanded ? ChevronUp : ChevronDown} />
          </>
        )}
      </Pressable>
      {expanded && (
        <ContentText language="en" selectable style={styles.licenceText}>
          {notice.text}
        </ContentText>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  // The page scrolls from edge to edge of the screen, so that the ground of a press is never cut off.
  scroll: {
    marginHorizontal: -spacing.m,
  },
  content: {
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.xl,
  },
  title: {
    marginTop: spacing.m,
    marginBottom: spacing.m,
  },
  note: {
    marginTop: spacing.s,
    marginBottom: spacing.m,
  },
  nativeTitle: {
    fontWeight: '600',
    marginTop: spacing.xl,
  },
  notice: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: minTouchSize,
    paddingVertical: spacing.s,
  },
  names: {
    flex: 1,
  },
  start: {
    alignSelf: 'flex-start',
  },
  licenceText: {
    fontSize: fontSizes.small,
    paddingBottom: spacing.m,
  },
});
