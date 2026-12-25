// The updates over the air through the app's real layout and router
// (SWR-APP-146 to SWR-APP-149, D-125). expo-updates is replaced by a stand-in
// for the update server, and a new render of the router is a new start of
// the app. The system test cases run the same on the pilot's APK.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '../../app/_layout';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StartScreen } from '../screens/StartScreen';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';
import { openSettings, rowSays } from '../test/settings';

import { readUpdateMode, writeUpdateMode } from './mode';
import { UpdatesProvider, useUpdates } from './UpdatesProvider';

/** The update server and what the app asked of it. */
const mockServer = {
  /** What the server has: nothing new, a new update, or a return to the APK's own code. */
  offers: 'nothing' as 'nothing' | 'update' | 'rollback',
  offline: false,
  downloadFails: false,
  checks: 0,
  downloads: 0,
  restarts: 0,
};

jest.mock('expo-updates', () => ({
  // A build with the API's https address, as the pilot's APK.
  isEnabled: true,
  createdAt: new Date('2026-12-24T09:00:00Z'),
  checkForUpdateAsync: () => {
    mockServer.checks += 1;
    return mockServer.offline
      ? Promise.reject(new Error('Network request failed'))
      : Promise.resolve({
          isAvailable: mockServer.offers === 'update',
          isRollBackToEmbedded: mockServer.offers === 'rollback',
        });
  },
  fetchUpdateAsync: () => {
    mockServer.downloads += 1;
    return mockServer.downloadFails
      ? Promise.reject(new Error('Network request failed'))
      : Promise.resolve({ isNew: true });
  },
  reloadAsync: () => {
    mockServer.restarts += 1;
    return Promise.resolve();
  },
}));

const routes = { _layout: RootLayout, index: StartScreen, settings: SettingsScreen };

/** Starts the app, or starts it again, on a screen. */
async function start(initialUrl = '/') {
  await renderRouter(routes, { initialUrl });
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const available = 'Det finns en ny version av appen.';

/** The switch in the sheet of the version, for updates without a question. */
const automatically = () => screen.getByRole('switch', { name: 'Uppdatera automatiskt' });

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  Object.assign(mockServer, {
    offers: 'nothing',
    offline: false,
    downloadFails: false,
    checks: 0,
    downloads: 0,
    restarts: 0,
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the choice of updates (SWR-APP-146)', () => {
  it('TC-APP-112 asks before each update until the learner chooses automatic updates', async () => {
    await start('/settings');
    await fireEvent.press(screen.getByTestId('settings-version'));
    expect(automatically()).not.toBeChecked();

    await fireEvent.press(automatically());
    expect(automatically()).toBeChecked();
    expect(readUpdateMode()).toBe('automatic');

    await start('/settings');
    await fireEvent.press(screen.getByTestId('settings-version'));
    expect(automatically()).toBeChecked();
  });
});

describe('a new version without automatic updates (SWR-APP-147, SWR-APP-148)', () => {
  it('TC-APP-113 offers it at each start and downloads it only when the learner accepts', async () => {
    mockServer.offers = 'update';
    await start();
    expect(await screen.findByText(available)).toBeVisible();
    expect(mockServer.downloads).toBe(0);

    await press('Inte nu');
    expect(screen.queryByText(available)).toBeNull();
    expect(mockServer.downloads).toBe(0);

    await start();
    expect(await screen.findByText(available)).toBeVisible();
    await press('Uppdatera nu');
    expect(mockServer.downloads).toBe(1);
    expect(mockServer.restarts).toBe(1);
  });

  it('TC-APP-113 offers the return to the APK’s own code in the same way', async () => {
    mockServer.offers = 'rollback';
    await start();
    expect(await screen.findByText(available)).toBeVisible();
    expect(mockServer.downloads).toBe(0);
    await press('Uppdatera nu');
    expect(mockServer.downloads).toBe(1);
    expect(mockServer.restarts).toBe(1);
  });

  it('TC-APP-113 keeps the version it has when the download fails, and lets the learner try again', async () => {
    mockServer.offers = 'update';
    mockServer.downloadFails = true;
    await start();
    await screen.findByText(available);
    await press('Uppdatera nu');
    expect(
      await screen.findByText(
        'Det gick inte att hämta den nya versionen. Kontrollera anslutningen och försök igen.',
      ),
    ).toBeVisible();
    expect(mockServer.restarts).toBe(0);

    mockServer.downloadFails = false;
    await press('Uppdatera nu');
    expect(mockServer.downloads).toBe(2);
    expect(mockServer.restarts).toBe(1);
  });

  it('offers nothing when there is no new version or no connection', async () => {
    await start();
    expect(mockServer.checks).toBe(1);
    expect(screen.queryByTestId('update-notice')).toBeNull();

    mockServer.offline = true;
    await start();
    expect(mockServer.checks).toBe(2);
    expect(screen.queryByTestId('update-notice')).toBeNull();
    expect(mockServer.downloads).toBe(0);
  });
});

describe('automatic updates (SWR-APP-149)', () => {
  it('TC-APP-114 downloads a new version without asking, and runs it from the next start', async () => {
    mockServer.offers = 'update';
    writeUpdateMode('automatic');
    await start();
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockServer.downloads).toBe(1);
    expect(mockServer.restarts).toBe(0);
    expect(screen.queryByText(available)).toBeNull();
  });
});

describe('TC-APP-266 the version in the settings (SWR-APP-321, SWR-APP-322)', () => {
  /** Opens the settings and the sheet of the version. */
  async function openVersion() {
    await start('/settings');
    await fireEvent.press(screen.getByTestId('settings-version'));
  }
  /** Says later to the offer on Home, and opens the settings from there. */
  async function laterOnHome() {
    await start();
    await screen.findByText(available);
    await press('Inte nu');
    await openSettings();
  }
  /** The sheet as it stands: what it says, its button and its other way. */
  function sheet() {
    return {
      says: saysNow(),
      button: textOf('version-action'),
      other: screen.queryByTestId('version-other') === null ? undefined : textOf('version-other'),
    };
  }
  const states = ['asking', 'latest', 'newer', 'getting', 'offline'];
  const saysNow = () =>
    states.filter((state) => screen.queryByTestId(`version-${state}`) !== null).join();
  const textOf = (testID: string) => {
    const element = screen.getByTestId(testID);
    return within(element).getByText(/./).props.children as string;
  };
  /** Lets the app look for as long as it at least does. */
  const looked = () =>
    waitFor(() => {
      expect(saysNow()).not.toBe('asking');
    });

  it('looks each time, and says that the app has the latest version', async () => {
    await openVersion();
    expect(sheet()).toEqual({ says: 'asking', button: 'Klar', other: undefined });
    expect(screen.getByText('Uppdaterad 24 december 2026.')).toBeOnTheScreen();
    await looked();
    expect(sheet()).toEqual({ says: 'latest', button: 'Klar', other: 'Leta igen' });
    expect(rowSays('settings-version')).toMatch(/^Version .+, Senaste versionen$/);

    mockServer.offline = true;
    await fireEvent.press(screen.getByTestId('version-other'));
    expect(saysNow()).toBe('asking');
    await looked();
    expect(sheet()).toEqual({ says: 'offline', button: 'Försök igen', other: 'Stäng' });

    mockServer.offline = false;
    await fireEvent.press(screen.getByTestId('version-action'));
    await looked();
    expect(saysNow()).toBe('latest');
    await fireEvent.press(screen.getByTestId('version-action'));
    await waitFor(() => {
      expect(screen.queryByTestId('version-sheet')).toBeNull();
    });
  });

  it.each(['ask', 'automatic'] as const)(
    'gets another version from the sheet with the choice "%s"',
    async (mode) => {
      writeUpdateMode(mode);
      mockServer.offers = 'update';
      if (mode === 'ask') await laterOnHome();
      else await start('/settings');
      // The row says so, also after the learner has said later to the offer.
      await waitFor(() => {
        expect(rowSays('settings-version')).toMatch(/, Ny version finns$/);
      });
      await fireEvent.press(screen.getByTestId('settings-version'));
      await looked();
      expect(sheet()).toEqual({ says: 'newer', button: 'Uppdatera nu', other: 'Inte nu' });
      expect(screen.getByText('Appen startar om, och allt finns kvar.')).toBeOnTheScreen();

      const before = mockServer.downloads;
      await fireEvent.press(screen.getByTestId('version-action'));
      await waitFor(() => {
        expect(mockServer.restarts).toBe(1);
      });
      expect(mockServer.downloads).toBe(before + 1);
    },
  );

  it('says that there is no connection when the other version cannot be downloaded, and tries again', async () => {
    mockServer.offers = 'update';
    mockServer.downloadFails = true;
    await laterOnHome();
    await fireEvent.press(screen.getByTestId('settings-version'));
    await looked();
    await fireEvent.press(screen.getByTestId('version-action'));
    await waitFor(() => {
      expect(saysNow()).toBe('offline');
    });
    expect(mockServer.restarts).toBe(0);
    await fireEvent.press(screen.getByTestId('version-action'));
    await looked();
    expect(saysNow()).toBe('newer');
  });
});

describe('a build without updates', () => {
  it('never asks the update server, as in Expo Go', async () => {
    const check = jest.fn(() => Promise.resolve(true));
    function State() {
      return <Text>{useUpdates().state}</Text>;
    }
    await render(
      <UpdatesProvider
        updater={{
          enabled: false,
          updatedAt: undefined,
          check,
          download: () => Promise.resolve(),
          restart: () => Promise.resolve(),
        }}
      >
        <State />
      </UpdatesProvider>,
    );
    expect(screen.getByText('none')).toBeVisible();
    expect(check).not.toHaveBeenCalled();
  });
});
