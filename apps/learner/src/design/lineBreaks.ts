// How a text breaks into lines. Android's own way evens out the lines of a
// paragraph and leaves room at the end of each, so a question broke off in
// the middle of the row (the PO, 2026-12-22). A question fills each line
// before it breaks, as iOS does (D-181).

/** Fills each line of a question before the text breaks to the next. */
export const fullLines = { textBreakStrategy: 'simple', lineBreakStrategyIOS: 'none' } as const;
