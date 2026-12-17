// The pictures of the welcome tour (SWR-APP-151), as drawn in
// docs/06-ux/mockups and approved by the PO (D-133): the crossroads, an
// explained practice question, a question to the coach and the packages. They
// show the app, so their texts are real texts in the interface language. Each
// picture is one image for screen readers, with a short description from the
// tour.
//
// A picture is drawn at a scale: 1 is its size in the drawings, whose screen
// is 360 dp wide. The tour chooses the scale from the screen (WelcomeTour), and
// every size in a picture grows with it, the texts included, so that a picture
// keeps its proportions and stays sharp on every screen. Its texts also follow
// the system text size (SWR-APP-073), and the tour measures each picture with
// them, so that a picture with larger texts gets a smaller scale.
import type { LucideIcon } from 'lucide-react-native';
import BookOpen from 'lucide-react-native/icons/book-open';
import CarFront from 'lucide-react-native/icons/car-front';
import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Scale from 'lucide-react-native/icons/scale';
import UserRound from 'lucide-react-native/icons/user-round';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View, type TextStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import crossroadsPicture from '../../assets/welcome/crossroads.webp';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { brandColours, colours, radius, raisedShadow, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';

import { coachAvatar, packageArt } from './art';

/** The width of the screen in the drawings, in dp. */
export const drawnScreenWidth = 360;

/** The width of the examples in the drawings, between the page margins, in dp. */
export const exampleWidth = 320;

/** The width of the crossroads in the drawings, a little wider than the screen, in dp. */
export const crossroadsWidth = 410;

/** The width of the crossroads picture divided by its height. */
const crossroadsRatio = 1230 / 819;

/**
 * The shares of the crossroads picture's height that are empty above and below
 * the crossroads. They lie outside the picture's place on the page, so that
 * the page measures the space around what the learner sees.
 */
const crossroadsEmpty = { top: 0.074, bottom: 0.085 };

/**
 * The texts of the pictures, as the drawings set them: the font size and the
 * line height in dp at scale 1. The pictures show the app smaller than the
 * app itself, so their sizes lie between the steps of the type scale.
 */
const type = {
  question: [17, 25],
  threadQuestion: [16, 24],
  option: [14, 20],
  law: [14, 20],
  ask: [15, 22],
  name: [14, 18],
  aiLabel: [13, 18],
  reply: [15, 22],
  chip: [13, 18],
  packageName: [15, 20],
  tag: [12, 16],
  licence: [13, 18],
  subject: [14, 20],
} as const satisfies Record<string, readonly [number, number]>;

/** The sizes of a picture at a scale: a length, and the font size and line height of a text. */
function useScaled(scale: number) {
  const { direction } = useLanguage();
  // Arabic gets lines 4 dp taller, as in the type scale, for the marks above
  // and below its letters.
  const taller = direction === 'rtl' ? 4 : 0;
  return {
    z: (length: number) => length * scale,
    text: ([size, line]: readonly [number, number]): TextStyle => ({
      fontSize: size * scale,
      lineHeight: (line + taller) * scale,
    }),
  };
}

/** A text of a picture, in lines of even length without a word alone on the last. */
function PictureText(props: ComponentProps<typeof AppText>) {
  return <AppText textBreakStrategy="balanced" lineBreakStrategyIOS="push-out" {...props} />;
}

/**
 * The label of a page of the tour, in a soft blue pill like the subject of
 * the app on page 1, which names what the page shows (PO, 2026-12-17): an
 * icon, or the coach's own picture, and a few words. It grows with the
 * screen, as the page's texts do.
 */
export function TourLabel({ icon, text }: { icon: LucideIcon | 'coach'; text: string }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.label,
        {
          gap: 6 * fit,
          paddingVertical: 5 * fit,
          // The coach's round picture nests in the round end of the pill.
          paddingStart: (icon === 'coach' ? 5 : 12) * fit,
          paddingEnd: 14 * fit,
        },
      ]}
    >
      {icon === 'coach' ? (
        <SvgXml xml={coachAvatar} width={24 * fit} height={24 * fit} />
      ) : (
        <Icon icon={icon} size={18} colour={colours.accent} />
      )}
      <AppText variant="label" style={styles.labelText}>
        {text}
      </AppText>
    </View>
  );
}

/**
 * The subject of the app in a soft blue pill, at the size of a picture.
 */
function SubjectLabel({ text: label, scale }: { text: string; scale: number }) {
  const { z, text } = useScaled(scale);
  return (
    <View
      style={[
        styles.label,
        {
          gap: z(6),
          paddingVertical: z(spacing.xs),
          paddingStart: z(10),
          paddingEnd: z(12),
          borderRadius: z(14),
        },
      ]}
    >
      <Icon icon={BookOpen} size={z(16)} colour={colours.accent} />
      <PictureText variant="label" style={[styles.labelText, text(type.subject)]}>
        {label}
      </PictureText>
    </View>
  );
}

/**
 * The crossroads, whose arms fade out before its sides, under the subject of
 * the app, which stands at the top of the picture.
 */
export function Crossroads({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const { z } = useScaled(scale);
  const width = crossroadsWidth * scale;
  const height = width / crossroadsRatio;
  return (
    <View style={styles.crossroads}>
      <View style={{ marginBottom: z(spacing.s) }}>
        <SubjectLabel text={t('welcome.crossroads.tag')} scale={scale} />
      </View>
      <Image
        source={crossroadsPicture}
        style={{
          width,
          height,
          marginTop: -height * crossroadsEmpty.top,
          marginBottom: -height * crossroadsEmpty.bottom,
        }}
        testID="crossroads"
      />
    </View>
  );
}

/** A practice question as the practice screen shows it, with the right answer and the law. */
export function QuestionExample({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const { z, text } = useScaled(scale);
  return (
    <View>
      <PictureText style={text(type.question)}>{t('welcome.answers.question')}</PictureText>
      <View style={{ marginTop: z(spacing.m), gap: z(10) }}>
        <Option text={t('welcome.answers.speedLimit')} scale={scale} />
        <Option text={t('welcome.answers.fullBeam')} scale={scale} />
        <Option text={t('welcome.answers.stop')} scale={scale} right />
      </View>
      <View style={[styles.provision, { marginTop: z(12), gap: z(spacing.s) }]}>
        <Icon icon={Scale} size={z(18)} colour={colours.accent} />
        <PictureText style={[styles.provisionText, text(type.law)]}>
          {t('welcome.provision')}
        </PictureText>
        <Icon icon={ChevronRight} size={z(16)} directional colour={colours.accent} />
      </View>
    </View>
  );
}

function Option({ text, scale, right = false }: { text: string; scale: number; right?: boolean }) {
  const { z, text: size } = useScaled(scale);
  const circle = { width: z(20), height: z(20), borderRadius: z(10) };
  return (
    <View
      style={[
        styles.option,
        right && styles.rightOption,
        {
          gap: z(12),
          paddingVertical: z(12),
          paddingHorizontal: z(14),
          borderRadius: z(radius),
          borderWidth: z(right ? 2 : 1.5),
        },
      ]}
    >
      {right ? (
        <View style={[styles.tick, circle]}>
          <Icon icon={Check} size={z(13)} colour={colours.onAccent} />
        </View>
      ) : (
        <View style={[styles.radio, circle, { borderWidth: z(2) }]} />
      )}
      <PictureText style={[styles.optionText, size(type.option)]}>{text}</PictureText>
    </View>
  );
}

/**
 * The question, the learner's question about it and the coach's answer, as
 * one thread. The answer is marked as made by AI, as every answer of the
 * coach is (SYS-035).
 */
export function CoachExample({ scale }: { scale: number }) {
  const { t } = useTranslation();
  const { z, text } = useScaled(scale);
  const marker = { width: z(32), height: z(32), borderRadius: z(16) };
  return (
    <View>
      <ThreadNode
        scale={scale}
        marker={
          <View style={[styles.marker, styles.questionMarker, marker]}>
            <Icon icon={CarFront} size={z(18)} colour={colours.accent} />
          </View>
        }
        joined
      >
        <PictureText style={[text(type.threadQuestion), { paddingTop: z(spacing.xs) }]}>
          {t('welcome.answers.question')}
        </PictureText>
      </ThreadNode>
      <ThreadNode
        scale={scale}
        marker={
          <View style={[styles.marker, styles.learnerMarker, marker]}>
            <Icon icon={UserRound} size={z(18)} colour={colours.mutedText} />
          </View>
        }
        joined
      >
        <View
          style={[
            styles.ask,
            {
              paddingTop: z(10),
              paddingBottom: z(12),
              paddingHorizontal: z(14),
              borderRadius: z(18),
              borderTopStartRadius: z(6),
            },
          ]}
        >
          <PictureText style={[styles.askText, text(type.ask)]}>
            {t('welcome.coach.ask')}
          </PictureText>
        </View>
      </ThreadNode>
      <ThreadNode scale={scale} marker={<SvgXml xml={coachAvatar} width={z(32)} height={z(32)} />}>
        <View
          style={[
            styles.reply,
            {
              gap: z(6),
              paddingTop: z(11),
              paddingBottom: z(14),
              paddingHorizontal: z(14),
              borderRadius: z(18),
              borderTopStartRadius: z(6),
            },
          ]}
        >
          <View style={[styles.replyHead, { columnGap: z(spacing.s) }]}>
            <PictureText variant="label" style={text(type.name)}>
              {t('welcome.coach.name')}
            </PictureText>
            <PictureText variant="muted" style={text(type.aiLabel)}>
              {t('coach.aiLabel')}
            </PictureText>
          </View>
          <PictureText style={text(type.reply)}>{t('welcome.coach.reply')}</PictureText>
          <View
            style={[
              styles.chip,
              {
                gap: z(6),
                minHeight: z(30),
                marginTop: z(6),
                paddingVertical: z(spacing.xs),
                paddingStart: z(10),
                paddingEnd: z(12),
                borderRadius: z(15),
              },
            ]}
          >
            <Icon icon={Scale} size={z(16)} colour={colours.accent} />
            <PictureText style={[styles.provisionText, text(type.chip)]}>
              {t('welcome.provision')}
            </PictureText>
          </View>
        </View>
      </ThreadNode>
    </View>
  );
}

/** A step of the thread: its marker, a line down to the next step, and its content. */
function ThreadNode({
  scale,
  marker,
  joined = false,
  children,
}: {
  scale: number;
  marker: ReactNode;
  joined?: boolean;
  children: ReactNode;
}) {
  const { z } = useScaled(scale);
  return (
    <View style={[styles.node, { gap: z(12) }]}>
      <View style={[styles.markerColumn, { width: z(32) }]}>
        {marker}
        {joined ? (
          <View
            style={[
              styles.thread,
              {
                width: z(2),
                minHeight: z(spacing.s),
                marginTop: z(spacing.xs),
                marginBottom: z(-12),
              },
            ]}
          />
        ) : null}
      </View>
      <View style={[styles.nodeContent, { paddingBottom: z(spacing.m) }]}>{children}</View>
    </View>
  );
}

const vehicles = ['car', 'moped', 'motorcycle', 'taxi', 'truck', 'bus'] as const;
type Vehicle = (typeof vehicles)[number];

/**
 * The space between the packages, in dp at scale 1: a little more than in the
 * drawings, so that the cards stand apart (PO, 2026-12-16).
 */
const cardGap = 12;

/** The six packages of D-129: car B is here now, and the others come later. */
export function PackageGrid({ scale }: { scale: number }) {
  const { z } = useScaled(scale);
  // Half a dp less than half the width, so that rounding never wraps a card.
  const cardWidth = Math.floor(z((exampleWidth - cardGap) / 2) * 2) / 2;
  return (
    <View style={[styles.grid, { rowGap: z(cardGap) }]}>
      {vehicles.map((vehicle) => (
        <PackageCard key={vehicle} vehicle={vehicle} width={cardWidth} scale={scale} />
      ))}
    </View>
  );
}

function PackageCard({
  vehicle,
  width,
  scale,
}: {
  vehicle: Vehicle;
  width: number;
  scale: number;
}) {
  const { t } = useTranslation();
  const { z, text } = useScaled(scale);
  const now = vehicle === 'car';
  return (
    <View
      style={[
        now ? styles.cardNow : styles.cardSoon,
        {
          width,
          paddingTop: z(10),
          paddingBottom: z(9),
          paddingHorizontal: z(12),
          borderRadius: z(16),
        },
      ]}
    >
      <View style={[styles.vehicle, { height: z(46) }]}>
        <SvgXml xml={packageArt[vehicle].xml} width="100%" height={z(46)} />
      </View>
      <View style={[styles.cardRow, { marginTop: z(7), gap: z(6) }]}>
        <PictureText variant="label" style={text(type.packageName)}>
          {t(`welcome.packages.${vehicle}`)}
        </PictureText>
        <View
          style={[
            styles.tag,
            now ? styles.tagNow : styles.tagSoon,
            {
              gap: z(3),
              paddingVertical: z(2),
              paddingHorizontal: z(spacing.s),
              borderRadius: z(10),
            },
            now && { paddingStart: z(6) },
          ]}
        >
          {now ? <Icon icon={Check} size={z(12)} colour={colours.correct} /> : null}
          <PictureText style={[now ? styles.tagTextNow : styles.tagTextSoon, text(type.tag)]}>
            {now ? t('welcome.packages.now') : t('welcome.packages.soon')}
          </PictureText>
        </View>
      </View>
      {/* The licence keeps to one line, as in the drawings, and shrinks a little where it is long. */}
      <PictureText
        variant="muted"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[text(type.licence), { marginTop: z(1) }]}
      >
        {t(`welcome.packages.${vehicle}Licence`)}
      </PictureText>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: colours.selected,
  },
  labelText: {
    flexShrink: 1,
    color: colours.accent,
  },
  crossroads: {
    alignItems: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderColor: colours.divider,
    backgroundColor: colours.surface,
  },
  rightOption: {
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  radio: {
    borderColor: colours.border,
  },
  tick: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.correct,
  },
  optionText: {
    flex: 1,
  },
  provision: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  provisionText: {
    flexShrink: 1,
    fontWeight: '600',
    color: colours.accent,
  },
  node: {
    flexDirection: 'row',
  },
  markerColumn: {
    alignItems: 'center',
  },
  marker: {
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
    borderRadius: 1,
    backgroundColor: brandColours.contour,
  },
  nodeContent: {
    flex: 1,
  },
  ask: {
    alignSelf: 'flex-start',
    backgroundColor: colours.accent,
  },
  askText: {
    color: colours.onAccent,
  },
  reply: {
    backgroundColor: colours.surface,
    boxShadow: raisedShadow,
  },
  replyHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.selected,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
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
    justifyContent: 'flex-end',
  },
  cardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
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
  tagTextSoon: {
    color: colours.mutedText,
  },
});
