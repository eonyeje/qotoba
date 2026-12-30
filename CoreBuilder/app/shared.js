// Used by the page and by the session's tool, so both agree on what "changed" means.
export const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
  : JSON.stringify(v ?? null);
export const hash = v => {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (const c of stable(v)) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x5bd1e995); }
  return ((a >>> 0).toString(16) + (b >>> 0).toString(16)).padStart(16, '0');
};
