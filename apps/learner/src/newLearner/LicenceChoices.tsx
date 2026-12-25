import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, spacing } from '../design/tokens';
import { packageArt } from '../welcome/art';

import type { Licence } from './answers';

/** The six packages of D-129, in the order of the welcome tour's last page. */
const vehicles = ['car', 'moped', 'motorcycle', 'taxi', 'truck', 'bus'] as const;
type Vehicle = (typeof vehicles)[number];
/** The packages that the app has, with their licence: car B now, and the others later. */
const here: Partial<Record<Vehicle, Licence>> = { car: 'B' };

/** The sizes of the cards, in dp at fit 1, as new-learner-flow-v2.png draws them. */
const sizes = {
  gap: spacing.s + spacing.xs,
  least: 112,
  art: 46,
  corner: 16,
  /**
   * A card narrower than this, as on a phone of 360 dp, keeps 8 dp at its
   * sides instead of 12, so that a name and its tag stay on one line.
   */
  roomy: 160,
  check: 24,
  checkIcon: 14,
  /** A package that comes later shows its drawing and name faded. */
  faded: 0.55,
} as const;

/**
 * The licence question of S31 (D-140): the six packages of the welcome
 * tour's last page, two in a row, each with its vehicle, its name, whether it
 * is here, and its licence. Car B is chosen, with a blue edge and a check;
 * the others cannot be chosen until they come, which their tag and screen
 * readers say. The cards are radio buttons whose texts follow the system
 * text size, so a card grows with its text.
 */
export function LicenceChoices({
  width,
  onChoose,
  top = spacing.l,
}: {
  /** The width of the page, which takes two cards to a row. */
  width: number;
  onChoose: (licence: Licence) => void;
  /** How far the cards stand under what is over them, in dp at a fit of 1. */
  top?: number;
}) {
  const fit = useFit();
  const gap = sizes.gap * fit;
  // Half a dp less than half the width, so that rounding never wraps a card.
  const cardWidth = Math.floor(((width - gap) / 2) * 2) / 2;
  return (
    <View
      accessibilityRole="radiogroup"
      style={[styles.grid, { rowGap: gap, marginTop: top * fit }]}
      testID="licence-choices"
    >
      {vehicles.map((vehicle) => (
        <LicenceCard key={vehicle} vehicle={vehicle} width={cardWidth} onChoose={onChoose} />
      ))}
    </View>
  );
}

function LicenceCard({
  vehicle,
  width,
  onChoose,
}: {
  vehicle: Vehicle;
  width: number;
  onChoose: (licence: Licence) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const licence = here[vehicle];
  const now = licence !== undefined;
  const name = t(`welcome.packages.${vehicle}`);
  const licenceName = t(`welcome.packages.${vehicle}Licence`);
  const state = now ? t('welcome.packages.now') : t('welcome.packages.soon');
  // The chosen card's edge is a dp thicker, and its padding a dp less, so that its content stands still.
  const edge = now ? 2 : 1;
  const side = width >= sizes.roomy * fit ? sizes.gap : spacing.s;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: now, disabled: !now }}
      // Screen readers get the licence whole, without its soft hyphen.
      accessibilityLabel={`${name}, ${licenceName.replaceAll('\u00ad', '')}, ${state}`}
      disabled={!now}
      onPress={() => {
        if (licence !== undefined) onChoose(licence);
      }}
      style={({ pressed }) => [
        now ? styles.cardNow : styles.cardSoon,
        {
          width,
          minHeight: sizes.least * fit,
          borderWidth: edge,
          borderRadius: sizes.corner * fit,
          paddingVertical: spacing.s * fit + 1 - edge,
          paddingHorizontal: side * fit + 1 - edge,
        },
        pressed && styles.pressed,
      ]}
      testID={`licence-${vehicle}`}
    >
      <View style={[styles.art, { height: sizes.art * fit }, !now && styles.faded]}>
        <SvgXml xml={packageArt[vehicle].xml} width="100%" height={sizes.art * fit} />
      </View>
      <View style={[styles.row, { marginTop: spacing.xs * fit, columnGap: spacing.xs * fit }]}>
        <AppText variant="label" style={!now && styles.faded}>
          {name}
        </AppText>
        <View
          style={[
            styles.tag,
            now ? styles.tagNow : styles.tagSoon,
            { paddingHorizontal: spacing.s * fit },
          ]}
        >
          <AppText variant="muted" style={now && styles.tagTextNow}>
            {state}
          </AppText>
        </View>
      </View>
      {/* A long licence, such as Taxiförarlegitimation, breaks at its soft hyphen. */}
      <AppText variant="muted" android_hyphenationFrequency="normal">
        {licenceName}
      </AppText>
      {now ? (
        <View
          style={[
            styles.check,
            {
              top: spacing.s * fit - edge,
              end: spacing.s * fit - edge,
              width: sizes.check * fit,
              height: sizes.check * fit,
              borderRadius: (sizes.check * fit) / 2,
            },
          ]}
          testID={`licence-${vehicle}-chosen`}
        >
          <Icon icon={Check} size={sizes.checkIcon} colour={colours.onAccent} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  cardNow: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  cardSoon: {
    borderColor: colours.divider,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  art: {
    justifyContent: 'flex-end',
  },
  faded: {
    opacity: sizes.faded,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tag: {
    borderRadius: 999,
  },
  tagNow: {
    backgroundColor: colours.correctBackground,
  },
  tagSoon: {
    backgroundColor: colours.pressed,
  },
  tagTextNow: {
    color: colours.correct,
  },
  check: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.accent,
  },
});
