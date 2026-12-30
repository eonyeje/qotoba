// The small pieces the standard pages are made of: tables, headings, ticks and links to pages.
import { h } from '../../app/helpers.js';

export function tables(fb) {
  const { live, title, busy, repo } = fb;
  const table = (heads, rows, cls = '') => h('div', { class: 'tw' }, h('table', { class: 'work ' + cls }, h('thead', {}, h('tr', {}, heads.map(t => h('th', {}, t)))), h('tbody', {}, rows)));
  const row = (...cells) => h('tr', {}, cells.map(c => h('td', {}, c)));
  const box = (id, set, name, off) => h('input', { type: 'checkbox', checked: !off && !set.has(id), disabled: !!off, ariaLabel: name, onchange: e => { set[e.target.checked ? 'delete' : 'add'](id); fb.draw(); } });
  const link = id => live.pages.has(id) ? h('a', { href: '#' + id }, title(id)) : title(id);
  const comma = xs => xs.flatMap((x, i) => i ? [', ', x] : [x]);
  const head = (text, n, ...more) => h('div', { class: 'headed' }, h('h2', {}, text, n ? h('span', { class: 'n' }, n) : ''), h('div', { class: 'btns' }, ...more));
  const none = text => h('p', { class: 'empty' }, text);
  const off = () => ({ disabled: busy() || !repo().at });

  Object.assign(fb, { table, row, box, link, comma, head, none, off });
}
