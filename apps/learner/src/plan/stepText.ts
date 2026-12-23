// What a step of today's session says (C41): its part, its name, its flag
// and what it holds, for the rows of Din plan and for the sheet of a step
// (C43, D-170), so that both say the same.
import type { MomentState, PlanStep } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import { useStateWord } from '../book/stateWords';
import type { Meaning } from '../design/tokens';
import type { Part } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { meaningOfState } from './Flag';
import type { DoneToday, PlanFacts } from './planFacts';
import { examDayOf, partOfDone } from './planView';

/** The questions of a moment after its check ("Kontroll och 10 frågor"). */
export const momentQuestions = 10;

/**
 * What a moment of the plan holds: its lesson, its check, and then ten
 * questions or, when the moment is about road signs, a round of its signs
 * (D-189).
 */
export function useMomentHolds({ momentSigns }: Pick<PlanFacts, 'momentSigns'>) {
  const { t } = useTranslation();
  return ({ moment, lesson }: { moment: string; lesson: boolean }): string => {
    const signs = momentSigns.get(moment);
    const practice =
      signs === undefined
        ? t('plan.session.questions', { count: momentQuestions })
        : t('signs.count', { count: signs });
    // The number and its word stay on one row on a narrow phone.
    return t(lesson ? 'plan.session.lesson' : 'plan.session.check', {
      practice: practice.replaceAll(' ', '\u00a0'),
    });
  };
}

/** What the words of the steps need of the plan's facts. */
type StepFacts = Pick<PlanFacts, 'moments' | 'momentSigns' | 'latestExamDay' | 'today' | 'free'>;

/** What they need while the package has no plan. */
export const noPlanFacts: StepFacts = {
  moments: [],
  momentSigns: new Map(),
  latestExamDay: undefined,
  today: 0,
  free: undefined,
};

/** What a row says: its part's drawing, its name, its flag, what it holds and its minutes. */
export interface StepText {
  part: Part;
  name: string;
  flag?: { meaning: Meaning; text: string; state?: MomentState };
  what?: string;
  minutes?: number;
}

/** The words of the steps of today's session, planned and done. */
export function useStepText(
  facts: StepFacts,
  /** The questions of an exam simulation with the whole package. */
  examQuestions: number,
) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const stateWord = useStateWord();
  const momentHolds = useMomentHolds(facts);
  // The free version has an exam of its own (SWR-APP-096).
  const examName = t(facts.free === undefined ? 'home.next.examTitle' : 'exam.page.freeExam');
  const momentName = (id: string) => {
    const moment = facts.moments.find((candidate) => candidate.id === id);
    return moment === undefined ? id : textIn(moment.name, language).text;
  };

  function planned(step: PlanStep, minutes: number): StepText {
    switch (step.kind) {
      case 'moment':
        return {
          part: 'book',
          name: momentName(step.moment),
          what: momentHolds(step),
          minutes,
        };
      case 'checks':
        return {
          part: 'book',
          name: t('plan.steps.checks'),
          flag: {
            meaning: 'gap',
            text: t('plan.steps.checksFlag', { count: step.moments.length }),
          },
          minutes,
        };
      case 'mistakes': {
        const day = examDayOf(facts);
        return {
          part: 'practice',
          name: t(
            day === 'today'
              ? 'plan.steps.mistakesToday'
              : day === 'yesterday'
                ? 'plan.steps.mistakesYesterday'
                : 'plan.steps.mistakesEarlier',
          ),
          flag: {
            meaning: 'wrong',
            text: t('plan.steps.mistakesFlag', { count: step.questions.length }),
          },
          minutes,
        };
      }
      case 'weak':
        return {
          part: 'practice',
          name: t('plan.steps.weak'),
          flag: {
            meaning: 'gap',
            text: t('plan.session.questions', { count: step.questions.length }),
          },
          what: t('plan.steps.weakWhat'),
          minutes,
        };
      case 'warm-up':
        return {
          part: 'practice',
          name: t('plan.steps.warmUp'),
          flag: { meaning: 'good', text: t('plan.steps.warmUpFlag', { count: step.questions }) },
          minutes,
        };
      case 'repetition':
        return {
          part: 'practice',
          name: t('plan.steps.repetition'),
          what: t('plan.session.questions', { count: step.questions }),
          minutes,
        };
      case 'questions':
        return {
          part: 'practice',
          name: t('home.next.practiceTitle'),
          what: t('plan.session.questions', { count: step.questions }),
          minutes,
        };
      case 'exam':
        return {
          part: 'exam',
          name: examName,
          what: t('plan.session.questions', {
            count: facts.free?.exam.questions ?? examQuestions,
          }),
          minutes,
        };
    }
  }

  function done(step: DoneToday): StepText {
    const part = partOfDone(step);
    if (step.kind === 'check') {
      return {
        part,
        name: momentName(step.moment),
        flag: {
          meaning: meaningOfState[step.state],
          text: stateWord(step.state),
          state: step.state,
        },
      };
    }
    const finished = { meaning: 'good' as const, text: t('plan.session.finished') };
    switch (step.activity) {
      case 'practice':
        return { part, name: t('home.parts.practice'), flag: finished };
      case 'warm-up':
        return { part, name: t('plan.steps.warmUp'), flag: finished };
      case 'mistakes':
        return { part, name: t('practice.mistakes'), flag: finished };
      case 'exam':
        return { part, name: examName, flag: finished };
    }
  }

  return { planned, done };
}
