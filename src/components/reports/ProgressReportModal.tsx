import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, eachDayOfInterval } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, CheckCircle2, Wallet, Smile, Loader2 } from 'lucide-react';
import { moodEmojis, MoodType } from '@/types';

interface ProgressReportModalProps {
  open: boolean;
  onClose: () => void;
}

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6'];

export const ProgressReportModal = ({ open, onClose }: ProgressReportModalProps) => {
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const { user } = useAuth();

  const now = new Date();
  const dateRange = period === 'weekly'
    ? { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    : { start: startOfMonth(now), end: endOfMonth(now) };

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['progress-report', user?.id, period],
    queryFn: async () => {
      if (!user) return null;

      const startDate = format(dateRange.start, 'yyyy-MM-dd');
      const endDate = format(dateRange.end, 'yyyy-MM-dd');

      // Fetch task completions
      const { data: completions } = await supabase
        .from('task_completions')
        .select('completed_date, task_id')
        .eq('user_id', user.id)
        .gte('completed_date', startDate)
        .lte('completed_date', endDate);

      // Fetch total active tasks
      const { data: tasks } = await supabase
        .from('tasks')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_active', true);

      // Fetch expenses
      const { data: expenses } = await supabase
        .from('expenses')
        .select('amount, category, expense_date')
        .eq('user_id', user.id)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate);

      // Fetch moods
      const { data: moods } = await supabase
        .from('moods')
        .select('mood, mood_date')
        .eq('user_id', user.id)
        .gte('mood_date', startDate)
        .lte('mood_date', endDate);

      // Process task completion by day
      const days = eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
      const completionsByDay = days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const count = completions?.filter(c => c.completed_date === dayStr).length || 0;
        return {
          date: format(day, period === 'weekly' ? 'EEE' : 'MMM d'),
          completed: count,
        };
      });

      // Process expenses by category
      const expensesByCategory: Record<string, number> = {};
      expenses?.forEach(e => {
        expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + Number(e.amount);
      });
      const expenseData = Object.entries(expensesByCategory).map(([category, amount]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value: amount,
      }));

      // Process mood trends
      const moodsByDay = days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayMood = moods?.find(m => m.mood_date === dayStr);
        const moodScore = dayMood ? getMoodScore(dayMood.mood as MoodType) : null;
        return {
          date: format(day, period === 'weekly' ? 'EEE' : 'd'),
          mood: moodScore,
          moodName: dayMood?.mood || null,
        };
      });

      // Calculate stats
      const totalTasks = tasks?.length || 0;
      const totalCompletions = completions?.length || 0;
      const totalExpenses = expenses?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;
      const avgMood = moods?.length 
        ? moods.reduce((sum, m) => sum + getMoodScore(m.mood as MoodType), 0) / moods.length 
        : 0;

      // Most common mood
      const moodCounts: Record<string, number> = {};
      moods?.forEach(m => {
        moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
      });
      const mostCommonMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as MoodType | undefined;

      return {
        completionsByDay,
        expenseData,
        moodsByDay,
        stats: {
          totalTasks,
          totalCompletions,
          completionRate: totalTasks > 0 ? Math.round((totalCompletions / (totalTasks * days.length)) * 100) : 0,
          totalExpenses,
          avgMood: Math.round(avgMood * 10) / 10,
          mostCommonMood,
          moodLogged: moods?.length || 0,
        },
      };
    },
    enabled: !!user && open,
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Progress Report
          </DialogTitle>
          <DialogDescription>
            Your {period} summary from {format(dateRange.start, 'MMM d')} to {format(dateRange.end, 'MMM d, yyyy')}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={period} onValueChange={(v) => setPeriod(v as 'weekly' | 'monthly')} className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="weekly">This Week</TabsTrigger>
            <TabsTrigger value="monthly">This Month</TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : reportData ? (
            <div className="space-y-6 mt-4">
              {/* Stats Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard
                  icon={<CheckCircle2 className="h-4 w-4 text-green-500" />}
                  label="Tasks Done"
                  value={reportData.stats.totalCompletions}
                  subtext={`${reportData.stats.completionRate}% rate`}
                />
                <StatCard
                  icon={<Wallet className="h-4 w-4 text-blue-500" />}
                  label="Spent"
                  value={`₹${reportData.stats.totalExpenses.toLocaleString()}`}
                />
                <StatCard
                  icon={<Smile className="h-4 w-4 text-amber-500" />}
                  label="Avg Mood"
                  value={reportData.stats.avgMood.toFixed(1)}
                  subtext={`/5 score`}
                />
                <StatCard
                  icon={<span className="text-lg">{reportData.stats.mostCommonMood ? moodEmojis[reportData.stats.mostCommonMood]?.emoji : '😊'}</span>}
                  label="Top Mood"
                  value={reportData.stats.mostCommonMood ? moodEmojis[reportData.stats.mostCommonMood]?.label : 'N/A'}
                />
              </div>

              {/* Task Completions Chart */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Task Completions</h4>
                <div className="h-48 bg-muted/30 rounded-lg p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportData.completionsByDay}>
                      <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }} 
                      />
                      <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Expenses by Category */}
              {reportData.expenseData.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium">Expenses by Category</h4>
                  <div className="h-48 bg-muted/30 rounded-lg p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={reportData.expenseData}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={70}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {reportData.expenseData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Amount']}
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '8px',
                          }} 
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Mood Trend */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Mood Trend</h4>
                <div className="h-48 bg-muted/30 rounded-lg p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={reportData.moodsByDay.filter(d => d.mood !== null)}>
                      <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={[1, 5]} fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        formatter={(value: number, name, props) => [
                          `${value} - ${props.payload.moodName}`,
                          'Mood Score'
                        ]}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="mood" 
                        stroke="hsl(var(--accent))" 
                        strokeWidth={2}
                        dot={{ fill: 'hsl(var(--accent))' }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : null}
        </Tabs>

        <div className="flex justify-end mt-4">
          <Button onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const StatCard = ({ 
  icon, 
  label, 
  value, 
  subtext 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string | number; 
  subtext?: string;
}) => (
  <div className="p-3 rounded-lg bg-muted/30 space-y-1">
    <div className="flex items-center gap-1.5 text-muted-foreground">
      {icon}
      <span className="text-xs">{label}</span>
    </div>
    <p className="text-lg font-bold">{value}</p>
    {subtext && <p className="text-xs text-muted-foreground">{subtext}</p>}
  </div>
);

// Map moods to a 1-5 score for charting
const getMoodScore = (mood: MoodType): number => {
  const scores: Record<MoodType, number> = {
    happy: 5,
    energetic: 5,
    motivated: 5,
    grateful: 4,
    peaceful: 4,
    calm: 4,
    tired: 2,
    anxious: 2,
    frustrated: 2,
    sad: 1,
  };
  return scores[mood] || 3;
};
