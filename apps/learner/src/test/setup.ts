// Replaces the native modules that the app uses, before each test file.
// Tests set the device language with `setDeviceLanguage()`.
import { jest } from '@jest/globals';
// Gesture Handler's own mocks of its native parts (ADR-011).
import 'react-native-gesture-handler/jestSetup';

// Gesture Handler uses Reanimated and Worklets when it finds them. Under Jest
// it finds neither, so it calls the gestures' callbacks as plain JavaScript.
jest.mock('react-native-gesture-handler/src/handlers/gestures/reanimatedWrapper', () => ({
  Reanimated: undefined,
  Worklets: undefined,
}));
jest.mock('react-native-gesture-handler/lib/module/handlers/gestures/reanimatedWrapper', () => ({
  Reanimated: undefined,
  Worklets: undefined,
}));

// The part of the SQLite built into Node.js that the expo-sqlite mock uses.
// The app has no Node.js types, because its code runs on Hermes. Jest lets a
// mock refer only to names that start with "mock".
interface MockNodeDatabase {
  exec(source: string): void;
  prepare(source: string): {
    run(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
  };
  close(): void;
}

// SQLite runs on the SQLite built into Node.js. A database stays in memory
// under its name until a test deletes it, as a file stays on the device, so
// a test can open the store again as the app does at its next start.
jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = jest.requireActual<{
    DatabaseSync: new (location: string) => MockNodeDatabase;
  }>('node:sqlite');
  const databases = new Map<string, MockNodeDatabase>();

  return {
    __esModule: true,
    openDatabaseSync(name: string) {
      const db = databases.get(name) ?? new DatabaseSync(':memory:');
      databases.set(name, db);
      return {
        execSync(source: string) {
          db.exec(source);
        },
        runSync(source: string, params: unknown[]) {
          return db.prepare(source).run(...params);
        },
        getAllSync(source: string, params: unknown[]) {
          return db.prepare(source).all(...params);
        },
        withTransactionSync(task: () => void) {
          db.exec('BEGIN');
          try {
            task();
            db.exec('COMMIT');
          } catch (error) {
            db.exec('ROLLBACK');
            throw error;
          }
        },
        // The connections of a name share one database, which deleteDatabaseSync closes.
        closeSync() {
          return undefined;
        },
      };
    },
    deleteDatabaseSync(name: string) {
      databases.get(name)?.close();
      databases.delete(name);
    },
  };
});

// The SQLite key-value store keeps its items in memory.
jest.mock('expo-sqlite/kv-store', () => {
  const items = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => items.get(key) ?? null,
      setItemSync: (key: string, value: string) => {
        items.set(key, value);
      },
      removeItemSync: (key: string) => items.delete(key),
      getAllKeysSync: () => [...items.keys()],
      clearSync: () => {
        items.clear();
        return true;
      },
    },
  };
});

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(),
}));

// Random bytes come from the random generator built into Node.js.
jest.mock('expo-crypto', () => {
  const { randomBytes } = jest.requireActual<{ randomBytes: (size: number) => Uint8Array }>(
    'node:crypto',
  );
  return {
    __esModule: true,
    getRandomBytes: (count: number) => new Uint8Array(randomBytes(count)),
  };
});

// Reanimated and Worklets need native modules that Jest lacks. The app uses
// few of their functions, so these stand-ins give shared values that hold
// plain values, and animations that end at once and tell their callbacks so.
// The stand-in device does not ask for reduced motion (ADR-011).
jest.mock('react-native-worklets', () => mockWorklets());
// expo-router's testing library mocks Worklets with this file, whose
// callbacks come a moment later, outside the test's act(), so it gets the
// stand-in too.
jest.mock('react-native-worklets/src/mock', () => mockWorklets());

/** Stands in for Worklets in the tests: a callback for React runs at once. */
function mockWorklets() {
  return {
    __esModule: true,
    scheduleOnRN: (callback: (...args: unknown[]) => void, ...args: unknown[]) => {
      callback(...args);
    },
  };
}

/** Stands in for Reanimated in the tests. */
function mockReanimated() {
  const { View } = jest.requireActual<{ View: unknown }>('react-native');
  const { useRef } = jest.requireActual<{ useRef: <T>(value: T) => { current: T } }>('react');
  function hold<T>(initial: T) {
    const holder = { value: initial };
    return {
      get value() {
        return holder.value;
      },
      set value(next: T) {
        holder.value = next;
      },
      get: () => holder.value,
      set: (next: T) => {
        holder.value = next;
      },
    };
  }
  const useSharedValue = <T>(initial: T) => useRef(hold(initial)).current;
  const { ScrollView } = jest.requireActual<{ ScrollView: unknown }>('react-native');
  const createAnimatedComponent = (component: unknown) => component;
  const curve = (t: number) => t;
  // A straight line through two points, clamped to the second range, as the
  // interpolations of the app use it.
  const share = (value: number, [from, to]: readonly number[]) =>
    Math.min(1, Math.max(0, (value - (from ?? 0)) / ((to ?? 1) - (from ?? 0))));
  const finish = <T>(value: T, _config?: unknown, callback?: (finished?: boolean) => void) => {
    callback?.(true);
    return value;
  };
  // An entering or exiting animation of a view, whose settings chain and do nothing here.
  const layoutAnimation = () => {
    const builder: Record<string, () => unknown> = {};
    for (const name of ['delay', 'duration', 'easing', 'reduceMotion', 'withCallback']) {
      builder[name] = () => builder;
    }
    return builder;
  };
  return {
    __esModule: true,
    default: { View, ScrollView, createAnimatedComponent },
    createAnimatedComponent,
    useSharedValue,
    makeMutable: hold,
    useAnimatedStyle: (updater: () => object) => updater(),
    useAnimatedProps: (updater: () => object) => updater(),
    useAnimatedRef: () => useRef(null),
    useAnimatedScrollHandler:
      (handlers: { onScroll?: (event: unknown) => void }) => (event: { nativeEvent?: unknown }) => {
        handlers.onScroll?.(event.nativeEvent);
      },
    useAnimatedReaction: () => undefined,
    useDerivedValue: <T>(updater: () => T) => ({
      get: updater,
      get value() {
        return updater();
      },
    }),
    // The stand-in device has no keyboard on the screen.
    useAnimatedKeyboard: () => ({ height: useSharedValue(0), state: useSharedValue(0) }),
    useReducedMotion: () => false,
    ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
    scrollTo: () => undefined,
    cancelAnimation: () => undefined,
    interpolate: (value: number, input: readonly number[], output: readonly number[]) =>
      (output[0] ?? 0) + ((output[1] ?? 0) - (output[0] ?? 0)) * share(value, input),
    interpolateColor: (value: number, input: readonly number[], output: readonly string[]) =>
      share(value, input) >= 0.5 ? output[1] : output[0],
    Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    withTiming: finish,
    withSpring: finish,
    withDelay: <T>(_delay: number, animation: T) => animation,
    withSequence: <T>(...animations: T[]) => animations[animations.length - 1],
    withRepeat: <T>(animation: T) => animation,
    FadeIn: layoutAnimation(),
    FadeOut: layoutAnimation(),
    LayoutAnimationConfig: ({ children }: { children: unknown }) => children,
    Easing: {
      linear: curve,
      back: () => curve,
      bezier: () => curve,
      cubic: curve,
      quad: curve,
      in: (easing: typeof curve) => easing,
      out: (easing: typeof curve) => easing,
      inOut: (easing: typeof curve) => easing,
    },
  };
}

jest.mock('react-native-reanimated', () => mockReanimated());
// expo-router's testing library mocks Reanimated with this file, whose real
// version fails under Jest with Reanimated 4.7, so it gets the stand-in too.
jest.mock('react-native-reanimated/mock', () => mockReanimated());

// The native splash screen, which the launch screen hides (SWR-APP-150).
// The notifications on the phone, which no test may make unless it gives leave (SWR-APP-234).
jest.mock('expo-notifications', () => ({
  __esModule: true,
  AndroidImportance: { DEFAULT: 3 },
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false, canAskAgain: false })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false, canAskAgain: false })),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notification')),
}));

jest.mock('expo-splash-screen', () => ({
  __esModule: true,
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  setOptions: jest.fn(),
  hide: jest.fn(),
}));

// The tests start on the home screen, as for a learner who has seen the
// welcome tour (SWR-APP-151). The tests of the tour use the store itself
// with jest.unmock('./tourStore').
jest.mock('../welcome/tourStore', () => ({
  tourStore: {
    seen: () => true,
    markSeen: jest.fn(),
    reset: jest.fn(),
    subscribe: () => () => undefined,
  },
}));

// The learner of the tests has access to the whole package, so that the tests
// of the pages need no account. The app's own check decides in a test that
// gives the app an API address, or that asks for it with lockAsTheApp().
jest.mock('../access/access', () => {
  const access = jest.requireActual<typeof import('../access/access')>('../access/access');
  const config = jest.requireActual<typeof import('../account/config')>('../account/config');
  const { mockItems } = jest.requireMock<{ mockItems: Map<string, string> }>('expo-secure-store');
  return {
    ...access,
    __esModule: true,
    accessTo: (facts: Parameters<typeof access.accessTo>[0]) =>
      config.apiUrl() === undefined && !mockItems.has('test.locks')
        ? 'granted'
        : access.accessTo(facts),
  };
});

// The typeface loads from the app's assets through a native module (ADR-012).
// Here it is ready at once, so that every test sees the first frame of the
// app at once. A test can hold it with mockReturnValue([false, null]).
jest.mock('expo-font', () => ({
  ...jest.requireActual<object>('expo-font'),
  __esModule: true,
  useFonts: jest.fn(() => [true, null]),
}));

// The device's voices for read-aloud (ADR-006): Swedish and English, but no
// Arabic, as TC-APP-049 describes the device. Speaking ends at once.
jest.mock('expo-speech', () => ({
  __esModule: true,
  getAvailableVoicesAsync: jest.fn(() =>
    Promise.resolve([
      { identifier: 'sv-se-x-voice', name: 'Svenska', language: 'sv-SE', quality: 'Default' },
      { identifier: 'en-gb-x-voice', name: 'English', language: 'en-GB', quality: 'Default' },
    ]),
  ),
  speak: jest.fn((_text: string, options?: { onDone?: () => void }) => {
    options?.onDone?.();
  }),
  stop: jest.fn(() => Promise.resolve()),
}));

// The phone's haptics, which the stand-in device notes by their names in the
// order in which they come. takeHaptics() in haptics.ts reads them.
jest.mock('expo-haptics', () => {
  const given: string[] = [];
  const give = (name: string) => {
    given.push(name);
    return Promise.resolve();
  };
  return {
    __esModule: true,
    notificationAsync: give,
    impactAsync: give,
    performAndroidHapticsAsync: give,
    NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
    ImpactFeedbackStyle: { Rigid: 'rigid', Soft: 'soft' },
    AndroidHaptics: { Keyboard_Tap: 'keyboard-tap', Long_Press: 'long-press' },
    /** For the tests: the haptics that the app has given. */
    mockGiven: given,
  };
});

// Secure storage keeps its items in memory; clearStoredChoices() empties it.
jest.mock('expo-secure-store', () => {
  const items = new Map<string, string>();
  return {
    __esModule: true,
    getItemAsync: (key: string) => Promise.resolve(items.get(key) ?? null),
    setItemAsync: (key: string, value: string) => {
      items.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      items.delete(key);
      return Promise.resolve();
    },
    /** For the tests: every item, and a way to forget them. */
    mockItems: items,
  };
});
