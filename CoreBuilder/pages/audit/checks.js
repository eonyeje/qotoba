// Audit has every action the checks before it took, and the Builder says which version it is.
export default async T => {
  const { ok, wait, qa, all, text, open } = T;
  await wait(200); const log = all('audit').flatMap(([, b]) => b.entries).map(e => e.what); ok('Audit has every action', ['Commented', 'Changed a comment', 'Removed a comment', 'Brought back a comment', 'Sent 4 comments', 'Took the recommendation', 'Closed a comment', 'Saw 1 change', 'Saw 2 changes', 'Took back seeing 2 changes', 'Asked to commit 2 pages and 2 code files, and push', 'Asked to update', 'Chose what to keep', 'Cancelled a request'].every(w => log.includes(w)), log);
  ok('Audit is grouped, not one record an entry', all('audit').length === 1); await open('audit'); ok('the Audit page lists them', qa('.audit tbody tr').length === log.length && !/false|undefined|null/.test(text('.sheet')), text('.sheet').slice(-60)); await open('versions'); ok('the Builder says which version it is', text('.vers').includes('You are using this one'));
};
