// The sheet of a step of today's session (C43, SWR-APP-206 to SWR-APP-208,
// D-170). A tap on a step to come opens it over Din plan: the drawing of its
// part, its name, its kind, and why the plan has it, from the learner's data;
// for an exam simulation its facts, and for the mistakes of an exam their
// test areas, with a link to those questions in the exam's review. Börja
// starts that step, also a later one, which the note then says, and Inte nu
// closes the sheet.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStateWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Sheet } from '../design/Sheet';
import { colours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';

import { Flag, meaningOfState } from './Flag';
import type { PlanFacts } from './planFacts';
import { reasonOf, type SessionRow, type StepReason } from './planView';
import { momentQuestions, useStepText } from './stepText';

/** A step of today's session that the learner has not done yet. */
export type PlannedRow = Extract<SessionRow, { kind: 'planned' }>;

/** The key of the text of each reason that has one of its own. */
const reasonKeys = {
  'plan order': 'plan.sheet.reason.planOrder',
  questions: 'plan.sheet.reason.questions',
  repetition: 'plan.sheet.reason.repetition',
  weak: 'plan.sheet.reason.weak',
} as const;

export function StepSheet({
  row,
  open,
  facts,
  exam,
  areaName,
  mistakes,
  now,
  onStart,
  onQuestions,
  onClose,
}: {
  /** The step shown, which stays while the sheet goes out. */
  row: PlannedRow | undefined;
  open: boolean;
  facts: PlanFacts;
  /** The format of an exam simulation. */
  exam: { questions: number; scored: number; passMark: number; timeLimitMinutes: number };
  /** The name of a test area in the learner's language. */
  areaName: (area: string) => string;
  /** The mistakes of the latest exam by test area, the most first, for a step of mistakes. */
  mistakes: readonly { area: string; count: number }[];
  /** The step of now, which the note names when the step shown comes after it. */
  now: PlannedRow | undefined;
  onStart: () => void;
  /** Opens the questions of the mistakes in the review of their exam. */
  onQuestions: (() => void) | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const stateWord = useStateWord();
  const words = useStepText(facts, exam.questions);
  if (row === undefined) return null;
  const { step } = row;
  const text = words.planned(step, row.minutes);
  const reason = reasonOf(step, facts);
  const minutes = t('plan.session.minutes', { minutes: row.minutes });
  // A moment shows its state, as Boken does; another step its flag or what it holds.
  const state = step.kind === 'moment' ? (facts.states.get(step.moment) ?? 'not done') : undefined;
  const flag =
    state === undefined
      ? text.flag
      : { meaning: meaningOfState[state], text: stateWord(state), state };
  const kind = [step.kind === 'moment' ? undefined : text.what, minutes]
    .filter((part): part is string => part !== undefined)
    .join(' · ');
  const later = now !== undefined && !row.first ? words.planned(now.step, now.minutes) : undefined;
  const ongoing = step.kind === 'exam' && facts.examInProgress !== undefined;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={text.name}
      art={
        <View
          style={[styles.art, { width: 56 * fit, height: 56 * fit, borderRadius: 15 * fit }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <PartDrawing part={text.part} size={56 * fit} />
        </View>
      }
      action={{
        label:
          step.kind === 'exam'
            ? t(ongoing ? 'plan.sheet.continueExam' : 'plan.sheet.startExam')
            : t('home.start'),
        onPress: onStart,
        testID: 'step-sheet-start',
      }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'step-sheet-not-now' }}
      note={later === undefined ? undefined : t('plan.sheet.later', { now: later.name })}
      testID="step-sheet"
    >
      <View style={[styles.kind, { gap: 8 * fit, marginTop: 4 * fit }]} testID="step-sheet-kind">
        {flag === undefined ? null : (
          <Flag meaning={flag.meaning} text={flag.text} state={flag.state} />
        )}
        <AppText style={styles.kindText}>{kind}</AppText>
      </View>
      <AppText style={[styles.reason, { marginTop: 6 * fit }]} testID="step-sheet-reason">
        {reasonText(reason)}
      </AppText>
      {step.kind === 'exam' ? (
        <Facts
          rows={[
            [
              t('plan.sheet.questions'),
              t('plan.sheet.questionsValue', { questions: exam.questions, scored: exam.scored }),
            ],
            [t('plan.sheet.time'), t('exam.minutes', { count: exam.timeLimitMinutes })],
            [t('plan.sheet.pass'), t('plan.sheet.passValue', { passMark: exam.passMark })],
          ]}
        />
      ) : null}
      {step.kind === 'mistakes' && mistakes.length > 0 ? (
        <Facts
          rows={mistakes.map(({ area, count }) => [
            areaName(area),
            t('plan.steps.mistakesFlag', { count }),
          ])}
          wrong
          link={
            onQuestions === undefined
              ? undefined
              : {
                  label: t('plan.sheet.seeQuestions', { count: step.questions.length }),
                  onPress: onQuestions,
                }
          }
        />
      ) : null}
    </Sheet>
  );

  function reasonText(reason: StepReason): string {
    switch (reason.kind) {
      case 'weakest area':
      case 'area order':
      case 'plan order':
      case 'check showed': {
        const why =
          reason.kind === 'check showed'
            ? t(
                reason.state === 'understood'
                  ? 'plan.sheet.reason.understood'
                  : reason.state === 'partly understood'
                    ? 'plan.sheet.reason.partly'
                    : 'plan.sheet.reason.not',
              )
            : reason.kind === 'plan order'
              ? t(reasonKeys[reason.kind])
              : t(
                  reason.kind === 'weakest area'
                    ? 'plan.sheet.reason.weakestArea'
                    : 'plan.sheet.reason.areaOrder',
                  { area: areaName(reason.area) },
                );
        const what = t(
          reason.lesson ? 'plan.sheet.reason.lessonWhat' : 'plan.sheet.reason.checkWhat',
          {
            questions: momentQuestions,
          },
        );
        return `${why} ${what}`;
      }
      case 'mistakes':
        return t(
          reason.day === 'today'
            ? 'plan.sheet.reason.mistakesToday'
            : reason.day === 'yesterday'
              ? 'plan.sheet.reason.mistakesYesterday'
              : 'plan.sheet.reason.mistakesEarlier',
        );
      case 'checks':
        return t(
          reason.day === 'today'
            ? 'plan.sheet.reason.checksToday'
            : reason.day === 'yesterday'
              ? 'plan.sheet.reason.checksYesterday'
              : 'plan.sheet.reason.checksEarlier',
        );
      case 'exam':
        return t(reason.ongoing ? 'plan.sheet.reason.examOngoing' : 'plan.sheet.reason.exam');
      case 'warm-up':
        return t(
          reason.testDay ? 'plan.sheet.reason.warmUpTestDay' : 'plan.sheet.reason.warmUpBack',
        );
      case 'questions':
      case 'repetition':
      case 'weak':
        return t(reasonKeys[reason.kind]);
    }
  }
}

/** The facts of a step as rows of a name and a value, with a link under them. */
function Facts({
  rows,
  wrong = false,
  link,
}: {
  rows: readonly (readonly [string, string])[];
  /** Whether the values are mistakes, in the ink of the wrong answers. */
  wrong?: boolean;
  link?: { label: string; onPress: () => void } | undefined;
}) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.facts,
        {
          marginTop: 14 * fit,
          borderRadius: 16 * fit,
          paddingHorizontal: 14 * fit,
          paddingVertical: 2 * fit,
        },
      ]}
      testID="step-sheet-facts"
    >
      {rows.map(([name, value], index) => (
        <View
          key={name}
          style={[
            styles.fact,
            { minHeight: 44 * fit, gap: 12 * fit },
            index > 0 && styles.factLine,
          ]}
          accessible
          accessibilityLabel={`${name}, ${value}`}
        >
          <AppText style={styles.factName}>{name}</AppText>
          <AppText style={[styles.factValue, wrong && styles.wrong]}>{value}</AppText>
        </View>
      ))}
      {link === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={link.label}
          onPress={link.onPress}
          style={[styles.fact, styles.factLine, { minHeight: 48 * fit, gap: 12 * fit }]}
          testID="step-sheet-questions"
        >
          {({ pressed }) => (
            <>
              {/* The ground of a press reaches the edges of the box, and leaves the line above in place. */}
              {pressed ? (
                <View
                  style={[styles.pressed, { start: -14 * fit, end: -14 * fit, bottom: -2 * fit }]}
                />
              ) : null}
              <AppText style={styles.link}>{link.label}</AppText>
              <Icon icon={ChevronRight} colour={colours.accent} size={20} />
            </>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    overflow: 'hidden',
  },
  kind: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  kindText: {
    fontSize: 15,
    color: colours.mutedText,
  },
  reason: {
    fontSize: 16,
    color: colours.text,
  },
  facts: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
  },
  fact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  factLine: {
    borderTopWidth: 1,
    borderTopColor: colours.divider,
  },
  factName: {
    flexShrink: 1,
    fontSize: 15,
    color: colours.mutedText,
  },
  factValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colours.text,
  },
  wrong: {
    color: colours.incorrect,
  },
  link: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colours.accent,
  },
  pressed: {
    position: 'absolute',
    top: 0,
    backgroundColor: colours.pressed,
  },
});
