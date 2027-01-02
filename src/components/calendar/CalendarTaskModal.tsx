import { useState } from 'react';
import { format, subDays, isAfter, isBefore, startOfDay, isSameDay, parseISO, isValid } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, XCircle, Lock, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useGamification } from '@/hooks/useGamification';
import { toast } from 'sonner';
import { MoodType, moodEmojis } from '@/types';
import { CinematicCelebration, type CelebrationPayload } from '@/components/gamification/CinematicCelebration';

interface Task {
  id: string;
  name: string;
  start_date: string;
  completed: boolean;
  completion?: {
    remarks: string;
  } | null | undefined;
}

interface CalendarTaskModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: Date | null;
  tasks: Task[];
  mood?: { mood: string } | null | undefined;
}

export const CalendarTaskModal = ({ 
  open, 
  onClose, 
  selectedDate, 
  tasks,
  mood
}: CalendarTaskModalProps) => {
  const { user } = useAuth();
  const { awardTaskXP, checkAndAwardBadges } = useGamification();
  const queryClient = useQueryClient();
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);

  const completeTask = useMutation({
    mutationFn: async ({
      taskId,
      remarks,
      completedDate,
    }: {
      taskId: string;
      remarks: string;
      completedDate: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      if (!completedDate) throw new Error('Missing completion date');

      const { error } = await supabase.from('task_completions').insert({
        task_id: taskId,
        user_id: user.id,
        remarks,
        completed_date: completedDate,
      });
      if (error) throw error;

      // Update streak if marking for today
      const completedDay = parseISO(completedDate);
      if (isValid(completedDay) && isSameDay(completedDay, today)) {
        const { data: taskData } = await supabase
          .from('tasks')
          .select('streak_count, best_streak')
          .eq('id', taskId)
          .single();
        
        if (taskData) {
          const newStreak = (taskData.streak_count || 0) + 1;
          await supabase.from('tasks').update({
            streak_count: newStreak,
            best_streak: Math.max(newStreak, taskData.best_streak || 0),
            last_completed_at: new Date().toISOString(),
          }).eq('id', taskId);
        }
      }
    },
    onSuccess: async (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['task_completions'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setSelectedTaskId(null);
      setRemarks('');
      try {
        const award = await awardTaskXP({
          taskId: variables.taskId,
          completedDate: variables.completedDate,
        });
        setCelebration({
          title: 'Task Marked Done!',
          amount: award?.amount ?? 10,
          base_xp: award?.base_xp,
          streak_bonus: award?.streak_bonus,
          combo_bonus: award?.combo_bonus,
          streak_count: award?.streak_count,
          leveled_up: award?.leveled_up,
          new_level: award?.new_level,
        });
      } catch (e) {
        toast.success('Task marked as complete! 🎉');
      }
      try {
        await checkAndAwardBadges();
      } catch (e) {
        console.log('Badge check failed:', e);
      }
    },
    onError: () => toast.error('Failed to complete task'),
  });

  const today = startOfDay(new Date());
  const threeDaysAgo = subDays(today, 3);
  const selectedDay = selectedDate ? startOfDay(selectedDate) : null;

  // User can only mark tasks for today and previous 3 days
  const canMarkTasks =
    !!selectedDay && !isAfter(selectedDay, today) && !isBefore(selectedDay, threeDaysAgo);

  const isFutureDate = !!selectedDay && isAfter(selectedDay, today);
  const isTooOld = !!selectedDay && isBefore(selectedDay, threeDaysAgo);

  // Filter tasks that existed on the selected date
  const availableTasks = selectedDay
    ? tasks.filter((task) => {
        const taskStart = parseISO(task.start_date);
        // If start_date is unexpectedly invalid, err on the side of showing the task.
        if (!isValid(taskStart)) return true;
        return !isAfter(startOfDay(taskStart), selectedDay);
      })
    : [];

  const handleCompleteTask = (taskId: string) => {
    if (!selectedDate) return;

    if (!remarks.trim()) {
      toast.error('Please add remarks before marking as complete');
      return;
    }

    completeTask.mutate({ taskId, remarks, completedDate: format(selectedDate, 'yyyy-MM-dd') });
  };

  // Important: keep hooks above this return (fixes React #310 "Rendered fewer hooks than expected")
  if (!selectedDate) return null;

  return (
    <>
    <CinematicCelebration payload={celebration} onClose={() => setCelebration(null)} />
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm sm:text-base">
            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 mt-4">
          {/* Date restriction notice */}
          {!canMarkTasks && (
            <div className={`flex items-center gap-2 p-3 rounded-lg ${
              isFutureDate ? 'bg-blue-500/10 text-blue-500' : 'bg-amber-500/10 text-amber-500'
            }`}>
              {isFutureDate ? (
                <>
                  <Lock className="h-4 w-4 flex-shrink-0" />
                  <p className="text-xs sm:text-sm">Cannot mark tasks for future dates</p>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  <p className="text-xs sm:text-sm">Can only mark tasks for the last 3 days</p>
                </>
              )}
            </div>
          )}

          {/* Mood display */}
          {mood && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <span className="text-2xl sm:text-3xl">{moodEmojis[mood.mood as MoodType]?.emoji}</span>
              <div>
                <p className="font-medium text-sm sm:text-base">Mood</p>
                <p className="text-xs sm:text-sm text-muted-foreground capitalize">{mood.mood}</p>
              </div>
            </div>
          )}

          {/* Tasks list */}
          <div>
            <h4 className="font-medium mb-2 text-sm sm:text-base">
              Tasks ({availableTasks.filter(t => t.completed).length}/{availableTasks.length})
            </h4>
            
            {availableTasks.length === 0 ? (
              <p className="text-xs sm:text-sm text-muted-foreground">No tasks existed on this day</p>
            ) : (
              <div className="space-y-2">
                {availableTasks.map(task => (
                  <div key={task.id} className="rounded-lg bg-muted/30 overflow-hidden">
                    <div className="flex items-center gap-3 p-2">
                      {task.completed ? (
                        <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 flex-shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${task.completed ? '' : 'text-muted-foreground'} truncate`}>
                          {task.name}
                        </p>
                        {task.completion && (
                          <p className="text-xs text-muted-foreground break-words whitespace-pre-wrap">
                            {task.completion.remarks}
                          </p>
                        )}
                      </div>
                      {!task.completed && canMarkTasks && (
                        <Button
                          size="sm"
                          variant={selectedTaskId === task.id ? 'secondary' : 'outline'}
                          className="text-xs h-7"
                          onClick={() => setSelectedTaskId(selectedTaskId === task.id ? null : task.id)}
                        >
                          {selectedTaskId === task.id ? 'Cancel' : 'Mark Done'}
                        </Button>
                      )}
                    </div>
                    
                    {/* Remarks input for selected task */}
                    {selectedTaskId === task.id && (
                      <div className="p-3 pt-0 space-y-2 border-t border-muted">
                        <Label className="text-xs">Add remarks</Label>
                        <Textarea
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="How did it go?"
                          className="text-sm min-h-[60px]"
                        />
                        <Button
                          size="sm"
                          className="w-full text-xs"
                          onClick={() => handleCompleteTask(task.id)}
                          disabled={!remarks.trim() || completeTask.isPending}
                        >
                          {completeTask.isPending ? 'Saving...' : 'Complete Task 🎉'}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};
