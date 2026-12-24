// Starts a step of the plan where the app has it (SWR-APP-168): for Din
// plan's Börja and the sheets of its steps, and for Home's Börja, which
// starts the same step as Din plan's (D-172).

import { freeMoments, type AnswerEvent, type PlanStep } from '@teoriproffs/core';
import { answerEvents, publishedMoments, type InstalledRelease } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useExplainLock } from '../access/LockProvider';
import { momentLock, partLock } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import type { StartFrom } from '../exam/useExamStart';
import { openQuestionsOf, practiceQuestionsOf } from '../practice/offeredQuestions';
import { useStartPractice } from '../practice/useStartPractice';
import { useStore } from '../store/StoreProvider';

import { practiceOf } from './planView';

/**
 * A function that starts a step of the plan: a moment's lesson or check, the
 * checks of the moments behind an exam's mistakes from the first, the start of
 * an exam simulation, or the exam in progress, and otherwise the practice of
 * the step. A locked step says in a popup why it is locked (SWR-APP-262).
 */
export function useStartStep(
  release: InstalledRelease,
  /** The exam simulation in progress, which an exam step continues. */
  examInProgress: string | undefined,
  /** Opens the start of an exam over the page (S11), with why the plan has one now (D-170, D-184). */
  openExamStart: (from: StartFrom) => void,
): (step: PlanStep, note?: string) => void {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const offer = useOffer();
  const explainLock = useExplainLock();
  const packageId = release.package;
  const startPractice = useStartPractice(packageId);
  const [moments] = useState(() => publishedMoments(db, packageId));
  const free = freeMoments(moments);
  const practiceLock = partLock(access, offer);

  function openMoment(moment: string, pathname: '/book/lesson' | '/book/check') {
    const target = { pathname, params: { moment } };
    if (momentLock(access, free.has(moment)) === 'open') router.push(target);
    else explainLock({ what: 'moment', target });
  }

  /** The questions of a step of new ones: in the free version those that the learner has not answered (SWR-APP-264). */
  function newQuestions(events: readonly AnswerEvent[]) {
    const questions = practiceQuestionsOf(db, packageId, offer);
    if (offer !== 'free tier') return questions;
    const answered = new Set(events.map((event) => event.questionId));
    return questions.filter((question) => !answered.has(question.id));
  }

  /** @param note What the start of an exam says under its ways on, such as which step stands before it. */
  return (step, note) => {
    switch (step.kind) {
      case 'moment':
        openMoment(step.moment, step.lesson ? '/book/lesson' : '/book/check');
        return;
      case 'checks': {
        const [first] = step.moments;
        if (first !== undefined) openMoment(first, '/book/check');
        return;
      }
      case 'exam':
        if (examInProgress !== undefined) {
          router.push({ pathname: '/exam/session', params: { id: examInProgress } });
        } else if (practiceLock === 'open') {
          openExamStart({ why: t('plan.sheet.reason.exam'), note });
        } else {
          explainLock({ what: 'exam', target: { pathname: '/exam' } });
        }
        return;
      default: {
        const events = answerEvents(db, packageId);
        const scope = practiceOf(
          step,
          step.kind === 'questions' ? newQuestions(events) : openQuestionsOf(db, packageId, offer),
          events,
          Date.now(),
          Math.random,
        );
        if (practiceLock === 'open') startPractice(scope ?? { kind: 'all' });
        else explainLock({ what: 'practice', target: { pathname: '/practice' } });
      }
    }
  };
}
