// The database as files. The session exports it (one <collection>.jsonl each) and writes back what is given here, with the version each document had.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
export const now = () => new Date().toISOString(), uid = p => p + '-' + crypto.randomUUID().slice(0, 13);
export function files(o) {
  const live = () => Object.fromEntries(['pages', 'comments', 'changes', 'app', 'builds', 'requests'].map(c => { const f = path.join(o.live, c + '.jsonl'), r = {}; if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l.startsWith('{')) { const d = JSON.parse(l); if (d.id && d.data) r[d.id] = { data: d.data, version: d.version }; } return [c, r]; }));
  const set = (at, data, was) => ({ op: 'set', path: at, data, ...(was ? { ifVersion: was.version } : {}) });
  const audit = entries => set(`audit/${now().slice(0, 10)}-s-${crypto.randomUUID().slice(0, 8)}`, { entries: entries.map(([what, where = '']) => ({ at: now(), by: 'session', what, where })) });
  // The writes as files, and the two lists the artifact tools take.
  function give(ops, more = {}) {
    fs.rmSync(o.out, { recursive: true, force: true }); fs.mkdirSync(o.out, { recursive: true }); const files = [], gone = [];
    ops.forEach((x, i) => { if (x.op === 'delete') return gone.push(x); const f = path.resolve(o.out, String(i).padStart(3, '0') + '.json'); fs.writeFileSync(f, JSON.stringify(x.data)); files.push({ op: x.op, path: x.path, file_path: f.replace(/\\/g, '/'), ...(x.ifVersion ? { ifVersion: x.ifVersion } : {}) }); });
    console.log(JSON.stringify({ ...more, files, delete: gone }, null, 1));
  }
  return { live, set, audit, give, now, uid };
}
