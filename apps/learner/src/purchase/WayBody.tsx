// The cards of the page of Hela vägen, and how they change as the road opens
// (S49, D-204), as opening() in docs/06-ux/mockups/src/home/way.js draws them:
// the access periods fade, and the list of what opens goes up to their place
// with its rows in view all the way. What stands under the list goes out with
// the periods, since the opened road shows only what the learner has now.
import { Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { skipped } from '../design/Aside';
import { useFit } from '../design/fit';
import { cardGap } from '../design/WhiteCard';

import { openingSteps, smooth, stepOf, type Followed, type OpeningStage } from './wayMotion';

export function WayBody({
  first,
  list,
  rest,
  opens,
  change,
  stage,
}: {
  /** What stands over the list, by its name: the access periods, or the one that waits. Nothing by day. */
  first?: { name: string; content: ReactNode };
  list: ReactNode;
  /** What stands under the list. */
  rest?: ReactNode;
  opens: boolean;
  change: Followed;
  stage: OpeningStage;
}) {
  const fit = useFit();
  const height = useSharedValue(0);
  const gap = cardGap * fit;
  const goes = useAnimatedStyle(() => ({
    opacity: 1 - stepOf(change.get(), openingSteps.periods),
  }));
  const rises = useAnimatedStyle(() => ({
    transform: [
      { translateY: -(height.get() + gap) * smooth(stepOf(change.get(), openingSteps.list)) },
    ],
  }));
  // The first card of the page has nothing over it to stand apart from.
  const atTop = <View style={{ marginTop: -gap }} />;
  if (stage === 'done') {
    return (
      <Fragment key="opened">
        {atTop}
        {list}
      </Fragment>
    );
  }
  return (
    <Fragment key="before">
      {first === undefined ? (
        atTop
      ) : (
        <Animated.View
          {...skipped(!opens)}
          style={[opens && styles.untouched, goes]}
          onLayout={(event) => {
            height.set(event.nativeEvent.layout.height);
          }}
        >
          <LayoutAnimationConfig skipEntering>
            <Animated.View key={first.name} entering={FadeIn.duration(300)}>
              {first.content}
            </Animated.View>
          </LayoutAnimationConfig>
        </Animated.View>
      )}
      <Animated.View style={rises}>{list}</Animated.View>
      <Animated.View {...skipped(!opens)} style={[opens && styles.untouched, goes]}>
        <Animated.View style={rises}>{rest}</Animated.View>
      </Animated.View>
    </Fragment>
  );
}

const styles = StyleSheet.create({
  untouched: {
    pointerEvents: 'none',
  },
});
