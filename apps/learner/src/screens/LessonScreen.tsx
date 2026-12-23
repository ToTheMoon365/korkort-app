import type { Provision } from '@teoriproffs/content-schema';
import type { InstalledRelease, StoredLesson } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { atLessonEnd, checkMinutes, readShare } from '../book/book';
import { BookBar, BookTag } from '../book/BookBar';
import { bookColours } from '../book/bookColours';
import { BookFooter } from '../book/BookFooter';
import { rememberLesson } from '../book/lastLesson';
import { MomentGate, type OpenMoment } from '../book/MomentGate';
import { SourceLine } from '../book/SourceLine';
import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { colours, fontSizes, pageMargin, partSizes, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

/** The height of the pictures of a lesson, which take the width that their shape needs. */
const pictureHeight = 156;

/**
 * S40 A lesson (SWR-APP-159): the moment's chapter and name, and the lesson
 * from the release on the device in short paragraphs, each with a quiet line
 * of its sources, whose sections open the provision's wording (S10,
 * SWR-APP-186), and its pictures, each with its text alternative. Until the
 * scenes move with the simulator's drawings (D-146), a scene shows its text
 * alternative. The button starts the check once the learner has read to the
 * end, and fills as they read until then (SWR-APP-185, D-160).
 */
export function LessonScreen() {
  const { t } = useTranslation();
  const { moment } = useLocalSearchParams<{ moment?: string }>();
  const release = useStudyPackage();
  if (release === undefined || moment === undefined) {
    return <MessageScreen message={t('book.missing')} />;
  }
  return (
    <Fit>
      <MomentGate
        release={release}
        momentId={moment}
        target={{ pathname: '/book/lesson', params: { moment } }}
      >
        {(open) => <Lesson release={release} open={open} />}
      </MomentGate>
    </Fit>
  );
}

function Lesson({ release, open }: { release: InstalledRelease; open: OpenMoment }) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const router = useRouter();
  const fit = useFit();
  const [offset, setOffset] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [viewHeight, setViewHeight] = useState(0);
  const read = readShare(offset, contentHeight, viewHeight);
  // The check stays open once the learner has reached the end, also when
  // they scroll up again or a picture makes the page longer.
  const [ended, setEnded] = useState(false);
  const atEnd = atLessonEnd(offset, contentHeight, viewHeight);
  if (atEnd && !ended) setEnded(true);
  const { moment, lesson, chapter } = open;
  const title = textIn(lesson.title, language);
  const questions = lesson.check.length;
  const [activityId] = useState(newActivityId);
  useStudyActivity({ package: release.package, activity: 'lesson', id: activityId });
  // Boken shows this lesson on top until the learner has understood its moment.
  useEffect(() => {
    rememberLesson(release.package, moment.id);
  }, [release.package, moment.id]);

  return (
    <View style={[styles.screen, { direction }]} testID="lesson">
      <BookBar kind="back" scrolled={false}>
        <BookTag />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.m * fit,
          paddingBottom: spacing.l * fit,
        }}
        onScroll={(event) => {
          setOffset(event.nativeEvent.contentOffset.y);
        }}
        onContentSizeChange={(_, height) => {
          setContentHeight(height);
        }}
        onLayout={(event) => {
          setViewHeight(event.nativeEvent.layout.height);
        }}
        scrollEventThrottle={32}
        testID="lesson-scroll"
      >
        {chapter === undefined ? null : (
          <AppText style={styles.chapter}>
            {t('book.chapterOf', {
              number: chapter.number,
              name: textIn(chapter.name, language).text,
            })}
          </AppText>
        )}
        <ContentText
          language={title.language}
          accessibilityRole="header"
          style={[styles.title, { marginTop: 2 * fit }]}
        >
          {title.text}
        </ContentText>
        <LessonBlocks
          packageId={release.package}
          lesson={lesson}
          provisions={release.provisions}
          onOpenProvision={(id) => {
            router.push({ pathname: '/book/provision', params: { id } });
          }}
        />
      </ScrollView>
      <BookFooter
        label={t('book.takeCheck')}
        quiet={t('book.checkLength', {
          questions: t('practice.questionCount', { count: questions }),
          minutes: checkMinutes(questions),
        })}
        gate={{ open: ended || atEnd, read, hint: t('book.readToEnd') }}
        onPress={() => {
          router.push({ pathname: '/book/check', params: { moment: moment.id, from: 'lesson' } });
        }}
        testID="lesson-check"
      />
    </View>
  );
}

interface LessonBlocksProps {
  packageId: string;
  lesson: StoredLesson;
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
}

/**
 * The blocks of a lesson: its paragraphs with their sources, its pictures and
 * its scenes, 22 dp apart and 14 dp under the title (D-160).
 */
function LessonBlocks({ packageId, lesson, provisions, onOpenProvision }: LessonBlocksProps) {
  const { language } = useLanguage();
  const fit = useFit();
  return lesson.blocks.map((block, index) => {
    // A lesson's blocks never change order in a release, so their places are their keys.
    const key = `${block.type}-${String(index)}`;
    const gap = { marginTop: (index === 0 ? 14 : 22) * fit };
    const card = [styles.card, gap, { borderRadius: 20 * fit, padding: spacing.m * fit }];
    switch (block.type) {
      case 'paragraph': {
        const text = textIn(block.text, language);
        return (
          <View key={key} testID={`lesson-paragraph-${String(index)}`}>
            <ContentText language={text.language} style={[styles.paragraph, gap]}>
              {text.text}
            </ContentText>
            <SourceLine
              sources={block.sources}
              provisions={provisions}
              onOpen={onOpenProvision}
              testID={`lesson-sources-${String(index)}`}
            />
          </View>
        );
      }
      case 'picture':
        return (
          <View key={key} style={[card, styles.picture]} testID={`lesson-picture-${String(index)}`}>
            <ContentImage
              packageId={packageId}
              file={block.file}
              alt={textIn(block.alt, language)}
              style={[styles.image, { height: pictureHeight * fit }]}
            />
          </View>
        );
      case 'scene': {
        const alt = textIn(block.alt, language);
        return (
          <View
            key={key}
            style={[card, styles.scene, { gap: spacing.m * fit - spacing.xs * fit }]}
            testID={`lesson-scene-${String(index)}`}
          >
            <Icon icon={Clapperboard} colour={bookColours.ink} />
            <ContentText language={alt.language} style={styles.sceneText}>
              {alt.text}
            </ContentText>
          </View>
        );
      }
    }
  });
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  chapter: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  title: {
    fontSize: partSizes.lessonTitle,
    fontWeight: '600',
  },
  paragraph: {
    fontSize: partSizes.lesson,
  },
  card: {
    backgroundColor: bookColours.tint,
  },
  picture: {
    alignItems: 'center',
  },
  image: {
    maxWidth: '100%',
  },
  scene: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sceneText: {
    flex: 1,
  },
});
