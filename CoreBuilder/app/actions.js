// Everything the owner does is written to the database, or the top of the page says that it was not.

export function actions(fb) {
  async function act(work) {
    if (!fb.db) { tell('Not kept: the Builder has no database in this window.'); return false; }
    try { await work(); return true; } catch (e) { tell('Not kept: ' + (e.message || e.code || e)); return false; }
  }
  function tell(text, action) { fb.note = text; fb.undo = action || null; fb.drawNote(); }

  Object.assign(fb, { act, tell });
}
