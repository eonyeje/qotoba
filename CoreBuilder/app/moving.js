// Going from page to page, and Back.
import { kept, OWN } from './helpers.js';

export function moving(fb) {
  const { pageOf, $, live, tree, mid, wide } = fb;
  const trail = [];
  const places = new Map();
  function go(id) { if (location.hash.slice(1) === id) arrive(); else location.hash = id; }
  function back() { if (trail.length) go(trail[trail.length - 1].hash); }
  function arrive() {
    const want = location.hash.slice(1) || kept.get('at') || 'home', id = OWN[want] ? want : pageOf(want) || 'home';
    const from = trail[trail.length - 1], going = from && from.hash === want;
    if (fb.at && (fb.at !== id || fb.piece !== want)) { places.set(fb.piece || fb.at, $.main.scrollTop); if (going) trail.pop(); else trail.push({ hash: fb.piece || fb.at, id: fb.at }); if (trail.length > 60) trail.shift(); }
    if (fb.at && fb.at !== id && fb.onPage(fb.writing)) fb.write(null);                 // its words stay, under Not finished
    const same = fb.at === id; if (fb.at && !same) { fb.note = ''; fb.undo = null; } fb.at = id; fb.piece = want; kept.set('at', id);
    if (!same && live.pages.has(id)) { const way = tree().above(id).filter(p => fb.shut.delete(p)); if (way.length) kept.set('shut', [...fb.shut]); }
    if (!mid()) fb.menuOpen = false; if (!wide() && !same) fb.sideOpen = false;
    fb.draw(!same);
    if (going) $.main.scrollTop = places.get(want) || 0; else if (want !== id) reveal(want); else if (!same) { $.main.scrollTop = 0; }
  }
  // Goes to one piece, opening the section it is folded into.
  function reveal(id) {
    const e = $.sheet.querySelector(`[data-piece="${CSS.escape(id)}"]`); if (!e) return;
    const fold = e.closest('details') || e.querySelector(':scope details'); if (fold) fold.open = true;
    e.scrollIntoView({ block: e.offsetHeight > $.main.clientHeight * .9 ? 'start' : 'center' }); light(e);
  }
  const light = e => { if (!e) return; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); };

  Object.assign(fb, { go, light, back, arrive, trail });
}
