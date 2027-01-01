import { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, subDays, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAudio } from '@/hooks/useAudio';
import { useGamification } from '@/hooks/useGamification';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Celebration, MiniCelebration } from '@/components/ui/Celebration';
import { CinematicCelebration, type CelebrationPayload } from '@/components/gamification/CinematicCelebration';
import { PageTransition, staggerContainer, staggerItem } from '@/components/ui/PageTransition';
import { TaskProgressBar } from '@/components/tasks/TaskProgressBar';
import { TaskCategoryFilter } from '@/components/tasks/TaskCategoryFilter';
import { TaskPreviewModal } from '@/components/tasks/TaskPreviewModal';
import { GoalTemplatesModal } from '@/components/gamification/GoalTemplatesModal';
import { toast } from 'sonner';
import { Plus, Flame, CheckCircle, Trash2, Target, Calendar, AlertTriangle, MessageSquare, Lightbulb, Zap, Eye, Table as TableIcon } from 'lucide-react';
import { TaskCategory, TaskType, categoryColors } from '@/types';
import { Database } from '@/integrations/supabase/types';
 import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type TaskCompletionRow = Database['public']['Tables']['task_completions']['Row'];

export const TasksPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playClick, playSuccess, playCelebration, playComplete, playPop } = useAudio();
  const { awardTaskXP, checkAndAwardBadges } = useGamification();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null);
  const [previewTask, setPreviewTask] = useState<TaskRow | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showMiniCelebration, setShowMiniCelebration] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all');
  const [formData, setFormData] = useState({
    name: '',
    reason: '',
    penalty: '',
    task_type: 'habit' as TaskType,
    category: 'personal' as TaskCategory,
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: '',
  });
  const [completeData, setCompleteData] = useState({ remarks: '' });
   const [deleteId, setDeleteId] = useState<string | null>(null);

  // Handle template selection
  const handleTemplateSelect = (template: { name: string; reason: string; category: string; task_type: string }) => {
    setFormData({
      ...formData,
      name: template.name,
      reason: template.reason,
      category: template.category as TaskCategory,
      task_type: template.task_type as TaskType,
    });
    setIsAddOpen(true);
  };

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

  // Filter tasks by category
  const filteredTasks = categoryFilter === 'all' 
    ? tasks 
    : tasks.filter(task => task.category === categoryFilter);

  const addTask = useMutation({
    mutationFn: async (taskData: typeof formData) => {
      const { error } = await supabase.from('tasks').insert({
        user_id: user!.id,
        name: taskData.name,
        reason: taskData.reason,
        penalty: taskData.penalty || null,
        task_type: taskData.task_type,
        category: taskData.category,
        start_date: taskData.start_date || format(new Date(), 'yyyy-MM-dd'),
        end_date: taskData.end_date || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsAddOpen(false);
      setFormData({ name: '', reason: '', penalty: '', task_type: 'habit', category: 'personal', start_date: format(new Date(), 'yyyy-MM-dd'), end_date: '' });
      setShowMiniCelebration(true);
      playSuccess();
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
      return { taskId, taskName: task?.name };
    },
    onSuccess: async (result) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task_completions'] });
      setIsCompleteOpen(false);
      setSelectedTask(null);
      setCompleteData({ remarks: '' });

      // Award XP (base + streak + combo bonuses computed server-side)
      try {
        const award = await awardTaskXP({ taskId: result.taskId });
        setCelebration({
          title: 'Task Complete!',
          subtitle: result.taskName,
          amount: award?.amount ?? 10,
          base_xp: award?.base_xp,
          streak_bonus: award?.streak_bonus,
          combo_bonus: award?.combo_bonus,
          combo_count: award?.combo_count,
          streak_count: (award?.streak_count ?? 0) + 1,
          leveled_up: award?.leveled_up,
          new_level: award?.new_level,
        });

        const awarded = await checkAndAwardBadges();
        awarded.forEach((name, i) =>
          setTimeout(() => toast.success(`🏆 Badge unlocked: ${name}`, { duration: 5000 }), 900 * (i + 1))
        );
      } catch (e) {
        console.log('XP not awarded:', e);
        setShowCelebration(true);
        playCelebration();
        toast.success('Task completed! 🎉');
      }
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

  const getLast7DaysStatus = (taskId: string, startDate?: string | null) => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
      const completed = completions.some(c => c.task_id === taskId && c.completed_date === date);
      const beforeStart = startDate ? date < startDate : false;
      days.push({ date, completed, beforeStart });
    }
    return days;
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <Celebration show={showCelebration} onComplete={() => setShowCelebration(false)} />
        <MiniCelebration show={showMiniCelebration} onComplete={() => setShowMiniCelebration(false)} />
        <CinematicCelebration payload={celebration} onClose={() => setCelebration(null)} />
        
        <motion.div 
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Tasks</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Track your daily habits and goals</p>
          </div>
          <div className="flex gap-2">
            <GoalTemplatesModal 
              onSelectTemplate={handleTemplateSelect}
              trigger={
                <Button variant="outline" className="gap-2">
                  <Lightbulb className="h-4 w-4" />
                  <span className="hidden sm:inline">Templates</span>
                </Button>
              }
            />
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button className="gap-2" onClick={playClick}>
                    <Plus className="h-4 w-4" /> Add Task
                  </Button>
                </motion.div>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>End Date (optional)</Label>
                    <Input
                      type="date"
                      value={formData.end_date}
                      onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button 
                    onClick={() => { playClick(); addTask.mutate(formData); }} 
                    disabled={!formData.name || !formData.reason} 
                    className="w-full"
                  >
                    Create Task
                  </Button>
                </motion.div>
              </div>
            </DialogContent>
          </Dialog>
          </div>
        </motion.div>

        {/* Category Filter */}
        <motion.div
          className="flex flex-wrap items-center justify-between gap-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <TaskCategoryFilter 
            selectedCategory={categoryFilter} 
            onCategoryChange={setCategoryFilter} 
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { playClick(); navigate('/tasks/records'); }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition"
            title="View task records"
          >
            <TableIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Records</span>
          </motion.button>
        </motion.div>

        {isLoading ? (
          <div className="text-center py-12">
            <motion.div 
              className="inline-block"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
              <Target className="h-8 w-8 text-primary" />
            </motion.div>
            <p className="mt-2 text-muted-foreground">Loading tasks...</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <GlassCard className="text-center py-8 sm:py-12">
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-muted-foreground text-sm sm:text-base"
            >
              {categoryFilter === 'all' 
                ? "No tasks yet. Create your first task to get started!"
                : `No ${categoryFilter} tasks found. Create one or select a different category.`}
            </motion.p>
          </GlassCard>
        ) : (
          <motion.div 
            className="grid gap-3 sm:gap-4"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            <AnimatePresence mode="popLayout">
              {filteredTasks.map((task) => {
                const completedToday = isCompletedToday(task.id);
                const last7Days = getLast7DaysStatus(task.id, task.start_date);
                
                return (
                  <motion.div
                    key={task.id}
                    variants={staggerItem}
                    layout
                    exit={{ opacity: 0, x: -100, transition: { duration: 0.3 } }}
                  >
                    <GlassCard hover={false} className="p-3 sm:p-4 group">
                      <div className="flex flex-col gap-4">
                        {/* Header Row */}
                        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <motion.span 
                                className={`px-2 py-0.5 sm:py-1 text-xs rounded-full text-white ${categoryColors[task.category as TaskCategory]}`}
                                whileHover={{ scale: 1.1 }}
                              >
                                {task.category}
                              </motion.span>
                              <span className="text-xs text-muted-foreground capitalize">{task.task_type}</span>
                              {(task.streak_count || 0) > 0 && (
                                <motion.span 
                                  className="flex items-center gap-1 text-orange-500 text-xs sm:text-sm font-medium"
                                  animate={{ scale: [1, 1.1, 1] }}
                                  transition={{ duration: 1, repeat: Infinity }}
                                >
                                  <Flame className="h-3 w-3 sm:h-4 sm:w-4" /> {task.streak_count}
                                </motion.span>
                              )}
                            </div>
                            <h3 className="text-base sm:text-lg font-semibold truncate">{task.name}</h3>
                            
                            {/* Why Section */}
                            <div className="flex items-start gap-2 mt-2 p-2 bg-muted/50 rounded-lg">
                              <MessageSquare className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">{task.reason}</p>
                            </div>

                            {/* Penalty Warning */}
                            {task.penalty && (
                              <div className="flex items-start gap-2 mt-2 p-2 bg-destructive/10 rounded-lg">
                                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm text-destructive/80 line-clamp-1">{task.penalty}</p>
                              </div>
                            )}
                            
                            {/* 7-day tracker */}
                            <div className="flex gap-1 mt-3 sm:mt-4 overflow-x-auto">
                              {last7Days.map((day, i) => (
                                <motion.div
                                  key={i}
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  transition={{ delay: i * 0.05 }}
                                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md flex flex-col items-center justify-center text-[9px] sm:text-[10px] font-medium flex-shrink-0 ${
                                    day.beforeStart
                                      ? 'bg-muted/40 text-muted-foreground/50'
                                      : day.completed
                                        ? 'bg-green-600 text-white'
                                        : day.date < format(new Date(), 'yyyy-MM-dd')
                                          ? 'bg-red-500 text-white'
                                          : 'bg-muted text-muted-foreground'
                                  }`}
                                  title={day.date}
                                >
                                  <span>{format(parseISO(day.date), 'd')}</span>
                                  <span className="leading-none">{format(parseISO(day.date), 'MMM')}</span>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                          
                          <div className="flex sm:flex-col gap-2 flex-shrink-0">
                            {/* Preview Button */}
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 sm:h-9 sm:w-9"
                                onClick={() => setPreviewTask(task)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </motion.div>
                            {completedToday ? (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 500 }}
                              >
                                <Button variant="outline" disabled className="gap-2 text-green-500 flex-1 sm:flex-none text-xs sm:text-sm">
                                  <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" /> Done
                                </Button>
                              </motion.div>
                            ) : (
                              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                <Button
                                  onClick={() => {
                                    playPop();
                                    setSelectedTask(task);
                                    setIsCompleteOpen(true);
                                  }}
                                  className="gap-2 flex-1 sm:flex-none text-xs sm:text-sm"
                                >
                                  <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4" /> Complete
                                </Button>
                              </motion.div>
                            )}
                            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive h-8 w-8 sm:h-9 sm:w-9"
                                 onClick={() => setDeleteId(task.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </motion.div>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <TaskProgressBar 
                          startDate={task.start_date} 
                          endDate={task.end_date} 
                        />
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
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
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  onClick={() => {
                    playComplete();
                    selectedTask && completeTask.mutate({ taskId: selectedTask.id, remarks: completeData.remarks });
                  }}
                  disabled={!completeData.remarks}
                  className="w-full"
                >
                  Mark as Complete 🎉
                </Button>
              </motion.div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Task Preview Modal */}
        <TaskPreviewModal
          open={!!previewTask}
          onClose={() => setPreviewTask(null)}
          task={previewTask}
        />
         
         {/* Delete Confirmation Dialog */}
         <DeleteConfirmDialog
           open={!!deleteId}
           onOpenChange={(open) => !open && setDeleteId(null)}
           onConfirm={() => {
             if (deleteId) {
               deleteTask.mutate(deleteId);
               setDeleteId(null);
             }
           }}
           title="Delete Task"
           description="Are you sure you want to delete this task? All completion history will also be deleted."
         />
      </div>
    </PageTransition>
  );
};

export default TasksPage;
