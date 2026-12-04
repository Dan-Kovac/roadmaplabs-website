// Site words: Supabase public.site_content (published rows, read with the public key) when SUPABASE_URL and
// SUPABASE_ANON_KEY are set, otherwise the seed in src/data/site-content.ts. Cached for five minutes at runtime.
import { SITE_CONTENT, type ContentRow, type PageData } from '../data/site-content';

const env = (k: string) => (import.meta.env[k] as string | undefined) ?? process.env[k];

let cache: { at: number; rows: ContentRow[] } | null = null;

export async function loadContent(): Promise<ContentRow[]> {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.rows;
  const url = env('SUPABASE_URL');
  const key = env('SUPABASE_ANON_KEY');
  let rows = SITE_CONTENT.filter((r) => r.status === 'published');
  if (url && key) {
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const { data, error } = await sb.from('site_content').select('slug,kind,title,body_md,data,status,sort').eq('status', 'published').order('sort');
      // An empty table means the seed hasn't been run yet: keep the bundled words.
      if (!error && data && data.length) rows = data as ContentRow[];
    } catch {
      /* keep the bundled words */
    }
  }
  cache = { at: Date.now(), rows };
  return rows;
}

export type InfoPage = PageData & { slug: string; title: string };

export async function loadPages(): Promise<InfoPage[]> {
  const rows = await loadContent();
  return rows.filter((r) => r.kind === 'page').map((r) => ({ slug: r.slug, title: r.title, ...(r.data as PageData) }));
}
