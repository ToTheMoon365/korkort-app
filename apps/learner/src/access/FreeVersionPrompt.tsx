// The popup of the free version (C53, D-193): once on Home, it tells a learner
// without access what they have, instead of a notice that always stood
// there (SWR-APP-265). It comes once without an account, and once for an
// account with the free version. After that the locks say the rest (C52).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { InstalledRelease } from '@teoriproffs/local-store';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { colours } from '../design/tokens';
import { useCalm, useWindowTurn } from '../design/windowTurn';
import { useStore } from '../store/StoreProvider';
import { useAccessChecked } from '../sync/SyncProvider';

import { freeVersionTold, type FreeAccess } from './freeVersionTold';
import { RowArt, type RowPart } from './RowArt';
import { useAccess } from './useAccess';
import { versionsOf } from './versions';

export function FreeVersionPrompt({
  release,
  open,
}: {
  release: InstalledRelease;
  /** Whether Home is in view, and nothing covers it. */
  open: boolean;
}) {
  const access = useAccess();
  const checked = useAccessChecked();
  // An account's access is known once its first sync has ended.
  if (access !== 'signed out' && !(access === 'none' && checked)) return null;
  return <Prompt key={access} release={release} access={access} open={open} />;
}

function Prompt({
  release,
  access,
  open,
}: {
  release: InstalledRelease;
  access: FreeAccess;
  open: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const fit = useFit();
  const [closed, setClosed] = useState(() => freeVersionTold.has(access));
  const [versions] = useState(() => versionsOf(db, release));
  const shown = useWindowTurn(open && !closed);
  const takesTap = useCalm(shown);
  const account = access === 'none';

  function close(): boolean {
    if (!takesTap()) return false;
    freeVersionTold.note(access);
    setClosed(true);
    return true;
  }

  return (
    <Sheet
      open={shown}
      onClose={close}
      title={t(account ? 'freeVersion.account' : 'freeVersion.trying')}
      action={{ label: t('freeVersion.goOn'), onPress: close, testID: 'free-version-go-on' }}
      quiet={{
        label: account ? t('lock.seeWholeWay') : t('account.signIn'),
        onPress: () => {
          if (close()) router.push(account ? '/purchase' : '/sign-in');
        },
        testID: account ? 'free-version-whole-way' : 'free-version-sign-in',
      }}
      testID="free-version"
    >
      <AppText style={{ marginTop: 6 * fit }}>{t('freeVersion.holds')}</AppText>
      <View
        style={[
          styles.card,
          { borderRadius: 20 * fit, marginTop: 12 * fit, paddingVertical: 4 * fit },
        ]}
      >
        <Row part="practice" text={t('freeVersion.practice', { count: versions.practice.free })} />
        <Row part="exam" text={t('freeVersion.exam', { count: versions.exam.free })} />
        <Row part="book" text={t('freeVersion.moments', { count: versions.moment.free })} />
        {versions.signs.free === 0 ? null : (
          <Row part="signs" text={t('freeVersion.signs', { count: versions.signs.free })} />
        )}
        {account ? (
          <Row part="coach" text={t('freeVersion.coach', { count: versions.coach.free })} />
        ) : null}
      </View>
      <AppText style={[styles.more, { marginTop: 14 * fit }]}>
        {t(account ? 'freeVersion.withWholeWay' : 'freeVersion.withAccount')}
      </AppText>
    </Sheet>
  );
}

/** One thing that the free version holds, with the drawing of its part. */
function Row({ part, text }: { part: RowPart; text: string }) {
  const fit = useFit();
  return (
    <View
      style={[styles.row, { minHeight: 54 * fit, gap: 12 * fit, paddingHorizontal: 12 * fit }]}
      accessible
    >
      <RowArt part={part} />
      <AppText style={styles.text}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
  more: {
    color: colours.mutedText,
    fontSize: 15,
  },
});
