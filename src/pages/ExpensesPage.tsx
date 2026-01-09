import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, Search, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { ExpenseCategory, expenseCategoryColors } from '@/types';
import { Database } from '@/integrations/supabase/types';

type ExpenseRow = Database['public']['Tables']['expenses']['Row'];

const expenseCategories: ExpenseCategory[] = ['food', 'travel', 'studies', 'entertainment', 'shopping', 'health', 'utilities', 'other'];

export const ExpensesPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'all'>('all');
  const [formData, setFormData] = useState({
    amount: '',
    category: 'other' as ExpenseCategory,
    description: '',
    expense_date: format(new Date(), 'yyyy-MM-dd'),
  });

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('expense_date', { ascending: false });
      if (error) throw error;
      return data as ExpenseRow[];
    },
    enabled: !!user,
  });

  const addExpense = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('expenses').insert({
        user_id: user!.id,
        amount: parseFloat(formData.amount),
        category: formData.category,
        description: formData.description || null,
        expense_date: formData.expense_date,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setIsAddOpen(false);
      setFormData({ amount: '', category: 'other', description: '', expense_date: format(new Date(), 'yyyy-MM-dd') });
      toast.success('Expense added!');
    },
    onError: () => toast.error('Failed to add expense'),
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense deleted');
    },
    onError: () => toast.error('Failed to delete expense'),
  });

  const filteredExpenses = expenses.filter(exp => {
    const matchesSearch = exp.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? true;
    const matchesCategory = categoryFilter === 'all' || exp.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  
  const monthlyExpenses = expenses.filter(exp => {
    const date = new Date(exp.expense_date);
    return date >= monthStart && date <= monthEnd;
  });

  const totalMonthly = monthlyExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  const totalAll = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

  const categoryTotals = expenseCategories.map(cat => ({
    category: cat,
    total: monthlyExpenses.filter(exp => exp.category === cat).reduce((sum, exp) => sum + Number(exp.amount), 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Track your spending</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" /> Add Expense
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle>Add Expense</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Amount (₹)</Label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={(v: ExpenseCategory) => setFormData({ ...formData, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {expenseCategories.map(cat => (
                      <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Description (optional)</Label>
                <Input
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What was this for?"
                />
              </div>
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={formData.expense_date}
                  onChange={e => setFormData({ ...formData, expense_date: e.target.value })}
                />
              </div>
              <Button onClick={() => addExpense.mutate()} disabled={!formData.amount} className="w-full">
                Add Expense
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10">
            <DollarSign className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">₹{totalMonthly.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">This Month</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <TrendingUp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">₹{totalAll.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">All Time</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-orange-500/10">
            <TrendingDown className="h-6 w-6 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{monthlyExpenses.length}</p>
            <p className="text-sm text-muted-foreground">Transactions</p>
          </div>
        </GlassCard>
      </div>

      {/* Category Breakdown */}
      {categoryTotals.length > 0 && (
        <GlassCard>
          <h3 className="font-semibold mb-4">Monthly Breakdown</h3>
          <div className="space-y-3">
            {categoryTotals.map(({ category, total }) => (
              <div key={category} className="flex items-center gap-3">
                <span className={`w-3 h-3 rounded-full ${expenseCategoryColors[category]}`} />
                <span className="capitalize flex-1">{category}</span>
                <span className="font-medium">₹{total.toLocaleString()}</span>
                <span className="text-sm text-muted-foreground">
                  ({((total / totalMonthly) * 100).toFixed(0)}%)
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search expenses..."
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as ExpenseCategory | 'all')}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {expenseCategories.map(cat => (
              <SelectItem key={cat} value={cat} className="capitalize">{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Expense List */}
      {isLoading ? (
        <div className="text-center py-12">Loading expenses...</div>
      ) : filteredExpenses.length === 0 ? (
        <GlassCard className="text-center py-12">
          <p className="text-muted-foreground">No expenses found. Add one to start tracking!</p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredExpenses.map(expense => (
              <motion.div
                key={expense.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <GlassCard className="flex items-center gap-4 py-4">
                  <span className={`w-3 h-3 rounded-full ${expenseCategoryColors[expense.category as ExpenseCategory]}`} />
                  <div className="flex-1">
                    <p className="font-medium">₹{Number(expense.amount).toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">
                      {expense.description || expense.category} • {format(new Date(expense.expense_date), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <span className="px-2 py-1 text-xs rounded-full bg-muted capitalize">{expense.category}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => deleteExpense.mutate(expense.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default ExpensesPage;
