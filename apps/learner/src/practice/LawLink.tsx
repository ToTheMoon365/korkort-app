// The link from an answered question (S08, D-181) and from a road sign (S47,
// D-196) to the wording of the law behind it (S10).
import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@teoriproffs/content-schema';
import Scale from 'lucide-react-native/icons/scale';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { sourceGroups } from '../book/SourceLine';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, partSizes } from '../design/tokens';

import { provisionOf, rulesFirst } from './legalBasis';

/**
 * The legal basis of a question or a road sign as one quiet link under its text:
 * the first section with its statute, and how many more there are.
 * It opens the wording of every provision together, because a link for each
 * of up to eight sections was too many to be of use (the PO, 2026-12-22).
 */
export function LawLink({
  sources: cited,
  provisions,
  ink,
  onOpen,
}: {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  ink: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  // The rules first, so that the link names the rule behind the answer and
  // not the course plan.
  const sources = rulesFirst(cited);
  const first = sourceGroups(sources, provisions)[0];
  const section = first?.sections[0]?.source.section;
  if (first === undefined || section === undefined) return null;
  const others = sources.length - 1;
  const references = sources.map((source) => formatSourceReference(source));
  const opens = sources.some((source) => provisionOf(provisions, source) !== undefined);
  const content = (
    <>
      <Icon icon={Scale} colour={ink} size={14} />
      <AppText style={styles.law}>
        <AppText style={styles.lawName}>{`${first.name} `}</AppText>
        <AppText style={[styles.lawSection, { color: ink }]}>
          {others === 0 ? section : `${section} ${t('practice.moreSources', { count: others })}`}
        </AppText>
      </AppText>
    </>
  );
  const label =
    others === 0
      ? references.join('')
      : t('practice.sourcesSpoken', { sources: references.join(', ') });
  const place = { minHeight: minTouchSize * fit, gap: 6 * fit, marginTop: 2 * fit };
  if (!opens) {
    return (
      <View accessible accessibilityLabel={label} style={[styles.lawLine, place]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={t('practice.openProvision')}
      onPress={onOpen}
      style={[styles.lawLine, place, { minWidth: minTouchSize * fit }]}
      testID="practice-sources"
    >
      {({ pressed }) => (
        <>
          <PressGround
            pressed={pressed}
            start={-10}
            end={-10}
            top={4}
            bottom={4}
            radius={12}
            onTint
          />
          {content}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lawLine: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  law: {
    flexShrink: 1,
    fontSize: partSizes.source,
  },
  lawName: {
    color: colours.mutedText,
    fontSize: partSizes.source,
  },
  lawSection: {
    fontSize: partSizes.source,
    fontWeight: '600',
  },
});
