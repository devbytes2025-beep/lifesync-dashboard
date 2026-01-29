import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { MessageSquare } from 'lucide-react';

interface StreakExplanationModalProps {
  open: boolean;
  onClose: () => void;
  taskId: string;
  taskName: string;
  breakDate: string;
  existingExplanation?: string;
}

export const StreakExplanationModal = ({
  open,
  onClose,
  taskId,
  taskName,
  breakDate,
  existingExplanation,
}: StreakExplanationModalProps) => {
  const [explanation, setExplanation] = useState(existingExplanation || '');
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const saveExplanation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');
      
      const { error } = await supabase
        .from('streak_break_explanations')
        .upsert({
          user_id: user.id,
          task_id: taskId,
          break_date: breakDate,
          explanation: explanation.trim(),
        }, {
          onConflict: 'user_id,task_id,break_date',
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['broken-streaks'] });
      queryClient.invalidateQueries({ queryKey: ['streak-explanations'] });
      toast.success('Explanation saved');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to save explanation');
    },
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Add Explanation
          </DialogTitle>
          <DialogDescription>
            Why did you miss "{taskName}" on {format(new Date(breakDate), 'MMM d, yyyy')}?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Textarea
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="I missed this task because..."
            className="min-h-[120px] resize-none"
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground text-right">
            {explanation.length}/500 characters
          </p>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => saveExplanation.mutate()}
            disabled={!explanation.trim() || saveExplanation.isPending}
          >
            {saveExplanation.isPending ? 'Saving...' : 'Save Explanation'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
