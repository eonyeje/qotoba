// Comments: writing, changing, removing and sending them.
export default async T => {
  const { ok, wait, q, all, text, press, type, open, panel, say } = T;
  if (q('.side').hidden) await press('Comments', '.top');
  await open('plants'); ok('the title follows the page', text('.where').endsWith(TRY.docs.get('pages/plants').title), text('.where'));
  // comments
  say('plants-what').click(); await wait(); await type('First words'); TRY.put('pages/x-test', { title: 'New', group: 'Growing', order: 999, parts: [] }); await wait(200);
  ok('new data leaves the words and the cursor alone', q('#words')?.value === 'First words' && document.activeElement === q('#words')); await press('Save', '.write');
  { const tree = async (id, cls) => { if (q('.menu').hidden) await press('Menu', '.top'); return q(`.menu a[href="#${id}"] .pip${cls}`)?.textContent || ''; };
    ok('the comment badge rises as soon as a comment is saved', await tree('plants', '.say') === '1' && await tree('plants', '.chg') === '', [await tree('plants', '.say'), await tree('plants', '.chg')]); if (innerWidth <= 860) await press('Menu', '.top'); }
  ok('a comment is kept as a draft', all('comments').length === 1 && all('comments')[0][1].sentAt === null && all('comments')[0][1].on === 'plants-what', all('comments'));
  say('plants-kinds-tomato').click(); await wait(); ok('a row has its own comment, with its name', text('.write b').includes('Tomato'), text('.write b')); await type('About one row');
  ok('nothing stray in the window', text('.write') === 'Comment on: TomatoSaveCancel', text('.write'));
  { const gap = () => q('.write').getBoundingClientRect().top - q('[data-piece="plants-kinds-tomato"]').getBoundingClientRect().bottom, g = gap(), b = q('.write').getBoundingClientRect(); ok('the box floats right under the row, in view', q('.write').classList.contains('float') && Math.abs(g) < 12 && b.top >= 0 && b.bottom <= innerHeight + 1 && b.width > 200, [g, b.top, b.bottom, b.width]);
    q('main').scrollTop += 60; await wait(60); ok('and scrolls with it', Math.abs(gap() - g) < 1, [g, gap()]);
    const p = structuredClone(TRY.docs.get('pages/plants')), old = structuredClone(p), y = q('main').scrollTop; p.parts[0].html = p.parts[0].html.replace('</', ' new words</'); TRY.put('pages/plants', p); await wait(250); ok('a page changed by Claude leaves the box, the cursor and the place', document.activeElement === q('#words') && q('#words').value === 'About one row' && Math.abs(gap() - g) < 2 && Math.abs(q('main').scrollTop - y) < 3, [document.activeElement?.tagName, gap(), g, q('main').scrollTop, y]); TRY.put('pages/plants', old); await wait(250);
    await open('visits'); await panel(); await open('plants'); await panel(); ok('leaving the page keeps the words, as Not finished', !text('.write') && text('.list').includes('Not finished') && text('.list').includes('About one row'), text('.list')); await press('Continue', '.list'); ok('Continue opens the box at the row again', q('#words')?.value === 'About one row' && Math.abs(gap()) < 12); } await press('Save', '.write');
  say('plants-tried').click(); await wait(); await type('half-written'); await press('Cancel', '.write'); ok('Cancel keeps nothing', all('comments').length === 2);
  await panel(); await press('Edit', '.list'); await type('Second words'); await press('Save', '.write'); ok('a draft can be changed', all('comments').some(([, c]) => c.text === 'Second words'));
  await press('Remove', '.list'); ok('a draft can be removed', all('comments').length === 1, all('comments').length); await press('Undo', '.note1'); ok('and brought back', all('comments').length === 2);
  await panel(); await press('Comment on this page', '.list'); await type('The whole page'); await press('Save', '.write'); ok('a page can be commented on', all('comments').some(([, c]) => c.on === 'plants'));
  ok('no Whole project switch', !text('.side').includes('Whole project')); await open('home'); await panel(); ok('Home lists the comments of every page, each with its page', text('.list').includes('First words') && text('.list').includes(TRY.docs.get('pages/plants').title)); await press('Comment on the project', '.list'); await type('Everything'); await press('Save', '.write'); ok('the project can be commented on', all('comments').some(([, c]) => c.on === 'project')); await open('plants'); await panel(); ok('a page shows only its own', !text('.list').includes('Everything') && text('.list').includes('First words'));
  ok('Send shows how many', text('.top .main').includes('4'), text('.top .main')); await press('Send', '.top'); await wait(200);
  ok('all are sent, and Claude is told once', all('comments').every(([, c]) => c.sentAt) && TRY.sent.length === 1 && TRY.docs.has('app/send'), TRY.sent);
};
