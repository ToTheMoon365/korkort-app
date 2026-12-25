import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { SettingRow } from '../settings/SettingRow';

import { changed as changedColours } from './testerLook';

/** A row of the page of a tester, whose line stands in orange when what holds now is not as in the real app. */
export function TestRow({
  line,
  changed = false,
  ...row
}: Omit<ComponentProps<typeof SettingRow>, 'line' | 'spoken'> & {
  line: string;
  changed?: boolean;
}) {
  return (
    <SettingRow
      {...row}
      line={
        changed ? (
          <AppText style={styles.changed} numberOfLines={1}>
            {line}
          </AppText>
        ) : (
          line
        )
      }
      spoken={line}
    />
  );
}

const styles = StyleSheet.create({
  changed: {
    color: changedColours.line,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
