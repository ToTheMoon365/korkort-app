import { Redirect } from 'expo-router';

/**
 * The screen gallery of the development build (WP-051). Metro drops the
 * require in the __DEV__ branch, and with it the gallery, from a production
 * build, where the route leads to the home screen.
 */
export default function GalleryRoute() {
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the gallery into every build, while Metro drops a require in a __DEV__ branch from a production build */
    const { GalleryList } =
      require('../../src/dev/Gallery') as typeof import('../../src/dev/Gallery');
    /* eslint-enable @typescript-eslint/no-require-imports */
    return <GalleryList />;
  }
  return <Redirect href="/" />;
}
