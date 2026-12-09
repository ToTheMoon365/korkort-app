import { beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { LanguageProvider } from '../i18n/LanguageProvider';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

import { StartScreen } from './StartScreen';

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
});

describe('StartScreen', () => {
  it('shows the product name as a header', async () => {
    await render(
      <LanguageProvider>
        <StartScreen />
      </LanguageProvider>,
    );

    expect(screen.getByRole('header', { name: 'Kortklar' })).toBeOnTheScreen();
  });

  it('leads to the settings', async () => {
    await render(
      <LanguageProvider>
        <StartScreen />
      </LanguageProvider>,
    );

    expect(screen.getByText('Inställningar')).toBeOnTheScreen();
  });
});
