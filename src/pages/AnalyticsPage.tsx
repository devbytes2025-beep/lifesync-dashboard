import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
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

  const { data: challengeMarks = [] } = useQuery({
    queryKey: ['analytics_challenge_marks', dateRange],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('challenge_daily_marks')
        .select('*')
        .gte('mark_date', format(startDate, 'yyyy-MM-dd'));
      if (error) throw error;
      return data;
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
      name: t.name.length > 12 ? t.name.slice(0, 12) + '...' : t.name,
      fullName: t.name,
      currentStreak: t.streak_count || 0,
      bestStreak: t.best_streak || 0,
      category: t.category,
    }));

  // Challenge progress over time (Area Chart data)
  const challengeProgressData = eachDayOfInterval({ start: startDate, end: new Date() }).map(date => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayMarks = challengeMarks.filter(m => m.mark_date === dateStr).length;
    const activeChallengesCount = challenges.filter(c => c.status === 'active').length;
    return {
      date: format(date, 'MMM d'),
      marks: dayMarks,
      target: activeChallengesCount,
    };
  });

  // Expense distribution by category for Radar chart
  const expenseRadarData = Object.entries(expenseByCategory).map(([category, amount]) => ({
    category: category.charAt(0).toUpperCase() + category.slice(1),
    amount: Number(amount),
    fullMark: Math.max(...Object.values(expenseByCategory).map(Number)) || 1000,
  }));

  // Summary stats
  const totalCompletions = completions.length;
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const avgDailyCompletions = totalCompletions / parseInt(dateRange);
  const completedChallenges = challenges.filter(c => c.status === 'completed').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Analytics</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Track your progress over time</p>
        </div>
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-full sm:w-40">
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0">
            <TrendingUp className="h-4 w-4 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{totalCompletions}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Completions</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-green-500/10 flex-shrink-0">
            <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-green-500" />
          </div>
          <div className="min-w-0">
            <p className="text-base sm:text-2xl font-bold truncate">₹{totalExpenses.toLocaleString()}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Total Spent</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-orange-500/10 flex-shrink-0">
            <Flame className="h-4 w-4 sm:h-6 sm:w-6 text-orange-500" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{avgDailyCompletions.toFixed(1)}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Avg Daily</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-accent/10 flex-shrink-0">
            <Target className="h-4 w-4 sm:h-6 sm:w-6 text-accent" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{completedChallenges}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Won</p>
          </div>
        </GlassCard>
      </div>

      {/* Productivity Chart */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          Productivity Trend
        </h3>
        <div className="h-48 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={productivityData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" className="text-xs" tick={{ fontSize: 10 }} />
              <YAxis className="text-xs" tick={{ fontSize: 10 }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Line type="monotone" dataKey="completions" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Individual Task Streaks Bar Chart */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
          Individual Task Streaks
        </h3>
        {allTaskStreakData.length === 0 ? (
          <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No active tasks with streaks yet</p>
        ) : (
          <div className="h-60 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={allTaskStreakData} 
                layout="vertical"
                margin={{ left: 10, right: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis type="number" className="text-xs" tick={{ fontSize: 10 }} />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  className="text-xs" 
                  width={80}
                  tick={{ fontSize: 9 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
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
                <Legend wrapperStyle={{ fontSize: '11px' }} />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Mood Distribution */}
        <GlassCard className="p-3 sm:p-4">
          <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
            <Smile className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
            Mood Distribution
          </h3>
          {moodData.length === 0 ? (
            <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No mood data yet</p>
          ) : (
            <div className="h-48 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodData}
                    cx="50%"
                    cy="50%"
                    outerRadius="70%"
                    dataKey="value"
                    label={({ emoji }) => emoji}
                  >
                    {moodData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        {/* Expense by Category */}
        <GlassCard className="p-3 sm:p-4">
          <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
            <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
            Expenses by Category
          </h3>
          {expenseData.length === 0 ? (
            <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No expense data yet</p>
          ) : (
            <div className="h-48 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expenseData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-xs" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" className="text-xs capitalize" width={60} tick={{ fontSize: 9 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px'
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

      {/* Challenge Progress Area Chart */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <Target className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          Challenge Progress Over Time
        </h3>
        {challengeProgressData.every(d => d.marks === 0) ? (
          <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No challenge activity yet</p>
        ) : (
          <div className="h-48 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={challengeProgressData}>
                <defs>
                  <linearGradient id="colorMarks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="date" className="text-xs" tick={{ fontSize: 10 }} />
                <YAxis className="text-xs" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                  formatter={(value, name) => [value, name === 'marks' ? 'Daily Marks' : 'Active Challenges']}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area 
                  type="monotone" 
                  dataKey="marks" 
                  stroke="hsl(var(--primary))" 
                  fillOpacity={1} 
                  fill="url(#colorMarks)" 
                  name="Daily Marks"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>

      {/* Expense Radar Chart */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
          Expense Distribution Radar
        </h3>
        {expenseRadarData.length === 0 ? (
          <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No expense data yet</p>
        ) : (
          <div className="h-64 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={expenseRadarData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis 
                  dataKey="category" 
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} 
                />
                <PolarRadiusAxis 
                  angle={30} 
                  domain={[0, 'auto']} 
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                  tickFormatter={(value) => `₹${value >= 1000 ? `${(value/1000).toFixed(0)}k` : value}`}
                />
                <Radar
                  name="Amount"
                  dataKey="amount"
                  stroke="hsl(142, 76%, 36%)"
                  fill="hsl(142, 76%, 36%)"
                  fillOpacity={0.5}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                  formatter={(value) => [`₹${Number(value).toLocaleString()}`, 'Spent']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </GlassCard>

      {/* Task Streaks */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
          <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
          Top Task Streaks
        </h3>
        {taskStreakData.length === 0 ? (
          <p className="text-center text-muted-foreground py-6 sm:py-8 text-sm">No streak data yet</p>
        ) : (
          <div className="h-48 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskStreakData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" tick={{ fontSize: 9 }} />
                <YAxis className="text-xs" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px'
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