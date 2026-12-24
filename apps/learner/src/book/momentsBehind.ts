// The moments behind the learner's mistakes, whose lessons say the rule: under
// the result of an exam (S14, SWR-APP-253) and in the sheet of a test area on
// Framsteg (S48, SWR-APP-290).
import type { LocalizedText } from '@teoriproffs/content-schema';
import {
  latestChecks,
  momentsWithLessons,
  publishedMoments,
  type Database,
} from '@teoriproffs/local-store';

import type { Access } from '../access/access';

import { bookOf, type BookMoment } from './book';

/** A moment with the number of its questions that the learner missed. */
export interface MissedMoment {
  item: BookMoment;
  missed: number;
}

/**
 * The moments behind the missed questions: those whose knowledge points the
 * questions are about, with the number of missed questions, the most first
 * and then in the order of the plan.
 *
 * @param missed The questions that the learner missed, with the knowledge point of each.
 */
export function momentsBehind<
  Item extends { moment: { plan: number; knowledgePoints: readonly string[] } },
>(
  missed: readonly { knowledgePoint: string }[],
  items: readonly Item[],
): { item: Item; missed: number }[] {
  return items
    .map((item) => ({
      item,
      missed: missed.filter(({ knowledgePoint }) =>
        item.moment.knowledgePoints.includes(knowledgePoint),
      ).length,
    }))
    .filter((behind) => behind.missed > 0)
    .sort((a, b) =>
      a.missed === b.missed ? a.item.moment.plan - b.item.moment.plan : b.missed - a.missed,
    );
}

/** The same from the book on the device, whose moments with a lesson are where the way from a mistake leads. */
export function readMomentsBehind(
  db: Database,
  packageId: string,
  testAreas: readonly { id: string; name: LocalizedText }[],
  access: Access,
  missed: readonly { knowledgePoint: string }[],
): MissedMoment[] {
  const book = bookOf({
    testAreas,
    moments: publishedMoments(db, packageId),
    withLessons: momentsWithLessons(db, packageId),
    checks: latestChecks(db, packageId),
    access,
  });
  const items = book.chapters
    .flatMap((chapter) => chapter.moments)
    .filter((item) => item.hasLesson);
  return momentsBehind(missed, items);
}
