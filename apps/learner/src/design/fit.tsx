import { createContext, use, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * The window that the design sheets draw the screens in (docs/06-ux/mockups):
 * an iPhone 15, 393 × 852 dp.
 */
const drawnWindow = { width: 393, height: 852 } as const;

/** The most that a screen grows, as on a tablet. */
const mostFit = 1.2;

/**
 * How much a screen drawn for the sheets' window grows in a window (D-136): by
 * as much as the window is larger in both directions, so that a large phone
 * shows the screen as drawn, only larger. A window as large as the sheets' or
 * smaller gets 1: a text never gets smaller than the type scale, and wraps
 * into more lines instead.
 */
export function fitOf(width: number, height: number): number {
  const larger = Math.min(width / drawnWindow.width, height / drawnWindow.height);
  return Math.min(mostFit, Math.max(1, larger));
}

const FitContext = createContext(1);

/**
 * Grows the screens inside it with the window (D-136): their texts, controls,
 * icons, corners and spaces, all by the same factor, while the system's text
 * size still applies to the texts on top of it.
 */
export function Fit({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  return <FitContext value={fitOf(width, height)}>{children}</FitContext>;
}

/**
 * Draws its children at their own scale inside a Fit, as a picture that the
 * screen sizes as a whole, such as an example in the welcome tour: its texts
 * and icons do not grow a second time.
 */
export function Unfitted({ children }: { children: ReactNode }) {
  return <FitContext value={1}>{children}</FitContext>;
}

/** How much the screen grows: 1 outside a Fit, on the screens that are not yet drawn for it. */
export function useFit(): number {
  return use(FitContext);
}
