import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * One state of the screen gallery of the development build (WP-051), such
 * as /dev/welcome. A production build holds no gallery, and the route leads
 * to the home screen.
 */
export default function GalleryStateRoute() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  if (__DEV__) {
    /* eslint-disable @typescript-eslint/no-require-imports -- an import would put the gallery into every build, while Metro drops a require in a __DEV__ branch from a production build */
    const { GalleryState } =
      require('../../src/dev/Gallery') as typeof import('../../src/dev/Gallery');
    /* eslint-enable @typescript-eslint/no-require-imports */
    return <GalleryState id={state} />;
  }
  return <Redirect href="/" />;
}
