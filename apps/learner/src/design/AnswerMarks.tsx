// The marks of a right and a wrong answer (C09), with a symbol as well as a
// colour, so that the colour is never the only sign.
import Svg, { Circle, Path } from 'react-native-svg';

import { stateLooks } from '../book/bookColours';

import { useFit } from './fit';
import { colours } from './tokens';

/** The green round with a white check of a right answer. */
export function RightMark({ testID }: { testID?: string }) {
  const fit = useFit();
  return (
    <Svg width={22 * fit} height={22 * fit} viewBox="0 0 24 24" testID={testID}>
      <Circle cx={12} cy={12} r={12} fill={stateLooks.understood.mark} />
      <Path
        d="M7.2 12.4l3.2 3.2 6.4-6.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The red round with a white cross of a wrong answer. */
export function WrongMark({ testID }: { testID?: string }) {
  const fit = useFit();
  return (
    <Svg width={22 * fit} height={22 * fit} viewBox="0 0 24 24" testID={testID}>
      <Circle cx={12} cy={12} r={12} fill={colours.incorrect} />
      <Path
        d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}
