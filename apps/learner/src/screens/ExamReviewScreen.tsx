import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { colours } from '../design/tokens';
import { CorrectedSheet } from '../exam/CorrectedSheet';
import { useLevelMove, useReadyOverview } from '../exam/levels';
import { readReview, type ExamReview, type ReviewItem } from '../exam/review';
import { ReviewQuestion } from '../exam/ReviewQuestion';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * S15 The review of a submitted exam (SWR-APP-021, SWR-APP-254, D-184). Fel
 * svar on the result goes through the missed questions, as a step of Din plan
 * goes through those that it practises (SWR-APP-208): the parameter `only`
 * names them. Without it, the exam opens as its corrected answer sheet, from
 * which the learner opens any question.
 */
export function ExamReviewScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const { id, only } = useLocalSearchParams<{ id: string; only?: string }>();
  const [review] = useState(() => (typeof id === 'string' ? readReview(db, id) : undefined));
  if (review === undefined) return <MessageScreen message={t('exam.notFound')} />;
  const named = new Set(typeof only === 'string' ? only.split(',') : []);
  return (
    <Fit>
      <Review review={review} named={review.items.filter((item) => named.has(item.id))} />
    </Fit>
  );
}

/**
 * A level of the review: the corrected answer sheet, with the place of the
 * question that the learner came from, or questions to go through, of which
 * the learner stands at one.
 */
type Level =
  | { kind: 'sheet'; from: number | undefined }
  | { kind: 'questions'; items: readonly ReviewItem[]; whole: boolean; at: number };

/** The place in the exam, counted from 0, of the question that a level shows. */
function placeOf(level: Level): number | undefined {
  if (level.kind === 'sheet') return level.from;
  const number = level.items[level.at]?.number;
  return number === undefined ? undefined : number - 1;
}

function Review({ review, named }: { review: ExamReview; named: readonly ReviewItem[] }) {
  const router = useRouter();
  const { direction } = useLanguage();
  const [activityId] = useState(newActivityId);
  useStudyActivity({ package: review.package, activity: 'review', id: activityId });
  // Each level opens beside the one before it, and Back goes one level up: from
  // a question to the overview that it opened from, and out from the first.
  const [levels, setLevels] = useState<readonly Level[]>(() => [
    named.length === 0
      ? { kind: 'sheet', from: undefined }
      : { kind: 'questions', items: named, whole: false, at: 0 },
  ]);
  // The level that the learner just left, until it has moved away.
  const [leaving, setLeaving] = useState<Level>();
  const [arrived] = useState(() => () => {
    setLeaving(undefined);
  });
  const move = useLevelMove(levels.length - 1, arrived);
  const top = levels.at(-1);
  const under = levels.at(-2);
  // From a question the overview is one tap away, so it stands ready out of
  // sight, and follows the question when nothing else is going on.
  const ready = useReadyOverview();
  const from = useDeferredValue(top === undefined ? undefined : placeOf(top));
  const beside: Level | undefined =
    leaving ??
    (ready && top?.kind === 'questions' && under?.kind !== 'sheet'
      ? { kind: 'sheet', from }
      : undefined);
  usePreventRemove(under !== undefined, up);

  function up() {
    if (top === undefined || under === undefined) {
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: '/exam/result', params: { id: review.examId } });
      return;
    }
    setLeaving(top);
    // The overview shows which question the learner comes back from.
    setLevels([
      ...levels.slice(0, -2),
      under.kind === 'sheet' ? { ...under, from: placeOf(top) } : under,
    ]);
  }

  function open(level: Level) {
    setLeaving(undefined);
    setLevels([...levels, level]);
  }

  return (
    <View style={[styles.screen, { direction }]} testID="exam-review">
      {[...levels, ...(beside === undefined ? [] : [beside])].map((level, depth) => {
        const shown = depth === levels.length - 1;
        const place = { move, depth, shown };
        return (
          <View
            key={depth}
            // Screen readers skip the levels beside the one that shows.
            accessibilityElementsHidden={!shown}
            importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
            style={[
              styles.level,
              !shown && styles.untouched,
              // The overview that stands ready.
              depth === levels.length && leaving === undefined && styles.waiting,
            ]}
          >
            {level.kind === 'sheet' ? (
              <CorrectedSheet
                place={place}
                review={review}
                current={level.from}
                onOpen={(at) => {
                  open({ kind: 'questions', items: review.items, whole: true, at });
                }}
                onMissed={() => {
                  // From the missed questions themselves, the learner goes on where they were.
                  if (under?.kind === 'questions' && under.items.length === review.missed.length) {
                    up();
                  } else {
                    open({ kind: 'questions', items: review.missed, whole: false, at: 0 });
                  }
                }}
                onBack={up}
              />
            ) : (
              <ReviewQuestion
                place={place}
                review={review}
                items={level.items}
                whole={level.whole}
                at={level.at}
                onGo={(at) => {
                  setLevels([...levels.slice(0, depth), { ...level, at }]);
                }}
                onOverview={() => {
                  if (under?.kind === 'sheet') up();
                  else open({ kind: 'sheet', from: placeOf(level) });
                }}
                onBack={up}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  level: {
    ...StyleSheet.absoluteFill,
  },
  untouched: {
    pointerEvents: 'none',
  },
  waiting: {
    opacity: 0,
  },
});
