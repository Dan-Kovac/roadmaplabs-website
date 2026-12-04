// Server-only access to the chat tables, with the Supabase service role key. Never import this into a page script.
import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CHAT, env } from './config';

let client: SupabaseClient | null = null;

export async function db(): Promise<SupabaseClient | null> {
  if (client) return client;
  const url = env('SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return null;
  const { createClient } = await import('@supabase/supabase-js');
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** A salted hash of the visitor's IP. The IP itself is never stored. */
export function visitorId(ip: string): string {
  const salt = env('VISITOR_SALT') || env('SUPABASE_SERVICE_ROLE_KEY') || 'rl';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

/** Midnight today in Melbourne, as an ISO string. */
export function melbourneDayStart(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  const sinceMidnight = (+p.hour * 3600 + +p.minute * 60 + +p.second) * 1000;
  return new Date(now.getTime() - sinceMidnight - now.getMilliseconds()).toISOString();
}

export const melbourneMonth = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit' }).format(now);

export async function getSetting<T>(sb: SupabaseClient, key: string, fallback: T): Promise<T> {
  const { data } = await sb.from('site_settings').select('value').eq('key', key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

export async function setSetting(sb: SupabaseClient, key: string, value: unknown) {
  await sb.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() });
}

export async function monthSpend(sb: SupabaseClient): Promise<number> {
  const { data, error } = await sb.rpc('chat_month_spend');
  if (error) throw error;
  return Number(data) || 0;
}

/** Questions this visitor has asked since midnight (Melbourne). */
export async function questionsToday(sb: SupabaseClient, visitor: string): Promise<number> {
  const { data } = await sb.from('chat_sessions').select('questions').eq('visitor', visitor).gte('last_at', melbourneDayStart());
  return (data ?? []).reduce((n, r: any) => n + (r.questions || 0), 0);
}

export function costOf(u: { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }) {
  const p = CHAT.price;
  return ((u.input_tokens || 0) * p.input + (u.output_tokens || 0) * p.output + (u.cache_read_input_tokens || 0) * p.cacheRead + (u.cache_creation_input_tokens || 0) * p.cacheWrite) / 1_000_000;
}

/** Emails Dan through the site's existing Formspree form. Best effort. */
export async function emailDan(subject: string, message: string, replyTo?: string) {
  const form = env('FORMSPREE_FORM') || 'xdeeekqw';
  try {
    await fetch(`https://formspree.io/f/${form}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ _subject: subject, message, ...(replyTo ? { email: replyTo, _replyto: replyTo } : { email: 'dan@roadmaplabs.com.au' }), name: 'Roadmap Labs chat' }),
    });
  } catch {
    /* the record is still in Supabase and on the admin page */
  }
}
