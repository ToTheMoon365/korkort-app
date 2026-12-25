import { useState } from 'react';

import { dayAndMonth } from '../dates';
import { useFit } from '../design/fit';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useStudyPackages } from '../practice/StudyPackageProvider';
import { ChoiceSheet } from '../settings/ChoiceSheet';
import { DayDrawing, rowArt } from '../settings/RowDrawings';
import { useSyncNow } from '../sync/SyncProvider';
import { useToday } from '../today';
import { useUpdates, type UpdateAnswer } from '../updates/UpdatesProvider';

import { changes, useChanges } from './changes';
import { DaySheets } from './DaySheets';
import { BoxDrawing, CloudDrawing, PlaneDrawing } from './TesterDrawings';
import { TestRow } from './TestRow';

/** The packages of the development build, by their IDs. */
const contents: Partial<Record<string, { name: string; detail: string }>> = {
  'se-b-preview': { name: 'Bil B', detail: 'Utkasten till det riktiga innehållet' },
  test: { name: 'Testpaketet', detail: '90 frågor och 9 moment' },
};

/** What the update server answers. */
const answers: Record<UpdateAnswer, string> = {
  latest: 'Senaste versionen',
  newer: 'Ny version',
  offline: 'Ingen uppkoppling',
};

/** Ändra en sak: what the tester changes one at a time (SWR-APP-342 to SWR-APP-344, SWR-APP-349). */
export function ChangeCard() {
  const fit = useFit();
  const { packages, packageId = '', choose } = useStudyPackages();
  const { daysAhead = 0, updates = 'latest', offline = false } = useChanges();
  const { ask } = useUpdates();
  const syncNow = useSyncNow();
  const today = useToday();
  const [open, setOpen] = useState<'day' | 'content' | 'updates'>();
  const close = () => {
    setOpen(undefined);
  };
  const size = rowArt * fit;
  const day = dayAndMonth(today, 'sv');
  return (
    <>
      <WhiteCard title="Ändra en sak" testID="tester-change">
        <TestRow
          art={<DayDrawing size={size} day={today} />}
          name="Dag"
          line={daysAhead === 0 ? `Idag, ${day}` : `${day}, inte idag`}
          changed={daysAhead > 0}
          onPress={() => {
            setOpen('day');
          }}
          testID="tester-day"
        />
        <Hairline />
        <TestRow
          art={<BoxDrawing size={size} />}
          name="Innehåll"
          line={contents[packageId]?.name ?? packageId}
          onPress={() => {
            setOpen('content');
          }}
          testID="tester-content"
        />
        <Hairline />
        <TestRow
          art={<CloudDrawing size={size} />}
          name="Uppdatering"
          line={answers[updates]}
          changed={updates !== 'latest'}
          onPress={() => {
            setOpen('updates');
          }}
          testID="tester-updates"
        />
        <Hairline />
        <TestRow
          art={<PlaneDrawing size={size} />}
          name="Utan uppkoppling"
          line={offline ? 'Appen når inte servern' : 'Som i flygplansläge'}
          changed={offline}
          on={offline}
          feel="choice"
          onPress={() => {
            changes.set({ offline: !offline });
            // What waited goes to the server as soon as the connection is back.
            if (offline) void syncNow();
          }}
          testID="tester-offline"
        />
      </WhiteCard>
      <DaySheets open={open === 'day'} onClose={close} />
      <ChoiceSheet
        open={open === 'content'}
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
      <ChoiceSheet<UpdateAnswer>
        open={open === 'updates'}
        onClose={close}
        title="Uppdatering"
        line="Så svarar servern när appen letar."
        options={(['latest', 'newer', 'offline'] as const).map((answer) => ({
          value: answer,
          label: answers[answer],
          testID: `updates-${answer}`,
        }))}
        chosen={updates}
        onChoose={(answer) => {
          changes.set({ updates: answer === 'latest' ? undefined : answer });
          // The settings say at once whether there is another version.
          void ask();
        }}
        testID="updates-sheet"
      />
    </>
  );
}
