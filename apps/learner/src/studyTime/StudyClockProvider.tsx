import { addStudyTime, uuidV7 } from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { useStore } from '../store/StoreProvider';

import { createStudyClock, type ShownActivity, type StudyClock } from './studyClock';

const StudyClockContext = createContext<StudyClock | undefined>(undefined);

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

/** A new ID of an activity that has none of its own, such as a lesson that the learner opens. */
export function newActivityId(): string {
  return uuidV7(Date.now(), getRandomBytes(idBytes));
}

/**
 * Counts the study time of the app (SWR-APP-173) and keeps it on the device
 * by day and activity (SWR-APP-197): each touch anywhere in the app, and the
 * app's leaving the foreground and coming back, go to the study clock.
 */
export function StudyClockProvider({ children }: { children: ReactNode }) {
  const db = useStore();
  const [clock] = useState(() =>
    createStudyClock((time) => {
      addStudyTime(db, time);
    }),
  );

  // The clock lives as long as the app, and the store changes with the account (D-192).
  useEffect(() => {
    clock.keepWith((time) => {
      addStudyTime(db, time);
    });
  }, [clock, db]);

  useEffect(() => {
    clock.setForeground(inForeground(AppState.currentState));
    const subscription = AppState.addEventListener('change', (state) => {
      clock.setForeground(inForeground(state));
    });
    return () => {
      subscription.remove();
    };
  }, [clock]);

  return (
    <StudyClockContext value={clock}>
      <View
        style={styles.root}
        onTouchStartCapture={() => {
          clock.touch();
        }}
      >
        {children}
      </View>
    </StudyClockContext>
  );
}

/** Whether the app is in the foreground: not in the background, and not covered by the system, as by a call. */
function inForeground(state: string | null | undefined): boolean {
  return state !== 'background' && state !== 'inactive';
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

/**
 * Counts the study time of the activity while its screen is in the
 * foreground (SWR-APP-173). A screen that shows no activity passes
 * `undefined`.
 *
 * @returns A function that ends the activity and keeps its time so far at
 *   once, for a screen that does more with it, such as an exam that ends
 *   without a result.
 */
export function useStudyActivity(activity: ShownActivity | undefined): () => void {
  const clock = use(StudyClockContext);
  const packageId = activity?.package;
  const kind = activity?.activity;
  const id = activity?.id;

  // useFocusEffect needs a stable callback.
  useFocusEffect(
    useCallback(() => {
      if (
        clock === undefined ||
        packageId === undefined ||
        kind === undefined ||
        id === undefined
      ) {
        return undefined;
      }
      clock.show({ package: packageId, activity: kind, id });
      return () => {
        clock.hide(id);
      };
    }, [clock, packageId, kind, id]),
  );

  const questions = activity?.questions;
  useEffect(() => {
    if (clock === undefined || packageId === undefined || kind === undefined || id === undefined) {
      return;
    }
    clock.update({
      package: packageId,
      activity: kind,
      id,
      ...(questions === undefined ? {} : { questions }),
    });
  }, [clock, packageId, kind, id, questions]);

  return () => {
    if (id !== undefined) clock?.hide(id);
  };
}
