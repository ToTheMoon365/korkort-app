import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@teoriproffs/content-schema';
import Scale from 'lucide-react-native/icons/scale';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, partSizes } from '../design/tokens';
import { provisionOf } from '../practice/legalBasis';

import { bookColours } from './bookColours';

/** A section of a source that a paragraph cites, with the provision that it opens. */
interface SourceSection {
  source: SourceReference;
  provision: Provision | undefined;
}

/** A source of a paragraph, named once, with the paragraph's sections of it. */
interface SourceGroup {
  /** The short name of the source where the package data gives one, and otherwise its name. */
  name: string;
  sections: SourceSection[];
}

/**
 * The sources of a paragraph grouped by statute, in the order in which the
 * paragraph cites them (SWR-APP-186): each named once, by the short name
 * that a provision of it gives (SWR-CMS-061), with its sections after it.
 */
export function sourceGroups(
  sources: readonly SourceReference[],
  provisions: readonly Provision[],
): SourceGroup[] {
  const groups = new Map<string, SourceGroup>();
  for (const source of sources) {
    const key = `${source.name}\u0000${source.number}`;
    const provision = provisionOf(provisions, source);
    const group = groups.get(key);
    if (group === undefined) {
      const short = provisions.find(
        (each) =>
          each.name === source.name && each.number === source.number && each.short !== undefined,
      )?.short;
      groups.set(key, { name: short ?? source.name, sections: [{ source, provision }] });
    } else {
      group.sections.push({ source, provision });
    }
  }
  return [...groups.values()];
}

/** The height of the line, which the room round each section makes a target of 48 dp. */
const lineHeight = 18;

interface SourceLineProps {
  sources: readonly SourceReference[];
  provisions: readonly Provision[];
  onOpen: (provisionId: string) => void;
  /** The ink of the part, in which the scale and the sections stand: Boken's unless the page says otherwise. */
  ink?: string;
  testID?: string;
}

/**
 * The sources of a paragraph of a lesson as a quiet line under it (C35,
 * D-160): the scale, each source's name once, and its sections as links in
 * Boken's ink, each a target of at least 48 dp that opens the wording of its
 * provision (S10), which shows the full name. Screen readers hear each
 * section with the full reference. References are Swedish law, so they are
 * written in Swedish in every language.
 */
export function SourceLine({
  sources,
  provisions,
  onOpen,
  ink = bookColours.ink,
  testID,
}: SourceLineProps) {
  const { t } = useTranslation();
  const fit = useFit();
  // The scale stands in the middle of the first line, which grows with the phone's text size.
  const { fontScale } = useWindowDimensions();
  if (sources.length === 0) return null;
  const slop = {
    top: ((minTouchSize - lineHeight) / 2) * fit,
    bottom: ((minTouchSize - lineHeight) / 2) * fit,
    left: 6 * fit,
    right: 6 * fit,
  };
  const dot = (
    <ContentText
      language="sv"
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[styles.small, styles.dot]}
    >
      {' · '}
    </ContentText>
  );
  return (
    <View style={[styles.line, { gap: 6 * fit, marginTop: 6 * fit }]} testID={testID}>
      <View style={[styles.mark, { height: lineHeight * fit * fontScale }]}>
        <Icon icon={Scale} colour={ink} size={14} />
      </View>
      <View style={styles.flow}>
        {sourceGroups(sources, provisions).map((group, index) => (
          <Fragment key={group.name}>
            {index > 0 ? dot : null}
            <ContentText
              language="sv"
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={[styles.small, styles.name, { marginEnd: 4 * fit }]}
            >
              {group.name}
            </ContentText>
            {group.sections.map(({ source, provision }, place) => {
              const reference = formatSourceReference(source);
              const section = (
                <ContentText language="sv" style={[styles.small, styles.section, { color: ink }]}>
                  {source.section}
                </ContentText>
              );
              return (
                <Fragment key={reference}>
                  {place > 0 ? dot : null}
                  {provision === undefined ? (
                    <View accessible accessibilityLabel={reference}>
                      {section}
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={reference}
                      accessibilityHint={t('practice.openProvision')}
                      hitSlop={slop}
                      onPress={() => {
                        onOpen(provision.id);
                      }}
                      style={{
                        minHeight: lineHeight * fit,
                        minWidth: (minTouchSize - 12) * fit,
                      }}
                      testID={`source-${provision.id}`}
                    >
                      {({ pressed }) => (
                        <>
                          <PressGround
                            pressed={pressed}
                            start={-4}
                            end={-4}
                            top={-3}
                            bottom={-3}
                            radius={8}
                          />
                          {section}
                        </>
                      )}
                    </Pressable>
                  )}
                </Fragment>
              );
            })}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  mark: {
    justifyContent: 'center',
  },
  flow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  small: {
    fontSize: partSizes.source,
  },
  name: {
    color: colours.mutedText,
  },
  section: {
    color: bookColours.ink,
    fontWeight: '600',
  },
  dot: {
    color: bookColours.sourceDot,
  },
});
