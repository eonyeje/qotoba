// What goes in the repo beside the designs, in the product's folder, under history/:
//   comments/<id>.json    one closed thread, with its answers
//   changes/<time>.json   the changes that went in with one commit
//   benchmarks/<name>.json   one number from a build that the owner chose to keep, with the computer it ran on
// Two branches never write the same new file, so git joins them by itself.
import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const text = v => JSON.stringify(v, null, 1) + '\n', stamp = at => at.replace(/[:.]/g, '-'), byTime = (a, b) => String(a.at).localeCompare(String(b.at));
const list = d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json')).sort().map(f => path.join(d, f)) : [], read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
export const computer = () => ({ cpu: (os.cpus()[0]?.model || os.arch()).trim(), cores: os.cpus().length, memory: Math.round(os.totalmem() / 2 ** 30), system: process.platform === 'win32' ? os.version() : `${os.type()} ${os.release()}` });

export function history(home) {
  const at = path.join(home, 'history'), dir = k => path.join(at, k);
  // Everything in the repo, as it was in the database. It fills a new Builder.
  function all() {
    const comments = {}, changes = {};
    for (const f of list(dir('comments'))) { const { id, answers = [], ...root } = JSON.parse(read(f)); comments[id] = root; for (const { id: a, ...d } of answers) comments[a] = d; }
    for (const f of list(dir('changes'))) for (const { id, ...d } of JSON.parse(read(f))) changes[id] = d;
    return { comments, changes };
  }
  // The closed threads and the seen changes of these pages that the repo doesn't have yet. Open threads, drafts and unseen changes stay in the artifact.
  // Gives the files it wrote, and a way back for when the commit fails.
  function along(db, wanted, pageOf, now) {
    const rows = c => Object.entries(db[c]).map(([id, d]) => ({ id, ...d.data })), said = rows('comments'), known = all().changes, was = [];
    const put = (f, s) => { const old = fs.existsSync(f) ? read(f) : null; if (old === s) return false; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); was.push([f, old]); return true; };
    let comments = 0; for (const c of said) if (!c.to && c.closedAt && wanted.has(pageOf(c))) { const answers = said.filter(a => a.to === c.id && a.sentAt !== null).sort(byTime); if (put(path.join(dir('comments'), c.id + '.json'), text({ ...c, answers }))) comments++; }
    const changes = rows('changes').filter(c => c.seenAt && !known[c.id] && wanted.has(pageOf(c))).sort(byTime); if (changes.length) put(path.join(dir('changes'), `${stamp(now)}-${crypto.randomUUID().slice(0, 4)}.json`), text(changes));
    return { files: was.map(([f]) => f), comments, changes: changes.length, undo: () => { for (const [f, old] of was) if (old === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, old); } };
  }
  function keep(b, m) {
    const name = m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'benchmark'; fs.mkdirSync(dir('benchmarks'), { recursive: true });
    fs.writeFileSync(path.join(dir('benchmarks'), `${name}-${stamp(b.at)}.json`), text({ name: m.name, value: m.value, unit: m.unit, better: m.better, build: b.name, at: b.at, branch: b.branch, where: b.where, computer: b.computer }));
  }
  return { at, all, along, keep };
}
