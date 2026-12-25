import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { spacing } from '../design/tokens';
import { useStudyPackage } from '../practice/useStudyPackage';
import { OfferRow } from '../purchase/OfferRow';

import { useAccount } from './AccountProvider';

/**
 * The account in the settings: sign in, or who is signed in, Hela vägen with
 * the last day of the access (SWR-APP-107), the change of address and sign
 * out (SWR-APP-081, SWR-APP-088). A development build without the API's
 * address signs in with the test server (D-137), and a release build without
 * it says that the sign-in is not open yet.
 */
export function AccountSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, apiUrl, signOut } = useAccount();
  const release = useStudyPackage();
  return (
    <View style={styles.section}>
      <AppText accessibilityRole="header" style={styles.title}>
        {t('account.title')}
      </AppText>
      {apiUrl === undefined ? (
        <AppText variant="muted">{t('account.unavailable')}</AppText>
      ) : state.status === 'signed in' ? (
        <>
          <AppText>{t('account.signedInAs', { email: state.email })}</AppText>
          {release === undefined ? null : <OfferRow release={release} />}
          <Button
            variant="secondary"
            label={t('account.changeEmail')}
            onPress={() => {
              router.push('/change-email');
            }}
          />
          <Button
            variant="secondary"
            label={t('account.signOut')}
            onPress={() => {
              void signOut();
            }}
          />
        </>
      ) : state.status === 'signed out' ? (
        <Button
          label={t('account.signIn')}
          onPress={() => {
            router.push('/sign-in');
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.s,
    marginTop: spacing.l,
  },
  title: {
    fontWeight: '600',
  },
});
