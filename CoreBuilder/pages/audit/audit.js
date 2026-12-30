// Audit: who did what, and when.
import { h, when } from '../../app/helpers.js';

export function audit(fb) {
  const { list, pageOf, nameOf } = fb;
  function drawAudit() {
    const all = list('audit').flatMap(b => b.entries || []).sort((a, b) => b.at.localeCompare(a.at)), cut = all.slice(0, 300);
    return [h('p', { class: 'say' }, 'Who did what, and when. Every action is written here.'), all.length ? h('div', { class: 'tw' }, h('table', { class: 'audit' }, h('thead', {}, h('tr', {}, ...['When', 'Who', 'What'].map(t => h('th', {}, t)))), h('tbody', {}, ...cut.map(a => h('tr', {}, h('td', {}, when(a.at)), h('td', {}, a.by === 'owner' ? 'You' : 'Claude'), h('td', {}, a.what, a.where && [': ', a.where === 'project' || pageOf(a.where) ? h('a', { href: '#' + (a.where === 'project' ? 'home' : a.where) }, nameOf(a.where)) : a.where])))))) : h('p', { class: 'empty' }, 'Nothing yet.'), all.length > cut.length && h('p', { class: 'small' }, `The newest 300 of ${all.length} are shown.`)];
  }
  fb.own.audit = drawAudit;
}
