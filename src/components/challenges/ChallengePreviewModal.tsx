import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format, parseISO, isValid } from 'date-fns';
import { Trophy, Target, Shield, Pencil, Trash2, RotateCcw, AlertTriangle, X, Check, Lock, LifeBuoy } from 'lucide-react';
import { ChallengeDuration } from '@/types';

interface Challenge {
  id: string;
  name: string;
  description: string | null;
  duration: ChallengeDuration;
  status: 'active' | 'completed' | 'failed';
  start_date: string;
  end_date: string;
  progress: number | null;
  rescues_used: number | null;
  rescues_allowed: number | null;
  created_at: string;
  is_locked?: boolean | null;
}

interface ChallengePreviewModalProps {
  challenge: Challenge | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  markedDays: number;
  totalDays: number;
  missedDays: number;
  onRestart?: (() => void) | undefined;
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

export const ChallengePreviewModal = ({
  challenge,
  open,
  onOpenChange,
  markedDays,
  totalDays,
  missedDays,
  onRestart,
}: ChallengePreviewModalProps) => {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', description: '' });

  const rescuesUsed = challenge?.rescues_used || 0;
  const rescuesAllowed = challenge?.rescues_allowed || 1;
  const progress = totalDays > 0 ? Math.min(((markedDays + rescuesUsed) / totalDays) * 100, 100) : 0;
  const isFailed = challenge?.status === 'failed';
  const isCompleted = challenge?.status === 'completed';
  const hasUsedRescue = rescuesUsed >= rescuesAllowed;
  const shouldAutoFail = hasUsedRescue && missedDays > rescuesAllowed;

  const updateChallenge = useMutation({
    mutationFn: async () => {
      if (!challenge) return;
      const { error } = await supabase
        .from('challenges')
        .update({
          name: editForm.name,
          description: editForm.description || null,
        })
        .eq('id', challenge.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      setIsEditing(false);
      toast.success('Challenge updated!');
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const deleteChallenge = useMutation({
    mutationFn: async () => {
      if (!challenge) return;
      // Delete daily marks first
      await supabase.from('challenge_daily_marks').delete().eq('challenge_id', challenge.id);
      // Delete challenge
      const { error } = await supabase.from('challenges').delete().eq('id', challenge.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      queryClient.invalidateQueries({ queryKey: ['challenge_daily_marks'] });
      onOpenChange(false);
      toast.success('Challenge deleted');
    },
    onError: () => toast.error('Failed to delete challenge'),
  });

  const markAsFailed = useMutation({
    mutationFn: async () => {
      if (!challenge) return;
      const { error } = await supabase
        .from('challenges')
        .update({ status: 'failed' })
        .eq('id', challenge.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.error('Challenge marked as failed');
    },
    onError: () => toast.error('Failed to update challenge'),
  });

  const useRescue = useMutation({
    mutationFn: async () => {
      if (!challenge) return;
      const { error } = await supabase
        .from('challenges')
        .update({ rescues_used: (challenge.rescues_used || 0) + 1 })
        .eq('id', challenge.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      toast.success('Rescue used! Keep going! 💪');
    },
    onError: () => toast.error('Failed to use rescue'),
  });

  const handleStartEdit = () => {
    if (!challenge) return;
    setEditForm({ name: challenge.name, description: challenge.description || '' });
    setIsEditing(true);
  };

  if (!challenge) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-card border-white/20 max-w-md mx-4 sm:mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isCompleted && <Trophy className="h-5 w-5 text-yellow-500" />}
            {isFailed && <AlertTriangle className="h-5 w-5 text-red-500" />}
            {!isCompleted && !isFailed && <Target className="h-5 w-5 text-primary" />}
            {isEditing ? 'Edit Challenge' : 'Challenge Details'}
          </DialogTitle>
          {!isEditing && (
            <DialogDescription>
              {challenge.duration.replace('_', ' ')} challenge
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {isEditing ? (
            <>
              <div>
                <Label className="text-sm">Name</Label>
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-sm">Description</Label>
                <Textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsEditing(false)}
                >
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => updateChallenge.mutate()}
                  disabled={!editForm.name}
                >
                  <Check className="h-4 w-4 mr-1" /> Save
                </Button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-semibold text-lg">{challenge.name}</h3>
              </div>

              {/* Why - The reason for this challenge */}
              {challenge.description && (
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-xs font-medium text-primary mb-1 flex items-center gap-1">
                    💡 Why I started this challenge
                  </p>
                  <p className="text-sm text-foreground">{challenge.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-muted-foreground text-xs">Started</p>
                  <p className="font-medium">{safeFormatDate(challenge.start_date, 'MMM d, yyyy')}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-muted-foreground text-xs">Ends</p>
                  <p className="font-medium">{safeFormatDate(challenge.end_date, 'MMM d, yyyy')}</p>
                </div>
              </div>

              {/* Progress */}
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>{markedDays + rescuesUsed} / {totalDays} days</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              {/* Status and Rescues */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-sm">Rescues</span>
                </div>
                <span className={`text-sm font-medium ${hasUsedRescue ? 'text-red-500' : 'text-green-500'}`}>
                  {rescuesAllowed - rescuesUsed} / {rescuesAllowed} left
                </span>
              </div>

              {/* Warning if rescue used and missing days */}
              {shouldAutoFail && challenge.status === 'active' && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-red-500">Challenge at risk!</p>
                      <p className="text-muted-foreground">
                        You've used your rescue and missed {missedDays} day(s). 
                        This challenge should be marked as failed.
                      </p>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="mt-2"
                        onClick={() => markAsFailed.mutate()}
                      >
                        Mark as Failed
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Failed challenge - restart suggestion */}
              {isFailed && onRestart && (
                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-start gap-2">
                    <RotateCcw className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-primary">Ready to try again?</p>
                      <p className="text-muted-foreground">
                        Don't give up! Start this challenge fresh with new motivation.
                      </p>
                      <Button
                        size="sm"
                        className="mt-2"
                        onClick={() => {
                          onRestart();
                          onOpenChange(false);
                        }}
                      >
                        <RotateCcw className="h-3 w-3 mr-1" /> Restart Challenge
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Status badge */}
              <div className="flex items-center justify-center">
                <span className={`px-4 py-2 rounded-full text-sm font-medium ${
                  isCompleted ? 'bg-green-500/20 text-green-500' :
                  isFailed ? 'bg-red-500/20 text-red-500' :
                  'bg-primary/20 text-primary'
                }`}>
                  {isCompleted ? '🏆 Completed' : isFailed ? '❌ Failed' : '🎯 Active'}
                </span>
              </div>

              {/* Actions */}
              {challenge.status === 'active' && (
                <div className="space-y-2 pt-2">
                  {/* Rescue button (always visible while active, even when locked) */}
                  {!hasUsedRescue && (
                    <Button
                      variant="outline"
                      className="w-full h-10 rounded-xl border-emerald-500/40 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 hover:text-emerald-400 transition-all shadow-xs hover:shadow-md hover:shadow-emerald-500/20"
                      onClick={() => useRescue.mutate()}
                      disabled={useRescue.isPending}
                    >
                      <LifeBuoy className="h-4 w-4 mr-2" />
                      Use Rescue ({rescuesAllowed - rescuesUsed} left)
                    </Button>
                  )}

                  <div className="flex gap-2">
                    {challenge.is_locked ? (
                      <>
                        <Button
                          variant="outline"
                          className="flex-1 h-10 rounded-xl border-amber-500/40 bg-amber-500/10 text-amber-500 cursor-not-allowed opacity-90"
                          disabled
                          title="Locked until target end date"
                        >
                          <Lock className="h-4 w-4 mr-1.5" /> Edit Locked
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 h-10 rounded-xl border-amber-500/40 bg-amber-500/10 text-amber-500 cursor-not-allowed opacity-90"
                          disabled
                          title="Locked until target end date"
                        >
                          <Lock className="h-4 w-4 mr-1.5" /> Delete Locked
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          className="flex-1 h-10 rounded-xl border-primary/30 hover:bg-primary/10 hover:text-primary hover:border-primary/50 transition-all shadow-xs hover:shadow-md"
                          onClick={handleStartEdit}
                        >
                          <Pencil className="h-4 w-4 mr-1.5" /> Edit
                        </Button>
                        {showDeleteConfirm ? (
                          <div className="flex-1 flex gap-1">
                            <Button
                              variant="destructive"
                              className="flex-1 h-10 rounded-xl"
                              onClick={() => deleteChallenge.mutate()}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="outline"
                              className="h-10 rounded-xl"
                              onClick={() => setShowDeleteConfirm(false)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            className="flex-1 h-10 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-all shadow-xs hover:shadow-md"
                            onClick={() => setShowDeleteConfirm(true)}
                          >
                            <Trash2 className="h-4 w-4 mr-1.5" /> Delete
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Delete for non-active */}
              {challenge.status !== 'active' && (
                <div className="pt-2">
                  {showDeleteConfirm ? (
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => deleteChallenge.mutate()}
                      >
                        Confirm Delete
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowDeleteConfirm(false)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className="w-full text-destructive hover:text-destructive"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Delete Challenge
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
