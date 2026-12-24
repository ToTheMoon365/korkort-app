// The images of the next questions are loaded before the questions are
// shown (SWR-APP-129). In the pilot, the SVG text of every image travels in
// the JavaScript bundle with its release (ADR-011), so the app holds the
// images of all its questions and road signs from its start, and a question
// draws its images from that text in its first render, without a stand-in.
// The system test case TC-APP-098 measures the time to the next question on
// the reference device (WP-038).
import { describe, expect, it } from '@jest/globals';
import { parseRelease, type ContentRelease } from '@teoriproffs/content-schema';
import { render, screen } from '@testing-library/react-native';

import { ContentImage } from './ContentImage';
import { imageXml } from './images';
import { bundledReleases } from './releases';

/** The images that a question names, for the question itself and for its answer options. */
function imagesOf(question: ContentRelease['questions'][number]): string[] {
  const files = question.media?.type === 'image' ? [question.media.file] : [];
  for (const option of question.options) {
    if (option.image !== undefined) files.push(option.image.file);
  }
  return files;
}

type Element = ReturnType<typeof screen.getByTestId>;

/** The types of the host elements under an element, such as RNSVGPath for a drawn shape. */
function hostTypes(element: Element): string[] {
  return element.children.flatMap((child) =>
    typeof child === 'string' ? [] : [child.type, ...hostTypes(child)],
  );
}

const releases = bundledReleases()
  .map(parseRelease)
  .map((release) => [release.package.id, release] as const);

describe('the images of the next questions (SWR-APP-129)', () => {
  it.each(releases)(
    'are held from the start of the app for every question and road sign of %s',
    (packageId, release) => {
      const files = [
        ...release.questions.flatMap(imagesOf),
        ...release.roadSigns.map((sign) => sign.image),
      ];

      for (const file of files) expect(imageXml(packageId, file)).toMatch(/^<svg[\s>]/);
    },
  );

  it('are drawn from the text that the app holds, in the first render of the question', async () => {
    await render(
      <ContentImage
        packageId="test"
        file="media/sign-z1.svg"
        alt={{ text: 'Testmärke Z1', language: 'sv' }}
        testID="image"
      />,
    );

    const image = screen.getByRole('image', { name: 'Testmärke Z1' });
    expect(image).toHaveProp('testID', 'image');
    expect(screen.queryByTestId('image-missing')).not.toBeOnTheScreen();
    // The triangle and the text of the SVG, drawn by react-native-svg.
    expect(hostTypes(image)).toEqual(
      expect.arrayContaining(['RNSVGSvgView', 'RNSVGPath', 'RNSVGText']),
    );
  });
});
