import {
  latestChecks,
  lessonOf,
  momentsWithLessons,
  publishedMoments,
  type InstalledRelease,
  type StoredLesson,
} from '@kortklar/local-store';
import { useFocusEffect, useRouter } from 'expo-router';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import Lock from 'lucide-react-native/icons/lock';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { signInFor, type LockedFunction } from '../access/locks';
import { useAccess } from '../access/useAccess';
import {
  bookOf,
  checkOutcome,
  readingMinutes,
  type BookChapter,
  type BookMoment,
} from '../book/book';
import { BookBar, BookTag } from '../book/BookBar';
import { bookColours } from '../book/bookColours';
import { BookFooter } from '../book/BookFooter';
import { StateDialog } from '../book/StateDialog';
import { LockMark, StateSymbol } from '../book/StateSymbol';
import { lastLesson } from '../book/lastLesson';
import { useCountWord, useStateWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import {
  colours,
  fontSizes,
  meaningColours,
  minTouchSize,
  pageMargin,
  partSizes,
  spacing,
} from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { HeroCard, ProgressMeter } from '../practice/HeroCard';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

/** The soft shadow of a card of Boken on the milk white (home.css). */
const cardShadow = '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)';

/**
 * S39 Boken (SWR-APP-047): Kortklar's own book of the package, from the
 * release on the device. On top stands the lesson to read next, and under it
 * the test areas as chapters in the order of the package, all closed. A tap
 * on a chapter opens it, with its moments in the order of the book, each
 * with the symbol of its state (SWR-APP-164). A row opens the moment's
 * lesson, and its check button starts the check without the lesson
 * (SWR-APP-162). A tap on the symbol of a state opens what the state means
 * (C34, SWR-APP-184). Without access, the first three moments of the plan are
 * open, and the others show a lock that leads to the sign-in or the passes
 * (SWR-APP-183).
 */
export function BookScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  if (release === undefined) return <MessageScreen message={t('book.empty')} />;
  return (
    <Fit>
      <Book key={`${release.package}-${String(release.number)}`} release={release} />
    </Fit>
  );
}

function Book({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const access = useAccess();
  const fit = useFit();
  const countWord = useCountWord();
  const packageId = release.package;

  const [moments] = useState(() => publishedMoments(db, packageId));
  const [withLessons] = useState(() => momentsWithLessons(db, packageId));
  // A check changes the state of its moment, and a lesson opened changes the
  // lesson on top, so both are read again each time Boken comes into view.
  // They are read in state and effects, not while rendering, because the
  // React Compiler may reuse a value computed while rendering.
  // useFocusEffect needs a stable callback.
  const [checks, setChecks] = useState(() => latestChecks(db, packageId));
  const [lastOpened, setLastOpened] = useState(() => lastLesson(packageId));
  useFocusEffect(
    useCallback(() => {
      setChecks(latestChecks(db, packageId));
      setLastOpened(lastLesson(packageId));
    }, [db, packageId]),
  );
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set());
  const [scrolled, setScrolled] = useState(false);
  // The moment whose state the dialog explains, while it is shown.
  const [explained, setExplained] = useState<string | undefined>(undefined);

  const book = bookOf({
    testAreas: release.definition.testAreas,
    moments,
    withLessons,
    checks,
    access,
    lastOpened,
  });
  const { next } = book;
  const nextLesson = next === undefined ? undefined : lessonOf(db, packageId, next.moment.id);
  const withoutAccess = access === 'signed out' || access === 'none';
  const explainedItem =
    explained === undefined
      ? undefined
      : book.chapters
          .flatMap((chapter) => chapter.moments)
          .find((item) => item.moment.id === explained);

  function openLesson(moment: string) {
    router.push({ pathname: '/book/lesson', params: { moment } });
  }

  function openCheck(moment: string) {
    router.push({ pathname: '/book/check', params: { moment } });
  }

  function unlock(target: LockedFunction) {
    router.push(access === 'signed out' ? signInFor(target) : '/purchase');
  }

  function toggle(chapter: string) {
    const next = new Set(opened);
    if (!next.delete(chapter)) next.add(chapter);
    setOpened(next);
  }

  return (
    <View style={[styles.screen, { direction }]} testID="book">
      <BookBar kind="back" scrolled={scrolled}>
        <BookTag />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('book.heading')}
        </AppText>
        <AppText style={[styles.subtitle, { marginTop: spacing.xs * fit }]}>
          {t('book.subtitle', {
            moments: book.momentCount,
            chapters: countWord(book.chapters.length),
          })}
        </AppText>
        {next !== undefined && nextLesson !== undefined ? (
          <NextLesson
            item={next}
            lesson={nextLesson}
            chapter={book.chapters.find((chapter) => chapter.id === next.moment.testArea)}
            started={book.started}
            free={withoutAccess}
            understood={book.chapters.reduce((sum, chapter) => sum + chapter.understood, 0)}
            total={book.momentCount}
          />
        ) : null}
        {withoutAccess ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              unlock({ pathname: '/book' });
            }}
            style={({ pressed }) => [
              styles.unlock,
              {
                minHeight: 60 * fit,
                marginTop: spacing.m * fit - spacing.xs * fit,
                borderRadius: 16 * fit,
                paddingStart: 10 * fit,
                paddingEnd: spacing.m * fit - spacing.xs * fit,
                gap: spacing.m * fit - spacing.xs * fit,
              },
              pressed && styles.pressed,
            ]}
            testID="book-unlock"
          >
            <View
              style={[
                styles.lockRound,
                { width: 40 * fit, height: 40 * fit, borderRadius: 11 * fit },
              ]}
            >
              <Icon icon={Lock} colour={bookColours.ink} size={18} />
            </View>
            <View style={styles.rowText}>
              <AppText style={styles.unlockName}>
                {t(access === 'signed out' ? 'book.signInForAll' : 'book.unlockAll', {
                  moments: book.momentCount,
                })}
              </AppText>
              <AppText variant="muted">{t('book.freeMoments')}</AppText>
            </View>
            <Icon icon={ChevronRight} directional colour={colours.mutedText} size={20} />
          </Pressable>
        ) : null}
        <View style={{ marginTop: spacing.m * fit, gap: 10 * fit }}>
          {book.chapters.map((chapter) => (
            <Chapter
              key={chapter.id}
              chapter={chapter}
              open={opened.has(chapter.id)}
              now={book.started ? next?.moment.id : undefined}
              signedOut={access === 'signed out'}
              onToggle={() => {
                toggle(chapter.id);
              }}
              onLesson={openLesson}
              onCheck={openCheck}
              onExplain={setExplained}
              onLocked={(moment) => {
                unlock({ pathname: '/book/lesson', params: { moment } });
              }}
            />
          ))}
        </View>
      </ScrollView>
      {explainedItem === undefined ? null : (
        <StateDialog
          state={explainedItem.state}
          name={explainedItem.moment.name}
          outcome={checkOutcome(
            checks.get(explainedItem.moment.id),
            lessonOf(db, packageId, explainedItem.moment.id)?.check ?? [],
          )}
          onClosed={() => {
            setExplained(undefined);
          }}
          onLesson={() => {
            setExplained(undefined);
            openLesson(explainedItem.moment.id);
          }}
          onCheck={() => {
            setExplained(undefined);
            openCheck(explainedItem.moment.id);
          }}
        />
      )}
      {next !== undefined && nextLesson !== undefined ? (
        <BookFooter
          label={book.started ? t('book.readLesson') : t('book.startReading')}
          onPress={() => {
            openLesson(next.moment.id);
          }}
          testID="book-read"
        />
      ) : null}
    </View>
  );
}

interface NextLessonProps {
  item: BookMoment;
  lesson: StoredLesson;
  chapter: BookChapter | undefined;
  /** Whether the learner has taken a check, so that the card says read next rather than start here. */
  started: boolean;
  /** Whether the learner reads without access, so that the card says that the lesson is free. */
  free: boolean;
  /** How many of the package's moments the learner has understood, which the bar shows (SWR-APP-240). */
  understood: number;
  /** How many moments the package has. */
  total: number;
}

/**
 * The lesson to read next, in the card on top of Övning in Teorikunskap's
 * colours (D-183): its label, the moment, the part's drawing, the green bar
 * of the moments understood out of all, full when every one is
 * (SWR-APP-240), and the lesson's chapter and minutes. The button at the foot
 * opens the lesson, as the button of Övning starts what its card names.
 */
function NextLesson({ item, lesson, chapter, started, free, understood, total }: NextLessonProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(item.moment.name, language);
  const minutes = readingMinutes(lesson);
  const done = total > 0 && understood >= total;
  const label = done ? t('book.readAgain') : started ? t('book.readNext') : t('book.startHere');
  const meta = free
    ? t('book.freeToRead', { minutes })
    : t('book.readIn', {
        chapter: chapter === undefined ? '' : textIn(chapter.name, language).text,
        minutes,
      });
  return (
    <HeroCard
      label={label}
      title={name.text}
      titleLanguage={name.language}
      art={<PartDrawing part="book" size={56 * fit} />}
      meter={<ProgressMeter share={total === 0 ? 0 : understood / total} testID="book-next-bar" />}
      figure={t('book.understoodCount', { done: understood, total })}
      figureColour={done ? meaningColours.good.ink : colours.text}
      line={meta}
      spoken={`${label}: ${name.text}. ${t('book.understoodSpoken', { done: understood, total })}. ${meta}`}
      look={partColours.book}
      testID="book-next"
    />
  );
}

interface ChapterProps {
  chapter: BookChapter;
  open: boolean;
  /** The moment of now, which the chapter marks with Nu, if the learner has started. */
  now: string | undefined;
  signedOut: boolean;
  onToggle: () => void;
  onLesson: (moment: string) => void;
  onCheck: (moment: string) => void;
  onExplain: (moment: string) => void;
  onLocked: (moment: string) => void;
}

/** A chapter: its number, its title, how many of its moments are understood, and its moments when open. */
function Chapter({
  chapter,
  open,
  now,
  signedOut,
  onToggle,
  onLesson,
  onCheck,
  onExplain,
  onLocked,
}: ChapterProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(chapter.name, language);
  const total = chapter.moments.length;
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: 200 }) }],
  }));
  return (
    <View style={[styles.chapter, { borderRadius: 20 * fit }]} testID={`chapter-${chapter.id}`}>
      <View style={[styles.chapterClip, { borderRadius: 20 * fit }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={t('book.chapterLabel', {
            number: chapter.number,
            name: name.text,
            understood: chapter.understood,
            total,
          })}
          onPress={onToggle}
          style={({ pressed }) => [
            styles.chapterHead,
            {
              minHeight: 64 * fit,
              gap: spacing.m * fit - spacing.xs * fit,
              paddingVertical: 10 * fit,
              paddingStart: spacing.m * fit - spacing.xs * fit,
              paddingEnd: spacing.s * fit,
            },
            // A closed chapter is one control and fills its whole card. The head of an open one is a row of it.
            pressed && !open && [styles.pressed, { borderRadius: 20 * fit }],
          ]}
          testID={`chapter-head-${chapter.id}`}
        >
          {({ pressed }) => (
            <>
              <PressGround
                pressed={pressed && open}
                start={6}
                end={6}
                top={6}
                bottom={6}
                radius={14}
              />
              <View
                style={[
                  styles.number,
                  { width: 40 * fit, height: 40 * fit, borderRadius: 12 * fit },
                ]}
              >
                <AppText style={styles.numberText}>{String(chapter.number)}</AppText>
              </View>
              <ContentText language={name.language} style={[styles.chapterName, styles.rowText]}>
                {name.text}
              </ContentText>
              <View style={[styles.progress, { gap: 7 * fit }]}>
                <AppText
                  style={styles.count}
                >{`${String(chapter.understood)}/${String(total)}`}</AppText>
                <ChapterRing done={chapter.understood} total={total} />
              </View>
              <Animated.View style={[styles.chevron, { width: 24 * fit }, chevron]}>
                <Icon icon={ChevronDown} colour={colours.mutedText} size={22} />
              </Animated.View>
            </>
          )}
        </Pressable>
        {open ? (
          <Animated.View entering={FadeIn.duration(180)}>
            {chapter.moments.map((item) => (
              <MomentRow
                key={item.moment.id}
                item={item}
                now={item.moment.id === now}
                signedOut={signedOut}
                onLesson={onLesson}
                onCheck={onCheck}
                onExplain={onExplain}
                onLocked={onLocked}
              />
            ))}
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

/** How far a chapter has come: a small ring that fills in the green of progress with the moments understood. */
function ChapterRing({ done, total }: { done: number; total: number }) {
  const fit = useFit();
  const size = 26;
  const centre = size / 2;
  const radius = centre - 2.5;
  const length = 2 * Math.PI * radius;
  const share = total === 0 ? 0 : done / total;
  return (
    <Svg width={size * fit} height={size * fit} viewBox={`0 0 ${String(size)} ${String(size)}`}>
      <Circle
        cx={centre}
        cy={centre}
        r={radius}
        fill="none"
        stroke={bookColours.ringTrack}
        strokeWidth={3.5}
      />
      {done > 0 ? (
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={bookColours.ring}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray={[length, length]}
          strokeDashoffset={length * (1 - share)}
          transform={`rotate(-90 ${String(centre)} ${String(centre)})`}
        />
      ) : null}
    </Svg>
  );
}

interface MomentRowProps {
  item: BookMoment;
  now: boolean;
  signedOut: boolean;
  onLesson: (moment: string) => void;
  onCheck: (moment: string) => void;
  onExplain: (moment: string) => void;
  onLocked: (moment: string) => void;
}

/**
 * A moment of an open chapter: the symbol of its state under the chapter's
 * number, its name under the title, and the check under the ring. The symbol
 * explains its state (SWR-APP-184), the name opens the lesson, and the check
 * starts without it (SWR-APP-162). A locked
 * moment shows the lock and leads to the sign-in or the passes, and a moment
 * whose lesson the release does not have yet says that it comes soon.
 */
function MomentRow({
  item,
  now,
  signedOut,
  onLesson,
  onCheck,
  onExplain,
  onLocked,
}: MomentRowProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const name = textIn(item.moment.name, language);
  const id = item.moment.id;
  const row = [
    styles.momentRow,
    {
      minHeight: 56 * fit,
      gap: spacing.m * fit - spacing.xs * fit,
      paddingVertical: 6 * fit,
      paddingStart: spacing.m * fit - spacing.xs * fit,
      paddingEnd: spacing.s * fit,
    },
  ];
  const mark = <View style={[styles.mark, { width: 40 * fit }]} />;

  if (item.lock === 'locked') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(signedOut ? 'access.lockedSignedOut' : 'access.lockedNone', {
          name: name.text,
        })}
        onPress={() => {
          onLocked(id);
        }}
        style={row}
        testID={`moment-${id}`}
      >
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={6} end={6} top={4} bottom={4} radius={14} />
            <View style={[styles.mark, { width: 40 * fit }]}>
              <LockMark />
            </View>
            <ContentText language={name.language} style={[styles.momentName, styles.muted]}>
              {name.text}
            </ContentText>
          </>
        )}
      </Pressable>
    );
  }

  if (!item.hasLesson || item.lock === 'hidden') {
    return (
      <View
        accessible
        accessibilityLabel={
          item.hasLesson
            ? `${name.text}, ${stateWord(item.state)}`
            : `${name.text}, ${t('book.soonSpoken')}`
        }
        style={row}
        testID={`moment-${id}`}
      >
        {item.hasLesson ? (
          <View style={[styles.mark, { width: 40 * fit }]}>
            <StateSymbol state={item.state} />
          </View>
        ) : (
          mark
        )}
        <ContentText
          language={name.language}
          style={[styles.momentName, item.hasLesson ? null : styles.muted]}
        >
          {name.text}
        </ContentText>
        {item.hasLesson ? null : (
          <AppText variant="muted" style={{ marginEnd: 21 * fit }}>
            {t('book.soon')}
          </AppText>
        )}
      </View>
    );
  }

  return (
    <View style={[row, now && styles.now]} testID={`moment-${id}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={stateWord(item.state)}
        accessibilityHint={t('book.meaning.hint')}
        hitSlop={{ left: 4 * fit, right: 4 * fit }}
        onPress={() => {
          onExplain(id);
        }}
        style={[styles.mark, { width: 40 * fit, minHeight: minTouchSize * fit }]}
        testID={`moment-state-${id}`}
      >
        {({ pressed }) => (
          <View style={[styles.mark, { width: 40 * fit, height: 40 * fit }]}>
            <PressGround pressed={pressed} start={0} end={0} radius={20} onTint={now} />
            <StateSymbol state={item.state} />
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name.text}, ${stateWord(item.state)}${now ? `, ${t('book.now')}` : ''}`}
        accessibilityHint={t('book.opensLesson')}
        onPress={() => {
          onLesson(id);
        }}
        style={[styles.momentOpen, { minHeight: minTouchSize * fit }]}
        testID={`moment-open-${id}`}
      >
        {({ pressed }) => (
          <>
            <PressGround pressed={pressed} start={-10} end={0} radius={12} onTint={now} />
            <View style={[styles.rowText, styles.nameLine, { gap: spacing.s * fit }]}>
              <ContentText language={name.language} style={styles.momentName}>
                {name.text}
              </ContentText>
              {now ? (
                <View
                  style={[
                    styles.nowPill,
                    {
                      height: 20 * fit,
                      borderRadius: 10 * fit,
                      paddingHorizontal: spacing.s * fit,
                    },
                  ]}
                >
                  <AppText style={styles.nowText}>{t('book.now')}</AppText>
                </View>
              ) : null}
            </View>
          </>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('book.checkOf', { name: name.text })}
        onPress={() => {
          onCheck(id);
        }}
        style={[
          styles.checkTarget,
          { width: minTouchSize * fit, height: minTouchSize * fit, marginEnd: 21 * fit },
        ]}
        testID={`moment-check-${id}`}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.checkRound,
              { width: 40 * fit, height: 40 * fit, borderRadius: 20 * fit },
              pressed && styles.checkPressed,
            ]}
          >
            <Icon icon={ClipboardCheck} colour={bookColours.ink} size={20} />
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
  unlock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: cardShadow,
  },
  lockRound: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bookColours.pill,
  },
  unlockName: {
    fontWeight: '600',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  chapter: {
    backgroundColor: colours.surface,
    boxShadow: cardShadow,
  },
  chapterClip: {
    overflow: 'hidden',
  },
  chapterHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bookColours.pill,
  },
  numberText: {
    color: bookColours.ink,
    fontSize: 18,
    fontWeight: '600',
  },
  chapterName: {
    fontWeight: '600',
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    color: colours.mutedText,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  chevron: {
    alignItems: 'center',
  },
  momentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: bookColours.rowLine,
  },
  now: {
    backgroundColor: bookColours.tint,
  },
  momentOpen: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  momentName: {
    flexShrink: 1,
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
  muted: {
    flex: 1,
    color: colours.mutedText,
    fontWeight: '400',
  },
  nowPill: {
    justifyContent: 'center',
    backgroundColor: bookColours.pill,
  },
  nowText: {
    color: bookColours.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  checkTarget: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkRound: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bookColours.tint,
  },
  checkPressed: {
    backgroundColor: bookColours.pill,
  },
});
