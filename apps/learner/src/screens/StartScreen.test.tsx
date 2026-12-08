import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { StartScreen } from './StartScreen';

describe('StartScreen', () => {
  it('shows the product name as a header', async () => {
    await render(<StartScreen />);

    expect(screen.getByRole('header', { name: 'Kortklar' })).toBeOnTheScreen();
  });
});
