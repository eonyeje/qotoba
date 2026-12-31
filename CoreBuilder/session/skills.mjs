// Skills as designs. A page that describes a skill becomes the SKILL.md that Claude Code reads:  builder.mjs skills --home DIR --live DIR,  or --test yes
// The page is the only source. The file is written whole each time, and is never edited by hand. builder.json says where: "skills": a folder, seen from the top of the repo.
// The page is in plain words. Only three things are marked in it:  <table data-skill="its-name">  says what it is for,  <h3 data-always>  starts what holds in every step,
// and  <h3 data-step>  starts a step, one for each part of the page. Everything else on the page explains, and stays there.
import fs from 'node:fs'; import path from 'node:path'; import { hash } from '../app/shared.js'; import { readAll } from './pages.mjs';
export const SKILL_COMMANDS = ['skills'];
const plain = s => s.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), line = s => plain(s.replace(/<b>(.*?)<\/b>/gs, '**$1**').replace(/<code>(.*?)<\/code>/gs, '`$1`')).replace(/\s+/g, ' ').trim();
const ROWS = { 'use it for': 'use', 'not for': 'not', 'after it you type': 'takes', 'who can start it': 'who' }, WHO = { 'only you, by typing it': true, 'you, or claude by itself': false };
// What stands under a heading, as Markdown: paragraphs, lists and commands. Anything else is a mistake, because it would be lost without a word.
function words(html, bad, where) {
  const out = [], rest = html.replace(/<p>([\s\S]*?)<\/p>|<ul>([\s\S]*?)<\/ul>|<pre[^>]*>([\s\S]*?)<\/pre>/g, (_, p, ul, pre) => { out.push(p !== undefined ? line(p) : ul !== undefined ? [...ul.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => '- ' + line(m[1])).join('\n') : '```bash\n' + plain(pre).trim() + '\n```'); return ''; }).trim();
  if (rest) bad.push(`${where}: only paragraphs, lists and commands can go in a skill, not "${plain(rest).trim().slice(0, 40) || rest.slice(0, 40)}"`); if (!out.length) bad.push(`${where}: says nothing`); return out.join('\n\n');
}
// The recipe for Claude Code. Null when the page describes no skill.
export function toSkill(p) {
  const tops = p.parts.flatMap(b => [...b.html.matchAll(/<table data-skill="([^"]*)">([\s\S]*?)<\/table>/g)]); if (!tops.length) return null; const [, name, table] = tops[0], bad = [], is = {}; if (tops.length > 1) bad.push('A page describes one skill'); if (!/^[a-z][a-z0-9-]*$/.test(name)) bad.push(`"${name}" can't be a skill's name`);
  for (const [, row] of table.matchAll(/<tr data-id="[^"]*">([\s\S]*?)<\/tr>/g)) { const [k, v] = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => plain(m[1]).replace(/\s+/g, ' ').trim()), key = ROWS[k.toLowerCase()]; if (!key) bad.push(`"${k}" is not known. A skill has: ${Object.keys(ROWS).join(', ')}`); else is[key] = v; }
  if (!is.use) bad.push('It does not say what to use it for'); const typed = WHO[(is.who || '').toLowerCase()]; if (typed === undefined) bad.push(`Who can start it is one of: ${Object.keys(WHO).join('; ')}`);
  const always = [], steps = []; for (const b of p.parts) { const m = b.html.match(/^\s*<h3 data-(always|step)>([\s\S]*?)<\/h3>([\s\S]*)$/); if (m) (m[1] === 'step' ? steps : always).push([line(m[2]).replace(/^\d+\.\s*/, ''), words(m[3], bad, line(m[2]))]); else if (/<h3 data-(always|step)>/.test(b.html)) bad.push(`${b.id}: a step starts its part`); } if (!steps.length) bad.push('A skill needs a step');
  const q = s => JSON.stringify(s), text = `---\nname: ${name}\ndescription: ${q(is.use + (is.not ? ' Not for: ' + is.not : ''))}\n${is.takes ? `argument-hint: ${q(`[${is.takes}]`)}\n` : ''}${typed ? 'disable-model-invocation: true\n' : ''}---\n\n<!-- Made from the page "${p.title}" in the Builder. Change it there. -->\n\n${is.use || ''}\n${is.takes ? '\nWhat was typed after the command: $ARGUMENTS\n' : ''}\n${always.map(([t, w]) => `## ${t}\n\n${w}\n\n`).join('')}## Steps\n\nDo them in this order.\n\n${steps.map(([t, w], i) => `### ${i + 1}. ${t}\n\n${w}`).join('\n\n')}\n`;
  return { name, bad, text };
}
// A skill is written only when the owner has pressed Build with its page ticked. Until then a changed page waits, and the skill stays as it was.
export function skillsWork(cmd, { o, home, design, stop, git, live }) {
  const cfg = JSON.parse(fs.readFileSync(path.join(home, 'builder.json'), 'utf8')), root = git(home, 'rev-parse', '--show-toplevel'); if (!cfg.skills) stop('builder.json does not say where skills go. Add "skills" and a folder, seen from the top of the repo.');
  const ask = !o.test && o.live ? live().app.ask?.data : null, on = ask?.do === 'build' && ['asked', 'working'].includes(ask.state) ? ask.pages || {} : null; if (!o.test && !on) stop('NOTHING WRITTEN. A skill is made when Build is pressed for its page. Export the database and name the folder with --live. To compare only, use --test yes.');
  const out = path.join(root, cfg.skills), made = {}; for (const [id, p] of Object.entries(readAll(design))) { const s = toSkill(p); if (!s) continue; if (on?.[id] && on[id] !== hash(p)) stop(`NOTHING WRITTEN. ${p.title} has changed since Build was pressed.`); if (s.bad.length && (o.test || on[id])) stop(`NOTHING WRITTEN. ${p.title}: ${s.bad.join('. ')}`); if (made[s.name]) stop(`NOTHING WRITTEN. Two pages make ${s.name}.`); made[s.name] = { page: id, text: s.text }; }
  const file = n => path.join(out, n, 'SKILL.md'), old = n => fs.existsSync(file(n)) ? fs.readFileSync(file(n), 'utf8').replace(/\r\n/g, '\n') : null, had = fs.existsSync(out) ? fs.readdirSync(out).filter(n => /<!-- Made from the page /.test(old(n) || '')) : [], gone = had.filter(n => !made[n]), stale = Object.keys(made).filter(n => old(n) !== made[n].text);
  if (o.test) { if (gone.length || stale.length) stop('Not as designed: ' + [...stale, ...gone].join(', ')); console.log(JSON.stringify({ result: 'AS DESIGNED', skills: Object.keys(made) })); return; }
  const todo = stale.filter(n => on[made[n].page]), waits = stale.filter(n => !on[made[n].page]);
  for (const n of todo) { fs.mkdirSync(path.join(out, n), { recursive: true }); fs.writeFileSync(file(n), made[n].text); } for (const n of gone) fs.rmSync(file(n));
  console.log(JSON.stringify({ result: 'MADE', skills: Object.entries(made).filter(([, m]) => on[m.page]).map(([n, m]) => ({ name: n, page: m.page, file: path.relative(root, file(n)).replace(/\\/g, '/'), changed: stale.includes(n) })), removed: gone, ...(waits.length ? { waits } : {}) }, null, 1));
}
