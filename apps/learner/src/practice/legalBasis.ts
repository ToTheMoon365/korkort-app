// The legal basis of an answer: the provision that a source reference cites,
// and the order in which the feedback names the sources of a question
// (D-176). A course plan says what the learner shall know, not the
// rule that makes an answer right, so it comes after the rules: most
// questions of the PO's bank cite the course plan first, and the link then
// opened the same section of it after every answer (the PO, 2026-12-22).

import type { Provision, SourceReference } from '@teoriproffs/content-schema';

/** The provision that a source reference cites, matched by its name, number and section. */
export function provisionOf(
  provisions: readonly Provision[],
  source: SourceReference,
): Provision | undefined {
  return provisions.find(
    (provision) =>
      provision.name === source.name &&
      provision.number === source.number &&
      provision.section === source.section,
  );
}

/** Whether a source is a course plan: Transportstyrelsen names each one "föreskrifter om kursplan". */
export function isCoursePlan(source: { name: string }): boolean {
  return /kursplan/iu.test(source.name);
}

/** The sources with the rules first and any course plan last, each part in the order cited. */
export function rulesFirst<Source extends { name: string }>(sources: readonly Source[]): Source[] {
  return [
    ...sources.filter((source) => !isCoursePlan(source)),
    ...sources.filter((source) => isCoursePlan(source)),
  ];
}

/** The provisions that the sources cite, each once, the rules first and any course plan last. */
export function provisionsOf(
  sources: readonly SourceReference[],
  provisions: readonly Provision[],
): Provision[] {
  const cited = rulesFirst(sources)
    .map((source) => provisionOf(provisions, source))
    .filter((provision) => provision !== undefined);
  return cited.filter((provision, index) => cited.indexOf(provision) === index);
}
