#!/usr/bin/env node
// Activates the git hooks in .githooks. pnpm runs this after every install
// as the "prepare" script, so a new clone needs no extra step.
import { execFileSync } from 'node:child_process';

try {
  execFileSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' });
} catch {
  // Not a git checkout, for example an unpacked archive, or git is missing.
  process.exit(0);
}
execFileSync('git', ['config', 'core.hooksPath', '.githooks']);
