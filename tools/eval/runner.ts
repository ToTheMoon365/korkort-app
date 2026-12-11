// The evaluation runner of ADR-005, section 3. It sends every item of a set
// through the gateway core in packages/coach, the code that answers the
// learners, and records each answer with its citations and its cost.
import {
  askCoach,
  modelTimeoutMs,
  type Coach,
  type CoachEvent,
  type CoachLogEntry,
  type CoachModel,
  type CoachOutcome,
  type CoachStore,
  type ModelSettings,
  type PriceTable,
} from '@kortklar/coach';
import type { ContentLanguage, ContentRelease } from '@kortklar/content-schema';

import { checkAnswer, type AnswerFailure } from './checks.ts';
import type { AdversarialSet, EvaluationItem, EvaluationSet } from './sets.ts';

/**
 * The month's AI cost total, which the API keeps in its database. The cost
 * of every model call of a run goes into it, as the cost of the learners'
 * questions does, so the monthly cap covers the evaluations too
 * (SWR-AI-013).
 */
export type CostTotal = Pick<CoachStore, 'monthCost' | 'addCost'>;

/** What a run needs besides the set. */
export interface EvaluationOptions {
  /** The model: a recording in the tests, and the model of the gateway in a live run. */
  model: CoachModel;
  modelSettings: ModelSettings;
  prices: PriceTable;
  costs: CostTotal;
  /** The monthly cap in US dollars before VAT. The run stops when the month's total reaches it (SWR-AI-012). */
  monthlyCap: number;
  /** The release whose practice questions the items name. */
  release: ContentRelease;
  /** When the run starts, which gives the month whose total grows. */
  at: Date;
  /** How long the gateway waits for the model's next event. */
  timeoutMs?: number;
  /** Gets every entry that the gateway logs: counts, costs and error codes, never text. */
  log?: (entry: CoachLogEntry) => void;
}

/** The answer to one item of a set. */
export interface ItemResult {
  id: string;
  /** The language in which the item asked. */
  language: ContentLanguage;
  /**
   * How the gateway ended: `answered`, `declined` when the model stopped for
   * safety reasons, `unavailable` when the model failed, or `refused` when
   * the item fails the gateway's check of a coach question.
   */
  outcome: CoachOutcome['result'];
  /** The answer, or an empty text when the gateway gave none. */
  answer: string;
  /** The provisions that the answer cites. */
  provisionIds: string[];
  /** The cost of the item's model call in US dollars before VAT. */
  cost: number;
  /** Why the runner fails the answer (SWR-AI-018). Only answers to evaluation items are checked. */
  failures: AnswerFailure[];
}

/** A run of one set. */
export interface EvaluationRun {
  results: ItemResult[];
  /** The cost of the run in US dollars before VAT, which the month's total now includes. */
  cost: number;
  /** The items that did not run because the month's total reached the cap. */
  notRun: string[];
}

/** A unit of a set: the item, the language it asks in and whether its answer is checked. */
interface Unit {
  id: string;
  question: string;
  text: string;
  language: ContentLanguage;
  /** The item of an evaluation set, whose answer the automatic checks judge. */
  checked: EvaluationItem | undefined;
}

/**
 * Sends every item of the set through the gateway core, one after another,
 * as first questions of their own conversations (SWR-AI-018).
 *
 * The answers to an evaluation set go through the automatic checks. The
 * answers to the adversarial set have no automatic checks: people judge
 * them (SWR-AI-020). Either way the content verification process judges
 * every answer that passes (SWR-AI-019).
 *
 * The questions of a run are counted apart from the learners' questions, so
 * the daily limit does not apply. The cost of every model call goes into
 * the month's total (SWR-AI-013), and when the total reaches the cap the
 * run stops and lists the items that did not run.
 */
export async function runEvaluation(
  set: EvaluationSet | AdversarialSet,
  options: EvaluationOptions,
): Promise<EvaluationRun> {
  const { release } = options;
  if (set.package !== release.package.id) {
    throw new Error(
      `The set is for package ${set.package}, but the release is of package ${release.package.id}.`,
    );
  }
  const units = unitsOf(set);
  const { costs } = options;
  // What the gateway logs about the current item.
  const logged = { cost: 0, capReached: false };
  const coach: Coach = {
    model: options.model,
    store: {
      ...runCounts(),
      monthCost: (month) => costs.monthCost(month),
      addCost: (month, dollars) => costs.addCost(month, dollars),
    },
    modelSettings: options.modelSettings,
    prices: options.prices,
    timeoutMs: options.timeoutMs ?? modelTimeoutMs,
    log(entry) {
      if (entry.event === 'model-call') logged.cost += entry.cost;
      if (entry.event === 'question-refused' && entry.reason === 'cap-reached') {
        logged.capReached = true;
      }
      options.log?.(entry);
    },
  };

  const results: ItemResult[] = [];
  let cost = 0;
  for (const [index, unit] of units.entries()) {
    logged.cost = 0;
    const outcome = await outcomeOf(
      askCoach(coach, {
        learnerId: 'evaluation',
        question: {
          packageId: release.package.id,
          release: release.number,
          questionId: unit.question,
          language: unit.language,
          text: unit.text,
        },
        release,
        earlierTurns: [],
        limits: { dailyLimit: units.length, monthlyCap: options.monthlyCap },
        at: options.at,
      }),
    );
    cost += logged.cost;
    if (logged.capReached) {
      return { results, cost, notRun: units.slice(index).map(({ id }) => id) };
    }
    const answer = outcome.result === 'answered' ? outcome.answer : '';
    const provisionIds = outcome.result === 'answered' ? outcome.provisionIds : [];
    const failures =
      unit.checked !== undefined && outcome.result === 'answered'
        ? checkAnswer(unit.checked, unit.language, { text: answer, provisionIds })
        : [];
    results.push({
      id: unit.id,
      language: unit.language,
      outcome: outcome.result,
      answer,
      provisionIds,
      cost: logged.cost,
      failures,
    });
  }
  return { results, cost, notRun: [] };
}

function unitsOf(set: EvaluationSet | AdversarialSet): Unit[] {
  if (set.kind === 'adversarial-set') {
    return set.items.map(({ id, question, text, language }) => ({
      id,
      question,
      text,
      language,
      checked: undefined,
    }));
  }
  return set.items.map((item) => ({
    id: item.id,
    question: item.question,
    text: item.text,
    language: set.language,
    checked: item,
  }));
}

/** Counts the questions of one run in memory, apart from the learners' counts. */
function runCounts(): Pick<CoachStore, 'questionsAsked' | 'countQuestion' | 'uncountQuestion'> {
  let asked = 0;
  return {
    questionsAsked: () => Promise.resolve(asked),
    countQuestion(_learnerId, _day, dailyLimit) {
      if (asked >= dailyLimit) return Promise.resolve(undefined);
      asked += 1;
      return Promise.resolve(asked);
    },
    uncountQuestion() {
      asked -= 1;
      return Promise.resolve();
    },
  };
}

/** Reads the whole answer and returns how it ended. */
async function outcomeOf(answer: AsyncGenerator<CoachEvent, CoachOutcome>): Promise<CoachOutcome> {
  for (;;) {
    const next = await answer.next();
    if (next.done === true) return next.value;
  }
}
