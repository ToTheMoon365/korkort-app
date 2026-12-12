import { describe, expect, it } from '@jest/globals';

import {
  clampShift,
  clampZoom,
  maxZoom,
  minZoom,
  shiftAfterZoom,
  shiftToCentre,
  zoomPercent,
} from './zoom';

describe('the zoom of the full-screen image (SWR-APP-004)', () => {
  it('zooms to at least three times the size, and not below the size that fits', () => {
    expect(maxZoom).toBeGreaterThanOrEqual(3);
    expect(clampZoom(10)).toBe(maxZoom);
    expect(clampZoom(0.5)).toBe(minZoom);
    expect(clampZoom(2.5)).toBe(2.5);
  });

  it('keeps a zoomed image covering the view and an unzoomed image centred', () => {
    // A 300 wide image in a 300 wide view, zoomed 3 times, is 900 wide, so it may move 300 each way.
    expect(clampShift(500, 300, 300, 3)).toBe(300);
    expect(clampShift(-500, 300, 300, 3)).toBe(-300);
    expect(clampShift(120, 300, 300, 3)).toBe(120);
    // An image that is not larger than the view stays in the middle.
    expect(clampShift(50, 300, 300, 1)).toBe(0);
    expect(clampShift(50, 600, 200, 2)).toBe(0);
  });

  it('keeps the point between the fingers still while the scale changes', () => {
    // The point 60 right of the middle shows the image point 60 right of its centre at scale 1.
    const shift = shiftAfterZoom(0, 60, 1, 2, 300, 300);
    // At scale 2, that image point is 120 from the centre, so the image moves 60 left.
    expect(shift).toBe(-60);
    expect(shift + 2 * 60).toBe(60);
    // Zooming with the buttons keeps the middle still.
    expect(shiftAfterZoom(40, 0, 2, 3, 300, 300)).toBe(60);
  });

  it('moves the tapped point to the middle, as far as the image allows', () => {
    expect(shiftToCentre(0, 100, 300, 300, 3)).toBe(-100);
    expect(shiftToCentre(-100, -50, 300, 300, 3)).toBe(-50);
    expect(shiftToCentre(0, 400, 300, 300, 2)).toBe(-150);
    expect(shiftToCentre(0, 100, 300, 300, 1)).toBe(0);
  });

  it('shows the scale as a whole percentage', () => {
    expect(zoomPercent(1)).toBe(100);
    expect(zoomPercent(2.456)).toBe(246);
  });
});
