#!/usr/bin/env node
// `/cap:init` helper: set a project up for the cap plugin. Run from the project root.
//   node "${CLAUDE_PLUGIN_ROOT}/scripts/cap-init.cjs" --project <name> --repo <owner/name> \
//     [--approver-name <name> --approver-github <login>] [--approver-self] [--tracker <path>] [--auto-deliver] [--auto-pr] [--force]
// Without the approver flags the owner approves plans and PRs (approver.self = true).
// --force on an existing config changes only the keys the flags give (--approver-self switches back to the owner).
// Idempotent: existing files are kept (only --force rewrites .claude/cap.json); every step prints what it did.
'use strict';

const fs = require('fs');
const path = require('path');

// Plugin root (this script lives in <plugin>/scripts). The reminder hook ships in <plugin>/hooks/hooks.json.
const SKILL_DIR = path.resolve(__dirname, '..');
const ROOT = process.cwd();

function parseArgs(argv) {
  const out = { force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') out.force = true;
    else if (a === '--auto-deliver' || a === '--auto-pr' || a === '--approver-self') out[a.slice(2)] = true;
    else if (a.startsWith('--')) out[a.slice(2)] = argv[++i];
  }
  return out;
}

function fail(msg) {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}

/** Local time as "YYYY-MM-DD HH:MM UTC+hh:mm" for the tracker's Updated stamp. */
function stamp() {
  const d = new Date();
  const p = (n) => String(Math.abs(n)).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
    + ` UTC${off >= 0 ? '+' : '-'}${p(Math.trunc(off / 60))}:${p(off % 60)}`;
}

const SCHEMA_VERSION = 1;
const SLOTS = ['clarify', 'plan', 'code', 'review'];

/** Fill keys added by cap (engines, schemaVersion) without touching the others. */
function withCapKeys(cfg) {
  const engines = { ...(cfg.engines || {}) };
  for (const s of SLOTS) if (!engines[s]) engines[s] = 'builtin';
  return { schemaVersion: SCHEMA_VERSION, ...cfg, engines };
}

/**
 * Convert an old flow config: .claude/flow.json → .claude/cap.json (values kept, engines all builtin),
 * and move a tracker at .claude/flow/work-status.html to .claude/cap/work-status.html.
 * Runs only when cap.json does not exist yet; the old files are left in place (renamed tracker aside).
 */
function migrateFromFlow() {
  const capFile = path.join(ROOT, '.claude', 'cap.json');
  const flowFile = path.join(ROOT, '.claude', 'flow.json');
  if (fs.existsSync(capFile) || !fs.existsSync(flowFile)) return;
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(flowFile, 'utf8')); } catch (e) { fail(`${flowFile} is not valid JSON: ${e.message}`); }
  const oldTracker = '.claude/flow/work-status.html';
  const newTracker = '.claude/cap/work-status.html';
  if (cfg.tracker === oldTracker && fs.existsSync(path.join(ROOT, oldTracker)) && !fs.existsSync(path.join(ROOT, newTracker))) {
    fs.mkdirSync(path.join(ROOT, '.claude', 'cap'), { recursive: true });
    fs.renameSync(path.join(ROOT, oldTracker), path.join(ROOT, newTracker));
    cfg.tracker = newTracker;
    console.log(`  ✅ tracker moved: ${oldTracker} → ${newTracker}`);
  }
  fs.writeFileSync(capFile, JSON.stringify(withCapKeys(cfg), null, 2) + '\n');
  console.log('  ✅ .claude/flow.json converted to .claude/cap.json (engines: all builtin); flow.json left in place');
}

function writeConfig(args) {
  const file = path.join(ROOT, '.claude', 'cap.json');
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const given = ['approver-name', 'tracker', 'auto-deliver', 'auto-pr'].filter((k) => k in args);
  if (old && !args.force) {
    const note = given.length ? ` — ignored ${given.map((k) => `--${k}`).join(', ')}; add --force to apply them` : '; --force to update it';
    const filled = withCapKeys(old);
    if (JSON.stringify(filled) !== JSON.stringify(old)) fs.writeFileSync(file, JSON.stringify(filled, null, 2) + '\n');
    console.log(`  ⏭  .claude/cap.json exists (kept${note})`);
    return filled;
  }
  // --force updates only what the flags give; every other key (lang, qaChecklist, …) is kept from the old file.
  const base = old || {
    approver: { name: 'owner', github: null, self: true },
    tracker: '.claude/cap/work-status.html',
    plansDir: 'plans',
    worktreesDir: '.claude/worktrees',
    autoDeliver: false,
    autoPR: false,
    qaChecklist: null,
    projectRules: null,
    commentStyle: null,
    lang: { chat: 'en', tracker: 'en', approver: 'en' },
  };
  const cfg = withCapKeys({ ...base, project: args.project, repo: args.repo });
  if (args['approver-name']) {
    cfg.approver = { name: args['approver-name'], github: String(args['approver-github']).replace(/^@/, ''), self: false };
  } else if (args['approver-self']) {
    cfg.approver = { name: 'owner', github: null, self: true };
  }
  if (args.tracker) cfg.tracker = args.tracker;
  if (args['auto-deliver']) cfg.autoDeliver = true;
  if (args['auto-pr']) cfg.autoPR = true;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
  console.log(`  ✅ .claude/cap.json written`);
  return cfg;
}

/** Create the tracker from the template: project values filled in, sample issue row removed. */
function createTracker(cfg) {
  const file = path.join(ROOT, cfg.tracker);
  if (fs.existsSync(file)) {
    console.log(`  ⏭  tracker ${cfg.tracker} exists (kept)`);
    return;
  }
  const [owner, repo] = cfg.repo.split('/');
  let html = fs.readFileSync(path.join(SKILL_DIR, 'assets', 'tracker-template.html'), 'utf8');
  const a = html.indexOf('<tr class="irow');
  const b = html.indexOf('</tr>', a);
  if (a < 0 || b < 0) fail('tracker template has no sample issue row');
  html = html.slice(0, a) + html.slice(b + '</tr>'.length);
  html = html
    .replace('{{YYYY-MM-DD HH:MM}} · 1 issues', `${stamp()} · 0 issues`)
    .replace('<span class="pill you"><b>1</b>', '<span class="pill you"><b>0</b>')
    .split('{{PROJECT}}').join(cfg.project)
    .split('{{OWNER}}').join(owner)
    .split('{{REPO}}').join(repo)
    .split('{{PROJECT_DIR}}').join(ROOT);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  console.log(`  ✅ tracker created: ${cfg.tracker}`);
}

/** Keep worktrees, local settings and the tracker out of git without touching the shared .gitignore. */
function excludeLocalPaths(cfg) {
  const exclude = path.join(ROOT, '.git', 'info', 'exclude');
  if (!fs.existsSync(path.join(ROOT, '.git'))) {
    console.log('  ⏭  not a git checkout root: .git/info/exclude skipped');
    return;
  }
  const current = fs.existsSync(exclude) ? fs.readFileSync(exclude, 'utf8') : '';
  const want = [`/${cfg.worktreesDir.replace(/^\/+|\/+$/g, '')}/`, '/.claude/settings.local.json', `/${cfg.tracker.replace(/^\/+/, '')}`];
  const missing = want.filter((l) => !current.split('\n').includes(l));
  if (!missing.length) {
    console.log('  ⏭  .git/info/exclude already lists worktrees, local settings and the tracker');
    return;
  }
  fs.mkdirSync(path.dirname(exclude), { recursive: true });
  fs.appendFileSync(exclude, (current && !current.endsWith('\n') ? '\n' : '') + missing.join('\n') + '\n');
  console.log(`  ✅ .git/info/exclude += ${missing.join(', ')}`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  migrateFromFlow();
  const cfgFile = path.join(ROOT, '.claude', 'cap.json');
  if (!fs.existsSync(cfgFile) || args.force) {
    for (const k of ['project', 'repo']) {
      if (!args[k]) fail(`missing --${k}`);
    }
    if (!/^[\w.-]+\/[\w.-]+$/.test(args.repo)) fail('--repo must be owner/name');
    if (!!args['approver-name'] !== !!args['approver-github']) fail('give both --approver-name and --approver-github, or neither (owner approves)');
  }
  console.log(`\nSetting up cap in ${ROOT}\n`);
  const cfg = writeConfig(args);
  createTracker(cfg);
  excludeLocalPaths(cfg);
  console.log('\nDone. Next: /cap:create "<description>" or /cap:plan ISSUE-<n>\n');
}

main();
