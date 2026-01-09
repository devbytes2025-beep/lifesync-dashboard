import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, subDays, addMonths, subMonths } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, Minus } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { moodEmojis, MoodType } from '@/types';

type TaskCompletionRow = Database['public']['Tables']['task_completions']['Row'];
type TaskRow = Database['public']['Tables']['tasks']['Row'];
type MoodRow = Database['public']['Tables']['moods']['Row'];

export const CalendarPage = () => {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const { data: completions = [] } = useQuery({
    queryKey: ['task_completions', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_completions')
        .select('*')
        .gte('completed_date', format(monthStart, 'yyyy-MM-dd'))
        .lte('completed_date', format(monthEnd, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as TaskCompletionRow[];
    },
    enabled: !!user,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tasks').select('*').eq('is_active', true);
      if (error) throw error;
      return data as TaskRow[];
    },
    enabled: !!user,
  });

  const { data: moods = [] } = useQuery({
    queryKey: ['moods', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('moods')
        .select('*')
        .gte('mood_date', format(monthStart, 'yyyy-MM-dd'))
        .lte('mood_date', format(monthEnd, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as MoodRow[];
    },
    enabled: !!user,
  });

  const getDayStatus = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayCompletions = completions.filter(c => c.completed_date === dateStr);
    const dayMood = moods.find(m => m.mood_date === dateStr);
    
    const completedCount = dayCompletions.length;
    const totalTasks = tasks.length;
    
    let status: 'complete' | 'partial' | 'missed' | 'none' = 'none';
    if (totalTasks > 0 && date <= new Date()) {
      if (completedCount === totalTasks) status = 'complete';
      else if (completedCount > 0) status = 'partial';
      else if (date < new Date() && !isToday(date)) status = 'missed';
    }

    return { completedCount, totalTasks, status, mood: dayMood };
  };

  const getSelectedDayDetails = () => {
    if (!selectedDate) return { completions: [], mood: null, tasks: [] };
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const dayCompletions = completions.filter(c => c.completed_date === dateStr);
    const dayMood = moods.find(m => m.mood_date === dateStr);
    
    const completedTaskIds = dayCompletions.map(c => c.task_id);
    const dayTasks = tasks.map(task => ({
      ...task,
      completed: completedTaskIds.includes(task.id),
      completion: dayCompletions.find(c => c.task_id === task.id),
    }));

    return { completions: dayCompletions, mood: dayMood, tasks: dayTasks };
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const startDayOfWeek = monthStart.getDay();
  const selectedDetails = getSelectedDayDetails();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Calendar</h1>
        <p className="text-muted-foreground">Track your daily progress</p>
      </div>

      {/* Calendar */}
      <GlassCard>
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-xl font-semibold">{format(currentMonth, 'MMMM yyyy')}</h2>
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        {/* Week days header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map(day => (
            <div key={day} className="text-center text-sm font-medium text-muted-foreground py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for start of month */}
          {Array.from({ length: startDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}
          
          {/* Days */}
          {days.map(day => {
            const { status, mood, completedCount, totalTasks } = getDayStatus(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            
            return (
              <motion.button
                key={day.toISOString()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDate(day)}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-1 transition-all ${
                  isToday(day) ? 'ring-2 ring-primary' : ''
                } ${isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'} ${
                  status === 'complete' ? 'bg-green-500/20' : 
                  status === 'partial' ? 'bg-yellow-500/20' : 
                  status === 'missed' ? 'bg-red-500/20' : ''
                }`}
              >
                <span className="text-sm font-medium">{format(day, 'd')}</span>
                {mood && (
                  <span className="text-xs">{moodEmojis[mood.mood as MoodType]?.emoji}</span>
                )}
                {totalTasks > 0 && (
                  <div className="flex gap-0.5">
                    {status === 'complete' && <CheckCircle className="h-3 w-3 text-green-500" />}
                    {status === 'partial' && <Minus className="h-3 w-3 text-yellow-500" />}
                    {status === 'missed' && <XCircle className="h-3 w-3 text-red-500" />}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex gap-6 mt-6 justify-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-green-500/20" />
            <span>All Complete</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-yellow-500/20" />
            <span>Partial</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-red-500/20" />
            <span>Missed</span>
          </div>
        </div>
      </GlassCard>

      {/* Day Details Modal */}
      <Dialog open={!!selectedDate} onOpenChange={() => setSelectedDate(null)}>
        <DialogContent className="glass-card border-white/20">
          {selectedDate && (
            <>
              <DialogHeader>
                <DialogTitle>{format(selectedDate, 'EEEE, MMMM d, yyyy')}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {selectedDetails.mood && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <span className="text-3xl">{moodEmojis[selectedDetails.mood.mood as MoodType]?.emoji}</span>
                    <div>
                      <p className="font-medium">Mood</p>
                      <p className="text-sm text-muted-foreground capitalize">{selectedDetails.mood.mood}</p>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-medium mb-2">Tasks ({selectedDetails.tasks.filter(t => t.completed).length}/{selectedDetails.tasks.length})</h4>
                  {selectedDetails.tasks.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No tasks for this day</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedDetails.tasks.map(task => (
                        <div key={task.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                          {task.completed ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : (
                            <XCircle className="h-5 w-5 text-muted-foreground" />
                          )}
                          <div className="flex-1">
                            <p className={task.completed ? '' : 'text-muted-foreground'}>{task.name}</p>
                            {task.completion && (
                              <p className="text-xs text-muted-foreground">{task.completion.remarks}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CalendarPage;
