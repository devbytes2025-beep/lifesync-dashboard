import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Link } from '@/lib/router-compat';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardData } from '@/hooks/useDashboardData';
import { PageTransition, staggerContainer, staggerItem } from '@/components/ui/PageTransition';
import { 
  CheckCircle, ListTodo, DollarSign, TrendingUp, Flame, 
  Target, Calendar, BookOpen, Trophy, ArrowRight, Zap, BarChart3
} from 'lucide-react';
import { moodEmojis } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { XPProgressCard } from '@/components/gamification/XPProgressCard';
import { BadgesDisplay } from '@/components/gamification/BadgesDisplay';
import { SeasonLeaderboard } from '@/components/gamification/SeasonLeaderboard';
import { AffirmationCard } from '@/components/gamification/AffirmationCard';
import { BrokenStreaksSection } from '@/components/dashboard/BrokenStreaksSection';
import { ProgressReportModal } from '@/components/reports/ProgressReportModal';
import { WeeklyDigestModal } from '@/components/dashboard/WeeklyDigestModal';

export const Dashboard = () => {
  const [showProgressReport, setShowProgressReport] = useState(false);
  const [showWeeklyDigest, setShowWeeklyDigest] = useState(false);
  const { profile } = useAuth();
  const { tasks, todos, expenses, mood, challenges, diary, isLoading } = useDashboardData();
  const now = new Date();
  const hour = now.getHours();
  
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  // Format time in 12-hour format
  const formatTime12Hour = (date: Date) => {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    return { time: `${hours}:${minutesStr}`, ampm };
  };

  const { time, ampm } = formatTime12Hour(now);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, type: 'spring' }}
          className="gradient-bg rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 text-white relative overflow-hidden"
        >
          {/* Animated background elements */}
          <motion.div 
            className="absolute inset-0 opacity-20"
            animate={{ 
              backgroundPosition: ['0% 0%', '100% 100%'],
            }}
            transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse' }}
            style={{
              backgroundImage: 'radial-gradient(circle at center, white 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 relative z-10">
            <div className="min-w-0">
              <motion.p 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-white/70 text-xs sm:text-sm"
              >
                {format(now, 'EEEE, MMMM d, yyyy')}
              </motion.p>
              <motion.h1 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1 truncate"
              >
                {greeting}, {profile?.username || 'Friend'}! ✨
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="text-white/80 mt-1 sm:mt-2 flex items-center gap-2 text-sm"
              >
                {mood.todayMood ? (
                  <>
                    <motion.span 
                      className="text-lg sm:text-xl"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {moodEmojis[mood.todayMood]?.emoji || '😊'}
                    </motion.span>
                    <span className="truncate">Feeling {moodEmojis[mood.todayMood]?.label || 'good'} today</span>
                  </>
                ) : (
                  <>
                    <motion.span 
                      className="w-2 h-2 bg-green-400 rounded-full"
                      animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                    Active Session
                  </>
                )}
              </motion.p>
            </div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, type: 'spring' }}
              className="text-left sm:text-right flex-shrink-0"
            >
              <p className="text-2xl sm:text-3xl lg:text-4xl font-bold">{time}</p>
              <p className="text-white/70 text-xs sm:text-sm">{ampm}</p>
            </motion.div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div 
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={staggerItem}>
            <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 group hover:shadow-xl transition-all duration-300">
              <motion.div 
                className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <CheckCircle className="h-4 w-4 sm:h-6 sm:w-6 text-primary" />
              </motion.div>
              <div className="min-w-0">
                {isLoading ? (
                  <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                ) : (
                  <motion.p 
                    className="text-lg sm:text-2xl font-bold"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', delay: 0.2 }}
                  >
                    {tasks.completed}
                  </motion.p>
                )}
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Tasks Today</p>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div variants={staggerItem}>
            <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 group hover:shadow-xl transition-all duration-300">
              <motion.div 
                className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-accent/10 flex-shrink-0"
                whileHover={{ scale: 1.1, rotate: -5 }}
              >
                <ListTodo className="h-4 w-4 sm:h-6 sm:w-6 text-accent" />
              </motion.div>
              <div className="min-w-0">
                {isLoading ? (
                  <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                ) : (
                  <motion.p 
                    className="text-lg sm:text-2xl font-bold"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', delay: 0.3 }}
                  >
                    {todos.pending}
                  </motion.p>
                )}
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Pending Todos</p>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div variants={staggerItem}>
            <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 group hover:shadow-xl transition-all duration-300">
              <motion.div 
                className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-green-500/10 flex-shrink-0"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <DollarSign className="h-4 w-4 sm:h-6 sm:w-6 text-green-500" />
              </motion.div>
              <div className="min-w-0">
                {isLoading ? (
                  <Skeleton className="h-6 sm:h-8 w-12 sm:w-20" />
                ) : (
                  <motion.p 
                    className="text-base sm:text-2xl font-bold truncate"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', delay: 0.4 }}
                  >
                    {formatCurrency(expenses.monthlyTotal)}
                  </motion.p>
                )}
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Monthly Exp</p>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div variants={staggerItem}>
            <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 group hover:shadow-xl transition-all duration-300">
              <motion.div 
                className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-orange-500/10 flex-shrink-0"
                whileHover={{ scale: 1.1, rotate: -5 }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Flame className="h-4 w-4 sm:h-6 sm:w-6 text-orange-500" />
              </motion.div>
              <div className="min-w-0">
                {isLoading ? (
                  <Skeleton className="h-6 sm:h-8 w-8 sm:w-12" />
                ) : (
                  <motion.p 
                    className="text-lg sm:text-2xl font-bold"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', delay: 0.5 }}
                  >
                    {mood.streak}
                  </motion.p>
                )}
                <p className="text-xs sm:text-sm text-muted-foreground truncate">Day Streak</p>
              </div>
            </GlassCard>
          </motion.div>
        </motion.div>

        {/* Gamification Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <XPProgressCard />
          <AffirmationCard />
          <SeasonLeaderboard />
        </div>

        {/* Active Challenges Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Trophy className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
                </motion.div>
                Active Challenges
              </h3>
              <Link to="/challenges">
                <motion.div whileHover={{ scale: 1.05, x: 5 }} whileTap={{ scale: 0.95 }}>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs sm:text-sm h-7 sm:h-8 px-2 sm:px-3">
                    View All <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4" />
                  </Button>
                </motion.div>
              </Link>
            </div>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 sm:h-16 w-full" />
                <Skeleton className="h-14 sm:h-16 w-full" />
              </div>
            ) : challenges.active.length > 0 ? (
              <div className="space-y-2 sm:space-y-3">
                {challenges.active.slice(0, 2).map((challenge, index) => (
                  <motion.div 
                    key={challenge.id} 
                    className="p-2 sm:p-3 rounded-lg bg-muted/50"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <span className="font-medium text-sm truncate">{challenge.name}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {challenge.duration.replace('_', ' ')}
                      </span>
                    </div>
                    <Progress value={challenge.progress || 0} className="h-1.5 sm:h-2" />
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-xs sm:text-sm text-center py-3 sm:py-4">
                No active challenges. Start one to push yourself!
              </p>
            )}
          </GlassCard>
        </motion.div>

        {/* Quick Actions Grid */}
        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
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
                    <motion.div 
                      key={i} 
                      className="flex justify-between items-center text-xs sm:text-sm"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <span className="text-muted-foreground truncate mr-2">{task.name}</span>
                      <span className="font-medium text-orange-500 flex-shrink-0">🔥 {task.streak_count}</span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs sm:text-sm">No active streaks yet. Start a task!</p>
              )}
            </GlassCard>
          </motion.div>

          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
              <h3 className="font-semibold mb-2 sm:mb-3 flex items-center gap-2 text-sm sm:text-base">
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                Best Streak
              </h3>
              {isLoading ? (
                <Skeleton className="h-10 sm:h-12 w-16 sm:w-20" />
              ) : (
                <motion.div 
                  className="flex items-baseline gap-2"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.3 }}
                >
                  <span className="text-2xl sm:text-4xl font-bold text-primary">{tasks.bestStreak}</span>
                  <span className="text-muted-foreground text-xs sm:text-sm">days</span>
                </motion.div>
              )}
            </GlassCard>
          </motion.div>

          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 sm:col-span-2 lg:col-span-1 hover:shadow-xl transition-all duration-300">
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
                    <motion.div 
                      key={i} 
                      className="flex justify-between items-center text-xs sm:text-sm"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <span className="text-muted-foreground capitalize truncate mr-2">{item.category.replace('_', ' ')}</span>
                      <span className="font-medium text-green-500 flex-shrink-0">{formatCurrency(item.amount)}</span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs sm:text-sm">No expenses recorded this month.</p>
              )}
            </GlassCard>
          </motion.div>
        </motion.div>

        {/* Additional Sections */}
        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
          variants={staggerContainer}
          initial="hidden"
          animate="show"
        >
          {/* Upcoming Todos */}
          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
                  <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                  Upcoming Todos
                </h3>
                <Link to="/todos">
                  <motion.div whileHover={{ scale: 1.05, x: 3 }} whileTap={{ scale: 0.95 }}>
                    <Button variant="ghost" size="sm" className="gap-1 text-xs h-6 sm:h-7 px-2">
                      View <ArrowRight className="h-3 w-3" />
                    </Button>
                  </motion.div>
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
                    <motion.div 
                      key={i} 
                      className="flex items-center gap-2 text-xs sm:text-sm"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <motion.div 
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full flex-shrink-0 ${
                          new Date(todo.due_date) <= new Date() ? 'bg-red-500' : 'bg-blue-500'
                        }`}
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
                      />
                      <span className="text-muted-foreground truncate flex-1">{todo.text}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {format(new Date(todo.due_date), 'MMM d')}
                      </span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs sm:text-sm">All caught up! No pending todos.</p>
              )}
            </GlassCard>
          </motion.div>

          {/* Recent Diary */}
          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <h3 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
                  <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
                  Recent Diary
                </h3>
                <Link to="/diary">
                  <motion.div whileHover={{ scale: 1.05, x: 3 }} whileTap={{ scale: 0.95 }}>
                    <Button variant="ghost" size="sm" className="gap-1 text-xs h-6 sm:h-7 px-2">
                      View <ArrowRight className="h-3 w-3" />
                    </Button>
                  </motion.div>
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
                    <motion.div 
                      key={i} 
                      className="flex items-center gap-2 text-xs sm:text-sm"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <span className="text-base sm:text-lg flex-shrink-0">{entry.emoji || '📝'}</span>
                      <span className="text-muted-foreground truncate flex-1">{entry.subject}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {format(new Date(entry.entry_date), 'MMM d')}
                      </span>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs sm:text-sm">No diary entries yet. Start writing!</p>
              )}
            </GlassCard>
          </motion.div>

          {/* Challenge Stats */}
          <motion.div variants={staggerItem}>
            <GlassCard className="p-3 sm:p-4 sm:col-span-2 lg:col-span-1 hover:shadow-xl transition-all duration-300">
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
                  {[
                    { label: 'Active', value: challenges.active.length, color: 'text-primary' },
                    { label: 'Completed', value: challenges.completed, color: 'text-green-500' },
                    { label: 'Success Rate', value: `${challenges.successRate}%`, color: 'text-yellow-500' },
                  ].map((stat, i) => (
                    <motion.div 
                      key={stat.label}
                      className="flex justify-between items-center text-xs sm:text-sm"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <span className="text-muted-foreground">{stat.label}</span>
                      <span className={`font-medium ${stat.color}`}>{stat.value}</span>
                    </motion.div>
                  ))}
                </div>
              )}
            </GlassCard>
          </motion.div>
        </motion.div>

        {/* Broken Streaks Section */}
        <BrokenStreaksSection />

        {/* Progress Report Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <GlassCard className="p-4 hover:shadow-xl transition-all duration-300">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <BarChart3 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">Progress Report</h3>
                  <p className="text-xs text-muted-foreground">View weekly/monthly summary of your progress</p>
                </div>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button onClick={() => setShowWeeklyDigest(true)} variant="outline" className="gap-2 flex-1 sm:flex-none">
                  <Zap className="h-4 w-4" />
                  Weekly Digest
                </Button>
                <Button onClick={() => setShowProgressReport(true)} className="gap-2 flex-1 sm:flex-none">
                  <TrendingUp className="h-4 w-4" />
                  View Report
                </Button>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Badges Section */}
        <BadgesDisplay maxDisplay={12} />

        {/* Modals */}
        <ProgressReportModal 
          open={showProgressReport} 
          onClose={() => setShowProgressReport(false)} 
        />
        <WeeklyDigestModal
          open={showWeeklyDigest}
          onClose={() => setShowWeeklyDigest(false)}
        />
      </div>
    </PageTransition>
  );
};

export default Dashboard;
