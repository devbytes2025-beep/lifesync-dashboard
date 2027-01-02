import { createClient } from '@supabase/supabase-js';
import { getRequestHeader } from '@tanstack/react-start/server';
import type { Database } from '@/integrations/supabase/types';

/** Verify the caller with Cloud Auth; never trust client-sent user or role fields. */
export async function requireCloudAuth() {
  const authorization = getRequestHeader('Authorization');
  if (!authorization?.startsWith('Bearer ')) throw new Error('Unauthorized');
  const client = createClient<Database>(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: { user }, error } = await client.auth.getUser(authorization.slice(7));
  if (error || !user) throw new Error('Unauthorized');
  return { client, user };
}

export async function requireCloudAdmin() {
  const { client, user } = await requireCloudAuth();
  const { data, error } = await client.rpc('has_role', { _user_id: user.id, _role: 'admin' });
  if (error || !data) throw new Error('Forbidden');
  return { client, user };
}
