import { resetDevice } from '../dev/resetDevice';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';
import { Marked } from '../home/Marked';

import { ConeDrawing } from './TesterDrawings';

const artSize = 56;

/** The question before everything on the phone goes away, for every account (SWR-APP-347). */
export function ResetSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nollställa appen?"
      line="Allt på telefonen raderas, för alla konton."
      art={
        <Marked size={artSize * fit}>
          <ConeDrawing size={artSize * fit} />
        </Marked>
      }
      action={{
        label: 'Nollställ',
        onPress: () => {
          void resetDevice();
        },
        testID: 'confirm-reset',
      }}
      quiet={{ label: 'Avbryt', onPress: onClose, testID: 'cancel-reset' }}
      testID="reset-sheet"
    />
  );
}
