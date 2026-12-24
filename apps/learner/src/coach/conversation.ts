// The learner's questions to the coach during one visit to the coach screen,
// with the answers as far as they have arrived (UXS S17).
import type { CoachError } from '@teoriproffs/coach/protocol';
import type { CoachExchange } from '@teoriproffs/local-store';

import type { CoachFailure, CoachUpdate } from './client';

/**
 * A question of the learner and the coach's answer to it, as far as it has
 * arrived, which the history on the device keeps once it is whole
 * (SWR-APP-233).
 */
export type Exchange = CoachExchange;

/** Why the last question got no answer. */
export type CoachProblem = CoachError | CoachFailure;

export interface Conversation {
  /** The answered questions, from the history and this visit, oldest first. */
  answered: Exchange[];
  /** The question whose answer is on its way, with the part that has arrived. */
  asking: Exchange | undefined;
  /** Why the last question got no answer, if it got none. */
  problem: CoachProblem | undefined;
  /** The questions that the learner has left today, once the gateway has said (SWR-APP-041). */
  questionsLeft: number | undefined;
}

export const newConversation: Conversation = {
  answered: [],
  asking: undefined,
  problem: undefined,
  questionsLeft: undefined,
};

export type ConversationAction =
  | {
      type: 'ask';
      question: string;
      /** Whether the test coach answers (D-177). */
      preview: boolean;
      /** When the learner asked, in milliseconds since 1970. */
      askedAt: number;
    }
  | CoachUpdate;

/**
 * The conversation after an action: the learner asks, a part of the answer
 * or a cited provision arrives, the answer ends, or it fails. A failed
 * answer is dropped with the text that has arrived, as the gateway asks
 * when it declines (packages/coach/src/protocol.ts).
 */
export function converse(state: Conversation, action: ConversationAction): Conversation {
  const { asking } = state;
  switch (action.type) {
    case 'ask':
      return {
        ...state,
        asking: {
          question: action.question,
          answer: '',
          sources: [],
          preview: action.preview,
          askedAt: action.askedAt,
        },
        problem: undefined,
      };
    case 'text':
      if (asking === undefined) return state;
      return { ...state, asking: { ...asking, answer: asking.answer + action.text } };
    case 'source':
      if (asking === undefined || asking.sources.includes(action.provisionId)) return state;
      return { ...state, asking: { ...asking, sources: [...asking.sources, action.provisionId] } };
    case 'end':
      return {
        ...state,
        answered: asking === undefined ? state.answered : [...state.answered, asking],
        asking: undefined,
        questionsLeft: action.questionsLeft,
      };
    case 'error':
      return {
        ...state,
        asking: undefined,
        problem: action.error,
        questionsLeft: action.questionsLeft,
      };
    case 'failure':
      return { ...state, asking: undefined, problem: action.failure };
  }
}
