// The page in the middle: its parts, their Comment buttons and the marks on what changed.
import { kept, OWN, h, many } from '../../app/helpers.js';
import { hash } from '../../app/shared.js';
import { parts, show } from '../parts/parts.js';

export function pageView(fb) {
  const { $, place, live, learn, openAt, threads, names, fresh, showCard, btn, tell, stops } = fb;
  $.main = h('main', { tabIndex: -1 }, $.sheet = h('div', { class: 'sheet' }, h('p', {}, 'Loading the pages')));
  const opened = new Set(kept.get('folds', []));
  // A part's button sits level with the part's first line: its heading, its title or its column names. A picture has no first line, so
  // there it sits on the picture's top edge. Where the line runs right across, as on a phone, it sits just above, so it never covers words.
  function level(box) {
    const b = box.querySelector(':scope > button.say1'), body = box.firstElementChild, first = body?.firstElementChild; if (!b || !first) return;
    const from = box.getBoundingClientRect(), size = b.getBoundingClientRect(), put = y => b.style.top = Math.round(y - from.top) + 'px';
    if (first.tagName === 'FIGURE') return put((first.querySelector('.canvas') || first).getBoundingClientRect().top - size.height / 2);
    const lines = [], range = document.createRange(), walk = document.createTreeWalker(first, NodeFilter.SHOW_TEXT);
    while (walk.nextNode() && lines.length < 60) if (walk.currentNode.data.trim()) { range.selectNodeContents(walk.currentNode); lines.push(...[...range.getClientRects()].filter(r => r.width && r.height)); }
    if (!lines.length) return; const line = lines[0], y = line.top + line.height / 2 - size.height / 2;
    put(lines.some(r => r.right > size.left - 6 && r.top < y + size.height && r.bottom > y) ? line.top - size.height : y);
  }
  const levels = new ResizeObserver(all => all.forEach(({ target }) => level(target)));
  function drawPage(force) {
    if (OWN[fb.at]) { fb.shownPage = ''; $.sheet.replaceChildren(titled(OWN[fb.at]), ...fb.own[fb.at]().filter(Boolean)); place(); return; }
    const page = live.pages.get(fb.at); if (!page) return;
    const key = fb.at + hash(page);
    if (force || key !== fb.shownPage) {
      fb.shownPage = key; const top = $.main.scrollTop;
      $.noteAt = h('div');
      $.sheet.replaceChildren($.noteAt, titled(page.title), ...page.parts.map(part => {
        const kind = parts[part.kind], box = h('section', { class: 'part', 'data-piece': part.id }, show(part.html));
        if (!kind) box.append(h('p', { class: 'small' }, 'This version of the Builder has no "' + part.kind + '" component.'));
        for (const p of learn(part, box)) {
          const own = p.el === box; if (!own) p.el.dataset.piece = p.id;
          (p.hold || p.el).append(h('button', { type: 'button', class: 'say1', 'data-say': p.id, 'data-row': p.row && '1', title: p.row && 'Comment on this row', onclick: e => { e.stopPropagation(); e.preventDefault(); openAt(p.id); } }));
          p.el.addEventListener('click', e => { if (!own) e.stopPropagation(); if (e.target.closest('a, button, summary')) return; fb.frame.querySelectorAll('.tap').forEach(x => x.classList.remove('tap')); p.el.classList.add('tap'); });
        }
        const fold = kind?.fold?.(box); if (fold) { fold.open = opened.has(part.id); fold.addEventListener('toggle', () => { opened[fold.open ? 'add' : 'delete'](part.id); kept.set('folds', [...opened]); }); }
        return box;
      }));
      levels.disconnect(); for (const box of $.sheet.querySelectorAll('.part')) levels.observe(box);
      if (!force) $.main.scrollTop = top;
    }
    const on = new Map(); for (const t of threads()) if (t.turn !== 'closed') on.set(t.on, [...(on.get(t.on) || []), t]);
    for (const b of $.sheet.querySelectorAll('[data-say]')) {
      const ts = on.get(b.dataset.say) || [], mine = ts.some(t => t.turn === 'you' || t.draft);
      const text = ts.length ? many(ts.length, 'comment') : 'Comment', seen = b.dataset.row ? String(ts.length || '+') : text; if (b.textContent !== seen) { b.textContent = seen; if (!b.dataset.row) level(b.parentElement); }
      b.classList.toggle('has', !!ts.length); b.classList.toggle('quiet', !!ts.length && !mine); b.ariaLabel = `${text} on ${names.get(b.dataset.say)}`;
    }
    // What changed is marked where it stands, until it is seen.
    const news = new Map(fresh().map(c => [c.on, c]));
    for (const e of $.sheet.querySelectorAll('[data-piece]')) {
      e.classList.toggle('on', e.dataset.piece === fb.writing?.on);
      const c = news.get(e.dataset.piece), own = e.querySelector(`[data-tag="${CSS.escape(e.dataset.piece)}"]`); e.classList.toggle('changed', !!c);
      if (c && !own) (e.tagName === 'TR' ? e.cells[0] : e.querySelector('h3, h4, summary, figcaption, p') || e).append(h('button', { type: 'button', class: 'tag', 'data-tag': c.on, onclick: ev => { ev.stopPropagation(); ev.preventDefault(); const now1 = fresh().find(x => x.on === c.on); if (now1) showCard(now1.id, 'changes'); } }, 'Changed'));
    }
    $.sheet.querySelectorAll('[data-tag]').forEach(x => { if (!news.has(x.dataset.tag)) x.remove(); });
    place();
  }
  const titled = title => h('div', { class: 'titled' }, h('h1', {}, title));
  function drawNote() {
    $.sheet.querySelector('.note1')?.remove(); if (!fb.note) return;
    $.sheet.prepend(h('div', { class: 'note1', role: 'status' }, fb.note + ' ', fb.undo && btn(fb.undo.text, () => { const u = fb.undo; tell(''); u.run(); }, 'line'), btn('OK', () => tell(''))));
    $.main.scrollTop < 200 || (($.main.scrollTop = 0));
  }
  stops.push(() => levels.disconnect());

  Object.assign(fb, { drawPage, drawNote });
}
