// Moving between pages, and the room a page takes.
export default async T => {
  const { ok, wait, q, all, text, press, open, panel } = T;
  // moving around
  q('main').scrollTop = 420; await wait(); await open('helpers'); ok('a new page opens at its top', q('main').scrollTop === 0, q('main').scrollTop); await press('Back', '.top'); await wait(250); ok('Back returns to the same page and place', location.hash === '#plants' && Math.abs(q('main').scrollTop - 420) < 3, [location.hash, q('main').scrollTop]);
  await open('helpers-tried-spring-and-autumn'); ok('a jump opens the section it is folded into', q('[data-piece="helpers-tried"] details').open); await wait(200);
  await open('nowhere-at-all'); ok('a link to nothing goes Home', text('h1') === 'Home' && text('.where') === 'Home', text('.where')); 
  // the page takes whatever room the menu and the panel leave
  const room = async (menu, side) => {
    if (q('.menu').hidden === menu) await press('Menu', '.top'); if (q('.side').hidden === side) await press(side ? 'Comments' : 'Hide', side ? '.top' : '.side'); await wait(60);
    const box = s => q(s).getBoundingClientRect(), beside = s => !q(s).hidden && getComputedStyle(q(s)).position !== 'absolute', m = box('main'), left = beside('.menu') ? box('.menu').right : 0, right = beside('.side') ? box('.side').left : innerWidth;
    ok(`the page fills its room, menu ${menu ? 'shown' : 'hidden'}, panel ${side ? 'shown' : 'hidden'}`, Math.abs(m.left - left) < 2 && Math.abs(m.right - right) < 2 && (!side || Math.abs(box('.side').right - innerWidth) < 2), [left, m.left, m.right, right, side && box('.side').right]);
  };
  await open('about'); for (const [m, s] of innerWidth > 860 ? [[true, false], [false, false], [false, true], [true, true]] : [[true, false], [false, false], [false, true]]) await room(m, s);
};
