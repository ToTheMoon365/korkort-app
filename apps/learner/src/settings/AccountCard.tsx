import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, meaningColours, minTouchSize } from '../design/tokens';
import { RowGround, WhiteCard } from '../design/WhiteCard';
import { VerdictMark } from '../exam/VerdictMark';
import { CornerMark } from '../home/Marked';
import { useWaitingAnswers } from '../sync/waiting';

import { MailDrawing, rowArt } from './RowDrawings';
import { SettingRow } from './SettingRow';

/**
 * Konto in the settings (S24): the address that the learner signs in with,
 * which leads to its change (S25), whether the account has every answer
 * (SWR-APP-324), and at the foot the way out.
 */
export function AccountCard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  // An address that has changed since the page opened has a check on its drawing.
  const [before] = useState(email);
  return (
    <WhiteCard
      title={t('account.title')}
      end={<Saved />}
      foot={<SignOutRow onPress={onSignOut} />}
      testID="settings-account"
    >
      <SettingRow
        art={<MailDrawing size={rowArt * fit} />}
        mark={
          email === before ? null : (
            <CornerMark
              size={rowArt * fit}
              fill={meaningColours.good.mark}
              testID="settings-email-changed"
            >
              <Path
                d="M7.6 12.4l3 3 5.8-6.2"
                fill="none"
                stroke={colours.surface}
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </CornerMark>
          )
        }
        name={t('signIn.email')}
        line={email}
        onPress={() => {
          router.push('/change-email');
        }}
        testID="settings-email"
      />
    </WhiteCard>
  );
}

/** At the end of the card's head: that the account has everything, or how many answers wait for a connection. */
function Saved() {
  const { t } = useTranslation();
  const fit = useFit();
  const waiting = useWaitingAnswers();
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={[styles.saved, { gap: 6 * fit }]}
      testID="settings-saved"
    >
      {waiting === 0 ? (
        <VerdictMark passed size={16} />
      ) : (
        <Icon icon={RefreshCw} colour={colours.mutedText} size={15} strokeWidth={2.2} />
      )}
      <AppText style={styles.savedText}>
        {waiting === 0 ? t('settings.saved') : t('settings.waiting', { count: waiting })}
      </AppText>
    </View>
  );
}

/** Logga ut, under a line at the foot of the card. */
function SignOutRow({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.signOut,
        {
          minHeight: (minTouchSize + 2) * fit,
          marginTop: 2 * fit,
          borderTopWidth: fit,
          paddingHorizontal: 16 * fit,
        },
      ]}
      testID="settings-sign-out"
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <AppText variant="label" style={styles.signOutText}>
            {t('account.signOut')}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  saved: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  savedText: {
    flexShrink: 1,
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  signOut: {
    justifyContent: 'center',
    borderTopColor: '#f0ebe3',
  },
  signOutText: {
    color: colours.accent,
  },
});
