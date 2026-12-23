// Whether the learner has seen what the free version holds (C53, SWR-APP-265):
// once without an account, and once with an account without premium. It
// belongs to the learner whose study shows (D-192).
import { learnerStorage } from '../store/learnerStorage';

import type { Access } from './access';

/** The accesses of the free version. */
export type FreeAccess = Extract<Access, 'signed out' | 'none'>;

const key = 'freeVersion.told';

function read(): string[] {
  return (learnerStorage.getItemSync(key) ?? '').split(',').filter((access) => access !== '');
}

export const freeVersionTold = {
  has: (access: FreeAccess): boolean => read().includes(access),
  note: (access: FreeAccess): void => {
    if (!read().includes(access)) learnerStorage.setItemSync(key, [...read(), access].join(','));
  },
};
