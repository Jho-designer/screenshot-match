-- Planilha de lançamentos de cada usuário.
CREATE TABLE IF NOT EXISTS public.launches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  producer text NOT NULL,
  launch_date date,
  niche text,
  site_url text,
  email text,
  capture_url text,
  sales_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.launches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own launches" ON public.launches;
CREATE POLICY "own launches" ON public.launches FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
REVOKE ALL ON public.launches FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launches TO authenticated;
GRANT ALL ON public.launches TO service_role;
