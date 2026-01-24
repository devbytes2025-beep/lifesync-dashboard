import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Bell,
  Trophy,
  Flame,
  CheckCircle2,
  Calendar,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format, isToday, isYesterday, parseISO } from 'date-fns';

interface Notification {
  id: string;
  type: 'achievement' | 'streak' | 'reminder' | 'milestone';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  icon: typeof Trophy;
}

export const NotificationCenter = () => {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Fetch recent achievements and activities
  const { data: recentData } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const [badgesResult, tasksResult, challengesResult] = await Promise.all([
        supabase
          .from('user_badges')
          .select('*, badges(*)')
          .eq('user_id', user.id)
          .order('earned_at', { ascending: false })
          .limit(5),
        supabase
          .from('task_completions')
          .select('*, tasks(*)')
          .eq('user_id', user.id)
          .order('completed_date', { ascending: false })
          .limit(5),
        supabase
          .from('challenges')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'completed')
          .order('updated_at', { ascending: false })
          .limit(3),
      ]);

      return {
        badges: badgesResult.data || [],
        completions: tasksResult.data || [],
        challenges: challengesResult.data || [],
      };
    },
    enabled: !!user,
  });

  // Generate notifications from fetched data
  useEffect(() => {
    if (!recentData) return;

    const newNotifications: Notification[] = [];

    // Add badge notifications
    recentData.badges.forEach((ub: any) => {
      if (ub.badges) {
        newNotifications.push({
          id: `badge-${ub.id}`,
          type: 'achievement',
          title: 'Badge Earned!',
          message: `You earned the "${ub.badges.name}" badge!`,
          timestamp: new Date(ub.earned_at),
          read: false,
          icon: Trophy,
        });
      }
    });

    // Add task completion notifications (streaks)
    recentData.completions.forEach((tc: any) => {
      if (tc.tasks && (tc.tasks.streak_count || 0) > 0 && (tc.tasks.streak_count || 0) % 7 === 0) {
        newNotifications.push({
          id: `streak-${tc.id}`,
          type: 'streak',
          title: 'Streak Milestone!',
          message: `${tc.tasks.streak_count} day streak on "${tc.tasks.name}"!`,
          timestamp: new Date(tc.completed_date),
          read: false,
          icon: Flame,
        });
      }
    });

    // Add challenge completion notifications
    recentData.challenges.forEach((ch: any) => {
      newNotifications.push({
        id: `challenge-${ch.id}`,
        type: 'milestone',
        title: 'Challenge Completed!',
        message: `You completed the "${ch.name}" challenge!`,
        timestamp: new Date(ch.updated_at),
        read: false,
        icon: CheckCircle2,
      });
    });

    // Sort by timestamp
    newNotifications.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    setNotifications(newNotifications.slice(0, 10));
  }, [recentData]);

  const formatTimestamp = (date: Date) => {
    if (isToday(date)) return `Today at ${format(date, 'h:mm a')}`;
    if (isYesterday(date)) return `Yesterday at ${format(date, 'h:mm a')}`;
    return format(date, 'MMM d, h:mm a');
  };

  const getIconColors = (type: Notification['type']) => {
    switch (type) {
      case 'achievement':
        return 'bg-yellow-500/20 text-yellow-500';
      case 'streak':
        return 'bg-orange-500/20 text-orange-500';
      case 'reminder':
        return 'bg-blue-500/20 text-blue-500';
      case 'milestone':
        return 'bg-green-500/20 text-green-500';
      default:
        return 'bg-primary/20 text-primary';
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
        >
          <Bell className="h-5 w-5" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader className="pb-4 border-b">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Notifications
            </SheetTitle>
            {unreadCount > 0 && (
              <Badge variant="secondary">{unreadCount} new</Badge>
            )}
          </div>
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-120px)] mt-4">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Bell className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-medium text-lg mb-1">All caught up!</h3>
              <p className="text-sm text-muted-foreground">
                No new notifications at the moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {notifications.map((notification, index) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-xl border transition-all hover:bg-accent/50 ${
                      !notification.read ? 'bg-primary/5 border-primary/20' : 'bg-background'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${getIconColors(notification.type)}`}>
                        <notification.icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{notification.title}</p>
                        <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatTimestamp(notification.timestamp)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};
