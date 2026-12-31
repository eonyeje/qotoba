// The menu: sections, pages inside pages, folding and counting.
export default async T => {
  const { ok, wait, q, qa, text, press, open, t } = T;
  const menu = () => qa('.menu h2').map(e => e.textContent), item = id => q(`.menu a[href="#${id}"]`), pip = id => item(id)?.querySelector('.pip:not(.chg):not(.wait)')?.textContent || '';
  const showMenu = async () => { if (q('.menu').hidden) await press('Menu', '.top'); };
  const make = (id, more) => TRY.put('pages/' + id, { title: id, group: 'Screens', order: 900, parts: [], ...more });
  make('t-top', { title: 'Player card' }); make('t-mid', { under: 't-top', order: 901 }); make('t-low', { under: 't-mid', order: 902 }); make('t-lost', { under: 'nobody', order: 903 }); make('t-loop1', { under: 't-loop2', order: 904 }); make('t-loop2', { under: 't-loop1', order: 905 }); make('t-own', { group: 'Project', order: 1 });
  TRY.put('comments/t-q', { on: 't-low', by: 'session', kind: 'question', text: 'q', advice: 'a', at: t(), sentAt: t() }); await wait(300); await open('t-top'); await showMenu();
  ok('a new section appears by itself, and Project stays last', item('home').compareDocumentPosition(q('.menu h2')) === 4 && menu().at(-1) === 'Project' && menu().at(-2) === 'Screens' && menu().filter(x => x === 'Project').length === 1, menu()); ok('no section without a page', !menu().includes('Designers'));
  ok('a page sits inside the page it names', item('t-low')?.closest('ul').parentElement === item('t-mid')?.closest('li') && item('t-mid')?.closest('ul').parentElement === item('t-top')?.closest('li'));
  ok('a page is never lost: its parent gone, or a circle', !!item('t-lost') && !!item('t-loop1') && !!item('t-loop2')); ok('open, each page counts its own', pip('t-low') === '1' && !pip('t-top'), [pip('t-low'), pip('t-top')]);
  q('[data-fold="t-top"]').focus(); q('[data-fold="t-top"]').click(); await wait(); ok('folded, the page counts what is inside', !item('t-low') && pip('t-top') === '1' && item('t-top').textContent === 'Player card1', item('t-top').textContent); ok('the cursor stays on the fold', document.activeElement?.dataset.fold === 't-top'); ok('the fold is remembered', localStorage['qfb:shut'] === '["t-top"]', localStorage['qfb:shut']);
  await open('t-low'); await showMenu(); ok('going to a page opens what it is folded into', !!item('t-low')?.getAttribute('aria-current')); ok('the path has every step', text('.where').endsWith('Screens/Player card/t-mid/t-low'), text('.where'));
  make('t-mid', { title: 'A page with a really rather long name', under: 't-top', order: 901 }); await wait(200); { const b = q('.where b').getBoundingClientRect(), w = q('.where').getBoundingClientRect(); ok('a long path never hides the page you are on', b.right <= w.right + 1 && b.width > 20 && q('.where b').scrollWidth <= q('.where b').clientWidth + 1, [b.right, w.right]); }
  q('[data-fold="t-top"]').click(); await wait(); ok('folding over the page you are on marks where it is', item('t-top').className === 'holds'); q('[data-fold="t-top"]').click(); await wait();
  await open('t-own'); await showMenu(); ok('a page can stand in Project, before the core pages', item('t-own').compareDocumentPosition(item('versions')) === 4);
  ok('the menu does not scroll sideways', q('.menu').scrollWidth <= q('.menu').clientWidth, [q('.menu').scrollWidth, q('.menu').clientWidth]);
  for (const id of ['t-top', 't-mid', 't-low', 't-lost', 't-loop1', 't-loop2', 't-own']) TRY.put('pages/' + id); TRY.put('comments/t-q'); await wait(200);
};
