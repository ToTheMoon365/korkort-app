import { isSaved, toggleSaved } from '@kortklar/local-store';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { selectionHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { useStore } from '../store/StoreProvider';

interface SaveToggleProps {
  packageId: string;
  questionId: string;
  /** The ink of a part, in which a round tool at the top of a question shows that it is saved (D-175). */
  roundInk?: string;
  /** Tells the screen that the learner saved the question or took it off the list, so that it can say so. */
  onChange?: (saved: boolean) => void;
}

/**
 * Saves the question, or takes it off the saved list, with one tap
 * (SWR-APP-006). It sits with the session's buttons, so it is there both on
 * the question and with its explanation. Give it the question's ID as its
 * key, so that it reads the state of each new question.
 */
export function SaveToggle({ packageId, questionId, roundInk, onChange }: SaveToggleProps) {
  const { t } = useTranslation();
  const db = useStore();
  const [saved, setSaved] = useState(() => isSaved(db, packageId, questionId));
  if (roundInk !== undefined) {
    return (
      <RoundTool
        role="togglebutton"
        label={t('practice.save')}
        checked={saved}
        fill={saved ? roundInk : undefined}
        onPress={() => {
          const next = toggleSaved(db, packageId, questionId, Date.now());
          setSaved(next);
          selectionHaptic();
          onChange?.(next);
        }}
        testID="save-question"
      >
        <Icon
          icon={saved ? BookmarkCheck : Bookmark}
          colour={saved ? colours.surface : colours.text}
          size={20}
        />
      </RoundTool>
    );
  }
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={t('practice.save')}
      accessibilityState={{ checked: saved }}
      onPress={() => {
        setSaved(toggleSaved(db, packageId, questionId, Date.now()));
      }}
      style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      testID="save-question"
    >
      <Icon
        icon={saved ? BookmarkCheck : Bookmark}
        colour={saved ? colours.accent : colours.mutedText}
      />
      <AppText>{saved ? t('practice.isSaved') : t('practice.save')}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.s,
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingHorizontal: spacing.s,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
