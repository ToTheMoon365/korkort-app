// The update server of a development build, which loads no updates of its own:
// it answers what a tester chooses (SWR-APP-344), and otherwise that the app
// has the latest version. There is no other version, so an update starts the
// same app again, which then has the latest one. No release contains this file.
import { DevSettings } from 'react-native';

import type { Updater } from '../updates/updater';

import { changes } from './changes';

/** How long the other version takes to come, in ms, so that the wait shows. */
const downloadTime = 1500;

/** Fails as an update server that cannot be reached. */
function reach(): void {
  const { offline, updates } = changes.get();
  if (offline === true || updates === 'offline') {
    throw new Error('The update server does not answer.');
  }
}

export const testUpdater: Updater = {
  enabled: true,
  updatedAt: undefined,
  check: async () => {
    await Promise.resolve();
    reach();
    return changes.get().updates === 'newer';
  },
  download: async () => {
    reach();
    await new Promise((done) => setTimeout(done, downloadTime));
    changes.set({ updates: undefined });
  },
  restart: async () => {
    await Promise.resolve();
    DevSettings.reload();
  },
};
