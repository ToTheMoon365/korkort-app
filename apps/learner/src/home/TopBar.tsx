import { useRouter } from 'expo-router';
import Settings from 'lucide-react-native/icons/settings';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '../design/BrandMark';
import { IconButton } from '../design/IconButton';
import { colours } from '../design/tokens';

/**
 * The top of the home screen and of the welcome sign: the mark and the name
 * at the start, and the settings at the end. The gear is the one icon
 * without a word on these screens, because it means settings on every
 * phone; the screen reader says its name.
 */
export function TopBar({ onSign = false }: { onSign?: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.bar}>
      <BrandLockup onSign={onSign} />
      <IconButton
        icon={Settings}
        label={t('start.settings')}
        colour={onSign ? colours.onSign : colours.text}
        pressedColour={onSign ? colours.accentPressed : colours.pressed}
        onPress={() => {
          router.push('/settings');
        }}
        testID="settings"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // The settings button's own space lines its icon up with the edge of the content.
    marginEnd: -12,
  },
});
