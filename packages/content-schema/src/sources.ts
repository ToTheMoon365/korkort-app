import type { SourceReference } from './schema.ts';

/**
 * Writes a source reference the way Swedish law cites it, for example
 * `Trafikförordningen (1998:1276) 3 kap. 18 §`. Verification records use the
 * same text to name the provision that they checked.
 */
export function formatSourceReference(source: SourceReference): string {
  return `${source.name} (${source.number}) ${source.section}`;
}
