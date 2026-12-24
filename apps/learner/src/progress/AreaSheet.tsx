// S48, a test area in its sheet over Framsteg (SWR-APP-289, SWR-APP-290,
// D-200): its share against the pass mark, how much that has changed and how
// many of its questions the learner has answered, and the moments behind its
// mistakes with the way to their lessons. The button practises the area.
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { BookMoment } from '../book/book';
import { MissedMomentRow } from '../book/MissedMomentRow';
import { dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { PassBar } from '../design/PassBar';
import { Sheet } from '../design/Sheet';
import { colours, fontSizes, meaningColours, partSizes } from '../design/tokens';
import { WhiteCard, whiteTrack } from '../design/WhiteCard';
import { VerdictMark } from '../exam/VerdictMark';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { AreaMistakes, ProgressArea } from './progressFacts';
import { progressLook as look } from './progressLook';
import type { Since } from './progressPage';

/** What the sheet shows, which stays while it goes out. */
export interface ShownArea {
  area: ProgressArea;
  mistakes: AreaMistakes;
}

export function AreaSheet({
  shown,
  open,
  release,
  pass,
  since,
  onPractise,
  onMoment,
  onClose,
}: {
  shown: ShownArea;
  open: boolean;
  release: InstalledRelease;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** Since when the page counts a change, or undefined on the first day. */
  since: Since | undefined;
  onPractise: () => void;
  onMoment: (item: BookMoment) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { area, mistakes } = shown;
  const share = area.share ?? 0;
  const percent = Math.round(100 * share);
  const passPercent = Math.round(100 * pass);
  const name = areaNameIn(release.definition.testAreas, area.id, language).text;
  const { ink } = share >= pass ? meaningColours.good : meaningColours.gap;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={name}
      figure={
        <AppText style={[styles.share, { color: ink }]} testID="progress-area-share">
          {t('practice.page.percent', { percent })}
        </AppText>
      }
      action={{
        label: t('practice.page.practiseArea', { area: name }),
        onPress: onPractise,
        oneLine: true,
        testID: 'progress-area-practise',
      }}
      quiet={{ label: t('progress.area.close'), onPress: onClose, testID: 'progress-area-close' }}
      testID="progress-area-sheet"
    >
      <View
        accessible
        accessibilityLabel={t('common.passLine', { percent: passPercent })}
        style={{ marginTop: 14 * fit }}
      >
        <PassBar
          share={share}
          pass={pass}
          height={10}
          style={styles.track}
          testID="progress-area-bar"
        />
        {/* The words of the tick stand in a box round it, as wide as the way from it to the end. */}
        <AppText
          style={[
            styles.pass,
            {
              marginTop: 10 * fit,
              width: `${String(200 * (1 - pass))}%`,
              marginStart: `${String(100 * (2 * pass - 1))}%`,
            },
          ]}
          numberOfLines={1}
        >
          {t('practice.page.passLegend', { percent: passPercent })}
        </AppText>
      </View>
      <View style={[styles.tiles, { gap: 12 * fit, marginTop: 6 * fit }]}>
        <Tile {...changeWords()} testID="progress-area-change" />
        <Tile
          figure={t('practice.page.ofCount', { done: area.answered, total: area.questions })}
          line={t('progress.area.answered')}
          testID="progress-area-answered"
        />
      </View>
      {mistakes.moments.length > 0 ? (
        <WhiteCard title={t('progress.area.behind')} testID="progress-behind">
          {mistakes.moments.map(({ item, missed }, index) => (
            <MissedMomentRow
              key={item.moment.id}
              item={item}
              missed={missed}
              ink={look.ink}
              first={index === 0}
              onPress={() => {
                onMoment(item);
              }}
            />
          ))}
        </WhiteCard>
      ) : mistakes.count === 0 ? (
        <WhiteCard title={t('progress.area.behind')} padded testID="progress-behind">
          <View
            style={[styles.none, { gap: 10 * fit, paddingTop: 4 * fit, paddingBottom: 6 * fit }]}
          >
            <VerdictMark passed size={22} />
            <AppText style={styles.noneText}>{t('progress.area.noMistakes')}</AppText>
          </View>
        </WhiteCard>
      ) : null}
    </Sheet>
  );

  /** How much the share has changed, or what the first picture still needs. */
  function changeWords(): { figure: string; line: string } {
    if (area.missing > 0) {
      return {
        figure: t('progress.areas.missing', { count: area.missing }),
        line: t('progress.area.needed'),
      };
    }
    if (area.change === undefined || since === undefined) {
      return { figure: t('progress.area.first'), line: t('progress.area.firstWhen') };
    }
    const from = { percent: percent - area.change };
    return {
      figure:
        area.change > 0
          ? t('progress.area.up', from)
          : area.change < 0
            ? t('progress.area.down', from)
            : t('progress.area.same'),
      line:
        since === 'window'
          ? t('progress.development.sinceWindow')
          : t('progress.development.sinceDay', { day: dayAndMonth(since.day, language) }),
    };
  }
}

/** One of the two small tiles under the bar: a figure in words with a line under it. */
function Tile({ figure, line, testID }: { figure: string; line: string; testID: string }) {
  const fit = useFit();
  return (
    <View
      accessible
      accessibilityLabel={`${figure} ${line}`}
      style={[
        styles.tile,
        {
          borderRadius: 18 * fit,
          paddingHorizontal: 14 * fit,
          paddingTop: 11 * fit,
          paddingBottom: 12 * fit,
        },
      ]}
      testID={testID}
    >
      <AppText style={styles.tileFigure}>{figure}</AppText>
      <AppText style={styles.tileLine} numberOfLines={1} adjustsFontSizeToFit>
        {line}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  share: {
    fontSize: partSizes.lessonTitle,
    fontWeight: '600',
  },
  track: {
    backgroundColor: whiteTrack,
  },
  pass: {
    color: colours.mutedText,
    fontSize: partSizes.source,
    textAlign: 'center',
  },
  tiles: {
    flexDirection: 'row',
  },
  tile: {
    flex: 1,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 4px 12px rgba(30, 42, 59, 0.05)',
  },
  tileFigure: {
    fontSize: partSizes.lesson,
    lineHeight: 23,
    fontWeight: '600',
  },
  tileLine: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
  },
  none: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noneText: {
    flexShrink: 1,
    lineHeight: 22,
    fontWeight: '600',
  },
});
