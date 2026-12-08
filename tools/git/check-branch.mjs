#!/usr/bin/env node
// Branch name checker. Rules: docs/01-process/process-handbook.md, section 8.
const name = process.argv[2];
if (!name) {
  console.error('Usage: check-branch.mjs <branch-name>');
  process.exit(2);
}
const OK =
  /^(?:main|release\/RB\d{3}|(?:feat|fix|req|docs|test|refactor|perf|build|ci|chore|spike|hotfix)\/[A-Za-z0-9][A-Za-z0-9._-]*)$/;
if (OK.test(name)) {
  console.log(`Branch name OK: ${name}`);
  process.exit(0);
}
console.error(
  `Invalid branch name "${name}". Use <type>/<ref>-<slug> (for example feat/WP-012-exam-timer) or release/RBnnn.`,
);
process.exit(1);
