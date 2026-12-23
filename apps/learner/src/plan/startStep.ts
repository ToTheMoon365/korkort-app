// Starts a step of the plan where the app has it (SWR-APP-168): for Din
// plan's Börja and the sheets of its steps, and for Home's Börja, which
// starts the same step as Din plan's (D-172).

import { freeMoments, type PlanStep } from '@kortklar/core';
import { answerEvents, publishedMoments, type InstalledRelease } from '@kortklar/local-store';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { momentLock, signInFor, studyLock, type Lock, type LockedFunction } from '../access/locks';
import { useAccess, useOffer } from '../access/useAccess';
import type { StartFrom } from '../exam/useExamStart';
import { practiceQuestionsOf } from '../practice/offeredQuestions';
import { scopeParams } from '../practice/session';
import { useStore } from '../store/StoreProvider';

import { practiceOf } from './planView';

/**
 * A function that starts a step of the plan: a moment's lesson or check, the
 * checks of the moments behind an exam's mistakes from the first, the start of
 * an exam simulation, or the exam in progress, and otherwise the practice of
 * the step. A locked step opens the sign-in, or the passes.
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
  const packageId = release.package;
  const [moments] = useState(() => publishedMoments(db, packageId));
  const free = freeMoments(moments);
  const practiceLock: Lock = offer === 'nothing' ? studyLock(access) : 'open';

  function open(target: Href, locked: LockedFunction, lock: Lock) {
    if (lock === 'open') router.push(target);
    else router.push(access === 'signed out' ? signInFor(locked) : '/purchase');
  }
  function openMoment(moment: string, pathname: '/book/lesson' | '/book/check') {
    const params = { moment };
    open({ pathname, params }, { pathname, params }, momentLock(access, free.has(moment)));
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
          open('/exam', { pathname: '/exam' }, practiceLock);
        }
        return;
      default: {
        const scope = practiceOf(
          step,
          practiceQuestionsOf(db, packageId, offer),
          answerEvents(db, packageId),
          Date.now(),
          Math.random,
        );
        if (scope === undefined) return;
        open(
          { pathname: '/practice/session', params: scopeParams(scope) },
          { pathname: '/practice' },
          practiceLock,
        );
      }
    }
  };
}
