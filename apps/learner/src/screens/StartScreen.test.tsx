import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { StoreProvider } from '../store/StoreProvider';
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
      <LanguageProvider>
        <StartScreen />
      </LanguageProvider>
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
});
