// A product and its core. The core is one folder, copied whole and never edited in a product, so bringing it up to date is replacing that folder.
// What a repo got is written in Builders/core.json. That is how an edit made to the core in a product is noticed.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { hash } from '../app/shared.js'; import { git, tryGit } from './git.mjs';
export const CORE_COMMANDS = ['core', 'artifact'];
const under = (dir, d = '') => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? under(dir, d + e.name + '/') : [d + e.name]).sort() : [];
const prints = dir => Object.fromEntries(under(dir).map(f => [f, hash(fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'))]));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
export const version = core => read(path.join(core, 'versions.json')).newest;
const slash = f => f.replace(/\\/g, '/');
// What the artifact may do: keep the design in its database, which only its owner changes, wake the session, and use the keys the Builder uses.
const USES = { db: { rules: [{ path: '', read: 'view', write: 'owner' }] }, comments: {}, ui: { claims: 'all' } };
// What a person's browser needs. The rest of the core is for sessions.
const served = f => /^(builder\.js|(app|components|pages)\/.*\.(js|css))$/.test(f) && !f.endsWith('checks.js');
const text = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const page = (core, cfg) => fs.readFileSync(path.join(core, 'index.html'), 'utf8').replace(/<title>.*<\/title>/, () => `<title>${text(cfg.name)}</title>`).replace(/(<meta name="claude:search" content=")/, (_, a) => a + text(`${cfg.name}. ${cfg.about ? cfg.about + ' ' : ''}${cfg.id ? `Builder id ${cfg.id}. ` : ''}`));
// An ignored file would be missing from the next copy without a word.
const hidden = (repo, core) => { const r = tryGit(repo, 'check-ignore', '--no-index', ...under(core).map(f => path.join(core, f))); return r.ok ? r.out.split('\n').filter(Boolean) : []; };
function put(from, to) { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true }); }

// A repo has one core and any number of Builders, each in Builders/<its name>. What the repo got of the core is noted once, for all of them.
export const noteOf = repo => path.join(repo, 'Builders', 'core.json');
// What was changed in the core of this repo since it came in.
export function edited(repo, core) { const was = read(noteOf(repo)).files, there = prints(core); return [...new Set([...Object.keys(was), ...Object.keys(there)])].filter(f => was[f] !== there[f]); }
const folderFor = name => name.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
export const buildersIn = repo => git(repo, '-c', 'core.quotePath=false', 'ls-files', '-co', '--exclude-standard').split('\n').filter(f => path.posix.basename(f) === 'builder.json' && !f.startsWith('CoreBuilder/') && fs.existsSync(path.join(repo, f))).map(f => ({ at: path.join(repo, path.dirname(f)), name: read(path.join(repo, f)).name, main: read(path.join(repo, f)).main }));
// The branch that finished work goes to. Not simply the one somebody is on: that may be a branch for one piece of work.
const mainOf = (repo, others, now) => others[0]?.main || tryGit(repo, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD').out.match(/^origin\/(.+)$/)?.[1] || ['origin/main', 'origin/master', 'main', 'master'].find(b => tryGit(repo, 'rev-parse', '--verify', '-q', b.includes('/') ? 'refs/remotes/' + b : 'refs/heads/' + b).ok)?.replace('origin/', '') || now;
// Starts a Builder in a folder, whatever is there: nothing, files, a repo, or a repo that has Builders already. It only adds. Run again, it does what is still missing.
function start({ o, core, stop }) {
  if (!o.repo || !o.name) stop('A new Builder needs --repo, the folder that is or becomes the repo, and --name, what the product is called.'); const repo = path.resolve(o.repo), to = path.join(repo, 'CoreBuilder'), did = [], note = noteOf(repo), same = (a, b) => a.toLowerCase() === b.toLowerCase(); if (!folderFor(o.name)) stop('The name needs a letter or a number.');
  if (fs.existsSync(repo) && !fs.statSync(repo).isDirectory()) stop(`${repo} is a file, not a folder.`); const inside = fs.existsSync(repo) ? tryGit(repo, 'rev-parse', '--show-prefix') : { ok: false }; if (inside.ok && inside.out.trim()) stop(`${repo} is inside another repo, ${git(repo, 'rev-parse', '--show-toplevel')}. Name that one with --repo. It can hold more than one Builder.`);
  const all = inside.ok ? buildersIn(repo) : [], known = all.find(b => same(b.name, o.name)), at = known?.at || path.join(repo, 'Builders', folderFor(o.name)), others = all.filter(b => b !== known).map(b => b.name); if (!known && fs.existsSync(at) && fs.readdirSync(at).length) stop(`${at} already holds something. Nothing was made.`);
  if (to !== core && fs.existsSync(to) && !fs.existsSync(note) && JSON.stringify(prints(to)) !== JSON.stringify(prints(core))) stop(`${to} is already there, and is not this core. Nothing was made.`);
  if (!inside.ok) { fs.mkdirSync(repo, { recursive: true }); git(repo, 'init', '-q', '-b', o.main || 'main'); did.push('Made it a Git repo'); }
  const branch = git(repo, 'branch', '--show-current'); if (!branch) stop('This repo is on no branch. Switch to one first.');
  const rel = f => slash(path.relative(repo, f)), inHead = f => tryGit(repo, 'cat-file', '-e', 'HEAD:' + rel(f)).ok, first = !tryGit(repo, 'rev-parse', 'HEAD').ok, lines = path.join(repo, '.gitattributes'), mine = [];
  if (first) { if (!fs.existsSync(lines)) { fs.writeFileSync(lines, '# One line ending for everybody, so that a file nobody touched never looks changed.\n* text=auto eol=lf\n*.bat text eol=crlf\n*.cmd text eol=crlf\n'); did.push('Set one line ending for the repo'); } if (fs.readFileSync(lines, 'utf8').startsWith('# One line ending for everybody')) mine.push(rel(lines)); }
  // The core that is there stays, also when this one is newer: the other Builders use it too.
  if (to !== core && !fs.existsSync(note)) { put(core, to); fs.mkdirSync(path.dirname(note), { recursive: true }); write(note, { version: version(to), files: prints(to) }); did.push('Put the core in'); }
  if (!known) { fs.cpSync(path.join(core, 'new'), at, { recursive: true }); write(path.join(at, 'builder.json'), { name: o.name, id: crypto.randomUUID(), about: o.about || '', main: o.main || (first ? branch : mainOf(repo, all, branch)) }); did.push('Made the Builder'); }
  // These files go in here, and nothing else does. The Builder's Commit button takes only code that a build has tested, and the core was tested where it is made.
  if (fs.existsSync(note) && !inHead(note)) mine.push('CoreBuilder', rel(note)); if (!inHead(path.join(at, 'builder.json'))) mine.push(rel(at));
  const lost = mine.includes('CoreBuilder') ? hidden(repo, to) : [], cfg = read(path.join(at, 'builder.json')); let left = '';
  if (mine.some(f => f !== '.gitattributes')) { const add = tryGit(repo, 'add', '-f', '--', ...mine), c = add.ok ? tryGit(repo, 'commit', '-q', '-m', `Add the Builder for ${cfg.name}` + (o.sign ? '\n\n' + o.sign : ''), '--only', '--', ...mine) : add; if (c.ok) did.push('Committed it, on ' + branch); else { tryGit(repo, 'reset', '-q', '--', ...mine); left = 'Git did not commit it: ' + c.out.trim().split('\n').slice(0, 3).join(' '); } }
  const waiting = git(repo, 'status', '--porcelain').split('\n').filter(Boolean).length, has = version(to), newer = version(core) > has;
  console.log(JSON.stringify({ result: left ? 'NOT COMMITTED' : did.length ? 'MADE' : 'ALREADY HERE', did, id: cfg.id, branch, main: cfg.main, core: slash(to), project: slash(at), origin: tryGit(repo, 'remote', 'get-url', 'origin').ok, ...(others.length ? { others } : {}), ...(newer ? { newer: `This repo has version ${has} of the core, and version ${version(core)} is out. The Builders here share it, so it was left as it is` } : {}), ...(left ? { left } : {}), ...(waiting && !left ? { untouched: `${waiting} other file${waiting === 1 ? ' is' : 's are'} not committed. Nothing was done to ${waiting === 1 ? 'it' : 'them'}` } : {}), ...(lost.length ? { warning: 'This repo ignores some files of the core, so they were added all the same: ' + lost.map(slash).slice(0, 8).join(', ') } : {}), next: left ? 'Put that right, and run new again.' : 'Run artifact. Use the artifact that is there already, or create it from the files, and let it use what it says.' }, null, 1)); if (left) process.exitCode = 2;
}

export function coreWork(cmd, { o, home, core, stop }) {
  if (cmd === 'new') return start({ o, core, stop });
  const cfg = read(path.join(home, 'builder.json'));
  if (cmd === 'core') {
    const repo = tryGit(home, 'rev-parse', '--show-toplevel').out.trim(), note = noteOf(repo); if (!fs.existsSync(note)) stop('This product makes the core. There is nothing to bring in.');
    const was = read(note), to = path.resolve(repo, cfg.core || 'CoreBuilder'), mine = prints(core), there = prints(to), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // Copied by hand, or already the same: only the note is behind.
    if (same(mine, there)) { if (same(was.files, mine)) { console.log(JSON.stringify({ result: 'NOTHING NEW', version: version(core) })); return; } write(note, { version: version(core), files: mine }); console.log(JSON.stringify({ result: 'NOTED', from: was.version, version: version(core), next: 'Run artifact. The core was tested where it is made, so do not test it here.' }, null, 1)); return; }
    if (to === core) stop('Run this from the newer core, not from the one in this product. If the core here was edited, take the edit out and ask for it where the core is made.');
    const own = edited(repo, to); if (own.length) stop(`NOTHING CHANGED. The core was edited in this product: ${own.slice(0, 12).join(', ')}${own.length > 12 ? ` and ${own.length - 12} more` : ''}. The next core would undo that. Ask for it where the core is made.`);
    if (version(core) < was.version) stop(`NOTHING CHANGED. This product has version ${was.version}, and this core is version ${version(core)}.`);
    put(core, to); write(note, { version: version(core), files: mine }); const lost = hidden(repo, to); console.log(JSON.stringify({ result: 'BROUGHT IN', from: was.version, version: version(core), ...(lost.length ? { warning: 'This repo ignores: ' + lost.map(slash).join(', ') } : {}), next: 'Run check on each Builder in this repo, then artifact. The core was tested where it is made, so do not test it here.' }, null, 1)); return;
  }
  if (cmd === 'artifact') {
    const n = version(core), had = o.had ? fs.readFileSync(o.had, 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : [], before = Math.max(0, ...had.map(f => +f.match(/^v\/(\d+)\//)?.[1] || 0).filter(v => v < n)), out = path.resolve(o.out);
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), page(core, cfg)); write(path.join(out, 'versions.json'), { ...read(path.join(core, 'versions.json')), kept: [n, before].filter(Boolean) });
    const files = [...['index.html', 'versions.json'].map(f => ({ as: f, path: slash(path.join(out, f)) })), ...['start.js', 'guide.html'].map(f => ({ as: f, path: slash(path.join(core, f)) })), ...under(core).filter(served).map(f => ({ as: `v/${n}/${f}`, path: slash(path.join(core, f)) }))], as = new Set(files.map(f => f.as));
    console.log(JSON.stringify({ title: cfg.name, icon: 'design', id: cfg.id, uses: USES, version: n, before: before || null, files, remove: had.filter(f => !as.has(f) && !(before && f.startsWith(`v/${before}/`))) }, null, 1));
  }
}
