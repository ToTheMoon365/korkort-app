import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { BrandWave } from '../design/BrandWave';
import { Button } from '../design/Button';
import { Icon } from '../design/Icon';
import { brandColours, colours, minTouchSize, pageMargin, radius, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Direction } from '../i18n/languages';

import { CoachExample, Crossroads, PackageGrid, QuestionExample } from './TourArt';

/** The pages of the tour in reading order: the key of their texts, and their picture at a screen width. */
const pages = [
  { key: 'crossroads', art: (width: number) => <Crossroads width={width} /> },
  { key: 'answers', art: () => <QuestionExample /> },
  { key: 'coach', art: () => <CoachExample /> },
  { key: 'packages', art: (width: number) => <PackageGrid width={width} /> },
] as const;

const last = pages.length - 1;

/**
 * How far the tour raises the brand wave of the launch screen, as a share of
 * the width: 138 dp on a screen 360 dp wide. The wave keeps its shape and
 * takes less of the screen (D-131, D-133).
 */
const waveRise = 138 / 360;
/** The lowest point of the raised wave, as a share of the width. */
const waveBottom = 298 / 390 - waveRise;

/**
 * The welcome tour (SWR-APP-151): four pages that show what the app does,
 * which the learner pages through with Next or by swiping, and leaves with
 * Skip on any page or Get started on the last. The wave and the footer stay
 * in place, and only the pages move. The pages run from right to left in
 * Arabic, and move without animation when the system reduces motion.
 */
export function WelcomeTour({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);

  // The pager lays its pages out from left to right in every language, in the
  // order of reading: in Arabic, the first page is the one on the right.
  const rtl = direction === 'rtl';
  const slotOf = (index: number) => (rtl ? last - index : index);
  const shown = pages.map((tourPage, index) => ({ ...tourPage, index }));
  if (rtl) shown.reverse();

  function settle(index: number) {
    const tourPage = pages[index];
    if (index === page || tourPage === undefined) return;
    setPage(index);
    AccessibilityInfo.announceForAccessibility(
      `${t('welcome.page', { page: index + 1, count: pages.length })}. ${t(`welcome.${tourPage.key}.title`)}`,
    );
  }
  function show(index: number) {
    pager.current?.scrollTo({ x: slotOf(index) * width, animated: !reduceMotion });
    settle(index);
  }
  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const slot = Math.round(event.nativeEvent.contentOffset.x / width);
    settle(slotOf(Math.min(last, Math.max(0, slot))));
  }

  const top = Math.max(insets.top + spacing.m, width * waveBottom + spacing.l);
  return (
    <View style={[styles.tour, { direction }]} testID="welcome-tour">
      <View
        style={styles.wave}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={{ marginTop: -width * waveRise }}>
          <BrandWave
            width={width}
            height={(width * 330) / 390}
            colour={brandColours.wave}
            line={brandColours.contour}
          />
        </View>
      </View>
      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: slotOf(0) * width, y: 0 }}
        onLayout={() => {
          pager.current?.scrollTo({ x: slotOf(page) * width, animated: false });
        }}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pager}
        testID="welcome-pager"
      >
        {shown.map(({ key, art, index }) => (
          <TourPage
            key={key}
            width={width}
            top={top}
            direction={direction}
            current={index === page}
            title={t(`welcome.${key}.title`)}
            body={t(`welcome.${key}.body`)}
            description={t(`welcome.${key}.image`)}
            testID={`welcome-page-${String(index + 1)}`}
          >
            {art(width)}
          </TourPage>
        ))}
      </ScrollView>
      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.m }]}
        testID="action-bar"
      >
        {page < last ? (
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('welcome.skip')}
              onPress={onDone}
              style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
              testID="welcome-skip"
            >
              <AppText style={styles.skip}>{t('welcome.skip')}</AppText>
            </Pressable>
            <Dots page={page} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('welcome.next')}
              onPress={() => {
                show(page + 1);
              }}
              style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
              testID="welcome-next"
            >
              <AppText variant="label" style={styles.next}>
                {t('welcome.next')}
              </AppText>
              <Icon icon={ChevronRight} size={20} directional colour={colours.accent} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.end}>
            <Dots page={page} />
            <Button label={t('welcome.start')} onPress={onDone} testID="welcome-start" />
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * A page: its picture at the top, and its title and text at the bottom when
 * there is room. A page scrolls when its content is taller than the screen,
 * as at a large text size. Screen readers reach only the page on the screen.
 */
function TourPage({
  width,
  top,
  direction,
  current,
  title,
  body,
  description,
  testID,
  children,
}: {
  width: number;
  top: number;
  direction: Direction;
  current: boolean;
  title: string;
  body: string;
  description: string;
  testID: string;
  children: ReactNode;
}) {
  return (
    <ScrollView
      style={[{ width }, { direction }]}
      contentContainerStyle={[styles.page, { paddingTop: top }]}
      showsVerticalScrollIndicator={false}
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      testID={testID}
    >
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={description}
        style={styles.art}
      >
        {children}
      </View>
      <View style={styles.texts}>
        <AppText variant="display" accessibilityRole="header" style={styles.centred}>
          {title}
        </AppText>
        <AppText style={[styles.centred, styles.body]}>{body}</AppText>
      </View>
    </ScrollView>
  );
}

/** The dots that show which page is on the screen, read as "Page 2 of 4". */
function Dots({ page }: { page: number }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('welcome.page', { page: page + 1, count: pages.length })}
      style={styles.dots}
      testID="welcome-dots"
    >
      {pages.map(({ key }, index) => (
        <View key={key} style={[styles.dot, index === page && styles.currentDot]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tour: {
    flex: 1,
    backgroundColor: colours.background,
  },
  wave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  pager: {
    flex: 1,
    direction: 'ltr',
  },
  page: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: spacing.l,
    paddingHorizontal: pageMargin,
    paddingBottom: spacing.l,
  },
  art: {
    alignItems: 'center',
  },
  texts: {
    gap: spacing.s,
  },
  centred: {
    textAlign: 'center',
  },
  body: {
    color: colours.mutedText,
  },
  footer: {
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quiet: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: 12,
    borderRadius: radius,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  skip: {
    color: colours.mutedText,
  },
  next: {
    color: colours.accent,
  },
  end: {
    gap: spacing.l,
    paddingHorizontal: pageMargin - 12,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.s,
  },
  dot: {
    width: spacing.s,
    height: spacing.s,
    borderRadius: spacing.xs,
    backgroundColor: colours.border,
  },
  currentDot: {
    width: spacing.l,
    backgroundColor: colours.accent,
  },
});
