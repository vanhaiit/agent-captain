#!/usr/bin/env node
// `/cap:init` helper: list the skills and commands installed on this machine that can fit each cap slot.
//   node scan-installed-skills.cjs [--project <dir>] [--home <dir>]
// Prints JSON { clarify: [...], plan: [...], code: [...], review: [...] }; each entry is
// { id, source, by } where `by` is "name" (keyword in the skill's name) or "description".
// Name matches come first. Read-only: it never writes anything.
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

// Keywords per slot, matched case-insensitively as whole words against a skill's name, then its description.
const SLOT_KEYWORDS = {
  clarify: ['brainstorm', 'clarify', 'specify'],
  plan: ['plan'],
  code: ['implement', 'cook', 'execute'],
  review: ['review'],
};

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[++i];
  return out;
}

/** Read `name` and `description` from a markdown file's frontmatter; {} when there is none. */
function frontmatter(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (_) { return {}; }
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const get = (key) => {
    const r = m[1].match(new RegExp(`^${key}:\\s*(.*)$`, 'm'));
    return r ? r[1].trim().replace(/^["']|["']$/g, '') : '';
  };
  return { name: get('name'), description: get('description') };
}

function listDirs(dir) {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch (_) { return []; }
}

/** Command files (*.md) under dir, recursively; id = relative path without .md, "/" turned into ":". */
function listCommands(dir, prefix) {
  const out = [];
  const walk = (d, rel) => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p, rel ? `${rel}:${e.name}` : e.name);
      else if (e.name.endsWith('.md')) {
        const base = e.name.slice(0, -3);
        out.push({ id: prefix + (rel ? `${rel}:${base}` : base), file: p });
      }
    }
  };
  walk(dir, '');
  return out;
}

/** Skills (<dir>/<name>/SKILL.md); id = frontmatter name, else the folder name, with an optional plugin prefix. */
function listSkills(dir, prefix) {
  return listDirs(dir)
    .map((n) => ({ folder: n, file: path.join(dir, n, 'SKILL.md') }))
    .filter((s) => fs.existsSync(s.file))
    .map((s) => ({ id: prefix + (frontmatter(s.file).name || s.folder), file: s.file }));
}

/** Every installed skill / command: user level, project level, and installed plugins (except cap itself). */
function collect(home, project) {
  const found = [];
  const add = (items, source) => items.forEach((it) => found.push({ ...it, source }));
  add(listSkills(path.join(home, '.claude', 'skills'), ''), 'user skill');
  add(listCommands(path.join(home, '.claude', 'commands'), ''), 'user command');
  add(listSkills(path.join(project, '.claude', 'skills'), ''), 'project skill');
  add(listCommands(path.join(project, '.claude', 'commands'), ''), 'project command');
  let installed = {};
  try { installed = JSON.parse(fs.readFileSync(path.join(home, '.claude', 'plugins', 'installed_plugins.json'), 'utf8')).plugins || {}; } catch (_) { /* no plugins */ }
  for (const [key, installs] of Object.entries(installed)) {
    const plugin = key.split('@')[0];
    if (plugin === 'cap') continue;
    for (const inst of installs || []) {
      if (!inst.installPath) continue;
      add(listSkills(path.join(inst.installPath, 'skills'), `${plugin}:`), `plugin ${plugin}`);
      add(listCommands(path.join(inst.installPath, 'commands'), `${plugin}:`), `plugin ${plugin}`);
    }
  }
  return found;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const home = args.home || os.homedir();
  const project = args.project || process.cwd();
  const seen = new Set();
  const items = collect(home, project).filter((it) => (seen.has(it.id) ? false : seen.add(it.id)));
  const result = {};
  for (const [slot, words] of Object.entries(SLOT_KEYWORDS)) {
    const byName = [];
    const byDesc = [];
    for (const it of items) {
      const fm = frontmatter(it.file);
      const name = it.id.toLowerCase();
      const desc = (fm.description || '').toLowerCase();
      // Whole words only: "review" must not match "preview", "implement" must not match "implementation".
      const hit = (text) => words.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text));
      if (hit(name)) byName.push({ id: it.id, source: it.source, by: 'name' });
      else if (hit(desc)) byDesc.push({ id: it.id, source: it.source, by: 'description' });
    }
    result[slot] = byName.concat(byDesc);
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

main();
