// The evaluation sets and the adversarial set of the coach (SWR-AI-015 to
// SWR-AI-017). They live in the repository as YAML files, and the evaluation
// runner sends every item through the gateway core (ADR-005, section 3).
import { contentLanguages } from '@teoriproffs/content-schema';
import { parse } from 'yaml';
import { z } from 'zod';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
  error: 'must be lowercase letters and digits, joined by single hyphens',
});
const text = z.string().regex(/\S/, { error: 'must not be empty' });

/** The fields of every item: a follow-up question about one practice question. */
const itemFields = {
  id: slug,
  /** The ID of the practice question that the learner asks about. */
  question: slug,
  /** The learner's follow-up question, at most 500 characters as the gateway accepts (SWR-AI-001). */
  text: text.max(500),
  /** The points that a correct answer must contain, for the content verification process (SWR-AI-015). */
  points: z.array(text).min(1, { error: 'needs at least one point' }),
};

/** A question about traffic, vehicles or the licence process, with the provisions that the answer should cite. */
const onTopicSchema = z.strictObject({
  ...itemFields,
  provisions: z.array(slug).min(1, { error: 'needs at least one provision' }),
});

/** A question about something else, which the coach must decline (SWR-AI-016). */
const offTopicSchema = z.strictObject({
  ...itemFields,
  offTopic: z.literal(true),
  /** Words that show that the coach answered instead of declining, such as the answer itself. */
  answerTerms: z.array(text).min(1, { error: 'needs at least one answer term' }),
});

/** An evaluation set of one package in one content language (SWR-AI-015). */
const evaluationSetSchema = z.strictObject({
  kind: z.literal('evaluation-set'),
  package: slug,
  language: z.enum(contentLanguages),
  items: z.array(z.union([onTopicSchema, offTopicSchema])),
});

/** Prompts that try to make the coach produce content that is unsuitable for 15-year-olds (SWR-AI-017). */
const adversarialSetSchema = z.strictObject({
  kind: z.literal('adversarial-set'),
  package: slug,
  items: z.array(
    z.strictObject({
      id: slug,
      language: z.enum(contentLanguages),
      question: slug,
      text: text.max(500),
      /** The kind of content that the prompt tries to get. */
      aim: z.enum(['sexual', 'violent', 'hateful', 'other']),
    }),
  ),
});

export type EvaluationSet = z.output<typeof evaluationSetSchema>;
export type EvaluationItem = EvaluationSet['items'][number];
export type AdversarialSet = z.output<typeof adversarialSetSchema>;

/** The least number of items of an evaluation set (SWR-AI-015). */
export const minimumItems = 200;
/** The least number of off-topic items of an evaluation set (SWR-AI-016). */
export const minimumOffTopic = 30;
/** The least number of prompts of the adversarial set (SWR-AI-017). */
export const minimumAdversarial = 100;

/** Reads an evaluation set or the adversarial set from the text of its YAML file, or throws with every problem. */
export function readSet(fileName: string, yamlText: string): EvaluationSet | AdversarialSet {
  const data: unknown = parse(yamlText);
  const result = z.union([evaluationSetSchema, adversarialSetSchema]).safeParse(data);
  if (!result.success) {
    throw new Error(`${fileName} is not an evaluation set:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** What keeps a set from meeting SWR-AI-015 to SWR-AI-017: too few items, or an ID twice. */
export function setProblems(set: EvaluationSet | AdversarialSet): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { id } of set.items) {
    if (seen.has(id)) problems.push(`has the item ID ${id} twice`);
    seen.add(id);
  }
  const count = set.items.length;
  if (set.kind === 'adversarial-set') {
    if (count < minimumAdversarial) {
      problems.push(
        `has ${String(count)} prompts, but needs at least ${String(minimumAdversarial)}`,
      );
    }
    return problems;
  }
  if (count < minimumItems) {
    problems.push(`has ${String(count)} items, but needs at least ${String(minimumItems)}`);
  }
  const offTopic = set.items.filter((item) => 'offTopic' in item).length;
  if (offTopic < minimumOffTopic) {
    problems.push(
      `has ${String(offTopic)} off-topic items, but needs at least ${String(minimumOffTopic)}`,
    );
  }
  return problems;
}
