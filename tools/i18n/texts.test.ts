import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  checkTexts,
  formatTextProblem,
  pluralFormsOf,
  readTexts,
  textLanguages,
  type TextLanguage,
} from './texts.ts';

const appTexts = path.join(import.meta.dirname, '../../apps/learner/src/i18n/texts');

/** A plural text with every form that each language uses. */
const questionsLeft: Record<TextLanguage, Record<string, string>> = {
  sv: { questionsLeft_one: '{{count}} fråga kvar', questionsLeft_other: '{{count}} frågor kvar' },
  en: {
    questionsLeft_one: '{{count}} question left',
    questionsLeft_other: '{{count}} questions left',
  },
  ar: {
    questionsLeft_zero: 'لا أسئلة متبقية',
    questionsLeft_one: 'سؤال واحد متبقٍ',
    questionsLeft_two: 'سؤالان متبقيان',
    questionsLeft_few: '{{count}} أسئلة متبقية',
    questionsLeft_many: '{{count}} سؤالًا متبقيًا',
    questionsLeft_other: '{{count}} سؤال متبقٍ',
  },
  so: {
    questionsLeft_one: '{{count}} su’aal ayaa haray',
    questionsLeft_other: '{{count}} su’aalood ayaa haray',
  },
};

type Texts = Record<TextLanguage, Record<string, unknown>>;

/** The app's texts with the plural text added in a `practice` group. */
async function appTextsWithPlural(): Promise<Texts> {
  const texts = (await readTexts(appTexts)) as Texts;
  for (const language of textLanguages) texts[language].practice = { ...questionsLeft[language] };
  return texts;
}

function group(texts: Texts, language: TextLanguage, name: string): Record<string, unknown> {
  return texts[language][name] as Record<string, unknown>;
}

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

function writeFolder(texts: Partial<Texts>): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-texts-'));
  folders.push(folder);
  for (const [language, content] of Object.entries(texts)) {
    writeFileSync(path.join(folder, `${language}.json`), JSON.stringify(content, null, 2));
  }
  return folder;
}

describe('interface texts (SWR-APP-059)', () => {
  it("the app's texts are complete in all four languages", async () => {
    expect(checkTexts(await readTexts(appTexts))).toEqual([]);
  });

  it('TC-APP-045 a missing Somali text and a missing Arabic plural form fail the build, which names both keys', async () => {
    const texts = await appTextsWithPlural();
    expect(checkTexts(texts)).toEqual([]);

    delete group(texts, 'so', 'settings').languageHint;
    delete group(texts, 'ar', 'practice').questionsLeft_few;
    const problems = checkTexts(texts).map(formatTextProblem);
    expect(problems).toEqual([
      'ar: practice.questionsLeft lacks the plural form "few"',
      'so: settings.languageHint is missing',
    ]);

    // The build step: the command fails and names both keys.
    const command = path.join(import.meta.dirname, 'check-texts.ts');
    const run = (folder: string) =>
      execFileSync(process.execPath, [command, folder], { encoding: 'utf8', stdio: 'pipe' });
    expect(run(writeFolder(await appTextsWithPlural()))).toContain('complete');
    expect(() => run(writeFolder(texts))).toThrow(
      /ar: practice\.questionsLeft lacks the plural form "few"\n.*so: settings\.languageHint is missing/,
    );
  });

  it('knows the plural forms of each language', () => {
    expect(pluralFormsOf('ar')).toEqual(['zero', 'one', 'two', 'few', 'many', 'other']);
    expect(pluralFormsOf('sv')).toEqual(['one', 'other']);
    expect(pluralFormsOf('en')).toEqual(['one', 'other']);
    expect(pluralFormsOf('so')).toEqual(['one', 'other']);
  });

  it('reports a missing language file, an empty text and a text in only one language', async () => {
    const texts = await appTextsWithPlural();
    group(texts, 'en', 'start').progress = ' ';
    group(texts, 'sv', 'start').extra = 'Bara på svenska';
    const withoutSomali: Partial<Texts> = { ...texts };
    delete withoutSomali.so;

    expect(checkTexts(withoutSomali).map(formatTextProblem)).toEqual([
      'so: so.json is missing',
      'en: start.progress is missing',
      'en: start.extra is missing',
      'ar: start.extra is missing',
    ]);
  });

  it('reports a text that only a translation has, and a value that is not a text', async () => {
    const texts = await appTextsWithPlural();
    group(texts, 'ar', 'start').old = 'نص قديم';
    group(texts, 'en', 'start').settings = 3;

    expect(checkTexts(texts).map(formatTextProblem)).toEqual([
      'en: start.settings is not a text',
      'en: start.settings is missing',
      'ar: start.old is not in the Swedish texts',
    ]);
  });

  it('reports a plural form that the language does not use, and allows the zero form in any language', async () => {
    const texts = await appTextsWithPlural();
    group(texts, 'so', 'practice').questionsLeft_few = '{{count}} su’aalood';
    group(texts, 'en', 'practice').questionsLeft_zero = 'No questions left';

    expect(checkTexts(texts).map(formatTextProblem)).toEqual([
      'so: practice.questionsLeft has the plural form "few", which the language does not use',
    ]);
  });

  it('reports placeholders that differ from the Swedish text', async () => {
    const texts = await appTextsWithPlural();
    group(texts, 'en', 'practice').questionsLeft_other = '{{total}} questions left';
    group(texts, 'so', 'practice').questionsLeft_one = 'Hal su’aal ayaa haray';
    group(texts, 'ar', 'practice').questionsLeft_few = 'أسئلة قليلة متبقية';

    expect(checkTexts(texts).map(formatTextProblem)).toEqual([
      'en: practice.questionsLeft_other has the placeholders {{total}}, but the Swedish text has {{count}}',
      'ar: practice.questionsLeft_few has the placeholders none, but the Swedish text has {{count}}',
    ]);
  });
});
