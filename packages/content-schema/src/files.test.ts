import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';

import { readContentFile } from './files.ts';
import { approvedQuestion } from './fixtures.ts';
import { formatProblem } from './index.ts';

const questionYaml = stringify(approvedQuestion());

describe('content files', () => {
  it('reads a question from YAML', () => {
    const { content, problems } = readContentFile('questions/q-1.yaml', questionYaml);
    expect(problems).toEqual([]);
    expect(content?.kind).toBe('question');
  });

  it('keeps a statute number such as 1998:1276 as text, as YAML 1.2 does', () => {
    expect(questionYaml).toContain('number: 1998:1276\n');
    const { content } = readContentFile('q-1.yaml', questionYaml);
    expect(content?.kind === 'question' ? content.sources[0]?.number : undefined).toBe('1998:1276');
  });

  it('rejects a key that appears twice', () => {
    const { content, problems } = readContentFile('q-1.yaml', `${questionYaml}state: draft\n`);
    expect(content).toBeUndefined();
    expect(problems).toEqual([
      expect.objectContaining({ item: 'q-1.yaml', requirement: 'SWR-CMS-024' }),
    ]);
    expect(problems[0]?.message).toMatch(/Map keys must be unique/);
  });

  it('rejects YAML that does not parse and says where', () => {
    const { problems } = readContentFile('q-1.yaml', 'kind: question\ntext: [sv: unclosed\n');
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]?.message).toMatch(/line \d+/);
  });

  it('names the file in problems when the content has no ID', () => {
    const { problems } = readContentFile('questions/broken.yaml', 'kind: question\n');
    expect(problems.map(formatProblem)).toContain('broken.yaml: id: is required (SWR-CMS-023)');
  });

  it('requires the file to be named after the item', () => {
    const { problems } = readContentFile('questions/q-2.yaml', questionYaml);
    expect(problems.map(formatProblem)).toEqual([
      'q-1: the file must be named q-1.yaml (SWR-CMS-024)',
    ]);
  });
});
