// Holds the interface language and its reading direction for the whole app
// (SWR-APP-058, SWR-APP-060). Changing the language changes every text and
// the direction of every screen at once, without a restart. The app sets the
// direction itself instead of through React Native's I18nManager, because
// Expo Go resets I18nManager's setting, and development and the demo run in
// Expo Go (ADR-002).
import { getLocales } from 'expo-localization';
import { createContext, use, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';

import { createI18n } from './i18n';
import { directionOf, startLanguage, type Direction, type Language } from './languages';
import { languageStore } from './languageStore';

interface LanguageState {
  language: Language;
  direction: Direction;
  setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageState | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    const language = startLanguage(languageStore.read(), getLocales()[0].languageCode);
    return { language, i18n: createI18n(language) };
  });
  const { language, i18n } = state;

  function setLanguage(next: Language) {
    languageStore.write(next);
    void i18n.changeLanguage(next);
    setState({ language: next, i18n });
  }

  return (
    <LanguageContext value={{ language, direction: directionOf(language), setLanguage }}>
      <I18nextProvider i18n={i18n}>{children}</I18nextProvider>
    </LanguageContext>
  );
}

/** The interface language, its direction and the way to change it. */
export function useLanguage(): LanguageState {
  const state = use(LanguageContext);
  if (state === null) throw new Error('useLanguage() needs a LanguageProvider above it.');
  return state;
}
