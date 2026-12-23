import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { readPublicPage } from './page-reader';
import { validatePublicUrl } from './campaign';

type Page = Awaited<ReturnType<typeof readPublicPage>>;
const TTL_MS = 24 * 60 * 60 * 1000;
// A tabela page_cache ainda não está nos tipos gerados pelo Lovable.
const table = () => (supabaseAdmin as unknown as SupabaseClient).from('page_cache');

/** Uma falha no cache nunca impede a análise. */
export async function readPageWithCache(value: string, read: typeof readPublicPage = readPublicPage): Promise<Page> {
 const url = validatePublicUrl(value);
 // A versão no identificador descarta páginas salvas por leituras antigas.
 const key = `v3:${url}`;
 try {
  const { data, error } = await table().select('page').eq('url', key).gte('fetched_at', new Date(Date.now() - TTL_MS).toISOString()).maybeSingle();
  if (error) console.warn('Page cache read failed', { code: error.code });
  if (data?.page) return data.page as Page;
 } catch { console.warn('Page cache unavailable'); }
 const page = await read(url);
 try {
  const { error } = await table().upsert({ url: key, page, fetched_at: new Date().toISOString() });
  if (error) console.warn('Page cache write failed', { code: error.code });
 } catch { console.warn('Page cache unavailable'); }
 return page;
}
