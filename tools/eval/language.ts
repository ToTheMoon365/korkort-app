import type { ContentLanguage } from '@teoriproffs/content-schema';

/**
 * Short words that are frequent in one content language and rare in the
 * others that use the Latin script. Words that two of the languages share,
 * such as "in" in English and Somali or "kan" in Swedish and Somali, are left
 * out.
 */
const functionWords = {
  sv: new Set(
    'och att det är som en ett på för med inte du har av om till ska måste den när eller vid där får man så från efter mot detta också bara'.split(
      ' ',
    ),
  ),
  en: new Set(
    'the and to is of you a that it for not can must are be with on when or at this if your may should from have has there'.split(
      ' ',
    ),
  ),
  so: new Set(
    'waa iyo ka oo u ee la ah ku aad waxaa haddii ayaa si wax kale ama mid waxa ugu inta aan ma uu ay waxay waxaad sida kuwa lagu laga loo markaad'.split(
      ' ',
    ),
  ),
} satisfies Partial<Record<ContentLanguage, ReadonlySet<string>>>;

type LatinLanguage = keyof typeof functionWords;

/**
 * The content language that an answer is written in, or undefined when the
 * text does not show it clearly (SWR-AI-018). Arabic is told by its script.
 * Swedish, English and Somali are told by their short function words: the
 * language with the most of them wins when it has at least two and twice as
 * many as the next. Names of statutes and other quoted words count for
 * little against the words of the answer itself.
 */
export function answerLanguage(text: string): ContentLanguage | undefined {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) return undefined;
  const arabic = letters.filter((letter) => /\p{Script=Arabic}/u.test(letter)).length;
  if (arabic * 2 > letters.length) return 'ar';

  const hits: Record<LatinLanguage, number> = { sv: 0, en: 0, so: 0 };
  for (const word of text.toLocaleLowerCase().match(/[\p{L}'’]+/gu) ?? []) {
    for (const language of Object.keys(hits) as LatinLanguage[]) {
      if (functionWords[language].has(word)) hits[language] += 1;
    }
  }
  const [first, second] = (Object.entries(hits) as [LatinLanguage, number][]).sort(
    (a, b) => b[1] - a[1],
  );
  if (first === undefined || second === undefined) return undefined;
  return first[1] >= 2 && first[1] >= 2 * second[1] ? first[0] : undefined;
}
