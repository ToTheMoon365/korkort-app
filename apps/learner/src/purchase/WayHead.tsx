// The drawing of the head of Hela vägen (C60, SWR-APP-304, D-204), as way.js
// in docs/06-ux/mockups/src/home draws it: the lower edge of the blue is the
// learner's own road. The car stands where the free version ends, at a closed
// barrier in its headlights, and the flag stands on the test day. The road
// goes as far as the access lasts: past the flag, or to an end before it,
// after which only its outline goes on. A purchase opens the barrier, turns
// the night to day and lets the car drive on (wayMotion.ts).
//
// It is a picture, which screen readers skip: the page says all of it in
// words. Where the interface reads from right to left, all of it is mirrored.
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { between, linesIn } from '../home/headField';
import { Car, sky } from '../home/PartDrawing';
import { pointOn, roadColours, type Curve } from '../home/road';

import { day, night, type WayLook } from './wayLook';
import { openingSteps, settle, smooth, stepOf } from './wayMotion';
import { fieldOver, placeAt, roadEnd, stretchPath, turnOn, wayMeasures } from './wayRoad';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** How the road goes to another end when the learner chooses another access period. */
const roadGoes = { duration: 520, easing: Easing.inOut(Easing.quad) } as const;

export interface WayDrawing {
  /** How light it is, from 0 at night to 1 by day. */
  light: SharedValue<number>;
  /** How far the road has opened, from 0, with the barrier closed, to 1. */
  opening: SharedValue<number>;
  /** How much of the way to the test day the access lasts, from 0 to 1. */
  share: number;
  /** Whether it is day for good, so that the night needs no drawing. */
  byDay: boolean;
}

interface WayHeadProps extends WayDrawing {
  curve: Curve;
  width: number;
  height: number;
  /** How far down the status bar moves what the sheets draw under one of 26 dp. */
  top: number;
  fit: number;
  mirrored: boolean;
}

/** The head's blue with its road, and what stands on it. */
export function WayHead({
  curve,
  width,
  height,
  top,
  fit,
  mirrored,
  light,
  opening,
  share,
  byDay,
}: WayHeadProps) {
  const car = placeAt(curve, wayMeasures.car * fit);
  const openCar = placeAt(curve, wayMeasures.openCar * fit);
  const flagX = width - wayMeasures.flagFromEnd * fit;
  const target = roadEnd(curve, share, wayMeasures.car * fit, flagX);
  const end = useSharedValue(target);
  useEffect(() => {
    end.set(withTiming(target, roadGoes));
  }, [end, target]);

  const carPlace = useDerivedValue(() =>
    between(car, openCar, smooth(stepOf(opening.get(), openingSteps.car))),
  );
  const carStyle = useAnimatedStyle(() => standsOn(curve, carPlace.get()));
  const beamStyle = useAnimatedStyle(() => ({
    ...standsOn(curve, carPlace.get()),
    opacity: 1 - light.get(),
  }));
  const dayStyle = useAnimatedStyle(() => ({ opacity: light.get() }));
  const field = fieldOver(curve, width);
  const lines = linesIn(width / 393, top + 14 * fit, -6 * fit);
  const barrier = placeAt(curve, wayMeasures.barrier * fit);
  const flag = placeAt(curve, flagX);
  return (
    <View
      style={[styles.drawing, mirrored && styles.mirrored]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="way-head"
    >
      {byDay ? null : (
        <View style={styles.over}>
          <Field
            look={night}
            name="night"
            field={field}
            lines={lines}
            width={width}
            height={height}
          />
        </View>
      )}
      <Animated.View style={[styles.over, byDay ? null : dayStyle]}>
        <Field look={day} name="day" field={field} lines={lines} width={width} height={height} />
      </Animated.View>
      <WayRoad curve={curve} width={width} height={height} fit={fit} end={end} car={carPlace} />
      <View style={styles.over}>
        <InLight light={light} byDay={byDay}>
          {(look) => (
            <Flag look={look} at={pointOn(curve, flag)} turn={turnOn(curve, flag)} fit={fit} />
          )}
        </InLight>
      </View>
      {byDay ? null : (
        <Animated.View style={[boxed(beamReach * fit), beamStyle]}>
          <Beams size={2 * beamReach * fit} />
        </Animated.View>
      )}
      <Barrier
        at={pointOn(curve, barrier)}
        turn={turnOn(curve, barrier)}
        fit={fit}
        opening={opening}
      />
      <Animated.View style={[boxed(24 * fit), carStyle]} testID="way-car">
        <Svg width={48 * fit} height={48 * fit} viewBox="-24 -24 48 48">
          <Car x={0} y={0} angle={-90} scale={1.24} colours={sky} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** A box round a point of the road, which a transform then moves there. */
function boxed(half: number) {
  return {
    position: 'absolute',
    left: -half,
    top: -half,
    width: 2 * half,
    height: 2 * half,
  } as const;
}

/** Moves a box to a place on the road, turned as the road is there. */
function standsOn(curve: Curve, place: number) {
  'worklet';
  const [x, y] = pointOn(curve, place);
  return {
    transform: [
      { translateX: x },
      { translateY: y },
      { rotate: `${String(turnOn(curve, place))}deg` },
    ],
  };
}

/** What has one look at night and another by day, which change at once in the middle, so that none stands grey on grey. */
export function InLight({
  light,
  byDay,
  children,
}: Pick<WayDrawing, 'light' | 'byDay'> & { children: (look: WayLook) => ReactNode }) {
  const nightStyle = useAnimatedStyle(() => ({ opacity: light.get() < 0.5 ? 1 : 0 }));
  const dayStyle = useAnimatedStyle(() => ({ opacity: light.get() < 0.5 ? 0 : 1 }));
  if (byDay) return children(day);
  return (
    <>
      <Animated.View style={nightStyle}>{children(night)}</Animated.View>
      <Animated.View
        style={[styles.over, dayStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {children(day)}
      </Animated.View>
    </>
  );
}

/** The blue down to the road, a shade lighter towards its foot at night, with the contour lines at its end side. */
function Field({
  look,
  name,
  field,
  lines,
  width,
  height,
}: {
  look: WayLook;
  name: string;
  field: string;
  lines: string;
  width: number;
  height: number;
}) {
  const id = `way-${name}`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`${id}-field`} x1="0" y1="0" x2="0.35" y2="1">
          <Stop offset="0" stopColor={look.top} />
          <Stop offset="1" stopColor={look.bottom} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}>
          <Path d={field} />
        </ClipPath>
        {/* The lines are clear at the end side and give way towards the words. */}
        <RadialGradient
          id={`${id}-line`}
          gradientUnits="userSpaceOnUse"
          cx={width}
          cy={height * 0.71}
          rx={width * 0.64}
          ry={height * 0.43}
        >
          <Stop offset="0" stopColor={look.line} stopOpacity={1} />
          <Stop offset="0.42" stopColor={look.line} stopOpacity={0.8} />
          <Stop offset="1" stopColor={look.line} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={field} fill={`url(#${id}-field)`} />
      <G clipPath={`url(#${id}-clip)`}>
        <Path d={lines} fill="none" stroke={`url(#${id}-line)`} strokeWidth={1.2} />
      </G>
    </Svg>
  );
}

/** The outline of the road past the end of an access that is too short: a pale strip between dashed edges. */
const outline = { strip: '#e8edf4', edge: '#8c9cb0' } as const;

/** The road up to its end, green up to the car, and past its end only its outline. */
function WayRoad({
  curve,
  width,
  height,
  fit,
  end,
  car,
}: {
  curve: Curve;
  width: number;
  height: number;
  fit: number;
  end: SharedValue<number>;
  car: Readonly<Pick<SharedValue<number>, 'get'>>;
}) {
  const { road, asphalt } = wayMeasures;
  const whole = road * fit;
  const inner = asphalt * fit;
  const aheadProps = useAnimatedProps(() => ({ d: stretchPath(curve, 0, end.get()) }));
  const outlineProps = useAnimatedProps(() => ({ d: stretchPath(curve, end.get(), 1) }));
  const drivenProps = useAnimatedProps(() => ({ d: stretchPath(curve, 0, car.get()) }));
  const side = (road / 2 - 0.8) * fit;
  const dashes = { strokeWidth: 1.6 * fit, strokeDasharray: [4 * fit, 5 * fit] };
  return (
    <Svg width={width} height={height} style={styles.over}>
      <Defs>
        <LinearGradient
          id="way-driven"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={0}
          x2={110 * fit}
          y2={0}
        >
          <Stop offset="0" stopColor={roadColours.greenStart} />
          <Stop offset="1" stopColor={roadColours.greenEnd} />
        </LinearGradient>
      </Defs>
      <AnimatedPath
        animatedProps={outlineProps}
        fill="none"
        stroke={outline.strip}
        strokeWidth={whole}
        testID="way-outline"
      />
      {[-side, side].map((off) => (
        <G key={off} transform={`translate(0 ${String(off)})`}>
          <AnimatedPath
            animatedProps={outlineProps}
            fill="none"
            stroke={outline.edge}
            {...dashes}
          />
        </G>
      ))}
      <G transform={`translate(0 ${String(3 * fit)})`}>
        <AnimatedPath
          animatedProps={aheadProps}
          fill="none"
          stroke="#0f1b2c"
          strokeOpacity={0.15}
          strokeWidth={whole}
        />
      </G>
      <AnimatedPath
        animatedProps={aheadProps}
        fill="none"
        stroke={roadColours.edge}
        strokeWidth={whole}
        testID="way-road"
      />
      <AnimatedPath
        animatedProps={aheadProps}
        fill="none"
        stroke={roadColours.asphalt}
        strokeWidth={inner}
      />
      <AnimatedPath
        animatedProps={drivenProps}
        fill="none"
        stroke={roadColours.greenEdge}
        strokeWidth={whole}
      />
      <AnimatedPath
        animatedProps={drivenProps}
        fill="none"
        stroke="url(#way-driven)"
        strokeWidth={inner}
      />
      <AnimatedPath
        animatedProps={aheadProps}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.8 * fit}
        strokeDasharray={[8 * fit, 7 * fit]}
      />
    </Svg>
  );
}

/** The side of the squares of the flag and of the finish line. */
const square = 3.2;

/** The black squares of a pattern of `columns` by `rows`, each at most down to `bottom`. */
function Squares({ columns, rows, bottom }: { columns: number; rows: number; bottom: number }) {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (__, column) =>
      (row + column) % 2 === 0 ? (
        <Rect
          key={`${String(row)}-${String(column)}`}
          transform={`translate(${String(column * square)} ${String(row * square)})`}
          width={square}
          height={Math.min(square, bottom - row * square)}
          fill={roadColours.flag}
        />
      ) : null,
    ),
  );
}

/** The finish flag of the test day on its pole at the far side of the road, with the finish line across it. */
function Flag({
  look,
  at: [x, y],
  turn,
  fit,
}: {
  look: WayLook;
  at: readonly [number, number];
  turn: number;
  fit: number;
}) {
  const cloth = 'M0 0.8C6 -2 11 3 19.2 0V16C11 19 6 14 0 16.8Z';
  const half = wayMeasures.road / 2;
  const id = look === night ? 'way-flag-night' : 'way-flag-day';
  return (
    <Svg
      width={44 * fit}
      height={80 * fit}
      viewBox="-16 -62 44 80"
      style={{ position: 'absolute', left: x - 16 * fit, top: y - 62 * fit }}
    >
      <G transform={`rotate(${String(turn)}) translate(${String(-square)} ${String(-half)})`}>
        <Rect width={2 * square} height={2 * half} fill="#ffffff" />
        <Squares columns={2} rows={9} bottom={2 * half} />
      </G>
      <Ellipse cx={1} cy={-14.4} rx={8} ry={2.3} fill="#0f1b2c" opacity={0.24} />
      <Path d="M0 -15V-57" stroke={look.pole} strokeWidth={2.4} strokeLinecap="round" />
      <G transform="translate(1.2 -56.4)">
        <Defs>
          <ClipPath id={id}>
            <Path d={cloth} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id})`}>
          <Rect transform="translate(0 -2)" width={20} height={22} fill="#ffffff" />
          <Squares columns={6} rows={6} bottom={19.2} />
        </G>
        <Path d={cloth} fill="none" stroke={look.pole} strokeWidth={1} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}

/** How far the headlights reach from the middle of the car: to the barrier and a little past it. */
const beamReach = wayMeasures.barrier - wayMeasures.car + 22;

/** The headlights at night: two soft beams from the lamps of a car that drives to the right. */
function Beams({ size }: { size: number }) {
  const box = [-beamReach, -beamReach, 2 * beamReach, 2 * beamReach].join(' ');
  return (
    <Svg width={size} height={size} viewBox={box}>
      <Defs>
        <LinearGradient id="way-beam" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#fff3c9" stopOpacity={0.78} />
          <Stop offset="0.55" stopColor="#fff0c0" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#ffefc0" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {[-5.4, 5.4].map((lamp) => (
        <Path
          key={lamp}
          d={`M17 ${String(lamp - 2)}L${String(beamReach)} ${String(lamp * 1.6 - 8)}V${String(lamp * 1.6 + 8)}L17 ${String(lamp + 2)}Z`}
          fill="url(#way-beam)"
        />
      ))}
    </Svg>
  );
}

/** The arm of the barrier reaches across the road from its foot at the near side, and opens along that side. */
const arm = { foot: wayMeasures.road / 2 + 9, length: wayMeasures.road + 15, box: 48, opens: 84 };

/** The barrier where the free version ends, seen from above as the road is. */
function Barrier({
  at: [x, y],
  turn,
  fit,
  opening,
}: {
  at: readonly [number, number];
  turn: number;
  fit: number;
  opening: SharedValue<number>;
}) {
  const armStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${String(arm.opens * settle(stepOf(opening.get(), openingSteps.barrier)))}deg`,
      },
    ],
  }));
  const { foot, length, box } = arm;
  const half = foot + box;
  const capsule = `M-3.2 ${String(3.2 - length)}a3.2 3.2 0 0 1 6.4 0V-3.2a3.2 3.2 0 0 1 -6.4 0Z`;
  const around = {
    position: 'absolute',
    left: (half - box) * fit,
    top: (half + foot - box) * fit,
    width: 2 * box * fit,
    height: 2 * box * fit,
  } as const;
  const view = [-box, -box, 2 * box, 2 * box].join(' ');
  return (
    <View
      style={{
        position: 'absolute',
        left: x - half * fit,
        top: y - half * fit,
        width: 2 * half * fit,
        height: 2 * half * fit,
        transform: [{ rotate: `${String(turn)}deg` }],
      }}
    >
      <Animated.View style={[around, armStyle]} testID="way-barrier">
        <Svg width={2 * box * fit} height={2 * box * fit} viewBox={view}>
          <Defs>
            <ClipPath id="way-arm">
              <Path d={capsule} />
            </ClipPath>
            <LinearGradient id="way-arm-light" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
              <Stop offset="1" stopColor="#1e2a3b" stopOpacity={0.22} />
            </LinearGradient>
          </Defs>
          <G transform="translate(2 2.4)">
            <Path d={capsule} fill="#0f1b2c" opacity={0.26} />
          </G>
          <G clipPath="url(#way-arm)">
            <Path d={capsule} fill="#fffdf6" />
            {[0, 1, 2, 3].map((stripe) => (
              <Path
                key={stripe}
                d={`M-3.4 ${String(3.6 - length + stripe * 11.6)}l6.8 -2.4v6l-6.8 2.4z`}
                fill="#eaa81c"
              />
            ))}
            <Path d={capsule} fill="url(#way-arm-light)" />
          </G>
        </Svg>
      </Animated.View>
      <Svg width={2 * box * fit} height={2 * box * fit} viewBox={view} style={around}>
        <Defs>
          <LinearGradient id="way-housing" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#707782" />
            <Stop offset="1" stopColor="#3a4048" />
          </LinearGradient>
        </Defs>
        <Rect
          transform="translate(-6 -6)"
          width={13.4}
          height={13.4}
          rx={4}
          fill="#0f1b2c"
          opacity={0.24}
        />
        <Rect
          transform="translate(-6.6 -7)"
          width={13.2}
          height={13.2}
          rx={4}
          fill="url(#way-housing)"
        />
        <Circle cx={0} cy={-0.4} r={2.5} fill="#c9ced5" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  drawing: {
    ...StyleSheet.absoluteFill,
  },
  // Every place in the drawing is from its left, which the mirror turns for Arabic.
  mirrored: {
    transform: [{ scaleX: -1 }],
  },
  over: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
