// The Designers page: which CoreBuilder this is, whether there is a newer one, and which designers there are.
import { h, when } from '../../app/helpers.js';

export function designers(fb) {
  const { app, repo, request, standingAt, head, none, btn, off } = fb;
  const brings = list => (list || []).map(v => h('div', { class: 'vers' }, h('h3', {}, `Version ${v.n}: ${v.name}`), h('p', {}, v.about)));
  function said(c) {
    if (c.state === 'made') return [h('p', {}, h('b', {}, `Version ${fb.versions.newest}. `), 'It is made in this repo, so there is nothing to bring in.')];
    const waits = (repo().code || []).some(x => x.core);
    return [c.state === 'held' ? h('div', { class: 'state last bad' }, h('b', {}, `Version ${c.newest} is out, but it was held back. `), c.why)
      : c.state === 'unreachable' ? h('p', {}, h('b', {}, `Version ${c.version}. `), `The repo it comes from could not be reached, ${when(c.at)}. Claude tries again.`)
      : c.state === 'updated' ? h('p', {}, h('b', {}, `Version ${c.version}. `), `Updated by itself from version ${c.from}, ${when(c.at)}.`)
      : c.state === 'newest' ? h('p', {}, h('b', {}, `Version ${c.version}, the newest. `), `Checked ${when(c.at)}.`)
      : h('p', {}, h('b', {}, `Version ${fb.versions.newest}. `), 'Claude has not looked for a newer one yet.'),
      waits && h('p', {}, 'The newer CoreBuilder is not in the repo yet. It goes in with your next Commit.'),
      h('p', { class: 'small' }, 'Claude looks once a day, the first time it works with this Builder. A newer one comes in by itself. Your pages, comments and history stay as they are.'),
      c.news?.length && h('h3', {}, c.state === 'held' ? 'What it would bring' : 'What it brought'), ...brings(c.news)];
  }
  fb.own.installed = () => { const c = app('core'); return [h('p', { class: 'say' }, 'What this Builder is made of, and whether it is up to date.'), app('ask').do === 'newer' && standingAt(),
    head('CoreBuilder', 0, c.state !== 'made' && btn('Check now', () => request('newer', {}, fb.LABEL.newer), 'line', off())), ...said(c), head('Designers', 0), none('There are no designers yet. Those that come with CoreBuilder, and this project\'s own, will be listed here.')].flat(2); };
}
