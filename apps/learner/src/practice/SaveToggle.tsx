import { isSaved, toggleSaved } from '@kortklar/local-store';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../design/Icon';
import { RoundTool } from '../design/RoundTool';
import { colours } from '../design/tokens';
import { useStore } from '../store/StoreProvider';

interface SaveToggleProps {
  packageId: string;
  questionId: string;
  /** The ink of the part, in which the tool shows that the question is saved (D-175). */
  ink: string;
  /** The haptic of the page's tools, when it is not the light tick of a tool. */
  haptic?: () => void;
  /** Tells the screen that the learner saved the question or took it off the list, so that it can say so. */
  onChange: (saved: boolean) => void;
}

/**
 * Saves the question, or takes it off the saved list, with one tap
 * (SWR-APP-006): a round tool at the top of the question (D-175), which is
 * there with its explanation too. Give it the question's ID as its key, so
 * that it reads the state of each new question.
 */
export function SaveToggle({ packageId, questionId, ink, haptic, onChange }: SaveToggleProps) {
  const { t } = useTranslation();
  const db = useStore();
  const [saved, setSaved] = useState(() => isSaved(db, packageId, questionId));
  return (
    <RoundTool
      role="togglebutton"
      label={t('practice.save')}
      checked={saved}
      fill={saved ? ink : undefined}
      haptic={haptic}
      onPress={() => {
        const next = toggleSaved(db, packageId, questionId, Date.now());
        setSaved(next);
        onChange(next);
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
