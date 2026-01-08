import { motion } from 'framer-motion';
import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AnimatedButtonProps extends ButtonProps {
  children: React.ReactNode;
  gradient?: boolean;
  glow?: boolean;
}

export const AnimatedButton = ({ 
  children, 
  className, 
  gradient = false,
  glow = false,
  ...props 
}: AnimatedButtonProps) => {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Button
        className={cn(
          'transition-all duration-300',
          gradient && 'gradient-bg text-white border-0 hover:opacity-90',
          glow && 'shadow-lg shadow-primary/30 hover:shadow-primary/50',
          className
        )}
        {...props}
      >
        {children}
      </Button>
    </motion.div>
  );
};
