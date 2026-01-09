import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAppStore } from '@/store/appStore';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Moon, Sun, Volume2, VolumeX, Bell, BellOff, Download, Upload, Trash2, AlertTriangle } from 'lucide-react';

export const SettingsPage = () => {
  const { user, profile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { soundEnabled, setSoundEnabled } = useAppStore();
  const queryClient = useQueryClient();
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetKey, setResetKey] = useState('');
  const [resetReason, setResetReason] = useState('');

  const updateSettings = useMutation({
    mutationFn: async (settings: { dark_mode?: boolean; sound_enabled?: boolean; notifications_enabled?: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update(settings)
        .eq('id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const handleThemeChange = (isDark: boolean) => {
    setTheme(isDark ? 'dark' : 'light');
    updateSettings.mutate({ dark_mode: isDark });
  };

  const handleSoundChange = (enabled: boolean) => {
    setSoundEnabled(enabled);
    updateSettings.mutate({ sound_enabled: enabled });
  };

  const handleNotificationsChange = (enabled: boolean) => {
    updateSettings.mutate({ notifications_enabled: enabled });
  };

  const exportData = async () => {
    try {
      const [tasks, todos, expenses, diary, challenges, moods, proofs] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', user!.id),
        supabase.from('todos').select('*').eq('user_id', user!.id),
        supabase.from('expenses').select('*').eq('user_id', user!.id),
        supabase.from('diary_entries').select('*').eq('user_id', user!.id),
        supabase.from('challenges').select('*').eq('user_id', user!.id),
        supabase.from('moods').select('*').eq('user_id', user!.id),
        supabase.from('proof_images').select('*').eq('user_id', user!.id),
      ]);

      const exportData = {
        exported_at: new Date().toISOString(),
        user_id: user!.id,
        data: {
          tasks: tasks.data,
          todos: todos.data,
          expenses: expenses.data,
          diary_entries: diary.data,
          challenges: challenges.data,
          moods: moods.data,
          proof_images: proofs.data,
        },
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifesync-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('Data exported successfully!');
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  const resetAllData = async () => {
    if (resetKey !== profile?.secret_key) {
      toast.error('Invalid secret key');
      return;
    }

    if (!resetReason) {
      toast.error('Please provide a reason');
      return;
    }

    try {
      await Promise.all([
        supabase.from('task_completions').delete().eq('user_id', user!.id),
        supabase.from('tasks').delete().eq('user_id', user!.id),
        supabase.from('todos').delete().eq('user_id', user!.id),
        supabase.from('expenses').delete().eq('user_id', user!.id),
        supabase.from('diary_images').delete().in('entry_id', 
          (await supabase.from('diary_entries').select('id').eq('user_id', user!.id)).data?.map(e => e.id) || []
        ),
        supabase.from('diary_entries').delete().eq('user_id', user!.id),
        supabase.from('challenge_tasks').delete().in('challenge_id',
          (await supabase.from('challenges').select('id').eq('user_id', user!.id)).data?.map(c => c.id) || []
        ),
        supabase.from('challenges').delete().eq('user_id', user!.id),
        supabase.from('moods').delete().eq('user_id', user!.id),
        supabase.from('proof_images').delete().eq('user_id', user!.id),
        supabase.from('sessions').delete().eq('user_id', user!.id),
      ]);

      setIsResetOpen(false);
      setResetKey('');
      setResetReason('');
      queryClient.invalidateQueries();
      toast.success('All data has been reset');
    } catch (error) {
      toast.error('Failed to reset data');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Customize your experience</p>
      </div>

      {/* Appearance */}
      <GlassCard>
        <h3 className="font-semibold mb-4">Appearance</h3>
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            <div>
              <p className="font-medium">Dark Mode</p>
              <p className="text-sm text-muted-foreground">Toggle dark/light theme</p>
            </div>
          </div>
          <Switch
            checked={theme === 'dark'}
            onCheckedChange={handleThemeChange}
          />
        </div>
      </GlassCard>

      {/* Sound & Notifications */}
      <GlassCard>
        <h3 className="font-semibold mb-4">Sound & Notifications</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              <div>
                <p className="font-medium">Sound Effects</p>
                <p className="text-sm text-muted-foreground">Play sounds on actions</p>
              </div>
            </div>
            <Switch
              checked={soundEnabled}
              onCheckedChange={handleSoundChange}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              {profile?.notifications_enabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
              <div>
                <p className="font-medium">Notifications</p>
                <p className="text-sm text-muted-foreground">Receive push notifications</p>
              </div>
            </div>
            <Switch
              checked={profile?.notifications_enabled ?? true}
              onCheckedChange={handleNotificationsChange}
            />
          </div>
        </div>
      </GlassCard>

      {/* Data Management */}
      <GlassCard>
        <h3 className="font-semibold mb-4">Data Management</h3>
        <div className="space-y-4">
          <Button
            variant="outline"
            className="w-full justify-start gap-3"
            onClick={exportData}
          >
            <Download className="h-5 w-5" />
            Export All Data (JSON)
          </Button>

          <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start gap-3 text-destructive border-destructive/50 hover:bg-destructive/10"
              >
                <Trash2 className="h-5 w-5" />
                Reset All Data
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-card border-white/20">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Reset All Data
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <p className="text-muted-foreground">
                  This action will permanently delete all your tasks, todos, expenses, diary entries, challenges, and moods. This cannot be undone.
                </p>
                <div>
                  <Label>Enter your secret key to confirm</Label>
                  <Input
                    type="password"
                    value={resetKey}
                    onChange={e => setResetKey(e.target.value)}
                    placeholder="Your secret key"
                  />
                </div>
                <div>
                  <Label>Why are you resetting?</Label>
                  <Textarea
                    value={resetReason}
                    onChange={e => setResetReason(e.target.value)}
                    placeholder="Please provide a reason..."
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsResetOpen(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={resetAllData}
                    disabled={!resetKey || !resetReason}
                    className="flex-1"
                  >
                    Reset Everything
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </GlassCard>

      {/* Danger Zone */}
      <GlassCard className="border-destructive/30">
        <h3 className="font-semibold mb-4 text-destructive">Danger Zone</h3>
        <Button
          variant="destructive"
          className="w-full"
          onClick={signOut}
        >
          Sign Out
        </Button>
      </GlassCard>
    </div>
  );
};

export default SettingsPage;
