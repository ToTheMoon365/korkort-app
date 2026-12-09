// Types the keys of `t()` with the Swedish texts, so that a misspelt key fails
// the type check. The build check keeps the other languages in step.
import 'i18next';

import type sv from './texts/sv.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: { translation: typeof sv };
  }
}
