import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { AccountProvider } from '../account/AccountProvider';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { StudyPackageProvider } from '../practice/StudyPackageProvider';
import { StoreProvider } from '../store/StoreProvider';
import { SyncProvider } from '../sync/SyncProvider';
import { clearStoredChoices, deleteStore, setDeviceLanguage } from '../test/device';

import { StartScreen } from './StartScreen';

beforeEach(() => {
  clearStoredChoices();
  deleteStore();
  setDeviceLanguage('sv');
});

async function renderStart() {
  await render(
    <StoreProvider>
      <StudyPackageProvider>
        <LanguageProvider>
          <AccountProvider>
            <SyncProvider>
              <StartScreen />
            </SyncProvider>
          </AccountProvider>
        </LanguageProvider>
      </StudyPackageProvider>
    </StoreProvider>,
  );
}

describe('StartScreen', () => {
  it('shows the product name as a header', async () => {
    await renderStart();

    expect(screen.getByRole('header', { name: 'Kortklar' })).toBeOnTheScreen();
  });

  it('leads to the settings', async () => {
    await renderStart();

    expect(screen.getByText('Inställningar')).toBeOnTheScreen();
  });

  it('leads to practice when the device holds a package', async () => {
    await renderStart();

    expect(screen.getByRole('button', { name: 'Öva' })).toBeOnTheScreen();
  });

  it('leads to an exam when the device holds a package', async () => {
    await renderStart();

    expect(screen.getByRole('button', { name: 'Gör ett prov' })).toBeOnTheScreen();
  });
});
