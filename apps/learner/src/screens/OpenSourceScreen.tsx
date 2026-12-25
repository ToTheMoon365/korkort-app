import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment, memo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes } from '../design/tokens';
import { Hairline, RowGround, WhiteCard } from '../design/WhiteCard';
// Written by `pnpm notices` from the packages that the production bundle
// contains, and kept up to date by `pnpm check:licences` (SWR-APP-142).
import native from '../legal/native-libraries.json';
import notices from '../legal/open-source.json';
import { ReadingPage, ReadingTitle } from '../settings/ReadingPage';
import { settingsColours } from '../settings/settingsLook';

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
 * S27, the open-source software that the app contains: a card with the name,
 * version and licence of each package, and another with each native library of
 * the Android build. A row opens its full licence text under it, which keeps
 * its original language (SWR-APP-142).
 */
export function OpenSourceScreen() {
  const { t } = useTranslation();
  return (
    <ReadingPage testID="open-source-page">
      <ReadingTitle
        label={t('openSource.counts', {
          packages: t('openSource.packages', { count: notices.length }),
          libraries: t('openSource.libraries', { count: nativeNotices.length }),
        })}
        title={t('openSource.title')}
        intro={t('openSource.intro')}
      />
      <Notices list={notices} />
      <Notices title={t('openSource.nativeTitle')} list={nativeNotices} />
    </ReadingPage>
  );
}

/** A card with a row for each package or library. */
function Notices({ title, list }: { title?: string; list: readonly Notice[] }) {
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
    <WhiteCard title={title}>
      {list.map((notice, index) => (
        <Fragment key={notice.name}>
          {index === 0 ? null : <Hairline start={0} />}
          <NoticeRow notice={notice} expanded={open.has(notice.name)} onToggle={toggle} />
        </Fragment>
      ))}
    </WhiteCard>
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
  const fit = useFit();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${notice.name}, ${t('openSource.versionAndLicence', {
          version: notice.version,
          licence: notice.licence,
        })}`}
        accessibilityState={{ expanded }}
        onPress={() => {
          onToggle(notice.name);
        }}
        style={[
          styles.row,
          {
            minHeight: 60 * fit,
            gap: 12 * fit,
            paddingVertical: 8 * fit,
            paddingStart: 16 * fit,
            paddingEnd: 14 * fit,
          },
        ]}
      >
        {({ pressed }) => (
          <>
            <RowGround pressed={pressed} lines />
            <View style={styles.names}>
              <ContentText language="en" style={styles.name}>
                {notice.name}
              </ContentText>
              <ContentText language="en" style={styles.version}>
                {`${notice.version} · ${notice.licence}`}
              </ContentText>
            </View>
            <Icon
              icon={expanded ? ChevronDown : ChevronRight}
              directional={!expanded}
              colour={settingsColours.ink}
              size={20}
            />
          </>
        )}
      </Pressable>
      {expanded ? (
        <View
          style={[
            styles.licence,
            {
              marginHorizontal: 12 * fit,
              marginBottom: 12 * fit,
              paddingVertical: 12 * fit,
              paddingHorizontal: 14 * fit,
              borderRadius: 14 * fit,
            },
          ]}
        >
          <ContentText language="en" selectable style={styles.licenceText}>
            {notice.text}
          </ContentText>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  names: {
    flex: 1,
  },
  name: {
    alignSelf: 'flex-start',
    lineHeight: 22,
    fontWeight: '600',
  },
  version: {
    alignSelf: 'flex-start',
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  licence: {
    backgroundColor: '#f5f1ea',
  },
  licenceText: {
    fontSize: 13,
    lineHeight: 19,
  },
});
