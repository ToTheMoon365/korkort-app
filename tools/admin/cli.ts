// The business owner's admin scripts in the pilot (ADR-001): `pnpm admin`.
// See tools/admin/README.md.
import { homedir } from 'node:os';
import path from 'node:path';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';

import { runAdmin } from './admin.ts';

const configHome = process.env.XDG_CONFIG_HOME ?? path.join(homedir(), '.config');

process.exitCode = await runAdmin(process.argv.slice(2), {
  fetch,
  async ask(question) {
    const terminal = createInterface({ input: stdin, output: stdout });
    try {
      return await terminal.question(question);
    } finally {
      terminal.close();
    }
  },
  print(line) {
    console.log(line);
  },
  sessionFile: path.join(configHome, 'teoriproffs', 'admin-session.json'),
  apiUrl: process.env.TEORIPROFFS_API_URL,
});
