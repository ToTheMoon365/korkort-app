import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import type { CardFrame } from '../home/homeFrame';

import { cardOnTheWay, cardsIn, type Growth } from './growth';

/** Where the first two white cards of the page stand, and how far it has scrolled. */
interface PageCards {
  first: SharedValue<CardFrame | undefined>;
  second: SharedValue<CardFrame | undefined>;
  /** The top of the cards on the screen, before the page has scrolled. */
  top: number;
  scroll: SharedValue<number>;
}

/** The two cards of a page whose cards begin at `top`. Their own frames are from there, as laid out. */
export function usePageCards(top: number, scroll: SharedValue<number>): PageCards {
  const first = useSharedValue<CardFrame | undefined>(undefined);
  const second = useSharedValue<CardFrame | undefined>(undefined);
  return { first, second, top, scroll };
}

/** The air over a white card, which belongs to its layout. */
const air = 12;

/** Where the first or the second card of the page stands on the screen, or undefined while the page has none. */
function onScreen({ first, second, top }: PageCards, index: number): CardFrame | undefined {
  'worklet';
  const frame = index === 0 ? first.get() : second.get();
  return frame === undefined ? undefined : { top: top + frame.top, height: frame.height };
}

/**
 * The white of one of Home's two cards, on its way to a card of Framsteg (C57,
 * D-200). It lies under the page, whose own card takes over as its words come
 * in.
 */
export function CardGround({
  index,
  growth,
  cards,
}: {
  index: number;
  growth: Growth;
  cards: PageCards;
}) {
  const fit = useFit();
  const { home, shape } = growth;
  const { scroll } = cards;
  const placed = useAnimatedStyle(() => {
    const from = home.get()?.cards[index];
    if (from === undefined) return { opacity: 0, height: 0, transform: [{ translateY: 0 }] };
    const at = cardOnTheWay(from, onScreen(cards, index), Math.max(0, scroll.get()), shape.get());
    return {
      opacity: 1 - cardsIn(growth),
      height: at.height,
      transform: [{ translateY: at.top }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ground,
        { start: pageMargin * fit, end: pageMargin * fit, borderRadius: 24 * fit },
        placed,
      ]}
    />
  );
}

/**
 * A white card of Framsteg, which comes in where its ground is on the way from
 * Home. What stands under the second card goes with it.
 */
export function GrowingCard({
  index,
  growth,
  cards,
  children,
}: {
  index: number;
  growth: Growth;
  cards: PageCards;
  children: ReactNode;
}) {
  const fit = useFit();
  const { home, shape } = growth;
  const { scroll } = cards;
  const placed = useAnimatedStyle(() => {
    const along = Math.min(index, 1);
    const from = home.get()?.cards[along];
    const to = onScreen(cards, along);
    return {
      opacity: cardsIn(growth),
      transform: [
        {
          translateY:
            from === undefined || to === undefined
              ? 0
              : (from.top - (to.top - Math.max(0, scroll.get()))) * (1 - shape.get()),
        },
      ],
    };
  });
  return (
    <Animated.View
      style={placed}
      onLayout={(event) => {
        const { y, height } = event.nativeEvent.layout;
        // Nothing stands here when the learner has no real test to tell about.
        if (index > 1 || height <= air * fit) return;
        (index === 0 ? cards.first : cards.second).set({
          top: y + air * fit,
          height: height - air * fit,
        });
      }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ground: {
    position: 'absolute',
    top: 0,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
});
