// What is ready to be committed or built, and what is in the way of the rest.
import { many } from './helpers.js';
import { hash } from './shared.js';

export function ready(fb) {
  const { fresh, belongs, threads, list, repo, pages, live, title, request } = fb;
  const left = new Set();
  // A page is ready when every change on it is seen and every comment on it is closed. Nothing else is pressed.
  function standing() {
    const chg = new Map(), say = new Map(), up = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    fresh().forEach(c => up(chg, belongs(c))); threads().filter(t => t.turn !== 'closed').forEach(t => up(say, belongs(t)));
    return id => [chg.get(id) && many(chg.get(id), 'change') + ' to see', say.get(id) && many(say.get(id), 'comment') + ' to close'].filter(Boolean);
  }
  const builds = () => list('builds').sort((a, b) => b.at.localeCompare(a.at));
  // Everything that could be committed. Code can go in only as it was when its tests passed.
  function waiting() {
    const was = repo().pages || {}, why = standing(), passed = builds().filter(b => b.state === 'passed');
    return [...pages().map(p => ({ id: p.id, title: p.title, hash: hash(live.pages.get(p.id)), kind: was[p.id] ? 'Changed' : 'New', why: why(p.id) })).filter(p => was[p.id] !== p.hash),
      ...Object.keys(was).filter(id => !live.pages.has(id)).map(id => ({ id, title: title(id), hash: '', kind: 'Taken out', why: why(id) })),
      ...(repo().code || []).map(c => ({ id: 'code:' + c.path, path: c.path, title: c.path, hash: c.hash, kind: c.state, why: c.benchmark || c.core || passed.some(b => b.files?.[c.path] === c.hash) ? [] : ['Its tests have not passed'] }))];
  }
  // While a page that would be committed is not ready, nothing is committed or pushed.
  const held = () => waiting().filter(x => !x.path && x.why.length);
  const ready = () => waiting().filter(x => !x.why.length);
  const going = () => ready().filter(x => !left.has(x.id));
  const counted = xs => { const c = xs.filter(x => x.path).length, p = xs.length - c; return [p && many(p, 'page'), c && many(c, 'code file')].filter(Boolean).join(' and '); };
  const picked = xs => ({ pages: Object.fromEntries(xs.filter(x => !x.path).map(x => [x.id, x.hash])), code: Object.fromEntries(xs.filter(x => x.path).map(x => [x.path, x.hash])) });
  const commit = push => { const xs = going(); if (xs.length && !held().length) return request('commit', { ...picked(xs), push }, `commit ${counted(xs)}${push ? ', and push' : ''}`); };
  const push = () => !held().length && request('push', { commits: (repo().commits || []).map(c => c.id) }, 'push ' + many((repo().commits || []).length, 'commit'));

  Object.assign(fb, { left, standing, builds, waiting, held, going, commit, push });
}
