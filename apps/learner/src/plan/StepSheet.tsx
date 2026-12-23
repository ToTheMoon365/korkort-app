// The sheet of a step of today's session (C43, SWR-APP-206, SWR-APP-207,
// D-170). A tap on a step to come opens it over Din plan: the drawing of its
// part, its name, its kind, and why the plan has it, from the learner's data;
// and for the mistakes of an exam their test areas, with a link to those
// questions in the exam's review. Börja starts that step, also a later one,
// which the note then says, and Inte nu closes the sheet. A new exam
// simulation has a sheet of its own, the start of every exam (S11, D-184), so
// here an exam is the one in progress.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useStateWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { Fact, Facts, factStyles } from '../design/Facts';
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
  examQuestions,
  areaName,
  mistakes,
  note,
  onStart,
  onQuestions,
  onClose,
}: {
  /** The step shown, which stays while the sheet goes out. */
  row: PlannedRow | undefined;
  open: boolean;
  facts: PlanFacts;
  examQuestions: number;
  /** The name of a test area in the learner's language. */
  areaName: (area: string) => string;
  /** The mistakes of the latest exam by test area, the most first, for a step of mistakes. */
  mistakes: readonly { area: string; count: number }[];
  /** The note that names the step of now, when the step shown comes after it. */
  note: string | undefined;
  onStart: () => void;
  /** Opens the questions of the mistakes in the review of their exam. */
  onQuestions: (() => void) | undefined;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const stateWord = useStateWord();
  const words = useStepText(facts, examQuestions);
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
        label: t(step.kind === 'exam' ? 'plan.sheet.continueExam' : 'home.start'),
        onPress: onStart,
        testID: 'step-sheet-start',
      }}
      quiet={{ label: t('plan.sheet.notNow'), onPress: onClose, testID: 'step-sheet-not-now' }}
      note={note}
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
      {step.kind === 'mistakes' && mistakes.length > 0 ? (
        <Facts testID="step-sheet-facts">
          {mistakes.map(({ area, count }, index) => (
            <Fact
              key={area}
              first={index === 0}
              name={areaName(area)}
              value={t('plan.steps.mistakesFlag', { count })}
              colour={colours.incorrect}
            />
          ))}
          {onQuestions === undefined ? null : (
            <Pressable
              accessibilityRole="button"
              onPress={onQuestions}
              style={[factStyles.row, factStyles.line, { minHeight: 48 * fit, gap: 12 * fit }]}
              testID="step-sheet-questions"
            >
              {({ pressed }) => (
                <>
                  {/* The ground of a press reaches the edges of the box, and leaves the line above in place. */}
                  {pressed ? (
                    <View
                      style={[
                        styles.pressed,
                        { start: -14 * fit, end: -14 * fit, bottom: -2 * fit },
                      ]}
                    />
                  ) : null}
                  <AppText style={styles.link}>
                    {t('plan.sheet.seeQuestions', { count: step.questions.length })}
                  </AppText>
                  <Icon icon={ChevronRight} directional colour={colours.accent} size={20} />
                </>
              )}
            </Pressable>
          )}
        </Facts>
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
        return t('plan.sheet.reason.examOngoing');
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
