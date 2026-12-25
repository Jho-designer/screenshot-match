-- Acesso somente por convite.
CREATE TABLE IF NOT EXISTS public.allowed_emails (
  email text PRIMARY KEY CHECK (email = lower(email)),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.allowed_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.allowed_emails FROM anon, authenticated;

-- Quem já tem conta continua com acesso (revise a lista depois).
INSERT INTO public.allowed_emails (email)
SELECT lower(email) FROM auth.users WHERE email IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_allowed() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.allowed_emails a JOIN auth.users u ON lower(u.email) = a.email
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_allowed() TO authenticated;

-- Bloqueia o cadastro de quem não foi convidado.
CREATE OR REPLACE FUNCTION public.block_uninvited() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.allowed_emails WHERE email = lower(NEW.email)) THEN
    RAISE EXCEPTION 'E-mail não convidado';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS only_invited ON auth.users;
CREATE TRIGGER only_invited BEFORE INSERT OR UPDATE OF email ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.block_uninvited();

-- Quem sair da lista deixa de ver e alterar dados, mesmo já logado.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND rowsecurity AND tablename NOT IN ('allowed_emails', 'page_cache') LOOP
    EXECUTE format('DROP POLICY IF EXISTS "invited only" ON public.%I', t.tablename);
    EXECUTE format('CREATE POLICY "invited only" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_allowed()) WITH CHECK (public.is_allowed())', t.tablename);
  END LOOP;
END $$;

SELECT email, created_at FROM public.allowed_emails ORDER BY created_at;
