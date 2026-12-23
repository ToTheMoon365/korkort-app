// The popup that explains a lock (C52, D-193). A press on anything locked, on
// any page, says why it is locked and what opens it, instead of leaving the
// page (SWR-APP-262), and so does a press on what the learner has used up in
// the free version (SWR-APP-264). One popup serves the whole app.
import { useRouter } from 'expo-router';
import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { CoachPart } from '../coach/coachPart';
import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { Sheet, sheetLeaving } from '../design/Sheet';
import { useCalm, useWindowTurn, windowShows } from '../design/windowTurn';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

import { LockArt, lockColours, TwoVersions } from './LockExplained';
import { premiumLock, signInFor, type Locked, type LockedFunction } from './locks';
import { useLockWords } from './lockWords';
import { useAccess } from './useAccess';
import { versionsOf, type Versions } from './versions';

export interface LockRequest {
  what: Locked;
  /** The function behind the lock, which the sign-in shows once it is open (SWR-APP-152). */
  target?: LockedFunction;
  /**
   * Does what is used up once more, such as the free exam, which stays free.
   * A popup that comes by itself offers only Inte nu, because the learner has
   * not asked for more.
   */
  again?: () => void;
  coachPart?: CoachPart;
  /**
   * Whether the popup comes by itself and not on a press, as after the
   * sign-in or the last question of the day. It then waits until the page is
   * there, and takes no tap in its first moment.
   */
  byItself?: boolean;
}

/** How long after a window has gone the popup of a press comes, so that the two never meet, in ms. */
const pressRest = 120;
/** How long the page may take to come in before a popup that comes by itself, in ms. */
const pageRest = 500;
/** How long after its close another sheet may open, when this one has surely gone, in ms. */
const afterThis = sheetLeaving + pressRest;

interface Shown {
  request: LockRequest;
  versions: Versions | undefined;
  open: boolean;
  /** How long no other window has shown when it comes, in ms, or undefined when none is in its way. */
  rest: number | undefined;
}

const LockContext = createContext<((request: LockRequest) => void) | null>(null);

export function LockProvider({ children }: { children: ReactNode }) {
  const db = useStore();
  const release = useStudyPackage();
  const [shown, setShown] = useState<Shown>();
  const turn = useWindowTurn(shown?.open === true && shown.rest !== undefined, {
    first: true,
    rest: shown?.rest,
  });

  const explain = useCallback(
    (request: LockRequest) => {
      setShown({
        request,
        versions: release === undefined ? undefined : versionsOf(db, release),
        open: true,
        // A sheet with a locked step in it goes first, because an iPhone shows one window at a time.
        rest: request.byItself === true ? pageRest : windowShows() ? pressRest : undefined,
      });
    },
    [db, release],
  );

  return (
    <LockContext value={explain}>
      {children}
      {shown === undefined ? null : (
        <Fit>
          <LockSheet
            request={shown.request}
            versions={shown.versions}
            open={shown.open && (shown.rest === undefined || turn)}
            onClose={() => {
              setShown({ ...shown, open: false });
            }}
            onLeave={() => {
              setShown(undefined);
            }}
          />
        </Fit>
      )}
    </LockContext>
  );
}

/** Says in a popup why something is locked, or that the free version is used up. */
export function useExplainLock(): (request: LockRequest) => void {
  const explain = use(LockContext);
  if (explain === null) throw new Error('useExplainLock() needs a LockProvider above it.');
  return explain;
}

function LockSheet({
  request,
  versions,
  open,
  onClose,
  onLeave,
}: {
  request: LockRequest;
  versions: Versions | undefined;
  open: boolean;
  /** Closes the popup, which then goes out. */
  onClose: () => void;
  /** Takes the popup away at once, as the next page comes in. */
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const access = useAccess();
  const wordsOf = useLockWords();
  const { what, target, again, coachPart, byItself = false } = request;
  const { title, text, holds } = wordsOf(what, access, versions);
  const look = lockColours(what, coachPart);
  const signedOut = access === 'signed out';
  // With premium, only the coach's questions of the day are ever used up, and nothing opens more.
  const done = access === 'granted';
  // A sync that brings premium meanwhile opens what the popup explains.
  const shown = open && !(done && what !== 'coachUsedUp');
  const calm = useCalm(shown);
  const takesTap = () => !byItself || calm();

  function close() {
    if (takesTap()) onClose();
  }

  /** Does what is used up once more: a session comes in at once, and the start of an exam after the popup. */
  function doAgain() {
    if (!takesTap()) return;
    if (what === 'examUsedUp' && again !== undefined) {
      onClose();
      setTimeout(again, afterThis);
    } else {
      onLeave();
      again?.();
    }
  }

  function goOn() {
    if (!takesTap()) return;
    onLeave();
    if (signedOut) router.push(signInFor(target, premiumLock(what)));
    else router.push('/purchase');
  }

  return (
    <Sheet
      open={shown}
      onClose={close}
      title={title}
      art={<LockArt what={what} coachPart={coachPart} />}
      action={
        done
          ? { label: t('lock.coachUsedUp.ok'), onPress: close, testID: 'lock-ok' }
          : {
              label: signedOut ? t('account.signIn') : t('lock.seePremium'),
              onPress: goOn,
              testID: signedOut ? 'lock-sign-in' : 'lock-premium',
            }
      }
      quiet={
        done
          ? undefined
          : (what === 'practiceUsedUp' || what === 'examUsedUp') && again !== undefined && !byItself
            ? {
                label: t(`lock.${what}.again`),
                onPress: doAgain,
                testID: 'lock-again',
              }
            : { label: t('plan.sheet.notNow'), onPress: close, testID: 'lock-not-now' }
      }
      testID="lock-sheet"
    >
      <AppText style={{ marginTop: 6 * fit }} testID="lock-text">
        {text}
      </AppText>
      {holds === undefined ? null : <TwoVersions {...holds} look={look} />}
    </Sheet>
  );
}
