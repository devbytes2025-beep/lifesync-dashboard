import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AnimatedButton } from '@/components/ui/AnimatedButton';
import { MoodType, moodEmojis } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface MoodModalProps {
  open: boolean;
  onClose: () => void;
}

export const MoodModal = ({ open, onClose }: MoodModalProps) => {
  const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const { user } = useAuth();

  const handleLockMood = async () => {
    if (!selectedMood || !user) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('moods')
        .insert({
          user_id: user.id,
          mood: selectedMood,
          mood_date: format(new Date(), 'yyyy-MM-dd'),
        });

      if (error) throw error;

      setShowFireworks(true);
      toast.success(`Feeling ${selectedMood} today! Let's make it great! 🎉`);
      
      setTimeout(() => {
        setShowFireworks(false);
        onClose();
      }, 2000);
    } catch (error: any) {
      toast.error(error.message || 'Failed to save mood');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg glass-card border-0">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center gradient-text">
            How are you feeling today?
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-5 gap-3 py-6">
          {(Object.entries(moodEmojis) as [MoodType, typeof moodEmojis[MoodType]][]).map(
            ([mood, { emoji, label, color }]) => (
              <motion.button
                key={mood}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedMood(mood)}
                className={cn(
                  'flex flex-col items-center gap-1 p-3 rounded-xl transition-all',
                  selectedMood === mood
                    ? 'gradient-bg shadow-lg'
                    : 'hover:bg-muted'
                )}
              >
                <span className="text-3xl">{emoji}</span>
                <span className={cn(
                  'text-xs font-medium',
                  selectedMood === mood ? 'text-white' : 'text-muted-foreground'
                )}>
                  {label}
                </span>
              </motion.button>
            )
          )}
        </div>

        <AnimatedButton
          gradient
          glow
          className="w-full"
          disabled={!selectedMood || isSubmitting}
          onClick={handleLockMood}
        >
          {isSubmitting ? 'Saving...' : '🔒 Lock Mood'}
        </AnimatedButton>

        {/* Fireworks Animation */}
        <AnimatePresence>
          {showFireworks && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl"
            >
              {[...Array(20)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ 
                    x: '50%', 
                    y: '50%', 
                    scale: 0,
                    opacity: 1 
                  }}
                  animate={{ 
                    x: `${Math.random() * 100}%`,
                    y: `${Math.random() * 100}%`,
                    scale: 1,
                    opacity: 0
                  }}
                  transition={{ 
                    duration: 1,
                    delay: Math.random() * 0.5 
                  }}
                  className="absolute w-3 h-3 rounded-full"
                  style={{
                    background: `hsl(${Math.random() * 360}, 80%, 60%)`,
                  }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
};
