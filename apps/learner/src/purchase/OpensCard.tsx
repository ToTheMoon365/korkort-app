import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Path, SvgXml } from 'react-native-svg';

import { countParts } from '../access/countParts';
import type { Versions } from '../access/versions';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { PartDrawing } from '../home/PartDrawing';
import { useLanguage } from '../i18n/LanguageProvider';
import { CornerMark, Marked } from '../practice/PracticeDrawings';
import { coachAvatar } from '../welcome/art';

import { openingSteps, settle, stepOf } from './wayMotion';
import { wayArt, WayRow } from './WayRow';
import { WordCover } from './WordCover';

/** The parts that access opens, in the order of Home's road. */
const opens = ['book', 'signs', 'practice', 'exam', 'coach'] as const;
type OpenedPart = (typeof opens)[number];

/** Each part and how much of it the content release holds, or undefined where it has none of it. */
function useOpened(versions: Versions): { part: OpenedPart; name: string; count: string }[] {
  const { t } = useTranslation();
  const counted: Record<OpenedPart, { count: number; name: string; text: string }> = {
    book: {
      count: versions.moment.whole,
      name: t('home.parts.book'),
      text: t('lock.moments', { count: versions.moment.whole }),
    },
    signs: {
      count: versions.signs.whole,
      name: t('home.parts.signs'),
      text: t('signs.count', { count: versions.signs.whole }),
    },
    practice: {
      count: versions.practice.whole,
      name: t('home.parts.practice'),
      text: t('practice.questionCount', { count: versions.practice.whole }),
    },
    exam: {
      count: versions.exam.whole,
      name: t('home.parts.exam'),
      text: t('practice.questionCount', { count: versions.exam.whole }),
    },
    coach: {
      count: versions.coach.whole,
      name: t('coach.conversations.title'),
      text: t('lock.aDay', { count: versions.coach.whole }),
    },
  };
  return opens
    .filter((part) => counted[part].count > 0)
    .map((part) => ({ part, name: counted[part].name, count: counted[part].text }));
}

/**
 * What access opens (C62, SWR-APP-306): a row for each part, with its
 * drawing, what it gives in one short line, and its number in the content
 * release on the device. On the opened road (S49) each part gets a green
 * check, one after the other.
 */
export function OpensCard({
  title,
  versions,
  opening,
  checked = false,
}: {
  title: string;
  versions: Versions;
  /** How far the road has opened, while the title and the checks follow it. */
  opening?: SharedValue<number>;
  /** Whether each part has its check, or gets it as the road opens. */
  checked?: boolean;
}) {
  const { t } = useTranslation();
  const rows = useOpened(versions);
  return (
    <WhiteCard title={title} testID="opens-card">
      {rows.map(({ part, name, count }, place) => {
        const line = t(`purchase.part.${part}`);
        return (
          <Fragment key={part}>
            {place === 0 ? null : <Hairline />}
            <WayRow
              art={
                <OpenedArt
                  part={part}
                  place={place}
                  opening={checked ? opening : undefined}
                  checked={checked}
                />
              }
              name={name}
              line={line}
              end={<Figure text={count} />}
              spoken={`${name}, ${count}. ${line}.`}
              testID={`opens-${part}`}
            />
          </Fragment>
        );
      })}
      {opening === undefined ? null : <WordCover opening={opening} kind="title" />}
    </WhiteCard>
  );
}

/** The drawing of the part, with its check on the corner where the learner has it now. */
function OpenedArt({
  part,
  place,
  opening,
  checked,
}: {
  part: OpenedPart;
  place: number;
  opening: SharedValue<number> | undefined;
  checked: boolean;
}) {
  const size = wayArt * useFit();
  const round = part === 'coach' ? 0.5 : undefined;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {part === 'coach' ? (
        <SvgXml xml={coachAvatar} width={size} height={size} />
      ) : (
        <Marked size={size}>
          <PartDrawing part={part} size={size} />
        </Marked>
      )}
      {checked ? (
        <Check size={size} round={round} place={place} opening={opening} testID={`has-${part}`} />
      ) : null}
    </View>
  );
}

/** The share of its size that a tile rounds its corners with, where its mark stands. */
const tileRound = 12 / 44;

/** The green check on the corner of a part, which grows out of its own middle as the road opens. */
function Check({
  size,
  round = tileRound,
  place,
  opening,
  testID,
}: {
  size: number;
  round?: number;
  place: number;
  opening: SharedValue<number> | undefined;
  testID: string;
}) {
  const { direction } = useLanguage();
  const middle = round * size * (1 - Math.SQRT1_2);
  const grows = useAnimatedStyle(() => ({
    transform: [
      {
        scale:
          opening === undefined
            ? 1
            : settle(stepOf(opening.get(), openingSteps.check, place * openingSteps.checkAfter)),
      },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.check,
        {
          width: size,
          height: size,
          transformOrigin: [direction === 'rtl' ? size - middle : middle, middle, 0],
        },
        grows,
      ]}
      testID={testID}
    >
      <CornerMark size={size} fill={meaningColours.good.mark} round={round}>
        <Path
          d="M7.6 12.4l3 3 5.8-6.2"
          fill="none"
          stroke={colours.surface}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </CornerMark>
    </Animated.View>
  );
}

/** How much there is of a part: its number over what it counts, or the words where they say the number. */
function Figure({ text }: { text: string }) {
  const fit = useFit();
  const { before, number, after } = countParts(text);
  const unit = `${before}${after}`.trim();
  return (
    <View style={[styles.figure, { minWidth: 52 * fit }]}>
      {number === undefined ? null : <AppText style={styles.number}>{number}</AppText>}
      <AppText style={styles.unit}>{unit}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  check: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  figure: {
    alignItems: 'flex-end',
  },
  number: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  unit: {
    color: colours.mutedText,
    fontSize: 13,
    lineHeight: 18,
  },
});
