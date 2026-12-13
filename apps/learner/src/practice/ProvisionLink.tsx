import { formatSourceReference, type Provision } from '@kortklar/content-schema';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Scale from 'lucide-react-native/icons/scale';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, spacing } from '../design/tokens';

interface ProvisionLinkProps {
  provision: Provision;
  onOpen: (provisionId: string) => void;
}

/**
 * A provision from the release on the device, such as "Trafikförordningen
 * (1998:1276) 3 kap. 18 §", which opens its wording when tapped
 * (SWR-APP-011, SWR-APP-038). References are Swedish law, so they are
 * written in Swedish in every language.
 */
export function ProvisionLink({ provision, onOpen }: ProvisionLinkProps) {
  const { t } = useTranslation();
  const reference = formatSourceReference(provision);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={reference}
      accessibilityHint={t('practice.openProvision')}
      onPress={() => {
        onOpen(provision.id);
      }}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Icon icon={Scale} colour={colours.accent} />
      <ContentText language="sv" style={styles.text}>
        {reference}
      </ContentText>
      <Icon icon={ChevronRight} directional colour={colours.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: minTouchSize,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  text: {
    flex: 1,
    color: colours.accent,
    textDecorationLine: 'underline',
  },
});
