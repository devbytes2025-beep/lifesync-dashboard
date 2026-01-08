import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAuth } from '@/hooks/useAuth';
import { CheckCircle, ListTodo, DollarSign, TrendingUp, Flame, Quote } from 'lucide-react';

const motivationalQuotes = [
  "The secret of getting ahead is getting started.",
  "Small daily improvements lead to stunning results.",
  "Your only limit is you.",
  "Dream big, start small, act now.",
  "Progress, not perfection.",
];

export const Dashboard = () => {
  const { profile } = useAuth();
  const now = new Date();
  const hour = now.getHours();
  
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-bg rounded-2xl p-8 text-white"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-white/70 text-sm">{format(now, 'EEEE, MMMM d, yyyy')}</p>
            <h1 className="text-3xl font-bold mt-1">
              {greeting}, {profile?.username || 'Friend'}! ✨
            </h1>
            <p className="text-white/80 mt-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Active Session
            </p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold">{format(now, 'HH:mm')}</p>
            <p className="text-white/70 text-sm">{format(now, 'a')}</p>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <CheckCircle className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">0</p>
            <p className="text-sm text-muted-foreground">Tasks Completed</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-accent/10">
            <ListTodo className="h-6 w-6 text-accent" />
          </div>
          <div>
            <p className="text-2xl font-bold">0</p>
            <p className="text-sm text-muted-foreground">Pending Todos</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10">
            <DollarSign className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">₹0</p>
            <p className="text-sm text-muted-foreground">Monthly Expenses</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-orange-500/10">
            <Flame className="h-6 w-6 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">0</p>
            <p className="text-sm text-muted-foreground">Day Streak</p>
          </div>
        </GlassCard>
      </div>

      {/* Motivational Quote */}
      <GlassCard className="flex items-start gap-4">
        <div className="p-3 rounded-xl gradient-bg">
          <Quote className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="font-semibold mb-1">Daily Motivation</h3>
          <p className="text-muted-foreground italic">"{randomQuote}"</p>
        </div>
      </GlassCard>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <GlassCard>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Flame className="h-5 w-5 text-orange-500" />
            Top Streaks
          </h3>
          <p className="text-muted-foreground text-sm">No active streaks yet. Start a task!</p>
        </GlassCard>

        <GlassCard>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Weekly Progress
          </h3>
          <p className="text-muted-foreground text-sm">Complete tasks to see your progress.</p>
        </GlassCard>

        <GlassCard>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Expense Summary
          </h3>
          <p className="text-muted-foreground text-sm">No expenses recorded this month.</p>
        </GlassCard>
      </div>
    </div>
  );
};

export default Dashboard;
