import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { useLanguage } from '../i18n/LanguageProvider';

import { useFit } from './fit';
import { colours, iconSize } from './tokens';

interface IconProps {
  icon: LucideIcon;
  /**
   * Whether the icon points in the reading direction, such as a back arrow
   * or a chevron to the next screen. Such icons are mirrored when the
   * interface reads from right to left (SWR-APP-060).
   */
  directional?: boolean;
  colour?: string;
  /**
   * The size in dp, 24 unless a small picture, such as an example in the
   * welcome tour, needs less. It grows with the screen in a Fit (D-136).
   */
  size?: number;
  /** The width of its lines at 24 dp, 2 unless a drawing asks for a bolder line, such as the doors of Home. */
  strokeWidth?: number;
  testID?: string;
}

/** A Lucide icon. Icons are decoration: the control around them has the label. */
export function Icon({
  icon: Glyph,
  directional = false,
  colour = colours.text,
  size = iconSize,
  strokeWidth = 2,
  testID,
}: IconProps) {
  const { direction } = useLanguage();
  const fit = useFit();
  const mirrored = directional && direction === 'rtl';
  return (
    <View
      testID={testID}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ transform: [{ scaleX: mirrored ? -1 : 1 }] }}
    >
      <Glyph color={colour} size={size * fit} strokeWidth={strokeWidth} />
    </View>
  );
}
