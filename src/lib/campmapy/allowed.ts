import { createMiddleware } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Só e-mails da lista usam a leitura de links e a IA. */
export const requireAllowed = createMiddleware({ type: 'function' }).middleware([requireSupabaseAuth]).server(async ({ next, context }) => {
  const { data, error } = await (context.supabase as unknown as SupabaseClient).rpc('is_allowed');
  // PGRST202: o SQL de convites ainda não foi executado.
  if (error ? error.code !== 'PGRST202' : data !== true) throw new Error('Acesso não autorizado. Peça um convite ao responsável pelo CampMapy.');
  return next();
});
