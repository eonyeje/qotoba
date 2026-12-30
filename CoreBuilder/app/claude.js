// Send, and waking the session.
import { many, kept, now } from './helpers.js';

export function claude(fb) {
  const { app, $, drafts, tell, act } = fb;
  // What was asked is written first. Waking Claude is a second step, so nothing is lost when that fails. One thread is used for all of it.
  async function wake(text) {
    if (!fb.talk) return 'Claude can not be told from this window. Write "sent" in the chat.';
    try {
      const old = app('thread').id, from = async () => fb.talk.sendToClaude({ anchor: await fb.talk.anchorFor($.sheet.querySelector('h1') || fb.frame), text });
      let r; if (old) try { r = await fb.talk.sendToClaude({ threadId: old, text }); } catch (e) { if (!['not_found', 'reply_limit', 'invalid', 'forbidden'].includes(e?.code)) throw e; }
      r ||= await from(); if (r?.threadId && r.threadId !== old) await fb.db.doc('app/thread').set({ id: r.threadId });
      return '';
    } catch (e) {
      console.warn('wake', e); return e?.code === 'consent_required' ? 'The app asks whether this page may comment for you. Allow it, then press Send again.' : 'Claude was not told (' + (e?.code || e?.message || 'unknown') + '). Write "sent" in the chat, and Claude will find it.';
    }
  }
  async function send() {
    const ds = drafts(), rs = fb.requests.drafts(), all1 = [ds.length && many(ds.length, 'comment'), rs.length && many(rs.length, 'request')].filter(Boolean).join(' and '); if (!all1 || fb.sending) return; if (fb.writing && kept.get(fb.keyOf(fb.writing))) return tell('You are still writing a comment. Save it or cancel it first.');
    fb.sending = 'send'; fb.drawFrame(); const t = now();
    const ok = await act('Sent ' + all1, '', async () => { for (const d of ds) await fb.db.doc('comments/' + d.id).update({ sentAt: t }); for (const q of rs) await fb.db.doc('requests/' + q.id).update({ sentAt: t }); await fb.db.doc('app/send').set({ at: t, ids: ds.map(d => d.id), requests: rs.map(q => q.id), version: fb.n }); });
    const slow = setTimeout(() => { fb.sending = ''; tell('The app has not answered yet. It may be asking whether this page may comment for you. Your comments are kept.'); fb.drawFrame(); }, 15000);
    const why = ok ? await wake(`Sent from the Builder: ${all1}. They are in the database${ds.length ? ', in comments: ' + ds.slice(0, 60).map(d => d.id).join(', ') : ''}${rs.length ? ', in requests: ' + rs.slice(0, 40).map(q => q.id).join(', ') : ''}. How a session works with this Builder is in the artifact's guide.html.`) : ''; clearTimeout(slow);
    fb.sending = ''; if (ok) tell(why ? 'Sent: ' + all1 + '. ' + why : 'Sent to Claude: ' + all1 + '.'); fb.drawFrame();
  }

  Object.assign(fb, { wake, send });
}
