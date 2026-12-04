import type { APIRoute } from 'astro';
import { jsonResponse, rateLimit, sameSite, TOO_MANY } from '../../lib/api-guard';
import { CONTACT } from '../../data/site-content';
import { LINES } from '../../lib/chat/config';
import { db, emailDan } from '../../lib/chat/store';

export const prerender = false;

// Small events from the chat page:
//   send      "Send this question to Dan", or a booking request while Cal.com isn't connected (kind: 'booking'): stores the follow-up request with the consent wording, emails Dan
//   feedback  thumbs down (with a reason) on an answer: logged as a knowledge gap
//   booked    the Cal.com booking went through
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const clean = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n) : '');

export const POST: APIRoute = async ({ request }) => {
  if (!sameSite(request)) return jsonResponse(403, { error: 'Please use the chat on roadmaplabs.com.au.' });
  if (rateLimit('ask-event', request, 20, 10 * 60_000)) return jsonResponse(429, { error: TOO_MANY });
  let b: Record<string, unknown>;
  try {
    b = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse(400, { error: 'Bad request' });
  }
  const session = typeof b.session === 'string' && /^[0-9a-f-]{36}$/i.test(b.session) ? b.session : null;
  const sb = await db();
  if (!sb) return jsonResponse(503, { error: `Email us at ${CONTACT.email} instead.` });

  if (b.type === 'send') {
    const email = clean(b.email, 254);
    const question = clean(b.question, 2000);
    if (!EMAIL.test(email) || !question || b.consent !== true) return jsonResponse(400, { error: 'Please add your email and tick the box.' });
    const kind = b.kind === 'booking' ? 'booking' : 'question';
    const { error } = await sb.from('chat_leads').insert({ session_id: session, kind, email, name: clean(b.name, 120) || null, business: clean(b.business, 160) || null, question, consent_text: LINES.consent });
    if (error) return jsonResponse(500, { error: `That didn't send. Email us at ${CONTACT.email} instead.` });
    if (session) await sb.from('chat_sessions').update({ sent_to_dan: true }).eq('id', session);
    let convo = '';
    if (session) {
      const { data } = await sb.from('chat_messages').select('role, content').eq('session_id', session).order('id').limit(40);
      convo = (data ?? []).map((m: any) => `${m.role === 'user' ? 'Visitor' : 'Chat'}: ${m.content}`).join('\n\n');
    }
    await emailDan(kind === 'booking' ? `Chat booking request from ${clean(b.name, 120) || email}` : `Chat question for Dan: ${question.slice(0, 80)}`, `Question: ${question}\n\nReply to: ${email}\n\nPromised reply: ${CONTACT.replyTime}.\n\nConversation so far:\n\n${convo || '(none)'}`, email);
    return jsonResponse(200, { ok: true });
  }

  if (b.type === 'feedback') {
    const question = clean(b.question, 1000);
    const reason = clean(b.reason, 60) || 'not helpful';
    if (question) await sb.from('chat_gaps').insert({ question, reason: `thumbs_down: ${reason}` });
    return jsonResponse(200, { ok: true });
  }

  if (b.type === 'booked') {
    if (session) await sb.from('chat_sessions').update({ booked: true }).eq('id', session);
    return jsonResponse(200, { ok: true });
  }

  return jsonResponse(400, { error: 'Bad request' });
};
