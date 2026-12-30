// A product and its core. The core is one folder, copied whole and never edited in a product, so bringing it up to date is replacing that folder.
// What a product got is written beside its own files, in core.json. That is how an edit made to the core in a product is noticed.
import fs from 'node:fs'; import path from 'node:path'; import { hash } from '../app/shared.js'; import { tryGit } from './git.mjs';
export const CORE_COMMANDS = ['core', 'artifact'];
const under = (dir, d = '') => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? under(dir, d + e.name + '/') : [d + e.name]).sort() : [];
const prints = dir => Object.fromEntries(under(dir).map(f => [f, hash(fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'))]));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n'), version = core => read(path.join(core, 'versions.json')).newest, slash = f => f.replace(/\\/g, '/');
// What a person's browser needs. The rest of the core is for sessions.
const served = f => /^(builder\.js|(app|components|pages)\/.*\.(js|css))$/.test(f) && !f.endsWith('checks.js');
const text = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const page = (core, cfg) => fs.readFileSync(path.join(core, 'index.html'), 'utf8').replace(/<title>.*<\/title>/, () => `<title>${text(cfg.name)}</title>`).replace(/(<meta name="claude:search" content=")/, (_, a) => a + text(`${cfg.name}. ${cfg.about || ''} `));
// An ignored file would be missing from the next copy without a word.
const hidden = (repo, core) => { const r = tryGit(repo, 'check-ignore', '--no-index', ...under(core).map(f => path.join(core, f))); return r.ok ? r.out.split('\n').filter(Boolean) : []; };
function put(from, to) { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true }); }

export function coreWork(cmd, { o, home, core, stop }) {
  if (cmd === 'new') {
    if (!o.repo || !o.name) stop('A new Builder needs --repo, the product\'s repo, and --name, what the product is called.'); const repo = path.resolve(o.repo), to = path.join(repo, 'CoreBuilder'), at = path.join(repo, o.at || 'Builder');
    if (!tryGit(repo, 'rev-parse', 'HEAD').ok) stop(`${repo} is not a git repo with a first commit yet.`); if (fs.existsSync(at) && fs.readdirSync(at).length) stop(`${at} already holds something. Nothing was made.`);
    if (to !== core) { if (fs.existsSync(to)) stop(`${to} is already there. Run new from that one, or bring it up to date first.`); put(core, to); }
    fs.cpSync(path.join(core, 'new'), at, { recursive: true }); write(path.join(at, 'builder.json'), { name: o.name, about: o.about || '', main: o.main || 'main' }); write(path.join(at, 'core.json'), { version: version(to), files: prints(to) });
    const lost = hidden(repo, to); console.log(JSON.stringify({ result: 'MADE', core: slash(to), project: slash(at), ...(lost.length ? { warning: 'This repo ignores some files of the core. Let them in: ' + lost.map(slash).join(', ') } : {}), next: 'Run artifact, create the artifact from its files, and let it use the database and comments. guide.html says how.' }, null, 1)); return;
  }
  const cfg = read(path.join(home, 'builder.json'));
  if (cmd === 'core') {
    const note = path.join(home, 'core.json'); if (!fs.existsSync(note)) stop('This product makes the core. There is nothing to bring in.');
    const was = read(note), repo = tryGit(home, 'rev-parse', '--show-toplevel').out.trim(), to = path.resolve(repo, cfg.core || 'CoreBuilder'), mine = prints(core), there = prints(to), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // Copied by hand, or already the same: only the note is behind.
    if (same(mine, there)) { if (same(was.files, mine)) { console.log(JSON.stringify({ result: 'NOTHING NEW', version: version(core) })); return; } write(note, { version: version(core), files: mine }); console.log(JSON.stringify({ result: 'NOTED', from: was.version, version: version(core), next: 'Run the checks, then artifact.' }, null, 1)); return; }
    if (to === core) stop('Run this from the newer core, not from the one in this product. If the core here was edited, take the edit out and ask for it where the core is made.');
    const edited = [...new Set([...Object.keys(was.files), ...Object.keys(there)])].filter(f => was.files[f] !== there[f]); if (edited.length) stop(`NOTHING CHANGED. The core was edited in this product: ${edited.slice(0, 12).join(', ')}${edited.length > 12 ? ` and ${edited.length - 12} more` : ''}. The next core would undo that. Ask for it where the core is made.`);
    if (version(core) < was.version) stop(`NOTHING CHANGED. This product has version ${was.version}, and this core is version ${version(core)}.`);
    put(core, to); write(note, { version: version(core), files: mine }); const lost = hidden(repo, to); console.log(JSON.stringify({ result: 'BROUGHT IN', from: was.version, version: version(core), ...(lost.length ? { warning: 'This repo ignores: ' + lost.map(slash).join(', ') } : {}), next: 'Run the checks from the new core, then artifact.' }, null, 1)); return;
  }
  if (cmd === 'artifact') {
    const n = version(core), had = o.had ? fs.readFileSync(o.had, 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : [], before = Math.max(0, ...had.map(f => +f.match(/^v\/(\d+)\//)?.[1] || 0).filter(v => v < n)), out = path.resolve(o.out);
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), page(core, cfg)); write(path.join(out, 'versions.json'), { ...read(path.join(core, 'versions.json')), kept: [n, before].filter(Boolean) });
    const files = [...['index.html', 'versions.json'].map(f => ({ as: f, path: slash(path.join(out, f)) })), ...['start.js', 'guide.html'].map(f => ({ as: f, path: slash(path.join(core, f)) })), ...under(core).filter(served).map(f => ({ as: `v/${n}/${f}`, path: slash(path.join(core, f)) }))], as = new Set(files.map(f => f.as));
    console.log(JSON.stringify({ title: cfg.name, version: n, before: before || null, files, remove: had.filter(f => !as.has(f) && !(before && f.startsWith(`v/${before}/`))) }, null, 1));
  }
}
