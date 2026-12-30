// Joins two versions of one page, part by part, against the version both started from. A clash is returned, never guessed.
import { stable, hash } from '../app/shared.js';
const eq = (a, b) => stable(a) === stable(b);
export function join(page, base, mine, theirs, picks = {}) {
  const clashes = [], three = (what, b, m, t) => {
    if (eq(m, t) || eq(b, t)) return m; if (eq(b, m)) return t;
    const id = 'x-' + hash([page, what, m, t]); if (!picks[id]) clashes.push({ id, page, part: what, mine: m ?? null, theirs: t ?? null });
    return picks[id] === 'theirs' ? t : m;
  };
  if (!mine || !theirs) return { value: three('the whole page', base, mine, theirs), clashes };
  const out = {}; for (const k of ['title', 'group', 'order']) out[k] = three(k, base?.[k], mine[k], theirs[k]);
  const under = three('under', base?.under, mine.under, theirs.under); if (under) out.under = under; const build = three('build', base?.build, mine.build, theirs.build); if (build) out.build = build;
  const by = p => Object.fromEntries((p?.parts || []).map(x => [x.id, x])), ids = p => (p?.parts || []).map(x => x.id), b = by(base), m = by(mine), t = by(theirs);
  const order = eq(ids(base), ids(mine)) ? [...ids(theirs)] : [...ids(mine)];
  for (const from of [mine, theirs]) ids(from).forEach((id, i, all) => { if (!order.includes(id)) order.splice(i ? order.indexOf(all[i - 1]) + 1 : 0, 0, id); });
  out.parts = order.map(id => three(id, b[id], m[id], t[id])).filter(Boolean);
  return { value: out, clashes };
}
