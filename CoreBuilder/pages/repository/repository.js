// The Repository page: where the work is, and how it moves.
import { h, many, when } from '../../app/helpers.js';
import { show } from '../../components/parts/parts.js';

export function repository(fb) {
  const { repo, waiting, held, app, standingAt, none, btn, request, busy, title, off, act, head, table, commit, going, push, commitRow } = fb;
  fb.ALONG = 'The closed comments and the changes of each page go in with it.';
  function drawRepo() {
    const r = repo(), xs = waiting(), good = xs.filter(x => !x.why.length), bad = xs.filter(x => x.why.length), old = app('old'), mine = r.commits || [], news = r.incoming || [];
    if (!r.at) return [h('p', { class: 'say' }, 'Where your work is, and how it moves.'), standingAt(), none('Claude has not looked at the repo yet.'), h('div', { class: 'btns' }, btn('Check now', () => request('look', {}, fb.LABEL.look), 'main', { disabled: busy() }))];
    const wait = held().length, stop = { disabled: off().disabled || !!wait }, note = x => ({ id: x.id, path: x.path, title: x.title, note: x.kind }), parted = (all, make) => ({ pages: all.filter(x => !x.path).map(make), files: all.filter(x => x.path).map(make) });
    const asWas = c => (id, name) => h('button', { type: 'button', class: 'as', disabled: busy(), title: 'Open this page as it was then', onclick: () => request('open', { commit: c.id, page: id }, 'open ' + title(id) + ' as it was') }, name);
    return [h('p', { class: 'say' }, 'Where your work is, and how it moves.'),
      h('div', { class: 'headed' }, h('p', { class: 'small' }, `Branch ${r.branch}, on ${r.where === 'cloud' ? 'a cloud session' : 'your PC'}. Checked ${when(r.at)}.`), btn('Check now', () => request('look', {}, fb.LABEL.look), 'line', off())), standingAt(),
      old.page && h('div', { class: 'old' }, h('div', { class: 'headed' }, h('h2', {}, old.title), btn('Close', () => act(() => app.remove('old')), 'line')), h('p', { class: 'small' }, `As it was in "${old.what}", ${when(old.at)}. This is not the page you have now.`), ...old.parts.map(p => show(p.html))),
      head('Update', news.length, btn('Update', () => request('update', {}, 'update'), news.length ? 'main' : 'line', { disabled: off().disabled || !news.length })),
      news.length ? table(['When', 'Who', 'What', 'Changed'], news.flatMap(c => commitRow('new', c, [when(c.at), c.who, c.what]))) : none('Nothing new on ' + r.main + '.'),
      head('Commit', good.length, btn('Commit', () => commit(false), 'main', { disabled: stop.disabled || !going().length }), btn('Commit and Push', () => commit(true), 'line', { disabled: stop.disabled || !going().length })),
      wait ? h('p', { class: 'held' }, `${many(wait, 'page')} ${wait === 1 ? 'is' : 'are'} not ready, so nothing can be committed or pushed yet.`) : null,
      bad.length && [h('h3', {}, 'Not ready'), fb.files({ key: 'notyet', ...parted(bad, x => ({ ...note(x), note: x.path ? '' : x.why.join(', ') })), filesNote: 'Not tested as it is now' })],
      good.length ? [bad.length ? h('h3', {}, 'Ready') : '', fb.files({ key: 'goes', ...parted(good, note), filesNote: good.some(x => x.path && x.kind !== 'Benchmark') ? 'Tested' : '', ticks: true }), good.some(x => !x.path) && h('p', { class: 'small' }, fb.ALONG)] : none(xs.length ? 'Nothing is ready yet.' : 'Everything is committed.'),
      head('Push', mine.length, btn('Push', push, 'line', { disabled: stop.disabled || !mine.length })),
      mine.length ? [h('p', {}, r.where === 'cloud' ? h('b', {}, many(mine.length, 'commit') + ' only in this cloud session. ') : '', `Push merges with ${r.main} and sends it to origin.`), table(['When', 'What', 'Changed'], mine.flatMap(c => commitRow('mine', c, [when(c.at), c.what])))] : none('Everything is on origin.'),
      head('History'), (r.history || []).length ? [h('p', {}, 'Press a page to open it as it was.'), table(['When', 'What', 'Changed'], r.history.flatMap(c => commitRow('past', c, [when(c.at), c.what], asWas(c))))] : none('No commits yet.')].flat(2);
  }
  fb.own.repo = drawRepo;
}
