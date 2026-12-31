// The build report. Every builder sends the same facts, whatever it builds, and this page shows them. It knows nothing about any one design.
// A part that was not sent is not shown. What the page works out itself is only a comparison with the build before.
import { h, many, when } from '../../app/helpers.js';

const NS = 'http://www.w3.org/2000/svg', s = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); e.append(...kids); return e; };
const RESULT = { passed: ['Passed', 'good'], failed: ['Failed', 'bad'], skipped: ['Skipped', ''], built: ['Built', 'good'], part: ['Partly built', 'warn'], error: ['Error', 'bad'], warning: ['Warning', 'warn'] };
export function reports(fb) {
  const { list, live, threads, link, btn, table, row, nameOf, request, busy } = fb, redraw = () => fb.draw();
  let shown = '';
  const all = () => list('builds').sort((a, b) => b.at.localeCompare(a.at)), good = b => b.state === 'passed', tag = v => h('span', { class: 'st ' + (RESULT[v]?.[1] ?? '') }, RESULT[v]?.[0] || v);
  const long = n => n < 1 ? 'under a second' : n < 60 ? Math.round(n) + ' s' : n < 3600 ? `${Math.floor(n / 60)} min${Math.round(n % 60) ? ' ' + Math.round(n % 60) + ' s' : ''}` : `${Math.floor(n / 3600)} h ${Math.round(n % 3600 / 60)} min`;
  const took = b => b.started ? (new Date(b.at) - new Date(b.started)) / 1000 : 0, level = (b, l) => (b.problems || []).filter(p => p.level === l).length, num = n => n.toLocaleString([], { maximumFractionDigits: 2 });
  const tile = (n, what, cls = '') => h('div', { class: 'tile ' + cls }, h('b', {}, String(n)), h('span', {}, what)), part = (title, ...more) => [h('h4', {}, title), ...more];
  // Only what both builds sent can be compared.
  function compared(b, old) {
    if (!old) return [];
    const more = (now, was, one, many1 = one + 's') => now === was ? `As many ${many1}` : `${num(Math.abs(now - was))} ${now > was ? 'more' : 'fewer'} ${Math.abs(now - was) === 1 ? one : many1}`, out = [more(b.tests.passed, old.tests.passed, 'passing test')];
    if (b.problems && old.problems) out.push(more(level(b, 'warning'), level(old, 'warning'), 'warning')); if (took(b) && took(old)) { const d = took(b) - took(old); out.push(Math.abs(d) < 5 ? 'It took as long' : `It took ${long(Math.abs(d))} ${d > 0 ? 'longer' : 'less'}`); }
    return out;
  }
  const change = (m, old) => { const w = old?.measures?.find(x => x.name === m.name && x.unit === m.unit); if (!w || !w.value) return ''; const p = (m.value - w.value) / w.value * 100; if (Math.abs(p) < .5) return 'Same'; const up = p > 0 ? 'up' : 'down'; return h('span', { class: m.better ? (m.better === up ? 'better' : 'worse') : '' }, `${up === 'up' ? 'Up' : 'Down'} ${num(Math.abs(Math.round(p * 10) / 10))}%${m.better ? (m.better === up ? ', better' : ', worse') : ''}`); };
  function report(b, old) {
    const f = b.changed, asks = (b.asks || []).map(id => threads().find(t => t.id === id)).filter(Boolean), cmp = compared(b, old), errors = level(b, 'error'), fails = (b.suites || []).flatMap(x => (x.failures || []).map(y => ({ ...y, suite: x.name })));
    const designs = b.designs || Object.keys(b.pages).map(page => ({ page }));
    return h('article', { class: 'report', 'data-build': b.id },
      h('div', { class: 'headed' }, h('h3', {}, b.name || 'Build', ' ', tag(b.state))), h('p', { class: 'small' }, [when(b.at), took(b) && 'took ' + long(took(b)), b.where && (b.where === 'cloud' ? 'in a cloud session' : 'on your PC'), b.branch && 'branch ' + b.branch].filter(Boolean).join(' · ')), b.note && h('p', {}, b.note),
      h('div', { class: 'tiles' }, tile(b.tests.passed, 'Tests passed'), tile(b.tests.failed || 0, 'Tests failed', b.tests.failed ? 'bad' : ''), b.problems ? [tile(errors, 'Errors', errors ? 'bad' : ''), tile(level(b, 'warning'), 'Warnings')] : '', f ? tile(f.added + f.changed + f.removed, 'Files changed') : ''),
      cmp.length ? h('p', {}, h('b', {}, 'Compared with the build before: '), cmp.join('. ') + '.') : '',
      asks.length ? part('Points for you', h('p', { class: 'small' }, 'Each one is a comment. Answer it on its page.'), table(['What it is', 'Where', 'State'], asks.map(t => row([h('div', {}, t.text), t.advice && h('div', { class: 'small' }, 'Claude recommends: ' + t.advice)], h('a', { href: '#' + t.on }, nameOf(t.on)), { closed: 'Closed', you: 'Waiting for you', claude: 'Waiting for Claude', new: 'Not sent yet' }[t.turn])))) : '',
      (b.problems || []).length ? part('Problems', table(['', 'What is wrong', 'Where'], [...b.problems].sort((x, y) => (x.level === 'warning') - (y.level === 'warning')).slice(0, 100).map(p => row(tag(p.level), [h('div', {}, p.what), p.fix && h('div', { class: 'small' }, p.fix)], p.where)))) : '',
      fails.length ? part('Tests that failed', table(['Test', 'Why'], fails.slice(0, 100).map(x => row([h('div', {}, x.name), h('div', { class: 'small' }, x.suite)], x.why)))) : '',
      part('Designs', table(['Page', 'Result', 'Note'], designs.map(d => row(link(d.page), tag(d.state || (good(b) ? 'built' : 'failed')), d.note)))),
      (b.steps || []).length ? part('Steps', table(['Step', 'Result', 'Time'], b.steps.map(x => row([h('div', {}, x.name), x.note && h('div', { class: 'small' }, x.note)], tag(x.state), x.seconds != null ? long(x.seconds) : '')))) : '',
      (b.suites || []).length ? part('Tests', table(['Group', 'Passed', 'Failed', 'Skipped'], b.suites.map(x => row(x.name, String(x.passed), String(x.failed || 0), String(x.skipped || 0))))) : '',
      (b.measures || []).length ? part('Measures', b.computer && h('p', { class: 'small' }, `It ran on ${b.computer.cpu}, ${many(b.computer.cores, 'core')}, ${b.computer.memory} GB, ${b.computer.system}.`), table(['Measure', 'Value', 'Since the build before', ...(b.computer ? ['In the repo'] : [])], b.measures.map(m => row(m.name, num(m.value) + (m.unit ? ' ' + m.unit : ''), change(m, old), ...(b.computer ? [m.kept ? 'Kept' : btn('Keep', () => request('keep', { build: b.id, measure: m.name }, 'keep ' + m.name), 'line', { disabled: busy(), title: 'Keep this number in the repo, with the computer it ran on' })] : []))))) : '',
      (b.outputs || []).length ? part('What came out', table(['What', 'Where'], b.outputs.map(x => row(x.name, x.where)))) : '',
      (b.left || []).length ? part('Left out', table(['What', 'Why'], b.left.map(x => row(x.what, x.why)))) : '');
  }
  // Tests passed, build by build. The table under it holds the same numbers.
  function line(bs) {
    const W = innerWidth < 760 ? 360 : 640, H = 150, L = 44, R = 60, T = 18, B = 26, xs = bs.map(b => b.tests.passed), lo = Math.min(...xs), hi = Math.max(...xs), pad = Math.max(1, (hi - lo) * .15), min = Math.max(0, lo - pad), max = hi + pad;
    const X = i => L + i * (W - L - R) / (bs.length - 1), Y = v => T + (max - v) * (H - T - B) / (max - min), svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Tests passed in the last ${bs.length} builds, from ${xs[0]} to ${xs.at(-1)}` });
    for (const v of new Set([lo, hi])) svg.append(s('line', { class: 'grid', x1: L, x2: W - R, y1: Y(v), y2: Y(v) }), s('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, String(v)));
    svg.append(s('polyline', { class: 'ln', points: bs.map((b, i) => X(i) + ',' + Y(b.tests.passed)).join(' ') }));
    bs.forEach((b, i) => svg.append(s('g', { class: 'pt' + (good(b) ? '' : ' bad') }, s('circle', { class: 'hit', cx: X(i), cy: Y(b.tests.passed), r: 16 }), s('circle', { cx: X(i), cy: Y(b.tests.passed), r: 4.5 }), s('title', {}, `${b.name || 'Build'}, ${when(b.at)}: ${b.tests.passed} passed, ${b.tests.failed || 0} failed`))));
    svg.append(s('text', { class: 'end', x: X(bs.length - 1) + 12, y: Y(xs.at(-1)) + 5 }, String(xs.at(-1))), s('text', { x: L, y: H - 6 }, when(bs[0].at)), s('text', { x: W - R, y: H - 6, 'text-anchor': 'end' }, when(bs.at(-1).at)));
    return h('figure', { class: 'trend' }, svg, h('figcaption', {}, 'Tests passed in each build, oldest on the left.'));
  }
  return function draw() {
    const bs = all(), b = bs.find(x => x.id === shown) || bs[0]; if (!b) return [h('div', { class: 'headed' }, h('h2', {}, 'Reports')), h('p', { class: 'empty' }, 'Nothing has been built yet.')];
    const open = id => () => { shown = id; redraw(); document.querySelector('.fb .report')?.scrollIntoView({ block: 'start' }); }, cut = bs.slice(0, 30);
    return [h('div', { class: 'headed' }, h('h2', {}, b === bs[0] ? 'Newest report' : 'Earlier report'), b !== bs[0] && btn('Show the newest', open(''), 'line')), report(b, bs[bs.indexOf(b) + 1]),
      bs.length > 1 && [h('div', { class: 'headed' }, h('h2', {}, 'Every build')), line(cut.slice(0, 12).reverse()), table(['When', 'Build', 'Tests', 'Time', 'Result'], cut.map(x => row(when(x.at), x === b ? h('b', {}, x.name || 'Build') : h('button', { type: 'button', class: 'as', onclick: open(x.id) }, x.name || 'Build'), x.tests.passed + (x.tests.failed ? `, ${x.tests.failed} failed` : ''), took(x) ? long(took(x)) : '', tag(x.state))))]].flat();
  };
}
