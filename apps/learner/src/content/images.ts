/** The SVG text of each image of a release, by its path in the package folder, such as `media/sign-z1.svg`. */
export type ReleaseImages = Readonly<Record<string, string>>;

/** A file that `pnpm content:dev-release` writes next to a release (ADR-011). */
interface ImagesFile {
  package: string;
  images: Record<string, string>;
}

/**
 * The images of the releases that this build carries, by package ID
 * (ADR-011). In the pilot, every image is an SVG, which the app draws from
 * its text. As with the releases themselves (`bundledReleases`), a
 * production build carries none yet, and the development build carries the
 * images of the preview of the car B drafts and of the test package. Metro
 * removes the branch from a production build.
 */
export function bundledImages(): Readonly<Record<string, ReleaseImages>> {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the images into every build, while Metro drops a require in a __DEV__ branch from a production build */
    const files = [
      require('../dev/preview-images.json'),
      require('../dev/test-images.json'),
    ] as ImagesFile[];
    /* eslint-enable @typescript-eslint/no-require-imports */
    return Object.fromEntries(files.map((file) => [file.package, file.images]));
  }
  return {};
}

/** The SVG text of an image of a package, or undefined when the build does not carry it. */
export function imageXml(packageId: string, file: string): string | undefined {
  return bundledImages()[packageId]?.[file];
}

/**
 * The width divided by the height of an SVG, from its `viewBox`, so that the
 * app gives the image the right height for the width it has. A square when
 * the SVG has no usable `viewBox`; the content build refuses such an SVG.
 */
export function aspectRatioOf(svg: string): number {
  const match =
    /<svg[^>]*\sviewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg);
  const width = Number(match?.[1]);
  const height = Number(match?.[2]);
  return width > 0 && height > 0 ? width / height : 1;
}
