import { motion } from 'framer-motion';
import { TaskCategory, categoryColors } from '@/types';
import { cn } from '@/lib/utils';
import { useAudio } from '@/hooks/useAudio';

interface TaskCategoryFilterProps {
  selectedCategory: TaskCategory | 'all';
  onCategoryChange: (category: TaskCategory | 'all') => void;
}

const categories: { value: TaskCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'career', label: 'Career' },
  { value: 'wealth', label: 'Wealth' },
  { value: 'health', label: 'Health' },
  { value: 'personal', label: 'Personal' },
];

export const TaskCategoryFilter = ({ selectedCategory, onCategoryChange }: TaskCategoryFilterProps) => {
  const { playClick } = useAudio();

  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((category) => {
        const isSelected = selectedCategory === category.value;
        const bgColor = category.value === 'all' 
          ? 'bg-primary' 
          : categoryColors[category.value as TaskCategory];
        
        return (
          <motion.button
            key={category.value}
            onClick={() => {
              playClick();
              onCategoryChange(category.value);
            }}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-300",
              isSelected
                ? `${bgColor} text-white shadow-lg`
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            layout
          >
            {category.label}
            {isSelected && (
              <motion.span
                layoutId="categoryIndicator"
                className="absolute inset-0 rounded-full ring-2 ring-white/50"
                initial={false}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
};
