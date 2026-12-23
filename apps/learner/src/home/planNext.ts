// Home's next step from the plan (D-172): the step of now of today's
// session, the same step as Din plan's Börja (D-167), with its length and the
// short reason that the plan has it (SWR-APP-169, SWR-APP-170). Once today's
// session is done, the foot asks Mer idag? over the step that comes next, and
// on the test day it says what to bring (SWR-APP-181). Din plan's door shows
// the minutes of today against the daily goal (SWR-APP-211).

import { planRules, stepMinutes, type PlanStep } from '@kortklar/core';
import { storedQuestion, type InstalledRelease } from '@kortklar/local-store';
import { useTranslation } from 'react-i18next';

import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import type { PlanFacts } from '../plan/planFacts';
import { mistakesByArea, reasonOf, type SessionView } from '../plan/planView';
import { momentQuestions, useStepText } from '../plan/stepText';
import { useStore } from '../store/StoreProvider';

/** The next step in the foot of Home, as the plan has it. */
export interface PlanNext {
  step: PlanStep;
  /** Whether the step comes with premium, when the free version has nothing left for the plan (SWR-APP-266). */
  locked: boolean;
  /** Nästa steg, or Mer idag? once today's session is done. */
  label: string;
  title: string;
  /** What the step holds and its minutes, such as Kontroll och 10 frågor · 7 min, or that it comes with premium. */
  meta: string;
  why: string;
  /** What to bring to the test, on the test day. */
  bring: string | undefined;
}

/**
 * The step that Home's Börja starts: the step of now of today's session, or
 * the step that would follow it once it is done. On the test day, after the
 * warm-up, another warm-up, since the plan has no new questions and no exam
 * that day (SWR-APP-180).
 */
function homeStepOf(session: SessionView): PlanStep | undefined {
  if (session.start !== undefined) return session.start;
  return session.testDay ? { kind: 'warm-up', questions: planRules.warmUpQuestions } : undefined;
}

/** Din plan's line on its door: today's minutes, the day done, or the test day (SWR-APP-211). */
export interface PlanToday {
  line: string;
  /** How far today has come against the goal, for the track; none on the test day. */
  today: { share: number; done: boolean } | undefined;
}

export function usePlanToday(session: SessionView | undefined): PlanToday | undefined {
  const { t } = useTranslation();
  if (session === undefined) return undefined;
  if (session.testDay) return { line: t('home.doors.planTestDay'), today: undefined };
  const { studied, goal } = session;
  const done = studied >= goal;
  return {
    line: done
      ? t('home.doors.planDone', { minutes: studied })
      : t('home.doors.planToday', { studied, goal }),
    today: { share: goal === 0 ? 1 : studied / goal, done },
  };
}

/** The words of Home's next step from the plan, or undefined without a plan. */
export function usePlanNext(
  release: InstalledRelease,
  facts: PlanFacts | undefined,
  session: SessionView | undefined,
  /** Whether the learner has taken the first step: an answer or a check. */
  started: boolean,
): PlanNext | undefined {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const db = useStore();
  const examQuestions = release.definition.examFormat.questions;
  const words = useStepText(
    facts ?? { moments: [], latestExamDay: undefined, today: 0, free: undefined },
    examQuestions,
  );
  if (facts === undefined || session === undefined) return undefined;
  const step = homeStepOf(session);
  if (step === undefined) return undefined;

  const testAreas = release.definition.testAreas;
  const areaName = (id: string) => {
    const area = testAreas.find((candidate) => candidate.id === id);
    return area === undefined ? id : textIn(area.name, language).text;
  };
  const minutes = Math.round(stepMinutes(step, facts.plan.times));
  const holds = holdsOf(step, facts);
  const locked = session.startLocked;
  return {
    step,
    locked,
    label: t(session.finished ? 'plan.session.more' : 'home.next.label'),
    title: words.planned(step, minutes).name,
    meta: locked
      ? t('lock.comesWithPremium')
      : `${holds} · ${t('plan.session.minutes', { minutes })}`,
    why: locked
      ? t('home.next.withPremium')
      : session.finished
        ? t('home.next.more')
        : whyOf(step, facts),
    bring: session.testDay ? t('plan.session.bring') : undefined,
  };

  /** What a step holds, as the foot's meta says it. */
  function holdsOf(step: PlanStep, facts: PlanFacts): string {
    switch (step.kind) {
      case 'moment':
        return t(step.lesson ? 'plan.session.lesson' : 'plan.session.check', {
          questions: momentQuestions,
        });
      case 'checks':
        return t('plan.steps.checksFlag', { count: step.moments.length });
      case 'mistakes':
        return t('plan.steps.mistakesFlag', { count: step.questions.length });
      case 'weak':
        return t('plan.session.questions', { count: step.questions.length });
      case 'warm-up':
      case 'repetition':
      case 'questions':
        return t('plan.session.questions', { count: step.questions });
      case 'exam':
        return t('plan.session.questions', {
          count: facts.free?.exam.questions ?? examQuestions,
        });
    }
  }

  /** Why the plan has the step now, in the words of the UX specification (S01). */
  function whyOf(step: PlanStep, facts: PlanFacts): string {
    const reason = reasonOf(step, facts);
    switch (reason.kind) {
      case 'plan order':
        return t(started ? 'home.next.next' : 'home.next.first');
      case 'weakest area':
        return t('home.next.weakest', { area: areaName(reason.area) });
      case 'area order':
        return t('home.next.areaOrder');
      case 'check showed':
        return t(reason.state === 'understood' ? 'home.next.next' : 'home.next.gap');
      case 'mistakes': {
        if (step.kind !== 'mistakes') return t('home.next.mistakes');
        const areaOf = new Map<string, string>();
        for (const id of step.questions) {
          const area = storedQuestion(db, release.package, id)?.testArea;
          if (area !== undefined) areaOf.set(id, area);
        }
        const [most] = mistakesByArea(
          step.questions,
          areaOf,
          testAreas.map((area) => area.id),
        );
        if (most === undefined) return t('home.next.mistakes');
        const area = areaName(most.area);
        return t(
          reason.day === 'today'
            ? 'home.next.mistakesToday'
            : reason.day === 'yesterday'
              ? 'home.next.mistakesYesterday'
              : 'home.next.mistakesEarlier',
          { area },
        );
      }
      case 'checks':
        return t('home.next.checks');
      case 'exam':
        if (reason.ongoing) return t('home.next.examOngoing');
        if (facts.free !== undefined) return t('home.next.freeExam');
        return t(started ? 'home.next.examTraining' : 'home.next.exam');
      case 'questions':
        return t('home.next.practiceLevel');
      case 'warm-up':
        return t(reason.testDay ? 'home.next.warmUpTestDay' : 'home.next.warmUpBack');
      case 'repetition':
        return t(facts.testDay === undefined ? 'home.next.book' : 'home.next.repetition');
      case 'weak':
        return t('home.next.weak');
    }
  }
}
