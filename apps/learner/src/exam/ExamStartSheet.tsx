// S11, the start of an exam in a sheet (startSheet in exam.js in
// docs/06-ux/mockups/src/home, D-184): Prov's drawing, what the exam is and
// why it comes now, its facts, the time that the learner chooses, and the two
// rules that hold until it is handed in. The time is a fact until the learner
// taps it: then the times show under it, the normal one first.
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { useCountWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { Fact, Facts, factStyles } from '../design/Facts';
import { useFit } from '../design/fit';
import { selectionHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { Sheet } from '../design/Sheet';
import { colours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';

import { timeLimitsOf, type ExamOffer } from './examOffer';

const look = partColours.exam;

interface ExamStartSheetProps {
  open: boolean;
  exam: ExamOffer;
  /** The number of test areas that the questions come from. */
  areas: number;
  /** Whether the package has enough questions for the exam. */
  ready: boolean;
  /** Why the plan has an exam now, from Din plan and Home (D-170). */
  why: string | undefined;
  note: string | undefined;
  /** The place of the chosen time among the times of the exam. */
  time: number;
  onTime: (place: number) => void;
  onStart: () => void;
  onClose: () => void;
}

export function ExamStartSheet({
  open,
  exam,
  areas,
  ready,
  why,
  note,
  time,
  onTime,
  onStart,
  onClose,
}: ExamStartSheetProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const countWord = useCountWord();
  const { format, free } = exam;
  const limits = timeLimitsOf(exam);
  const text = free
    ? t('exam.page.freeLine')
    : (why ??
      t('exam.sheet.why', {
        areas: t('practice.page.areaCount', { count: areas, word: countWord(areas) }),
      }));
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t(free ? 'exam.page.freeExam' : 'home.next.examTitle')}
      art={
        <View
          style={[styles.art, { width: 56 * fit, height: 56 * fit, borderRadius: 15 * fit }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <PartDrawing part="exam" size={56 * fit} />
        </View>
      }
      action={{ label: t('exam.start'), onPress: onStart, disabled: !ready, testID: 'start-exam' }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'exam-not-now' }}
      note={note}
      testID="exam-sheet"
    >
      <AppText style={{ marginTop: 6 * fit }} testID="exam-sheet-why">
        {ready ? text : t('exam.tooFewQuestions')}
      </AppText>
      <Facts testID="exam-sheet-facts">
        <Fact
          first
          name={t('plan.sheet.questions')}
          value={
            format.scored === format.questions
              ? String(format.questions)
              : t('plan.sheet.questionsValue', {
                  questions: format.questions,
                  scored: format.scored,
                })
          }
        />
        <Fact
          name={t('plan.sheet.pass')}
          value={t('plan.sheet.passValue', { passMark: format.passMark })}
        />
        {limits.length === 1 ? (
          <Fact
            name={t('plan.sheet.time')}
            value={t('exam.minutes', { count: format.timeLimitMinutes })}
          />
        ) : (
          <TimeFact limits={limits} time={time} onTime={onTime} />
        )}
      </Facts>
      <AppText style={[styles.rules, { marginTop: 12 * fit }]} testID="exam-sheet-rules">
        {t('exam.sheet.rules')}
      </AppText>
    </Sheet>
  );
}

/** The time of the exam (SWR-APP-022): a fact that a tap opens into the normal time and the extended ones. */
function TimeFact({
  limits,
  time,
  onTime,
}: {
  limits: readonly number[];
  time: number;
  onTime: (place: number) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const [open, setOpen] = useState(false);
  const name = t('plan.sheet.time');
  const value = t('exam.minutes', { count: limits[time] ?? limits[0] ?? 0 });
  // The chevron turns as a chapter's does in Teorikunskap.
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: 200 }) }],
  }));
  return (
    <View style={factStyles.line}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${value}`}
        accessibilityHint={t('exam.sheet.timeHint')}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          setOpen(!open);
        }}
        style={[factStyles.row, { minHeight: 48 * fit, gap: 12 * fit }]}
        testID="exam-time"
      >
        <AppText style={factStyles.name}>{name}</AppText>
        <View style={[styles.value, { gap: 4 * fit }]}>
          <AppText style={[factStyles.value, styles.accent]}>{value}</AppText>
          <Animated.View style={chevron}>
            <Icon icon={ChevronDown} colour={colours.accent} size={18} strokeWidth={2.4} />
          </Animated.View>
        </View>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)} style={{ paddingBottom: 12 * fit }}>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t('exam.timeChoice')}
            style={[styles.times, { gap: 8 * fit }]}
          >
            {limits.map((minutes, place) => {
              const chosen = place === time;
              return (
                <Pressable
                  key={minutes}
                  accessibilityRole="radio"
                  accessibilityLabel={t(place === 0 ? 'exam.normalTime' : 'exam.extendedTime', {
                    time: t('exam.minutes', { count: minutes }),
                  })}
                  accessibilityState={{ checked: chosen }}
                  hitSlop={{ top: 2 * fit, bottom: 2 * fit }}
                  onPress={() => {
                    if (!chosen) selectionHaptic();
                    onTime(place);
                  }}
                  style={({ pressed }) => [
                    styles.time,
                    {
                      minHeight: 44 * fit,
                      borderRadius: 12 * fit,
                      borderWidth: chosen ? 2 : 1.5,
                    },
                    pressed && !chosen && styles.pressed,
                    chosen && { borderColor: look.line, backgroundColor: look.tint },
                  ]}
                  testID={`exam-time-${String(minutes)}`}
                >
                  <AppText style={[styles.timeText, chosen && { color: look.ink }]}>
                    {t('plan.session.minutes', { minutes })}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <AppText style={[styles.rules, { marginTop: 10 * fit }]}>
            {t('exam.sheet.extended', {
              times: limits
                .slice(1)
                .map(String)
                .reduce((first, second) => t('exam.sheet.and', { first, second })),
            })}
          </AppText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
  },
  rules: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  value: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accent: {
    color: colours.accent,
  },
  times: {
    flexDirection: 'row',
  },
  time: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#ddd6ca',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  timeText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
});
