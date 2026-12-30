// The common components. Each one says what it is called and which pieces of it can be commented on. The core knows nothing else about them.
import { h } from '../../app/helpers.js';

const words = e => (e?.textContent || '').replace(/\s+/g, ' ').trim(), short = s => s.length > 60 ? s.slice(0, 57).trimEnd() + '...' : s;
// A row's button gets a narrow column of its own, so it never covers what the row says.
const rows = box => [...box.querySelectorAll('tbody tr[data-id]')].map(tr => {
  const name = short(words(tr.cells[0])), table = tr.closest('table'); if (table.tHead && !table.tHead.querySelector('.sayc')) for (const r of table.tHead.rows) r.append(h('th', { class: 'sayc' }));
  const hold = h('td', { class: 'sayc' }); tr.append(hold); return { id: tr.dataset.id, el: tr, name, hold, row: true };
});
const head = (box, sel) => short(words(box.querySelector(sel)));
export const parts = {
  text: { name: 'Text panel', pieces: box => [{ el: box, name: head(box, 'h3, h4, b') || head(box, 'p') }] },
  table: { name: 'Table panel', pieces: box => [{ el: box, name: head(box, 'h3') || 'the table' }, ...rows(box)] },
  fold: { name: 'Folding section', pieces: box => [{ el: box, name: head(box, 'summary') }, ...rows(box)], fold: box => box.querySelector('details') },
  html: { name: 'Free part', pieces: box => [{ el: box, name: head(box, 'figcaption b, h3, h4') || 'the picture' }] },
};
// Page content comes from the database, so it is cleaned before it is shown.
const SAFE = { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'], ALLOW_DATA_ATTR: true };
let purify = null;
export async function ready() {
  try { await import('https://cdn.jsdelivr.net/npm/dompurify@3.5.0/dist/purify.min.js'); purify = self.DOMPurify; } catch { purify = null; }
  if (!purify) purify = (await import('https://cdn.jsdelivr.net/npm/dompurify@3.5.0/dist/purify.es.mjs').catch(() => ({}))).default || null;
  return !!purify;
}
export const show = html => { const t = document.createElement('div'); if (purify) t.innerHTML = purify.sanitize(html, SAFE); else t.textContent = new DOMParser().parseFromString(html, 'text/html').body.textContent; return t; };
