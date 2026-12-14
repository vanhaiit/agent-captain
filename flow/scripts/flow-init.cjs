#!/usr/bin/env node
// `/flow init` helper: set a project up for the flow skill. Run from the project root.
//   node ~/.claude/skills/flow/scripts/flow-init.cjs --project <name> --repo <owner/name> \
//     [--approver-name <name> --approver-github <login>] [--approver-self] [--tracker <path>] [--auto-deliver] [--auto-pr] [--force]
// Without the approver flags the owner approves plans and PRs (approver.self = true).
// --force on an existing config changes only the keys the flags give (--approver-self switches back to the owner).
// Idempotent: existing files are kept (only --force rewrites .claude/flow.json); every step prints what it did.
'use strict';

const fs = require('fs');
const path = require('path');

const SKILL_DIR = path.resolve(__dirname, '..');
const ROOT = process.cwd();
const HOOK_SCRIPT = path.join(SKILL_DIR, 'scripts', 'tracker-step-reminder.cjs');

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

function writeConfig(args) {
  const file = path.join(ROOT, '.claude', 'flow.json');
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const given = ['approver-name', 'tracker', 'auto-deliver', 'auto-pr'].filter((k) => k in args);
  if (old && !args.force) {
    const note = given.length ? ` — ignored ${given.map((k) => `--${k}`).join(', ')}; add --force to apply them` : '; --force to update it';
    console.log(`  ⏭  .claude/flow.json exists (kept${note})`);
    return old;
  }
  // --force updates only what the flags give; every other key (lang, qaChecklist, …) is kept from the old file.
  const base = old || {
    approver: { name: 'owner', github: null, self: true },
    tracker: '.claude/flow/work-status.html',
    plansDir: 'plans',
    worktreesDir: '.claude/worktrees',
    autoDeliver: false,
    autoPR: false,
    qaChecklist: null,
    projectRules: null,
    commentStyle: null,
    lang: { chat: 'en', tracker: 'en', approver: 'en' },
  };
  const cfg = { ...base, project: args.project, repo: args.repo };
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
  console.log(`  ✅ .claude/flow.json written`);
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

/** Register the reminder hook in .claude/settings.local.json, keeping every existing setting. */
function registerHook() {
  const file = path.join(ROOT, '.claude', 'settings.local.json');
  let settings = {};
  if (fs.existsSync(file)) {
    try { settings = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { fail(`${file} is not valid JSON: ${e.message}`); }
  }
  settings.hooks = settings.hooks || {};
  const post = settings.hooks.PostToolUse = settings.hooks.PostToolUse || [];
  // Match this skill's own script path, not just the file name: a project may have its own hook with the same name.
  const present = post.some((m) => (m.hooks || []).some((h) => String(h.command || '').includes(HOOK_SCRIPT)));
  if (present) {
    console.log('  ⏭  reminder hook already registered');
    return;
  }
  post.push({ matcher: 'Bash|TaskStop', hooks: [{ type: 'command', command: `node "${HOOK_SCRIPT}"`, timeout: 10 }] });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');
  console.log('  ✅ reminder hook registered in .claude/settings.local.json');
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
  const cfgFile = path.join(ROOT, '.claude', 'flow.json');
  if (!fs.existsSync(cfgFile) || args.force) {
    for (const k of ['project', 'repo']) {
      if (!args[k]) fail(`missing --${k}`);
    }
    if (!/^[\w.-]+\/[\w.-]+$/.test(args.repo)) fail('--repo must be owner/name');
    if (!!args['approver-name'] !== !!args['approver-github']) fail('give both --approver-name and --approver-github, or neither (owner approves)');
  }
  console.log(`\nSetting up flow in ${ROOT}\n`);
  const cfg = writeConfig(args);
  createTracker(cfg);
  registerHook();
  excludeLocalPaths(cfg);
  console.log('\nDone. Start a new Claude Code session (or review /hooks) so the hook loads, then: /flow create "<description>" or /flow plan ISSUE-<n>\n');
}

main();
