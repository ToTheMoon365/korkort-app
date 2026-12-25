// What a lock says (C52, SWR-APP-262): a title that names what the learner
// gets (D-204), what it gives in one short sentence, and what the free version
// and Hela vägen hold of it.
import { useTranslation } from 'react-i18next';

import type { Access } from './access';
import type { Locked } from './locks';
import type { Held, Versions } from './versions';

interface LockWords {
  title: string;
  /** One short sentence, which fits a row. */
  text: string;
  /** What the two versions hold of it, or undefined where numbers say nothing. */
  holds: { free: string; whole: string } | undefined;
}

/** Writes what a lock says to a learner with this access. */
export function useLockWords(): (
  what: Locked,
  access: Access,
  versions: Versions | undefined,
) => LockWords {
  const { t } = useTranslation();

  /** The numbers in the title and the sentence: how much of it there is in all, and the time of an exam. */
  function numbersOf(what: Locked, versions: Versions | undefined) {
    if (versions === undefined) return {};
    if (what === 'exam') return { questions: versions.exam.whole, minutes: versions.examMinutes };
    if (what === 'practice' || what === 'moment' || what === 'signs') {
      return { number: versions[what].whole };
    }
    return {};
  }

  function holdsOf(what: Locked, versions: Versions): LockWords['holds'] {
    const both = ({ free, whole }: Held, write: (count: number) => string) =>
      free === 0 ? undefined : { free: write(free), whole: write(whole) };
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

  return (what, access, versions) => {
    const numbers = numbersOf(what, versions);
    // The coach's questions of Hela vägen are the most that there are.
    const most = what === 'coachUsedUp' && access === 'granted';
    return {
      title: t(`lock.${what}.title`, numbers),
      text: most ? t('lock.coachUsedUp.tomorrow') : t(`lock.${what}.text`, numbers),
      holds: versions === undefined || most ? undefined : holdsOf(what, versions),
    };
  };
}
