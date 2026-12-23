// The parts of what explains a lock (C52, D-193), which the popup and the page
// of a locked part share: the part's drawing with a lock as its corner mark,
// and what the free version and premium hold, side by side as equal halves.
import Lock from 'lucide-react-native/icons/lock';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Circle, Ellipse, Path, SvgXml } from 'react-native-svg';

import type { CoachPart } from '../coach/coachPart';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours } from '../design/tokens';
import { PartDrawing, Tile } from '../home/PartDrawing';
import { partColours, planColours, type PartColours } from '../home/parts';
import { CornerMark, Marked } from '../practice/PracticeDrawings';
import { coachAvatar } from '../welcome/art';

import type { Locked } from './locks';

/** The green of the progress, as Home's ring has it. */
const progressColours = planColours(0.6);

/** The part whose drawing and colours a lock has. The progress and the coach have drawings of their own. */
function partOf(what: Locked, coachPart: CoachPart) {
  switch (what) {
    case 'practice':
    case 'practiceUsedUp':
      return 'practice';
    case 'exam':
    case 'examUsedUp':
      return 'exam';
    case 'moment':
      return 'book';
    case 'signs':
      return 'signs';
    case 'coach':
    case 'coachUsedUp':
      return coachPart;
    case 'progress':
      return undefined;
  }
}

export function lockColours(what: Locked, coachPart: CoachPart = 'practice'): PartColours {
  const part = partOf(what, coachPart);
  return part === undefined ? progressColours : partColours[part];
}

/** The drawing of what is locked. What the learner has used up is not locked, so it has no lock. */
export function LockArt({ what, coachPart = 'practice' }: { what: Locked; coachPart?: CoachPart }) {
  const size = 56 * useFit();
  const part = partOf(what, coachPart);
  const coach = what === 'coach' || what === 'coachUsedUp';
  const usedUp = what === 'practiceUsedUp' || what === 'examUsedUp' || what === 'coachUsedUp';
  const mark = usedUp ? undefined : (
    <CornerMark size={size} fill={lockColours(what, coachPart).ink} round={coach ? 0.5 : undefined}>
      <Path
        d="M9.1 11h5.8a1.7 1.7 0 0 1 1.7 1.7v3.5a1.7 1.7 0 0 1-1.7 1.7H9.1a1.7 1.7 0 0 1-1.7-1.7v-3.5A1.7 1.7 0 0 1 9.1 11Z"
        fill="#ffffff"
      />
      <Path d="M9.3 11V9.3a2.7 2.7 0 0 1 5.4 0V11" fill="none" stroke="#ffffff" strokeWidth={1.9} />
    </CornerMark>
  );
  return (
    <View
      style={styles.art}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={usedUp ? 'lock-art-used-up' : 'lock-art'}
    >
      {coach ? (
        <>
          <SvgXml xml={coachAvatar} width={size} height={size} />
          {mark}
        </>
      ) : (
        <Marked size={size} mark={mark}>
          {part === undefined ? (
            <ProgressDrawing size={size} />
          ) : (
            <PartDrawing part={part} size={size} />
          )}
        </Marked>
      )}
    </View>
  );
}

/** Framsteg as a ring that fills with green, as the likely score does in the head of Home. */
function ProgressDrawing({ size }: { size: number }) {
  const radius = 11.5;
  const round = 2 * Math.PI * radius;
  return (
    <Tile size={size} colours={progressColours}>
      {(shadow) => (
        <>
          <Ellipse cx="24" cy="40.5" rx="12" ry="2.4" fill={shadow} />
          <Circle cx="24" cy="24" r="14.5" fill="#ffffff" />
          <Circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke={progressColours.tint}
            strokeWidth="5"
          />
          <Circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke={progressColours.line}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={`${String(0.7 * round)} ${String(round)}`}
            transform="rotate(-90 24 24)"
          />
        </>
      )}
    </Tile>
  );
}

/** What the free version and premium hold, side by side as equal halves, with a lock on the half that is locked. */
export function TwoVersions({
  free,
  premium,
  look,
}: {
  free: string;
  premium: string;
  look: PartColours;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <View style={[styles.versions, { gap: 10 * fit, marginTop: 16 * fit }]} testID="lock-versions">
      <Version name={t('lock.free')} holds={free} />
      <Version name={t('lock.premium')} holds={premium} look={look} />
    </View>
  );
}

function Version({ name, holds, look }: { name: string; holds: string; look?: PartColours }) {
  const fit = useFit();
  const ink = look?.ink ?? colours.text;
  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${holds}`}
      style={[
        styles.version,
        {
          borderRadius: 16 * fit,
          paddingHorizontal: 14 * fit,
          paddingTop: 11 * fit,
          paddingBottom: 10 * fit,
          backgroundColor: look?.tint ?? colours.surface,
        },
      ]}
    >
      <View style={[styles.name, { gap: 6 * fit }]}>
        <AppText style={[styles.nameText, { color: look?.ink ?? colours.mutedText }]}>
          {name}
        </AppText>
        {look === undefined ? null : <Icon icon={Lock} colour={ink} size={13} strokeWidth={2.6} />}
      </View>
      <Count text={holds} colour={ink} />
    </View>
  );
}

/** A count in words, such as 304 frågor, whose number stands out. */
function Count({ text, colour }: { text: string; colour: string }) {
  const [, before = '', number, after = ''] = /^(\D*)(\d+)(.*)$/su.exec(text) ?? [];
  if (number === undefined)
    return <AppText style={[styles.count, { color: colour }]}>{text}</AppText>;
  return (
    <AppText style={[styles.count, { color: colour }]}>
      {before}
      <AppText style={[styles.number, { color: colour }]}>{number}</AppText>
      {after}
    </AppText>
  );
}

const styles = StyleSheet.create({
  art: {
    alignSelf: 'flex-start',
  },
  versions: {
    flexDirection: 'row',
  },
  version: {
    flex: 1,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameText: {
    fontSize: 14,
    fontWeight: '600',
  },
  count: {
    fontSize: 15,
    lineHeight: 34,
  },
  number: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '600',
  },
});
