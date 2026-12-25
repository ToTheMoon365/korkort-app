import type { ComponentProps, ReactNode } from 'react';

import { useFit } from '../design/fit';
import { CardRow } from '../design/WhiteCard';
import { Marked } from '../home/Marked';

import { rowArt } from './RowDrawings';
import { settingsColours } from './settingsLook';

/**
 * A row of the settings (C64): the drawing of its thing on linen, with a mark
 * on its corner when something about it is new, its name, what holds now, and
 * the way on or a switch (C65).
 */
export function SettingRow({
  art,
  mark,
  ...row
}: Omit<ComponentProps<typeof CardRow>, 'ink'> & { mark?: ReactNode }) {
  const fit = useFit();
  return (
    <CardRow
      {...row}
      art={
        <Marked size={rowArt * fit} mark={mark}>
          {art}
        </Marked>
      }
      ink={settingsColours.ink}
    />
  );
}
