import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { spacing } from '../design/tokens';
import { inDevelopment } from '../signIn/testServer';

import { useAccount } from './AccountProvider';

/**
 * The account in the settings: sign in, or who is signed in, access and
 * purchase (S28), the change of address and sign out (SWR-APP-081,
 * SWR-APP-088, SWR-APP-099). A development build without the API's address
 * signs in with the test server, and then shows only the address and sign
 * out, which need no server (D-137).
 */
export function AccountSection() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, apiUrl, signOut } = useAccount();
  const testing = apiUrl === undefined && inDevelopment();
  return (
    <View style={styles.section}>
      <AppText accessibilityRole="header" style={styles.title}>
        {t('account.title')}
      </AppText>
      {apiUrl === undefined && !testing ? (
        <AppText variant="muted">{t('account.unavailable')}</AppText>
      ) : state.status === 'signed in' ? (
        <>
          <AppText>{t('account.signedInAs', { email: state.email })}</AppText>
          {testing ? null : (
            <>
              <Button
                variant="secondary"
                label={t('purchase.title')}
                onPress={() => {
                  router.push('/purchase');
                }}
              />
              <Button
                variant="secondary"
                label={t('account.changeEmail')}
                onPress={() => {
                  router.push('/change-email');
                }}
              />
            </>
          )}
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
