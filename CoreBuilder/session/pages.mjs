// A design page as a file and as a record. The file is plain HTML that opens by itself; the record is what the Builder's database holds.
import fs from 'node:fs'; import path from 'node:path'; import { stable } from '../app/shared.js';
// Where a design file finds the styles, so that it opens by itself. The commands set it to where the core is, seen from the design folder.
export const styles = { at: '../../CoreBuilder/components/look/look.css' };
const text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), back = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
// The folders in design/ follow the menu: a folder for each section, and one named after a page for the pages under it. A file is named by its page's id,
// which never changes, so a new title doesn't move it. A design in one flat folder still opens, and moves into place with the next change.
const folder = s => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'pages';
export function placeOf(id, pages) { const up = []; for (let u = pages[id].under; u && pages[u] && !up.includes(u); u = pages[u].under) up.unshift(u); return [folder(pages[id].group), ...up, id + '.html'].join('/'); }
const linkAt = place => path.isAbsolute(styles.at) ? styles.at : '../'.repeat(place ? place.split('/').length - 1 : 0) + styles.at;
export const relink = (html, place) => html.replace(/(<link rel="stylesheet" href=")[^"]*/, (_, a) => a + text(linkAt(place)));
export const toFile = (p, place) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(p.title)}</title>
<meta name="group" content="${text(p.group)}">
<meta name="order" content="${p.order}">${p.under ? `\n<meta name="under" content="${text(p.under)}">` : ''}${p.build ? `\n<meta name="build" content="${text(stable(p.build))}">` : ''}
<link rel="stylesheet" href="${text(linkAt(place))}">
</head>
<body>
<h1>${text(p.title)}</h1>
${p.parts.map(b => `<section data-kind="${b.kind}" data-id="${b.id}">\n${b.html}\n</section>`).join('\n')}
</body>
</html>
`;
export function fromFile(s) {
  s = s.replace(/\r\n/g, '\n');
  const one = re => back((s.match(re) || (() => { throw Error('not a design page: ' + re); })())[1]);
  return { title: one(/<title>(.*?)<\/title>/), group: one(/<meta name="group" content="(.*?)">/), order: +one(/<meta name="order" content="(.*?)">/),
    ...(/<meta name="under"/.test(s) ? { under: one(/<meta name="under" content="(.*?)">/) } : {}), ...(/<meta name="build"/.test(s) ? { build: JSON.parse(one(/<meta name="build" content="(.*?)">/)) } : {}),
    parts: [...s.matchAll(/^<section data-kind="([a-z]+)" data-id="([a-z0-9-]+)">\n([\s\S]*?)\n<\/section>$/gm)].map(([, kind, id, html]) => ({ id, kind, html })) };
}
export const filesIn = (dir, d = '') => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesIn(dir, d + e.name + '/') : e.name.endsWith('.html') ? [d + e.name] : []) : [];
export const idOf = f => path.posix.basename(f, '.html');
export function readAll(dir) { const all = {}, from = {}; for (const f of filesIn(dir)) { const id = idOf(f); if (from[id]) throw Error(`${id} is there twice: ${from[id]} and ${f}`); from[id] = f; all[id] = fromFile(fs.readFileSync(path.join(dir, f), 'utf8')); } return all; }
export function write(dir, place, html) { fs.mkdirSync(path.dirname(path.join(dir, place)), { recursive: true }); fs.writeFileSync(path.join(dir, place), html); }
// Takes a file away, and the folders it leaves empty.
export function drop(dir, place) { fs.rmSync(path.join(dir, place), { force: true }); for (let d = path.posix.dirname(place); d !== '.'; d = path.posix.dirname(d)) { try { fs.rmdirSync(path.join(dir, d)); } catch { return; } } }
// Writes the pages named, and moves any other file whose page now stands somewhere else in the menu.
export function follow(dir, pages, touched) {
  const had = filesIn(dir); for (const f of had) { const id = idOf(f); if (!pages[id] || touched.has(id)) continue; const to = placeOf(id, pages); if (to !== f) { write(dir, to, relink(fs.readFileSync(path.join(dir, f), 'utf8'), to)); drop(dir, f); } }
  for (const id of touched) { const to = placeOf(id, pages); write(dir, to, toFile(pages[id], to)); for (const f of had) if (idOf(f) === id && f !== to) drop(dir, f); }
}
export const idsIn = page => page.parts.flatMap(p => [p.id, ...[...p.html.matchAll(/ data-id="([^"]+)"/g)].map(m => m[1])]);
export function check(pages) {
  const bad = [], where = new Map(Object.keys(pages).map(id => [id, 'the page itself']));
  for (const [id, p] of Object.entries(pages)) {
    for (const i of idsIn(p)) { if (where.has(i)) bad.push(`${id}: the id ${i} is used twice (also in ${where.get(i)})`); where.set(i, id); if (!/^[a-z0-9-]+$/.test(i)) bad.push(`${id}: ${i} is not a plain id`); }
    if (stable(fromFile(toFile(p))) !== stable(p)) bad.push(`${id}: does not come back the same from its file`);
    for (const b of p.parts) for (const [t] of b.html.matchAll(/<tr>/g)) if (!/<thead>/.test(b.html) || b.html.match(/<tr>/g).length > b.html.match(/<thead>/g).length) { bad.push(`${id}/${b.id}: a row has no id`); break; }
  }
  for (const id of ['home', 'requests', 'build', 'repo', 'installed', 'versions', 'test', 'project']) if (pages[id]) bad.push(`${id}: the Builder uses this name itself`);
  for (const [id, p] of Object.entries(pages)) for (const n of p.build?.needs || []) if (!pages[n] || n === id) bad.push(`${id}: needs ${n} for its build, which is not there`);
  for (const [id, p] of Object.entries(pages)) if (!p.build && p.parts.some(b => /<table data-skill=/.test(b.html))) bad.push(`${id}: describes a skill, so it must choose Build`);
  for (const [id, p] of Object.entries(pages)) if (p.build?.run && !(p.build.run.length && p.build.run.every(x => ['desktop', 'mobile', 'browser'].includes(x)))) bad.push(`${id}: can be run on desktop, mobile or browser, and names something else`);
  for (const [id, p] of Object.entries(pages)) if (p.under) {
    const up = pages[p.under]; if (!up) { bad.push(`${id}: sits under ${p.under}, which is not there`); continue; } if (up.group !== p.group) bad.push(`${id}: is in ${p.group}, but the page it sits under is in ${up.group}`);
    const seen = new Set([id]); for (let u = p.under; u; u = pages[u]?.under) { if (seen.has(u)) { bad.push(`${id}: ends up inside itself`); break; } seen.add(u); }
  }
  for (const [id, p] of Object.entries(pages)) for (const b of p.parts) for (const [, to] of b.html.matchAll(/href="#([^"]+)"/g)) if (!where.has(to)) bad.push(`${id}/${b.id}: links to ${to}, which is not there`);
  return bad;
}
