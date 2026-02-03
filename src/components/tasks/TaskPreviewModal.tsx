import { format, parseISO, isValid, differenceInDays, addYears } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Calendar, Flame, Target, MessageSquare, AlertTriangle, TrendingUp } from 'lucide-react';
import { TaskCategory, categoryColors } from '@/types';

interface TaskPreviewModalProps {
  open: boolean;
  onClose: () => void;
  task: {
    id: string;
    name: string;
    reason: string;
    penalty: string | null;
    task_type: string;
    category: string;
    start_date: string;
    end_date: string | null;
    streak_count: number | null;
    best_streak: number | null;
    created_at: string;
    updated_at: string;
    last_completed_at: string | null;
  } | null;
}

const safeFormatDate = (dateString: string | null | undefined, formatStr: string): string => {
  if (!dateString) return 'Not set';
  const parsed = parseISO(dateString);
  if (isValid(parsed)) return format(parsed, formatStr);
  const fallback = new Date(dateString);
  return isValid(fallback) ? format(fallback, formatStr) : 'Invalid date';
};

export const TaskPreviewModal = ({ open, onClose, task }: TaskPreviewModalProps) => {
  if (!task) return null;

  const startDate = parseISO(task.start_date);
  const endDate = task.end_date ? parseISO(task.end_date) : addYears(startDate, 1);
  const today = new Date();
  
  const totalDays = differenceInDays(endDate, startDate);
  const elapsedDays = Math.max(0, differenceInDays(today, startDate));
  const progressPercent = totalDays > 0 ? Math.min((elapsedDays / totalDays) * 100, 100) : 0;
  const daysRemaining = Math.max(0, differenceInDays(endDate, today));

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge className={`${categoryColors[task.category as TaskCategory]} text-white text-xs`}>
              {task.category}
            </Badge>
            <Badge variant="outline" className="text-xs capitalize">
              {task.task_type}
            </Badge>
          </div>
          <DialogTitle className="text-lg">{task.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Streak Info */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-orange-500/10">
            <div className="p-2 rounded-lg bg-orange-500/20">
              <Flame className="h-5 w-5 text-orange-500" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Current Streak</span>
                <span className="text-lg font-bold text-orange-500">{task.streak_count || 0} days</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Best Streak</span>
                <span>{task.best_streak || 0} days</span>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Progress
              </span>
              <span className="text-muted-foreground">{daysRemaining} days left</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
            <p className="text-xs text-muted-foreground text-right">
              {Math.round(progressPercent)}% complete
            </p>
          </div>

          {/* Why Section */}
          <div className="space-y-2 p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-2 text-sm font-medium">
              <MessageSquare className="h-4 w-4 text-primary" />
              Why This Matters
            </div>
            <p className="text-sm text-muted-foreground">{task.reason}</p>
          </div>

          {/* Penalty Warning */}
          {task.penalty && (
            <div className="space-y-2 p-3 rounded-lg bg-destructive/10">
              <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Penalty
              </div>
              <p className="text-sm text-destructive/80">{task.penalty}</p>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Calendar className="h-3.5 w-3.5" />
                Start Date
              </div>
              <p className="text-sm font-medium">{safeFormatDate(task.start_date, 'MMM d, yyyy')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Target className="h-3.5 w-3.5" />
                End Date
              </div>
              <p className="text-sm font-medium">
                {task.end_date ? safeFormatDate(task.end_date, 'MMM d, yyyy') : '1 year from start'}
              </p>
            </div>
          </div>

          {/* Last Completed */}
          {task.last_completed_at && (
            <div className="text-xs text-muted-foreground border-t pt-3">
              Last completed: {safeFormatDate(task.last_completed_at, 'MMM d, yyyy')} at{' '}
              {safeFormatDate(task.last_completed_at, 'h:mm a')}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
