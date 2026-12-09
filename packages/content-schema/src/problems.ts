/** Something in the content that a check rejects. */
export interface ContentProblem {
  /** The ID of the item, or the file name when the file has no valid ID. */
  item: string;
  /** Where in the item, for example `options[1].explanation.so`. Empty for the item as a whole. */
  path: string;
  message: string;
  /** The software requirement that the problem breaks, for example SWR-CMS-002. */
  requirement: string;
}

/** For example: `q-12: options[1].explanation.so: the explanation of option b lacks Somali (SWR-CMS-002)`. */
export function formatProblem(problem: ContentProblem): string {
  const where = [problem.item, problem.path].filter((part) => part !== '');
  return [...where, `${problem.message} (${problem.requirement})`].join(': ');
}

/** Writes a path such as `['options', 1, 'text', 'so']` as `options[1].text.so`. */
export function formatPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const key of path) {
    if (typeof key === 'number') out += `[${String(key)}]`;
    else out += out === '' ? String(key) : `.${String(key)}`;
  }
  return out;
}
