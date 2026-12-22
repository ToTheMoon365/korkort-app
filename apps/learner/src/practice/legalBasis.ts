// The order in which the feedback of an answer names the sources of a
// question (D-176). A course plan says what the learner shall know, not the
// rule that makes an answer right, so it comes after the rules: most
// questions of the PO's bank cite the course plan first, and the link then
// opened the same section of it after every answer (the PO, 2026-12-22).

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
