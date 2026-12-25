import { useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Fit } from '../design/fit';
import { WelcomeTour } from '../welcome/WelcomeTour';

/**
 * The welcome tour again, from the settings (SWR-APP-320): the one of the
 * first start, whose last button says that the learner is done. Every way out
 * of it leads back to the settings.
 */
export function TourScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  function leave() {
    // A second tap while the page goes out leaves nothing more.
    if (!navigation.isFocused()) return;
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }
  return (
    <Fit>
      <WelcomeTour onStart={leave} done={t('settings.done')} />
    </Fit>
  );
}
