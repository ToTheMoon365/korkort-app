// The white cards of a page that grows out of Home (C57): the two of Home
// become the first two of the page, and the third comes up from below.
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useFit } from '../design/fit';
import { colours, pageMargin } from '../design/tokens';
import { cardGap } from '../design/WhiteCard';

import { cardOnTheWay, cardsIn, type Growth } from './growth';
import type { CardFrame, HomeFrame } from './homeFrame';

/** Where the first white cards of the page stand, and how far it has scrolled. */
interface PageCards {
  first: SharedValue<CardFrame | undefined>;
  second: SharedValue<CardFrame | undefined>;
  third: SharedValue<CardFrame | undefined>;
  /** The top of the cards on the screen, before the page has scrolled. */
  top: number;
  scroll: SharedValue<number>;
  /** The height of the screen, from whose foot the third card comes, and the air between two cards. */
  screen: number;
  air: number;
}

/** The first cards of a page whose cards begin at `top`. Their own frames are from there, as laid out. */
export function usePageCards(top: number, scroll: SharedValue<number>): PageCards {
  const { height: screen } = useWindowDimensions();
  const air = cardGap * useFit();
  const first = useSharedValue<CardFrame | undefined>(undefined);
  const second = useSharedValue<CardFrame | undefined>(undefined);
  const third = useSharedValue<CardFrame | undefined>(undefined);
  return { first, second, third, top, scroll, screen, air };
}

/** Where one of the first cards of the page stands on the screen, or undefined while the page has none. */
function onScreen({ first, second, third, top }: PageCards, index: number): CardFrame | undefined {
  'worklet';
  const frame = (index === 0 ? first : index === 1 ? second : third).get();
  return frame === undefined ? undefined : { top: top + frame.top, height: frame.height };
}

/**
 * Where a card of the page comes from: Home's own, or one under the foot of the
 * screen and under Home's second, as high as the page's, so that the third
 * never comes over the second on the way.
 */
function comesFrom(
  home: HomeFrame | undefined,
  index: number,
  to: CardFrame | undefined,
  { screen, air }: PageCards,
): CardFrame | undefined {
  'worklet';
  if (home === undefined || index < 2) return home?.cards[index];
  const over = home.cards[1];
  const below = over === undefined ? screen : Math.max(screen, over.top + over.height + air);
  return to === undefined ? undefined : { top: below, height: to.height };
}

/**
 * The white of a card on its way from Home to its place on the page (C57). It
 * lies under the page, whose own card takes over as its words come in.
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
    const to = onScreen(cards, index);
    const from = comesFrom(home.get(), index, to, cards);
    if (from === undefined) return { opacity: 0, height: 0, transform: [{ translateY: 0 }] };
    const at = cardOnTheWay(from, to, Math.max(0, scroll.get()), shape.get());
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
 * A white card of the page, which comes in where its ground is on the way from
 * Home. What stands under the last ground goes with it.
 */
export function GrowingCard({
  index,
  growth,
  cards,
  grounds = 2,
  children,
}: {
  index: number;
  growth: Growth;
  cards: PageCards;
  /** How many of the page's cards have a ground on the way: the two of Home, or a third too. */
  grounds?: 2 | 3;
  children: ReactNode;
}) {
  const fit = useFit();
  const { home, shape } = growth;
  const { scroll } = cards;
  const placed = useAnimatedStyle(() => {
    const along = Math.min(index, grounds - 1);
    const to = onScreen(cards, along);
    const from = comesFrom(home.get(), along, to, cards);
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
        const air = cardGap * fit;
        // Nothing stands here when the learner has no real test to tell about.
        if (index >= grounds || height <= air) return;
        (index === 0 ? cards.first : index === 1 ? cards.second : cards.third).set({
          top: y + air,
          height: height - air,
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
