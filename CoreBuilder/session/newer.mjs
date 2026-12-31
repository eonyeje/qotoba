// Looks for updates, and installs the ones that were chosen. A session looks once a day, when it works with the Builder, or when Check now is pressed.
// Looking changes nothing: it lists each update with what changed in it, or why it can't be installed. Only a press on Install brings one in.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { buildersIn, edited, noteOf, version } from './core.mjs';
// The public repo where the core is made is named in versions.json. Everything comes from its main.
const HOUR = 3600e3, DAY = 24 * HOUR;
export const due = (was, now) => !was || Date.parse(now) - Date.parse(was.at) > (was.state === 'unreachable' ? HOUR : DAY);
const quiet = { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 120000 }, last = e => String(e.stderr || e.message || e).trim().split('\n').pop().slice(0, 300);
// Fetches the public repo, lists the updates in it, and hands a copy of it to "then" while that copy is there.
export function lookForUpdates({ root, core, from, now, was }, then) {
  const have = version(core), { source } = JSON.parse(fs.readFileSync(path.join(core, 'versions.json'), 'utf8')), is = (state, updates = [], more = {}) => ({ at: now, state, version: have, updates, ...more }); if (!fs.existsSync(noteOf(root))) return is('made');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qfb-core-')), run = (...a) => execFileSync(process.execPath, [path.join(dir, 'CoreBuilder/session/builder.mjs'), ...a], quiet);
  try {
    // What was found before stays in the list while the repo can't be reached.
    try { execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', 'main', '-c', 'core.autocrlf=false', from || source, dir], quiet); } catch (e) { return is('unreachable', (was?.updates || []).filter(u => u.have === have), { why: last(e) }); }
    const to = path.join(dir, 'CoreBuilder'), newest = version(to); if (newest <= have) return is('newest');
    const news = JSON.parse(fs.readFileSync(path.join(to, 'versions.json'), 'utf8')).list.filter(v => v.n > have).map(({ n, name, about }) => ({ n, name, about })), own = edited(root, core), stops = () => {
      if (own.length) return `CoreBuilder was edited in this repo, and the newer one would undo that: ${own.slice(0, 5).join(', ')}${own.length > 5 ? ` and ${own.length - 5} more` : ''}. Take the edit out, and ask for it where the core is made.`;
      // Every Builder in the repo shares the core, so it has to work for all of them.
      for (const b of buildersIn(root)) try { run('check', '--home', b.at); } catch (e) { return `The designs of ${b.name} don't work with it: ${String(e.stdout || '').trim().split('\n').slice(0, 2).join('; ') || last(e)}`; }
    }, why = stops(), found = is('updates', [{ id: 'core', name: 'CoreBuilder', have, to: newest, news, ...(why ? { why } : {}) }]);
    return then ? then(found, run) : found;
  } finally { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* only a copy in the temporary folder */ } }
}
// Installs what was chosen: { id: version }. It has to be the version whose changes were read, so one that came out since then is only listed.
// It changes only the core and the note about it.
export function install({ chosen, home, ...o }) {
  let did, no = 'There is nothing to install any more'; const found = lookForUpdates(o, (list, run) => {
    const u = list.updates.find(x => chosen[x.id]); no = !u ? 'Nothing was chosen' : u.to !== chosen[u.id] ? `Version ${u.to} of ${u.name} has come out since you chose. Look at what changed, and press Install again` : u.why ? `${u.name} can't be installed. ${u.why}` : '';
    if (no) return list; try { run('core', '--home', home); } catch (e) { no = last(e); return list; }
    did = `${u.name} was updated from version ${u.have} to ${u.to}`; return { ...list, state: 'newest', version: u.to, updates: list.updates.filter(x => x !== u) };
  });
  if (found.state === 'unreachable') no = 'The repo where CoreBuilder is made could not be reached: ' + found.why; return { found, did, no };
}
