// The Build page: what can be built, what can be run, and the build reports.
import { h, when, many } from '../../app/helpers.js';
import { ON } from '../../app/asking.js';
import { reports } from './reports.js';
import { hash } from '../../app/shared.js';

export function buildPage(fb) {
  const { pages, ask, app, busy, live, btn, request, running, head, table, row, link, list, threads, comma, nameOf, foldList, standing, builds, standingAt, none } = fb;
  function drawRun(last) {
    const can = pages().filter(p => p.build?.run?.length), a = ask(), r = app('run'), asked = busy() && a.do === 'run', name = id => live.pages.get(id)?.title || r.name || 'The build';
    const halt = () => btn('Stop', () => request('stop', { page: r.page || a.page || null }, 'stop ' + name(running() ? r.page : a.page)), 'main', { disabled: busy() && a.do !== 'run' });
    const strip = (running() || asked) && h('div', { class: 'state running' }, h('div', { class: 'headed' }, h('p', {}, h('b', {}, running() ? 'Running: ' : 'Starting: '), name(running() ? r.page : a.page), running() && [`, on ${ON[r.on] || 'this machine'}, since ${when(r.at)}. `, r.text]), halt()));
    if (!can.length) return [strip];
    return [head('Can be run'), strip, table(['Page', 'Last build', 'Run it on'], can.map(p => { const b = last.find(x => x.pages?.[p.id]), ok = b?.state === 'passed'; return row(link(p.id), b ? (ok ? 'Passed, ' : 'Failed, ') + when(b.at) : 'Not built yet', h('div', { class: 'btns' }, p.build.run.map(on => btn({ desktop: 'Desktop', mobile: 'Mobile simulator', browser: 'Browser' }[on] || on, () => request('run', { page: p.id, build: b.id, on }, `run ${p.title} on ${ON[on] || on}`), 'line', { disabled: busy() || running() || !ok })))); }))];
  }
  const unbuilt = new Set();
  const drawReports = reports(fb);
  function drawBuild() {
    const why = standing(), last = builds(), all = pages().filter(p => p.build).map(p => {
      const is = hash(live.pages.get(p.id)), b = last.find(x => x.pages?.[p.id]), needs = (p.build.needs || []).filter(id => why(id).length || !live.pages.has(id));
      const stop = [p.build.blocked, ...why(p.id), ...(needs.length ? [['Needs ', comma(needs.map(link))]] : [])].filter(Boolean);
      return { ...p, is, stop, state: !b ? 'Not built' : b.pages[p.id] !== is ? 'Changed since it was built' : b.state === 'passed' ? 'Built' : 'Failed' };
    });
    // What is already built as it stands is not ticked, but can be: a build can be repeated.
    const can = all.filter(p => !p.stop.length), on = p => unbuilt.has(p.id) !== (p.state !== 'Built'), chosen = can.filter(on);
    return [h('p', { class: 'say' }, 'Which designs can be turned into code, and how each build went.'), standingAt(),
      head('Ready to build', can.length, btn(chosen.length ? 'Build ' + chosen.length : 'Build', () => request('build', { pages: Object.fromEntries(chosen.map(p => [p.id, p.is])) }, 'build ' + chosen.map(p => p.title).join(', ')), 'main', { disabled: busy() || !chosen.length })),
      all.length ? table(['', 'Page', 'State', 'In the way'], all.map(p => row(h('input', { type: 'checkbox', disabled: !!p.stop.length, checked: !p.stop.length && on(p), ariaLabel: p.title, onchange: () => { unbuilt[unbuilt.has(p.id) ? 'delete' : 'add'](p.id); fb.draw(); } }), link(p.id), p.state, comma(p.stop))), 'ticks') : none('No page chooses Build yet.'),
      ...drawRun(last), ...drawReports()].flat();
  }
  fb.own.build = drawBuild;
}
