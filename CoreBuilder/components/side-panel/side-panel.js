// The panel on the right. It holds the Comments and Changes tabs.
import { kept, h, OWN, many } from '../../app/helpers.js';

export function sidePanel(fb) {
  const { $, pageOf, btn, wide, go, live, light, belongs, homeOf, within, threads, list, tree } = fb;
  $.tabC = btn('', () => setTab('comments'), '', { role: 'tab' }); $.tabD = btn('', () => setTab('changes'), '', { role: 'tab' });
  $.side = h('aside', { class: 'side', ariaLabel: 'Comments and changes' },
    h('div', { class: 'tabs1', role: 'tablist' }, $.tabC, $.tabD, btn('Hide', () => { fb.sideOpen = false; if (wide()) kept.set('side', false); fb.drawFrame(); }, 'x')),
    $.write = h('div', { class: 'write', hidden: true }), $.list = h('div', { class: 'list' }));
  fb.badge = (c, more = '') => c ? h('span', { class: 'n ' + more }, c) : '';
  fb.drawTabs = ({ open1, mine, news }) => {
    $.side.hidden = !fb.sideOpen; $.tabC.replaceChildren('Comments', fb.badge(open1.length, mine.length ? 'say' : 'say wait')); $.tabD.replaceChildren('Changes', fb.badge(news.length, 'chg'));
    $.tabC.ariaSelected = fb.tab === 'comments'; $.tabD.ariaSelected = fb.tab === 'changes';
  };
  const foldList = (...a) => folded(...a);
  const setTab = t => { fb.tab = t; kept.set('tab', t); fb.drawFrame(); drawList(); $.list.scrollTop = 0; };
  // Brings one card of the panel into view and marks it.
  fb.lit = '';
  function showCard(id, which) {
    fb.sideOpen = true; fb.tab = which; fb.lit = id; fb.drawFrame(); drawList();
    const c = $.list.querySelector('.card.now'); if (c) $.list.scrollTop += c.getBoundingClientRect().top - $.list.getBoundingClientRect().top - 8;
  }
  // Goes to what a comment or a change is about, opens the section it is folded into, and lights it up.
  const showItem = on => (on === 'project' ? false : pageOf(on)) && btn('Show item', () => { if (!wide()) fb.sideOpen = false; go(on); fb.drawFrame(); if (live.pages.has(on)) { $.main.scrollTop = 0; light($.sheet.querySelector('.titled')); } });
  const from = x => belongs(x) !== fb.at && homeOf(x) && h('div', { class: 'reach' }, OWN[homeOf(x)] || live.pages.get(homeOf(x)).title);
  const tidy = box => { box.querySelectorAll('details').forEach(d => { d.open = true; }); return box; };
  function drawList() {
    const here = within(), top = $.list.scrollTop;
    const ts = threads(), cs = list('changes').sort((a, b) => b.at.localeCompare(a.at)), out = [];
    const group = (title, items, draw1) => items.length && out.push(h('h3', {}, title), ...items.map(draw1));
    if (!OWN[fb.at] || fb.at === 'home' || fb.at === 'requests') { const p = live.pages.get(fb.at); out.push(h('p', { class: 'scope' }, 'In ', h('b', {}, fb.at === 'home' ? 'the whole project' : p?.title || OWN[fb.at]), p && tree().kids.has(fb.at) ? ' and every page inside it' : '')); }
    if (fb.tab === 'comments') {
      if (fb.at === 'requests') out.push(h('p', { class: 'small' }, 'To comment, open a request and press Comment.'));
      else if (OWN[fb.at] && fb.at !== 'home') out.push(h('p', { class: 'empty' }, 'This page takes no comments. Home shows every comment in the project.'));
      else if (!fb.writing) out.push(h('div', { class: 'btns', style: 'margin:0 0 12px' }, fb.at === 'home' ? btn('Comment on the project', () => fb.write({ on: 'project' }), 'line') : btn('Comment on this page', () => fb.write({ on: fb.at }), 'line')));
      const mine = ts.filter(here), left = fb.unfinished().filter(here); group('Not finished', left, fb.drawUnfinished);
      group('Not sent yet', mine.filter(t => t.draft), fb.drawThread); group('Waiting for you', mine.filter(t => t.turn === 'you' && !t.draft), fb.drawThread); group('Waiting for Claude', mine.filter(t => t.turn === 'claude' && !t.draft), fb.drawThread);
      const shut = mine.filter(t => t.turn === 'closed' && !t.draft); if (shut.length) out.push(foldList('shut', `Closed (${shut.length})`, shut.map(fb.drawThread)));
      if (!mine.length && !left.length) out.push(h('p', { class: 'empty' }, fb.at === 'home' ? 'No comments yet.' : OWN[fb.at] ? '' : 'No comments here. Point at a part, or tap it, and press Comment.'));
    } else {
      const mine = cs.filter(here), news = mine.filter(c => !c.seenAt); if (news.length) out.push(h('div', { class: 'btns', style: 'margin:0 0 12px' }, btn(['Seen all changes', h('span', { class: 'n chg' }, news.length)], () => fb.seen(news, fb.at === 'home' ? '' : fb.at), 'line')));
      group('New', news, fb.drawChange);
      const old = mine.filter(c => c.seenAt); if (old.length) out.push(foldList('old', `Seen (${old.length})`, old.map(fb.drawChange)));
      if (!mine.length) out.push(h('p', { class: 'empty' }, fb.at === 'home' ? 'Nothing has changed yet.' : 'Nothing has changed here.'));
    }
    $.list.replaceChildren(...out); $.list.scrollTop = top;
  }
  const unfolded = new Set();
  const folded = (key, title, cards) => h('details', { class: 'more', open: unfolded.has(key), ontoggle: e => unfolded[e.target.open ? 'add' : 'delete'](key) }, h('summary', {}, title), ...cards);

  Object.assign(fb, { showCard, showItem, from, tidy, foldList, drawList });
}
