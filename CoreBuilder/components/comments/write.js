// The box a comment is written in. It floats beside its item, and what is typed is never lost.
import { kept, h, uid, now } from '../../app/helpers.js';

export function writing(fb) {
  const { belongs, $, live, go, drawList, act, wide, showCard, threads, nameOf, btn, tell, stops } = fb;
  const openAt = id => write({ on: id });
  // The box to write in is made once and only ever moved, so nothing that arrives can take away words or the cursor. A new comment is written
  // in a window that floats beside what it is about and scrolls with it. A reply or a change of words is written in the panel, above its thread.
  const onPage = w => w && !w.to && !w.edit && belongs(w) === fb.at;
  function place() {
    const box = $.write, float = !!onPage(fb.writing), home = float ? $.main : $.side;
    if (box.parentElement !== home) { if (float) home.append(box); else home.insertBefore(box, $.list); }
    box.classList.toggle('float', float); if (!float) { box.style.cssText = ''; return; }
    const e = $.sheet.querySelector(`[data-piece="${CSS.escape(fb.writing.on)}"]`) || $.sheet.querySelector('.titled'), m = $.main.getBoundingClientRect(), r = e.getBoundingClientRect();
    // Under the item, so that it can still be read. An item too tall for that has it under its own Comment button.
    const b = e.querySelector(':scope > button.say1'), tall = r.height > m.height * .45 && b, y = (tall ? b.getBoundingClientRect().bottom : r.bottom) - m.top + $.main.scrollTop + 6;
    const w = Math.min(400, $.main.clientWidth - 20), x = Math.max(10, Math.min(r.right - m.left - w, $.main.clientWidth - w - 10));
    box.style.cssText = `width:${w}px;left:${x}px;top:${y}px`;
  }
  const placed = new ResizeObserver(() => fb.writing && place());
  const threadOf = id => live.comments.get(id)?.to || id;
  // Starts a comment beside its part, going to the page it is on first.
  const begin = w => { const p = belongs(w), far = p !== fb.at; if (far) go(w.on === 'project' ? 'home' : w.on); setTimeout(() => write(w), far ? 60 : 0); };
  function write(w) {
    fb.writing = w; $.write.hidden = !w; if (!w) { kept.set('writing', null); $.write.replaceChildren(); place(); fb.drawPage(); drawList(); return; }
    const asks = w.on === 'requests', key = keyOf(w), mark = () => { if (fb.writing === w) kept.set('writing', { ...w, from: t.selectionStart, till: t.selectionEnd, page: fb.at, top: $.main.scrollTop }); }, t = h('textarea', { id: 'words', ariaLabel: 'Your words', value: kept.get(key) ?? (w.edit ? live.comments.get(w.edit).text : ''), oninput: () => { kept.set(key, t.value || null); mark(); }, onkeyup: mark, onpointerup: mark, onkeydown: e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) keep('feature'); if (e.key === 'Escape') write(null); } });
    const keep = async kind => {
      const text = t.value.trim(), id = uid('c'); if (!text) return;
      if (asks) { const to = uid('r'); if (await act('Made a request', to, () => fb.requests.add(to, text, kind))) { kept.set(key, null); if (fb.writing === w) write(null); go(to); } return; }
      const ok = w.edit ? await act('Changed a comment', w.on, () => fb.db.doc('comments/' + w.edit).update({ text })) : await act(w.to ? 'Replied' : 'Commented', w.on, () => fb.db.doc('comments/' + id).set({ on: w.on, ...(w.to ? { to: w.to } : {}), by: 'owner', text, at: now(), sentAt: null }));
      if (ok) { kept.set(key, null); if (fb.writing === w) write(null); const card = w.edit ? threadOf(w.edit) : w.to || id; if (wide() || !onPage(w)) showCard(card, 'comments'); }
    };
    const said = w.to || w.edit ? [] : threads().filter(x => x.on === w.on && x.turn !== 'closed');
    $.write.replaceChildren(...[h('b', {}, asks ? 'What do you want?' : (w.edit ? 'Change your words on: ' : w.to ? 'Reply on: ' : 'Comment on: ') + nameOf(w.on)), t, asks && h('small', {}, 'Say it in your own words. Claude gives it a short name.'), h('div', { class: 'btns' }, ...(asks ? [btn('Save as a feature', () => keep('feature'), 'main'), btn('Save as a fault', () => keep('fault'), 'line')] : [btn('Save', keep, 'main')]), btn('Cancel', () => { kept.set(key, null); write(null); })), ...(said.length ? [h('div', { class: 'said' }, h('small', {}, 'Already said here'), ...said.map(x => h('button', { type: 'button', onclick: () => { write(null); showCard(x.id, 'comments'); } }, x.text.length > 90 ? x.text.slice(0, 88) + '…' : x.text)))] : [])].filter(Boolean));
    if (onPage(w)) { if (!wide()) fb.sideOpen = false; } else { fb.sideOpen = true; fb.tab = 'comments'; }
    fb.drawFrame(); drawList(); fb.drawPage(); place(); t.focus({ preventScroll: true });
    if (onPage(w)) $.write.scrollIntoView({ block: 'nearest' }); else { const c = $.list.querySelector(`[data-thread="${CSS.escape(w.to || threadOf(w.edit))}"]`); if (c) { $.list.scrollTop += c.getBoundingClientRect().top - $.list.getBoundingClientRect().top - 8; c.classList.add('now'); } }
    mark();
  }
  // Words are kept as they are typed. Whatever closes the box, an update of the Builder included, they stay in the panel as a comment of their own.
  const keyOf = w => 'words:' + (w.edit || w.to || w.on);
  function unfinished() {
    let keys = []; try { keys = Object.keys(localStorage).filter(k => k.startsWith('qfb:words:')); } catch { /* no storage, so nothing was kept */ }
    return keys.map(k => { const id = k.slice(10), c = live.comments.get(id), w = !c ? { on: id } : c.by === 'owner' && !c.sentAt ? { on: c.on, edit: id } : { on: c.on, to: c.to || id }; return { ...w, text: kept.get('words:' + id) }; }).filter(w => w.text?.trim() && !(fb.writing && keyOf(fb.writing) === keyOf(w)));
  }
  const carryOn = ({ text, ...w }) => w.to || w.edit ? write(w) : begin(w);
  // The page was loaded again while a comment was being written: the box opens as it was, with the cursor and the page where they were.
  function resume() {
    const was = kept.get('writing'), mine = was && unfinished().find(w => keyOf(w) === keyOf(was));
    if (mine) { const { text, ...w } = mine; write(w); const t = $.write.querySelector('textarea'); t.setSelectionRange(was.from ?? text.length, was.till ?? text.length); if (was.page === fb.at) $.main.scrollTop = was.top || 0; return; }
    kept.set('writing', null); const left = unfinished(); if (left.length) tell(left.length === 1 ? 'You have an unfinished comment.' : `You have ${left.length} unfinished comments.`, { text: 'Continue', run: () => carryOn(left[0]) });
  }
  fb.began.push(() => { placed.observe($.sheet); placed.observe($.main); }); stops.push(() => placed.disconnect());

  Object.assign(fb, { onPage, place, begin, write, keyOf, unfinished, carryOn, openAt, resume });
}
