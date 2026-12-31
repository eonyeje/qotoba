// Uses the Builder the way a person does, and says what did not work. It runs in the page that this opens:  node CoreBuilder/session/try.mjs PORT tests/sample tests
//   import('/tests/page-checks.js').then(m => m.run())
// Every component and page keeps its own checks in its folder. On the sample they all run, in this order, because each goes on from the one before.
// On a product's own pages only the last kind runs: every page draws, and nothing sticks out.
const WHERE = ['components/comments/checks.js', 'components/changes/checks.js', 'components/page-view/checks.js', 'pages/repository/checks.js', 'pages/builds/checks.js', 'pages/requests/checks.js', 'pages/designers/checks.js', 'pages/versions/checks.js', 'components/file-tree/checks.js', 'components/menu/checks.js', 'components/page-view/pages-checks.js', 'components/comments/unfinished-checks.js'];
export async function run() {
  const out = [], T = {}; for (let i = 0; i < 100 && !document.querySelector('.fb h1'); i++) await new Promise(r => setTimeout(r, 100));
  const { newest } = await (await fetch('/versions.json')).json(), { hash } = await import(`/v/${newest}/app/shared.js`);
  T.ok = (name, good, got = '') => out.push((good ? 'ok   ' : 'BAD  ') + name + (good ? '' : ' · ' + JSON.stringify(got))); T.wait = (ms = 160) => new Promise(r => setTimeout(r, ms)); T.t = () => new Date().toISOString();
  T.q = s => document.querySelector(s); T.qa = s => [...document.querySelectorAll(s)]; T.all = c => [...TRY.docs].filter(([p]) => p.startsWith(c + '/')); T.text = s => T.q(s)?.textContent || '';
  T.press = async (label, inside = '.fb') => { const b = T.qa(inside + ' button').find(b => b.textContent.trim().startsWith(label) && !b.disabled && b.offsetParent); if (!b) { T.ok('there is a button: ' + label, false); return; } b.click(); await T.wait(); };
  T.type = async words => { const a = T.q('#words'); a.value = words; a.dispatchEvent(new Event('input')); await T.wait(20); }; T.open = async id => { location.hash = id; await T.wait(250); };
  T.panel = async () => { if (T.q('.side').hidden) await T.press('Comments', '.top'); }; T.top1 = () => T.qa('.top button').find(b => b.textContent.startsWith('Comments')).textContent; T.say = id => T.qa(`[data-say="${id}"]`)[0];
  // Build and Repository
  T.askd = () => TRY.docs.get('app/ask'); T.tools = async () => { if (T.q('.only').offsetParent && !T.q('.tools').classList.contains('open')) { T.q('.only').click(); await T.wait(60); } }; T.bar = () => T.text('.one'); T.H = async id => hash(TRY.docs.get('pages/' + id));
  T.lineOf = name => T.qa('.sheet .files .row').find(r => r.querySelector('.name').textContent === name);
  T.rowOf = name => T.qa('.sheet .work tr').find(r => r.textContent.includes(name)); T.done = async words => { TRY.put('app/ask', { ...T.askd(), state: 'done', text: words, doneAt: T.t() }); await T.wait(250); };
  const sample = document.title === 'Sample' && TRY.docs.has('pages/plants');
  for (const f of sample ? WHERE : WHERE.filter(f => f.endsWith('/pages-checks.js'))) { const n = out.length; try { await (await import('/' + f)).default(T); } catch (e) { out.push(`BAD  ${f} stopped: ${e.message} ${String(e.stack).split('\n')[1]}`); } if (out.length === n) out.push('BAD  ' + f + ' checked nothing'); }
  return [...out.filter(x => x.startsWith('BAD')), out.filter(x => x.startsWith('ok')).length + ' ok'];
}
