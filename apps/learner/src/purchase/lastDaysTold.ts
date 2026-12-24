// Whether the learner has been told that Hela vägen soon ends (C63,
// SWR-APP-108): once for each last day, so that more time says it once more
// before its own end. It belongs to the learner whose study shows (D-192).
import { learnerStorage } from '../store/learnerStorage';

const key = 'purchase.lastDaysTold';

export const lastDaysTold = {
  has: (lastDay: string): boolean => learnerStorage.getItemSync(key) === lastDay,
  note: (lastDay: string): void => {
    learnerStorage.setItemSync(key, lastDay);
  },
};
