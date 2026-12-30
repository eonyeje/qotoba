// Builder versions: which version is running, and going back to the one before.
import { h } from '../../app/helpers.js';

export function versions(fb) {
  const { btn, log } = fb;
  function drawVersions() {
    return [h('p', { class: 'say' }, 'What each version of the Builder brought. The one before the newest is kept, so you can go back to it. Your design is the same in both.'), ...[...fb.versions.list].sort((a, b) => b.n - a.n).map(v => h('div', { class: 'vers' }, h('h3', {}, `Version ${v.n}: ${v.name}`), h('p', {}, v.about), v.n === fb.n ? h('b', {}, 'You are using this one') : (fb.versions.kept || []).includes(v.n) && btn(`Use version ${v.n}`, () => { log('Changed to version ' + v.n + ' of the Builder'); fb.choose(v.n); }, 'line')))];
  }
  fb.own.versions = drawVersions;
}
