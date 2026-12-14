// The screen gallery of the development build (WP-051): every state of the
// designed screens with made-up data, so that the PO and a designer can
// review them on a phone in Expo Go, also without the pilot's server. The
// gallery's own labels are for the team, so they are in English only. Only
// the routes in app/dev/ load this file, in a __DEV__ branch, so that a
// production build holds none of it.
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Access } from '../access/access';
import type { Fetch } from '../account/client';
import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { LinkRow } from '../design/LinkRow';
import { MessageScreen } from '../design/MessageScreen';
import { Screen } from '../design/Screen';
import { spacing } from '../design/tokens';
import { HomeView } from '../home/HomeView';
import type { ReadinessFacts } from '../home/ReadinessPanel';
import { WelcomeView } from '../home/WelcomeView';
import { SignInFlow } from '../screens/SignInScreen';
import { UpdateNoticeView } from '../updates/UpdateNotice';
import type { UpdateState } from '../updates/UpdatesProvider';

interface GalleryState {
  id: string;
  title: string;
  /** The screen in this state. */
  Show: () => ReactNode;
}

interface GalleryGroup {
  title: string;
  /** How to use the states, when they need more than a look. */
  note?: string;
  states: GalleryState[];
}

const firstStart: ReadinessFacts = { answered: 0, needed: 150, probability: undefined };
const underway: ReadinessFacts = { answered: 38, needed: 112, probability: undefined };
const estimated: ReadinessFacts = { answered: 412, needed: 0, probability: 0.72 };

function noop() {
  // The gallery's update offer does nothing.
}

function Update({ state }: { state: UpdateState }) {
  return <UpdateNoticeView state={state} onUpdate={noop} onLater={noop} />;
}

/** The home of a learner with access to car B, in the given state. */
function Home({
  readiness = underway,
  access = 'granted',
  notice,
  content = true,
}: {
  readiness?: ReadinessFacts;
  access?: Access;
  notice?: ReactNode;
  content?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <HomeView
      packageName={content ? t('packageNames.carB') : undefined}
      readiness={readiness}
      access={access}
      notice={notice}
    />
  );
}

function Welcome({ notice }: { notice?: ReactNode }) {
  const router = useRouter();
  return (
    <WelcomeView
      notice={notice}
      onSignIn={() => {
        router.push('/dev/sign-in');
      }}
    />
  );
}

/** Waits as a network would, so that the busy state of the buttons shows. */
function networkDelay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 700));
}

function reply(status: number, body: unknown = {}) {
  return { status, json: () => Promise.resolve(body) };
}

/**
 * A fake API for the sign-in. Every address gets a code; one that starts
 * with "many" has asked for too many, and one that starts with "offline"
 * finds no connection. The code 123456 signs in, 000000 is blocked after
 * too many attempts, and any other code is wrong.
 */
const galleryFetch: Fetch = async (url, init) => {
  await networkDelay();
  const body = JSON.parse(init.body) as { email?: unknown; otp?: unknown };
  const email = typeof body.email === 'string' ? body.email : '';
  if (email.startsWith('offline')) throw new TypeError('Network request failed');
  if (url.endsWith('/send-verification-otp')) return reply(email.startsWith('many') ? 429 : 200);
  if (body.otp === '123456') return reply(200, { token: 'gallery' });
  return reply(body.otp === '000000' ? 403 : 400);
};

/** The gallery keeps no session, so the real account on the device stays as it is. */
async function keepNothing() {
  // Nothing to keep.
}

function SignIn() {
  return <SignInFlow apiUrl="https://gallery.invalid" fetch={galleryFetch} keep={keepNothing} />;
}

const groups: GalleryGroup[] = [
  {
    title: 'S01 Home: the welcome sign',
    states: [
      { id: 'welcome', title: 'Not signed in', Show: () => <Welcome /> },
      {
        id: 'welcome-update',
        title: 'Not signed in, a new version offered',
        Show: () => <Welcome notice={<Update state="offered" />} />,
      },
    ],
  },
  {
    title: 'S01 Home',
    states: [
      {
        id: 'home-first',
        title: 'First start, no answers',
        Show: () => <Home readiness={firstStart} />,
      },
      { id: 'home-underway', title: '38 answers', Show: () => <Home /> },
      {
        id: 'home-estimate',
        title: 'The readiness estimate',
        Show: () => <Home readiness={estimated} />,
      },
      {
        id: 'home-update',
        title: 'A new version offered',
        Show: () => <Home notice={<Update state="offered" />} />,
      },
      {
        id: 'home-downloading',
        title: 'The new version downloads',
        Show: () => <Home notice={<Update state="downloading" />} />,
      },
      {
        id: 'home-update-failed',
        title: 'The download failed',
        Show: () => <Home notice={<Update state="failed" />} />,
      },
      { id: 'home-no-access', title: 'No access', Show: () => <Home access="none" /> },
      {
        id: 'home-other-account',
        title: "Another account's study",
        Show: () => <Home access="other account" />,
      },
      {
        id: 'home-no-content',
        title: 'No content on the device',
        Show: () => <Home content={false} />,
      },
    ],
  },
  {
    title: 'S02 and S03 Sign-in',
    note: 'Against a fake API. Any address gets a code; one that starts with "many" has asked for too many, and one that starts with "offline" has no connection. The code 123456 signs in, 000000 is blocked after too many attempts, and any other code is wrong. The gallery keeps no session.',
    states: [{ id: 'sign-in', title: 'Sign-in, step by step', Show: () => <SignIn /> }],
  },
];

/** The list of the gallery's states, each of which opens full screen. */
export function GalleryList() {
  return (
    <Screen>
      <BackButton label="Back" />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" accessibilityRole="header">
          Screen gallery
        </AppText>
        <AppText variant="muted">
          Every state of the designed screens, with made-up data. Go back with the system&apos;s
          back gesture. Change the language and the text size on the welcome sign or in the
          settings.
        </AppText>
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <AppText variant="heading" accessibilityRole="header">
              {group.title}
            </AppText>
            {group.note !== undefined && <AppText variant="muted">{group.note}</AppText>}
            <View>
              {group.states.map((state) => (
                <LinkRow
                  key={state.id}
                  href={{ pathname: '/dev/[state]', params: { state: state.id } }}
                  label={state.title}
                  testID={`gallery-${state.id}`}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

/** One state of the gallery, full screen. */
export function GalleryState({ id }: { id: string | undefined }) {
  const state = groups.flatMap((group) => group.states).find((candidate) => candidate.id === id);
  if (state === undefined) return <MessageScreen message="The gallery has no such state." />;
  const { Show } = state;
  return <Show />;
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.l,
    paddingTop: spacing.m,
    paddingBottom: spacing.xl,
  },
  group: {
    gap: spacing.s,
  },
});
