import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, CheckSquare, DollarSign, Trophy, BookOpen, Activity, ListTodo, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Stats {
  users: number;
  tasks: number;
  todos: number;
  expenses: number;
  challenges: number;
  diary: number;
  activeSessions: number;
  openAlerts: number;
}

const StatCard = ({ icon: Icon, label, value, color, delay }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors"
  >
    <div className={`inline-flex p-2.5 rounded-lg ${color} mb-3`}>
      <Icon className="h-5 w-5" />
    </div>
    <div className="text-3xl font-bold text-white">{value.toLocaleString()}</div>
    <div className="text-sm text-slate-400 mt-0.5">{label}</div>
  </motion.div>
);

export const AdminDashboard = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await (supabase.rpc as any)('admin_dashboard_stats');
      if (!error && data) {
        setStats({
          users: data.total_users || 0,
          tasks: data.total_tasks || 0,
          todos: data.total_todos || 0,
          expenses: data.total_expenses || 0,
          challenges: data.total_challenges || 0,
          diary: data.total_diary || 0,
          activeSessions: data.active_sessions || 0,
          openAlerts: data.open_alerts || 0,
        });
      }
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Platform Overview</h1>
        <p className="text-slate-400 text-sm mt-1">Live snapshot of LifeSync activity across all users.</p>
      </div>

      {loading || !stats ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 bg-slate-900/60 border border-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Users" value={stats.users} color="bg-blue-500/15 text-blue-400" delay={0.0} />
          <StatCard icon={Activity} label="Active Sessions" value={stats.activeSessions} color="bg-emerald-500/15 text-emerald-400" delay={0.05} />
          <StatCard icon={CheckSquare} label="Tasks" value={stats.tasks} color="bg-purple-500/15 text-purple-400" delay={0.1} />
          <StatCard icon={ListTodo} label="Todos" value={stats.todos} color="bg-cyan-500/15 text-cyan-400" delay={0.15} />
          <StatCard icon={DollarSign} label="Expense Entries" value={stats.expenses} color="bg-amber-500/15 text-amber-400" delay={0.2} />
          <StatCard icon={Trophy} label="Challenges" value={stats.challenges} color="bg-orange-500/15 text-orange-400" delay={0.25} />
          <StatCard icon={BookOpen} label="Diary Entries" value={stats.diary} color="bg-pink-500/15 text-pink-400" delay={0.3} />
          <StatCard icon={AlertTriangle} label="Open Alerts" value={stats.openAlerts} color="bg-red-500/15 text-red-400" delay={0.35} />
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
