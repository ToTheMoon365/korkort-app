import { giveStopReason, replyToSurvey } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Modal, StyleSheet, View } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { useWindowTurn } from '../design/windowTurn';
import { useLaunched } from '../launch/LaunchCover';
import { useStore } from '../store/StoreProvider';
import { noteChange } from '../sync/changes';
import { useSyncedAccess } from '../sync/SyncProvider';
import { sessionGapMs } from '../telemetry/telemetry';

import { BreakPrompt } from './BreakPrompt';
import {
  closePrompt,
  leaveApp,
  noteReach,
  promptOf,
  returnToApp,
  startPrompts,
  subscribe,
  type Reach,
} from './prompts';
import { SurveyPrompt } from './SurveyPrompt';

/** The random bytes of an ID. */
const idBytes = 10;

const clock = () => ({ now: Date.now(), random: getRandomBytes(idBytes) });

/**
 * Asks the learner, over the screen where the app starts, for the reason
 * after a break (S23, SWR-APP-121) or to answer a survey (S22,
 * SWR-APP-120), as prompts.ts decides. A reply waits on the device and goes
 * to the API with the next sync, which it asks for at once. A prompt opens
 * only after the launch screen, so that it never slides over it (S29), and
 * after the popup of an exam that the learner left (D-188).
 */
export function StartPrompts() {
  const { t } = useTranslation();
  const db = useStore();
  const { state, apiUrl } = useAccount();
  const { owner } = useSyncedAccess();
  const prompt = useSyncExternalStore(subscribe, () => promptOf(db));
  const launched = useLaunched();
  const shown = useWindowTurn(launched && prompt !== undefined);
  const [thanks, setThanks] = useState<'survey' | 'break'>();

  const reach: Reach =
    apiUrl === undefined || state.status === 'signed out' || owner === false
      ? 'no'
      : state.status === 'signed in' && owner === true
        ? 'yes'
        : 'unknown';

  useEffect(() => {
    startPrompts(db, Date.now(), getRandomBytes(idBytes));
    let backgroundSince: number | undefined;
    const subscription = AppState.addEventListener('change', (next) => {
      const now = Date.now();
      if (next === 'background') {
        backgroundSince ??= now;
        leaveApp(db, now);
      } else if (next === 'active') {
        returnToApp(
          db,
          now,
          backgroundSince !== undefined && now - backgroundSince >= sessionGapMs,
        );
        backgroundSince = undefined;
      }
    });
    return () => {
      subscription.remove();
    };
  }, [db]);

  useEffect(() => {
    noteReach(db, reach);
  }, [db, reach]);

  function close() {
    setThanks(undefined);
    closePrompt(db);
  }

  /** The back button of Android dismisses a survey, and skips the question after a break. */
  function back() {
    if (thanks === undefined && prompt?.kind === 'survey') {
      replyToSurvey(db, prompt.survey.id, null, clock());
      noteChange();
    }
    close();
  }

  return (
    <Modal visible={shown} animationType="slide" onRequestClose={back}>
      <Screen>
        {thanks !== undefined ? (
          <View style={styles.thanks}>
            <AppText accessibilityRole="alert">
              {thanks === 'survey' ? t('survey.thanks') : t('breakReason.thanks')}
            </AppText>
            <Button
              label={thanks === 'survey' ? t('survey.close') : t('breakReason.close')}
              onPress={close}
              testID="prompt-close"
            />
          </View>
        ) : prompt?.kind === 'survey' ? (
          <SurveyPrompt
            key={prompt.survey.id}
            survey={prompt.survey}
            onReply={(answers) => {
              replyToSurvey(db, prompt.survey.id, answers, clock());
              noteChange();
              if (answers === null) close();
              else setThanks('survey');
            }}
          />
        ) : prompt?.kind === 'break' ? (
          <BreakPrompt
            onAnswer={(answer) => {
              if (answer === null) {
                close();
                return;
              }
              giveStopReason(db, { occasion: 'break', ...answer }, clock());
              noteChange();
              setThanks('break');
            }}
          />
        ) : null}
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  thanks: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.l,
  },
});
