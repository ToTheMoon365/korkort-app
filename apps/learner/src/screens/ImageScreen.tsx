import { storedQuestion } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { BookBar } from '../book/BookBar';
import { ContentImage } from '../content/ContentImage';
import { aspectRatioOf, imageXml } from '../content/images';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { textIn, type ShownText } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import {
  clampShift,
  clampZoom,
  doubleTapZoom,
  maxZoom,
  minZoom,
  shiftAfterZoom,
  shiftToCentre,
  zoomPercent,
  zoomStep,
} from '../practice/zoom';
import { useStore } from '../store/StoreProvider';

/** The black behind the picture, as the flow of practice draws it (practice-flow.png). */
const black = '#0f141a';
/** The light texts and marks on the black. */
const light = 'rgba(255, 255, 255, 0.72)';

/**
 * The image of a question in full screen on black (UXS S09, D-175), where
 * the learner zooms it to four times its size and moves it (SWR-APP-004):
 * the round close button at the top, the picture as large as the screen
 * allows, a hint on how to zoom, and a dark pill with the buttons that zoom
 * out and in and the size between them (SWR-APP-223). The question comes
 * from the route: `/image?package=…&question=…`.
 */
export function ImageScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { language, direction } = useLanguage();
  const params = useLocalSearchParams<{ package?: string; question?: string }>();
  const db = useStore();
  const question =
    params.package === undefined || params.question === undefined
      ? undefined
      : storedQuestion(db, params.package, params.question);
  const media = question?.media?.type === 'image' ? question.media : undefined;

  if (question === undefined || media === undefined) {
    return <MessageScreen message={t('image.missing')} back={t('image.close')} />;
  }
  return (
    <View style={[styles.screen, { direction }]} testID="image">
      <StatusBar style="light" />
      <BookBar
        kind="close"
        tone="dark"
        scrolled={false}
        label={t('image.close')}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
      <ZoomableImage
        packageId={question.package}
        file={media.file}
        alt={media.alt === undefined ? undefined : textIn(media.alt, language)}
      />
    </View>
  );
}

interface ZoomableImageProps {
  packageId: string;
  file: string;
  alt: ShownText | undefined;
}

/**
 * The image in a view that fills the rest of the screen. Two fingers zoom it
 * around the point between them, and one finger moves it. With one pointer
 * and no dragging, the buttons zoom it, a tap moves the tapped point to the
 * middle, and a double tap zooms in on a point or back out (WCAG 2.2, success
 * criteria 2.5.1 and 2.5.7).
 */
function ZoomableImage({ packageId, file, alt }: ZoomableImageProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const insets = useSafeAreaInsets();
  const xml = imageXml(packageId, file);
  const ratio = xml === undefined ? 1 : aspectRatioOf(xml);
  const [view, setView] = useState({ width: 0, height: 0 });
  const [percent, setPercent] = useState(zoomPercent(minZoom));
  // The image's size at scale 1: as large as fits the view.
  const width = Math.min(view.width, view.height * ratio);
  const height = width / ratio;

  const scale = useSharedValue(minZoom);
  const shiftX = useSharedValue(0);
  const shiftY = useSharedValue(0);
  const startScale = useSharedValue(minZoom);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  function zoomTo(to: number, focusX: number, focusY: number, animated: boolean) {
    'worklet';
    const x = shiftAfterZoom(shiftX.value, focusX, scale.value, to, view.width, width);
    const y = shiftAfterZoom(shiftY.value, focusY, scale.value, to, view.height, height);
    scale.value = animated ? withTiming(to) : to;
    shiftX.value = animated ? withTiming(x) : x;
    shiftY.value = animated ? withTiming(y) : y;
    scheduleOnRN(setPercent, zoomPercent(to));
  }

  function remember() {
    'worklet';
    startScale.value = scale.value;
    startX.value = shiftX.value;
    startY.value = shiftY.value;
  }

  const pinch = usePinchGesture({
    onBegin: remember,
    onUpdate: (event) => {
      'worklet';
      const to = clampZoom(startScale.value * event.scale);
      const focusX = event.focalX - view.width / 2;
      const focusY = event.focalY - view.height / 2;
      shiftX.value = shiftAfterZoom(startX.value, focusX, startScale.value, to, view.width, width);
      shiftY.value = shiftAfterZoom(
        startY.value,
        focusY,
        startScale.value,
        to,
        view.height,
        height,
      );
      scale.value = to;
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(setPercent, zoomPercent(scale.value));
    },
  });
  const pan = usePanGesture({
    maxPointers: 1,
    onBegin: remember,
    onUpdate: (event) => {
      'worklet';
      shiftX.value = clampShift(startX.value + event.translationX, view.width, width, scale.value);
      shiftY.value = clampShift(
        startY.value + event.translationY,
        view.height,
        height,
        scale.value,
      );
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet';
      if (scale.value > minZoom) zoomTo(minZoom, 0, 0, true);
      else zoomTo(doubleTapZoom, event.x - view.width / 2, event.y - view.height / 2, true);
    },
  });
  const tap = useTapGesture({
    onActivate: (event) => {
      'worklet';
      const x = shiftToCentre(
        shiftX.value,
        event.x - view.width / 2,
        view.width,
        width,
        scale.value,
      );
      const y = shiftToCentre(
        shiftY.value,
        event.y - view.height / 2,
        view.height,
        height,
        scale.value,
      );
      shiftX.value = withTiming(x);
      shiftY.value = withTiming(y);
    },
  });
  const taps = useExclusiveGestures(doubleTap, tap);
  const gestures = useSimultaneousGestures(pinch, pan, taps);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shiftX.value }, { translateY: shiftY.value }, { scale: scale.value }],
  }));

  /** A zoom button's change, which keeps the middle of the view still. It runs on the JavaScript thread. */
  function zoomBy(step: number) {
    const from = scale.get();
    const to = clampZoom(from + step);
    shiftX.set(withTiming(shiftAfterZoom(shiftX.get(), 0, from, to, view.width, width)));
    shiftY.set(withTiming(shiftAfterZoom(shiftY.get(), 0, from, to, view.height, height)));
    scale.set(withTiming(to));
    setPercent(zoomPercent(to));
  }

  return (
    <View style={styles.area}>
      <GestureDetector gesture={gestures}>
        <View
          style={styles.stage}
          onLayout={(event: LayoutChangeEvent) => {
            const { width: w, height: h } = event.nativeEvent.layout;
            setView({ width: w, height: h });
          }}
          testID="image-stage"
        >
          <Animated.View style={[{ width, height }, imageStyle]}>
            <ContentImage packageId={packageId} file={file} alt={alt} testID="zoomed-image" />
          </Animated.View>
        </View>
      </GestureDetector>
      <View style={[styles.foot, { paddingBottom: insets.bottom + 40 * fit }]} testID="action-bar">
        <AppText
          style={[styles.hint, { marginTop: 20 * fit, marginHorizontal: 36 * fit }]}
          testID="zoom-hint"
        >
          {t('image.hint')}
        </AppText>
        <View
          style={[
            styles.controls,
            {
              marginTop: 32 * fit,
              minHeight: 52 * fit,
              borderRadius: 26 * fit,
              paddingHorizontal: 6 * fit,
              gap: 4 * fit,
            },
          ]}
          testID="zoom-controls"
        >
          <ZoomButton
            label={t('image.zoomOut')}
            icon={Minus}
            disabled={percent <= zoomPercent(minZoom)}
            onPress={() => {
              zoomBy(-zoomStep);
            }}
          />
          <AppText
            accessibilityLiveRegion="polite"
            style={[styles.level, { minWidth: 64 * fit }]}
            testID="zoom-level"
          >
            {t('image.zoomLevel', { percent })}
          </AppText>
          <ZoomButton
            label={t('image.zoomIn')}
            icon={Plus}
            disabled={percent >= zoomPercent(maxZoom)}
            onPress={() => {
              zoomBy(zoomStep);
            }}
          />
        </View>
      </View>
    </View>
  );
}

interface ZoomButtonProps {
  label: string;
  icon: typeof Plus;
  disabled: boolean;
  onPress: () => void;
}

/** A round button of the dark pill, 44 dp with 2 dp around it as a target of 48 dp, dimmed at the end of the zoom. */
function ZoomButton({ label, icon, disabled, onPress }: ZoomButtonProps) {
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={2 * fit}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { width: 44 * fit, height: 44 * fit, borderRadius: 22 * fit },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon icon={icon} colour={colours.surface} size={22} strokeWidth={2.2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: black,
  },
  area: {
    flex: 1,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  foot: {
    alignItems: 'center',
  },
  hint: {
    color: light,
    fontSize: 14,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
  },
  level: {
    color: colours.surface,
    fontWeight: '600',
    textAlign: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  disabled: {
    opacity: 0.35,
  },
});
