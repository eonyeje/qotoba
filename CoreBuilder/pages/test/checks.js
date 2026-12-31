// The Test page is the last one in the menu, and holds one panel.
export default async T => {
  const { ok, wait, q, qa, text, press, open } = T;
  await open('test'); if (q('.menu').hidden) await press('Menu', '.top'); ok('Test is at the very bottom of the menu', qa('.menu a').at(-1).getAttribute('href') === '#test', qa('.menu a').at(-1).textContent); if (!q('.menu').hidden && innerWidth < 861) { await press('Menu', '.top'); await wait(); }
  ok('it holds one panel, and nothing to press', text('.sheet .panel1') === 'Test panel' && !qa('.sheet button, .sheet input').length, text('.sheet')); ok('Test fits', q('main').scrollWidth <= q('main').clientWidth);
};
