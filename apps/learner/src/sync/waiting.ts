import { unconfirmedEvents } from '@teoriproffs/local-store';
import { useEffect, useState } from 'react';

import { useStore } from '../store/StoreProvider';

import { onBehindPages, onChange, onSynced } from './changes';

/** How many answers on the device wait to be sent to the account (SWR-APP-324), read again after each sync. */
export function useWaitingAnswers(): number {
  const db = useStore();
  const [read, setRead] = useState(() => ({ db, waiting: unconfirmedEvents(db).length }));
  // Another account has a store of its own.
  if (read.db !== db) setRead({ db, waiting: unconfirmedEvents(db).length });
  useEffect(() => {
    const again = () => {
      setRead({ db, waiting: unconfirmedEvents(db).length });
    };
    const stops = [onChange(again), onSynced(again), onBehindPages(again)];
    return () => {
      for (const stop of stops) stop();
    };
  }, [db]);
  return read.waiting;
}
