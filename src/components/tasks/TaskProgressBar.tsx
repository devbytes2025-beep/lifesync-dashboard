import { motion } from 'framer-motion';
import { differenceInDays, parseISO, addYears, format } from 'date-fns';

interface TaskProgressBarProps {
  startDate: string;
  endDate?: string | null;
  className?: string;
}

export const TaskProgressBar = ({ startDate, endDate, className = '' }: TaskProgressBarProps) => {
  const start = parseISO(startDate);
  const end = endDate ? parseISO(endDate) : addYears(start, 1);
  const today = new Date();

  const totalDays = differenceInDays(end, start);
  const elapsedDays = differenceInDays(today, start);
  const daysRemaining = differenceInDays(end, today);

  // Calculate progress percentage
  let progress = totalDays > 0 ? (elapsedDays / totalDays) * 100 : 0;
  progress = Math.max(0, Math.min(100, progress));

  // Determine color based on progress
  const getProgressColor = () => {
    if (progress >= 100) return 'from-green-500 to-emerald-500';
    if (progress >= 75) return 'from-yellow-500 to-orange-500';
    if (progress >= 50) return 'from-primary to-accent';
    return 'from-primary to-accent';
  };

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex justify-between items-center text-xs text-muted-foreground">
        <span>{format(start, 'MMM d, yyyy')}</span>
        <span className="font-medium text-foreground">
          {daysRemaining > 0 ? `${daysRemaining} days left` : progress >= 100 ? 'Completed' : 'Overdue'}
        </span>
        <span>{format(end, 'MMM d, yyyy')}</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className={`h-full bg-gradient-to-r ${getProgressColor()} rounded-full relative`}
        >
          {/* Shimmer effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        </motion.div>
      </div>
      <div className="text-center">
        <span className="text-xs font-medium text-primary">{Math.round(progress)}% complete</span>
      </div>
    </div>
  );
};
