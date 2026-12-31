// Asking the session for one thing at a time (app/ask), and showing how that request stands.
import { now, h, when, many } from './helpers.js';
import { show } from '../components/parts/parts.js';

const LABEL = { look: 'look at the repo', update: 'update', commit: 'commit', push: 'push', open: 'open an earlier version', build: 'build', keep: 'keep a benchmark', newer: 'look for updates', install: 'install the updates', run: 'run it', stop: 'stop it' };
export const ON = { desktop: 'the desktop', mobile: 'a mobile simulator', browser: 'the browser' };

export function asking(fb) {
  const { app, live, act, tell, wake, btn } = fb;
  const repo = () => app('repo');
  const ask = () => app('ask');
  const busy = () => ['asked', 'working', 'choose'].includes(ask().state);
  const title = id => live.pages.get(id)?.title || repo().names?.[id] || id;
  async function request(what, data, said) {
    if (busy() && what !== 'stop') return; const t = now(), ok = await act(() => app.set('ask', { do: what, state: 'asked', at: t, ...data })); if (!ok) return;
    await call(what, said);
  }
  async function call(what, said) {
    const slow = setTimeout(() => tell('The app has not answered yet. It may be asking whether this page may comment for you. Your request is kept.'), 15000);
    const why = await wake(`${['look', 'newer'].includes(what) ? 'Check now' : what[0].toUpperCase() + what.slice(1)} was pressed in the Builder: ${said}. The request is in the database, in app/ask. How a session works with this Builder is in the artifact's guide.html.`);
    clearTimeout(slow); tell(why ? 'Your request is kept. ' + why : 'Claude has been asked to ' + said + '.');
  }
  function standingAt() {
    const a = ask();
    if (a.state === 'choose') return h('div', { class: 'state' }, h('b', {}, 'The same part was changed twice. '), 'Choose which one to keep. Nothing goes in until you have.', ...a.clashes.map(c => h('div', { class: 'clash' }, h('p', {}, fb.link(c.page)), h('div', { class: 'two' }, ...[['mine', 'Yours'], ['theirs', 'From main']].map(([k, t]) => h('div', { class: a.picks?.[c.id] === k ? 'is' : '' }, h('small', {}, t), side(c[k]), btn(a.picks?.[c.id] === k ? 'Chosen' : 'Keep this', () => act(() => app.set('ask', { ...a, picks: { ...a.picks, [c.id]: k } })), 'line')))))),
      h('div', { class: 'btns' }, btn('Continue', async () => { if (await act(() => app.set('ask', { ...ask(), state: 'asked' }))) await call(a.do, LABEL[a.do] + ' with your choices'); }, 'main', { disabled: a.clashes.some(c => !a.picks?.[c.id]) }), btn('Cancel', cancel)));
    if (busy()) return h('div', { class: 'state' }, a.state === 'working' ? a.text || 'Claude is working on it.' : `Waiting for Claude to ${LABEL[a.do] || a.do}. If no session is open, it starts when one is. `, a.state === 'asked' && btn('Cancel', cancel, 'line'));
    return a.text && h('div', { class: 'state last' + (a.state === 'failed' ? ' bad' : '') }, h('b', {}, a.state === 'failed' ? 'Not done. ' : 'Last: '), a.text, ' ', h('small', {}, when(a.doneAt)));
  }
  const cancel = () => act(() => app.set('ask', { do: ask().do, state: 'cancelled', at: now() }));
  const side = v => v == null ? h('p', {}, 'Taken out') : v.html ? show(/^\s*<tr/.test(v.html) ? `<table><tbody>${v.html}</tbody></table>` : v.html) : v.parts ? h('p', {}, 'The whole page: ' + v.title) : h('p', {}, Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v));
  // A page says by itself that it can be run, and on what. Nothing else ever gets a Run button, and what runs can always be stopped.
  const running = () => app('run').state === 'running';
  // What came back is said once, on whatever page is open.
  let heard;
  function hear() { const a = ask(), t = a.doneAt || ''; if (heard !== undefined && t && t !== heard) tell((a.state === 'failed' ? 'Not done. ' : '') + a.text); heard = t; }
  // What the top bar says beside the button: what is running, or that main has moved.
  const workNote = () => running() ? 'Running: ' + (live.pages.get(app('run').page)?.title || app('run').name || 'the build') : busy() || !repo().at ? '' : [fb.held().length && many(fb.held().length, 'page') + ' not ready', repo().incoming?.length && many(repo().incoming.length, 'commit') + ' new on ' + repo().main].filter(Boolean).join(', ');

  Object.assign(fb, { title, repo, ask, busy, request, standingAt, running, hear, workNote, LABEL });
}
