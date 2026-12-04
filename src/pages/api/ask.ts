import type { APIRoute } from 'astro';
import Anthropic from '@anthropic-ai/sdk';
import { clientIp, jsonResponse, rateLimit, sameSite } from '../../lib/api-guard';
import { CHAT, LINES, env } from '../../lib/chat/config';
import { costOf, db, emailDan, getSetting, melbourneMonth, monthSpend, questionsToday, setSetting, visitorId } from '../../lib/chat/store';
import { parseReply, systemPrompt } from '../../lib/chat/prompt';
import { loadContent } from '../../lib/site-content';

export const prerender = false;

// The live chat. Streams the answer as newline-separated JSON:
//   {"t":"d","v":"text"}  a piece of the answer (may include [[marker]] text, which the page hides)
//   {"t":"end", card, follow, gap}  when the answer is complete
//   {"t":"blocked","why":"off"|"limit","text":"..."}  instead of an answer
//   {"t":"err"}  something failed: the page shows "That didn't send"
// Every answer costs money, so: same-site only, a burst limit per IP, a daily limit per visitor, a monthly spend
// cap, and an off switch (admin page, or CHAT_ENABLED=false in Vercel). Without the server keys the chat is off.

const line = (o: object) => JSON.stringify(o) + '\n';
const blocked = (why: 'off' | 'limit') => new Response(line({ t: 'blocked', why, text: why === 'off' ? LINES.off : LINES.limit }), { status: 200, headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } });

type Turn = { q: string; a: string };

export const POST: APIRoute = async ({ request }) => {
  if (!sameSite(request)) return jsonResponse(403, { error: 'Please use the chat on roadmaplabs.com.au.' });
  if (rateLimit('ask', request, 8, 60_000)) return blocked('limit');

  let session = '';
  let question = '';
  let history: Turn[] = [];
  try {
    const body = (await request.json()) as { session?: unknown; question?: unknown; history?: unknown };
    session = typeof body.session === 'string' && /^[0-9a-f-]{36}$/i.test(body.session) ? body.session : '';
    question = typeof body.question === 'string' ? body.question.trim().slice(0, CHAT.maxQuestionChars) : '';
    history = Array.isArray(body.history)
      ? (body.history as any[])
          .filter((t) => t && typeof t.q === 'string' && typeof t.a === 'string')
          .slice(-CHAT.historyTurns)
          .map((t) => ({ q: t.q.slice(0, CHAT.maxQuestionChars), a: t.a.slice(0, 4000) }))
      : [];
  } catch {
    return jsonResponse(400, { error: 'Bad request' });
  }
  if (!session || !question) return jsonResponse(400, { error: 'Bad request' });

  const key = env('ANTHROPIC_API_KEY');
  const sb = await db();
  if (!key || !sb || env('CHAT_ENABLED') === 'false') return blocked('off');

  const visitor = visitorId(clientIp(request));
  let spend = 0;
  try {
    const [enabled, spent, asked] = await Promise.all([getSetting<boolean>(sb, 'chat_enabled', true), monthSpend(sb), questionsToday(sb, visitor)]);
    if (enabled === false || spent >= CHAT.monthlyCapUsd) return blocked('off');
    if (asked >= CHAT.dailyQuestions) return blocked('limit');
    spend = spent;
  } catch {
    // Without the database the caps can't be checked, so the chat stays off.
    return blocked('off');
  }

  const rows = await loadContent();
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [];
  for (const t of history) messages.push({ role: 'user', content: t.q }, { role: 'assistant', content: t.a || '…' });
  messages.push({ role: 'user', content: question });

  const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 60_000 });
  const body = new ReadableStream({
    async start(controller) {
      const send = (o: object) => controller.enqueue(new TextEncoder().encode(line(o)));
      let raw = '';
      try {
        const stream = client.beta.messages.stream({
          model: CHAT.model,
          max_tokens: CHAT.maxTokens,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: CHAT.effort },
          system: [{ type: 'text', text: systemPrompt(rows), cache_control: { type: 'ephemeral' } }],
          messages,
        });
        for await (const ev of stream) {
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
            raw += ev.delta.text;
            send({ t: 'd', v: ev.delta.text });
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === 'refusal') {
          raw = "I can't help with that one. Ask me about AI in your business, or how we work.";
          send({ t: 'replace', v: raw });
        }
        const parsed = parseReply(raw);
        send({ t: 'end', card: parsed.card, follow: parsed.follow, gap: parsed.gap, topic: parsed.topic });
        await record(sb, { session, visitor, question, answer: parsed.text, topic: parsed.topic, gap: parsed.gap, usage: final.usage, model: final.model, spendBefore: spend });
      } catch (err) {
        console.error('ask failed', err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
        send({ t: 'err' });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { status: 200, headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
};

async function record(
  sb: NonNullable<Awaited<ReturnType<typeof db>>>,
  r: { session: string; visitor: string; question: string; answer: string; topic: string; gap: boolean; usage: any; model: string; spendBefore: number },
) {
  try {
    const cost = costOf(r.usage);
    const { data: existing } = await sb.from('chat_sessions').select('questions, topics').eq('id', r.session).maybeSingle();
    const topics = Array.from(new Set([...(existing?.topics ?? []), r.topic]));
    await sb.from('chat_sessions').upsert({ id: r.session, visitor: r.visitor, last_at: new Date().toISOString(), questions: (existing?.questions ?? 0) + 1, topics });
    await sb.from('chat_messages').insert([
      { session_id: r.session, role: 'user', content: r.question },
      { session_id: r.session, role: 'assistant', content: r.answer },
    ]);
    await sb.from('chat_usage').insert({
      model: r.model,
      input_tokens: r.usage.input_tokens || 0,
      cache_read: r.usage.cache_read_input_tokens || 0,
      cache_write: r.usage.cache_creation_input_tokens || 0,
      output_tokens: r.usage.output_tokens || 0,
      cost_usd: cost.toFixed(5),
    });
    if (r.gap) await sb.from('chat_gaps').insert({ question: r.question.slice(0, 1000), reason: 'not_covered' });
    const total = r.spendBefore + cost;
    if (total >= CHAT.alertUsd) {
      const month = melbourneMonth();
      if ((await getSetting<string>(sb, 'alert_sent_month', '')) !== month) {
        await setSetting(sb, 'alert_sent_month', month);
        await emailDan(
          `Chat AI spend has reached US$${total.toFixed(2)} this month`,
          `The website chat has spent US$${total.toFixed(2)} on AI this month (cap US$${CHAT.monthlyCapUsd}). It switches itself off at the cap. Time to look at the ROI and decide whether to raise it. Details: https://roadmaplabs.com.au/admin`,
        );
      }
    }
  } catch (err) {
    console.error('ask record failed', err);
  }
}
