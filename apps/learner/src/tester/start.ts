// What a development build does for its tester before anything else
// (app/_layout.tsx). No release contains this file (SWR-APP-335).
import { startClock } from './clock';
import { deleteReplacedStores } from './jump';

/** Takes the day that the tester has given the app, and deletes the stores that their jumps have replaced. */
export function startTester(): void {
  startClock();
  void deleteReplacedStores();
}
