// Small things every part of the Builder uses.
export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v != null && v !== false) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k === 'class' ? e.className = v : k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat(9).filter(k => k != null && k !== false && k !== '')); return e;
};
export const uid = p => p + '-' + crypto.randomUUID().slice(0, 13);
export const now = () => new Date().toISOString();
export const when = t => { const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return d.toLocaleString([], today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
export const kept = { get: (k, d = null) => { try { return JSON.parse(localStorage.getItem('qfb:' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('qfb:' + k) : localStorage.setItem('qfb:' + k, JSON.stringify(v)); } catch { /* a convenience only */ } } };
export const many = (n, one, more = one + 's') => n + ' ' + (n === 1 ? one : more);
export const LAST = 'Project';                                                // the section the core's own pages stand in
export const OWN = { home: 'Home', requests: 'Requests', build: 'Build', repo: 'Repository', installed: 'Designers', versions: 'Builder versions', test: 'Test' };       // the core's own pages. Home is the root: every other page is under it
