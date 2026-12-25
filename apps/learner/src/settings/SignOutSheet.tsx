import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { SheetNote } from '../design/SheetNote';
import type { LearnerAnswers } from '../newLearner/answers';
import { LearnerCard } from '../newLearner/LearnerCard';
import { useLearnerOnCard } from '../newLearner/learnerOnCard';
import { useWaitingAnswers } from '../sync/waiting';

/**
 * The question before the learner signs out (S24, SWR-APP-323), with their
 * card: all that they have done stays with the account, and the answers that
 * have not been sent go there when they sign in here again.
 */
export function SignOutSheet({
  open,
  onClose,
  learner,
  onSignOut,
}: {
  open: boolean;
  onClose: () => void;
  learner: LearnerAnswers;
  onSignOut: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const card = useLearnerOnCard(learner);
  const waiting = useWaitingAnswers();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('settings.signOut.title')}
      line={t('settings.signOut.text')}
      art={
        <View style={{ marginStart: -10 * fit, marginBottom: -2 * fit }}>
          <LearnerCard width={112 * fit} {...card} />
        </View>
      }
      action={{ label: t('account.signOut'), onPress: onSignOut, testID: 'sign-out-confirm' }}
      quiet={{ label: t('practice.cancel'), onPress: onClose, testID: 'sign-out-cancel' }}
      testID="sign-out-sheet"
    >
      {waiting === 0 ? null : (
        <SheetNote
          icon={RefreshCw}
          text={t('settings.signOut.waiting', { count: waiting })}
          top={14}
          testID="sign-out-waiting"
        />
      )}
    </Sheet>
  );
}
