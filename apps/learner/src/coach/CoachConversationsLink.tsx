import { useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, fontSizes } from '../design/tokens';
import { partColours } from '../home/parts';
import { CoachDrawing } from '../practice/PracticeDrawings';
import type { CoachPart } from './coachPart';

interface CoachConversationsLinkProps {
  /** The part whose page the row stands on, whose colours the row and AI-coachen take. */
  part: Exclude<CoachPart, 'practice'>;
  /** The conversations that the row opens: all of them from Prov, those about road signs from Vägmärken. */
  count: number;
}

/**
 * The row AI-coachen on the start of an exam (S11) and the road sign library
 * (S18), which opens the coach's conversations (S45, SWR-APP-239): a white
 * card with the coach's drawing, its name, the number of conversations and
 * a chevron, in the part's colours. The pages show it only when it has
 * conversations to open; Övning has the same row among its ways to practise.
 */
export function CoachConversationsLink({ part, count }: CoachConversationsLinkProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const look = partColours[part];
  const line = t(
    part === 'signs' ? 'coach.conversations.roadSignCount' : 'coach.conversations.count',
    { count },
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('coach.conversations.title')}, ${line}`}
      onPress={() => {
        router.push({ pathname: '/coach/conversations', params: { part } });
      }}
      style={({ pressed }) => [
        styles.card,
        {
          minHeight: 70 * fit,
          borderRadius: 20 * fit,
          gap: 14 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
          paddingVertical: 12 * fit,
        },
        pressed && styles.pressed,
      ]}
      testID="coach-conversations-link"
    >
      <CoachDrawing size={44 * fit} colours={look} />
      <View style={styles.text}>
        <AppText style={styles.name}>{t('coach.conversations.title')}</AppText>
        <AppText style={styles.line} numberOfLines={1}>
          {line}
        </AppText>
      </View>
      <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  line: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
