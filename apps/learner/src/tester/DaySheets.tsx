import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';

import { dayAndMonth } from '../dates';
import { Calendar } from '../design/Calendar';
import { Icon } from '../design/Icon';
import { Sheet, sheetLeaving } from '../design/Sheet';
import { ChoiceSheet, type Option } from '../settings/ChoiceSheet';
import { settingsColours } from '../settings/settingsLook';
import { dayFromNow, useToday } from '../today';

import { moveDayTo } from './clock';

const title = 'Dag';
const line = 'Dagen går bara framåt.';

/** The option that opens the calendar. */
const another = 'calendar';

/**
 * The day that the app goes by (SWR-APP-342): today, tomorrow, a week later
 * or a day in the calendar. The day that stands chosen when the sheet closes
 * is the day of the app from then on. It does not hold at once as the other
 * choices do, since every day here counts from the day of now.
 */
export function DaySheets({ open, onClose }: { open: boolean; onClose: () => void }) {
  const today = useToday();
  const [calendar, setCalendar] = useState(false);
  const shown = open || calendar;
  // The days of the sheet stay as they are while it goes, when the app has just got another day.
  const [days, setDays] = useState(daysFrom(today));
  const [was, setWas] = useState(shown);
  if (was !== shown) {
    setWas(shown);
    if (open) setDays(daysFrom(today));
  }
  const { chosen, options } = days;
  const choose = (day: string) => {
    setDays({ ...days, chosen: day });
  };

  return (
    <>
      <ChoiceSheet
        open={open}
        onClose={() => {
          onClose();
          moveDayTo(chosen);
        }}
        title={title}
        line={line}
        options={options}
        chosen={chosen}
        onChoose={(day) => {
          if (day !== another) {
            choose(day);
            return;
          }
          onClose();
          setTimeout(() => {
            setCalendar(true);
          }, sheetLeaving);
        }}
        testID="day-sheet"
      />
      <Sheet
        open={calendar}
        onClose={() => {
          setCalendar(false);
          moveDayTo(chosen);
        }}
        title={title}
        line={line}
        action={{
          label: 'Klar',
          onPress: () => {
            setCalendar(false);
            moveDayTo(chosen);
          },
          testID: 'day-calendar-done',
        }}
        testID="day-calendar"
      >
        <Calendar day={chosen} first={days.from} onDay={choose} />
      </Sheet>
    </>
  );
}

/** The days of the sheet when the app has the day. */
function daysFrom(from: string): { from: string; chosen: string; options: Option<string>[] } {
  const day = (value: string, label: string, testID: string) => ({
    value,
    label,
    detail: dayAndMonth(value, 'sv'),
    testID,
  });
  return {
    from,
    chosen: from,
    options: [
      day(from, 'Idag', 'day-today'),
      day(dayFromNow(1), 'Imorgon', 'day-tomorrow'),
      day(dayFromNow(7), 'Om en vecka', 'day-week'),
      {
        value: another,
        label: 'En annan dag',
        detail: 'Välj i kalendern',
        mark: <Icon icon={ChevronRight} directional colour={settingsColours.ink} />,
        testID: 'day-another',
      },
    ],
  };
}
