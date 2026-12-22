// The parts that open the coach and its conversations, whose tag and colours
// they take (D-175, D-180).

/** Practice opens the coach from an answer, the exam from its review, and all three AI-coachen (S45). */
export type CoachPart = 'practice' | 'exam' | 'signs';

/** The names of the parts in their tags. */
export const coachPartNames = {
  practice: 'home.parts.practice',
  exam: 'home.parts.exam',
  signs: 'home.parts.signs',
} as const satisfies Record<CoachPart, string>;

/** The part that a route's parameter names, and practice when it names none of them. */
export function coachPartOf(param: string | undefined): CoachPart {
  return param === 'exam' || param === 'signs' ? param : 'practice';
}
