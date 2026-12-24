// What a lock says (C52, SWR-APP-262): its title, how it opens in one short
// sentence, and what the free version and premium hold of it.
import { useTranslation } from 'react-i18next';

import type { Access } from './access';
import { premiumLock, type Locked } from './locks';
import type { Held, Versions } from './versions';

interface LockWords {
  title: string;
  /** One short sentence, which fits a row. */
  text: string;
  /** What the two versions hold of it, or undefined where numbers say nothing. */
  holds: { free: string; premium: string } | undefined;
}

/** Writes what a lock says to a learner with this access. */
export function useLockWords(): (
  what: Locked,
  access: Access,
  versions: Versions | undefined,
) => LockWords {
  const { t } = useTranslation();

  function textOf(what: Locked, access: Access): string {
    // Premium belongs to an account, so without one the way to it starts with the sign-in.
    if (access === 'signed out' && premiumLock(what) !== undefined) return t('lock.belongs');
    // The coach's questions of premium are the most that there are.
    if (what === 'coachUsedUp' && access === 'granted') return t('lock.coachUsedUp.tomorrow');
    return t(`lock.${what}.text`);
  }

  function holdsOf(what: Locked, versions: Versions): LockWords['holds'] {
    const both = ({ free, premium }: Held, write: (count: number) => string) =>
      free === 0 ? undefined : { free: write(free), premium: write(premium) };
    switch (what) {
      case 'practice':
      case 'practiceUsedUp':
        return both(versions.practice, (count) => t('practice.questionCount', { count }));
      case 'exam':
      case 'examUsedUp':
        return both(versions.exam, (count) => t('practice.questionCount', { count }));
      case 'moment':
        return both(versions.moment, (count) => t('lock.moments', { count }));
      case 'signs':
        return both(versions.signs, (count) => t('signs.count', { count }));
      case 'score':
        return both(versions.score, (count) => t('practice.questionCount', { count }));
      case 'coach':
      case 'coachUsedUp':
        return both(versions.coach, (count) => t('lock.aDay', { count }));
      case 'progress':
        return undefined;
    }
  }

  return (what, access, versions) => ({
    title: t(`lock.${what}.title`),
    text: textOf(what, access),
    holds:
      versions === undefined || (what === 'coachUsedUp' && access === 'granted')
        ? undefined
        : holdsOf(what, versions),
  });
}
