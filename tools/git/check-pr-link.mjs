#!/usr/bin/env node
// Checks that a pull request names the issue it works on, so that every
// change on main traces to a card on the board. Rules:
// docs/01-process/process-handbook.md, section 8.
// Usage: check-pr-link.mjs <pull request number>   (needs the GitHub CLI)
import { execFileSync } from 'node:child_process';

const number = process.argv[2];
if (!/^\d+$/.test(number ?? '')) {
  console.error('Usage: check-pr-link.mjs <pull request number>');
  process.exit(2);
}

// Read the description now rather than from the event, so that a re-run
// after the description was fixed sees the fix.
const pr = JSON.parse(
  execFileSync('gh', ['pr', 'view', number, '--json', 'body,closingIssuesReferences'], {
    encoding: 'utf8',
  }),
);
const closes = pr.closingIssuesReferences.map((issue) => `#${issue.number}`);
const partOf = [...(pr.body ?? '').matchAll(/\bPart of #(\d+)/gi)].map((match) => `#${match[1]}`);

if (closes.length > 0 || partOf.length > 0) {
  const parts = [];
  if (closes.length > 0) parts.push(`closes ${closes.join(', ')}`);
  if (partOf.length > 0) parts.push(`is part of ${partOf.join(', ')}`);
  console.log(`Pull request #${number} ${parts.join(' and ')}.`);
} else {
  console.error(
    `Pull request #${number} names no issue. Add "Closes #<issue>" to the description for the ` +
      'work package that the merge finishes, or "Part of #<issue>" when more pull requests ' +
      'follow (process handbook, section 8). Then re-run the check.',
  );
  process.exit(1);
}
