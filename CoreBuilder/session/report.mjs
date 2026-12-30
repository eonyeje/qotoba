// The standard build report: the same facts from every builder. Whatever is not in this list is refused, so the form stays one form.
const FORM = { pages: 1, name: 1, note: 1, started: 1, tests: 1, designs: ['page', 'state', 'note'], steps: ['name', 'state', 'seconds', 'note'], problems: ['level', 'what', 'where', 'fix'], suites: ['name', 'passed', 'failed', 'skipped', 'failures'], measures: ['name', 'value', 'unit', 'better'], outputs: ['name', 'where'], left: ['what', 'why'], asks: ['on', 'text', 'advice'] };
const MUST = { designs: { state: ['built', 'part', 'failed'] }, steps: { name: 0, state: ['passed', 'failed', 'skipped'] }, problems: { what: 0, level: ['error', 'warning'] }, suites: { name: 0 }, measures: { name: 0 }, outputs: { name: 0 }, left: { what: 0, why: 0 }, asks: { text: 0, advice: 0 } };
export function reportFaults(plan, built, there) {
  const bad = []; if (!plan.suites && !plan.tests) bad.push('It says nothing about tests');
  for (const [k, v] of Object.entries(plan)) { if (!FORM[k]) { bad.push(`"${k}" is not in the standard report`); continue; } if (FORM[k] === 1) continue; if (!Array.isArray(v)) { bad.push(`"${k}" must be a list`); continue; }
    for (const x of v) { for (const f of Object.keys(x)) if (!FORM[k].includes(f)) bad.push(`"${f}" is not in the standard report, under "${k}"`); for (const [f, may] of Object.entries(MUST[k])) if (may ? !may.includes(x[f]) : !x[f]) bad.push(`Each of "${k}" needs "${f}"${may ? ': ' + may.join(', ') : ''}`); } }
  for (const m of plan.measures || []) if (typeof m.value !== 'number' || (m.better && !['up', 'down'].includes(m.better))) bad.push(`The measure "${m.name}" needs a number, and better is up or down`);
  for (const d of plan.designs || []) if (!built(d.page)) bad.push(`${d.page} was not part of this build`); for (const a of plan.asks || []) if (!there(a.on)) bad.push('Not in the design: ' + a.on);
  for (const x of plan.suites || []) if (!Number.isInteger(x.passed) || (x.failures?.length || 0) > (x.failed || 0)) bad.push(`The tests of "${x.name}" do not add up`);
  return [...new Set(bad)];
}
