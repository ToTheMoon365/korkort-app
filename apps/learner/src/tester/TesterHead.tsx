import House from 'lucide-react-native/icons/house';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { partSizes } from '../design/tokens';
import type { Growth } from '../home/growth';
import { leastHeadHeight } from '../home/headField';
import type { HomeFrame } from '../home/homeFrame';
import {
  besideRing,
  HeadLine,
  HeadWordsBox,
  lineRoom,
  PageHeadBox,
  PageHeadField,
  pageHeadMeasures,
  PageRing,
  usePageHead,
} from '../home/PageHead';
import { HeadPill } from '../settings/HeadPill';

import { BareCone } from './TesterDrawings';
import { testerHead } from './testerLook';

/** The cone in the ring, a little over its middle, in dp at a fit of 1. */
const cone = { size: 82, up: 4 } as const;

/** The motion of a page at rest, since this one never grows out of Home. */
function useAtRest(): Growth {
  return {
    home: useSharedValue<HomeFrame | undefined>(undefined),
    shape: useSharedValue(1),
    own: useSharedValue(1),
  };
}

/**
 * The head of the page of a tester (S50): that of the settings in linen, with
 * the cone in the place of the learner's card, the moment that holds now, and
 * the way to the app as it is with that.
 */
export function TesterHead({
  title,
  pressed,
  scroll,
}: {
  title: string;
  /** Whether the tester presses the head, which shows on the way that it leads. */
  pressed: boolean;
  scroll: SharedValue<number>;
}) {
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const height = Math.round(top + leastHeadHeight * fit);
  const head = usePageHead({ height, scroll, growth: useAtRest() });
  const wordsTop = top + pageHeadMeasures.words * fit;
  const room = lineRoom(head, { top: wordsTop, statusBar: top, fit });
  const beside = besideRing(width, fit);
  return (
    <PageHeadBox height={height} testID="tester-head">
      <PageHeadField head={head} stands colours={testerHead} />
      <HeadWordsBox head={head} top={wordsTop} width={beside} testID="tester-words">
        <HeadLine room={room} style={[styles.title, { height: 36 * fit }]}>
          <AppText style={styles.name} numberOfLines={1} testID="tester-moment">
            {title}
          </AppText>
        </HeadLine>
        <HeadLine room={room} style={{ marginTop: 10 * fit, maxWidth: beside }}>
          <HeadPill icon={House} label="Se appen" pressed={pressed} testID="tester-pill" />
        </HeadLine>
      </HeadWordsBox>
      <PageRing head={head}>
        <View style={{ marginBottom: cone.up * fit }}>
          <BareCone size={cone.size * fit} />
        </View>
      </PageRing>
    </PageHeadBox>
  );
}

const styles = StyleSheet.create({
  title: {
    justifyContent: 'center',
    maxWidth: '100%',
  },
  name: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
});
