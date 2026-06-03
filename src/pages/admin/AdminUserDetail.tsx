import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Calendar, CheckSquare, ListTodo, DollarSign, Trophy, BookOpen, Activity, Award } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO, isValid } from 'date-fns';

interface Profile {
  id: string; username: string; email: string; avatar_url: string | null;
  bio: string | null; created_at: string; date_of_birth: string | null; gender: string | null;
}

const fmt = (iso: string | null) => {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, 'PPP') : '—';
};

export const AdminUserDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [counts, setCounts] = useState({ tasks: 0, todos: 0, expenses: 0, challenges: 0, diary: 0, sessions: 0 });
  const [gam, setGam] = useState<{ total_xp: number; current_level: number; total_badges: number } | null>(null);
  const [recentSessions, setRecentSessions] = useState<any[]>([]);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const [
        { data: p },
        { count: tasks },
        { count: todos },
        { count: expenses },
        { count: challenges },
        { count: diary },
        { count: sessions },
        { data: gamification },
        { data: rs },
        { data: rt },
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
        supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('todos').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('expenses').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('challenges').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('diary_entries').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('sessions').select('id', { count: 'exact', head: true }).eq('user_id', id),
        supabase.from('user_gamification').select('total_xp, current_level, total_badges').eq('user_id', id).maybeSingle(),
        supabase.from('sessions').select('device_name, ip_address, last_activity, is_active, created_at').eq('user_id', id).order('last_activity', { ascending: false }).limit(5),
        supabase.from('tasks').select('name, category, streak_count, best_streak, is_active, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(5),
      ]);
      setProfile(p as any);
      setCounts({
        tasks: tasks || 0, todos: todos || 0, expenses: expenses || 0,
        challenges: challenges || 0, diary: diary || 0, sessions: sessions || 0,
      });
      setGam(gamification as any);
      setRecentSessions(rs || []);
      setRecentTasks(rt || []);
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) {
    return <div className="text-slate-400">Loading user…</div>;
  }
  if (!profile) {
    return (
      <div className="text-slate-400">
        User not found. <Link to="/admin/users" className="text-red-400 underline">Back</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> All users
      </Link>

      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold uppercase">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" /> : profile.username?.[0] || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white truncate">{profile.username}</h1>
            <div className="flex items-center gap-1.5 text-sm text-slate-400">
              <Mail className="h-3.5 w-3.5" /> {profile.email}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
              <Calendar className="h-3 w-3" /> Joined {fmt(profile.created_at)}
            </div>
          </div>
        </div>
        {profile.bio && (
          <p className="mt-4 text-sm text-slate-300 border-t border-slate-800 pt-4">{profile.bio}</p>
        )}
      </div>

      {/* Gamification */}
      {gam && (
        <div className="bg-gradient-to-r from-purple-900/30 to-indigo-900/30 border border-purple-800/40 rounded-xl p-5 flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2"><Award className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-xs uppercase text-slate-400">Level</div>
              <div className="text-xl font-bold text-white">{gam.current_level}</div>
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-slate-400">Total XP</div>
            <div className="text-xl font-bold text-white">{gam.total_xp.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-xs uppercase text-slate-400">Badges</div>
            <div className="text-xl font-bold text-white">{gam.total_badges}</div>
          </div>
        </div>
      )}

      {/* Counts grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <MiniStat icon={CheckSquare} label="Tasks" value={counts.tasks} />
        <MiniStat icon={ListTodo} label="Todos" value={counts.todos} />
        <MiniStat icon={DollarSign} label="Expenses" value={counts.expenses} />
        <MiniStat icon={Trophy} label="Challenges" value={counts.challenges} />
        <MiniStat icon={BookOpen} label="Diary entries" value={counts.diary} />
        <MiniStat icon={Activity} label="Sessions" value={counts.sessions} />
      </div>

      {/* Recent sessions */}
      <Section title="Recent sessions">
        {recentSessions.length === 0 ? <Empty>No sessions recorded.</Empty> : (
          <ul className="divide-y divide-slate-800">
            {recentSessions.map((s, i) => (
              <li key={i} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <div className="text-white">{s.device_name || 'Unknown device'}</div>
                  <div className="text-xs text-slate-500">{s.ip_address || 'No IP'} · last active {fmt(s.last_activity)}</div>
                </div>
                <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full ${s.is_active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-400'}`}>
                  {s.is_active ? 'Active' : 'Ended'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Recent tasks */}
      <Section title="Recent tasks">
        {recentTasks.length === 0 ? <Empty>No tasks yet.</Empty> : (
          <ul className="divide-y divide-slate-800">
            {recentTasks.map((t, i) => (
              <li key={i} className="py-2.5 flex items-center justify-between text-sm">
                <div className="min-w-0">
                  <div className="text-white truncate">{t.name}</div>
                  <div className="text-xs text-slate-500 capitalize">{t.category} · streak {t.streak_count} (best {t.best_streak})</div>
                </div>
                <span className={`text-[10px] uppercase px-2 py-0.5 rounded-full ${t.is_active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/50 text-slate-400'}`}>
                  {t.is_active ? 'Active' : 'Inactive'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
};

const MiniStat = ({ icon: Icon, label, value }: any) => (
  <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-4 flex items-center gap-3">
    <div className="p-2 rounded-md bg-slate-800 text-slate-300"><Icon className="h-4 w-4" /></div>
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-lg font-semibold text-white">{value}</div>
    </div>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5">
    <h2 className="font-semibold text-white mb-3">{title}</h2>
    {children}
  </div>
);

const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="text-sm text-slate-500 italic">{children}</div>
);

export default AdminUserDetail;
