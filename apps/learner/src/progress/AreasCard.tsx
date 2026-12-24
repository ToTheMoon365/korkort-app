// Dina områden on Framsteg (SWR-APP-032, SWR-APP-034, D-200): the bar and the
// figure that each test area has on Övning (S43), with how much the share has
// changed beside the figure. Before the first picture each area says how many
// answers it has (SWR-APP-292), and in the free version how many of its free
// questions were right (SWR-APP-293).
import type { InstalledRelease } from '@teoriproffs/local-store';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { ShareMeter } from '../design/ShareMeter';
import { colours, fontSizes, meaningColours } from '../design/tokens';
import { BarRow, Hairline, WhiteCard } from '../design/WhiteCard';
import { areaNameIn, type ShownText } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { signed } from '../i18n/signed';

import type { ProgressArea } from './progressFacts';
import { progressLook as look } from './progressLook';

export function AreasCard({
  areas,
  release,
  pass,
  onArea,
}: {
  areas: readonly ProgressArea[];
  release: InstalledRelease;
  /** The pass mark's share of the scored questions, from 0 to 1. */
  pass: number;
  /** Opens the sheet of a test area (S48). */
  onArea: (area: ProgressArea) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const percent = Math.round(100 * pass);
  const shares = areas.some((area) => area.share !== undefined);
  // The column beside the figures says one thing at a time: the answers that some areas lack, or the changes.
  const lacking = areas.some((area) => area.missing > 0);
  return (
    <WhiteCard
      title={t('practice.page.areas')}
      legend={
        shares
          ? {
              text: t('practice.page.passLegend', { percent }),
              spoken: t('common.passLine', { percent }),
            }
          : undefined
      }
      padded
      testID="progress-areas"
    >
      {areas.map((area, index) => {
        const name = areaNameIn(release.definition.testAreas, area.id, language);
        return area.share === undefined ? (
          <View key={area.id}>
            {index === 0 ? null : <Hairline start={0} />}
            <PlainRow area={area} name={name} />
          </View>
        ) : (
          <SharedRow
            key={area.id}
            area={area}
            share={area.share}
            name={name}
            pass={pass}
            lacking={lacking}
            onPress={() => {
              onArea(area);
            }}
          />
        );
      })}
    </WhiteCard>
  );
}

/** An area with its share: a tap opens it (S48). */
function SharedRow({
  area,
  share,
  name,
  pass,
  lacking,
  onPress,
}: {
  area: ProgressArea;
  share: number;
  name: ShownText;
  pass: number;
  /** Whether some area lacks answers, which the column beside the figures then says instead of the changes. */
  lacking: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const { id, missing, change = 0 } = area;
  const more = !lacking && change > 0;
  const beside = lacking
    ? missing > 0
      ? t('progress.areas.missing', { count: missing })
      : ''
    : change === 0
      ? ''
      : signed(change, direction);
  const besideSpoken =
    lacking || change === 0
      ? beside
      : t(change > 0 ? 'progress.areas.up' : 'progress.areas.down', { count: Math.abs(change) });
  const spoken = t('practice.page.areaSpoken', {
    area: name.text,
    percent: Math.round(100 * share),
    pass: Math.round(100 * pass),
  });
  return (
    <BarRow
      name={<Name name={name} />}
      meter={
        <ShareMeter
          share={share}
          pass={pass}
          between={
            <AppText
              style={[styles.beside, { minWidth: (lacking ? 68 : 26) * fit }, more && styles.more]}
              testID={`progress-change-${id}`}
            >
              {beside}
            </AppText>
          }
          testID={`progress-bar-${id}`}
        />
      }
      spoken={besideSpoken === '' ? spoken : `${spoken} ${besideSpoken}.`}
      ink={look.ink}
      onPress={onPress}
      testID={`progress-area-${id}`}
    />
  );
}

/** An area without a share: its answers, or in the free version its right answers. */
function PlainRow({ area: { id, answered, free }, name }: { area: ProgressArea; name: ShownText }) {
  const { t } = useTranslation();
  const fit = useFit();
  const right =
    free?.begun === true
      ? t('practice.page.ofCount', { done: free.right, total: free.of })
      : undefined;
  const plain =
    free === undefined
      ? t('progress.areas.answers', { count: answered })
      : right === undefined
        ? t('progress.areas.none')
        : t('progress.areas.right');
  const figure: ReactNode =
    right === undefined ? (
      plain
    ) : (
      <>
        <AppText style={[styles.beside, styles.strong]}>{right}</AppText> {plain}
      </>
    );
  return (
    <View
      accessible
      accessibilityLabel={`${name.text}, ${right === undefined ? plain : `${right} ${plain}`}`}
      style={[styles.plain, { gap: 8 * fit, paddingVertical: 9 * fit }]}
      testID={`progress-area-${id}`}
    >
      <View style={styles.name}>
        <Name name={name} lines={2} />
      </View>
      <AppText style={styles.beside}>{figure}</AppText>
    </View>
  );
}

function Name({ name, lines = 1 }: { name: ShownText; lines?: number }) {
  return (
    <ContentText
      language={name.language}
      style={styles.nameText}
      numberOfLines={lines}
      adjustsFontSizeToFit={lines === 1}
      minimumFontScale={0.85}
    >
      {name.text}
    </ContentText>
  );
}

const styles = StyleSheet.create({
  plain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  nameText: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  beside: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
    lineHeight: 20,
    textAlign: 'right',
  },
  more: {
    color: meaningColours.good.ink,
    fontWeight: '600',
  },
  strong: {
    color: colours.text,
    fontWeight: '600',
  },
});
