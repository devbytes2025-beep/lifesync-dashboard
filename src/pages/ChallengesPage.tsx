import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, eachDayOfInterval, isSameDay, parseISO, isValid, isAfter, startOfDay } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAudio } from '@/hooks/useAudio';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Celebration, MiniCelebration } from '@/components/ui/Celebration';
import { ChallengePreviewModal } from '@/components/challenges/ChallengePreviewModal';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import { toast } from 'sonner';
import { Plus, Trophy, Target, CheckCircle, XCircle, Flame, Shield, Eye, RotateCcw, Lock, LockOpen, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { ChallengeDuration, ChallengeStatus } from '@/types';
import { Database } from '@/integrations/supabase/types';

type ChallengeRow = Database['public']['Tables']['challenges']['Row'] & {
  rescues_used?: number;
  rescues_allowed?: number;
};

interface DailyMark {
  id: string;
  challenge_id: string;
  user_id: string;
  mark_date: string;
  created_at: string;
}

const durationDays: Record<ChallengeDuration, number> = {
  '3_days': 3,
  '7_days': 7,
  '21_days': 21,
  '30_days': 30,
  'mood': 0,
};

const safeFormatDate = (dateString: string | null | undefined, formatStr: string): string => {
  if (!dateString) return 'Unknown';
  const parsed = parseISO(dateString);
  if (isValid(parsed)) return format(parsed, formatStr);
  const fallback = new Date(dateString);
  return isValid(fallback) ? format(fallback, formatStr) : 'Unknown';
};

export const ChallengesPage = () => {
  const { user } = useAuth();
  const { playClick, playSuccess } = useAudio();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showMiniCelebration, setShowMiniCelebration] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeRow | null>(null);
  const [lockConfirmId, setLockConfirmId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: '7_days' as ChallengeDuration,
  });

  const { data: challenges = [], isLoading } = useQuery({
    queryKey: ['challenges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ChallengeRow[];
    },
    enabled: !!user,
  });

  const { data: dailyMarks = [] } = useQuery({
    queryKey: ['challenge_daily_marks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('challenge_daily_marks')
        .select('*');
      if (error) throw error;
      return data as DailyMark[];
    },
    enabled: !!user,
  });

  // Auto-finalize expired active challenges
  const finalizeMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ChallengeStatus }) => {
      const { error } = await supabase.from('challenges').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
    },
  });

  useEffect(() => {
    if (!challenges.length || !dailyMarks) return;
    const today = startOfDay(new Date());

    challenges.forEach(challenge => {
      if (challenge.status !== 'active') return;
      const endDate = parseISO(challenge.end_date);
      if (!isValid(endDate)) return;
      
      // If end_date has passed (today is after end_date)
      if (isAfter(today, startOfDay(endDate))) {
        const totalDays = durationDays[challenge.duration as ChallengeDuration];
        const marks = dailyMarks.filter(m => m.challenge_id === challenge.id);
        const markedCount = marks.length;
        const threshold = Math.ceil(totalDays * 0.8);
        const newStatus: ChallengeStatus = markedCount >= threshold ? 'completed' : 'failed';
        finalizeMutation.mutate({ id: challenge.id, status: newStatus });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenges, dailyMarks]);

  const createChallenge = useMutation({
    mutationFn: async () => {
      const days = durationDays[formData.duration];
      const endDate = addDays(new Date(), days);
      
      const { error } = await supabase.from('challenges').insert({
        user_id: user!.id,
        name: formData.name,
        description: formData.description || null,
        duration: formData.duration,
        end_date: format(endDate, 'yyyy-MM-dd'),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      setIsCreateOpen(false);
      setFormData({ name: '', description: '', duration: '7_days' });
      setShowMiniCelebration(true);
      toast.success('Challenge started! 🚀');
    },
    onError: () => toast.error('Failed to create challenge'),
  });

  const markDay = useMutation({
    mutationFn: async ({ challengeId, date }: { challengeId: string; date: Date }) => {
      const today = new Date();
      const threeDaysAgo = addDays(today, -3);
      if (date > today) throw new Error('Cannot mark future dates');
      if (date < threeDaysAgo && !isSameDay(date, threeDaysAgo)) throw new Error('Can only mark last 3 days');
      
      const { error } = await supabase.from('challenge_daily_marks').insert({
        challenge_id: challengeId,
        user_id: user!.id,
        mark_date: format(date, 'yyyy-MM-dd'),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge_daily_marks'] });
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      playSuccess();
      toast.success('Day marked! 🎉');
    },
    onError: (error: Error) => toast.error(error.message || 'Failed to mark day'),
  });

  const unmarkDay = useMutation({
    mutationFn: async ({ challengeId, date }: { challengeId: string; date: Date }) => {
      const today = new Date();
      const threeDaysAgo = addDays(today, -3);
      if (date > today) throw new Error('Cannot unmark future dates');
      if (date < threeDaysAgo && !isSameDay(date, threeDaysAgo)) throw new Error('Can only unmark last 3 days');
      
      const { error } = await supabase
        .from('challenge_daily_marks')
        .delete()
        .eq('challenge_id', challengeId)
        .eq('mark_date', format(date, 'yyyy-MM-dd'));
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge_daily_marks'] });
      toast.success('Mark removed');
    },
    onError: (error: Error) => toast.error(error.message || 'Failed to remove mark'),
  });

  const useRescue = useMutation({
    mutationFn: async (challengeId: string) => {
      const challenge = challenges.find(c => c.id === challengeId);
      if (!challenge) throw new Error('Challenge not found');
      const { error } = await supabase
        .from('challenges')
        .update({ rescues_used: (challenge.rescues_used || 0) + 1 })
        .eq('id', challengeId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Rescue used! Keep going! 💪');
    },
    onError: () => toast.error('Failed to use rescue'),
  });

  const lockChallenge = useMutation({
    mutationFn: async (challengeId: string) => {
      const { error } = await supabase
        .from('challenges')
        .update({ is_locked: true } as never)
        .eq('id', challengeId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      setLockConfirmId(null);
      toast.success('Challenge locked! No turning back 🔒');
    },
    onError: () => toast.error('Failed to lock challenge'),
  });

  const updateChallengeStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ChallengeStatus }) => {
      const { error } = await supabase.from('challenges').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      if (variables.status === 'completed') setShowCelebration(true);
      toast.success('Challenge updated!');
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const deleteChallenge = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('challenge_daily_marks').delete().eq('challenge_id', id);
      const { error } = await supabase.from('challenges').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      queryClient.invalidateQueries({ queryKey: ['challenge_daily_marks'] });
      setDeleteConfirmId(null);
      toast.success('Challenge removed');
    },
    onError: () => toast.error('Failed to remove challenge'),
  });

  const activeChallenges = challenges.filter(c => c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed');
  const failedChallenges = challenges.filter(c => c.status === 'failed');
  const finishedChallenges = challenges.filter(c => c.status !== 'active');

  const getChallengeMarks = (challengeId: string) => dailyMarks.filter(m => m.challenge_id === challengeId);

  const getChallengeDays = (challenge: ChallengeRow) => {
    const start = new Date(challenge.start_date);
    const end = new Date(challenge.end_date);
    return eachDayOfInterval({ start, end });
  };

  const isDateMarked = (challengeId: string, date: Date) => {
    return getChallengeMarks(challengeId).some(m => isSameDay(new Date(m.mark_date), date));
  };

  const getMissedDays = (challenge: ChallengeRow) => {
    const marks = getChallengeMarks(challenge.id);
    const days = getChallengeDays(challenge);
    const today = new Date();
    let missed = 0;
    for (const day of days) {
      if (day > today) continue;
      if (isSameDay(day, today)) continue;
      if (!marks.some(m => isSameDay(new Date(m.mark_date), day))) missed++;
    }
    return missed;
  };

  const canUseRescue = (challenge: ChallengeRow) => {
    const rescuesUsed = challenge.rescues_used || 0;
    const rescuesAllowed = challenge.rescues_allowed || 1;
    return rescuesUsed < rescuesAllowed && getMissedDays(challenge) > 0;
  };

  const isChallengeComplete = (challenge: ChallengeRow) => {
    const marks = getChallengeMarks(challenge.id);
    const totalDays = durationDays[challenge.duration as ChallengeDuration];
    const rescuesUsed = challenge.rescues_used || 0;
    return marks.length + rescuesUsed >= totalDays;
  };

  const getProgress = (challenge: ChallengeRow) => {
    const marks = getChallengeMarks(challenge.id);
    const totalDays = durationDays[challenge.duration as ChallengeDuration];
    const rescuesUsed = challenge.rescues_used || 0;
    return Math.min(((marks.length + rescuesUsed) / totalDays) * 100, 100);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <Celebration show={showCelebration} onComplete={() => setShowCelebration(false)} />
      <MiniCelebration show={showMiniCelebration} onComplete={() => setShowMiniCelebration(false)} />
      
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Challenges</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Push yourself to new heights</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto" onClick={playClick}>
              <Plus className="h-4 w-4" /> New Challenge
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto">
            <DialogHeader>
              <DialogTitle>Create Challenge</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-sm">Challenge Name</Label>
                <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., 30 Days of Coding" className="mt-1" />
              </div>
              <div>
                <Label className="text-sm">Description (optional)</Label>
                <Textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="What's your goal?" className="mt-1" />
              </div>
              <div>
                <Label className="text-sm">Duration</Label>
                <Select value={formData.duration} onValueChange={(v: ChallengeDuration) => setFormData({ ...formData, duration: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3_days">3 Days</SelectItem>
                    <SelectItem value="7_days">7 Days</SelectItem>
                    <SelectItem value="21_days">21 Days</SelectItem>
                    <SelectItem value="30_days">30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-xs sm:text-sm flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary flex-shrink-0" />
                <span>You get 1 rescue to use if you miss a day!</span>
              </div>
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs sm:text-sm">
                <p className="font-medium text-primary mb-1">📊 How success is calculated:</p>
                <p className="text-muted-foreground">Mark at least <strong>80%</strong> of the days to succeed. After the duration ends, the challenge auto-finalizes.</p>
              </div>
              <Button onClick={() => { playClick(); createChallenge.mutate(); }} disabled={!formData.name} className="w-full">
                Start Challenge
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-primary/10 flex-shrink-0">
            <Target className="h-4 w-4 sm:h-6 sm:w-6 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{activeChallenges.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Active</p>
          </div>
        </GlassCard>
        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-green-500/10 flex-shrink-0">
            <Trophy className="h-4 w-4 sm:h-6 sm:w-6 text-green-500" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{completedChallenges.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Won</p>
          </div>
        </GlassCard>
        <GlassCard className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-orange-500/10 flex-shrink-0">
            <Flame className="h-4 w-4 sm:h-6 sm:w-6 text-orange-500" />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-2xl font-bold">{challenges.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
          </div>
        </GlassCard>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto">
          <TabsTrigger value="active" className="text-xs sm:text-sm py-2">Active ({activeChallenges.length})</TabsTrigger>
          <TabsTrigger value="completed" className="text-xs sm:text-sm py-2">Done ({completedChallenges.length})</TabsTrigger>
          <TabsTrigger value="records" className="text-xs sm:text-sm py-2">Records</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          {activeChallenges.length === 0 ? (
            <GlassCard className="text-center py-8 sm:py-12">
              <Target className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">No active challenges. Start one!</p>
            </GlassCard>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              <AnimatePresence>
                {activeChallenges.map(challenge => {
                  const progress = getProgress(challenge);
                  const marks = getChallengeMarks(challenge.id);
                  const totalDays = durationDays[challenge.duration as ChallengeDuration];
                  const missedDays = getMissedDays(challenge);
                  const rescuesUsed = challenge.rescues_used || 0;
                  const rescuesAllowed = challenge.rescues_allowed || 1;
                  const isComplete = isChallengeComplete(challenge);
                  
                  return (
                    <motion.div key={challenge.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -100 }}>
                      <GlassCard className="p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4 mb-3 sm:mb-4">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-semibold truncate">{challenge.name}</h3>
                            {challenge.description && <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2">{challenge.description}</p>}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setSelectedChallenge(challenge)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <span className="px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm bg-primary/10 text-primary flex items-center gap-1">
                              <Shield className="h-3 w-3" />
                              {rescuesAllowed - rescuesUsed}
                            </span>
                          </div>
                        </div>
                        
                        <div className="mb-3 sm:mb-4">
                          <div className="flex justify-between text-xs sm:text-sm mb-1">
                            <span>{marks.length + rescuesUsed} / {totalDays} days</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-1.5 sm:h-2" />
                        </div>

                        {/* Daily Marks Calendar */}
                        <div className="mb-3 sm:mb-4">
                          <Label className="mb-2 block text-xs sm:text-sm">Daily Progress (click to mark/unmark - today & past 3 days only)</Label>
                          <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {getChallengeDays(challenge).map((day, idx) => {
                              const isMarked = isDateMarked(challenge.id, day);
                              const today = new Date();
                              const isTodayDate = isSameDay(day, today);
                              const threeDaysAgo = addDays(today, -3);
                              const isPast = day < today && !isTodayDate;
                              const isFuture = day > today;
                              const isWithinRange = !isFuture && day >= threeDaysAgo;
                              const canMark = isWithinRange && !isMarked;
                              const canUnmark = isWithinRange && isMarked;
                              const canInteract = canMark || canUnmark;
                              
                              return (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    if (isFuture) { toast.error('Cannot mark future dates'); return; }
                                    if (!isWithinRange) { toast.error('Can only modify last 3 days'); return; }
                                    if (isMarked) unmarkDay.mutate({ challengeId: challenge.id, date: day });
                                    else markDay.mutate({ challengeId: challenge.id, date: day });
                                  }}
                                  disabled={isFuture}
                                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex flex-col items-center justify-center text-[10px] sm:text-xs font-medium transition-all ${
                                    isMarked ? 'bg-green-500 text-white' 
                                    : isPast && !isMarked ? 'bg-red-500/70 text-white'
                                    : isTodayDate ? 'bg-primary/20 text-primary ring-2 ring-primary'
                                    : 'bg-muted text-muted-foreground'
                                  } ${canInteract ? 'hover:scale-110 cursor-pointer' : isFuture ? 'opacity-50 cursor-not-allowed' : 'cursor-default'}`}
                                >
                                  <span>{format(day, 'd')}</span>
                                  <span className="text-[8px] sm:text-[10px]">{format(day, 'EEE').charAt(0)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 flex-wrap">
                          {isComplete && (
                            <Button size="sm" className="gap-1 text-xs sm:text-sm" onClick={() => updateChallengeStatus.mutate({ id: challenge.id, status: 'completed' })}>
                              <Trophy className="h-3 w-3 sm:h-4 sm:w-4" /> Complete
                            </Button>
                          )}
                          {canUseRescue(challenge) && (
                            <Button size="sm" variant="outline" className="gap-1 text-xs sm:text-sm" onClick={() => useRescue.mutate(challenge.id)}>
                              <Shield className="h-3 w-3 sm:h-4 sm:w-4" /> Rescue
                            </Button>
                          )}
                          {(challenge as ChallengeRow & { is_locked?: boolean }).is_locked ? (
                            <Button size="sm" variant="outline" disabled className="gap-1 text-xs sm:text-sm border-amber-500/40 text-amber-500">
                              <Lock className="h-3 w-3 sm:h-4 sm:w-4" /> Locked
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="gap-1 text-xs sm:text-sm" onClick={() => { playClick(); setLockConfirmId(challenge.id); }}>
                              <LockOpen className="h-3 w-3 sm:h-4 sm:w-4" /> Lock
                            </Button>
                          )}
                        </div>
                      </GlassCard>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-4">
          {completedChallenges.length === 0 ? (
            <GlassCard className="text-center py-8 sm:py-12">
              <Trophy className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">No completed challenges yet. Keep going!</p>
            </GlassCard>
          ) : (
            <div className="space-y-2 sm:space-y-3">
              {completedChallenges.map(challenge => (
                <GlassCard key={challenge.id} className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setSelectedChallenge(challenge)}>
                  <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm sm:text-base truncate">{challenge.name}</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {challenge.duration.replace('_', ' ')} • Completed on {safeFormatDate(challenge.updated_at, 'MMM d, yyyy')}
                    </p>
                  </div>
                  <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-500 flex-shrink-0" />
                </GlassCard>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="records" className="mt-4 space-y-4">
          {/* Summary Stats */}
          <GlassCard className="p-4">
            <h3 className="font-semibold mb-4 text-sm sm:text-base">Summary</h3>
            <div className="space-y-3 sm:space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Total Challenges</span>
                <span className="font-bold">{challenges.length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Completed</span>
                <span className="font-bold text-green-500">{completedChallenges.length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Failed</span>
                <span className="font-bold text-red-500">{failedChallenges.length}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Success Rate</span>
                <span className="font-bold text-primary">
                  {finishedChallenges.length > 0
                    ? Math.round((completedChallenges.length / finishedChallenges.length) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </GlassCard>

          {/* All Challenges Score Table */}
          <GlassCard className="p-4">
            <h3 className="font-semibold mb-3 text-sm sm:text-base flex items-center gap-2">
              📋 All Challenge Records
            </h3>
            {finishedChallenges.length === 0 ? (
              <p className="text-xs sm:text-sm text-muted-foreground text-center py-4">No finished challenges yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-muted">
                      <th className="text-left py-2 px-1 text-muted-foreground font-medium">#</th>
                      <th className="text-left py-2 px-1 text-muted-foreground font-medium">Challenge</th>
                      <th className="text-left py-2 px-1 text-muted-foreground font-medium hidden sm:table-cell">Why</th>
                      <th className="text-center py-2 px-1 text-muted-foreground font-medium">✅</th>
                      <th className="text-center py-2 px-1 text-muted-foreground font-medium">❌</th>
                      <th className="text-center py-2 px-1 text-muted-foreground font-medium">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {finishedChallenges.map((challenge, index) => {
                      const totalDays = durationDays[challenge.duration as ChallengeDuration];
                      const markedCount = getChallengeMarks(challenge.id).length;
                      const unmarkedCount = totalDays - markedCount;
                      const isSuccess = challenge.status === 'completed';
                      
                      return (
                        <tr key={challenge.id} className="border-b border-muted/50 hover:bg-muted/30 cursor-pointer" onClick={() => setSelectedChallenge(challenge)}>
                          <td className="py-2 px-1 text-muted-foreground">{index + 1}</td>
                          <td className="py-2 px-1 font-medium max-w-[120px] truncate">{challenge.name}</td>
                          <td className="py-2 px-1 text-muted-foreground max-w-[150px] truncate hidden sm:table-cell">{challenge.description || '—'}</td>
                          <td className="py-2 px-1 text-center font-medium text-green-500">{markedCount}</td>
                          <td className="py-2 px-1 text-center font-medium text-red-500">{unmarkedCount}</td>
                          <td className="py-2 px-1 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium ${
                              isSuccess ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                            }`}>
                              {isSuccess ? '🏆 Success' : '❌ Failed'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>

          {/* Failed challenges with restart */}
          {failedChallenges.length > 0 && (
            <GlassCard className="p-4">
              <h3 className="font-semibold mb-3 text-sm sm:text-base flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                Failed - Ready to Restart?
              </h3>
              <div className="space-y-2">
                {failedChallenges.map(challenge => (
                  <div key={challenge.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-red-500/10">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                      <span className="text-sm truncate">{challenge.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => {
                        setFormData({ name: challenge.name, description: challenge.description || '', duration: challenge.duration as ChallengeDuration });
                        setIsCreateOpen(true);
                      }}>
                        <RotateCcw className="h-3 w-3" /> Restart
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteConfirmId(challenge.id)}>
                        <Trash2 className="h-3 w-3" /> Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </TabsContent>
      </Tabs>

      {/* Challenge Preview Modal */}
      <ChallengePreviewModal
        challenge={selectedChallenge}
        open={!!selectedChallenge}
        onOpenChange={(open) => !open && setSelectedChallenge(null)}
        markedDays={selectedChallenge ? getChallengeMarks(selectedChallenge.id).length : 0}
        totalDays={selectedChallenge ? durationDays[selectedChallenge.duration as ChallengeDuration] : 0}
        missedDays={selectedChallenge ? getMissedDays(selectedChallenge) : 0}
        onRestart={selectedChallenge?.status === 'failed' ? () => {
          setFormData({ name: selectedChallenge.name, description: selectedChallenge.description || '', duration: selectedChallenge.duration as ChallengeDuration });
          setIsCreateOpen(true);
        } : undefined}
      />

      {/* Lock Confirmation Dialog */}
      <AlertDialog open={!!lockConfirmId} onOpenChange={(open) => !open && setLockConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-amber-500" /> Lock this challenge?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Once locked, you <strong>cannot delete</strong> this challenge until its target end date is reached. This is a commitment to yourself — are you sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => playClick()}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (lockConfirmId) lockChallenge.mutate(lockConfirmId); }}
              className="bg-amber-500 hover:bg-amber-600 text-white"
            >
              <Lock className="h-4 w-4 mr-1" /> Confirm Lock
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        open={!!deleteConfirmId}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
        onConfirm={() => { if (deleteConfirmId) deleteChallenge.mutate(deleteConfirmId); }}
        title="Remove this failed challenge?"
        description="This will permanently delete the challenge and all its daily marks. This action cannot be undone."
        confirmText="Remove"
      />
    </div>
  );
};

export default ChallengesPage;
