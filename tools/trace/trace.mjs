#!/usr/bin/env node
// Traceability checker. Rules: docs/01-process/process-handbook.md, sections 2 to 5.
import { readFileSync, readdirSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';

const opt = { root: process.cwd(), matrix: null, next: null, strict: false };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--root') opt.root = resolve(argv[++i]);
  else if (a === '--matrix') opt.matrix = argv[++i];
  else if (a === '--next') opt.next = argv[++i];
  else if (a === '--strict') opt.strict = true;
  else if (a === '--help' || a === '-h') {
    usage();
    process.exit(0);
  } else {
    console.error(`Unknown argument: ${a}`);
    usage();
    process.exit(2);
  }
}
function usage() {
  console.log(
    'Usage: node tools/trace/trace.mjs [--matrix <file>] [--next <PREFIX>] [--strict] [--root <dir>]',
  );
}

const SCAN_DIRS = ['docs/02-stakeholder', 'docs/03-system', 'docs/04-software', 'docs/05-test'];
const LEVELS = {
  BG: {
    re: /^BG-\d{3}$/,
    parent: null,
    child: 'STK',
    shall: false,
    priority: false,
    verification: false,
  },
  STK: {
    re: /^STK-\d{3}$/,
    parent: 'BG',
    child: 'SYS',
    shall: true,
    priority: true,
    verification: false,
  },
  SYS: {
    re: /^SYS-\d{3}$/,
    parent: 'STK',
    child: 'SWR',
    shall: true,
    priority: true,
    verification: true,
  },
  SWR: {
    re: /^SWR-[A-Z]{2,4}-\d{3}$/,
    parent: 'SYS',
    child: null,
    shall: true,
    priority: true,
    verification: true,
  },
};
const TC_RE = /^TC-[A-Z]{2,4}-\d{3}$/;
const SOURCE_RE = /^(?:(?:D|Q|A|ADR|RISK)-\d{3}|OPP-\d{2})$/;
const NEXT_RE = /^(?:BG|STK|SYS|SWR-[A-Z]{2,4}|TC-[A-Z]{2,4})$/;
const REQ_STATUS = ['draft', 'review', 'approved', 'implemented', 'verified', 'deprecated'];
const TC_STATUS = ['draft', 'approved', 'passed', 'failed', 'blocked'];
const PRIORITY = ['must', 'should', 'could', 'wont'];
const VERIFICATION = ['test', 'inspection', 'analysis', 'demonstration'];
const PHASE = ['pilot', 'launch', 'later'];
const APPROVED_OR_LATER = ['approved', 'implemented', 'verified'];

const errors = [];
const warnings = [];
const err = (loc, msg) => errors.push(`${loc}: ${msg}`);
const warn = (loc, msg) => warnings.push(`${loc}: ${msg}`);
const list = (v) =>
  v
    ? v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
const levelOf = (id) => Object.keys(LEVELS).find((k) => LEVELS[k].re.test(id)) ?? null;
const cell = (v) => String(v ?? '').replace(/\|/g, '\\|');

function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

// Parse every ```req and ```test block in the scanned folders.
const parsed = [];
for (const d of SCAN_DIRS) {
  for (const file of walk(join(opt.root, d))) {
    const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const rel = relative(opt.root, file).replace(/\\/g, '/');
    const fence = /^```(req|test)[ \t]*\n([\s\S]*?)^```[ \t]*$/gm;
    let m;
    while ((m = fence.exec(text))) {
      const loc = `${rel}:${text.slice(0, m.index).split('\n').length}`;
      const attrs = {};
      for (const raw of m[2].split('\n')) {
        const l = raw.trim();
        if (!l) continue;
        const i = l.indexOf(':');
        if (i < 1) {
          err(loc, `invalid attribute line "${l}"`);
          continue;
        }
        attrs[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
      }
      const before = text.slice(0, m.index);
      const h =
        before.startsWith('#') && before.lastIndexOf('\n#') < 0 ? 0 : before.lastIndexOf('\n#') + 1;
      const section = h > 0 || before.startsWith('#') ? before.slice(h) : '';
      const nl = section.indexOf('\n');
      parsed.push({
        kind: m[1],
        attrs,
        loc,
        heading: nl >= 0 ? section.slice(0, nl) : section,
        statement: nl >= 0 ? section.slice(nl + 1).trim() : '',
      });
    }
  }
}

const byId = new Map();
for (const it of parsed) {
  const id = it.attrs.id;
  if (!id) {
    err(it.loc, `${it.kind} block without id`);
    continue;
  }
  if (byId.has(id)) {
    err(it.loc, `duplicate id ${id}, first defined at ${byId.get(id).loc}`);
    continue;
  }
  it.id = id;
  byId.set(id, it);
}
const reqs = [...byId.values()].filter((i) => i.kind === 'req');
const tests = [...byId.values()].filter((i) => i.kind === 'test');

if (opt.next) {
  const prefix = opt.next.replace(/-$/, '');
  if (!NEXT_RE.test(prefix)) {
    console.error(`Invalid prefix ${opt.next}. Use BG, STK, SYS, SWR-XX or TC-XX.`);
    process.exit(2);
  }
  let max = 0;
  for (const id of byId.keys()) {
    if (id.startsWith(`${prefix}-`)) {
      const n = Number(id.slice(prefix.length + 1));
      if (Number.isInteger(n)) max = Math.max(max, n);
    }
  }
  console.log(`${prefix}-${String(max + 1).padStart(3, '0')}`);
  process.exit(0);
}

for (const r of reqs) {
  const a = r.attrs;
  r.level = levelOf(r.id);
  r.parents = list(a.parents);
  if (!r.level) {
    err(r.loc, `malformed requirement id ${r.id}`);
    continue;
  }
  const L = LEVELS[r.level];
  if (!r.heading.includes(r.id)) warn(r.loc, `${r.id}: the heading should start with the id`);
  if (!a.title) err(r.loc, `${r.id}: missing title`);
  if (!r.statement) err(r.loc, `${r.id}: missing statement between heading and attribute block`);
  if (!REQ_STATUS.includes(a.status))
    err(r.loc, `${r.id}: status must be one of ${REQ_STATUS.join(', ')}`);
  if (L.priority && !PRIORITY.includes(a.priority))
    err(r.loc, `${r.id}: priority must be one of ${PRIORITY.join(', ')}`);
  if (L.verification && !VERIFICATION.includes(a.verification))
    err(r.loc, `${r.id}: verification must be one of ${VERIFICATION.join(', ')}`);
  if (L.shall && r.statement && !/\bshall\b/i.test(r.statement))
    warn(r.loc, `${r.id}: the statement should use "shall"`);
  if (a.phase && !PHASE.includes(a.phase))
    err(r.loc, `${r.id}: phase must be one of ${PHASE.join(', ')}`);
  if (['STK', 'SYS'].includes(r.level) && !a.phase) warn(r.loc, `${r.id}: missing phase`);
  if (r.level === 'BG' && !a.measure) warn(r.loc, `${r.id}: missing measure`);
  if (r.level !== 'BG' && !a.rationale) warn(r.loc, `${r.id}: missing rationale`);
  for (const s of list(a.sources))
    if (!SOURCE_RE.test(s)) warn(r.loc, `${r.id}: unrecognised source ${s}`);
  if (!L.parent) {
    if (r.parents.length) err(r.loc, `${r.id}: business goals have no parents`);
    continue;
  }
  if (!r.parents.length) err(r.loc, `${r.id}: needs at least one ${L.parent} parent`);
  for (const p of r.parents) {
    const pr = byId.get(p);
    if (!pr || pr.kind !== 'req') err(r.loc, `${r.id}: parent ${p} does not exist`);
    else if (levelOf(p) !== L.parent) err(r.loc, `${r.id}: parent ${p} must be a ${L.parent}`);
    else if (pr.attrs.status === 'deprecated' && a.status !== 'deprecated')
      warn(r.loc, `${r.id}: parent ${p} is deprecated`);
  }
}

for (const t of tests) {
  const a = t.attrs;
  t.verifies = list(a.verifies);
  if (!TC_RE.test(t.id)) err(t.loc, `malformed test case id ${t.id}`);
  if (!a.title) err(t.loc, `${t.id}: missing title`);
  if (!TC_STATUS.includes(a.status))
    err(t.loc, `${t.id}: status must be one of ${TC_STATUS.join(', ')}`);
  if (!t.verifies.length) err(t.loc, `${t.id}: must verify at least one SYS or SWR`);
  for (const v of t.verifies) {
    const r = byId.get(v);
    if (!r || r.kind !== 'req') err(t.loc, `${t.id}: verifies unknown requirement ${v}`);
    else if (!['SYS', 'SWR'].includes(levelOf(v)))
      err(t.loc, `${t.id}: can only verify SYS or SWR, not ${v}`);
  }
}

const children = new Map();
const testsOf = new Map();
const push = (map, k, v) => (map.get(k) ?? map.set(k, []).get(k)).push(v);
for (const r of reqs) for (const p of r.parents ?? []) push(children, p, r.id);
for (const t of tests) for (const v of t.verifies ?? []) push(testsOf, v, t);

// Coverage gaps are expected while the level below is being written, so they
// are grouped into one warning line per rule instead of one line per id.
const gaps = new Map();
for (const r of reqs) {
  if (!r.level || r.attrs.status === 'deprecated') continue;
  const st = r.attrs.status;
  const L = LEVELS[r.level];
  const tcs = testsOf.get(r.id) ?? [];
  if (L.child && APPROVED_OR_LATER.includes(st) && !(children.get(r.id) ?? []).length)
    push(gaps, `${st} ${r.level} without ${L.child} children`, r.id);
  if (!['SYS', 'SWR'].includes(r.level)) continue;
  if (['implemented', 'verified'].includes(st) && !tcs.length)
    err(r.loc, `${r.id}: ${st} but no test case verifies it`);
  else if (st === 'approved' && !tcs.length)
    push(gaps, `approved ${r.level} without test cases`, r.id);
  if (st === 'verified' && tcs.length && !tcs.some((t) => t.attrs.status === 'passed'))
    err(r.loc, `${r.id}: verified but no test case has passed`);
}

if (opt.matrix) {
  const order = Object.keys(LEVELS);
  const rows = reqs
    .filter((r) => r.level)
    .sort((x, y) => order.indexOf(x.level) - order.indexOf(y.level) || x.id.localeCompare(y.id));
  let md = `# Traceability matrix\n\nGenerated ${new Date().toISOString()} by tools/trace/trace.mjs. Do not edit.\n\n`;
  md +=
    '| ID | Title | Status | Priority | Phase | Parents | Children | Test cases |\n|---|---|---|---|---|---|---|---|\n';
  for (const r of rows) {
    const tcs = (testsOf.get(r.id) ?? []).map((t) => `${t.id} (${t.attrs.status})`).join(', ');
    md += `| ${r.id} | ${cell(r.attrs.title)} | ${cell(r.attrs.status)} | ${cell(r.attrs.priority)} | ${cell(r.attrs.phase)} | ${r.parents.join(', ')} | ${(children.get(r.id) ?? []).join(', ')} | ${tcs} |\n`;
  }
  md += '\n## Test cases\n\n| ID | Title | Status | Verifies |\n|---|---|---|---|\n';
  for (const t of [...tests].sort((x, y) => x.id.localeCompare(y.id))) {
    md += `| ${t.id} | ${cell(t.attrs.title)} | ${cell(t.attrs.status)} | ${t.verifies.join(', ')} |\n`;
  }
  const out = resolve(opt.root, opt.matrix);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, md);
  console.log(`Matrix written to ${relative(opt.root, out).replace(/\\/g, '/')}`);
}

for (const w of warnings) console.log(`WARN  ${w}`);
let gapCount = 0;
for (const [rule, ids] of gaps) {
  gapCount += ids.length;
  console.log(`WARN  ${ids.length} ${rule}: ${ids.join(', ')}`);
}
for (const e of errors) console.log(`ERROR ${e}`);
const counts = Object.keys(LEVELS)
  .map((k) => `${k} ${reqs.filter((r) => r.level === k).length}`)
  .join(', ');
const total = warnings.length + gapCount;
console.log(
  `Trace: ${counts}, TC ${tests.length}. ${errors.length} error(s), ${total} warning(s), of which ${gapCount} coverage gaps.`,
);
process.exit(errors.length || (opt.strict && total) ? 1 : 0);
