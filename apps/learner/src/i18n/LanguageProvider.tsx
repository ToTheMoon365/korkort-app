// Holds the interface language and its reading direction for the whole app
// (SWR-APP-058, SWR-APP-060), and the learner's secondary content language
// (SWR-APP-145). Changing the language changes every text and
// the direction of every screen at once, without a restart. The app sets the
// direction itself instead of through React Native's I18nManager, because
// Expo Go resets I18nManager's setting, and development and the demo run in
// Expo Go (ADR-002).
import { getLocales } from 'expo-localization';
import { createContext, use, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';

import { markSettingsChanged } from '../sync/settings';

import { createI18n } from './i18n';
import {
  directionOf,
  secondaryLanguage,
  startLanguage,
  type Direction,
  type Language,
} from './languages';
import { languageStore } from './languageStore';

interface LanguageState {
  /** The interface language, which is also the primary content language (D-117). */
  language: Language;
  direction: Direction;
  setLanguage: (language: Language) => void;
  /** The one secondary content language that the learner chose, if any (SWR-APP-145). */
  secondary: Language | undefined;
  setSecondary: (language: Language | undefined) => void;
  /**
   * Takes the languages that the learner chose on another device, which the
   * sync brings (WP-026). Undefined keeps the current choice, and a null
   * secondary language removes it.
   */
  adopt: (languages: {
    language: Language | undefined;
    secondary: Language | null | undefined;
  }) => void;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    const language = startLanguage(languageStore.read(), getLocales()[0].languageCode);
    return { language, chosenSecondary: languageStore.readSecondary(), i18n: createI18n(language) };
  });
  const { language, chosenSecondary, i18n } = state;

  function setLanguage(next: Language) {
    languageStore.write(next);
    void i18n.changeLanguage(next);
    setState({ language: next, chosenSecondary, i18n });
    markSettingsChanged();
  }

  function setSecondary(next: Language | undefined) {
    languageStore.writeSecondary(next);
    setState({ language, chosenSecondary: next ?? null, i18n });
    markSettingsChanged();
  }

  function adopt(synced: {
    language: Language | undefined;
    secondary: Language | null | undefined;
  }) {
    if (synced.language !== undefined) {
      languageStore.write(synced.language);
      void i18n.changeLanguage(synced.language);
    }
    if (synced.secondary !== undefined) languageStore.writeSecondary(synced.secondary ?? undefined);
    setState((current) => ({
      language: synced.language ?? current.language,
      chosenSecondary: synced.secondary === undefined ? current.chosenSecondary : synced.secondary,
      i18n: current.i18n,
    }));
  }

  return (
    <LanguageContext
      value={{
        language,
        direction: directionOf(language),
        setLanguage,
        // A secondary language equal to the new primary language counts as none.
        secondary: secondaryLanguage(chosenSecondary, language),
        setSecondary,
        adopt,
      }}
    >
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </LanguageContext>
  );
}

/** The interface language, its direction, the secondary language and the ways to change them. */
export function useLanguage(): LanguageState {
  const state = use(LanguageContext);
  if (state === null) throw new Error('useLanguage() needs a LanguageProvider above it.');
  return state;
}
