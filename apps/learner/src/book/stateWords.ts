import type { MomentState } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

/**
 * The word of each state of a moment in the interface language, which
 * screen readers hear with the moment's name (SWR-APP-164) and which heads
 * the dialog that explains the state (SWR-APP-184).
 */
export function useStateWord(): (state: MomentState) => string {
  const { t } = useTranslation();
  return (state) => {
    switch (state) {
      case 'understood':
        return t('book.states.understood');
      case 'partly understood':
        return t('book.states.partly');
      case 'not understood':
        return t('book.states.not');
      case 'not done':
        return t('book.states.none');
    }
  };
}

/**
 * A small count as a word, such as fem for 5 in Swedish, as a text writes the
 * numbers up to twelve, or in digits when it is larger or the language
 * writes counts in digits.
 */
export function useCountWord(): (count: number) => string {
  const { t } = useTranslation();
  return (count) => t('book.smallNumbers').split(',')[count] ?? String(count);
}
