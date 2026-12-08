#!/usr/bin/env node
// Commit message checker. Rules: docs/01-process/process-handbook.md, section 8.
// Usage: commitlint.mjs --file <path>   or   commitlint.mjs --range <from>..<to>
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const TYPES = [
  'feat',
  'fix',
  'req',
  'docs',
  'test',
  'refactor',
  'perf',
  'build',
  'ci',
  'chore',
  'style',
  'revert',
];
const NEEDS_REFS = ['feat', 'fix', 'req', 'perf', 'refactor', 'test'];
const HEADER = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9-]+\\))?(!)?: (\\S.*)$`);
const REF = /\b(?:BG|STK|SYS|EP|WP|D|ADR|Q|RISK)-\d{3}\b|\b(?:SWR|TC)-[A-Z]{2,4}-\d{3}\b|#\d+\b/;

function check(message) {
  const lines = message
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => !l.startsWith('#'));
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const header = lines[0] ?? '';
  if (/^(Merge|Revert) /.test(header) || /^(fixup|squash|amend)! /.test(header)) return [];
  const m = header.match(HEADER);
  if (!m)
    return [`the header must be "<type>(<scope>): <subject>" with type one of ${TYPES.join(', ')}`];
  const problems = [];
  if (header.length > 72)
    problems.push(`the header has ${header.length} characters, the maximum is 72`);
  if (/\.$/.test(m[4])) problems.push('the subject must not end with a period');
  if (lines.length > 1 && lines[1].trim() !== '')
    problems.push('leave a blank line after the header');
  if (NEEDS_REFS.includes(m[1])) {
    const refs = lines.find((l) => /^Refs:/i.test(l));
    if (!refs) problems.push(`"${m[1]}" commits need a trailer like "Refs: SWR-APP-012, WP-012"`);
    else if (!REF.test(refs))
      problems.push(
        'the Refs trailer has no valid id (BG, STK, SYS, SWR-XX, TC-XX, EP, WP, D, ADR, Q, RISK or #issue)',
      );
  }
  return problems;
}

const [mode, value] = process.argv.slice(2);
let failed = false;
if (mode === '--range' && value) {
  const out = execFileSync('git', ['log', '--format=%H%x00%B%x01', value], { encoding: 'utf8' });
  for (const rec of out
    .split('\x01')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const [sha, body = ''] = rec.split('\x00');
    const problems = check(body);
    if (problems.length) {
      failed = true;
      console.log(`${sha.slice(0, 8)} ${body.split('\n')[0]}`);
      for (const p of problems) console.log(`  - ${p}`);
    }
  }
  if (!failed) console.log(`All commits in ${value} follow the commit rules.`);
} else if (mode === '--file' && value) {
  const problems = check(readFileSync(value, 'utf8'));
  if (problems.length) {
    failed = true;
    console.error('Commit message rejected. See docs/01-process/process-handbook.md, section 8:');
    for (const p of problems) console.error(`  - ${p}`);
  }
} else {
  console.error('Usage: commitlint.mjs --file <path> | --range <from>..<to>');
  process.exit(2);
}
process.exit(failed ? 1 : 0);
