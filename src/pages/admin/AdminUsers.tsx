import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users as UsersIcon, ChevronRight, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { formatDistanceToNow, parseISO, isValid } from 'date-fns';

interface UserRow {
  id: string;
  username: string;
  email: string;
  created_at: string;
  avatar_url: string | null;
  isAdmin?: boolean;
}

const safeDate = (iso: string) => {
  const d = parseISO(iso);
  return isValid(d) ? formatDistanceToNow(d, { addSuffix: true }) : '—';
};

export const AdminUsers = () => {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [adminIds, setAdminIds] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: profiles }, { data: roles }] = await Promise.all([
        supabase.from('profiles').select('id, username, email, created_at, avatar_url').order('created_at', { ascending: false }),
        supabase.from('user_roles').select('user_id, role').eq('role', 'admin'),
      ]);
      setUsers(profiles || []);
      setAdminIds(new Set((roles || []).map((r: any) => r.user_id)));
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(u =>
      u.username?.toLowerCase().includes(needle) ||
      u.email?.toLowerCase().includes(needle)
    );
  }, [users, q]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-2">
          <UsersIcon className="h-7 w-7" /> Users
        </h1>
        <p className="text-slate-400 text-sm mt-1">{users.length} total users</p>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <Input
          placeholder="Search by username or email…"
          value={q}
          onChange={e => setQ(e.target.value)}
          className="pl-9 bg-slate-900/60 border-slate-800 text-white placeholder:text-slate-500 focus-visible:ring-red-500"
        />
      </div>

      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading users…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No users match your search.</div>
        ) : (
          <ul className="divide-y divide-slate-800">
            {filtered.map(u => (
              <li key={u.id}>
                <Link
                  to={`/admin/users/${u.id}`}
                  className="flex items-center gap-3 p-4 hover:bg-slate-800/40 transition-colors"
                >
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold uppercase">
                    {u.avatar_url
                      ? <img src={u.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
                      : (u.username?.[0] || u.email?.[0] || '?')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white truncate">{u.username}</span>
                      {adminIds.has(u.id) && (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30">
                          <Shield className="h-2.5 w-2.5" /> Admin
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{u.email}</div>
                  </div>
                  <div className="hidden sm:block text-xs text-slate-500">Joined {safeDate(u.created_at)}</div>
                  <ChevronRight className="h-4 w-4 text-slate-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;
