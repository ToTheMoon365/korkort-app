import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import { useTranslation } from 'react-i18next';

import { examStepHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours } from '../design/tokens';

/**
 * The way from a question to the overview, in an exam (S12) and in its review
 * (S15): the first of the round tools, so that the others keep the places
 * that they have in practice, also on a question without it (D-187).
 */
export function OverviewButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <RoundTool
      label={t('exam.overview')}
      haptic={examStepHaptic}
      onPress={onPress}
      testID="open-overview"
    >
      <Icon icon={LayoutGrid} colour={colours.text} size={20} />
    </RoundTool>
  );
}
