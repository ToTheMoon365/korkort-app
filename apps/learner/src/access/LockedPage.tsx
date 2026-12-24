// The page of something locked (D-193), for a learner who comes to it another
// way than by a press on its lock, such as from a link or when the access
// ends while the page is open. It says the same as the popup (C52), with the
// button at the foot of the page.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { colours, pageMargin, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

import { LockArt, lockColours, TwoVersions } from './LockExplained';
import { offerFor, signInFor, type AccessLock, type LockedFunction } from './locks';
import { useLockWords } from './lockWords';
import { useAccess } from './useAccess';
import { versionsOf } from './versions';

interface LockedPageProps {
  what: AccessLock | 'progress';
  /** The function that the page shows once it is open (SWR-APP-152, SWR-APP-312). */
  target?: LockedFunction;
}

/** The page of a locked part. While the app checks the access, it only has its bar. */
export function LockedPage(props: LockedPageProps) {
  return (
    <Fit>
      <Page {...props} />
    </Fit>
  );
}

function Page({ what, target }: LockedPageProps) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();
  const fit = useFit();
  const access = useAccess();
  const wordsOf = useLockWords();
  const [versions] = useState(() => (release === undefined ? undefined : versionsOf(db, release)));
  const { title, text, holds } = wordsOf(what, access, versions);
  const look = lockColours(what);
  const names = {
    practice: t('home.parts.practice'),
    exam: t('home.parts.exam'),
    moment: t('home.parts.book'),
    signs: t('home.parts.signs'),
    score: t('start.progress'),
    progress: t('start.progress'),
  };
  const signsIn = access === 'signed out' && what === 'progress';
  return (
    <View style={[styles.page, { direction }]} testID="locked-page">
      <BookBar
        kind="back"
        scrolled={false}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      >
        <PartTag label={names[what]} pill={look.pill} ink={look.ink} />
      </BookBar>
      {access === 'checking' ? null : (
        <>
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: pageMargin * fit,
              paddingTop: spacing.l * fit,
              paddingBottom: spacing.l * fit,
            }}
          >
            <LockArt what={what} />
            <AppText
              variant="title"
              accessibilityRole="header"
              style={{ marginTop: spacing.m * fit }}
            >
              {title}
            </AppText>
            <AppText style={{ marginTop: 6 * fit }} testID="lock-text">
              {text}
            </AppText>
            {holds === undefined ? null : <TwoVersions {...holds} look={look} />}
          </ScrollView>
          <BookFooter
            label={signsIn ? t('account.signIn') : t('lock.seeWholeWay')}
            onPress={() => {
              router.push(signsIn ? signInFor(target) : offerFor(target));
            }}
            testID={signsIn ? 'lock-sign-in' : 'lock-whole-way'}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colours.background,
  },
});
