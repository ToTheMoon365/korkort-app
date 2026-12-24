// The card on top of S18 (D-196): what Öva skyltar starts, how many signs
// the learner knows, and in the place of a line of text the signs that come
// next, as small pictures.
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroCard, ProgressMeter } from '../practice/HeroCard';

import type { SignCard } from './signFacts';
import { SignTile } from './SignPicture';

const look = partColours.signs;

export function SignsCard({ card }: { card: SignCard }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { known, total } = card;
  const group = card.group === undefined ? undefined : textIn(card.group.category.name, language);
  const labels = {
    first: t('practice.page.startHere'),
    again: t('signs.page.again'),
    next: t('practice.page.next'),
    done: t('signs.page.allKnown'),
  };
  const label = labels[card.kind];
  const title =
    card.kind === 'again'
      ? { text: t('signs.count', { count: card.missed }) }
      : card.kind === 'done' || group === undefined
        ? { text: t('signs.page.keep') }
        : group;
  return (
    <HeroCard
      label={label}
      title={title.text}
      titleLanguage={'language' in title ? title.language : undefined}
      art={<PartDrawing part="signs" size={56 * fit} />}
      meter={<ProgressMeter share={known / total} testID="signs-known" />}
      figure={t('practice.page.ofCount', { done: known, total })}
      figureColour={known === total ? meaningColours.good.ink : colours.text}
      foot={<ComingSigns signs={card.next} more={card.more} />}
      spoken={`${label}: ${title.text}. ${t('signs.page.knownSpoken', { known, total })}`}
      look={look}
      testID="signs-card"
    />
  );
}

/** The signs that come next, each on a light tile, and how many more there are. Screen readers hear the card's words. */
function ComingSigns({ signs, more }: { signs: readonly StoredRoadSign[]; more: number }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: 8 * fit, marginTop: 14 * fit }]} testID="signs-next">
      {signs.map((sign) => (
        <SignTile
          key={sign.id}
          sign={sign}
          room={[38, 38]}
          height={50}
          radius={12}
          ground="rgba(255, 255, 255, 0.72)"
          style={styles.place}
          testID={`signs-next-${sign.id}`}
        />
      ))}
      {more > 0 ? (
        <View
          style={[styles.place, styles.more, { height: 50 * fit, borderRadius: 12 * fit }]}
          testID="signs-next-more"
        >
          <AppText style={[styles.moreText, { color: look.ink }]}>{`+${String(more)}`}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  place: {
    flex: 1,
    minWidth: 0,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  moreText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
