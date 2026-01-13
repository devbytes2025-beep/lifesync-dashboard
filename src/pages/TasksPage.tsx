import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, subDays, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAudio } from '@/hooks/useAudio';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Celebration, MiniCelebration } from '@/components/ui/Celebration';
import { toast } from 'sonner';
import { Plus, Flame, CheckCircle, Trash2 } from 'lucide-react';
import { TaskCategory, TaskType, categoryColors } from '@/types';
import { Database } from '@/integrations/supabase/types';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type TaskCompletionRow = Database['public']['Tables']['task_completions']['Row'];

export const TasksPage = () => {
  const { user } = useAuth();
  const { playClick, playSuccess, playCelebration } = useAudio();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showMiniCelebration, setShowMiniCelebration] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    reason: '',
    penalty: '',
    task_type: 'habit' as TaskType,
    category: 'personal' as TaskCategory,
    end_date: '',
  });
  const [completeData, setCompleteData] = useState({ remarks: '' });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as TaskRow[];
    },
    enabled: !!user,
  });

  const { data: completions = [] } = useQuery({
    queryKey: ['task_completions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_completions')
        .select('*')
        .gte('completed_date', format(subDays(new Date(), 7), 'yyyy-MM-dd'));
      if (error) throw error;
      return data as TaskCompletionRow[];
    },
    enabled: !!user,
  });

  const addTask = useMutation({
    mutationFn: async (taskData: typeof formData) => {
      const { error } = await supabase.from('tasks').insert({
        user_id: user!.id,
        name: taskData.name,
        reason: taskData.reason,
        penalty: taskData.penalty || null,
        task_type: taskData.task_type,
        category: taskData.category,
        end_date: taskData.end_date || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsAddOpen(false);
      setFormData({ name: '', reason: '', penalty: '', task_type: 'habit', category: 'personal', end_date: '' });
      setShowMiniCelebration(true);
      toast.success('Task created successfully!');
    },
    onError: () => toast.error('Failed to create task'),
  });

  const completeTask = useMutation({
    mutationFn: async ({ taskId, remarks }: { taskId: string; remarks: string }) => {
      const { error } = await supabase.from('task_completions').insert({
        task_id: taskId,
        user_id: user!.id,
        remarks,
        completed_date: format(new Date(), 'yyyy-MM-dd'),
      });
      if (error) throw error;

      const task = tasks.find(t => t.id === taskId);
      if (task) {
        const newStreak = (task.streak_count || 0) + 1;
        await supabase.from('tasks').update({
          streak_count: newStreak,
          best_streak: Math.max(newStreak, task.best_streak || 0),
          last_completed_at: new Date().toISOString(),
        }).eq('id', taskId);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task_completions'] });
      setIsCompleteOpen(false);
      setSelectedTask(null);
      setCompleteData({ remarks: '' });
      setShowCelebration(true);
      toast.success('Task completed! 🎉');
    },
    onError: () => toast.error('Failed to complete task'),
  });

  const deleteTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task deleted');
    },
    onError: () => toast.error('Failed to delete task'),
  });

  const isCompletedToday = (taskId: string) => {
    return completions.some(c => c.task_id === taskId && c.completed_date === format(new Date(), 'yyyy-MM-dd'));
  };

  const getLast7DaysStatus = (taskId: string) => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const completed = completions.some(c => c.task_id === taskId && c.completed_date === date);
      days.push({ date, completed });
    }
    return days;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <Celebration show={showCelebration} onComplete={() => setShowCelebration(false)} />
      <MiniCelebration show={showMiniCelebration} onComplete={() => setShowMiniCelebration(false)} />
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Tasks</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Track your daily habits and goals</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto" onClick={playClick}>
              <Plus className="h-4 w-4" /> Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Task Name</Label>
                <Input
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Morning Exercise"
                />
              </div>
              <div>
                <Label>Why is this important?</Label>
                <Textarea
                  value={formData.reason}
                  onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Your motivation..."
                />
              </div>
              <div>
                <Label>Penalty (optional)</Label>
                <Input
                  value={formData.penalty}
                  onChange={e => setFormData({ ...formData, penalty: e.target.value })}
                  placeholder="What happens if you skip?"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select value={formData.task_type} onValueChange={(v: TaskType) => setFormData({ ...formData, task_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="habit">Habit</SelectItem>
                      <SelectItem value="goal">Goal</SelectItem>
                      <SelectItem value="mood">Mood</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={formData.category} onValueChange={(v: TaskCategory) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="career">Career</SelectItem>
                      <SelectItem value="wealth">Wealth</SelectItem>
                      <SelectItem value="health">Health</SelectItem>
                      <SelectItem value="personal">Personal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>End Date (optional)</Label>
                <Input
                  type="date"
                  value={formData.end_date}
                  onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
              <Button 
                onClick={() => { playClick(); addTask.mutate(formData); }} 
                disabled={!formData.name || !formData.reason} 
                className="w-full"
              >
                Create Task
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center py-12">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <GlassCard className="text-center py-8 sm:py-12">
          <p className="text-muted-foreground text-sm sm:text-base">No tasks yet. Create your first task to get started!</p>
        </GlassCard>
      ) : (
        <div className="grid gap-3 sm:gap-4">
          <AnimatePresence>
            {tasks.map((task) => {
              const completedToday = isCompletedToday(task.id);
              const last7Days = getLast7DaysStatus(task.id);
              
              return (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                >
                  <GlassCard className="hover:scale-[1.01] transition-transform p-3 sm:p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 sm:py-1 text-xs rounded-full text-white ${categoryColors[task.category as TaskCategory]}`}>
                            {task.category}
                          </span>
                          <span className="text-xs text-muted-foreground capitalize">{task.task_type}</span>
                          {(task.streak_count || 0) > 0 && (
                            <span className="flex items-center gap-1 text-orange-500 text-xs sm:text-sm font-medium">
                              <Flame className="h-3 w-3 sm:h-4 sm:w-4" /> {task.streak_count}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-semibold truncate">{task.name}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2">{task.reason}</p>
                        
                        {/* 7-day tracker */}
                        <div className="flex gap-1 mt-3 sm:mt-4 overflow-x-auto">
                          {last7Days.map((day, i) => (
                            <div
                              key={i}
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center text-xs flex-shrink-0 ${
                                day.completed
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted'
                              }`}
                              title={day.date}
                            >
                              {format(parseISO(day.date), 'EEE').charAt(0)}
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex sm:flex-col gap-2 flex-shrink-0">
                        {completedToday ? (
                          <Button variant="outline" disabled className="gap-2 text-green-500 flex-1 sm:flex-none text-xs sm:text-sm">
                            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" /> Done
                          </Button>
                        ) : (
                          <Button
                            onClick={() => {
                              setSelectedTask(task);
                              setIsCompleteOpen(true);
                            }}
                            className="gap-2 flex-1 sm:flex-none text-xs sm:text-sm"
                          >
                            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" /> Complete
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive h-8 w-8 sm:h-9 sm:w-9"
                          onClick={() => deleteTask.mutate(task.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Complete Task Modal */}
      <Dialog open={isCompleteOpen} onOpenChange={setIsCompleteOpen}>
        <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg">Complete: {selectedTask?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>How did it go? (Remarks)</Label>
              <Textarea
                value={completeData.remarks}
                onChange={e => setCompleteData({ ...completeData, remarks: e.target.value })}
                placeholder="Share your experience..."
              />
            </div>
            <Button
              onClick={() => selectedTask && completeTask.mutate({ taskId: selectedTask.id, remarks: completeData.remarks })}
              disabled={!completeData.remarks}
              className="w-full"
            >
              Mark as Complete 🎉
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TasksPage;