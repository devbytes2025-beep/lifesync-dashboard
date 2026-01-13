import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardData } from '@/hooks/useDashboardData';
import { 
  CheckCircle, ListTodo, DollarSign, TrendingUp, Flame, Quote, 
  Target, Calendar, BookOpen, Trophy, ArrowRight
} from 'lucide-react';
import { moodEmojis } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const motivationalQuotes = [
  "The secret of getting ahead is getting started.",
  "Small daily improvements lead to stunning results.",
  "Your only limit is you.",
  "Dream big, start small, act now.",
  "Progress, not perfection.",
];

export const Dashboard = () => {
  const { profile } = useAuth();
  const { tasks, todos, expenses, mood, challenges, diary, isLoading } = useDashboardData();
  const now = new Date();
  const hour = now.getHours();
  
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="gradient-bg rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 text-white"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-white/70 text-xs sm:text-sm">{format(now, 'EEEE, MMMM d, yyyy')}</p>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1 truncate">
              {greeting}, {profile?.username || 'Friend'}! ✨
            </h1>
            <p className="text-white/80 mt-1 sm:mt-2 flex items-center gap-2 text-sm">
              {mood.todayMood ? (
                <>
                  <span className="text-lg sm:text-xl">{moodEmojis[mood.todayMood]?.emoji || '😊'}</span>
                  <span className="truncate">Feeling {moodEmojis[mood.todayMood]?.label || 'good'} today</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  Active Session
                </>
              )}
            </p>
          </div>
          <div className="text-left sm:text-right flex-shrink-0">
            <p className="text-2xl sm:text-3xl lg:text-4xl font-bold">{format(now, 'HH:mm')}</p>
            <p className="text-white/70 text-xs sm:text-sm">{format(now, 'a')}</p>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0">
            <CheckCircle className="h-4 w-4 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div className="min-w-0">
            {isLoading ? (
              <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
            ) : (
              <p className="text-lg sm:text-2xl font-bold">{tasks.completed}</p>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Tasks Today</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-accent/10 flex-shrink-0">
            <ListTodo className="h-4 w-4 sm:h-6 sm:w-6 text-accent" />
          </div>
          <div className="min-w-0">
            {isLoading ? (
              <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
            ) : (
              <p className="text-lg sm:text-2xl font-bold">{todos.pending}</p>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Pending Todos</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-green-500/10 flex-shrink-0">
            <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-green-500" />
          </div>
          <div className="min-w-0">
            {isLoading ? (
              <Skeleton className="h-6 sm:h-8 w-12 sm:w-20" />
            ) : (
              <p className="text-base sm:text-2xl font-bold truncate">{formatCurrency(expenses.monthlyTotal)}</p>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Monthly Exp</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-orange-500/10 flex-shrink-0">
            <Flame className="h-4 w-4 sm:h-6 sm:w-6 text-orange-500" />
          </div>
          <div className="min-w-0">
            {isLoading ? (
              <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
            ) : (
              <p className="text-lg sm:text-2xl font-bold">{mood.streak}</p>
            )}
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Day Streak</p>
          </div>
        </GlassCard>
      </div>

      {/* Motivational Quote */}
      <GlassCard className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4">
        <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl gradient-bg flex-shrink-0">
          <Quote className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold mb-1 text-sm sm:text-base">Daily Motivation</h3>
          <p className="text-muted-foreground italic text-xs sm:text-sm">"{randomQuote}"</p>
        </div>
      </GlassCard>

      {/* Active Challenges Section */}
      <GlassCard className="p-3 sm:p-4">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
            <Trophy className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
            Active Challenges
          </h3>
          <Link to="/challenges">
            <Button variant="ghost" size="sm" className="gap-1 text-xs sm:text-sm h-7 sm:h-8 px-2 sm:px-3">
              View All <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
            </Button>
          </Link>
        </div>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 sm:h-16 w-full" />
            <Skeleton className="h-14 sm:h-16 w-full" />
          </div>
        ) : challenges.active.length > 0 ? (
          <div className="space-y-2 sm:space-y-3">
            {challenges.active.slice(0, 2).map((challenge) => (
              <div key={challenge.id} className="p-2 sm:p-3 rounded-lg bg-muted/50">
                <div className="flex items-center justify-between mb-2 gap-2">
                  <span className="font-medium text-sm truncate">{challenge.name}</span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {challenge.duration.replace('_', ' ')}
                  </span>
                </div>
                <Progress value={challenge.progress || 0} className="h-1.5 sm:h-2" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs sm:text-sm text-center py-3 sm:py-4">
            No active challenges. Start one to push yourself!
          </p>
        )}
      </GlassCard>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <GlassCard className="p-3 sm:p-4">
          <h3 className="font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
            <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
            Top Streaks
          </h3>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : tasks.topStreaks.length > 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              {tasks.topStreaks.slice(0, 3).map((task, i) => (
                <div key={i} className="flex justify-between items-center text-xs sm:text-sm">
                  <span className="text-muted-foreground truncate mr-2">{task.name}</span>
                  <span className="font-medium text-orange-500 flex-shrink-0">🔥 {task.streak_count}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs sm:text-sm">No active streaks yet. Start a task!</p>
          )}
        </GlassCard>

        <GlassCard className="p-3 sm:p-4">
          <h3 className="font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
            <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Best Streak
          </h3>
          {isLoading ? (
            <Skeleton className="h-10 sm:h-12 w-16 sm:w-20" />
          ) : (
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-4xl font-bold text-primary">{tasks.bestStreak}</span>
              <span className="text-muted-foreground text-xs sm:text-sm">days</span>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-3 sm:p-4 sm:col-span-2 lg:col-span-1">
          <h3 className="font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
            <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
            Expense Summary
          </h3>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : expenses.byCategory.length > 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              {expenses.byCategory.slice(0, 3).map((item, i) => (
                <div key={i} className="flex justify-between items-center text-xs sm:text-sm">
                  <span className="text-muted-foreground capitalize truncate mr-2">{item.category.replace('_', ' ')}</span>
                  <span className="font-medium text-green-500 flex-shrink-0">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs sm:text-sm">No expenses recorded this month.</p>
          )}
        </GlassCard>
      </div>

      {/* Additional Sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {/* Upcoming Todos */}
        <GlassCard className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
              <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
              Upcoming Todos
            </h3>
            <Link to="/todos">
              <Button variant="ghost" size="sm" className="gap-1 text-xs h-6 sm:h-7 px-2">
                View <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : todos.upcoming.length > 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              {todos.upcoming.slice(0, 3).map((todo, i) => (
                <div key={i} className="flex items-center gap-2 text-xs sm:text-sm">
                  <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full flex-shrink-0 ${
                    new Date(todo.due_date) <= new Date() ? 'bg-red-500' : 'bg-blue-500'
                  }`} />
                  <span className="text-muted-foreground truncate flex-1">{todo.text}</span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {format(new Date(todo.due_date), 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs sm:text-sm">All caught up! No pending todos.</p>
          )}
        </GlassCard>

        {/* Recent Diary */}
        <GlassCard className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
              <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
              Recent Diary
            </h3>
            <Link to="/diary">
              <Button variant="ghost" size="sm" className="gap-1 text-xs h-6 sm:h-7 px-2">
                View <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </div>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : diary.recent.length > 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              {diary.recent.slice(0, 3).map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-xs sm:text-sm">
                  <span className="text-base sm:text-lg flex-shrink-0">{entry.emoji || '📝'}</span>
                  <span className="text-muted-foreground truncate flex-1">{entry.subject}</span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {format(new Date(entry.entry_date), 'MMM d')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs sm:text-sm">No diary entries yet. Start writing!</p>
          )}
        </GlassCard>

        {/* Challenge Stats */}
        <GlassCard className="p-3 sm:p-4 sm:col-span-2 lg:col-span-1">
          <h3 className="font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
            <Target className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
            Challenge Stats
          </h3>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="text-muted-foreground">Active</span>
                <span className="font-medium text-primary">{challenges.active.length}</span>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="text-muted-foreground">Completed</span>
                <span className="font-medium text-green-500">{challenges.completed}</span>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="text-muted-foreground">Success Rate</span>
                <span className="font-medium text-yellow-500">{challenges.successRate}%</span>
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default Dashboard;