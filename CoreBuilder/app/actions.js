// Everything the owner does is written to the database and to Audit in one step, and said at the top of the page.
import { now } from './helpers.js';

export function actions(fb) {
  let book = null;
  function log(what, where = '') {
    if (!book || book.entries.length >= 300) book = { id: now().slice(0, 10) + '-p-' + crypto.randomUUID().slice(0, 8), entries: [], last: Promise.resolve() };
    book.entries.push({ at: now(), by: 'owner', what, where }); const b = book, entries = [...b.entries];
    b.last = b.last.then(() => fb.db.doc('audit/' + b.id).set({ entries })).catch(e => tell('Audit was not written: ' + (e.message || e)));
  }
  async function act(what, where, work) {
    if (!fb.db) { tell('Not kept: the Builder has no database in this window.'); return false; }
    try { await work(); if (what) log(what, where); return true; } catch (e) { tell('Not kept: ' + (e.message || e.code || e)); return false; }
  }
  function tell(text, action) { fb.note = text; fb.undo = action || null; fb.drawNote(); }

  Object.assign(fb, { log, act, tell });
}
