import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, differenceInDays, eachDayOfInterval, isSameDay } from 'date-fns';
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
import { toast } from 'sonner';
import { Plus, Trophy, Target, CheckCircle, XCircle, Flame, Calendar, Shield } from 'lucide-react';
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

export const ChallengesPage = () => {
  const { user } = useAuth();
  const { playClick, playSuccess, playCelebration } = useAudio();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeRow | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showMiniCelebration, setShowMiniCelebration] = useState(false);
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
    onError: () => toast.error('Failed to mark day'),
  });

  const unmarkDay = useMutation({
    mutationFn: async ({ challengeId, date }: { challengeId: string; date: Date }) => {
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
    onError: () => toast.error('Failed to remove mark'),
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

  const updateChallengeStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ChallengeStatus }) => {
      const { error } = await supabase.from('challenges').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      setSelectedChallenge(null);
      if (variables.status === 'completed') {
        setShowCelebration(true);
      }
      toast.success('Challenge updated!');
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const activeChallenges = challenges.filter(c => c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed');
  const failedChallenges = challenges.filter(c => c.status === 'failed');

  const getChallengeMarks = (challengeId: string) => {
    return dailyMarks.filter(m => m.challenge_id === challengeId);
  };

  const getChallengeDays = (challenge: ChallengeRow) => {
    const start = new Date(challenge.start_date);
    const end = new Date(challenge.end_date);
    return eachDayOfInterval({ start, end });
  };

  const isDateMarked = (challengeId: string, date: Date) => {
    const marks = getChallengeMarks(challengeId);
    return marks.some(m => isSameDay(new Date(m.mark_date), date));
  };

  const getMissedDays = (challenge: ChallengeRow) => {
    const marks = getChallengeMarks(challenge.id);
    const days = getChallengeDays(challenge);
    const today = new Date();
    
    let missed = 0;
    for (const day of days) {
      if (day > today) continue;
      const isMarked = marks.some(m => isSameDay(new Date(m.mark_date), day));
      if (!isMarked) missed++;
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
    <div className="space-y-6">
      <Celebration show={showCelebration} onComplete={() => setShowCelebration(false)} />
      <MiniCelebration show={showMiniCelebration} onComplete={() => setShowMiniCelebration(false)} />
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Challenges</h1>
          <p className="text-muted-foreground">Push yourself to new heights</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={playClick}>
              <Plus className="h-4 w-4" /> New Challenge
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle>Create Challenge</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Challenge Name</Label>
                <Input
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., 30 Days of Coding"
                />
              </div>
              <div>
                <Label>Description (optional)</Label>
                <Textarea
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What's your goal?"
                />
              </div>
              <div>
                <Label>Duration</Label>
                <Select value={formData.duration} onValueChange={(v: ChallengeDuration) => setFormData({ ...formData, duration: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3_days">3 Days</SelectItem>
                    <SelectItem value="7_days">7 Days</SelectItem>
                    <SelectItem value="21_days">21 Days</SelectItem>
                    <SelectItem value="30_days">30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-sm flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span>You get 1 rescue to use if you miss a day!</span>
              </div>
              <Button onClick={() => { playClick(); createChallenge.mutate(); }} disabled={!formData.name} className="w-full">
                Start Challenge
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <Target className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-bold">{activeChallenges.length}</p>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10">
            <Trophy className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{completedChallenges.length}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-orange-500/10">
            <Flame className="h-6 w-6 text-orange-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{challenges.length}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </div>
        </GlassCard>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active">Active ({activeChallenges.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedChallenges.length})</TabsTrigger>
          <TabsTrigger value="records">Records</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          {activeChallenges.length === 0 ? (
            <GlassCard className="text-center py-12">
              <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active challenges. Start one!</p>
            </GlassCard>
          ) : (
            <div className="space-y-4">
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
                    <motion.div
                      key={challenge.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                    >
                      <GlassCard>
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold">{challenge.name}</h3>
                            {challenge.description && (
                              <p className="text-sm text-muted-foreground mt-1">{challenge.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 rounded-full text-sm bg-primary/10 text-primary flex items-center gap-1">
                              <Shield className="h-3 w-3" />
                              {rescuesAllowed - rescuesUsed} rescue
                            </span>
                          </div>
                        </div>
                        
                        <div className="mb-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{marks.length + rescuesUsed} / {totalDays} days</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} />
                        </div>

                        {/* Daily Marks Calendar */}
                        <div className="mb-4">
                          <Label className="mb-2 block">Daily Progress</Label>
                          <div className="flex flex-wrap gap-2">
                            {getChallengeDays(challenge).map((day, idx) => {
                              const isMarked = isDateMarked(challenge.id, day);
                              const isToday = isSameDay(day, new Date());
                              const isPast = day < new Date() && !isToday;
                              const isFuture = day > new Date();
                              
                              return (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    if (isFuture) return;
                                    if (isMarked) {
                                      unmarkDay.mutate({ challengeId: challenge.id, date: day });
                                    } else {
                                      markDay.mutate({ challengeId: challenge.id, date: day });
                                    }
                                  }}
                                  disabled={isFuture}
                                  className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all ${
                                    isMarked 
                                      ? 'bg-green-500 text-white' 
                                      : isPast && !isMarked
                                        ? 'bg-red-500/20 text-red-500'
                                        : isToday
                                          ? 'bg-primary/20 text-primary ring-2 ring-primary'
                                          : 'bg-muted text-muted-foreground'
                                  } ${!isFuture ? 'hover:scale-110 cursor-pointer' : 'opacity-50'}`}
                                >
                                  <span>{format(day, 'd')}</span>
                                  <span className="text-[10px]">{format(day, 'EEE')}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2 flex-wrap">
                          {isComplete && (
                            <Button
                              className="flex-1 gap-2 bg-green-500 hover:bg-green-600"
                              onClick={() => updateChallengeStatus.mutate({ id: challenge.id, status: 'completed' })}
                            >
                              <Trophy className="h-4 w-4" /> Complete Challenge!
                            </Button>
                          )}
                          
                          {canUseRescue(challenge) && !isComplete && (
                            <Button
                              variant="outline"
                              className="flex-1 gap-2"
                              onClick={() => useRescue.mutate(challenge.id)}
                            >
                              <Shield className="h-4 w-4" /> Use Rescue ({missedDays} missed)
                            </Button>
                          )}
                          
                          <Button
                            variant="outline"
                            className="gap-2 text-destructive"
                            onClick={() => updateChallengeStatus.mutate({ id: challenge.id, status: 'failed' })}
                          >
                            <XCircle className="h-4 w-4" /> Give Up
                          </Button>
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
            <GlassCard className="text-center py-12">
              <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Complete a challenge to see it here!</p>
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {completedChallenges.map(challenge => (
                <GlassCard key={challenge.id}>
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-full bg-green-500/10">
                      <Trophy className="h-6 w-6 text-green-500" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{challenge.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        Completed • {challenge.duration.replace('_', ' ')}
                        {(challenge.rescues_used || 0) > 0 && ` • Used ${challenge.rescues_used} rescue`}
                      </p>
                    </div>
                    <CheckCircle className="h-6 w-6 text-green-500" />
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="records" className="mt-4">
          <GlassCard>
            <h3 className="font-semibold mb-4">Challenge Statistics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                <span>Total Challenges</span>
                <span className="font-bold">{challenges.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-green-500/10">
                <span>Completed</span>
                <span className="font-bold text-green-500">{completedChallenges.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-red-500/10">
                <span>Failed</span>
                <span className="font-bold text-red-500">{failedChallenges.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-primary/10">
                <span>Success Rate</span>
                <span className="font-bold text-primary">
                  {challenges.length > 0 
                    ? Math.round((completedChallenges.length / (completedChallenges.length + failedChallenges.length || 1)) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </GlassCard>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ChallengesPage;
