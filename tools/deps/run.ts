// Runs the command-line tools that the dependency checks ask for data.
import { execFileSync } from 'node:child_process';

/** Large enough for `pnpm list --depth Infinity` and the bundle source maps. */
const maxBuffer = 256 * 1024 * 1024;

/**
 * Runs pnpm and returns what it prints. Under `pnpm run`, npm_execpath is the
 * pnpm that started the script, which also works on Windows, where a bare
 * "pnpm" is a shell script that Node cannot start without a shell.
 */
export function runPnpm(args: readonly string[], cwd: string): string {
  const pnpm = process.env.npm_execpath ?? 'pnpm';
  return /\.[cm]?js$/.test(pnpm)
    ? runNode([pnpm, ...args], cwd)
    : execFileSync(pnpm, args, { cwd, encoding: 'utf8', maxBuffer });
}

/** Runs a Node.js script with the Node.js that runs this check. */
export function runNode(args: readonly string[], cwd: string): string {
  return execFileSync(process.execPath, args, { cwd, encoding: 'utf8', maxBuffer });
}
