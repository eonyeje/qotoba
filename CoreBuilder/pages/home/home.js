// Home, the root page: what is waiting, page by page.
import { OWN, h } from '../../app/helpers.js';

export function home(fb) {
  const { counts, pages, live } = fb;
  // The root page. It lists every page with something waiting on it, and its panel holds all of it.
  function drawHome() {
    const c = counts(), rows = [['home', 'The whole project'], ['requests', OWN.requests], ...pages().map(p => [p.id, p.title])].filter(([id]) => c.has(id)), cell = v => h('td', {}, v || '');
    if (!live.pages.size) return [h('p', { class: 'say' }, 'No pages yet. Claude adds the first page from the chat.')];
    return [h('p', { class: 'say' }, 'What is waiting, page by page.'), rows.length ? h('div', { class: 'tw' }, h('table', { class: 'waits' }, h('thead', {}, h('tr', {}, ...['Page', 'Open comments', 'Waiting for you', 'New changes'].map(t => h('th', {}, t)))),
      h('tbody', {}, ...rows.map(([id, title]) => h('tr', {}, h('td', {}, id === 'home' ? h('b', {}, title) : h('a', { href: '#' + id }, title)), cell(c.get(id).say), cell(c.get(id).you), cell(c.get(id).chg)))))) : h('p', { class: 'empty' }, 'Nothing is waiting.')];
  }
  fb.own.home = drawHome;
}
