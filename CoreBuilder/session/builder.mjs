// What a Claude session runs for this Builder. It never reaches the artifact: the session gives it the database as files (--live, one
// <collection>.jsonl each, a line per document with id, version and data), and then writes what this prints.
//
//   new     --repo DIR --name WORDS [--about WORDS] [--main BRANCH] start a Builder for a product: makes the folder a repo if it isn't one, copies the core, makes an empty project and commits those. Run again, it does what is missing
//   core    --home DIR                                            bring a product up to this core. It stops if the core was edited there
//   artifact --out DIR [--had FILE]                               the files for the artifact, and which ones to take away. FILE lists what it serves now, a path a line
//   load    --out DIR                                             the pages in design/, the comments and changes in history/, and which Builder and branch it is, to fill an empty Builder
//   change  --live DIR --out DIR --plan FILE                      change parts of pages. The change and its why go together. The copy in design/ follows
//   say     --live DIR --out DIR --plan FILE                      answer comments, or start one of your own
//   update, commit, push, open    --live DIR --out DIR            do what was pressed on the Repository page. Each one refuses without a press in app/ask. A commit takes the closed comments and the seen changes of its pages along, into history/
//   newer   --live DIR --out DIR                                  look for updates and list them. It installs nothing. Run it when a command says it is time, about once a day, and when Check now is pressed on the Designers page
//   install --live DIR --out DIR                                  install the updates that were ticked, when Install is pressed
//   keep    --live DIR --out DIR                                  put one number of a build report in history/benchmarks. It goes in with the next commit
//   look    --live DIR --out DIR                                  show the Repository page how the repo stands. Run it after any work in the repo
//   working, failed, ran   --live DIR --out DIR --text WORDS      say how a request stands: being worked on, not done, or running
//   stopped --live DIR --out DIR                                  say that what was running has stopped
//   request --live DIR --out DIR --plan FILE                      file a request, or bring one up to date
//   built   --live DIR --out DIR --plan FILE                      send the standard build report. The form is the same for every builder, and anything else is refused:
//           { "pages": [ids, when no build was asked for], "name", "note": a sentence or two, "started": time,
//             "designs": [{ "page", "state": built, part or failed, "note" }], "steps": [{ "name", "state": passed, failed or skipped, "seconds", "note" }],
//             "problems": [{ "level": error or warning, "what", "where", "fix" }], "suites": [{ "name", "passed", "failed", "skipped", "failures": [{ "name", "why" }] }],
//             "measures": [{ "name", "value", "unit", "better": up or down }], "outputs": [{ "name", "where" }], "left": [{ "what", "why" }], "asks": [{ "on", "text", "advice" }] }
//           The tool adds the result, the time, the place, the computer, the branch and the files. Each of "asks" becomes a question on its page
//           --message WORDS and --sign WORDS set a commit's message and its last line. A report covers the code files exactly as they are when it is made
//   skills  --live DIR                                            write the skills whose pages Build was pressed for. With --test yes, only say whether they are as designed
//   check                                                         ids, links and files of design/
//
// Every command works on the product whose folder it is run in, or the one --home names. That folder is the one with builder.json.
//
// A change plan:  [{ "part": id of a part or a row, "html": new words, or null to take it out, "after": id (only for a new one), "kind": "text",
//                    "title": "...", "why": "...", "reach": "page" or "builder", "comment": id of the comment behind it,
//                    "show": HTML that shows the change in its own way, in place of before and now }]
//                 { "page": id, "set": { "title", "group", "order", "under": the page it sits under, or null, "build": { "needs": [pages it relies on], "blocked": why it can not be built yet, "run": where it can be run: ["desktop", "mobile", "browser"] }, or null }, "title", "why" } changes the page itself, and makes it if it is new. A new page is one change, whatever the plan puts on it.
// A request plan: [{ "id": only for one that is there, "title": a short name, "text", "kind": "feature" or "fault", "about": id, "comment": id of the comment it came from, "state": open, designing, designed, building or built, "note" }]
// A say plan:     [{ "to": id of a comment, "text": "..." }]  or  [{ "on": id, "kind": "comment" or "question", "text": "...", "advice": "..." }]
//
// PRESSING COMMIT OR PUSH IS THE OWNER'S WORD TO DO IT, for designs and code alike. Push also merges with main. Nothing else is.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { CORE_COMMANDS, coreWork, noteOf } from './core.mjs'; import { files } from './database.mjs'; import { DESIGN_COMMANDS, designWork } from './design.mjs'; import { git, tryGit } from './git.mjs'; import { due } from './newer.mjs'; import { styles } from './pages.mjs'; import { COMMANDS, repoWork } from './repo.mjs'; import { SKILL_COMMANDS, skillsWork } from './skills.mjs';
const [cmd, ...rest] = process.argv.slice(2), o = {}; for (let i = 0; i < rest.length; i += 2) o[rest[i].slice(2)] = rest[i + 1];
const core = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), stop = m => { console.error(m); process.exit(1); };
// The product's folder: the one named, the one this is run in, or the only one in this repo.
function find() {
  if (o.home) return path.resolve(o.home); if (fs.existsSync('builder.json')) return process.cwd();
  const top = tryGit(process.cwd(), 'rev-parse', '--show-toplevel'), found = !top.ok ? [] : git(top.out, 'ls-files', '-co', '--exclude-standard').split('\n').filter(f => path.posix.basename(f) === 'builder.json' && !path.resolve(top.out, f).startsWith(core + path.sep)).map(f => path.dirname(path.join(top.out, f)));
  return found.length === 1 ? found[0] : stop(found.length ? 'There is more than one Builder here. Name one with --home: ' + found.join(', ') : 'No builder.json here. Name the folder with --home.');
}
if (cmd === 'new') coreWork(cmd, { o, core, stop });
else if (![...CORE_COMMANDS, ...DESIGN_COMMANDS, ...SKILL_COMMANDS, ...COMMANDS].includes(cmd)) stop(`There is no command "${cmd || ''}". The start of ${path.basename(import.meta.url)} lists them.`);
else {
  const home = find(), design = path.join(home, 'design'), all = { o, home, core, design, stop, git, tryGit, ...files(o) }; if (!fs.existsSync(path.join(home, 'builder.json'))) stop('No builder.json in ' + home);
  styles.at = path.relative(design, path.join(core, 'components/look/look.css')).replace(/\\/g, '/');
  if (CORE_COMMANDS.includes(cmd)) coreWork(cmd, all); else if (DESIGN_COMMANDS.includes(cmd)) designWork(cmd, all); else if (SKILL_COMMANDS.includes(cmd)) skillsWork(cmd, all); else repoWork(cmd, { ...all, db: all.live() });
  // Any command that was given the database can tell that it is time to look for updates. It only says so: what was asked for comes first.
  if (o.live && cmd !== 'newer') { const top = tryGit(home, 'rev-parse', '--show-toplevel'); if (top.ok && fs.existsSync(noteOf(top.out)) && due(all.live().app.core?.data, all.now())) console.error('TIME TO LOOK for updates. When what was asked for is done and written, export app again and run: newer'); }
}
