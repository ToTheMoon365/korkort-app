/** The person or company that is responsible for the personal data, as the privacy notice names it. */
export interface Controller {
  name: string;
  email: string;
}

/**
 * The controller of the pilot's personal data. The pilot has no company, so
 * the PO is the controller as a private person (data inventory, G-6). The
 * build takes their name and address from its environment, from
 * `EXPO_PUBLIC_CONTROLLER_NAME` and `EXPO_PUBLIC_CONTROLLER_EMAIL`, so that
 * the repository holds neither. Undefined when the build lacks them.
 */
export function controller(): Controller | undefined {
  // Expo puts these into the bundle when it builds the app; each needs its
  // full name written out, as here.
  const name: unknown = process.env.EXPO_PUBLIC_CONTROLLER_NAME;
  const email: unknown = process.env.EXPO_PUBLIC_CONTROLLER_EMAIL;
  const given = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  return given(name) === '' || given(email) === ''
    ? undefined
    : { name: given(name), email: given(email) };
}
