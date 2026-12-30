// The bar at the top: Menu, Back, where you are, text size, theme and Send.
import { kept, h, OWN, LAST } from '../../app/helpers.js';

export function topBar(fb) {
  const { $, btn, wide, mid, live, tree, back, send, trail, nameOf, workNote } = fb;
  function zoom(by) { const z = Math.min(160, Math.max(80, kept.get('zoom', 100) + by)); kept.set('zoom', by ? z : kept.get('zoom')); $.sheet.style.zoom = z / 100; }
  function theme() { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; }
  $.top = h('header', { class: 'top' },
    $.menuB = btn('Menu', () => { fb.menuOpen = !fb.menuOpen; if (mid()) kept.set('menu', fb.menuOpen); fb.drawFrame(); }),
    $.back = btn('Back', back, '', { id: 'back' }), $.where = h('div', { class: 'where' }),
    $.tools = h('div', { class: 'tools', id: 'tools' },
      btn('A−', () => zoom(-10), '', { title: 'Smaller text', ariaLabel: 'Smaller text' }), btn('A+', () => zoom(10), '', { title: 'Larger text', ariaLabel: 'Larger text' }),
      btn('Theme', theme), $.saved = h('span', { class: 'saved', role: 'status' }), $.work = h('span', { class: 'one' })),
    $.sideB = btn('', () => { fb.sideOpen = !fb.sideOpen; if (wide()) kept.set('side', fb.sideOpen); fb.drawFrame(); }),
    $.send = btn('Send', send, 'main'),
    btn('⋯', () => $.tools.classList.toggle('open'), 'only', { ariaLabel: 'More' }));
  fb.began.push(() => zoom(0));
  // What waits is counted for the page that is open and every page under it.
  fb.drawTop = ({ open1, mine, news, ds }) => {
    $.menuB.ariaExpanded = fb.menuOpen; $.sideB.ariaExpanded = fb.sideOpen; $.sideB.hidden = fb.sideOpen;
    const { tops, above } = tree(), path = above(fb.at);
    const page = live.pages.get(fb.at), group = (path.length ? live.pages.get(path[0]) : page)?.group || LAST, first = tops.find(p => p.group === group), step = (id, title) => [h('a', { href: '#' + id }, title), h('i', {}, '/')];
    $.where.replaceChildren(h('span', { class: 'path' }, fb.at !== 'home' && [step('home', OWN.home), step(page && first ? first.id : 'build', group)], path.map(id => step(id, live.pages.get(id).title))), h('b', {}, page?.title || OWN[fb.at] || ''));
    const prev = trail[trail.length - 1]; $.back.disabled = !prev; $.back.title = prev ? 'Back to ' + (OWN[prev.id] || nameOf(prev.id)) : '';
    $.sideB.replaceChildren('Comments', fb.badge(open1.length, mine.length ? 'say' : 'say wait'), ...(news.length ? [' ', h('span', { class: 'also' }, 'Changes'), fb.badge(news.length, 'chg')] : []));
    $.send.replaceChildren('Send', fb.badge(ds.length)); $.send.disabled = !ds.length || !!fb.sending; if (fb.sending === 'send') $.send.textContent = 'Sending';
    $.saved.textContent = workNote(); fb.drawCommit();
  };
}
