// The mark on the top corner of a drawing's tile (cornerMark in practice.js in
// docs/06-ux/mockups/src/home, D-175), such as the red cross of Dina fel, the
// lock of a locked part or the check of a new address.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

// The share of the tile's size that a row rounds its corners with, and that the
// mark's ring takes.
const tileRadius = 12 / 44;
const markShare = 0.46;

/**
 * A round mark on the tile's top corner at the start, half over its edge on a
 * white ring, where it shows best (the PO, 2026-12-22). Its symbol is drawn in
 * a box of 24.
 *
 * @param round The share of its size that the drawing rounds its corners with: 0.5 for a round one.
 */
export function CornerMark({
  size,
  fill,
  round = tileRadius,
  children,
  testID,
}: {
  size: number;
  fill: string;
  round?: number;
  children: ReactNode;
  testID?: string;
}) {
  const ring = markShare * size;
  const corner = round * size * (1 - Math.SQRT1_2);
  return (
    <View
      style={[
        styles.mark,
        {
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          top: corner - ring / 2,
          start: corner - ring / 2,
        },
      ]}
      testID={testID}
    >
      <Svg
        width={ring}
        height={ring}
        viewBox="0 0 24 24"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Circle cx="12" cy="12" r="12" fill="#ffffff" />
        <Circle cx="12" cy="12" r="10" fill={fill} />
        {children}
      </Svg>
    </View>
  );
}

/** The tile with its corners rounded, and its mark, if it has one, over the corner. */
export function Marked({
  size,
  mark,
  children,
}: {
  size: number;
  mark?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.tile, { borderRadius: tileRadius * size }]}>{children}</View>
      {mark}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    overflow: 'hidden',
  },
  mark: {
    position: 'absolute',
    boxShadow: '0 1px 3px rgba(30, 42, 59, 0.18)',
  },
});
