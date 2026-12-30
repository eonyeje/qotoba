// Requests: what the owner wants added or put right. A comment is about what is on a page. A request is about what is not there yet.
import { h, many, now, uid, when } from '../../app/helpers.js';

export const STATE = { open: 'New', designing: 'Being designed', designed: 'Designed', building: 'Being built', built: 'Built', done: 'Done', later: 'Not now' };
const KIND = { feature: 'Feature', fault: 'Fault' }, OVER = ['done', 'later'];
export function requests(fb) {
  const { live, list, threads, btn, act, tell, write, nameOf, pageOf, go } = fb, redraw = () => fb.draw(), at = () => fb.piece;
  let filter = 'open'; const opened = new Set(), all = () => list('requests').sort((a, b) => b.at.localeCompare(a.at)), over = r => OVER.includes(r.state);
  const set = (r, state, what) => act(what, r.id, () => fb.db.doc('requests/' + r.id).update({ state, stateAt: now() }));
  const short = t => { const one = t.split(/\n|(?<=[.?!])\s/)[0].trim(); return one.length > 80 ? one.slice(0, 77).trimEnd() + '...' : one; };
  // It is known here at once, so that the page can open it before the database has said it back.
  const add = async (id, text, kind, more = {}) => { const d = { title: short(text), text, kind, state: 'open', by: 'owner', at: now(), sentAt: null, ...more }; await fb.db.doc('requests/' + id).set(d); live.requests.set(id, d); };
  // A comment that asks for something new becomes a request. The comment is closed, so it no longer stands in the way of its page.
  async function from(t) {
    const id = uid('r'), own = t.said.length === 1 && !t.sentAt;
    if (await act('Made a comment into a request', t.on, async () => { await add(id, t.text, 'feature', { about: t.on, comment: t.id }); await (own ? fb.db.doc('comments/' + t.id).delete() : fb.db.doc('comments/' + t.id).update({ closedAt: now() })); })) tell('It is now a request. It goes to Claude when you press Send.', { text: 'Show it', run: () => go(id) });
  }
  function draw() {
    const xs = all(), here = at(); if (live.requests.has(here) && !opened.has(here)) { opened.add(here); }
    if (live.requests.has(here)) { const r = live.requests.get(here); if (filter !== 'all' && over(r) !== (filter === 'over')) filter = 'all'; }
    const groups = { open: xs.filter(r => !over(r)), over: xs.filter(over), all: xs }, tile = (n, t) => h('div', { class: 'tile' }, h('b', {}, String(n)), h('span', {}, t)), count = k => groups.open.filter(r => r.kind === k).length;
    const one = r => {
      const said = threads().filter(t => t.on === r.id && t.turn !== 'closed').length, turn = () => { opened[opened.has(r.id) ? 'delete' : 'add'](r.id); redraw(); }, is = opened.has(r.id);
      return h('article', { class: 'req' + (is ? ' open' : ''), 'data-piece': r.id },
        h('button', { type: 'button', class: 'head', ariaExpanded: is, onclick: turn }, h('b', {}, r.title), h('span', { class: 'small' }, KIND[r.kind], ' · ', r.sentAt ? STATE[r.state] || r.state : 'Not sent', said ? ' · ' + many(said, 'comment') : '')),
        is && h('div', { class: 'in' }, h('p', { class: 'words' }, r.text), r.note && h('p', {}, h('b', {}, 'Claude: '), r.note), h('p', { class: 'small' }, `${r.by === 'owner' ? 'You' : 'Claude'}, ${when(r.at)}. `, r.about && ['About ', pageOf(r.about) ? h('a', { href: '#' + r.about }, nameOf(r.about)) : nameOf(r.about)]),
          h('div', { class: 'btns' }, btn('Comment', () => write({ on: r.id }), 'line'), !r.sentAt ? btn('Remove', async () => { const { id, ...was } = r; if (await act('Removed a request', '', () => fb.db.doc('requests/' + id).delete())) tell('Your request was removed.', { text: 'Undo', run: () => act('Brought back a request', '', () => fb.db.doc('requests/' + id).set(was)) }); })
            : over(r) ? btn('Open again', () => set(r, 'open', 'Opened a request again'), 'line') : [btn('Done', () => set(r, 'done', 'Said a request is done'), r.state === 'built' ? 'main' : 'line'), btn('Not now', () => set(r, 'later', 'Put off a request'))])));
    };
    return [h('p', { class: 'say' }, 'What you want added or put right. A comment is about what is on a page. A request is about what is not there yet.'),
      h('div', { class: 'tiles' }, tile(count('feature'), 'Features open'), tile(count('fault'), 'Faults open'), tile(groups.over.filter(r => r.state === 'done').length, 'Done')),
      h('div', { class: 'headed', 'data-piece': 'requests' }, h('div', { class: 'btns pick', role: 'group', ariaLabel: 'Which requests' }, [['open', 'Open'], ['over', 'Done and not now'], ['all', 'All']].map(([k, t]) => btn([t, h('span', { class: 'n' }, groups[k].length)], () => { filter = k; if (live.requests.has(at())) go('requests'); redraw(); }, 'line', { ariaPressed: filter === k }))), btn('New request', () => write({ on: 'requests' }), 'main')),
      ...(groups[filter].length ? groups[filter].map(one) : [h('p', { class: 'empty' }, filter === 'open' ? 'No open requests.' : 'None.')])];
  }
  fb.own.requests = draw;
  fb.requests = { draw, add, from, drafts: () => all().filter(r => r.by === 'owner' && !r.sentAt) };
}
