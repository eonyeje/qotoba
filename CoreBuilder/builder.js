// The Builder. This file puts it together: the frame, the parts in their folders, and the database that feeds them.
// app/ is what they all use. components/ are the pieces of the screen. pages/ are the pages every product has. Each has a folder of its own.
import { h, kept } from './app/helpers.js';
import { data } from './app/data.js';
import { actions } from './app/actions.js';
import { moving } from './app/moving.js';
import { claude } from './app/claude.js';
import { asking } from './app/asking.js';
import { ready as isReady } from './app/ready.js';
import { ready } from './components/parts/parts.js';
import { tables } from './components/tables/tables.js';
import { fileTree } from './components/file-tree/file-tree.js';
import { sidePanel } from './components/side-panel/side-panel.js';
import { writing } from './components/comments/write.js';
import { comments } from './components/comments/comments.js';
import { changes } from './components/changes/changes.js';
import { pageView } from './components/page-view/page-view.js';
import { menu } from './components/menu/menu.js';
import { topBar } from './components/top-bar/top-bar.js';
import { commitButton } from './components/commit-button/commit-button.js';
import { home } from './pages/home/home.js';
import { requests } from './pages/requests/requests.js';
import { buildPage } from './pages/builds/builds.js';
import { repository } from './pages/repository/repository.js';
import { designers } from './pages/designers/designers.js';
import { versions as versionsPage } from './pages/versions/versions.js';
import { test } from './pages/test/test.js';

// Each is given the same object, fb. It takes from it what it needs and puts back what others may use. The order is the order they need each other in.
const PARTS = [data, actions, moving, claude, asking, isReady, tables, fileTree, sidePanel, writing, comments, changes, pageView, menu, topBar, commitButton, home, requests, buildPage, repository, designers, versionsPage, test];
const STYLES = ['components/look/look', 'app/app', ...['top-bar', 'menu', 'page-view', 'side-panel', 'comments', 'changes', 'tables', 'file-tree', 'commit-button'].map(n => `components/${n}/${n}`), ...['requests', 'builds', 'repository', 'versions', 'test'].map(n => `pages/${n}/${n}`)];

export async function start(root, { n, versions, choose, note = '' }) {
  const styles = STYLES.map(f => h('link', { rel: 'stylesheet', href: new URL(f + '.css', import.meta.url).href }));
  await Promise.all(styles.map(l => new Promise(r => { l.onload = l.onerror = r; document.head.append(l); })));
  const stops = [() => styles.forEach(l => l.remove())], wide = () => innerWidth > 1180, mid = () => innerWidth > 860, $ = {};
  const fb = { n, versions, choose, note, undo: null, db: null, talk: null, clean: false, at: '', piece: '', tab: kept.get('tab', 'comments'), writing: null, sending: '', shownPage: '', wide, mid, $, stops,
    sideOpen: wide() && kept.get('side', true), menuOpen: mid() && kept.get('menu', true), own: {}, began: [],   // own: how each of the core's own pages is drawn. began: what to do once every part is there
    btn: (text, onclick, cls = '', more = {}) => h('button', { type: 'button', class: cls, onclick, ...more }, text) };
  // ---------- drawing ----------
  fb.drawFrame = () => {
    const here = fb.within(), open1 = fb.threads().filter(t => t.turn !== 'closed' && here(t)), s = { open1, mine: open1.filter(t => t.turn === 'you' && !t.draft), news: fb.fresh().filter(here), ds: [...fb.drafts(), ...fb.requests.drafts()] };
    fb.drawMenu(); fb.drawTop(s); fb.drawTabs(s);
  };
  fb.draw = force => { fb.drawFrame(); fb.drawPage(force); fb.drawList(); fb.drawNote(); };
  for (const make of PARTS) make(fb);
  root.append(fb.frame = h('div', { class: 'fb' }, $.top, h('div', { class: 'body' }, $.menu, $.veil, $.main, $.side)));
  fb.began.forEach(f => f());
  // A short delay, not the screen's own beat, which the browser holds back while the page is not in front.
  let due = 0, resumed = false; const soon = () => { if (!due) due = setTimeout(() => { due = 0; fb.hear(); if (!fb.at) fb.arrive(); else fb.draw(); if (!resumed && fb.loaded.has('comments')) { resumed = true; fb.resume(); } }, 16); };
  stops.push(() => clearTimeout(due));

  // ---------- start ----------
  const onHash = () => { if (fb.at) fb.arrive(); }, onSize = (() => { let was = [wide(), mid()]; return () => { const is = [wide(), mid()]; if (is[0] !== was[0]) fb.sideOpen = is[0] && kept.get('side', true); if (is[1] !== was[1]) fb.menuOpen = is[1] && kept.get('menu', true); if (is + '' !== was + '') fb.drawFrame(); was = is; }; })();
  const away = e => { if (!e.target.closest('.tools, .only, .ask')) $.tools.classList.remove('open'); if (!e.target.closest('.one, .ask')) fb.shutCommit(); };
  addEventListener('hashchange', onHash); addEventListener('resize', onSize); document.addEventListener('pointerdown', away);
  stops.push(() => { removeEventListener('hashchange', onHash); removeEventListener('resize', onSize); document.removeEventListener('pointerdown', away); });
  fb.drawFrame();
  fb.clean = await ready(); if (!fb.clean) fb.note = 'Pages show as plain words, because the part that makes them safe to draw did not load. Open the Builder again.';
  self.claude?.use('comments').then(c => { fb.talk = c; }, () => {});
  const late = setTimeout(() => { if (!fb.loaded.has('pages')) $.sheet.replaceChildren(h('p', {}, 'The pages are taking long to arrive. Nothing is lost. Check that you are signed in, then open the Builder again.')); }, 12000);
  stops.push(() => clearTimeout(late));
  self.claude?.use('db').then(d => {
    fb.db = d; if (!d) { $.sheet.replaceChildren(h('p', {}, 'The Builder can not reach its database in this window. Sign in to Claude and open it again.')); return; }
    for (const c of Object.keys(fb.live)) stops.push(d.collection(c).onSnapshot(s => {
      if (s.metadata?.fromCache && !s.docs.length) return;
      fb.live[c] = new Map(s.docs.map(x => [x.id, x.data()])); fb.loaded.add(c);
      if (fb.loaded.has('pages')) soon();
    }, e => fb.tell('Not up to date: ' + (e.message || e.code || e))));
  });
  return { stop: () => { stops.forEach(s => s?.()); fb.frame.remove(); } };
}
