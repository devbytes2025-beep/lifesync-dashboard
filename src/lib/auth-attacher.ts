import { createMiddleware } from '@tanstack/react-start';

// Deferred import: Start's Worker entry must not construct browser clients at module evaluation.
export const attachSupabaseAuth = createMiddleware({ type: 'function' }).client(async ({ next, headers }) => {
  const { supabase } = await import('@/integrations/supabase/client');
  const { data: { session } } = await supabase.auth.getSession();
  const outgoing = new Headers(headers);
  if (session?.access_token) outgoing.set('Authorization', `Bearer ${session.access_token}`);
  return next({ headers: outgoing });
});
