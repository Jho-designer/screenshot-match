-- Cache de páginas analisadas (validade de 24h controlada pelo app).
CREATE TABLE IF NOT EXISTS public.page_cache (
  url text PRIMARY KEY,
  page jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
-- Somente o servidor acessa: RLS ligado e sem políticas para usuários.
ALTER TABLE public.page_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_cache FROM anon, authenticated;
GRANT ALL ON public.page_cache TO service_role;
