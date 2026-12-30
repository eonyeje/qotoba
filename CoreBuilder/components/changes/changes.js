// How a change looks in the panel, and Seen.
import { many, now, h, when } from '../../app/helpers.js';
import { show } from '../parts/parts.js';

export function changes(fb) {
  const { act, tell, tidy, from, go, showItem, btn, pageOf, begin } = fb;
  // Seen is a mark on each change. A page is ready once every change on it is seen and every comment on it is closed: there is nothing else to press.
  async function seen(cs, where) {
    const mark = (seenAt, what) => act(what, where, async () => { for (let i = 0; i < cs.length; i += 8) await Promise.all(cs.slice(i, i + 8).map(c => fb.db.doc('changes/' + c.id).update({ seenAt }))); }), n1 = many(cs.length, 'change');
    if (await mark(now(), 'Saw ' + n1)) tell(n1 + ' marked as seen.', { text: 'Undo', run: () => mark(null, 'Took back seeing ' + n1) });
  }
  // A lone table row needs a table around it to be drawn at all. Its cells are then stacked, since the panel is narrow.
  function drawChange(c) {
    const side = (cls, title, html) => h('div', { class: cls }, h('small', {}, title), html == null ? 'Not there' : tidy(show(/^\s*<tr/.test(html) ? `<table class="lone"><tbody>${html}</tbody></table>` : html)));
    return h('div', { class: 'card' + (fb.lit === c.id ? ' now' : '') }, from(c), h('a', { class: 'at', href: '#' + c.on, onclick: e => { e.preventDefault(); go(c.on); } }, c.title),
      h('div', { class: 'reach' }, c.reach === 'builder' ? 'This page and the Builder' : 'This page only'), h('p', { class: 'msg' }, h('small', {}, 'Why'), h('br'), c.why),
      ...(c.show ? [h('div', { class: 'own' }, tidy(show(c.show)))] : [side('was', 'Before', c.before), side('is', 'Now', c.after)]), h('small', {}, when(c.at)),
      h('div', { class: 'btns' }, showItem(c.on) || h('small', {}, 'No longer on the page'), !c.seenAt && btn('Seen', () => seen([c], c.on), 'line'), pageOf(c.on) && btn('Comment', () => begin({ on: c.on }))));
  }

  Object.assign(fb, { seen, drawChange });
}
