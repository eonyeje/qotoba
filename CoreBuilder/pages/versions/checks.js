// The Builder says which version it is, and nothing keeps a second record of what was done: Git and the change history have it.
export default async T => {
  const { ok, all, text, open, qa } = T;
  await open('versions'); ok('the Builder says which version it is', text('.vers').includes('You are using this one'));
  ok('there is no Audit, and nothing writes one', !all('audit').length && !qa('.fb a, .fb button').some(e => e.textContent.trim() === 'Audit')); await open('audit'); ok('an old link to it opens Home', text('.sheet h1') === 'Home', text('.sheet h1'));
};
