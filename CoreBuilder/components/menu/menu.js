// The menu on the left: sections, and pages inside pages.
import { kept, h, many, OWN, LAST } from '../../app/helpers.js';

export function menu(fb) {
  const { $, mid, tree, counts } = fb;
  $.menu = h('nav', { class: 'menu', ariaLabel: 'Pages' }); $.veil = h('div', { class: 'veil', onclick: () => { fb.menuOpen = false; fb.drawFrame(); } });
  const shut = new Set(kept.get('shut', []));
  fb.drawMenu = () => {
    $.menu.hidden = !fb.menuOpen; const count = counts();
    const link = (id, title, c = {}, holds = false) => h('a', { href: '#' + id, ...(fb.at === id ? { 'aria-current': 'page' } : holds ? { class: 'holds' } : {}), onclick: () => { if (location.hash.slice(1) === id && !mid()) { fb.menuOpen = false; fb.drawFrame(); } } }, h('span', {}, title), c.say && h('span', { class: 'pip say' + (c.you ? '' : ' wait'), title: many(c.say, 'open comment') + (c.you ? `, ${c.you} waiting for you` : '') }, c.say), c.chg && h('span', { class: 'pip chg', title: 'New changes' }, c.chg));
    const { tops, kids, above } = tree(), path = above(fb.at), top = $.menu.scrollTop, held = $.menu.contains(document.activeElement) && document.activeElement, back2 = held && (held.dataset.fold ? `[data-fold="${held.dataset.fold}"]` : `a[href="${held.getAttribute('href')}"]`);
    // A folded page answers for everything inside it, so nothing that waits is ever out of sight.
    const sum = cs => cs.reduce((a, c) => ({ you: (a.you || 0) + (c.you || 0) || null, chg: (a.chg || 0) + (c.chg || 0) || null, say: (a.say || 0) + (c.say || 0) || null }), {}), total = id => sum([count.get(id) || {}, ...(kids.get(id) || []).map(k => total(k.id))]);
    const branch = (ps, room) => h('ul', {}, ps.map(p => {
      const inside = kids.get(p.id), closed = inside && shut.has(p.id);
      return h('li', {}, h('div', { class: 'row' }, inside ? h('button', { type: 'button', class: 'fold', 'data-fold': p.id, ariaExpanded: !closed, ariaLabel: (closed ? 'Show' : 'Hide') + ' the pages in ' + p.title, onclick: () => { shut[closed ? 'delete' : 'add'](p.id); kept.set('shut', [...shut]); fb.drawFrame(); } }) : room && h('span', { class: 'nofold' }), link(p.id, p.title, closed ? total(p.id) : count.get(p.id), closed && path.includes(p.id))), inside && !closed && branch(inside, room));
    }));
    // A section is there because a page names it. Sections stand in the order of their first page, and the core's own pages always come last.
    const sections = [...new Set(tops.map(p => p.group))].filter(g => g !== LAST), section = g => { const ps = tops.filter(p => p.group === g); return ps.length ? branch(ps, ps.some(p => kids.has(p.id))) : ''; };
    $.menu.replaceChildren(h('ul', {}, h('li', {}, h('div', { class: 'row' }, link('home', OWN.home, sum([...count.values()]))))), ...sections.flatMap(g => [h('h2', {}, g), section(g)]), h('h2', {}, LAST), section(LAST), h('ul', {}, Object.entries(OWN).filter(([id]) => id !== 'home').map(([id, title]) => h('li', {}, h('div', { class: 'row' }, link(id, title, count.get(id))))))); $.menu.scrollTop = top; if (back2) $.menu.querySelector(back2)?.focus({ preventScroll: true });
  };

  Object.assign(fb, { shut });
}
