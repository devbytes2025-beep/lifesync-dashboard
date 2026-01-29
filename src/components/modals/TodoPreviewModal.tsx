import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { Calendar, Clock, CheckCircle2, Circle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface TodoPreviewModalProps {
  open: boolean;
  onClose: () => void;
  todo: {
    id: string;
    text: string;
    due_date: string;
    is_completed: boolean | null;
    created_at: string;
    updated_at: string;
  } | null;
}

export const TodoPreviewModal = ({ open, onClose, todo }: TodoPreviewModalProps) => {
  if (!todo) return null;

  const createdDate = new Date(todo.created_at);
  const dueDate = new Date(todo.due_date);
  const updatedDate = new Date(todo.updated_at);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {todo.is_completed ? (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground" />
            )}
            Todo Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status Badge */}
          <div className="flex items-center gap-2">
            <Badge variant={todo.is_completed ? 'default' : 'secondary'}>
              {todo.is_completed ? 'Completed' : 'Pending'}
            </Badge>
          </div>

          {/* Full Text */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Task</label>
            <p className="text-base leading-relaxed bg-muted/50 rounded-lg p-3">
              {todo.text}
            </p>
          </div>

          {/* Dates Section */}
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Created Date */}
            <div className="space-y-1.5 p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Created At
              </div>
              <p className="text-sm font-medium">
                {format(createdDate, 'MMM d, yyyy')}
              </p>
              <p className="text-xs text-muted-foreground">
                {format(createdDate, 'h:mm a')}
              </p>
            </div>

            {/* Due Date */}
            <div className="space-y-1.5 p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                Due Date
              </div>
              <p className="text-sm font-medium">
                {format(dueDate, 'MMM d, yyyy')}
              </p>
              <p className="text-xs text-muted-foreground">
                {format(dueDate, 'EEEE')}
              </p>
            </div>
          </div>

          {/* Last Updated */}
          <div className="text-xs text-muted-foreground border-t pt-3">
            Last updated: {format(updatedDate, 'MMM d, yyyy')} at {format(updatedDate, 'h:mm a')}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
