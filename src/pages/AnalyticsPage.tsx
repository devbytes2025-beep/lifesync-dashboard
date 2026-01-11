import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, Smile, DollarSign, Target, Flame } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { moodEmojis, MoodType } from '@/types';

type TaskCompletionRow = Database['public']['Tables']['task_completions']['Row'];
type TaskRow = Database['public']['Tables']['tasks']['Row'];
type MoodRow = Database['public']['Tables']['moods']['Row'];
type ExpenseRow = Database['public']['Tables']['expenses']['Row'];
type ChallengeRow = Database['public']['Tables']['challenges']['Row'];

const COLORS = ['#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export const AnalyticsPage = () => {
  const { user } = useAuth();
  const [dateRange, setDateRange] = useState('30');

  const startDate = subDays(new Date(), parseInt(dateRange));

  const { data: completions = [] } = useQuery({
    queryKey: ['analytics_completions', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_completions')
        .select('*')
        .gte('completed_date', format(startDate, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as TaskCompletionRow[];
    },
    enabled: !!user,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tasks').select('*');
      if (error) throw error;
      return data as TaskRow[];
    },
    enabled: !!user,
  });

  const { data: moods = [] } = useQuery({
    queryKey: ['analytics_moods', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('moods')
        .select('*')
        .gte('mood_date', format(startDate, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as MoodRow[];
    },
    enabled: !!user,
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['analytics_expenses', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .gte('expense_date', format(startDate, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as ExpenseRow[];
    },
    enabled: !!user,
  });

  const { data: challenges = [] } = useQuery({
    queryKey: ['challenges'],
    queryFn: async () => {
      const { data, error } = await supabase.from('challenges').select('*');
      if (error) throw error;
      return data as ChallengeRow[];
    },
    enabled: !!user,
  });

  // Productivity over time
  const productivityData = eachDayOfInterval({ start: startDate, end: new Date() }).map(date => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayCompletions = completions.filter(c => c.completed_date === dateStr).length;
    return {
      date: format(date, 'MMM d'),
      completions: dayCompletions,
    };
  });

  // Mood distribution
  const moodCounts = moods.reduce((acc, mood) => {
    acc[mood.mood] = (acc[mood.mood] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const moodData = Object.entries(moodCounts).map(([mood, count]) => ({
    name: moodEmojis[mood as MoodType]?.label || mood,
    value: count,
    emoji: moodEmojis[mood as MoodType]?.emoji || '😐',
  }));

  // Expense by category
  const expenseByCategory = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
    return acc;
  }, {} as Record<string, number>);

  const expenseData = Object.entries(expenseByCategory).map(([category, amount]) => ({
    name: category,
    amount,
  }));

  // Task streak data - top 5
  const taskStreakData = tasks
    .filter(t => (t.streak_count || 0) > 0)
    .sort((a, b) => (b.streak_count || 0) - (a.streak_count || 0))
    .slice(0, 5)
    .map(t => ({
      name: t.name.length > 15 ? t.name.slice(0, 15) + '...' : t.name,
      streak: t.streak_count || 0,
      best: t.best_streak || 0,
    }));

  // All individual task streaks for detailed chart
  const allTaskStreakData = tasks
    .filter(t => t.is_active)
    .sort((a, b) => (b.streak_count || 0) - (a.streak_count || 0))
    .map(t => ({
      name: t.name.length > 20 ? t.name.slice(0, 20) + '...' : t.name,
      fullName: t.name,
      currentStreak: t.streak_count || 0,
      bestStreak: t.best_streak || 0,
      category: t.category,
    }));

  // Summary stats
  const totalCompletions = completions.length;
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const avgDailyCompletions = totalCompletions / parseInt(dateRange);
  const completedChallenges = challenges.filter(c => c.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Track your progress over time</p>
        </div>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="60">Last 60 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <TrendingUp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{totalCompletions}</p>
            <p className="text-sm text-muted-foreground">Task Completions</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10">
            <DollarSign className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">₹{totalExpenses.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Total Spent</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-orange-500/10">
            <Flame className="h-6 w-6 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{avgDailyCompletions.toFixed(1)}</p>
            <p className="text-sm text-muted-foreground">Avg Daily Tasks</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-accent/10">
            <Target className="h-6 w-6 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-bold">{completedChallenges}</p>
            <p className="text-sm text-muted-foreground">Challenges Won</p>
          </div>
        </GlassCard>
      </div>

      {/* Productivity Chart */}
      <GlassCard>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Productivity Trend
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={productivityData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }} 
              />
              <Line type="monotone" dataKey="completions" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Individual Task Streaks Bar Chart */}
      <GlassCard>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-500" />
          Individual Task Streaks
        </h3>
        {allTaskStreakData.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No active tasks with streaks yet</p>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={allTaskStreakData} 
                layout="vertical"
                margin={{ left: 20, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" className="text-xs" />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  className="text-xs" 
                  width={150}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                  formatter={(value, name) => [
                    `${value} days`, 
                    name === 'currentStreak' ? 'Current Streak' : 'Best Streak'
                  ]}
                  labelFormatter={(label) => {
                    const task = allTaskStreakData.find(t => t.name === label);
                    return task?.fullName || label;
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="currentStreak" 
                  fill="hsl(var(--primary))" 
                  name="Current Streak" 
                  radius={[0, 4, 4, 0]} 
                />
                <Bar 
                  dataKey="bestStreak" 
                  fill="hsl(24, 95%, 50%)" 
                  name="Best Streak" 
                  radius={[0, 4, 4, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mood Distribution */}
        <GlassCard>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Smile className="h-5 w-5 text-yellow-500" />
            Mood Distribution
          </h3>
          {moodData.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No mood data yet</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, emoji }) => `${emoji} ${name}`}
                  >
                    {moodData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        {/* Expense by Category */}
        <GlassCard>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Expenses by Category
          </h3>
          {expenseData.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No expense data yet</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-xs" />
                  <YAxis dataKey="name" type="category" className="text-xs capitalize" width={80} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                    formatter={(value) => [`₹${Number(value).toLocaleString()}`, 'Amount']}
                  />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Task Streaks */}
      <GlassCard>
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-500" />
          Top Task Streaks
        </h3>
        {taskStreakData.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No streak data yet</p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskStreakData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }} 
                />
                <Bar dataKey="streak" fill="hsl(var(--primary))" name="Current Streak" radius={[4, 4, 0, 0]} />
                <Bar dataKey="best" fill="hsl(var(--accent))" name="Best Streak" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default AnalyticsPage;
