import type { APIRoute } from 'astro';
import { jsonResponse } from '../../lib/api-guard';
import { CHAT, env } from '../../lib/chat/config';
import { db, getSetting, monthSpend, setSetting } from '../../lib/chat/store';

export const prerender = false;

// Admin for Dan only. The page signs in with Supabase Auth (email link) and sends the access token; this checks the
// token with Supabase and that the address is ADMIN_EMAIL. Everything here uses the service role on the server.
const ADMIN = () => (env('ADMIN_EMAIL') || 'dan@roadmaplabs.com.au').toLowerCase();

async function authorise(request: Request) {
  const sb = await db();
  if (!sb) return { sb: null, ok: false, why: 'Database not connected' };
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return { sb, ok: false, why: 'Sign in first' };
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user || (data.user.email || '').toLowerCase() !== ADMIN()) return { sb, ok: false, why: 'Not allowed' };
  return { sb, ok: true, why: '' };
}

export const GET: APIRoute = async ({ request }) => {
  const { sb, ok, why } = await authorise(request);
  if (!ok || !sb) return jsonResponse(401, { error: why });
  const since30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [enabled, spend, sessions, gaps, leads, recent, content] = await Promise.all([
    getSetting<boolean>(sb, 'chat_enabled', true),
    monthSpend(sb).catch(() => 0),
    sb.from('chat_sessions').select('id, questions, booked, sent_to_dan', { count: 'exact' }).gte('created_at', since30),
    sb.from('chat_gaps').select('id, question, reason, created_at').eq('resolved', false).order('id', { ascending: false }).limit(100),
    sb.from('chat_leads').select('id, kind, name, email, business, question, created_at').order('id', { ascending: false }).limit(50),
    sb.from('chat_messages').select('content, created_at').eq('role', 'user').order('id', { ascending: false }).limit(50),
    sb.from('site_content').select('slug, kind, title, body_md, data, status, sort, updated_at').order('sort'),
  ]);
  const s = sessions.data ?? [];
  return jsonResponse(200, {
    chat_enabled: enabled !== false,
    env_off: env('CHAT_ENABLED') === 'false',
    spend_month_usd: spend,
    cap_usd: CHAT.monthlyCapUsd,
    alert_usd: CHAT.alertUsd,
    daily_limit: CHAT.dailyQuestions,
    last30: { conversations: s.length, questions: s.reduce((n, r: any) => n + r.questions, 0), booked: s.filter((r: any) => r.booked).length, sent_to_dan: s.filter((r: any) => r.sent_to_dan).length },
    gaps: gaps.data ?? [],
    leads: leads.data ?? [],
    recent: recent.data ?? [],
    content: content.data ?? [],
  });
};

export const POST: APIRoute = async ({ request }) => {
  const { sb, ok, why } = await authorise(request);
  if (!ok || !sb) return jsonResponse(401, { error: why });
  const b = (await request.json().catch(() => ({}))) as Record<string, any>;

  if (b.action === 'chat') {
    await setSetting(sb, 'chat_enabled', b.enabled === true);
    return jsonResponse(200, { ok: true });
  }
  if (b.action === 'resolve_gap' && Number.isInteger(b.id)) {
    await sb.from('chat_gaps').update({ resolved: true }).eq('id', b.id);
    return jsonResponse(200, { ok: true });
  }
  if (b.action === 'save_content' && typeof b.slug === 'string') {
    const patch: Record<string, unknown> = {};
    if (typeof b.title === 'string') patch.title = b.title.slice(0, 200);
    if (typeof b.body_md === 'string') patch.body_md = b.body_md.slice(0, 20000);
    if (b.data && typeof b.data === 'object') patch.data = b.data;
    if (b.status === 'draft' || b.status === 'published') patch.status = b.status;
    const { error } = await sb.from('site_content').update(patch).eq('slug', b.slug);
    if (error) return jsonResponse(400, { error: error.message });
    // Information pages are built ahead of time: rebuild the site so they pick up the change. The chat picks up
    // changes within five minutes on its own.
    const hook = env('VERCEL_DEPLOY_HOOK');
    let rebuilding = false;
    if (hook) rebuilding = (await fetch(hook, { method: 'POST' }).catch(() => null))?.ok ?? false;
    return jsonResponse(200, { ok: true, rebuilding });
  }
  return jsonResponse(400, { error: 'Unknown action' });
};
