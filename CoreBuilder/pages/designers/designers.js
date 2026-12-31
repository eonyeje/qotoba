// The Designers page: the updates there are, to choose from, and what is installed.
import { h, many, when } from '../../app/helpers.js';

export function designers(fb) {
  const { app, repo, request, standingAt, head, none, btn, off, table, row, busy } = fb, ticked = new Set();
  // Ticking an update ticks the ones it needs too. Taking the tick off one takes it off those that need it.
  function tick(list, u, on) {
    ticked[on ? 'add' : 'delete'](u.id); for (const x of list) if (on ? u.needs?.includes(x.id) && !ticked.has(x.id) : x.needs?.includes(u.id) && ticked.has(x.id)) tick(list, x, on);
  }
  const line = (list, u) => row(h('input', { type: 'checkbox', checked: ticked.has(u.id), disabled: !!u.why || busy(), ariaLabel: 'Install ' + u.name, onchange: e => { tick(list, u, e.target.checked); fb.draw(); } }), h('b', {}, u.name), u.have, u.to,
    [u.why && h('p', {}, h('b', {}, "Can't be installed. "), u.why), ...(u.news || []).map(v => h('p', {}, h('b', {}, `${v.n}: ${v.name}. `), v.about)), u.needs?.length && h('p', { class: 'small' }, 'Needs ' + u.needs.map(id => list.find(x => x.id === id)?.name || id).join(', '))].filter(Boolean));
  function updates(c) {
    const list = c.updates || [], can = list.filter(u => !u.why), chosen = can.filter(u => ticked.has(u.id));
    if (c.state === 'made') return [h('p', {}, 'CoreBuilder is made in this repo, so there is nothing to install.')];
    return [h('p', { class: 'small' }, !c.at ? 'Not checked yet.' : c.state === 'unreachable' ? `The repo that updates come from could not be reached, ${when(c.at)}. Claude tries again.` : `Checked ${when(c.at)}.`),
      list.length ? table(['Install', 'Update', 'You have', 'New', 'What changed'], list.map(u => line(list, u))) : c.at && c.state !== 'unreachable' && h('p', {}, 'Everything is up to date.'),
      can.length && h('div', { class: 'btns' }, btn(chosen.length ? 'Install ' + many(chosen.length, 'update') : 'Install', () => { const install = Object.fromEntries(chosen.map(u => [u.id, u.to])); ticked.clear(); return request('install', { install }, `install ${chosen.map(u => `${u.name} ${u.to}`).join(', ')}`); }, 'main', { disabled: !chosen.length || busy() || !repo().at }))];
  }
  fb.own.installed = () => {
    const c = app('core'), waits = (repo().code || []).some(x => x.core);
    return [h('p', { class: 'say' }, 'The updates there are, and what this Builder is made of.'), ['newer', 'install'].includes(app('ask').do) && busy() && standingAt(),
      head('Updates', 0, c.state !== 'made' && btn('Check now', () => request('newer', {}, fb.LABEL.newer), 'line', off())), ...updates(c),
      head('Installed', 0), h('p', {}, h('b', {}, 'CoreBuilder, '), `version ${fb.versions.newest}.`, waits && ' It is not in the repo yet, and goes in with your next Commit.'),
      none('There are no designers yet. Those that come with CoreBuilder, and this project\'s own, will be listed here.')].flat(2);
  };
}
