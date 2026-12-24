// What the app and the gateway send each other. The app validates the events
// that it reads with the same schema.
import { contentLanguages } from '@teoriproffs/content-schema';
import { z } from 'zod';

/** A coach question as the app sends it (SWR-AI-001). */
export const coachQuestionSchema = z.strictObject({
  /** The ID of the package that the practice question belongs to. */
  packageId: z.string().min(1),
  /** The number of the content release that the app has installed. */
  release: z.int().min(1),
  /** The practice question that the learner asks about. */
  questionId: z.string().min(1),
  /** The content language of the question, in which the coach answers (SWR-AI-004). */
  language: z.enum(contentLanguages),
  /** The learner's own question. */
  text: z.string(),
});

export type CoachQuestion = z.output<typeof coachQuestionSchema>;

/** Why the gateway gives no answer. */
export const coachErrors = [
  /** The question failed the check of SWR-AI-001. */
  'invalid-question',
  /** The learner has asked the daily number of questions (SWR-AI-009). */
  'daily-limit',
  /** The model did not answer, or the monthly cap is reached (SWR-AI-008). */
  'unavailable',
  /** The model stopped its answer for safety reasons. The app drops the text it has shown. */
  'declined',
] as const;

export type CoachError = (typeof coachErrors)[number];

const questionsLeft = z.int().min(0);

/**
 * The events of one answer (SWR-AI-006). An answer is a run of `text` and
 * `source` events that ends with `end`, or with `error` if it fails. A
 * refusal is a single `error` event. `end` and `error` carry the number of
 * questions that the learner has left today (SWR-AI-010).
 */
export const coachEventSchema = z.discriminatedUnion('type', [
  /** The next piece of the answer text. */
  z.strictObject({ type: z.literal('text'), text: z.string().min(1) }),
  /** A provision that the answer cites, sent once per answer (SWR-AI-003). */
  z.strictObject({ type: z.literal('source'), provisionId: z.string().min(1) }),
  z.strictObject({ type: z.literal('end'), questionsLeft }),
  z.strictObject({ type: z.literal('error'), error: z.enum(coachErrors), questionsLeft }),
]);

export type CoachEvent = z.output<typeof coachEventSchema>;
