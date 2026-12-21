// A lesson in the tests: Jest lays nothing out, so a test tells the lesson's
// page how tall it is and how far the learner has scrolled, as a phone does.
import { fireEvent, screen } from 'expo-router/testing-library';

/** The height of the page in the tests, and of a lesson longer than the page. */
const page = { view: 600, content: 1600 };

/**
 * Lays the lesson on the screen out as `content` dp of text in a page of
 * `view` dp, and scrolls it to `offset`, so that its check opens at the end
 * (SWR-APP-185).
 */
export async function scrollLesson(
  offset: number,
  { view, content }: { view: number; content: number } = page,
): Promise<void> {
  const scroll = screen.getByTestId('lesson-scroll');
  await fireEvent(scroll, 'layout', { nativeEvent: { layout: { width: 390, height: view } } });
  await fireEvent(scroll, 'contentSizeChange', 390, content);
  await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: offset } } });
}

/** Scrolls the lesson on the screen to its end, which opens its check. */
export async function readLessonToEnd(): Promise<void> {
  await scrollLesson(page.content - page.view);
}
