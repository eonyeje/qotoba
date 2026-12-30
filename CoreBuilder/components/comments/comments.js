// How a comment and its answers look in the panel, and what can be done with them.
import { h, kept, when, uid, now } from '../../app/helpers.js';

export function comments(fb) {
  const { from, nameOf, go, btn, carryOn, showItem, keyOf, drawList, tell, write, live, act } = fb;
  function drawUnfinished(w) {
    return h('div', { class: 'card', 'data-on': w.on }, from(w), w.on === 'project' ? h('b', {}, nameOf(w.on)) : h('a', { class: 'at', href: '#' + w.on, onclick: e => { e.preventDefault(); go(w.on); } }, nameOf(w.on)),
      h('div', { class: 'msg' }, h('small', {}, w.edit ? 'Your new words for a comment' : w.to ? 'Your reply' : 'You'), h('br'), w.text),
      h('div', { class: 'btns' }, btn('Continue', () => carryOn(w), 'line'), showItem(w.on), btn('Remove', () => { kept.set(keyOf(w), null); drawList(); tell('Your unfinished words were removed.', { text: 'Undo', run: () => { kept.set(keyOf(w), w.text); drawList(); } }); })));
  }   // which page it is on, when that is not this one
  function drawThread(t) {
    const own = m => m.by === 'owner' && !m.sentAt;
    return h('div', { class: 'card' + (fb.lit === t.id ? ' now' : ''), 'data-on': t.on, 'data-thread': t.id },
      from(t), t.on === 'project' ? h('b', {}, nameOf(t.on)) : h('a', { class: 'at', href: '#' + t.on, onclick: e => { e.preventDefault(); go(t.on); } }, nameOf(t.on)),
      ...t.said.flatMap(m => [h('div', { class: 'msg' }, h('small', {}, (m.by === 'owner' ? 'You' : m.kind === 'question' ? 'Claude asks' : 'Claude') + ', ' + when(m.at) + (own(m) ? ', not sent' : '')), h('br'), m.text),
        m.advice && h('div', { class: 'msg rec' }, h('small', {}, 'Claude recommends'), h('br'), m.advice),
        own(m) && h('div', { class: 'btns' }, btn('Edit', () => write({ on: t.on, edit: m.id })), btn('Remove', () => remove(m)))]),
      h('div', { class: 'btns' }, showItem(t.on), t.by === 'owner' && t.turn !== 'closed' && !live.requests.has(t.on) && (t.sentAt || t.said.length === 1) && btn('Make it a request', () => fb.requests.from(t)),
        t.turn === 'closed' ? btn('Open again', () => act('Opened a comment again', t.on, () => fb.db.doc('comments/' + t.id).update({ closedAt: null })), 'line') : [
          t.turn === 'you' && !t.draft && t.said.findLast(m => m.by === 'session')?.advice && btn('Do as recommended', () => act('Took the recommendation', t.on, () => fb.db.doc('comments/' + uid('c')).set({ on: t.on, to: t.id, by: 'owner', text: 'Yes, do as you recommend.', at: now(), sentAt: null })), 'main'),
          t.turn !== 'new' && !t.draft && btn('Reply', () => write({ on: t.on, to: t.id }), 'line'),
          (t.turn === 'you' || (t.turn === 'claude' && !t.draft)) && btn(t.turn === 'you' ? 'Accept and close' : 'Close', () => act('Closed a comment', t.on, () => fb.db.doc('comments/' + t.id).update({ closedAt: now() })))]));
  }
  async function remove(m) { const { id, ...was } = m; if (await act('Removed a comment', m.on, () => fb.db.doc('comments/' + id).delete())) tell('Your comment was removed.', { text: 'Undo', run: () => act('Brought back a comment', m.on, () => fb.db.doc('comments/' + id).set(was)) }); }

  Object.assign(fb, { drawUnfinished, drawThread });
}
