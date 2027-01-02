import { useMemo } from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { GlassCard } from '@/components/ui/GlassCard';
import { Calendar, CheckCircle, Target, BookOpen, Trophy, XCircle, AlertCircle } from 'lucide-react';
import { moodEmojis, MoodType } from '@/types';

interface Todo {
  id: string;
  text: string;
  due_date: string;
  is_completed: boolean | null;
}

interface Challenge {
  id: string;
  name: string;
  status: 'active' | 'completed' | 'failed';
  start_date: string;
  end_date: string;
}

interface DiaryEntry {
  id: string;
  subject: string;
  entry_date: string;
  emoji?: string | null;
}

interface Mood {
  mood: string;
  mood_date: string;
}

interface MonthEventsSummaryProps {
  todos: Todo[];
  challenges: Challenge[];
  diaryEntries: DiaryEntry[];
  moods: Mood[];
  monthLabel: string;
}

const safeFormatDate = (dateString: string | null | undefined, formatStr: string): string => {
  if (!dateString) return '';
  const parsed = parseISO(dateString);
  if (isValid(parsed)) return format(parsed, formatStr);
  const fallback = new Date(dateString);
  return isValid(fallback) ? format(fallback, formatStr) : '';
};

export const MonthEventsSummary = ({
  todos,
  challenges,
  diaryEntries,
  moods,
}: MonthEventsSummaryProps) => {
  const pendingTodos = useMemo(() => 
    todos.filter(t => !t.is_completed).slice(0, 5),
    [todos]
  );

  const activeChallenges = useMemo(() => 
    challenges.filter(c => c.status === 'active'),
    [challenges]
  );

  const completedChallenges = useMemo(() => 
    challenges.filter(c => c.status === 'completed'),
    [challenges]
  );

  const failedChallenges = useMemo(() => 
    challenges.filter(c => c.status === 'failed'),
    [challenges]
  );

  const moodSummary = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    moods.forEach(m => {
      moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
    });
    return Object.entries(moodCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [moods]);

  const hasContent = pendingTodos.length > 0 || 
    activeChallenges.length > 0 || 
    completedChallenges.length > 0 ||
    failedChallenges.length > 0 ||
    diaryEntries.length > 0 || 
    moods.length > 0;

  if (!hasContent) {
    return (
      <GlassCard className="p-4 text-center">
        <Calendar className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No events this month</p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="p-4 space-y-4">
      <h3 className="font-semibold flex items-center gap-2">
        <Calendar className="h-4 w-4 text-primary" />
        Month Summary
      </h3>

      {/* Pending Todos */}
      {pendingTodos.length > 0 && (
        <div>
          <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
            <AlertCircle className="h-4 w-4 text-orange-500" />
            Pending Todos ({todos.filter(t => !t.is_completed).length})
          </h4>
          <div className="space-y-1">
            {pendingTodos.map(todo => (
              <div key={todo.id} className="flex items-center gap-2 text-sm p-2 rounded-sm bg-muted/30">
                <div className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />
                <span className="truncate flex-1">{todo.text}</span>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {safeFormatDate(todo.due_date, 'MMM d')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Challenges */}
      {activeChallenges.length > 0 && (
        <div>
          <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
            <Target className="h-4 w-4 text-primary" />
            Active Challenges ({activeChallenges.length})
          </h4>
          <div className="space-y-1">
            {activeChallenges.map(challenge => (
              <div key={challenge.id} className="flex items-center gap-2 text-sm p-2 rounded-sm bg-primary/10">
                <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                <span className="truncate flex-1">{challenge.name}</span>
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  Ends {safeFormatDate(challenge.end_date, 'MMM d')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Challenges */}
      {completedChallenges.length > 0 && (
        <div>
          <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
            <Trophy className="h-4 w-4 text-green-500" />
            Completed Challenges ({completedChallenges.length})
          </h4>
          <div className="space-y-1">
            {completedChallenges.map(challenge => (
              <div key={challenge.id} className="flex items-center gap-2 text-sm p-2 rounded-sm bg-green-500/10">
                <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                <span className="truncate">{challenge.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Failed Challenges */}
      {failedChallenges.length > 0 && (
        <div>
          <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
            <XCircle className="h-4 w-4 text-red-500" />
            Failed Challenges ({failedChallenges.length})
          </h4>
          <div className="space-y-1">
            {failedChallenges.map(challenge => (
              <div key={challenge.id} className="flex items-center gap-2 text-sm p-2 rounded-sm bg-red-500/10">
                <XCircle className="h-3 w-3 text-red-500 flex-shrink-0" />
                <span className="truncate">{challenge.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Diary Entries Count */}
      {diaryEntries.length > 0 && (
        <div className="flex items-center justify-between p-2 rounded-sm bg-muted/30">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-purple-500" />
            <span className="text-sm">Diary Entries</span>
          </div>
          <span className="text-sm font-medium">{diaryEntries.length}</span>
        </div>
      )}

      {/* Mood Summary */}
      {moodSummary.length > 0 && (
        <div>
          <h4 className="text-sm font-medium mb-2">Top Moods</h4>
          <div className="flex flex-wrap gap-2">
            {moodSummary.map(([mood, count]) => (
              <div key={mood} className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted/50 text-xs">
                <span>{moodEmojis[mood as MoodType]?.emoji || '😊'}</span>
                <span className="capitalize">{mood}</span>
                <span className="text-muted-foreground">({count})</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassCard>
  );
};
