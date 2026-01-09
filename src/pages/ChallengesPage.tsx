import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { Plus, Trophy, Target, CheckCircle, XCircle, Flame } from 'lucide-react';
import { ChallengeDuration, ChallengeStatus } from '@/types';
import { Database } from '@/integrations/supabase/types';

type ChallengeRow = Database['public']['Tables']['challenges']['Row'];

const durationDays: Record<ChallengeDuration, number> = {
  '3_days': 3,
  '7_days': 7,
  '21_days': 21,
  '30_days': 30,
  'mood': 0,
};

export const ChallengesPage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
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
      toast.success('Challenge started! 🚀');
    },
    onError: () => toast.error('Failed to create challenge'),
  });

  const updateChallengeStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ChallengeStatus }) => {
      const { error } = await supabase.from('challenges').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Challenge updated!');
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const activeChallenges = challenges.filter(c => c.status === 'active');
  const completedChallenges = challenges.filter(c => c.status === 'completed');
  const failedChallenges = challenges.filter(c => c.status === 'failed');

  const calculateProgress = (challenge: ChallengeRow) => {
    const start = new Date(challenge.start_date);
    const end = new Date(challenge.end_date);
    const now = new Date();
    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    return Math.min(Math.max((elapsed / total) * 100, 0), 100);
  };

  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    return Math.max(Math.ceil(diff / (1000 * 60 * 60 * 24)), 0);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Challenges</h1>
          <p className="text-muted-foreground">Push yourself to new heights</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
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
              <Button onClick={() => createChallenge.mutate()} disabled={!formData.name} className="w-full">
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
                  const progress = calculateProgress(challenge);
                  const daysLeft = getDaysRemaining(challenge.end_date);
                  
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
                          <span className="px-3 py-1 rounded-full text-sm bg-primary/10 text-primary">
                            {daysLeft} days left
                          </span>
                        </div>
                        
                        <div className="mb-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span>Progress</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} />
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            className="flex-1 gap-2 text-green-500"
                            onClick={() => updateChallengeStatus.mutate({ id: challenge.id, status: 'completed' })}
                          >
                            <CheckCircle className="h-4 w-4" /> Complete
                          </Button>
                          <Button
                            variant="outline"
                            className="flex-1 gap-2 text-destructive"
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
