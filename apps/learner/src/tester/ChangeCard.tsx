import { useState } from 'react';

import { useFit } from '../design/fit';
import { WhiteCard } from '../design/WhiteCard';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { ChoiceSheet } from '../settings/ChoiceSheet';
import { rowArt } from '../settings/RowDrawings';
import { SettingRow } from '../settings/SettingRow';

import { BoxDrawing } from './TesterDrawings';

/** The packages of the development build, by their IDs. */
const contents: Partial<Record<string, { name: string; detail: string }>> = {
  'se-b-preview': { name: 'Bil B', detail: 'Utkasten till det riktiga innehållet' },
  test: { name: 'Testpaketet', detail: '90 frågor och 9 moment' },
};

/** Ändra en sak: what the tester changes one at a time (SWR-APP-342 to SWR-APP-344). */
export function ChangeCard() {
  const fit = useFit();
  const { packages, packageId = '', choose } = useStudyPackages();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <WhiteCard title="Ändra en sak" testID="tester-change">
        <SettingRow
          art={<BoxDrawing size={rowArt * fit} />}
          name="Innehåll"
          line={contents[packageId]?.name ?? packageId}
          onPress={() => {
            setOpen(true);
          }}
          testID="tester-content"
        />
      </WhiteCard>
      <ChoiceSheet
        open={open}
        onClose={close}
        title="Innehåll"
        line="Hela appen byter direkt."
        options={packages.map((id) => ({
          value: id,
          label: contents[id]?.name ?? id,
          ...(contents[id] === undefined ? {} : { detail: contents[id].detail }),
          testID: `package-${id}`,
        }))}
        chosen={packageId}
        onChoose={choose}
        testID="content-sheet"
      />
    </>
  );
}
