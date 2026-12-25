import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BookBar, PartTag } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { FootFade } from '../design/FootFade';
import { colours, fontSizes, pageMargin, partSizes } from '../design/tokens';
import { barOf, edgeOf, fieldTo, headColours } from '../home/headField';
import { pageHeadMeasures } from '../home/PageHead';
import { useLanguage } from '../i18n/LanguageProvider';

import { settingsColours } from './settingsLook';

/** How far the content begins under the bar, in dp at a fit of 1. */
const underBar = 16;

/**
 * A page that the settings lead to, with something to read (S26, S27) or to
 * keep (S51): the slim bar of the settings, which stands still as the page
 * opens, and the content that goes under it and fades out at its foot.
 *
 * The privacy notice and the terms open from other pages too. They then have
 * the way back alone, on the colour of the page.
 */
export function ReadingPage({
  fromSettings = true,
  foot,
  children,
  testID,
}: {
  /** Whether the settings lie under the page, and their bar over it. */
  fromSettings?: boolean;
  /** What stands still at the foot in the place of the fade, such as a button. */
  foot?: ReactNode;
  children: ReactNode;
  testID: string;
}) {
  return (
    <Fit>
      <Page fromSettings={fromSettings} foot={foot} testID={testID}>
        {children}
      </Page>
    </Fit>
  );
}

function Page({
  fromSettings,
  foot,
  children,
  testID,
}: {
  fromSettings: boolean;
  foot: ReactNode;
  children: ReactNode;
  testID: string;
}) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const { width } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const [footHeight, setFootHeight] = useState(0);
  const bar = barOf(width, top + pageHeadMeasures.slimBar * fit, fit);
  const barEnd = Math.ceil(bar[3][1]);

  return (
    <View style={[styles.screen, { direction }]} testID={testID}>
      <ScrollView
        scrollIndicatorInsets={{ top: barEnd - top }}
        scrollEventThrottle={32}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 1);
        }}
        contentContainerStyle={{
          paddingTop: barEnd + underBar * fit,
          paddingHorizontal: pageMargin * fit,
          paddingBottom:
            foot === undefined ? Math.max(56 * fit, bottom + 32 * fit) : footHeight + 16 * fit,
        }}
        testID={`${testID}-scroll`}
      >
        {children}
      </ScrollView>
      <View style={styles.bar} pointerEvents="box-none">
        {fromSettings ? (
          <Svg
            width={width}
            height={barEnd}
            style={[styles.field, direction === 'rtl' && styles.mirrored]}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="settings-bar"
          >
            <Path d={fieldTo(edgeOf(bar), bar)} fill={headColours.field} />
          </Svg>
        ) : null}
        <BookBar
          kind="back"
          clear={fromSettings}
          scrolled={scrolled && !fromSettings}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace(fromSettings ? '/settings' : '/');
          }}
        >
          {fromSettings ? (
            <PartTag
              label={t('settings.title')}
              pill={settingsColours.pill}
              ink={settingsColours.ink}
            />
          ) : null}
        </BookBar>
      </View>
      {foot === undefined ? (
        <FootFade />
      ) : (
        <View
          style={styles.foot}
          onLayout={(event) => {
            setFootHeight(event.nativeEvent.layout.height);
          }}
        >
          {foot}
        </View>
      )}
    </View>
  );
}

/** What stands over the title of a page to read, the title, and what the page is. */
export function ReadingTitle({
  label,
  title,
  intro,
}: {
  label: string;
  title: string;
  intro: string | undefined;
}) {
  const fit = useFit();
  return (
    <>
      <AppText style={styles.label}>{label}</AppText>
      <AppText accessibilityRole="header" style={[styles.title, { marginTop: 2 * fit }]}>
        {title}
      </AppText>
      {intro === undefined ? null : (
        <AppText style={[styles.intro, { marginTop: 4 * fit }]} testID="reading-intro">
          {intro}
        </AppText>
      )}
    </>
  );
}

/** The sections of a text in Swedish, in the type of a lesson (S40): each heading with its paragraphs. */
export function ReadingText({
  sections,
}: {
  sections: readonly { heading: string; paragraphs: readonly string[] }[];
}) {
  const fit = useFit();
  return sections.map(({ heading, paragraphs }) => (
    <View key={heading}>
      <ContentText
        language="sv"
        accessibilityRole="header"
        style={[styles.heading, { marginTop: 22 * fit }]}
      >
        {heading}
      </ContentText>
      {paragraphs.map((paragraph, index) => (
        <ContentText
          key={paragraph}
          language="sv"
          style={[styles.paragraph, { marginTop: (index === 0 ? 6 : 14) * fit }]}
        >
          {paragraph}
        </ContentText>
      ))}
    </View>
  ));
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  field: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
  },
  label: {
    color: settingsColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.lessonTitle,
    fontWeight: '600',
  },
  intro: {
    fontSize: fontSizes.body,
  },
  heading: {
    fontSize: fontSizes.question,
    lineHeight: 26,
    fontWeight: '600',
  },
  paragraph: {
    fontSize: partSizes.lesson,
  },
});
