// Checks that the learner app's interface texts are complete in all four
// languages, with every plural form that each language uses (SWR-APP-059).
//
// The texts live in apps/learner/src/i18n/texts/<language>.json. Swedish is
// the source. A plural text is a group of keys with the suffixes that
// i18next uses, such as `questionsLeft_one` and `questionsLeft_other`, and
// each language needs the forms of its own plural rules: Arabic has six,
// the other three have two. i18next also uses an optional `_zero` form in any
// language.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const textLanguages = ['sv', 'en', 'ar', 'so'] as const;

export type TextLanguage = (typeof textLanguages)[number];

const sourceLanguage: TextLanguage = 'sv';

const pluralForms = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;

type PluralForm = (typeof pluralForms)[number];

export interface TextProblem {
  language: TextLanguage;
  key: string;
  message: string;
}

/** A text unit: a plain text, or a plural text with its forms. */
type Units = Map<string, string | Map<PluralForm, string>>;

export function formatTextProblem({ language, key, message }: TextProblem): string {
  return `${language}: ${key} ${message}`;
}

/** The plural forms that a language uses, from its plural rules. */
export function pluralFormsOf(language: TextLanguage): PluralForm[] {
  const forms: readonly string[] = new Intl.PluralRules(language).resolvedOptions()
    .pluralCategories;
  return pluralForms.filter((form) => forms.includes(form));
}

function placeholders(text: string): string[] {
  return [
    ...new Set([...text.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((match) => match[1] ?? '')),
  ].sort();
}

function splitPlural(key: string): [string, PluralForm] | undefined {
  const match = /^(.+)_(zero|one|two|few|many|other)$/.exec(key);
  if (match === null) return undefined;
  return [match[1] ?? '', match[2] as PluralForm];
}

/** Flattens a language's texts into units, and reports values that are not texts. */
function unitsOf(language: TextLanguage, texts: unknown, problems: TextProblem[]): Units {
  const units: Units = new Map();
  const visit = (node: unknown, path: string) => {
    if (typeof node === 'object' && node !== null && !Array.isArray(node)) {
      for (const [name, child] of Object.entries(node))
        visit(child, path === '' ? name : `${path}.${name}`);
      return;
    }
    if (typeof node !== 'string') {
      problems.push({ language, key: path, message: 'is not a text' });
      return;
    }
    const plural = splitPlural(path);
    if (plural === undefined) {
      units.set(path, node);
      return;
    }
    const [base, form] = plural;
    const existing = units.get(base);
    const forms = existing instanceof Map ? existing : new Map<PluralForm, string>();
    forms.set(form, node);
    units.set(base, forms);
  };
  visit(texts, '');
  return units;
}

function checkPlaceholders(
  language: TextLanguage,
  key: string,
  text: string,
  expected: string[],
  problems: TextProblem[],
  countOptional = false,
) {
  const found = placeholders(text);
  const withoutCount = expected.filter((name) => name !== 'count');
  const matches =
    found.join() === expected.join() || (countOptional && found.join() === withoutCount.join());
  if (!matches) {
    const list = (names: string[]) =>
      names.length === 0 ? 'none' : names.map((name) => `{{${name}}}`).join(', ');
    problems.push({
      language,
      key,
      message: `has the placeholders ${list(found)}, but the Swedish text has ${list(expected)}`,
    });
  }
}

/** Checks the texts of all four languages against the Swedish texts. */
export function checkTexts(texts: Partial<Record<TextLanguage, unknown>>): TextProblem[] {
  const problems: TextProblem[] = [];
  const units = new Map<TextLanguage, Units>();
  for (const language of textLanguages) {
    if (texts[language] === undefined) {
      problems.push({ language, key: `${language}.json`, message: 'is missing' });
      continue;
    }
    units.set(language, unitsOf(language, texts[language], problems));
  }
  const source = units.get(sourceLanguage);
  if (source === undefined) return problems;

  for (const [language, own] of units) {
    for (const [key, sourceUnit] of source) {
      const unit = own.get(key);
      if (typeof sourceUnit === 'string') {
        if (typeof unit !== 'string' || unit.trim() === '') {
          problems.push({
            language,
            key,
            message: unit instanceof Map ? 'must be a text without plural forms' : 'is missing',
          });
          continue;
        }
        checkPlaceholders(language, key, unit, placeholders(sourceUnit), problems);
        continue;
      }
      if (!(unit instanceof Map)) {
        problems.push({
          language,
          key,
          message: unit === undefined ? 'is missing' : 'needs plural forms',
        });
        continue;
      }
      const needed = pluralFormsOf(language);
      for (const form of needed) {
        const text = unit.get(form);
        if (text === undefined || text.trim() === '') {
          problems.push({ language, key, message: `lacks the plural form "${form}"` });
        }
      }
      for (const form of unit.keys()) {
        if (form !== 'zero' && !needed.includes(form)) {
          problems.push({
            language,
            key,
            message: `has the plural form "${form}", which the language does not use`,
          });
        }
      }
      const expected = placeholders(sourceUnit.get('other') ?? '');
      for (const [form, text] of unit) {
        // The forms for none, one and two may spell out the number instead
        // of showing {{count}}, such as "سؤالان" for two questions.
        const countOptional = form === 'zero' || form === 'one' || form === 'two';
        checkPlaceholders(language, `${key}_${form}`, text, expected, problems, countOptional);
      }
    }
    for (const key of own.keys()) {
      if (!source.has(key))
        problems.push({ language, key, message: 'is not in the Swedish texts' });
    }
  }
  return problems;
}

/** Reads the four languages' texts from a folder. A missing file is left out. */
export async function readTexts(folder: string): Promise<Partial<Record<TextLanguage, unknown>>> {
  const texts: Partial<Record<TextLanguage, unknown>> = {};
  for (const language of textLanguages) {
    let content: string;
    try {
      content = await readFile(join(folder, `${language}.json`), 'utf8');
    } catch {
      continue;
    }
    texts[language] = JSON.parse(content) as unknown;
  }
  return texts;
}
