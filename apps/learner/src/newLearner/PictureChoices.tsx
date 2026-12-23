import Check from 'lucide-react-native/icons/check';
import UserRound from 'lucide-react-native/icons/user-round';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { brandColours, colours, fontFamily, minTouchSize, spacing } from '../design/tokens';

import { avatars, type AvatarId } from './avatars';

/** The sizes of a picture and its target, in dp at fit 1, as new-learner-flow-v2.png draws them. */
const sizes = {
  /** The picture. */
  face: 80,
  /** The target round it, a row of the grid. */
  cell: 96,
  /** The ring round the chosen picture, and its line. */
  ring: 92,
  ringLine: 3,
  /** The check on the chosen picture, its edge in the page's colour, and the check's size. */
  badge: 26,
  badgeEdge: 2,
  check: 16,
  /** Where the check sits from the middle of the ring, towards the end and down. */
  badgeOffset: 22,
  badgeTop: 64,
  /** The white ring round a drawing, as round the coach. */
  faceRing: 2,
  /** The space between the rows. */
  rowGap: 12,
} as const;

/** The initial's size in the picture: 0.42 of the picture, as in the drawings. */
const letterShare = 0.42;

/**
 * The pictures of S31's second question (D-140): the initial of the name
 * first, or a plain person without a name, and then eight drawings in the
 * style of the coach, three to a row. The chosen one has a ring and a check.
 * They are radio buttons: each says its name and whether it is chosen. No
 * photo is taken or uploaded.
 */
export function PictureChoices({
  width,
  letter,
  chosen,
  onChoose,
}: {
  /** The width of the page, which takes three pictures to a row. */
  width: number;
  /** The initial of the learner's name, or an empty string without a name. */
  letter: string;
  chosen: AvatarId | '';
  onChoose: (picture: AvatarId | '') => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const options: { id: AvatarId | ''; name: string; xml?: string }[] = [
    {
      id: '',
      name:
        letter === ''
          ? t('newLearner.pictures.plain')
          : t('newLearner.pictures.initial', { letter }),
    },
    ...avatars.map(({ id, name, xml }) => ({ id, name: t(name), xml })),
  ];
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.grid, { rowGap: sizes.rowGap * fit, marginTop: spacing.l * fit }]}
      testID="picture-choices"
    >
      {options.map((option) => (
        <PictureOption
          key={option.id === '' ? 'initial' : option.id}
          width={Math.max(minTouchSize * fit, width / 3)}
          name={option.name}
          xml={option.xml}
          letter={letter}
          chosen={option.id === chosen}
          onPress={() => {
            onChoose(option.id);
          }}
          testID={`picture-${option.id === '' ? 'initial' : option.id}`}
        />
      ))}
    </View>
  );
}

function PictureOption({
  width,
  name,
  xml,
  letter,
  chosen,
  onPress,
  testID,
}: {
  width: number;
  name: string;
  xml: string | undefined;
  letter: string;
  chosen: boolean;
  onPress: () => void;
  testID: string;
}) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const face = sizes.face * fit;
  const ring = sizes.ring * fit;
  const badge = sizes.badge * fit;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={name}
      accessibilityState={{ checked: chosen }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { width, height: sizes.cell * fit },
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <View
        style={[styles.place, { width: ring, height: ring }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View
          style={[
            styles.face,
            { width: face, height: face, borderRadius: face / 2 },
            xml === undefined && styles.initial,
          ]}
        >
          {xml !== undefined ? (
            <>
              <SvgXml xml={xml} width={face} height={face} />
              <View
                style={[
                  styles.faceRing,
                  { borderRadius: face / 2, borderWidth: sizes.faceRing * fit },
                ]}
              />
            </>
          ) : letter === '' ? (
            <Icon icon={UserRound} size={sizes.face / 2} colour={colours.accent} />
          ) : (
            // A picture's text keeps its size in the picture, which the system text size would change.
            <Text
              style={[
                styles.letter,
                {
                  fontSize: (face * letterShare) / fontScale,
                  lineHeight: (face * letterShare * 1.25) / fontScale,
                },
              ]}
              numberOfLines={1}
            >
              {letter}
            </Text>
          )}
        </View>
        {chosen ? (
          <>
            <View
              style={[styles.ring, { borderRadius: ring / 2, borderWidth: sizes.ringLine * fit }]}
              testID={`${testID}-chosen`}
            />
            <View
              style={[
                styles.badge,
                {
                  start: ring / 2 + sizes.badgeOffset * fit,
                  top: sizes.badgeTop * fit,
                  width: badge,
                  height: badge,
                  borderRadius: badge / 2,
                  borderWidth: sizes.badgeEdge * fit,
                },
              ]}
            >
              <Icon icon={Check} size={sizes.check} colour={colours.onAccent} />
            </View>
          </>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  option: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  place: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: {
    backgroundColor: brandColours.photo,
  },
  faceRing: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderColor: colours.surface,
  },
  letter: {
    color: colours.accent,
    fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  ring: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderColor: colours.accent,
  },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.accent,
    borderColor: colours.background,
  },
});
