// The pictures of the welcome tour (SWR-APP-151), as drawn in
// docs/06-ux/mockups and approved by the PO (D-133): the crossroads, an
// explained practice question, a question to the coach and the packages. They
// show the app, so their texts are real texts in the interface language,
// which grow with the system text size. Each picture is one element for
// screen readers, with a short description from the tour.
import CarFront from 'lucide-react-native/icons/car-front';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Scale from 'lucide-react-native/icons/scale';
import UserRound from 'lucide-react-native/icons/user-round';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import crossroadsPicture from '../../assets/welcome/crossroads.webp';
import { AppText } from '../design/AppText';
import { Icon } from '../design/Icon';
import {
  brandColours,
  colours,
  fontSizes,
  pageMargin,
  radius,
  raisedShadow,
  spacing,
} from '../design/tokens';

import { coachAvatar, packageArt } from './art';

/** The crossroads, a little wider than the screen, whose arms fade out before its sides. */
export function Crossroads({ width }: { width: number }) {
  const pictureWidth = (width * 410) / 360;
  return (
    <Image
      source={crossroadsPicture}
      style={{ width: pictureWidth, height: (pictureWidth * 819) / 1230 }}
      testID="crossroads"
    />
  );
}

/** A practice question as the practice screen shows it, with the right answer and the law. */
export function QuestionExample() {
  const { t } = useTranslation();
  return (
    <View style={styles.example}>
      <AppText>{t('welcome.answers.question')}</AppText>
      <View style={styles.options}>
        <Option text={t('welcome.answers.speedLimit')} />
        <Option text={t('welcome.answers.fullBeam')} />
        <Option text={t('welcome.answers.stop')} right />
      </View>
      <View style={styles.provision}>
        <Icon icon={Scale} size={18} colour={colours.accent} />
        <AppText style={styles.provisionText}>{t('welcome.provision')}</AppText>
        <Icon icon={ChevronRight} size={16} directional colour={colours.accent} />
      </View>
    </View>
  );
}

function Option({ text, right = false }: { text: string; right?: boolean }) {
  return (
    <View style={[styles.option, right && styles.rightOption]}>
      {right ? (
        <View style={styles.tick}>
          <Icon icon={Check} size={13} colour={colours.onAccent} />
        </View>
      ) : (
        <View style={styles.radio} />
      )}
      <AppText style={styles.optionText}>{text}</AppText>
    </View>
  );
}

/**
 * The question, the learner's question about it and the coach's answer, as
 * one thread. The answer is marked as made by AI, as every answer of the
 * coach is (SYS-035).
 */
export function CoachExample() {
  const { t } = useTranslation();
  return (
    <View style={styles.example}>
      <ThreadNode
        marker={
          <View style={[styles.marker, styles.questionMarker]}>
            <Icon icon={CarFront} size={18} colour={colours.accent} />
          </View>
        }
        joined
      >
        <AppText>{t('welcome.answers.question')}</AppText>
      </ThreadNode>
      <ThreadNode
        marker={
          <View style={[styles.marker, styles.learnerMarker]}>
            <Icon icon={UserRound} size={18} colour={colours.mutedText} />
          </View>
        }
        joined
      >
        <View style={styles.ask}>
          <AppText style={styles.askText}>{t('welcome.coach.ask')}</AppText>
        </View>
      </ThreadNode>
      <ThreadNode marker={<SvgXml xml={coachAvatar} width={32} height={32} />}>
        <View style={styles.reply}>
          <View style={styles.replyHead}>
            <AppText variant="label" style={styles.small}>
              {t('welcome.coach.name')}
            </AppText>
            <AppText variant="muted">{t('coach.aiLabel')}</AppText>
          </View>
          <AppText style={styles.small}>{t('welcome.coach.reply')}</AppText>
          <View style={styles.chip}>
            <Icon icon={Scale} size={16} colour={colours.accent} />
            <AppText style={styles.provisionText}>{t('welcome.provision')}</AppText>
          </View>
        </View>
      </ThreadNode>
    </View>
  );
}

/** A step of the thread: its marker, a line down to the next step, and its content. */
function ThreadNode({
  marker,
  joined = false,
  children,
}: {
  marker: ReactNode;
  joined?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={styles.node}>
      <View style={styles.markerColumn}>
        {marker}
        {joined ? <View style={styles.thread} /> : null}
      </View>
      <View style={styles.nodeContent}>{children}</View>
    </View>
  );
}

const vehicles = ['car', 'moped', 'motorcycle', 'taxi', 'truck', 'bus'] as const;
type Vehicle = (typeof vehicles)[number];

/** The six packages of D-129: car B is here now, and the others come later. */
export function PackageGrid({ width }: { width: number }) {
  const cardWidth = Math.floor((width - 2 * pageMargin - columnGap) / 2);
  return (
    <View style={styles.grid}>
      {vehicles.map((vehicle) => (
        <PackageCard key={vehicle} vehicle={vehicle} width={cardWidth} />
      ))}
    </View>
  );
}

function PackageCard({ vehicle, width }: { vehicle: Vehicle; width: number }) {
  const { t } = useTranslation();
  const now = vehicle === 'car';
  return (
    <View style={[styles.card, { width }, now ? styles.cardNow : styles.cardSoon]}>
      <View style={styles.vehicle}>
        <SvgXml xml={packageArt[vehicle].xml} width="100%" height={46} />
      </View>
      <View style={styles.cardRow}>
        <AppText variant="label">{t(`welcome.packages.${vehicle}`)}</AppText>
        <View style={[styles.tag, now ? styles.tagNow : styles.tagSoon]}>
          {now ? <Icon icon={Check} size={12} colour={colours.correct} /> : null}
          <AppText style={[styles.tagText, now ? styles.tagTextNow : styles.tagTextSoon]}>
            {now ? t('welcome.packages.now') : t('welcome.packages.soon')}
          </AppText>
        </View>
      </View>
      <AppText variant="muted">{t(`welcome.packages.${vehicle}Licence`)}</AppText>
    </View>
  );
}

const columnGap = 10;

const styles = StyleSheet.create({
  example: {
    alignSelf: 'stretch',
  },
  options: {
    marginTop: spacing.m,
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius,
    borderWidth: 1.5,
    borderColor: colours.divider,
    backgroundColor: colours.surface,
  },
  rightOption: {
    borderWidth: 2,
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colours.border,
  },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.correct,
  },
  optionText: {
    flex: 1,
    fontSize: fontSizes.small,
  },
  provision: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  provisionText: {
    flexShrink: 1,
    fontSize: fontSizes.small,
    fontWeight: '600',
    color: colours.accent,
  },
  node: {
    flexDirection: 'row',
    gap: 12,
  },
  markerColumn: {
    width: 32,
    alignItems: 'center',
  },
  marker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionMarker: {
    backgroundColor: colours.selected,
  },
  learnerMarker: {
    backgroundColor: colours.pressed,
  },
  thread: {
    flex: 1,
    width: 2,
    minHeight: spacing.s,
    marginTop: spacing.xs,
    marginBottom: -12,
    borderRadius: 1,
    backgroundColor: brandColours.contour,
  },
  nodeContent: {
    flex: 1,
    paddingBottom: spacing.m,
  },
  ask: {
    alignSelf: 'flex-start',
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderTopStartRadius: 6,
    backgroundColor: colours.accent,
  },
  askText: {
    fontSize: fontSizes.small,
    color: colours.onAccent,
  },
  reply: {
    gap: 6,
    paddingTop: 11,
    paddingBottom: 14,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderTopStartRadius: 6,
    backgroundColor: colours.surface,
    boxShadow: raisedShadow,
  },
  replyHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: spacing.s,
  },
  small: {
    fontSize: fontSizes.small,
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 30,
    marginTop: 6,
    paddingVertical: spacing.xs,
    paddingStart: 10,
    paddingEnd: 12,
    borderRadius: 15,
    backgroundColor: colours.selected,
  },
  grid: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.s,
    columnGap,
  },
  card: {
    paddingTop: 10,
    paddingBottom: 9,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  cardNow: {
    backgroundColor: colours.surface,
    boxShadow: raisedShadow,
  },
  cardSoon: {
    borderWidth: 1,
    borderColor: colours.divider,
  },
  vehicle: {
    height: 46,
    justifyContent: 'flex-end',
  },
  cardRow: {
    marginTop: 7,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.s,
    borderRadius: 10,
  },
  tagNow: {
    paddingStart: 6,
    backgroundColor: colours.correctBackground,
  },
  tagSoon: {
    backgroundColor: colours.pressed,
  },
  tagText: {
    fontSize: fontSizes.small,
  },
  tagTextNow: {
    color: colours.correct,
  },
  tagTextSoon: {
    color: colours.mutedText,
  },
});
