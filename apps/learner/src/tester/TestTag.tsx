import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { dayAndMonth, daysBetween } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { minTouchSize } from '../design/tokens';
import { useToday } from '../today';

import { useChanges } from './changes';
import { momentOf } from './moments';
import { useTester } from './tester';
import { changed } from './testerLook';
import { useBought } from './useBought';

/** The one change that the tag names: the one that Home shows most of. */
function useWhatIsChanged(): string | undefined {
  const { moment, daysAhead = 0, updates, offline = false } = useChanges();
  const bought = useBought();
  const today = useToday();
  if (offline) return 'offline';
  if (daysAhead > 0) return dayAndMonth(today, 'sv');
  if (bought === null) return 'gratis';
  if (bought.timeLeft === 'ended') return 'tiden slut';
  if (bought.timeLeft === 'last days') {
    const left = daysBetween(today, bought.lastDay);
    return left === 1 ? '1 dag kvar' : `${String(left)} dagar kvar`;
  }
  return updates === undefined ? momentOf(moment)?.tag : 'uppdatering';
}

/**
 * The tag on Home as long as the tester has changed something (C67,
 * SWR-APP-346), so that nobody takes it for the app as it is. It says what,
 * and leads to the page of a tester.
 */
export function TestTag() {
  const router = useRouter();
  const fit = useFit();
  const tester = useTester();
  const what = useWhatIsChanged();
  if (tester === undefined || what === undefined) return null;
  const label = `Test: ${what}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Öppnar Test och utveckling"
      onPress={() => {
        router.push('/tester');
      }}
      style={[styles.touch, { height: minTouchSize * fit }]}
      testID="test-tag"
    >
      {({ pressed }) => (
        <View
          style={[
            styles.tag,
            { height: 28 * fit, borderRadius: 14 * fit, paddingHorizontal: 12 * fit },
            pressed && styles.pressed,
          ]}
        >
          <AppText style={styles.text} numberOfLines={1}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: {
    justifyContent: 'center',
  },
  tag: {
    justifyContent: 'center',
    backgroundColor: changed.tint,
  },
  pressed: {
    backgroundColor: '#f9d6b8',
  },
  text: {
    color: changed.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
