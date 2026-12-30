// Pages and files as a tree. Pages stand as they do in the menu, and files stand in their folders. Folders fold, and a tick on one is for all that is in it.
import { h, many } from '../../app/helpers.js';

const FEW = 15;                                                               // more than this, and the folders start folded
const leaves = n => (n.item ? [n] : []).concat(...n.kids.map(leaves));

export function fileTree(fb) {
  const { tree, live, title, left } = fb;
  const turned = new Map();                                                  // the folders a person opened or shut, for as long as the Builder is open
  function pageNodes(items) {
    const by = new Map(items.map(x => [x.id, x])), { tops, kids } = tree(), node = p => { const item = by.get(p.id), inside = (kids.get(p.id) || []).map(node).filter(Boolean); return item || inside.length ? { key: p.id, name: p.title, page: p.id, item, kids: inside } : null; };
    const groups = [...new Set(tops.map(p => p.group))].map(g => ({ key: 'in ' + g, name: g, kids: tops.filter(p => p.group === g).map(node).filter(Boolean) })), gone = items.filter(x => !live.pages.has(x.id));
    if (gone.length) groups.push({ key: 'gone', name: 'No longer in the menu', kids: gone.map(x => ({ key: x.id, name: x.title || title(x.id), page: x.id, item: x, kids: [] })) });
    return groups.filter(g => g.kids.length);
  }
  function fileNodes(items) {
    const top = { kids: [], at: new Map() };
    for (const x of items) {
      let on = top, way = ''; const steps = x.path.split('/'), file = steps.pop();
      for (const s of steps) { way += s + '/'; let next = on.at.get(s); if (!next) { next = { key: way, name: s, kids: [], at: new Map() }; on.at.set(s, next); on.kids.push(next); } on = next; }
      on.kids.push({ key: x.path, name: file, item: x, kids: [] });
    }
    // Folders first, by name. A folder that holds only one other folder shares its line with it.
    const tidy = n => { while (!n.item && n.kids.length === 1 && !n.kids[0].item) n = { ...n.kids[0], name: n.name + '/' + n.kids[0].name }; return { ...n, kids: n.kids.map(tidy).sort((a, b) => !!a.item - !!b.item || a.name.localeCompare(b.name)) }; };
    return top.kids.map(tidy).sort((a, b) => !!a.item - !!b.item || a.name.localeCompare(b.name));
  }
  // key: which tree this is, so that it stays as it was left. pages and files: what is in it, each with a note. ticks: whether things can be left out.
  // open: what a page does when it is pressed. Without it, a page is a link.
  function files({ key, pages = [], files: fs = [], pagesNote = '', filesName = 'Code files', filesNote = '', ticks = false, open }) {
    const roots = [pages.length && { key: 'pages', name: 'Pages', note: pagesNote, kids: pageNodes(pages) }, fs.length && { key: 'files', name: filesName, note: filesNote, kids: fileNodes(fs) }].filter(Boolean), few = pages.length + fs.length <= FEW;
    const redraw = at => { fb.draw(); [...document.querySelectorAll('.fb [data-tick]')].find(e => e.dataset.tick === at)?.focus({ preventScroll: true }); };
    function line(n, depth) {
      const at = key + ' ' + (depth ? '' : 'top ') + n.key, holds = n.kids.length > 0, isOpen = turned.get(at) ?? (few || !depth), inside = holds && leaves(n).filter(x => x !== n), out = holds && ticks ? inside.filter(x => left.has(x.item.id)).length : 0;
      const list = holds && h('ul', { hidden: !isOpen }); let made = false; const fill = () => { if (!made) { made = true; list.append(...n.kids.map(k => line(k, depth + 1))); } }; if (isOpen && holds) fill();
      const fold = holds ? h('button', { type: 'button', class: 'fold', ariaExpanded: String(isOpen), ariaLabel: (isOpen ? 'Hide' : 'Show') + ' what is in ' + n.name, onclick: e => { const now = list.hidden; turned.set(at, now); fill(); list.hidden = !now; e.currentTarget.ariaExpanded = String(now); e.currentTarget.ariaLabel = (now ? 'Hide' : 'Show') + ' what is in ' + n.name; } }) : h('span', { class: 'nofold' });
      // A page that can go in has its own tick, also when it holds others. A section or a folder ticks all that is in it.
      const tick = ticks && h('input', { type: 'checkbox', 'data-tick': at, checked: n.item ? !left.has(n.item.id) : out === 0, indeterminate: !n.item && out > 0 && out < inside.length, ariaLabel: n.item ? n.name : 'All in ' + n.name, onchange: e => { for (const x of n.item ? [n] : inside) left[e.target.checked ? 'delete' : 'add'](x.item.id); redraw(at); } });
      const name = !n.page || !n.item && open ? h(holds ? 'b' : 'span', {}, n.name) : open ? open(n.page, n.name) : live.pages.has(n.page) ? h('a', { href: '#' + n.page }, n.name) : h('span', {}, n.name);
      return h('li', {}, h('div', { class: 'row' }, fold, tick, h('span', { class: 'name' }, name), holds && h('span', { class: 'n' }, out ? `${inside.length - out} of ${inside.length}` : inside.length), h('small', {}, n.item?.note || n.note || '')), list);
    }
    return h('ul', { class: 'files' }, roots.map(r => line(r, 0)));
  }
  // What a commit changed. A page or two is named. More than that is a button, and the tree opens under the row.
  const shown = new Set();
  function commitRow(key, c, cells, open) {
    const pages = c.pages || [], all = pages.length + (c.morePages || 0), what = [all && many(all, 'page'), c.code && many(c.code, 'other file')].filter(Boolean).join(' and '), at = key + ' ' + c.id;
    if (!c.code && all <= 3) return [fb.row(...cells, fb.comma(pages.map(id => open ? open(id, title(id)) : fb.link(id))))];
    const missing = [c.morePages && many(c.morePages, 'more page'), c.code > (c.files || []).length && many(c.code - (c.files || []).length, c.files?.length ? 'more file' : 'other file')].filter(Boolean).join(' and ');
    const box = h('td', { colSpan: cells.length + 1 }), under = h('tr', { class: 'under', hidden: true }, box), show = () => { under.hidden = false; box.replaceChildren(files({ key: at, pages: pages.map(id => ({ id })), files: (c.files || []).map(path => ({ path })), filesName: 'Other files', open }), missing ? h('p', { class: 'small' }, `And ${missing}, not listed.`) : ''); };
    const b = fb.btn(what, () => { const now = under.hidden; shown[now ? 'add' : 'delete'](at); if (now) show(); else under.hidden = true; b.ariaExpanded = String(now); }, 'as', { ariaExpanded: String(shown.has(at)) }); if (shown.has(at)) show();
    return [fb.row(...cells, b), under];
  }

  Object.assign(fb, { files, commitRow });
}
