// Opens the Builder on this machine, with a database that lives only in the browser tab:  node try.mjs PORT FOLDER [TESTS]
// FOLDER is the product's, and it starts from its pages. TESTS is a folder to serve as /tests. Nothing done here reaches the artifact or the files.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { page } from './core.mjs'; import { readAll } from './pages.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), core = path.join(here, '..'), home = path.resolve(process.argv[3] || '.'), extra = process.argv[4] && path.resolve(process.argv[4]), port = +process.argv[2] || 5317;
const cfg = JSON.parse(fs.readFileSync(path.join(home, 'builder.json'), 'utf8')), versions = JSON.parse(fs.readFileSync(path.join(core, 'versions.json'), 'utf8')), n = versions.newest, design = path.join(home, 'design');
const kind = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const stand = `<script>{
const docs = new Map(), hears = new Set(), snap = (id, d) => ({ id, exists: !!d, data: () => structuredClone(d), metadata: { fromCache: false } });
const of = c => ({ docs: [...docs].filter(([p]) => p.startsWith(c + '/')).map(([p, d]) => snap(p.slice(c.length + 1), d)), metadata: { fromCache: false } }), tell = () => hears.forEach(f => f());
const put = (p, d) => { d === undefined ? docs.delete(p) : docs.set(p, structuredClone(d)); setTimeout(tell, 20); };
const db = { doc: p => ({ get: async () => snap(p, docs.get(p)), set: async d => put(p, d), update: async d => { if (!docs.has(p)) throw Error('not there'); put(p, { ...docs.get(p), ...d }); }, delete: async () => put(p), onSnapshot(f) { const g = () => f(snap(p, docs.get(p))); hears.add(g); g(); return () => hears.delete(g); } }),
  collection: c => ({ get: async () => of(c), onSnapshot(f) { const g = () => f(of(c)); hears.add(g); setTimeout(g); return () => hears.delete(g); } }) };
const sent = [], comments = { canSendToClaude: async () => 'available', anchorFor: async () => ({}), sendToClaude: async m => { sent.push(m); return { threadId: 't1', commentId: 'x' }; } };
const seeded = fetch('/seed').then(r => r.json()).then(s => { for (const [k, v] of Object.entries(s)) docs.set(k, v); });
window.claude = { use: async n => { await seeded; return { db, comments }[n] || null; } }; window.TRY = { docs, sent, put };
}</script>`;
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (u === '/seed') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify(Object.fromEntries(Object.entries(readAll(design)).map(([id, p]) => ['pages/' + id, p])))); }
  r.setHeader('cache-control', 'no-store'); if (u === '/versions.json') { r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ ...versions, kept: [n] })); }
  const root = extra && u.startsWith('/tests/') ? extra : core, f = path.join(root, u === '/' ? 'index.html' : root === extra ? u.slice(6) : u.replace(`/v/${n}/`, '/')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  let s = fs.readFileSync(f); if (u === '/') s = page(core, cfg).replace('<head>', '<head>' + stand); r.setHeader('content-type', (kind[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8'); r.end(s);
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
