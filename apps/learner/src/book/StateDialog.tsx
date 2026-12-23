import type { LocalizedText } from '@teoriproffs/content-schema';
import type { MomentState } from '@teoriproffs/core';
import X from 'lucide-react-native/icons/x';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, fontSizes, minTouchSize, partSizes, spacing } from '../design/tokens';
import { useOpenWindow } from '../design/windowTurn';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { CheckOutcome } from './book';
import { stateLooks } from './bookColours';
import { StateSymbol } from './StateSymbol';
import { useStateWord } from './stateWords';

/** The dialog comes and goes in 240 ms on the curve of the system's sheets. */
const motion = { duration: 240, easing: Easing.bezier(0.32, 0.72, 0, 1) } as const;
/** How far the dialog rises as it comes, in dp. */
const riseBy = 12;

/**
 * Moves the dialog in or out, from 0, gone, to 1, shown, and calls `closed`
 * when it has gone. A worklet at the top, so that the React Compiler leaves it.
 */
function dialogMotion(open: boolean, closed: () => void): number {
  const finish = (finished?: boolean) => {
    'worklet';
    if (finished === true && !open) scheduleOnRN(closed);
  };
  return withTiming(open ? 1 : 0, { ...motion, reduceMotion: ReduceMotion.Never }, finish);
}

/** The key of each state's texts. */
const textKey: Readonly<Record<MomentState, 'understood' | 'partly' | 'not' | 'none'>> = {
  understood: 'understood',
  'partly understood': 'partly',
  'not understood': 'not',
  'not done': 'none',
};

interface StateDialogProps {
  state: MomentState;
  /** The moment's name. */
  name: LocalizedText;
  outcome: CheckOutcome;
  /** Closes the dialog, after it has gone out. */
  onClosed: () => void;
  /** Opens the moment's lesson, while the dialog goes at once. */
  onLesson: () => void;
  /** Starts the moment's check, while the dialog goes at once. */
  onCheck: () => void;
}

/**
 * What a state means (C34, SWR-APP-184, D-159): a dialog in the middle of
 * the screen over a dimmed Boken, whose head has the state's soft colour,
 * symbol and word, and a cross. Under the head stand the moment, what its
 * latest check showed and what the state means, and the questions answered
 * wrong, without their answers, so that the learner reads the lesson for
 * them. The button reads the lesson, or closes the dialog when the moment is
 * understood, and the link starts the check. A tap outside, the cross, the
 * phone's Back and the screen reader's escape gesture close it. It rises
 * 12 dp as it fades in, and with reduced motion it only fades.
 */
export function StateDialog({
  state,
  name,
  outcome,
  onClosed,
  onLesson,
  onCheck,
}: StateDialogProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const { height } = useWindowDimensions();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const stateWord = useStateWord();
  const look = stateLooks[state];
  const key = textKey[state];
  const moment = textIn(name, language);
  const understood = state === 'understood';
  const done = state !== 'not done';
  const [open, setOpen] = useState(true);
  useOpenWindow(true);
  const on = useSharedValue(0);

  useEffect(() => {
    on.set(dialogMotion(open, onClosed));
  }, [open, on, onClosed]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: on.get() }));
  const dialogStyle = useAnimatedStyle(() => ({
    opacity: on.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - on.get()) * riseBy * fit }],
  }));

  function close() {
    setOpen(false);
  }

  const result = done
    ? t('book.meaning.result', { right: outcome.right, total: outcome.total })
    : t('book.meaning.noCheck');

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <View style={[styles.root, { direction, padding: spacing.l * fit }]} testID="state-dialog">
        <Animated.View style={[styles.scrim, scrimStyle]}>
          {/* Screen readers close the dialog with its cross, Back or the escape gesture. */}
          <Pressable
            style={styles.fill}
            accessible={false}
            importantForAccessibility="no"
            onPress={close}
            testID="state-dialog-scrim"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.dialog,
            { borderRadius: 28 * fit, maxHeight: height - 2 * spacing.xl * fit },
            dialogStyle,
          ]}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
        >
          <View
            style={[
              styles.head,
              {
                backgroundColor: look.head,
                minHeight: 72 * fit,
                gap: 12 * fit,
                paddingStart: 20 * fit,
                paddingEnd: 12 * fit,
              },
            ]}
          >
            <StateSymbol state={state} size={36} />
            <AppText
              accessibilityRole="header"
              style={[styles.title, { color: look.ink }]}
              testID="state-dialog-title"
            >
              {stateWord(state)}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('book.meaning.close')}
              onPress={close}
              hitSlop={((minTouchSize - 40) / 2) * fit}
              style={({ pressed }) => [
                styles.close,
                { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit },
                pressed && styles.closePressed,
              ]}
              testID="state-dialog-close"
            >
              <Icon icon={X} size={22} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.body}
            contentContainerStyle={{
              paddingTop: 18 * fit,
              paddingHorizontal: 20 * fit,
              paddingBottom: spacing.xs * fit,
            }}
            alwaysBounceVertical={false}
            overScrollMode="never"
          >
            <ContentText language={moment.language} style={styles.moment}>
              {moment.text}
            </ContentText>
            <AppText style={[styles.meaning, { marginTop: 6 * fit }]} testID="state-dialog-meaning">
              <AppText style={styles.result}>{result}</AppText> {t(`book.meaning.${key}`)}
            </AppText>
            {outcome.missed.length > 0 ? (
              <View testID="state-dialog-missed">
                <AppText
                  accessibilityRole="header"
                  style={[styles.practise, { color: look.ink, marginTop: spacing.m * fit }]}
                >
                  {t('book.meaning.practise')}
                </AppText>
                {outcome.missed.map((question, index) => {
                  const text = textIn(question.text, language);
                  return (
                    <View
                      key={question.id}
                      style={[styles.item, { gap: spacing.s * fit, marginTop: 6 * fit }]}
                    >
                      <AppText style={[styles.question, { minWidth: 18 * fit }]}>
                        {`${String(index + 1)}.`}
                      </AppText>
                      <ContentText language={text.language} style={[styles.question, styles.grow]}>
                        {text.text}
                      </ContentText>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </ScrollView>
          <View style={{ paddingTop: spacing.m * fit, paddingHorizontal: 20 * fit }}>
            <Button
              label={understood ? t('book.done') : t('book.readLesson')}
              onPress={understood ? close : onLesson}
              testID="state-dialog-main"
            />
            <View
              style={[
                styles.quiet,
                { minHeight: minTouchSize * fit, marginVertical: spacing.xs * fit },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                onPress={onCheck}
                style={[
                  styles.link,
                  {
                    minHeight: minTouchSize * fit,
                    minWidth: minTouchSize * fit,
                    paddingHorizontal: spacing.m * fit,
                  },
                ]}
                testID="state-dialog-check"
              >
                {({ pressed }) => (
                  <>
                    <PressGround pressed={pressed} start={0} end={0} />
                    <AppText variant="label" style={styles.accent}>
                      {done ? t('book.takeAgain') : t('book.takeCheck')}
                    </AppText>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colours.overlay,
  },
  fill: {
    flex: 1,
  },
  dialog: {
    overflow: 'hidden',
    backgroundColor: colours.background,
    boxShadow: '0 24px 56px rgba(30, 42, 59, 0.22)',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '600',
  },
  close: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  closePressed: {
    backgroundColor: colours.surface,
  },
  body: {
    flexGrow: 0,
  },
  moment: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
  },
  meaning: {
    color: colours.text,
  },
  result: {
    fontWeight: '600',
  },
  practise: {
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  question: {
    fontSize: partSizes.moment,
  },
  grow: {
    flex: 1,
  },
  quiet: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    justifyContent: 'center',
  },
  accent: {
    color: colours.accent,
    textAlign: 'center',
  },
});
