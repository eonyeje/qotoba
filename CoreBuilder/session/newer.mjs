// Keeps the core of a product up to date by itself. A session looks once a day, when it works with the Builder, or when Check now is pressed.
// A newer core comes in whole, unless it was edited here or a design here doesn't work with it. Then it is held back, and the page says why.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { buildersIn, edited, noteOf, version } from './core.mjs';
// The public repo where the core is made is named in versions.json. Everything comes from its main.
const HOUR = 3600e3, DAY = 24 * HOUR;
export const due = (was, now) => !was || Date.parse(now) - Date.parse(was.at) > (was.state === 'unreachable' ? HOUR : DAY);
const quiet = { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 120000 }, last = e => String(e.stderr || e.message || e).trim().split('\n').pop().slice(0, 300);
// Says how it went, and changes only the core and the note about it.
export function bringNewer({ root, home, core, from, now }) {
  const have = version(core), { source } = JSON.parse(fs.readFileSync(path.join(core, 'versions.json'), 'utf8')), is = (state, more = {}) => ({ at: now, state, version: have, ...more }); if (!fs.existsSync(noteOf(root))) return is('made');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qfb-core-')), run = (...a) => execFileSync(process.execPath, [path.join(dir, 'CoreBuilder/session/builder.mjs'), ...a], quiet);
  try {
    try { execFileSync('git', ['clone', '-q', '--depth', '1', '--branch', 'main', '-c', 'core.autocrlf=false', from || source, dir], quiet); } catch (e) { return is('unreachable', { why: last(e) }); }
    const to = path.join(dir, 'CoreBuilder'), newest = version(to); if (newest <= have) return is('newest');
    const news = JSON.parse(fs.readFileSync(path.join(to, 'versions.json'), 'utf8')).list.filter(v => v.n > have).map(({ n, name, about }) => ({ n, name, about })), held = why => is('held', { newest, news, why }), own = edited(root, core);
    if (own.length) return held(`CoreBuilder was edited in this repo, and the newer one would undo that: ${own.slice(0, 5).join(', ')}${own.length > 5 ? ` and ${own.length - 5} more` : ''}. Take the edit out, and ask for it where the core is made.`);
    // Every Builder in the repo shares the core, so it has to work for all of them.
    for (const b of buildersIn(root)) try { run('check', '--home', b.at); } catch (e) { return held(`The designs of ${b.name} don't work with it: ${String(e.stdout || '').trim().split('\n').slice(0, 2).join('; ') || last(e)}`); }
    try { run('core', '--home', home); } catch (e) { return held(last(e)); }
    return is('updated', { version: newest, from: have, news });
  } finally { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch { /* only a copy in the temporary folder */ } }
}
