// Picks which version of the Builder to run. The artifact keeps the newest and the one before it, each in a folder of its own.
// If the newest fails to start, the one before opens instead.
const root = document.getElementById('root'), KEY = 'qfb:version';
const kept = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* a convenience only */ } } };
const versions = await (await fetch('./versions.json')).json(), here = versions.kept || [versions.newest];
let running = null, failed = [];

async function run(n, why = '') {
  running?.stop(); running = null;
  for (const v of [n, ...here.filter(v => v !== n).sort((a, b) => b - a)].filter(v => here.includes(v))) {
    try {
      const { start } = await import(`./v/${v}/builder.js`);
      root.replaceChildren();
      running = await start(root, { n: v, versions, choose, note: failed.length ? `Version ${failed.join(' and ')} did not start, so this is version ${v}.` : why });
      return;
    } catch (e) { console.error(`version ${v} did not start`, e); failed.push(v); }
  }
  root.innerHTML = '<p class="wait">No version of the Builder started. Nothing in your design is lost. Tell Claude in the chat.</p>';
}
function choose(n) { if (!here.includes(n)) return run(versions.newest, `Version ${n} is no longer kept, so this is version ${versions.newest}.`); failed = []; kept.set(KEY, n === versions.newest ? null : n); return run(n, `You are now using version ${n}.`); }
await run(+kept.get(KEY) || versions.newest);
