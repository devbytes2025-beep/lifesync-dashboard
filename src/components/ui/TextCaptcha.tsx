import { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Check, ChevronRight } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

interface TextCaptchaProps {
  onVerify: (isValid: boolean) => void;
  className?: string;
}

export const TextCaptcha = ({ onVerify, className }: TextCaptchaProps) => {
  const [isVerified, setIsVerified] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const constraintsRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [trackWidth, setTrackWidth] = useState(0);
  
  // Calculate dynamic values
  const thumbSize = 44;
  const targetPosition = trackWidth - thumbSize - 4; // Account for padding
  const threshold = targetPosition * 0.95;
  
  // Transform for background fill
  const backgroundWidth = useTransform(x, [0, targetPosition], ['0%', '100%']);
  
  useEffect(() => {
    if (constraintsRef.current) {
      setTrackWidth(constraintsRef.current.offsetWidth);
    }
    
    const handleResize = () => {
      if (constraintsRef.current) {
        setTrackWidth(constraintsRef.current.offsetWidth);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDragEnd = () => {
    setIsDragging(false);
    const currentX = x.get();
    
    if (currentX >= threshold && !isVerified) {
      // Success - snap to end
      animate(x, targetPosition, { duration: 0.2 });
      setIsVerified(true);
      onVerify(true);
    } else if (!isVerified) {
      // Failed - spring back to start
      animate(x, 0, { type: 'spring', stiffness: 400, damping: 25 });
    }
  };

  const reset = () => {
    animate(x, 0, { duration: 0.3 });
    setIsVerified(false);
    onVerify(false);
  };

  return (
    <div className={cn('space-y-3', className)}>
      <Label className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-muted-foreground" />
        Security Verification
      </Label>
      
      <div 
        ref={constraintsRef}
        className={cn(
          'relative h-12 rounded-full border-2 transition-colors overflow-hidden',
          isVerified 
            ? 'border-primary bg-primary/10' 
            : 'border-border bg-muted/50 hover:border-muted-foreground/30',
          isDragging && !isVerified && 'border-primary/50'
        )}
      >
        {/* Progress fill */}
        <motion.div 
          className="absolute inset-y-0 left-0 bg-primary/20 rounded-full"
          style={{ width: backgroundWidth }}
        />
        
        {/* Text label */}
        <div className={cn(
          'absolute inset-0 flex items-center justify-center select-none pointer-events-none transition-opacity',
          isVerified && 'opacity-0'
        )}>
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            Slide to verify
            <ChevronRight className="h-4 w-4 animate-pulse" />
          </span>
        </div>
        
        {/* Success message */}
        <motion.div 
          className={cn(
            'absolute inset-0 flex items-center justify-center select-none pointer-events-none',
            !isVerified && 'opacity-0'
          )}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={isVerified ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.3 }}
        >
          <span className="text-sm text-primary font-medium flex items-center gap-1.5">
            <Check className="h-4 w-4" />
            Verified
          </span>
        </motion.div>
        
        {/* Draggable thumb */}
        <motion.div
          drag={isVerified ? false : 'x'}
          dragConstraints={{ left: 0, right: targetPosition }}
          dragElastic={0}
          dragMomentum={false}
          onDragStart={() => setIsDragging(true)}
          onDragEnd={handleDragEnd}
          style={{ x }}
          className={cn(
            'absolute top-1 left-1 h-10 w-10 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md transition-colors',
            isVerified 
              ? 'bg-primary text-primary-foreground cursor-default' 
              : 'bg-background border border-border hover:border-primary/50',
            isDragging && !isVerified && 'shadow-lg'
          )}
          whileHover={!isVerified ? { scale: 1.05 } : {}}
          whileTap={!isVerified ? { scale: 0.95 } : {}}
        >
          {isVerified ? (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
            >
              <Check className="h-5 w-5" />
            </motion.div>
          ) : (
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          )}
        </motion.div>
      </div>
      
      {/* Double-click to reset (hidden functionality for testing) */}
      {isVerified && (
        <button
          type="button"
          onClick={reset}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Click to reset
        </button>
      )}
    </div>
  );
};
