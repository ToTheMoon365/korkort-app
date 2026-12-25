// S02, the first step of the sign-in, against its design (sign-in-flow.png and
// sign-in-motion.png), rendered with the app's layout and router. TC-APP-119
// checks the same on a phone, with the look of the drawings. The stand-in for
// Reanimated computes the styles when the screen renders (src/test/setup.ts),
// so a test that holds the hand-over at a point reads the styles there.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Dimensions, StyleSheet, type ViewStyle } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import RootLayout from '../../app/_layout';
import * as config from '../account/config';
import * as server from '../account/developmentServer';
import { fitOf } from '../design/fit';
import { pageOpacity, pageScale } from '../design/pageMotion';
import { raisedWaveBottom } from '../design/RaisedWave';
import { HomeScreen } from '../screens/HomeScreen';
import { SignInScreen } from '../screens/SignInScreen';
import { clearStoredChoices, setDeviceLanguage } from '../test/device';

// The tour leads here at the first start, so these tests use the tour's store itself.
jest.unmock('../welcome/tourStore');

const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  'sign-in': SignInScreen,
};

const hidden = { includeHiddenElements: true };

/** The routes of the API that the app called. */
let requests: string[];

/** How the fake API answers a request for a code: a status, or no connection. */
let answer: number | 'no connection' | 'never';

beforeEach(() => {
  clearStoredChoices();
  setDeviceLanguage('sv');
  requests = [];
  answer = 200;
  jest.spyOn(config, 'apiUrl').mockReturnValue('https://api.teoriproffs.test');
  globalThis.fetch = jest.fn((url: string) => {
    requests.push(url.replace('https://api.teoriproffs.test', ''));
    if (answer === 'never') return new Promise(() => undefined);
    if (answer === 'no connection') return Promise.reject(new Error('No connection.'));
    return Promise.resolve({ status: answer, json: () => Promise.resolve({ success: true }) });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  jest.restoreAllMocks();
});

function styleOf(testID: string): ViewStyle {
  return (
    StyleSheet.flatten(screen.getByTestId(testID, hidden).props.style as ViewStyle | undefined) ??
    {}
  );
}

/** The transform of an element as one object, such as { translateX: 20 }. */
function transformOf(testID: string): Record<string, number> {
  const transform = (styleOf(testID).transform ?? []) as Record<string, number>[];
  return Object.assign({}, ...transform) as Record<string, number>;
}

/** The opacity of a label of the main button, which screen readers skip. */
function labelOpacity(text: string): number | undefined {
  const label = within(screen.getByTestId('send-code')).getByText(text, hidden);
  const layer = label.parent;
  if (layer === null) throw new Error(`No layer around ${text}.`);
  const style = StyleSheet.flatten(layer.props.style as ViewStyle | undefined) as
    ViewStyle | undefined;
  return typeof style?.opacity === 'number' ? style.opacity : undefined;
}

async function openSignIn() {
  await renderRouter(routes, { initialUrl: '/sign-in' });
  await screen.findByTestId('sign-in-email-step');
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole('button', { name }));
}

const acceptance = /^Jag godkänner användarvillkoren\. Är jag under 18 år/;

describe('TC-APP-119 S02 follows its design (SWR-APP-081, SWR-APP-082)', () => {
  it('starts its content at least 36 dp below the wave, which stands where the tour has it', async () => {
    const size = Dimensions.get('window');
    await openSignIn();

    const scroll = screen.getByTestId('sign-in-email-step').children[1];
    if (typeof scroll === 'string' || scroll === undefined) throw new Error('No scroll view.');
    const content: ViewStyle =
      StyleSheet.flatten(scroll.props.contentContainerStyle as ViewStyle | undefined) ?? {};
    // 36 dp grown with the screen (D-136), and 24 dp more on a screen as tall as this one.
    expect(content.paddingTop).toBeCloseTo(
      raisedWaveBottom(size.width, size.height) + (36 + 24) * fitOf(size.width, size.height),
    );
    expect(screen.getByRole('header', { name: 'Logga in' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Vi skickar en kod till din e-post.\nÄr du ny här skapas ditt konto samtidigt.',
      ),
    ).toBeOnTheScreen();
  });

  it('offers the email keyboard and the autofill of the address under a visible label', async () => {
    await openSignIn();
    const field = screen.getByLabelText('E-postadress');

    expect(screen.getByText('E-postadress')).toBeOnTheScreen();
    expect(field.props.keyboardType).toBe('email-address');
    expect(field.props.autoComplete).toBe('email');
    expect(field.props.textContentType).toBe('emailAddress');
    expect(field.props.placeholder).toBe('namn@exempel.se');
  });

  it('keeps Skicka kod enabled, and shows each error at its field and sends nothing', async () => {
    await openSignIn();
    expect(screen.getByRole('button', { name: 'Skicka kod' })).toBeEnabled();

    await press('Skicka kod');
    expect(screen.getByText('Skriv en giltig e-postadress.')).toBeOnTheScreen();
    expect(screen.getByText('Godkänn villkoren för att få en kod.')).toBeOnTheScreen();
    expect(requests).toEqual([]);

    // Each error leaves when its field is fixed.
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'amina@exempel');
    expect(screen.queryByText('Skriv en giltig e-postadress.')).toBeNull();
    await press('Skicka kod');
    expect(screen.getByText('Skriv en giltig e-postadress.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('checkbox', { name: acceptance }));
    expect(screen.queryByText('Godkänn villkoren för att få en kod.')).toBeNull();
    expect(requests).toEqual([]);
  });

  it('says Skickar kod while it sends, and takes no second tap', async () => {
    answer = 'never';
    await openSignIn();
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'amina@exempel.se');
    await fireEvent.press(screen.getByRole('checkbox', { name: acceptance }));
    await press('Skicka kod');

    const button = screen.getByRole('button', { name: 'Skickar kod\u00a0…' });
    expect(button).toBeBusy();
    await fireEvent.press(button);
    expect(requests).toHaveLength(1);
  });

  it('says above the button why no code came, and keeps what the learner wrote', async () => {
    answer = 'no connection';
    await openSignIn();
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'amina@exempel.se');
    await fireEvent.press(screen.getByRole('checkbox', { name: acceptance }));
    await press('Skicka kod');

    const bar = within(screen.getByTestId('action-bar'));
    expect(
      await bar.findByText(
        'Det gick inte att nå servern. Kontrollera anslutningen och försök igen.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('E-postadress')).toHaveDisplayValue('amina@exempel.se');
    expect(screen.getByRole('checkbox', { name: acceptance })).toBeChecked();

    answer = 429;
    await press('Skicka kod');
    expect(
      await bar.findByText('Du har bett om för många koder. Vänta en stund och försök igen.'),
    ).toBeOnTheScreen();
  });

  it('says that the sign-in opens later in a build without the API (D-116)', async () => {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    jest.spyOn(server, 'developmentServer').mockReturnValue(undefined);
    await openSignIn();
    await fireEvent.changeText(screen.getByLabelText('E-postadress'), 'amina@exempel.se');
    await fireEvent.press(screen.getByRole('checkbox', { name: acceptance }));
    await press('Skicka kod');

    expect(
      within(screen.getByTestId('action-bar')).getByText(
        'Inloggningen öppnar när pilotens server är i drift.',
      ),
    ).toBeOnTheScreen();
    expect(requests).toEqual([]);
  });

  it('rides the button on the keyboard and hides the row under it', async () => {
    const keyboard = { height: { get: () => 300, value: 300 }, state: { get: () => 2, value: 2 } };
    jest
      .spyOn(Reanimated, 'useAnimatedKeyboard')
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- the step uses it (EmailStep.tsx).
      .mockReturnValue(keyboard as unknown as ReturnType<typeof Reanimated.useAnimatedKeyboard>);
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    await openSignIn();

    const layout = async (testID: string, box: { y: number; height: number }) => {
      await act(async () => {
        await fireEvent(screen.getByTestId(testID, hidden), 'layout', {
          nativeEvent: { layout: { x: 0, width: 393, ...box } },
        });
      });
    };
    await layout('sign-in-email-step', { y: 0, height: 852 });
    await layout('send-code-place', { y: 0, height: 48 });
    await layout('action-bar', { y: 700, height: 152 });

    // The button ends at 748, and the keyboard starts at 852 - 300 = 552:
    // the button rises 748 + 12 - 552 = 208 dp, to 12 dp above the keyboard,
    // where the 12 dp grow with the screen (D-136).
    const { width, height } = Dimensions.get('window');
    expect(transformOf('action-bar').translateY).toBeCloseTo(
      -(748 + 12 * fitOf(width, height) - 552),
    );
    expect(styleOf('sign-in-quiet').opacity).toBe(0);
  });
});

describe('TC-APP-119 the way from the tour to S02 (D-135)', () => {
  /**
   * Holds the hand-over at a share of the way, as on a device while it runs:
   * a spring, or with reduced motion a fade.
   */
  function holdHandOver(share: number) {
    const hold = (value: number) => (value === 1 ? share : value);
    jest
      .spyOn(Reanimated, 'withSpring')
      .mockImplementation(hold as unknown as typeof Reanimated.withSpring);
    jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation(hold as unknown as typeof Reanimated.withTiming);
  }

  async function startFromLastPage() {
    jest.spyOn(config, 'apiUrl').mockReturnValue(undefined);
    await renderRouter(routes, { initialUrl: '/' });
    await screen.findByTestId('welcome-tour');
    for (let page = 1; page < 4; page += 1) await press('Nästa');
    await press('Kom igång');
  }

  it('swaps the label of the button in two halves, Kom igång out and then Skicka kod in', async () => {
    holdHandOver(0.25);
    await startFromLastPage();
    expect(labelOpacity('Kom igång')).toBe(0.5);
    expect(labelOpacity('Skicka kod')).toBe(0);
    expect(styleOf('sign-in-quiet').opacity).toBe(0);
  });

  it('brings Skicka kod and the row under it in during the second half', async () => {
    holdHandOver(0.75);
    await startFromLastPage();
    expect(labelOpacity('Kom igång')).toBe(0);
    expect(labelOpacity('Skicka kod')).toBe(0.5);
    expect(styleOf('sign-in-quiet').opacity).toBe(0.5);
    // The row rises the last 8 dp as it comes, grown with the screen.
    const { width, height } = Dimensions.get('window');
    expect(transformOf('sign-in-quiet').translateY).toBeCloseTo(4 * fitOf(width, height));
  });

  it('moves the content in from the end edge with the page motion of the tour', async () => {
    holdHandOver(0.75);
    await startFromLastPage();
    const { translateX, scale } = transformOf('sign-in-content');
    // A quarter of the way is left: the content is a quarter of the screen to the right.
    expect(translateX).toBeCloseTo(Dimensions.get('window').width / 4);
    expect(scale).toBeCloseTo(pageScale(0.25));
    expect(styleOf('sign-in-content').opacity).toBeCloseTo(pageOpacity(0.25));
  });

  it('only fades the content when the system reduces motion', async () => {
    jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
    holdHandOver(0.75);
    await startFromLastPage();
    const { translateX, scale } = transformOf('sign-in-content');
    expect(translateX).toBe(0);
    expect(scale).toBe(1);
    expect(styleOf('sign-in-content').opacity).toBeCloseTo(pageOpacity(0.25));
    expect(transformOf('sign-in-quiet').translateY).toBe(0);
  });
});
