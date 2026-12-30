// What the Builder knows: its pages, comments and changes, and what belongs to which page.
import { show, parts } from '../components/parts/parts.js';

export function data(fb) {
  const live = { pages: new Map(), comments: new Map(), changes: new Map(), audit: new Map(), app: new Map(), builds: new Map(), requests: new Map() };
  const loaded = new Set();
  const list = c => [...live[c]].map(([id, d]) => ({ id, ...d }));
  const pages = () => list('pages').sort((a, b) => a.order - b.order);
  // Which page sits under which. A page that names one that is gone, or that would end up inside itself, stands at the top instead of vanishing.
  function tree() {
    const ps = pages(), up = new Map(ps.map(p => [p.id, live.pages.has(p.under) ? p.under : null])), kids = new Map();
    for (const p of ps) { const seen = new Set([p.id]); for (let u = up.get(p.id); u; u = up.get(u)) { if (seen.has(u)) { up.set(p.id, null); break; } seen.add(u); } }
    for (const p of ps) if (up.get(p.id)) kids.set(up.get(p.id), [...(kids.get(up.get(p.id)) || []), p]);
    return { tops: ps.filter(p => !up.get(p.id)), kids, above: id => { const way = []; for (let u = up.get(id); u; u = up.get(u)) way.unshift(u); return way; } };
  }
  const pageOf = id => id === 'requests' || live.requests.has(id) ? 'requests' : live.pages.has(id) ? id : [...live.pages].find(([, p]) => p.parts.some(b => b.id === id || b.html.includes(`data-id="${id}"`)))?.[0];
  // A thread is the comment that started it and everything said under it. Whoever spoke last is not the one being waited for.
  function threads() {
    const under = new Map(); for (const c of list('comments')) if (c.to) under.set(c.to, [...(under.get(c.to) || []), c]);
    return list('comments').filter(c => !c.to).map(c => {
      const said = [c, ...(under.get(c.id) || []).sort((a, b) => a.at.localeCompare(b.at))], sent = said.filter(m => m.sentAt), last = sent[sent.length - 1];
      return { ...c, said, draft: said.some(m => !m.sentAt), turn: c.closedAt ? 'closed' : last?.by === 'session' ? 'you' : last ? 'claude' : 'new', last: said[said.length - 1].at };
    }).sort((a, b) => b.last.localeCompare(a.last));
  }
  const drafts = () => list('comments').filter(c => c.by === 'owner' && !c.sentAt);
  const fresh = () => list('changes').filter(c => !c.seenAt);
  const homeOf = c => pageOf(c.on) || (live.pages.has(c.page) ? c.page : undefined);        // a part that was taken out still belongs to its page
  // What is about no page that is still there, or about the project itself, belongs to Home.
  const belongs = x => homeOf(x) || 'home';
  // A page shows what is on it and on every page under it, so going up the tree shows more, and Home shows everything.
  function within() {
    if (fb.at === 'home') return () => true;
    const { kids } = tree(), ids = new Set(), take = id => { ids.add(id); (kids.get(id) || []).forEach(k => take(k.id)); }; take(fb.at); return x => ids.has(belongs(x));
  }
  const app = id => live.app.get(id) || {};
  const nameOf = id => id === 'project' ? 'The whole project' : live.requests.get(id)?.title || (id === 'requests' ? 'A new request' : live.pages.get(id)?.title || nameIn(id));
  const names = new Map();                                             // the short name of a piece, learned when its page is drawn
  function nameIn(id) {
    if (names.has(id)) return names.get(id);
    const page = live.pages.get(pageOf(id)), part = page?.parts.find(b => b.id === id || b.html.includes(`data-id="${id}"`)); if (!part) return 'A part that is no longer there';
    learn(part, show(part.html)); return names.get(id) || page.title;
  }
  const learn = (part, box) => (parts[part.kind]?.pieces(box) || []).map(p => { const id = p.id || part.id; names.set(id, p.name || 'This part'); return { ...p, id }; });
  function counts() {
    const count = new Map(), add = (x, k) => { const p = belongs(x); count.set(p, { ...count.get(p), [k]: (count.get(p)?.[k] || 0) + 1 }); };
    for (const t of threads()) if (t.turn !== 'closed') { add(t, 'say'); if (t.turn === 'you' && !t.draft) add(t, 'you'); }
    fresh().forEach(c => add(c, 'chg')); return count;
  }
  app.set = (id, d) => fb.db.doc('app/' + id).set(d); app.remove = id => fb.db.doc('app/' + id).delete();

  Object.assign(fb, { live, list, pages, tree, pageOf, threads, drafts, fresh, homeOf, belongs, within, app, nameOf, names, learn, counts, loaded });
}
