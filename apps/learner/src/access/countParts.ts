/** A count in words, such as 2 140 frågor, in its parts. */
interface CountParts {
  /** What stands before the number, in a language that writes it so. */
  before: string;
  /** The number as written, or undefined where the words say it, as Arabic does for one and two. */
  number: string | undefined;
  after: string;
}

/** Splits a count in words, so that its number can stand out. */
export function countParts(text: string): CountParts {
  const [, before = '', number, after = ''] = /^(\D*)(\d+(?:[\s,.]\d{3})*)(.*)$/su.exec(text) ?? [];
  return { before, number, after };
}
