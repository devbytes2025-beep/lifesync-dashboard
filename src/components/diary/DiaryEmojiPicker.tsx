import { cn } from '@/lib/utils';

export const diaryMoodEmojis = [
  { emoji: '😊', label: 'Happy' },
  { emoji: '😢', label: 'Sad' },
  { emoji: '😤', label: 'Angry' },
  { emoji: '😰', label: 'Anxious' },
  { emoji: '🥰', label: 'Loved' },
  { emoji: '😴', label: 'Sleepy' },
  { emoji: '🤔', label: 'Thoughtful' },
  { emoji: '😌', label: 'Calm' },
  { emoji: '🤩', label: 'Excited' },
  { emoji: '😔', label: 'Disappointed' },
  { emoji: '🥺', label: 'Vulnerable' },
  { emoji: '😎', label: 'Confident' },
  { emoji: '🙏', label: 'Grateful' },
  { emoji: '💪', label: 'Strong' },
  { emoji: '🔥', label: 'Motivated' },
  { emoji: '🌟', label: 'Inspired' },
  { emoji: '😩', label: 'Exhausted' },
  { emoji: '🎉', label: 'Celebrating' },
  { emoji: '💭', label: 'Reflective' },
  { emoji: '🌈', label: 'Hopeful' },
];

interface DiaryEmojiPickerProps {
  selected: string;
  onSelect: (emoji: string) => void;
}

export const DiaryEmojiPicker = ({ selected, onSelect }: DiaryEmojiPickerProps) => {
  return (
    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
      {diaryMoodEmojis.map(({ emoji, label }) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          title={label}
          className={cn(
            "flex flex-col items-center gap-0.5 p-1.5 sm:p-2 rounded-lg transition-all text-center",
            selected === emoji
              ? 'bg-primary/20 scale-110 ring-2 ring-primary/30'
              : 'hover:bg-muted hover:scale-105'
          )}
        >
          <span className="text-xl sm:text-2xl">{emoji}</span>
          <span className="text-[9px] sm:text-[10px] text-muted-foreground leading-tight">{label}</span>
        </button>
      ))}
    </div>
  );
};
