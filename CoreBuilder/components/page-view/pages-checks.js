// Every page there is: it draws, nothing sticks out, and each Comment button is level with its part. This one runs on a product's own pages too.
export default async T => {
  const { ok, q, qa, all, text, open } = T;
  // each part's button is level with the part's first line, or just above it where the line runs under the button
  const off = []; for (const [p] of all('pages')) { await open(p.slice(6)); for (const b of qa('.part > button.say1')) {
    const first = b.parentElement.firstElementChild.firstElementChild, r = b.getBoundingClientRect(), mid = r.top + r.height / 2; if (first.tagName === 'FIGURE') { const c = (first.querySelector('.canvas') || first).getBoundingClientRect(); if (Math.abs(mid - c.top) > 2) off.push([b.dataset.say, 'picture', mid - c.top]); continue; }
    const w = document.createTreeWalker(first, NodeFilter.SHOW_TEXT), g = document.createRange(); let l; while (!l && w.nextNode()) if (w.currentNode.data.trim()) { g.selectNodeContents(w.currentNode); l = [...g.getClientRects()].find(x => x.width); }
    if (Math.abs(mid - l.top - l.height / 2) > 2 && Math.abs(r.bottom - l.top) > 2) off.push([b.dataset.say, mid - l.top - l.height / 2]); } }
  ok('every Comment button is level with its part', !off.length, off);
  // every page
  for (const [p] of all('pages')) { await open(p.slice(6)); const main = q('main'); if (p !== 'pages/x-test') ok(p.slice(6) + ' draws, nothing sticks out', qa('.part').length > 1 && main.scrollWidth <= main.clientWidth && document.documentElement.scrollWidth <= innerWidth && !text('.sheet').includes('no "'), [main.scrollWidth, main.clientWidth]); }
};
