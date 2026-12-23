import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@teoriproffs/content-schema';
import Scale from 'lucide-react-native/icons/scale';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { minTouchSize, partSizes, spacing } from '../design/tokens';
import { provisionOf } from '../practice/legalBasis';

import { bookColours } from './bookColours';

/** The height of a tag, which a larger target round it makes easy to tap. */
const tagHeight = 30;

interface SourceTagsProps {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpen: (provisionId: string) => void;
  /** Whether the tags stand on the colour of a check's feedback, where they are white. */
  onFeedback?: boolean;
}

/**
 * The sources of the explanation of a check (S41): each a tag with the scale,
 * the name of the law, by its short name where it has one as a lesson names
 * it (D-160), and the section. Screen readers hear the whole reference with its
 * number. References are Swedish law, so they are written in Swedish in
 * every language. A tap opens the wording of the provision (S10), which a
 * release carries for every source that it cites (SWR-CMS-004).
 */
export function SourceTags({ sources, provisions, onOpen, onFeedback = false }: SourceTagsProps) {
  const { t } = useTranslation();
  const fit = useFit();
  if (sources.length === 0) return null;
  const look = [
    styles.tag,
    {
      minHeight: tagHeight * fit,
      minWidth: minTouchSize * fit,
      borderRadius: (tagHeight / 2) * fit,
      gap: 6 * fit,
      paddingStart: 9 * fit,
      paddingEnd: 11 * fit,
    },
    onFeedback ? styles.onFeedback : null,
  ];
  return (
    <View style={[styles.tags, { gap: spacing.s * fit, marginTop: spacing.s * fit }]}>
      {sources.map((source) => {
        const reference = formatSourceReference(source);
        const provision = provisionOf(provisions, source);
        const content = (
          <>
            <Icon icon={Scale} colour={bookColours.ink} size={15} />
            <ContentText language="sv" style={styles.text}>
              {`${provision?.short ?? source.name} ${source.section}`}
            </ContentText>
          </>
        );
        if (provision === undefined) {
          return (
            <View key={reference} accessible accessibilityLabel={reference} style={look}>
              {content}
            </View>
          );
        }
        return (
          <Pressable
            key={reference}
            accessibilityRole="link"
            accessibilityLabel={reference}
            accessibilityHint={t('practice.openProvision')}
            hitSlop={((minTouchSize - tagHeight) / 2) * fit}
            onPress={() => {
              onOpen(provision.id);
            }}
            style={({ pressed }) => [look, pressed && styles.pressed]}
            testID={`source-${provision.id}`}
          >
            {content}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: bookColours.tint,
  },
  onFeedback: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  pressed: {
    backgroundColor: bookColours.pill,
  },
  text: {
    flexShrink: 1,
    color: bookColours.ink,
    fontSize: partSizes.source,
    fontWeight: '600',
  },
});
