import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Choice } from '../design/Choice';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';

/** An option of a sheet. */
export interface Option<Value> {
  value: Value;
  label: string;
  /** What the option does, under its name. */
  detail?: string;
  /** What stands at its end, before the check mark. */
  end?: ReactNode;
  /** What stands in the place of the check mark, for an option that opens more. */
  mark?: ReactNode;
  /** What screen readers say instead of its name. */
  spoken?: string;
  testID: string;
}

/**
 * A choice of a few in a sheet over the settings (S24). It holds at once, so
 * the button only closes the sheet, and so does everything else that closes it
 * (SWR-APP-317).
 */
export function ChoiceSheet<Value>({
  open,
  onClose,
  title,
  line,
  note,
  options,
  chosen,
  onChoose,
  testID,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  line: string;
  /** What stands between the title and the options. */
  note?: ReactNode;
  options: readonly Option<Value>[];
  chosen: Value;
  onChoose: (value: Value) => void;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      line={line}
      action={{ label: t('settings.done'), onPress: onClose, testID: `${testID}-done` }}
      testID={testID}
    >
      {note}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={{ gap: 10 * fit, marginTop: 16 * fit }}
      >
        {options.map(({ value, label, detail, end, mark, spoken, testID: optionID }) => (
          <Choice
            key={optionID}
            inSheet
            role="radio"
            label={label}
            {...(detail === undefined ? {} : { detail })}
            {...(spoken === undefined ? {} : { accessibilityLabel: spoken })}
            end={end}
            mark={mark}
            checked={value === chosen}
            onPress={() => {
              onChoose(value);
            }}
            testID={optionID}
          />
        ))}
      </View>
    </Sheet>
  );
}
