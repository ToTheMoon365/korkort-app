// Content files are YAML. This entry is separate from the main one, so that
// the learner app, which reads content releases and never YAML, does not
// bundle the YAML parser.
import { parseDocument } from 'yaml';

import { validateContent, type ValidationResult } from './validate.ts';

/**
 * Reads one content file: the YAML, then the content schema and the checks on
 * the single item or package (SWR-CMS-024). The parser follows YAML 1.2, so
 * values such as `no` and `1998:1276` stay text, and a key that appears twice
 * is an error.
 */
export function readContentFile(fileName: string, text: string): ValidationResult {
  const name = fileName.split(/[\\/]/).pop() ?? fileName;
  const unreadable = (messages: string[]): ValidationResult => ({
    content: undefined,
    problems: messages.map((message) => ({
      item: name,
      path: '',
      message,
      requirement: 'SWR-CMS-024',
    })),
  });

  const document = parseDocument(text, { prettyErrors: true, uniqueKeys: true });
  const yamlErrors = [...document.errors, ...document.warnings];
  if (yamlErrors.length > 0) return unreadable(yamlErrors.map((error) => error.message));

  let data: unknown;
  try {
    // Throws when aliases expand too far, which guards against alias bombs.
    data = document.toJS();
  } catch (error) {
    return unreadable([error instanceof Error ? error.message : String(error)]);
  }

  const result = validateContent(data, name);
  const { content } = result;
  if (content !== undefined) {
    const expected = content.kind === 'package' ? 'package.yaml' : `${content.id}.yaml`;
    if (name !== expected) {
      result.problems.push({
        item: content.id,
        path: '',
        message: `the file must be named ${expected}`,
        requirement: 'SWR-CMS-024',
      });
    }
  }
  return result;
}
