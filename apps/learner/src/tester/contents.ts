/** The packages of the development build, by their IDs, as a tester chooses between them. No release contains this file. */
export const contents: Partial<Record<string, { name: string; detail: string }>> = {
  'se-b-preview': { name: 'Bil B', detail: 'Utkasten till det riktiga innehållet' },
  test: { name: 'Testpaketet', detail: '90 frågor och 9 moment' },
};
