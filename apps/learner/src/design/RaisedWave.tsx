import { StyleSheet, View } from 'react-native';

import { BrandWave, waveEdge } from './BrandWave';
import { brandColours } from './tokens';

/** The lowest point of the brand wave, as a share of its width: BrandWave draws it 390 wide and 330 high. */
const waveLowest = 298 / 390;
/**
 * How far down the screen the raised wave reaches, as a share of the width:
 * the launch screen's wave, raised by 138 dp on a screen 360 dp wide, keeps
 * its shape and takes less of the screen (D-131, D-133).
 */
const waveReach = waveLowest - 138 / 360;
/** The most of the screen's height that the wave takes, so that a short screen keeps room below it. */
const waveMost = 0.18;

/** How far down the screen the raised wave reaches, in dp. */
export function raisedWaveBottom(width: number, height: number): number {
  return Math.min(width * waveReach, height * waveMost);
}

/**
 * How far down the screen the raised wave reaches over a stretch of the
 * screen's width, from the left: lower in the middle of the screen, where the
 * wave dips, than at its right side. The wave is the same in every language.
 */
export function raisedWaveEdge(width: number, height: number, from: number, to: number): number {
  const scale = width / 390;
  const boxTop = raisedWaveBottom(width, height) - width * waveLowest;
  const depths = waveEdge.filter(([x]) => x * scale >= from && x * scale <= to).map(([, y]) => y);
  const lowest = depths.length > 0 ? Math.max(...depths) : waveLowest * 390;
  return boxTop + lowest * scale;
}

/**
 * The brand wave, raised, at the top of the welcome tour and of the sign-in,
 * which continues the tour (D-135). Both draw it at the same place from the
 * same size of the window, so that it stands still from one to the other.
 * It is decoration, so screen readers skip it. It is laid out from left to
 * right in every language, so that it never mirrors, also where Android lays
 * the whole app out from right to left, as for a phone in Arabic.
 */
export function RaisedWave({ width, height }: { width: number; height: number }) {
  return (
    <View
      style={styles.wave}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ marginTop: raisedWaveBottom(width, height) - width * waveLowest }}>
        <BrandWave
          width={width}
          height={(width * 330) / 390}
          colour={brandColours.wave}
          line={brandColours.contour}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    direction: 'ltr',
  },
});
