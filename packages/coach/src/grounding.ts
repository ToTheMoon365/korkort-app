import {
  formatSourceReference,
  type ContentLanguage,
  type ContentRelease,
  type LocalizedText,
  type Question,
} from '@teoriproffs/content-schema';

/** Where the text of a document comes from, so that a citation of it can be traced back. */
export type DocumentSource =
  { kind: 'explanation'; optionId: string } | { kind: 'provision'; provisionId: string };

/** One document of the model request. Its position in the list is its document index. */
export interface CoachDocument {
  source: DocumentSource;
  /** The title, which the model reads but cannot cite. */
  title: string;
  /** The text, which the model can cite. */
  text: string;
}

/** The sources of an answer (SWR-AI-002). */
export interface Grounding {
  /** The practice question with its answer options, as plain text in the content language. */
  question: string;
  /** The explanations of the options and the provisions that the question cites, by document index. */
  documents: CoachDocument[];
}

/** A text in the content language. A released item has every language (SWR-CMS-013), so the Swedish original is only a fallback. */
function inLanguage(text: LocalizedText, language: ContentLanguage): string {
  return text[language] ?? text.sv;
}

/**
 * The sources of an answer to a coach question about a practice question:
 * the question with its options as plain text, and one document for the
 * explanation of each option and for the wording of each provision that the
 * question cites (ADR-005, section 2). Nothing else goes to the model.
 */
export function grounding(
  release: ContentRelease,
  question: Question,
  language: ContentLanguage,
): Grounding {
  const lines = [`Practice question: ${inLanguage(question.text, language)}`];
  if (question.media?.alt !== undefined) {
    lines.push(`Picture: ${inLanguage(question.media.alt, language)}`);
  }
  lines.push('Answer options:');
  for (const option of question.options) {
    const text =
      option.text === undefined
        ? `Picture: ${option.image === undefined ? '' : inLanguage(option.image.alt, language)}`
        : inLanguage(option.text, language);
    lines.push(`${option.id}) ${text}${option.correct ? ' (correct)' : ''}`);
  }

  const documents: CoachDocument[] = [];
  for (const option of question.options) {
    if (option.explanation === undefined) continue;
    documents.push({
      source: { kind: 'explanation', optionId: option.id },
      title: `Explanation of option ${option.id}`,
      text: inLanguage(option.explanation, language),
    });
  }
  const cited = new Set<string>();
  for (const reference of question.sources.map(formatSourceReference)) {
    const provision = release.provisions.find((each) => formatSourceReference(each) === reference);
    if (provision === undefined) {
      throw new Error(
        `Release ${String(release.number)} of ${release.package.id} has no wording for ${reference}, which ${question.id} cites.`,
      );
    }
    if (cited.has(provision.id)) continue;
    cited.add(provision.id);
    documents.push({
      source: { kind: 'provision', provisionId: provision.id },
      title: reference,
      text: provision.wording,
    });
  }
  return { question: lines.join('\n'), documents };
}
