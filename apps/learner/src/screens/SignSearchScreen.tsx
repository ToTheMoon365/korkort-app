// The search of S18 (D-189, D-196, SWR-APP-279): a sign by its name, by its
// code such as C39, or by a word of its meaning, over the whole package and
// without a connection. Each hit has its picture, its code and its group,
// and how well the learner knows it, and opens in its sheet (S47). In the
// free version, a sign that comes with Hela vägen has the lock on its corner
// (SWR-APP-267).
import type { InstalledRelease, StoredRoadSign } from '@teoriproffs/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import { Fragment, useCallback, useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccessGate } from '../access/AccessGate';
import { useExplainLock } from '../access/LockProvider';
import { useOffer } from '../access/useAccess';
import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { SearchField } from '../design/SearchField';
import { colours, fontSizes, pageMargin, spacing } from '../design/tokens';
import { Hairline, RowGround, WhiteCard } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { findSigns, readSignFacts, type SignFacts } from '../signs/signFacts';
import { LockCorner } from '../signs/SignGroups';
import { SignTile } from '../signs/SignPicture';
import { SignSheet } from '../signs/SignSheet';
import { SignStateSymbol, useSignStateWord } from '../signs/SignState';
import { useStore } from '../store/StoreProvider';

const look = partColours.signs;

/** How many hits the page draws at first, and how many more as the learner scrolls towards the last of them. */
const drawn = 20;
/** How near the last drawn hit the page draws more, in dp. */
const nearEnd = 600;

export function SignSearchScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate what="signs" freeTier target={{ pathname: '/signs' }}>
      <Fit>
        <SignSearch release={release} />
      </Fit>
    </AccessGate>
  );
}

function SignSearch({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction, language } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const [facts, setFacts] = useState(() => readSignFacts(db, release, offer));
  useFocusEffect(
    useCallback(() => {
      setFacts(readSignFacts(db, release, offer));
    }, [db, release, offer]),
  );
  const [text, setText] = useState('');
  // The hits follow the field when nothing else is going on, so that it never waits for them.
  const search = useDeferredValue(text);
  const [most, setMost] = useState(drawn);
  const [scrolled, setScrolled] = useState(false);
  const [shown, setShown] = useState<string>();
  const hits = findSigns(facts.all, search, language);
  const open = new Set(facts.open.map(({ id }) => id));

  return (
    <View style={[styles.screen, { direction }]} testID="signs-search-page">
      <BookBar
        kind="back"
        scrolled={scrolled}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/signs');
        }}
      >
        <View style={styles.field}>
          <SearchField
            value={text}
            onChange={(next) => {
              setText(next);
              setMost(drawn);
            }}
            placeholder={t('signs.search.field')}
            clearLabel={t('coach.conversations.clear')}
            look={look}
            autoFocus
            testID="signs-search-field"
          />
        </View>
      </BookBar>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: insets.bottom + spacing.l * fit,
        }}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          setScrolled(contentOffset.y > 0);
          const left = contentSize.height - layoutMeasurement.height - contentOffset.y;
          if (left < nearEnd && most < hits.length) setMost(most + drawn);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityLiveRegion="polite" variant="muted" testID="signs-search-count">
          {search.trim() === ''
            ? t('signs.search.hint')
            : hits.length === 0
              ? t('signs.search.none', { search: search.trim() })
              : t('signs.count', { count: hits.length })}
        </AppText>
        {hits.length === 0 ? null : (
          <WhiteCard>
            {hits.slice(0, most).map((sign, index) => (
              <Fragment key={sign.id}>
                {index === 0 ? null : <Hairline start={78} />}
                <Hit
                  sign={sign}
                  facts={facts}
                  open={open.has(sign.id)}
                  onPress={() => {
                    if (open.has(sign.id)) setShown(sign.id);
                    else explainLock({ what: 'signs', target: { pathname: '/signs' } });
                  }}
                />
              </Fragment>
            ))}
          </WhiteCard>
        )}
      </ScrollView>
      <SignSheet
        signs={hits.filter(({ id }) => open.has(id))}
        shown={shown}
        onShow={setShown}
        onClose={() => {
          setShown(undefined);
        }}
        facts={facts}
        provisions={release.provisions}
      />
    </View>
  );
}

interface HitProps {
  sign: StoredRoadSign;
  facts: SignFacts;
  /** Whether the learner may study the sign. */
  open: boolean;
  onPress: () => void;
}

/** A sign that matches the search, with its code, its group and how well the learner knows it. */
function Hit({ sign, facts, open, onPress }: HitProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const state = facts.records.get(sign.id)?.state ?? 'new';
  const name = textIn(sign.name, language);
  const category = facts.groups.find((group) => group.category.id === sign.category)?.category;
  const line = [sign.code, category === undefined ? '' : textIn(category.name, language).text]
    .filter((part) => part !== '')
    .join(' · ');
  const spoken = `${name.text}, ${line}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        open ? `${spoken}, ${stateWord(state)}` : t('access.lockedWholeWay', { name: spoken })
      }
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 72 * fit,
          gap: 14 * fit,
          paddingVertical: 8 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
        },
      ]}
      testID={`signs-hit-${sign.id}`}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <SignTile sign={sign} room={[40, 40]} height={52} width={52} radius={13}>
            {open ? null : <LockCorner size={52 * fit} />}
          </SignTile>
          <View style={styles.text}>
            <ContentText language={name.language} style={[styles.name, !open && styles.muted]}>
              {name.text}
            </ContentText>
            <AppText style={styles.line}>{line}</AppText>
          </View>
          {open ? <SignStateSymbol state={state} size={22} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  field: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 21,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 19,
  },
});
