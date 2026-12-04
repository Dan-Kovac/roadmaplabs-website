import type { APIRoute } from 'astro';
import { jsonResponse } from '../../../lib/api-guard';
import { env } from '../../../lib/chat/config';
import { db } from '../../../lib/chat/store';

export const prerender = false;

// Daily (vercel.json "crons"): chat records older than 90 days are rolled into an anonymous monthly summary and
// deleted. Vercel sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set in the project.
export const GET: APIRoute = async ({ request }) => {
  const secret = env('CRON_SECRET');
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return jsonResponse(401, { error: 'Unauthorised' });
  const sb = await db();
  if (!sb) return jsonResponse(503, { error: 'Database not connected' });
  const { data, error } = await sb.rpc('purge_old_chats');
  if (error) return jsonResponse(500, { error: error.message });
  return jsonResponse(200, { deleted_sessions: data });
};
