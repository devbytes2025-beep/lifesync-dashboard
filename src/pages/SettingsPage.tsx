import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useAppStore } from '@/store/appStore';
import { useAudio } from '@/hooks/useAudio';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { MiniCelebration } from '@/components/ui/Celebration';
import { toast } from 'sonner';
import { Moon, Sun, Volume2, VolumeX, Bell, BellOff, Download, Upload, Trash2, AlertTriangle, FileUp, LogOut } from 'lucide-react';
import { ThemeCustomizer } from '@/components/settings/ThemeCustomizer';

interface ExportData {
  exported_at: string;
  user_id: string;
  data: {
    tasks: any[];
    todos: any[];
    expenses: any[];
    diary_entries: any[];
    challenges: any[];
    moods: any[];
    proof_images: any[];
  };
}

export const SettingsPage = () => {
  const { user, profile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { soundEnabled, setSoundEnabled } = useAppStore();
  const { playClick, playSuccess, playError } = useAudio();
  const queryClient = useQueryClient();
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [resetKey, setResetKey] = useState('');
  const [resetReason, setResetReason] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importData, setImportData] = useState<ExportData | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    playClick();
    setTheme(isDark ? 'dark' : 'light');
    updateSettings.mutate({ dark_mode: isDark });
  };

  const handleSoundChange = (enabled: boolean) => {
    playClick();
    setSoundEnabled(enabled);
    updateSettings.mutate({ sound_enabled: enabled });
  };

  const handleNotificationsChange = (enabled: boolean) => {
    playClick();
    updateSettings.mutate({ notifications_enabled: enabled });
  };

  const exportData = async () => {
    playClick();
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

      const exportDataObj: ExportData = {
        exported_at: new Date().toISOString(),
        user_id: user!.id,
        data: {
          tasks: tasks.data || [],
          todos: todos.data || [],
          expenses: expenses.data || [],
          diary_entries: diary.data || [],
          challenges: challenges.data || [],
          moods: moods.data || [],
          proof_images: proofs.data || [],
        },
      };

      const blob = new Blob([JSON.stringify(exportDataObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifesync-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      playSuccess();
      toast.success('Data exported successfully!');
    } catch (error) {
      playError();
      toast.error('Failed to export data');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      playError();
      toast.error('Please select a JSON file');
      return;
    }

    setImportFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string) as ExportData;
        
        if (!data.user_id || !data.data) {
          playError();
          toast.error('Invalid export file format');
          return;
        }

        if (data.user_id !== user!.id) {
          playError();
          toast.error('This export file belongs to a different user. You can only import your own data.');
          setImportFile(null);
          return;
        }

        setImportData(data);
        playClick();
        setIsImportOpen(true);
      } catch (error) {
        playError();
        toast.error('Failed to parse export file');
      }
    };
    reader.readAsText(file);
  };

  const importUserData = async () => {
    if (!importData) return;

    playClick();
    try {
      const { data: dataToImport } = importData;

      if (dataToImport.tasks?.length > 0) {
        const tasksToInsert = dataToImport.tasks.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('tasks').insert(tasksToInsert);
      }

      if (dataToImport.todos?.length > 0) {
        const todosToInsert = dataToImport.todos.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('todos').insert(todosToInsert);
      }

      if (dataToImport.expenses?.length > 0) {
        const expensesToInsert = dataToImport.expenses.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('expenses').insert(expensesToInsert);
      }

      if (dataToImport.diary_entries?.length > 0) {
        const diaryToInsert = dataToImport.diary_entries.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('diary_entries').insert(diaryToInsert);
      }

      if (dataToImport.challenges?.length > 0) {
        const challengesToInsert = dataToImport.challenges.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('challenges').insert(challengesToInsert);
      }

      if (dataToImport.moods?.length > 0) {
        const moodsToInsert = dataToImport.moods.map(({ id, user_id, ...rest }) => ({
          ...rest,
          user_id: user!.id,
        }));
        await supabase.from('moods').insert(moodsToInsert);
      }

      queryClient.invalidateQueries();
      setIsImportOpen(false);
      setImportFile(null);
      setImportData(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      setShowCelebration(true);
      toast.success('Data imported successfully!');
    } catch (error) {
      playError();
      toast.error('Failed to import data');
    }
  };

  const resetAllData = async () => {
    playClick();
    
    // Server-side secret key validation
    const { data: isValid, error: validateError } = await supabase.rpc('validate_secret_key', {
      _user_id: user!.id,
      _candidate_key: resetKey,
    });

    if (validateError || !isValid) {
      playError();
      toast.error('Invalid secret key');
      return;
    }

    if (!resetReason) {
      playError();
      toast.error('Please provide a reason');
      return;
    }

    try {
      const userId = user!.id;

      // Step 1: Delete child records that depend on parent tables
      const [diaryEntries, challenges, tasks] = await Promise.all([
        supabase.from('diary_entries').select('id').eq('user_id', userId),
        supabase.from('challenges').select('id').eq('user_id', userId),
        supabase.from('tasks').select('id').eq('user_id', userId),
      ]);

      const entryIds = diaryEntries.data?.map(e => e.id) || [];
      const challengeIds = challenges.data?.map(c => c.id) || [];
      const taskIds = tasks.data?.map(t => t.id) || [];

      // Step 2: Delete all child/junction records first
      await Promise.all([
        ...(entryIds.length ? [supabase.from('diary_images').delete().in('entry_id', entryIds)] : []),
        ...(challengeIds.length ? [
          supabase.from('challenge_tasks').delete().in('challenge_id', challengeIds),
          supabase.from('challenge_daily_marks').delete().in('challenge_id', challengeIds),
        ] : []),
        ...(taskIds.length ? [
          supabase.from('task_completions').delete().in('task_id', taskIds),
          supabase.from('streak_break_explanations').delete().in('task_id', taskIds),
        ] : []),
        supabase.from('user_affirmations').delete().eq('user_id', userId),
        supabase.from('user_badges').delete().eq('user_id', userId),
        supabase.from('xp_history').delete().eq('user_id', userId),
      ]);

      // Step 3: Delete parent records
      await Promise.all([
        supabase.from('tasks').delete().eq('user_id', userId),
        supabase.from('todos').delete().eq('user_id', userId),
        supabase.from('expenses').delete().eq('user_id', userId),
        supabase.from('diary_entries').delete().eq('user_id', userId),
        supabase.from('challenges').delete().eq('user_id', userId),
        supabase.from('moods').delete().eq('user_id', userId),
        supabase.from('proof_images').delete().eq('user_id', userId),
        supabase.from('sessions').delete().eq('user_id', userId),
        supabase.from('user_gamification').delete().eq('user_id', userId),
      ]);

      setIsResetOpen(false);
      setResetKey('');
      setResetReason('');
      queryClient.invalidateQueries();
      playSuccess();
      toast.success('All data has been reset');
    } catch (error) {
      playError();
      toast.error('Failed to reset data');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-2xl mx-auto">
      <MiniCelebration show={showCelebration} onComplete={() => setShowCelebration(false)} />
      
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>
        <p className="text-sm sm:text-base text-muted-foreground">Customize your experience</p>
      </div>

      {/* Accent Color */}
      <ThemeCustomizer />

      {/* Appearance */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Appearance</h3>
        <div className="flex items-center justify-between py-2 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3">
            {theme === 'dark' ? <Moon className="h-4 w-4 sm:h-5 sm:w-5" /> : <Sun className="h-4 w-4 sm:h-5 sm:w-5" />}
            <div>
              <p className="font-medium text-sm sm:text-base">Dark Mode</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Toggle dark/light theme</p>
            </div>
          </div>
          <Switch
            checked={theme === 'dark'}
            onCheckedChange={handleThemeChange}
          />
        </div>
      </GlassCard>

      {/* Sound & Notifications */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Sound & Notifications</h3>
        <div className="space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between py-2 sm:py-3">
            <div className="flex items-center gap-2 sm:gap-3">
              {soundEnabled ? <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" /> : <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />}
              <div>
                <p className="font-medium text-sm sm:text-base">Sound Effects</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Play sounds on actions</p>
              </div>
            </div>
            <Switch
              checked={soundEnabled}
              onCheckedChange={handleSoundChange}
            />
          </div>

          <div className="flex items-center justify-between py-2 sm:py-3">
            <div className="flex items-center gap-2 sm:gap-3">
              {profile?.notifications_enabled ? <Bell className="h-4 w-4 sm:h-5 sm:w-5" /> : <BellOff className="h-4 w-4 sm:h-5 sm:w-5" />}
              <div>
                <p className="font-medium text-sm sm:text-base">Notifications</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Receive push notifications</p>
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
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Data Management</h3>
        <div className="space-y-3 sm:space-y-4">
          <Button
            variant="outline"
            className="w-full justify-start gap-2 sm:gap-3 text-sm"
            onClick={exportData}
          >
            <Download className="h-4 w-4 sm:h-5 sm:w-5" />
            Export All Data (JSON)
          </Button>

          {/* Import Data */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileSelect}
            />
            <Button
              variant="outline"
              className="w-full justify-start gap-2 sm:gap-3 text-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
              Import Data (JSON)
            </Button>
            <p className="text-xs text-muted-foreground mt-1 ml-1">
              Only import files from your own account
            </p>
          </div>

          <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
            <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-primary text-sm sm:text-base">
                  <FileUp className="h-4 w-4 sm:h-5 sm:w-5" />
                  Import Data
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <p className="text-muted-foreground text-sm">
                  You're about to import data from: <span className="font-medium break-all">{importFile?.name}</span>
                </p>
                {importData && (
                  <div className="p-3 rounded-lg bg-muted/50 space-y-1 text-xs sm:text-sm">
                    <p>📋 Tasks: {importData.data.tasks?.length || 0}</p>
                    <p>✅ Todos: {importData.data.todos?.length || 0}</p>
                    <p>💰 Expenses: {importData.data.expenses?.length || 0}</p>
                    <p>📖 Diary entries: {importData.data.diary_entries?.length || 0}</p>
                    <p>🎯 Challenges: {importData.data.challenges?.length || 0}</p>
                    <p>😊 Moods: {importData.data.moods?.length || 0}</p>
                  </div>
                )}
                <p className="text-xs sm:text-sm text-warning flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  This will add new records. Existing data will not be deleted.
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => {
                    setIsImportOpen(false);
                    setImportFile(null);
                    setImportData(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }} className="flex-1 text-sm">
                    Cancel
                  </Button>
                  <Button
                    onClick={importUserData}
                    className="flex-1 gap-2 text-sm"
                  >
                    <Upload className="h-4 w-4" /> Import Data
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start gap-2 sm:gap-3 text-destructive border-destructive/50 hover:bg-destructive/10 text-sm"
              >
                <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                Reset All Data
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-card border-white/20 max-w-lg mx-4 sm:mx-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-destructive text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5" />
                  Reset All Data
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <p className="text-muted-foreground text-sm">
                  This action will permanently delete all your tasks, todos, expenses, diary entries, challenges, and moods. This cannot be undone.
                </p>
                <div>
                  <Label className="text-xs sm:text-sm">Enter your secret key to confirm</Label>
                  <Input
                    type="password"
                    value={resetKey}
                    onChange={e => setResetKey(e.target.value)}
                    placeholder="Your secret key"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs sm:text-sm">Why are you resetting?</Label>
                  <Textarea
                    value={resetReason}
                    onChange={e => setResetReason(e.target.value)}
                    placeholder="Please provide a reason..."
                    className="mt-1"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setIsResetOpen(false)} className="flex-1 text-sm">
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={resetAllData}
                    disabled={!resetKey || !resetReason}
                    className="flex-1 text-sm"
                  >
                    Reset Everything
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </GlassCard>

      {/* Account */}
      <GlassCard className="p-3 sm:p-4">
        <h3 className="font-semibold mb-3 sm:mb-4 text-sm sm:text-base">Account</h3>
        <Button
          variant="outline"
          className="w-full justify-start gap-2 sm:gap-3 text-destructive border-destructive/50 hover:bg-destructive/10 text-sm"
          onClick={() => signOut()}
        >
          <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
          Sign Out
        </Button>
      </GlassCard>
    </div>
  );
};

export default SettingsPage;