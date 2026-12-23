// One window at a time (D-188). A sheet, a dialog and a question at the start
// each open in a window over the app, and an iPhone shows only one of them: a
// second one that opens meanwhile never comes, and the app does not know it.
// What the learner opens meets no other window, because a window covers the
// app. What comes by itself, such as the popup of an exam that the learner
// left, waits for its turn here.
import { useEffect, useRef, useState } from 'react';

/** How long no window has shown when one comes by itself, so that the one before it has gone out, in ms. */
const restMs = 500;

/** How long a window that came by itself takes no tap, because one in its first moment was meant for the page under it, in ms. */
export const calmMs = 500;

/** A window that waits for its turn. */
interface Waiting {
  open: () => void;
  /** How long no window has shown when it comes, in ms. */
  rest: number;
}

/** The windows that show now. */
const showing = new Set<object>();
let waiting: readonly Waiting[] = [];
let rest: ReturnType<typeof setTimeout> | undefined;

/** Gives the next window its turn, once no window has shown for a while. */
function settle(): void {
  clearTimeout(rest);
  const [next] = waiting;
  if (next === undefined) return;
  rest = setTimeout(() => {
    // A window that the learner opened meanwhile comes first, and settles again when it goes.
    if (showing.size > 0) return;
    // The next one has gone, so the one after it takes its own time.
    if (waiting[0] !== next) {
      settle();
      return;
    }
    waiting = waiting.slice(1);
    showing.add(next);
    next.open();
  }, next.rest);
}

function gone(window: object): void {
  if (showing.delete(window)) settle();
}

/** Whether a window shows now, or goes out, so that another one must wait for its turn. */
export function windowShows(): boolean {
  return showing.size > 0;
}

/** Says that a window which the learner opened shows, so that none comes over it by itself. */
export function useOpenWindow(open: boolean): void {
  useEffect(() => {
    if (!open) return undefined;
    const window = {};
    showing.add(window);
    return () => {
      gone(window);
    };
  }, [open]);
}

/**
 * Whether a window that comes by itself may show now: from its turn until it
 * no longer wants to.
 *
 * @param options.first Whether it goes before the others that wait, as when time runs.
 * @param options.rest How long no window has shown when it comes, in ms.
 */
export function useWindowTurn(
  wants: boolean,
  { first = false, rest: ownRest = restMs }: { first?: boolean; rest?: number } = {},
): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!wants) return undefined;
    const window: Waiting = {
      open: () => {
        setOpen(true);
      },
      rest: ownRest,
    };
    waiting = first ? [window, ...waiting] : [...waiting, window];
    settle();
    return () => {
      waiting = waiting.filter((other) => other !== window);
      setOpen(false);
      gone(window);
    };
  }, [wants, first, ownRest]);
  return wants && open;
}

/**
 * Whether a window that came by itself takes a tap yet, which it does not in
 * its first moment.
 *
 * @param says What the window says, when it can change while it shows. The moment then starts again.
 */
export function useCalm(shown: boolean, says?: string): () => boolean {
  const ready = useRef(false);
  useEffect(() => {
    if (!shown) return undefined;
    const timer = setTimeout(() => {
      ready.current = true;
    }, calmMs);
    return () => {
      clearTimeout(timer);
      ready.current = false;
    };
  }, [shown, says]);
  return () => ready.current;
}
