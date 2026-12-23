// The exams whose page is open: an exam in progress (S12), also under the
// picture of a question, and the result of an exam (S14). The app says
// something about an exam that the learner left only while its page is not
// open (D-188).
import { useEffect, useSyncExternalStore } from 'react';

const open = new Set<{ examId: string }>();
const listeners = new Set<() => void>();

function changed(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether a page of the exam is open now. */
export function examPageOpen(examId: string): boolean {
  return [...open].some((page) => page.examId === examId);
}

/** Says that the page of the exam is open, as long as it is there. */
export function useExamPage(examId: string): void {
  useEffect(() => {
    const page = { examId };
    open.add(page);
    changed();
    return () => {
      open.delete(page);
      changed();
    };
  }, [examId]);
}

/** Whether a page of the exam is open, renewed when one opens or goes. */
export function useExamPageOpen(examId: string | undefined): boolean {
  return useSyncExternalStore(subscribe, () => examId !== undefined && examPageOpen(examId));
}
