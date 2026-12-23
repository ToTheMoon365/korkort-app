import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { PassBar } from './PassBar';
import { colours, meaningColours } from './tokens';

/** The part of the bar with that name, which screen readers skip. */
function part(name: string) {
  return screen.queryByTestId(`bar-${name}`, { includeHiddenElements: true });
}

describe('the bar against the pass mark (SWR-APP-212, SWR-APP-255)', () => {
  it('TC-APP-210 shows the stretch that is missing up to the pass mark, and none at the pass mark or at nothing', async () => {
    await render(<PassBar share={0.5} pass={0.8} testID="bar" />);
    expect(part('gap')).toHaveStyle({ width: '80%', backgroundColor: colours.passGap });
    expect(part('fill')).toHaveStyle({ width: '50%', backgroundColor: meaningColours.gap.mark });
    expect(part('pass')).toHaveStyle({ start: '80%' });

    await screen.rerender(<PassBar share={0.8} pass={0.8} testID="bar" />);
    expect(part('gap')).toBeNull();
    expect(part('fill')).toHaveStyle({ width: '80%', backgroundColor: meaningColours.good.mark });

    await screen.rerender(<PassBar share={0} pass={0.8} testID="bar" />);
    expect(part('gap')).toBeNull();
    expect(part('fill')).toHaveStyle({ width: '0%' });
  });
});
