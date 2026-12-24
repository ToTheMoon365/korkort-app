// The groups of road signs on S18 (D-196): each with its typical sign, whose
// shape and colour the learner sees on the road, its name, and a bar of the
// signs that the learner knows. In the free version, the groups that come
// with Hela vägen have a lock on the corner of their tile (SWR-APP-267).
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Path } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours, fontSizes, meaningColours } from '../design/tokens';
import { Hairline, RowGround, WhiteCard, whiteTrack } from '../design/WhiteCard';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { CornerMark } from '../practice/PracticeDrawings';

import type { SignGroup } from './signFacts';
import { SignTile } from './SignPicture';

const look = partColours.signs;

interface SignGroupsProps {
  groups: readonly SignGroup[];
  onOpen: (group: SignGroup) => void;
  /** Says why a group is locked. */
  onLocked: () => void;
}

export function SignGroups({ groups, onOpen, onLocked }: SignGroupsProps) {
  const { t } = useTranslation();
  return (
    <WhiteCard title={t('signs.page.groups')} testID="sign-groups">
      {groups.map((group, index) => (
        <Fragment key={group.category.id}>
          {index === 0 ? null : <Hairline start={74} />}
          <GroupRow
            group={group}
            onPress={() => {
              if (group.open) onOpen(group);
              else onLocked();
            }}
          />
        </Fragment>
      ))}
    </WhiteCard>
  );
}

function GroupRow({ group, onPress }: { group: SignGroup; onPress: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { category, face, open, counts, signs } = group;
  const name = textIn(category.name, language);
  const total = signs.length;
  const count = t('signs.count', { count: total });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        open
          ? t('signs.page.groupSpoken', { group: name.text, known: counts.known, total })
          : t('access.lockedWholeWay', { name: `${name.text}, ${count}` })
      }
      onPress={onPress}
      style={[
        styles.row,
        {
          minHeight: 70 * fit,
          paddingVertical: 8 * fit,
          paddingStart: 12 * fit,
          paddingEnd: 14 * fit,
          gap: 14 * fit,
        },
      ]}
      testID={`sign-group-${category.id}`}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <SignTile sign={face} room={[36, 34]} height={48} width={48} radius={12}>
            {open ? null : <LockCorner size={48 * fit} />}
          </SignTile>
          <View style={styles.text}>
            <ContentText language={name.language} style={[styles.name, !open && styles.muted]}>
              {name.text}
            </ContentText>
            {open ? (
              <View style={[styles.meter, { gap: 12 * fit, marginTop: 3 * fit }]}>
                <View style={[styles.track, { height: 8 * fit, borderRadius: 4 * fit }]}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${String(Math.round((100 * counts.known) / total))}%`,
                        borderRadius: 4 * fit,
                      },
                    ]}
                    testID={`sign-group-${category.id}-known`}
                  />
                </View>
                <AppText style={[styles.figure, { minWidth: 56 * fit }]}>
                  {t('practice.page.ofCount', { done: counts.known, total })}
                </AppText>
              </View>
            ) : (
              <AppText style={[styles.count, { marginTop: 3 * fit }]}>{count}</AppText>
            )}
          </View>
          {open ? <Icon icon={ChevronRight} directional colour={look.ink} size={20} /> : null}
        </>
      )}
    </Pressable>
  );
}

/** The lock on the outer corner of the tile of a sign or a group that comes with Hela vägen. */
export function LockCorner({ size }: { size: number }) {
  return (
    <CornerMark size={size} fill={look.pill} round={0.25}>
      <Path
        d="M8.6 11.2h6.8v5H8.6zM9.9 11.2V9.3a2.1 2.1 0 0 1 4.2 0v1.9"
        fill="none"
        stroke={look.ink}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </CornerMark>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
  muted: {
    color: colours.mutedText,
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: whiteTrack,
  },
  fill: {
    height: '100%',
    backgroundColor: meaningColours.good.mark,
  },
  figure: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'right',
  },
  count: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
});
