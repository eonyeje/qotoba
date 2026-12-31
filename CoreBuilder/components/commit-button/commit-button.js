// The one button for Commit and Push in the top bar. It first lists what goes in.
import { h, many } from '../../app/helpers.js';

export function commitButton(fb) {
  const { going, held, files, repo, busy, btn, push, commit, go, $ } = fb;
  // One button: Commit while something can be committed, Push when only commits are waiting, greyed out otherwise. It first lists what goes in.
  let open = '';
  const holder = h('span', { class: 'one' });
  const sheet = h('div', { class: 'ask', hidden: true, role: 'dialog', ariaLabel: 'What goes in' });
  function drawCommit() {
    const xs = going(), cs = repo().commits || [], b = busy(), wait = held().length, can = !!repo().at && !b && !wait, what = xs.length || !cs.length ? 'commit' : 'push', n = what === 'commit' ? xs.length : cs.length;
    if (!can || (open === 'push') !== (what === 'push') && open !== 'menu' || !n) open = '';
    const turn = to => () => { open = open === to ? '' : to; drawCommit(); };
    holder.replaceChildren(btn([b ? 'Waiting for Claude' : what === 'commit' ? 'Commit' : 'Push', n && !b ? h('span', { class: 'n' }, n) : ''], turn(what), 'line', { id: 'work', disabled: !can || !n, title: wait && !b ? many(wait, 'page') + ' not ready yet' : null }), ...(what === 'commit' && can && n ? [btn('▾', turn('menu'), 'line', { ariaLabel: 'More ways to commit', id: 'workmore' })] : []));
    sheet.hidden = !open; const close = btn('Cancel', () => { open = ''; drawCommit(); }), some = (list, draw) => [...list.slice(0, 8).map(x => h('li', {}, draw(x))), list.length > 8 && h('li', {}, `and ${list.length - 8} more`)], end = run => () => { open = ''; drawCommit(); run(); };
    if (open === 'menu') sheet.replaceChildren(btn('Commit', turn('commit')), btn('Commit and Push', turn('both')));
    else if (open === 'push') sheet.replaceChildren(h('b', {}, `Push to ${repo().main}`), h('ul', {}, some(cs, c => c.what)), h('div', { class: 'btns' }, btn('Push', end(push), 'main'), close));
    else if (open) { const both = open === 'both'; sheet.replaceChildren(h('b', {}, 'This goes in'), h('div', { class: 'what' }, files({ key: 'ask', pages: xs.filter(x => !x.path).map(x => ({ id: x.id, title: x.title, note: x.kind })), files: xs.filter(x => x.path).map(x => ({ path: x.path, note: x.kind })), filesNote: xs.some(x => x.path && x.kind !== 'Benchmark') ? 'Tested' : '' })), xs.some(x => !x.path) && h('p', { class: 'small' }, fb.ALONG), both && cs.length ? h('p', {}, many(cs.length, 'earlier commit') + ' will be pushed too.') : '', h('div', { class: 'btns' }, btn(both ? 'Commit and Push' : 'Commit', end(() => commit(both)), 'main'), close, btn('Choose', () => { open = ''; drawCommit(); go('repo'); }))); }
  }
  $.work.replaceWith(holder); $.top.append(sheet); fb.shutCommit = () => { if (open) { open = ''; drawCommit(); } };

  Object.assign(fb, { drawCommit });
}
