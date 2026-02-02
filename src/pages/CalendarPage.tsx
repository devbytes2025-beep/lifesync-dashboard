import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addMonths, subMonths } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MonthEventsSummary } from '@/components/calendar/MonthEventsSummary';
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, Minus } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { moodEmojis, MoodType } from '@/types';

type TaskCompletionRow = Database['public']['Tables']['task_completions']['Row'];
type TaskRow = Database['public']['Tables']['tasks']['Row'];
type MoodRow = Database['public']['Tables']['moods']['Row'];
type TodoRow = Database['public']['Tables']['todos']['Row'];
type ChallengeRow = Database['public']['Tables']['challenges']['Row'];
type DiaryEntryRow = Database['public']['Tables']['diary_entries']['Row'];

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

  const { data: todos = [] } = useQuery({
    queryKey: ['todos', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .gte('due_date', format(monthStart, 'yyyy-MM-dd'))
        .lte('due_date', format(monthEnd, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as TodoRow[];
    },
    enabled: !!user,
  });

  const { data: challenges = [] } = useQuery({
    queryKey: ['challenges-calendar', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('challenges')
        .select('*');
      if (error) throw error;
      return data as ChallengeRow[];
    },
    enabled: !!user,
  });

  const { data: diaryEntries = [] } = useQuery({
    queryKey: ['diary-calendar', format(currentMonth, 'yyyy-MM')],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('diary_entries')
        .select('*')
        .gte('entry_date', format(monthStart, 'yyyy-MM-dd'))
        .lte('entry_date', format(monthEnd, 'yyyy-MM-dd'));
      if (error) throw error;
      return data as DiaryEntryRow[];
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

  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const weekDaysFull = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const startDayOfWeek = monthStart.getDay();
  const selectedDetails = getSelectedDayDetails();

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Calendar</h1>
        <p className="text-sm sm:text-base text-muted-foreground">Track your daily progress</p>
      </div>

      {/* Calendar */}
      <GlassCard className="p-3 sm:p-4">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="h-8 w-8 sm:h-10 sm:w-10">
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <h2 className="text-base sm:text-xl font-semibold">{format(currentMonth, 'MMMM yyyy')}</h2>
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="h-8 w-8 sm:h-10 sm:w-10">
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </div>

        {/* Week days header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day, i) => (
            <div key={day + i} className="text-center text-xs font-medium text-muted-foreground py-1 sm:py-2">
              <span className="sm:hidden">{day}</span>
              <span className="hidden sm:inline">{weekDaysFull[i]}</span>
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
            const { status, mood } = getDayStatus(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            
            return (
              <motion.button
                key={day.toISOString()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDate(day)}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all p-0.5 sm:p-1 ${
                  isToday(day) ? 'ring-2 ring-primary' : ''
                } ${isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'} ${
                  status === 'complete' ? 'bg-green-500/20' : 
                  status === 'partial' ? 'bg-yellow-500/20' : 
                  status === 'missed' ? 'bg-red-500/20' : ''
                }`}
              >
                <span className="text-xs sm:text-sm font-medium">{format(day, 'd')}</span>
                {mood && (
                  <span className="text-[10px] sm:text-xs">{moodEmojis[mood.mood as MoodType]?.emoji}</span>
                )}
                {tasks.length > 0 && (
                  <div className="flex gap-0.5">
                    {status === 'complete' && <CheckCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-green-500" />}
                    {status === 'partial' && <Minus className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-yellow-500" />}
                    {status === 'missed' && <XCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-red-500" />}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 sm:gap-6 mt-4 sm:mt-6 justify-center text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-green-500/20" />
            <span>Complete</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-yellow-500/20" />
            <span>Partial</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="w-3 h-3 sm:w-4 sm:h-4 rounded bg-red-500/20" />
            <span>Missed</span>
          </div>
        </div>
      </GlassCard>

      {/* Month Events Summary */}
      <MonthEventsSummary
        todos={todos}
        challenges={challenges}
        diaryEntries={diaryEntries}
        moods={moods}
        monthLabel={format(currentMonth, 'MMMM yyyy')}
      />

      {/* Day Details Modal */}
      <Dialog open={!!selectedDate} onOpenChange={() => setSelectedDate(null)}>
        <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[80vh] overflow-y-auto">
          {selectedDate && (
            <>
              <DialogHeader>
                <DialogTitle className="text-sm sm:text-base">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {selectedDetails.mood && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <span className="text-2xl sm:text-3xl">{moodEmojis[selectedDetails.mood.mood as MoodType]?.emoji}</span>
                    <div>
                      <p className="font-medium text-sm sm:text-base">Mood</p>
                      <p className="text-xs sm:text-sm text-muted-foreground capitalize">{selectedDetails.mood.mood}</p>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-medium mb-2 text-sm sm:text-base">Tasks ({selectedDetails.tasks.filter(t => t.completed).length}/{selectedDetails.tasks.length})</h4>
                  {selectedDetails.tasks.length === 0 ? (
                    <p className="text-xs sm:text-sm text-muted-foreground">No tasks for this day</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedDetails.tasks.map(task => (
                        <div key={task.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                          {task.completed ? (
                            <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 flex-shrink-0" />
                          ) : (
                            <XCircle className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${task.completed ? '' : 'text-muted-foreground'} truncate`}>{task.name}</p>
                            {task.completion && (
                              <p className="text-xs text-muted-foreground truncate">{task.completion.remarks}</p>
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