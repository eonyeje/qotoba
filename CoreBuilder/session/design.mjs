// The design: changing pages, answering comments, and requests. A change, its why and its Audit entry always go together.
import fs from 'node:fs'; import { check, filesIn, follow, idOf, idsIn, placeOf, readAll } from './pages.mjs';
export const DESIGN_COMMANDS = ['check', 'load', 'change', 'say', 'request'];
const rowOf = id => new RegExp(`<tr data-id="${id}">.*</tr>`);
export function designWork(cmd, { o, design, stop, live, set, audit, give, now, uid }) {
  if (cmd === 'check') { const p = readAll(design), bad = check(p); if (!bad.length) for (const f of filesIn(design)) if (f !== placeOf(idOf(f), p)) bad.push(`${f}: belongs in ${placeOf(idOf(f), p)}, as in the menu`); console.log(bad.length ? bad.join('\n') : `${Object.keys(p).length} pages, ${Object.values(p).flatMap(idsIn).length} ids, nothing wrong`); process.exit(bad.length ? 1 : 0); }

  if (cmd === 'load') { const p = readAll(design), bad = check(p); if (bad.length) stop(bad.join('\n')); give([...Object.entries(p).map(([id, d]) => set('pages/' + id, d)), audit([[`Loaded ${Object.keys(p).length} pages from the repo`]])]); }

  if (cmd === 'change') {
    const db = live(), pages = Object.fromEntries(Object.entries(db.pages).map(([id, d]) => [id, structuredClone(d.data)])), touched = new Set(), made = new Set(), ops = [], said = [];
    for (const c of JSON.parse(fs.readFileSync(o.plan, 'utf8'))) {
      if (!c.why || !c.title) stop('Every change needs a title and a why.'); if (c.comment && !db.comments[c.comment]) stop('No comment ' + c.comment); let before = null, after = null, at = c.part, id = c.page, show = c.show;
      if (c.page) { if (!pages[id]) made.add(id); const was = pages[id]; pages[id] = { parts: [], ...was, ...c.set }; for (const k of ['under', 'build']) if (!pages[id][k]) delete pages[id][k]; at = id; const line = p => p ? `<p>${p.title}, in ${p.group}${p.under ? ', under ' + pages[p.under]?.title : ''}</p>${p.build ? `<p>Chooses Build${p.build.needs?.length ? ', and needs ' + p.build.needs.map(n => pages[n]?.title || n).join(', ') : ''}${p.build.blocked ? '. ' + p.build.blocked : ''}${p.build.run ? '. Can be run on ' + p.build.run.join(', ') : ''}</p>` : ''}` : null; before = line(was); after = line(pages[id]); }
      else if (c.after) {
        id = Object.keys(pages).find(k => idsIn(pages[k]).includes(c.after)); if (!id) stop('No part ' + c.after); if (Object.values(pages).some(p => idsIn(p).includes(c.part))) stop(c.part + ' is taken'); after = c.html;
        const i = pages[id].parts.findIndex(p => p.id === c.after); if (i >= 0) pages[id].parts.splice(i + 1, 0, { id: c.part, kind: c.kind || 'text', html: c.html }); else { const p = pages[id].parts.find(p => rowOf(c.after).test(p.html)); p.html = p.html.replace(rowOf(c.after), m => m + '\n' + c.html); }
      } else if (c.into) { id = c.into; if (!pages[id]) stop('No page ' + id); after = c.html; pages[id].parts.unshift({ id: c.part, kind: c.kind || 'text', html: c.html }); }
      else {
        id = Object.keys(pages).find(k => idsIn(pages[k]).includes(c.part)); if (!id) stop('No part ' + c.part); const i = pages[id].parts.findIndex(p => p.id === c.part);
        if (i >= 0) { before = pages[id].parts[i].html; after = c.html; if (c.html == null) pages[id].parts.splice(i, 1); else pages[id].parts[i].html = c.html; }
        else { const p = pages[id].parts.find(p => rowOf(c.part).test(p.html)); before = p.html.match(rowOf(c.part))[0]; after = c.html; if (after != null && !rowOf(c.part).test(after)) stop(c.part + ' must stay one row with its own id'); p.html = p.html.replace(after == null ? new RegExp(rowOf(c.part).source + '\\n?') : rowOf(c.part), () => after ?? ''); }
      }
      if (before === after) stop('Nothing changes in ' + at); touched.add(id);
      // A new page is one change. What is put on it in the same plan is part of that.
      if (made.has(id)) { if (!c.page) continue; show ||= '<p><b>This is a new page.</b></p>'; }
      ops.push(set('changes/' + uid('h'), { on: at, page: id, title: c.title, why: c.why, reach: c.reach === 'builder' ? 'builder' : 'page', before, after, at: now(), seenAt: null, ...(c.comment ? { comment: c.comment } : {}), ...(show ? { show } : {}) })); said.push([c.reach === 'builder' ? 'Changed the page and the Builder' : 'Changed the page', at]);
    }
    const bad = check(pages); if (bad.length) stop(bad.join('\n')); if (fs.existsSync(design)) follow(design, pages, touched); give([...[...touched].map(id => set('pages/' + id, pages[id], db.pages[id])), ...ops, audit(said)]);
  }

  if (cmd === 'say') {
    const db = live(), said = []; give([...JSON.parse(fs.readFileSync(o.plan, 'utf8')).map(s => {
      const root = s.to && db.comments[db.comments[s.to]?.data.to || s.to]; if (s.to && !root) stop('No comment ' + s.to); const id = s.to && (db.comments[s.to].data.to || s.to), on = root ? root.data.on : s.on;
      if (!root && on !== 'project' && !db.pages[on] && !db.requests[on] && !Object.values(db.pages).some(p => idsIn(p.data).includes(on))) stop('No part ' + on); if (!root && !s.advice) stop('A thread of your own needs advice: what you recommend.');
      said.push([root ? 'Answered' : s.kind === 'question' ? 'Asked a question' : 'Commented', on]); return set('comments/' + uid('c'), { on, ...(root ? { to: id } : {}), by: 'session', ...(root ? {} : { kind: s.kind || 'comment' }), text: s.text, ...(s.advice ? { advice: s.advice } : {}), at: now(), sentAt: now() });
    }), audit(said)]);
  }

  if (cmd === 'request') {
    const db = live(), said = []; give([...JSON.parse(fs.readFileSync(o.plan, 'utf8')).map(({ id, ...r }) => {
      const was = id && db.requests[id]; if (id && !was) stop('No request ' + id); const d = { by: 'session', at: now(), sentAt: now(), state: 'open', kind: 'feature', ...was?.data, ...r }; if (r.state) d.stateAt = now();
      if (!d.title || !d.text) stop('A request needs a title and a text.'); if (!['feature', 'fault'].includes(d.kind)) stop('A request is a feature or a fault.'); if (!['open', 'designing', 'designed', 'building', 'built'].includes(d.state) && d.state !== was?.data.state) stop('Only the owner says that a request is done, or not now.'); if (was && r.text && r.text !== was.data.text) stop("The owner's words are never changed. Use note.");
      const to = id || uid('r'); said.push([was ? 'Brought a request up to date' : 'Filed a request', to]); return set('requests/' + to, d, was);
    }), audit(said)]);
  }
}
