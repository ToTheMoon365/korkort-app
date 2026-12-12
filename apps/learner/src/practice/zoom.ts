// The arithmetic of the full-screen image view (SWR-APP-004, ADR-011). The
// image is centred in the view at the size that fits it, and the learner
// zooms it by a scale and moves it by a shift from that centre. Each axis is
// computed on its own. The functions are worklets, so that the gestures can
// run them on the UI thread.

/** The image's own size, at which it fits the view. */
export const minZoom = 1;
/** Four times the image's size, more than the three times that SWR-APP-004 asks for. */
export const maxZoom = 4;
/** How much a zoom button changes the scale. */
export const zoomStep = 1;
/** The scale that a double tap zooms to. */
export const doubleTapZoom = 3;

/** The scale, kept between the smallest and the largest zoom. */
export function clampZoom(scale: number): number {
  'worklet';
  return Math.min(maxZoom, Math.max(minZoom, scale));
}

/**
 * The shift along one axis, kept so that the zoomed image covers the view
 * where it is larger than the view, and stays centred where it is not.
 *
 * @param view The size of the view along the axis.
 * @param image The size of the image at scale 1 along the axis.
 */
export function clampShift(shift: number, view: number, image: number, scale: number): number {
  'worklet';
  const limit = (image * scale - view) / 2;
  if (limit <= 0) return 0;
  return Math.min(limit, Math.max(-limit, shift));
}

/**
 * The shift along one axis after a change of scale, which keeps the point
 * `focus` of the view still: a pinch keeps the point between the fingers,
 * a button keeps the middle of the view.
 *
 * @param focus The point of the view, measured from its middle.
 */
export function shiftAfterZoom(
  shift: number,
  focus: number,
  from: number,
  to: number,
  view: number,
  image: number,
): number {
  'worklet';
  return clampShift(focus - (focus - shift) * (to / from), view, image, to);
}

/**
 * The shift along one axis that moves the tapped point to the middle of the
 * view, as far as the image allows. A tap does with one pointer what a drag
 * does, as WCAG 2.2 success criterion 2.5.7 asks.
 *
 * @param tap The tapped point of the view, measured from its middle.
 */
export function shiftToCentre(
  shift: number,
  tap: number,
  view: number,
  image: number,
  scale: number,
): number {
  'worklet';
  return clampShift(shift - tap, view, image, scale);
}

/** The scale as a whole percentage of the image's own size, for the zoom level that the screen shows. */
export function zoomPercent(scale: number): number {
  'worklet';
  return Math.round(scale * 100);
}
