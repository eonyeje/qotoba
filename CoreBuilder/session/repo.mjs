// The session's side of the Repository and Build pages. Each command does what app/ask asks for, and answers it: a request is done, failed, or
// waits for the owner to choose. Nothing is written to the artifact unless the repo part worked, and a press covers only what was on the page.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { hash, stable } from '../app/shared.js'; import { computer, history } from './history.mjs'; import { edited, noteOf } from './core.mjs'; import { join } from './join.mjs'; import { bringNewer } from './newer.mjs'; import { check, drop, filesIn, fromFile, idOf, idsIn, placeOf, toFile, write } from './pages.mjs'; import { reportFaults } from './report.mjs';
export const COMMANDS = ['look', 'update', 'commit', 'push', 'open', 'keep', 'newer', 'working', 'built', 'failed', 'ran', 'stopped'];
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
class No extends Error {}
export function repoWork(cmd, { o, home, core, design, db, set, give, git, tryGit, now, uid }) {
  const root = git(home, 'rev-parse', '--show-toplevel'), rel = d => path.relative(root, d).replace(/\\/g, '/'), under = rel(design), lines = s => s.split('\n').filter(Boolean);
  const cfg = JSON.parse(fs.readFileSync(path.join(home, 'builder.json'), 'utf8')), main = 'origin/' + cfg.main, branch = git(root, 'branch', '--show-current'), head = () => git(root, 'rev-parse', 'HEAD'), has = (a, b) => tryGit(root, 'merge-base', '--is-ancestor', a, b).ok;
  const sh = (input, ...a) => execFileSync('git', ['-C', root, ...a], { input, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] });
  // The code of this Builder: the product's own folder, the core, and whatever folders builder.json names. Paths are from the top of the repo.
  const note = noteOf(root), shared = fs.existsSync(note), folders = [...new Set([rel(home), rel(core), ...(shared ? [rel(note)] : []), ...(cfg.code || [])])].filter(d => !d.startsWith('..') && !path.isAbsolute(d)).map(d => d || '.');
  // Comments and changes only go in with their page. A benchmark is shown with the files, but it is not code.
  const past = history(home), pastAt = rel(past.at), bench = f => f.startsWith(pastAt + '/benchmarks/'), quiet = f => f.startsWith(pastAt + '/') && !bench(f);
  if (!branch) throw Error('The working copy is on no branch.');
  // ---------- reading ----------
  // Where a commit has each page's file, seen from design/, and the pages themselves.
  const placed = c => Object.fromEntries(lines(git(root, '-c', 'core.quotePath=false', 'ls-tree', '-r', '--name-only', c, under + '/')).filter(f => f.endsWith('.html')).map(f => [idOf(f), f.slice(under.length + 1)]));
  const memo = {}, at = c => memo[c] ??= Object.fromEntries(Object.entries(placed(c)).map(([id, f]) => [id, fromFile(git(root, 'show', `${c}:${under}/${f}`) + '\n')]));
  const log = (...a) => git(root, '-c', 'core.quotePath=false', 'log', '--no-renames', '--name-only', '--format=%x1e%H%x1f%an%x1f%aI%x1f%s', ...a).split('\x1e').slice(1).map(x => { const [top, ...files] = x.split('\n'), [id, who, t, what] = top.split('\x1f'), fs1 = files.filter(Boolean), pg = fs1.filter(f => f.startsWith(under + '/') && f.endsWith('.html')); return { id, who, at: t, what: what.slice(0, 200), pages: [...new Set(pg.map(idOf))], code: fs1.length - pg.length, files: fs1.filter(f => !pg.includes(f)) }; });
  // The page shows what each commit changed, but one document can hold only so much: the newest are listed first, and the rest are counted.
  function trim(r) { let room = 2000; const cut = xs => { const v = xs.slice(0, room); room -= v.length; return v; }; for (const k of ['commits', 'incoming', 'history']) for (const c of r[k]) { const n = c.pages.length; c.pages = cut(c.pages); if (n > c.pages.length) c.morePages = n - c.pages.length; c.files = cut(c.files); } return r; }
  // Files of the Builder that differ from the last commit. Designs are not among them: those are compared from the artifact.
  function code() {
    const all = git(root, 'status', '--porcelain', '-z', '-uall', '--no-renames', '--', ...folders).split('\0').filter(Boolean).map(l => ({ st: l.slice(0, 2), f: l.slice(3) })).filter(x => !x.f.startsWith(under + '/') && !quiet(x.f));
    // The core was tested where it is made. As long as it is exactly what came in, it needs no build here.
    const whole = shared && fs.existsSync(core) && !edited(root, core).length, isCore = f => whole && (f === rel(note) || f.startsWith(rel(core) + '/')), gone = x => !fs.existsSync(path.join(root, x.f)), here = all.filter(x => !gone(x)), hs = here.length ? lines(sh(here.map(x => x.f).join('\n') + '\n', 'hash-object', '--stdin-paths')) : [];
    return all.map(x => ({ path: x.f, hash: gone(x) ? '' : hs[here.indexOf(x)], state: gone(x) ? 'Taken out' : bench(x.f) ? 'Benchmark' : /[?A]/.test(x.st) ? 'New' : 'Changed', ...(bench(x.f) ? { benchmark: true } : {}), ...(isCore(x.f) ? { core: true } : {}) }));
  }
  function look() {
    const h = head(), pages = at(h), seen = tryGit(root, 'rev-parse', main).ok;
    return trim({ at: now(), branch, main: cfg.main, where: o.where || (process.env.CLAUDE_CODE_REMOTE ? 'cloud' : 'pc'), pages: Object.fromEntries(Object.entries(pages).map(([id, p]) => [id, hash(p)])), names: Object.fromEntries(Object.entries(pages).map(([id, p]) => [id, p.title])),
      incoming: seen ? log('-60', `HEAD..${main}`) : [], commits: seen ? log('-60', `${main}..HEAD`) : log('-60', 'HEAD'), history: log('-60', 'HEAD'), code: code() });
  }
  const mine = () => Object.fromEntries(Object.entries(db.pages).map(([id, d]) => [id, structuredClone(d.data)]));
  const placeIn = pages => { const where = new Map(); for (const [id, p] of Object.entries(pages)) { where.set(id, id); for (const i of idsIn(p)) where.set(i, id); } return where; };
  function standing(pages) {
    const where = placeIn(pages), on = x => where.get(x.on) || (pages[x.page] ? x.page : 'home');
    return id => Object.values(db.changes).some(c => !c.data.seenAt && on(c.data) === id) || Object.values(db.comments).some(c => !c.data.to && !c.data.closedAt && on(c.data) === id);
  }
  // While a page that would be committed is not ready, nothing is committed or pushed.
  function held() {
    const pages = mine(), was = at(head()), open = standing(pages), ids = [...new Set([...Object.keys(pages), ...Object.keys(was)])].filter(id => (pages[id] ? hash(pages[id]) : '') !== (was[id] ? hash(was[id]) : '') && open(id));
    if (ids.length) throw new No(`Not ready, so nothing went in: ${ids.slice(0, 5).map(id => pages[id]?.title || was[id]?.title || id).join(', ')}${ids.length > 5 ? ` and ${ids.length - 5} more` : ''}`);
  }
  // ---------- answering ----------
  const ask = db.app.ask?.data || { do: cmd, at: now() }, ops = [];
  function end(state, text, more = {}, say = {}) {
    const saved = look(); const { clashes, ...was } = ask; give([...ops, set('app/repo', saved, db.app.repo), set('app/saved', { commit: head(), at: now(), hashes: saved.pages }, db.app.saved), set('app/ask', { ...was, state, text, doneAt: now(), ...more }, db.app.ask)], { result: state.toUpperCase(), text, ...say });
  }
  // A new repo has no main on origin until the first push. That is not a fault.
  const reach = () => { const r = tryGit(root, 'fetch', '-q', 'origin', cfg.main); if (r.ok) return r; const l = tryGit(root, 'ls-remote', '--heads', 'origin', cfg.main); return l.ok && !l.out.trim() ? { ok: true, none: true } : r; }, seen = () => tryGit(root, 'rev-parse', '--verify', '-q', main).ok, ahead = () => seen() ? `${main}..HEAD` : 'HEAD';
  const fetch = () => { const r = reach(); if (!r.ok) throw new No(`Origin could not be reached: ${r.out.trim().split('\n').pop().slice(0, 160)}`); return r; };
  // Brings main into the branch and the artifact. The designs join part by part. The branch moves only if everything fits, and what is unfinished stays as it is.
  function update() {
    if (fetch().none) return `Nothing new. ${cfg.main} is not on origin yet`; const h = head(), m = git(root, 'rev-parse', main); if (has(m, h)) return 'Nothing new on ' + cfg.main;
    const from = at(git(root, 'merge-base', h, m)), ours = at(h), theirs = at(m), art = mine(), picks = ask.picks || {}, clashes = [], both = (a, all) => { const v = {}; for (const id of new Set([...Object.keys(a), ...Object.keys(theirs)])) { const r = join(id, from[id], a[id], theirs[id], picks); if (r.value) v[id] = r.value; for (const c of r.clashes) if (!all.some(x => x.id === c.id)) all.push(c); } return v; };
    const next = both(art, clashes), tree = both(ours, clashes); if (clashes.length) return { clashes };
    for (const [v, what] of [[next, 'The designs'], [tree, 'The committed designs']]) { const bad = check(v); if (bad.length) throw new No(`${what} do not fit together after joining: ${bad.slice(0, 3).join('; ')}`); }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qfb-')); let to;
    try {
      git(root, 'worktree', 'add', '-q', '--detach', '--force', dir, h);
      if (has(h, m)) to = m; else {
        tryGit(dir, 'merge', '--no-commit', '--no-ff', m); const d = path.join(dir, under); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); for (const [id, p] of Object.entries(tree)) { const to = placeOf(id, tree); write(d, to, toFile(p, to)); } git(dir, 'add', '-A', '-f', '--', under);
        const stuck = lines(git(dir, 'diff', '--name-only', '--diff-filter=U')); if (stuck.length) throw new No(`Code was changed on both sides, so Claude has to join it first: ${stuck.slice(0, 6).join(', ')}`);
        git(dir, 'commit', '-q', '-m', `Merge ${cfg.main} into ${branch}` + (o.sign ? '\n\n' + o.sign : '')); to = git(dir, 'rev-parse', 'HEAD');
      }
    } finally { tryGit(root, 'worktree', 'remove', '--force', dir); }
    clearDesigns(h, art); const moved = tryGit(root, 'merge', '-q', '--ff-only', to); if (!moved.ok) throw new No('Unfinished code here is in the way, so nothing was updated: ' + lines(moved.out).filter(l => /^\s/.test(l)).slice(0, 5).map(l => l.trim()).join(', '));
    const changed = Object.keys(next).filter(id => stable(next[id]) !== stable(art[id])), gone = Object.keys(art).filter(id => !next[id]);
    ops.push(...changed.map(id => set('pages/' + id, next[id], db.pages[id])), ...gone.map(id => ({ op: 'delete', path: 'pages/' + id, ifVersion: db.pages[id].version }))); for (const id of changed) db.pages[id] = { ...db.pages[id], data: next[id] }; for (const id of gone) delete db.pages[id];
    const n = lines(git(root, 'rev-list', `${h}..${m}`)).length; return `Updated with ${many(n, 'commit')} from ${cfg.main}` + (changed.length ? `. ${many(changed.length, 'page')} changed` : '');
  }
  // The files in design/ are only copies. They step aside for the new ones, unless one was edited by hand.
  function clearDesigns(h, art) {
    const was = at(h), kept = new Set(Object.values(placed(h))), files = filesIn(design), odd = files.filter(f => { const id = idOf(f); let is; try { is = stable(fromFile(fs.readFileSync(path.join(design, f), 'utf8'))); } catch { return true; } return is !== stable(was[id]) && is !== stable(art[id]); });
    if (odd.length) throw new No('These design files were edited outside the Builder: ' + odd.join(', '));
    for (const f of files) if (!kept.has(f)) drop(design, f); if (Object.keys(was).length) git(root, 'checkout', '-q', 'HEAD', '--', under);
  }
  function commit() {
    const pages = mine(), h = head(), was = at(h), ready = standing(pages), want = Object.entries(ask.pages || {}), files = Object.entries(ask.code || {}), there = code(), now1 = new Map(there.map(c => [c.path, c.hash])), ours = new Set(there.filter(c => c.core).map(c => c.path)), name = id => pages[id]?.title || was[id]?.title || id;
    const moved = want.filter(([id, v]) => (pages[id] ? hash(pages[id]) : '') !== v).map(([id]) => name(id)), codeMoved = files.filter(([f, v]) => now1.get(f) !== v).map(([f]) => f); if (moved.length || codeMoved.length) throw new No('Changed since you pressed Commit: ' + [...moved, ...codeMoved].slice(0, 5).join(', '));
    const open = want.filter(([id]) => ready(id)).map(([id]) => name(id)); if (open.length) throw new No('Not ready any more: ' + open.join(', '));
    const raw = files.filter(([f, v]) => !bench(f) && !ours.has(f) && !Object.values(db.builds).some(b => b.data.state === 'passed' && b.data.files?.[f] === v)).map(([f]) => f); if (raw.length) throw new No('Not tested as it is now: ' + raw.slice(0, 5).join(', '));
    const next = { ...was }; for (const [id] of want) if (pages[id]) next[id] = pages[id]; else delete next[id]; const bad = check(next); if (bad.length) throw new No('These pages do not stand on their own yet. ' + bad.slice(0, 3).join('; ') + '. Commit the pages they mention too');
    // A page that moved in the menu takes the files of the pages under it along, as they were committed.
    const from = placed(h), wanted = new Set(want.map(([id]) => id)), along = want.length ? Object.keys(was).filter(id => !wanted.has(id) && from[id] !== placeOf(id, next)) : [], put = new Set(), ids = [...wanted, ...along];
    for (const id of ids) if (next[id]) { const to = placeOf(id, next); write(design, to, toFile(next[id], to)); put.add(to); } for (const f of filesIn(design)) if (ids.includes(idOf(f)) && !put.has(f)) drop(design, f);
    const where = placeIn(pages), more = past.along(db, wanted, x => where.get(x.on) || x.page, now());
    const paths = [...new Set([...put, ...ids.map(id => from[id]).filter(Boolean)])].map(f => `${under}/${f}`).concat(files.map(([f]) => f), more.files.map(rel)), known = new Set(git(root, 'ls-files', '-z').split('\0')), fresh = paths.filter(p => !known.has(p) && fs.existsSync(path.join(root, p))), all = paths.filter(p => known.has(p) || fresh.includes(p));
    const changed = all.length && (fresh.length || sh('', 'diff', '--name-only', 'HEAD', '--', ...all.slice(0, 200)).trim() || all.length > 200); if (!changed) return 'The repo already had all of it';
    if (fresh.length) sh(fresh.join('\0'), 'add', '-N', '-f', '--pathspec-from-file=-', '--pathspec-file-nul');
    const what = [want.map(([id]) => name(id)).slice(0, 5).join(', ') + (want.length > 5 ? ` and ${want.length - 5} more` : ''), files.length && many(files.length, 'code file')].filter(Boolean).join('; ');
    try { sh(all.join('\0'), 'commit', '-q', '-m', (o.message || 'Builder: ' + what) + (o.sign ? '\n\n' + o.sign : ''), '--only', '--pathspec-from-file=-', '--pathspec-file-nul'); } catch (e) { if (fresh.length) sh(fresh.join('\0'), 'reset', '-q', '--pathspec-from-file=-', '--pathspec-file-nul'); more.undo(); throw new No('Git refused the commit: ' + String(e.stderr || e).trim().split('\n')[0]); }
    for (const id of along) if (pages[id]) { const to = placeOf(id, next); write(design, to, toFile(pages[id], to)); }
    return `Committed ${[want.length && many(want.length, 'page'), files.length && many(files.length, 'code file')].filter(Boolean).join(' and ')}${more.files.length ? `, with ${[more.comments && many(more.comments, 'comment'), more.changes && many(more.changes, 'change')].filter(Boolean).join(' and ')}` : ''}`;
  }
  // Only what the owner saw is pushed. A merge with main is added when main has moved.
  function push(shown) {
    for (let go = 1; go <= 3; go++) {
      const u = update(); if (u.clashes) return u;
      const own = lines(git(root, 'rev-list', '--no-merges', ahead())), extra = shown && own.filter(c => !shown.includes(c)); if (extra?.length) throw new No(`${many(extra.length, 'commit')} came after you pressed Push. Look at the list and press it again`);
      if (!lines(git(root, 'rev-list', ahead())).length) return 'Everything was already on origin';
      const r = tryGit(root, 'push', '-q', '--atomic', 'origin', `HEAD:refs/heads/${cfg.main}`, ...(branch === cfg.main ? [] : [`HEAD:refs/heads/${branch}`])); if (r.ok) { if (branch !== cfg.main) tryGit(root, 'fetch', '-q', '.', `HEAD:${cfg.main}`); return `Pushed ${many(own.length, 'commit')} to ${cfg.main}`; }
      if (!/fetch first|non-fast-forward|stale/.test(r.out)) throw new No('Origin refused the push: ' + r.out.trim().split('\n')[0].slice(0, 200));
    }
    throw new No('Main kept moving. Press Push again');
  }
  // The label "Built" is put on a design while it is being built. That alone doesn't make it another design than the one that was asked for.
  function asBuilt(ask, all) {
    const bare = s => (s || '').replace(/ ?<span class="st built">Built<\/span>/g, ''), since = id => Object.values(db.changes).map(c => c.data).filter(c => c.page === id && c.at > ask.at);
    return Object.fromEntries(Object.entries(ask.pages).map(([id, h]) => { const cs = since(id); return [id, all[id] && cs.length && cs.every(c => c.before && bare(c.before) === bare(c.after)) ? hash(all[id]) : h]; }));
  }
  const choose = c => end('choose', 'The same part was changed on both sides', { clashes: c });
  try {
    if (cmd === 'look') { const r = reach(); if (ask.do === 'look' || !['asked', 'working', 'choose'].includes(ask.state)) return end('done', r.ok ? 'Looked at the repo' : tryGit(root, 'remote', 'get-url', 'origin').ok ? 'Looked at the repo here. Origin could not be reached' : 'Looked at the repo here. It has no origin to push to yet'); return give([set('app/repo', look(), db.app.repo)]); }
    if (['update', 'commit', 'push', 'open', 'keep'].includes(cmd) && (ask.do !== cmd || ask.state !== 'asked')) { console.error(`NOTHING DONE: ${cmd} was not asked for. It needs a press in the Builder.`); process.exit(1); }
    if (cmd === 'newer') {
      const was = db.app.core?.data, c = bringNewer({ root, home, core, ...(o.from ? { from: o.from } : {}), now: now() }), behind = c.state === 'updated' || was?.version && was.version < c.version && c.state !== 'made', text = { made: 'CoreBuilder is made in this repo', newest: 'CoreBuilder is the newest', updated: `CoreBuilder was updated from version ${c.from} to ${c.version}`, held: `CoreBuilder version ${c.newest} was held back. ${c.why}`, unreachable: 'The repo where CoreBuilder is made could not be reached: ' + c.why }[c.state];
      // What an update brought stays on the page until the next one.
      ops.push(set('app/core', c.state === 'newest' && was?.state === 'updated' && was.version === c.version ? { ...was, at: c.at } : c, db.app.core)); const say = behind ? { next: `Run artifact from the CoreBuilder in this repo, with --had, and update the artifact to version ${c.version}. Then write these files, and not before: they say that the artifact has it.` } : !was && c.state !== 'made' ? { next: `Look in the artifact's versions.json which version it has. If that is older than ${c.version}, run artifact with --had and update it first. Then write these files.` } : {};
      return ask.do === 'newer' && ['asked', 'working'].includes(ask.state) ? end(['held', 'unreachable'].includes(c.state) ? 'failed' : 'done', text, {}, say) : give([...ops, set('app/repo', look(), db.app.repo)], { result: c.state.toUpperCase(), text, ...say });
    }
    if (cmd === 'update') { const u = update(); return u.clashes ? choose(u.clashes) : end('done', u); }
    if (cmd === 'commit' && !ask.committed || cmd === 'push') held();
    if (cmd === 'commit') {
      const c = ask.committed || commit(); if (!ask.push) return end('done', c); ask.committed = c;
      let p; try { p = push(); } catch (e) { if (!(e instanceof No)) throw e; return end('failed', `${c}, but it is not pushed. ${e.message}`); } return p.clashes ? choose(p.clashes) : end('done', `${c}. ${p}`);
    }
    if (cmd === 'push') { const p = push(ask.commits); return p.clashes ? choose(p.clashes) : end('done', p); }
    if (cmd === 'open') { const p = at(git(root, 'rev-parse', '--verify', ask.commit + '^{commit}'))[ask.page]; if (!p) throw new No('That page was taken out in that commit'); const [w] = log('-1', ask.commit); ops.push(set('app/old', { page: ask.page, title: p.title, parts: p.parts, commit: w.id, at: w.at, what: w.what }, db.app.old)); return end('done', `Opened ${p.title} as it was`); }
    if (cmd === 'keep') {
      const was = db.builds[ask.build], m = was?.data.measures?.find(x => x.name === ask.measure); if (!m) throw new No('That number is not in a build report any more'); if (!was.data.computer) throw new No('That report does not say which computer it ran on. Build again, and keep the new one'); if (m.kept) throw new No(`${m.name} was kept already`);
      past.keep(was.data, m); ops.push(set('builds/' + ask.build, { ...was.data, measures: was.data.measures.map(x => x === m ? { ...x, kept: now() } : x) }, was)); return end('done', `Kept ${m.name}. It goes in with your next Commit`);
    }
    if (cmd === 'working') return give([set('app/ask', { ...ask, state: 'working', text: o.text }, db.app.ask)]);
    if (cmd === 'failed') return end('failed', o.text); 
    if (cmd === 'ran') { if (ask.do !== 'run' || !['asked', 'working'].includes(ask.state)) throw new No('It was not started: Run is no longer asked for'); ops.push(set('app/run', { state: 'running', page: ask.page || null, build: ask.build || null, name: mine()[ask.page]?.title || db.builds[ask.build]?.data.name || 'The build', on: ask.on || null, text: o.text, at: now() }, db.app.run)); return end('done', 'It is running'); }
    if (cmd === 'stopped') { const r = db.app.run?.data; if (r) ops.push(set('app/run', { ...r, state: 'stopped', stoppedAt: now() }, db.app.run)); return ask.do === 'stop' ? end('done', o.text || `Stopped ${r?.name || 'it'}`) : give(ops); }
    if (cmd === 'built') {
      const plan = JSON.parse(fs.readFileSync(o.plan, 'utf8')), all = mine(), pages = ask.do === 'build' && ['asked', 'working'].includes(ask.state) ? asBuilt(ask, all) : Object.fromEntries(plan.pages.map(id => [id, hash(all[id])])), wrong = m => { console.error('NOT REPORTED. ' + m); process.exit(1); };
      const bad = reportFaults(plan, id => pages[id] !== undefined, id => !!all[id] || Object.values(all).some(p => idsIn(p).includes(id))); if (bad.length) wrong(bad.join('. '));
      const sum = k => (plan.suites || []).reduce((n, x) => n + (x[k] || 0), 0), t = plan.suites ? { passed: sum('passed'), failed: sum('failed'), skipped: sum('skipped') } : { passed: plan.tests.passed, failed: plan.tests.failed || 0 };
      const passed = t.passed > 0 && !t.failed && !(plan.problems || []).some(p => p.level === 'error') && !(plan.steps || []).some(x => x.state === 'failed') && !(plan.designs || []).some(d => d.state === 'failed'), name = plan.name || Object.keys(pages).map(id => all[id]?.title || id).join(', ');
      // Compared with the code of the build before. A file that has only been committed since is not a change.
      const files = Object.fromEntries(code().filter(c => !c.benchmark).map(c => [c.path, c.hash])), old = Object.values(db.builds).map(b => b.data).sort((a, b) => b.at.localeCompare(a.at))[0]?.files, changed = old && { added: Object.keys(files).filter(f => files[f] && !(f in old)).length, changed: Object.keys(files).filter(f => files[f] && old[f] && old[f] !== files[f]).length, removed: Object.keys(old).filter(f => old[f] && !fs.existsSync(path.join(root, f))).length };
      const asks = (plan.asks || []).map(a => { const id = uid('c'); ops.push(set('comments/' + id, { on: a.on, by: 'session', kind: 'question', text: a.text, advice: a.advice, at: now(), sentAt: now() })); return id; }), pass = ['started', 'designs', 'steps', 'problems', 'suites', 'measures', 'outputs', 'left'];
      ops.push(set('builds/' + uid('b'), { at: now(), name, state: passed ? 'passed' : 'failed', pages, tests: t, note: plan.note || '', where: look().where, computer: computer(), branch, files, ...(changed ? { changed } : {}), ...Object.fromEntries(pass.filter(k => plan[k] !== undefined).map(k => [k, plan[k]])), asks })); return end(passed ? 'done' : 'failed', `Built ${name}. ${many(t.passed, 'test')} passed` + (t.failed ? `, ${t.failed} failed` : ''));
    }
  } catch (e) { if (!(e instanceof No)) throw e; ops.length = 0; end('failed', e.message); process.exitCode = 2; }
}
