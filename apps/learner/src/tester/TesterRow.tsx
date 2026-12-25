import { useRouter } from 'expo-router';

import { useFit } from '../design/fit';
import { WhiteCard } from '../design/WhiteCard';
import { rowArt } from '../settings/RowDrawings';
import { SettingRow } from '../settings/SettingRow';

import { useTester } from './tester';
import { ConeDrawing } from './TesterDrawings';

/** The row at the end of the settings that leads to the page of a tester (S50), which only the tester has. */
export function TesterRow() {
  const router = useRouter();
  const fit = useFit();
  if (useTester() === undefined) return null;
  return (
    <WhiteCard testID="settings-tester">
      <SettingRow
        art={<ConeDrawing size={rowArt * fit} />}
        name="Test och utveckling"
        line="Hoppa i tiden och ändra åtkomst"
        onPress={() => {
          router.push('/tester');
        }}
        testID="settings-tester-row"
      />
    </WhiteCard>
  );
}
