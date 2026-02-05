import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Plus, Search, Trash2, Calendar, Eye } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { TodoPreviewModal } from '@/components/modals/TodoPreviewModal';
 import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

type TodoRow = Database['public']['Tables']['todos']['Row'];

export const TodosPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newTodo, setNewTodo] = useState('');
  const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [previewTodo, setPreviewTodo] = useState<TodoRow | null>(null);
   const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: todos = [], isLoading } = useQuery({
    queryKey: ['todos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('due_date', { ascending: true });
      if (error) throw error;
      return data as TodoRow[];
    },
    enabled: !!user,
  });

  const addTodo = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('todos').insert({
        user_id: user!.id,
        text: newTodo,
        due_date: dueDate,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
      setNewTodo('');
      toast.success('Todo added!');
    },
    onError: () => toast.error('Failed to add todo'),
  });

  const toggleTodo = useMutation({
    mutationFn: async ({ id, isCompleted }: { id: string; isCompleted: boolean }) => {
      const { error } = await supabase
        .from('todos')
        .update({ is_completed: isCompleted })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    },
    onError: () => toast.error('Failed to update todo'),
  });

  const deleteTodo = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
      toast.success('Todo deleted');
    },
    onError: () => toast.error('Failed to delete todo'),
  });

  const filteredTodos = todos.filter(todo => {
    const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filter === 'all' ? true : filter === 'completed' ? todo.is_completed : !todo.is_completed;
    return matchesSearch && matchesFilter;
  });

  const pendingCount = todos.filter(t => !t.is_completed).length;
  const completedCount = todos.filter(t => t.is_completed).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Todos</h1>
        <p className="text-sm sm:text-base text-muted-foreground">Manage your daily tasks</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <GlassCard className="p-3 sm:p-4">
          <p className="text-xl sm:text-2xl font-bold text-primary">{pendingCount}</p>
          <p className="text-xs sm:text-sm text-muted-foreground">Pending</p>
        </GlassCard>
        <GlassCard className="p-3 sm:p-4">
          <p className="text-xl sm:text-2xl font-bold text-success">{completedCount}</p>
          <p className="text-xs sm:text-sm text-muted-foreground">Completed</p>
        </GlassCard>
      </div>

      {/* Add Todo */}
      <GlassCard className="p-3 sm:p-4">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <Input
            value={newTodo}
            onChange={e => setNewTodo(e.target.value)}
            placeholder="Add a new todo..."
            className="flex-1"
            onKeyDown={e => e.key === 'Enter' && newTodo && addTodo.mutate()}
          />
          <div className="flex gap-2">
            <Input
              type="date"
              value={dueDate}
              onChange={e => setDueDate(e.target.value)}
              className="w-full sm:w-36 lg:w-40"
            />
            <Button onClick={() => addTodo.mutate()} disabled={!newTodo} className="flex-shrink-0">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search todos..."
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {(['all', 'pending', 'completed'] as const).map(f => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize flex-1 sm:flex-none text-xs sm:text-sm"
            >
              {f}
            </Button>
          ))}
        </div>
      </div>

      {/* Todo List */}
      {isLoading ? (
        <div className="text-center py-8 sm:py-12">Loading todos...</div>
      ) : filteredTodos.length === 0 ? (
        <GlassCard className="text-center py-8 sm:py-12">
          <p className="text-muted-foreground text-sm sm:text-base">No todos found. Add one to get started!</p>
        </GlassCard>
      ) : (
        <div className="space-y-2 sm:space-y-3">
          <AnimatePresence>
            {filteredTodos.map(todo => (
              <motion.div
                key={todo.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:py-4 sm:px-4">
                  <Checkbox
                    checked={todo.is_completed ?? false}
                    onCheckedChange={(checked) => toggleTodo.mutate({ id: todo.id, isCompleted: checked as boolean })}
                    className="flex-shrink-0"
                  />
                  <div 
                    className="flex-1 min-w-0 cursor-pointer group"
                    onClick={() => setPreviewTodo(todo)}
                  >
                    <div className="flex items-center gap-2">
                      <p className={`text-sm sm:text-base ${todo.is_completed ? 'line-through text-muted-foreground' : ''} truncate flex-1`}>
                        {todo.text}
                      </p>
                      <Eye className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 sm:mt-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(todo.due_date), 'MMM d, yyyy')}
                    </p>
                  </div>
                   <Button
                     variant="ghost"
                     size="icon"
                     className="text-destructive h-8 w-8 flex-shrink-0"
                     onClick={() => setDeleteId(todo.id)}
                   >
                     <Trash2 className="h-4 w-4" />
                   </Button>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Todo Preview Modal */}
      <TodoPreviewModal
        open={!!previewTodo}
        onClose={() => setPreviewTodo(null)}
        todo={previewTodo}
      />
       
       {/* Delete Confirmation Dialog */}
       <DeleteConfirmDialog
         open={!!deleteId}
         onOpenChange={(open) => !open && setDeleteId(null)}
         onConfirm={() => {
           if (deleteId) {
             deleteTodo.mutate(deleteId);
             setDeleteId(null);
           }
         }}
         title="Delete Todo"
         description="Are you sure you want to delete this todo? This action cannot be undone."
       />
    </div>
  );
};

export default TodosPage;
