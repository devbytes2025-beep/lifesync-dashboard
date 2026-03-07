import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Monitor, Smartphone, Tablet, Globe, Trash2, LogOut, Shield, History } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';

type SessionRow = Database['public']['Tables']['sessions']['Row'];

const SESSION_ID_KEY = 'lifesync_session_id';

export const SessionsPage = () => {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const currentSessionId = localStorage.getItem(SESSION_ID_KEY);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .order('last_activity', { ascending: false });
      if (error) throw error;
      return data as SessionRow[];
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  const endSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('sessions')
        .update({ is_active: false, last_activity: new Date().toISOString() })
        .eq('id', sessionId);
      if (error) throw error;

      if (sessionId === currentSessionId) {
        localStorage.removeItem(SESSION_ID_KEY);
        await signOut();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session ended');
    },
    onError: () => toast.error('Failed to end session'),
  });

  const endAllSessions = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('sessions')
        .update({ is_active: false, last_activity: new Date().toISOString() })
        .eq('user_id', user!.id);
      if (error) throw error;
      localStorage.removeItem(SESSION_ID_KEY);
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('All sessions ended. Logging out...');
      await signOut();
    },
    onError: () => toast.error('Failed to end sessions'),
  });

  const clearHistory = useMutation({
    mutationFn: async () => {
      // Delete all inactive sessions from DB
      const { error } = await supabase
        .from('sessions')
        .delete()
        .eq('user_id', user!.id)
        .eq('is_active', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session history cleared');
    },
    onError: () => toast.error('Failed to clear history'),
  });

  const activeSessions = sessions.filter(s => s.is_active);
  const inactiveSessions = sessions.filter(s => !s.is_active);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Sessions</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Manage your active sessions. Inactive sessions auto-logout after 30 minutes.
          </p>
        </div>
        <Button
          variant="destructive"
          className="gap-2 w-full sm:w-auto text-sm"
          onClick={() => endAllSessions.mutate()}
          disabled={activeSessions.length === 0}
        >
          <LogOut className="h-4 w-4" /> End All Sessions
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-green-500/10 flex-shrink-0">
            <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-green-500" />
          </div>
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-bold">{activeSessions.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Active</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
          <div className="p-2 sm:p-3 rounded-lg sm:rounded-xl bg-muted flex-shrink-0">
            <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-xl sm:text-2xl font-bold">{sessions.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground truncate">Total</p>
          </div>
        </GlassCard>
      </div>

      {/* Active Sessions */}
      <div>
        <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Active Sessions</h3>
        {isLoading ? (
          <div className="text-center py-8 sm:py-12 text-sm">Loading sessions...</div>
        ) : activeSessions.length === 0 ? (
          <GlassCard className="text-center py-6 sm:py-8">
            <p className="text-muted-foreground text-sm">No active sessions</p>
          </GlassCard>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            <AnimatePresence>
              {activeSessions.map(session => {
                const isCurrent = session.id === currentSessionId;
                return (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <GlassCard className={`flex items-center gap-3 sm:gap-4 p-3 sm:p-4 ${isCurrent ? 'ring-2 ring-primary' : ''}`}>
                      <div className="flex-shrink-0">
                        {getDeviceIcon(session.device_name || '')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm sm:text-base truncate">
                            {session.device_name || 'Unknown Device'}
                          </p>
                          {isCurrent && (
                            <span className="text-[10px] sm:text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
                              This device
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground truncate">
                          Last active: {formatDistanceToNow(new Date(session.last_activity || session.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="hidden sm:flex items-center gap-1 text-green-500 text-xs sm:text-sm">
                          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          Active
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive h-8 w-8"
                          onClick={() => setDeleteId(session.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Session History */}
      {inactiveSessions.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h3 className="text-base sm:text-lg font-semibold text-muted-foreground">Session History</h3>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={() => setShowClearConfirm(true)}
            >
              <History className="h-3.5 w-3.5" /> Clear All History
            </Button>
          </div>
          <div className="space-y-2 sm:space-y-3">
            {inactiveSessions.slice(0, 10).map(session => (
              <GlassCard key={session.id} className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 opacity-60">
                <div className="flex-shrink-0">
                  {getDeviceIcon(session.device_name || '')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm sm:text-base truncate">{session.device_name || 'Unknown Device'}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">
                    Ended: {format(new Date(session.last_activity || session.created_at), 'MMM d, HH:mm')}
                  </p>
                </div>
                <span className="text-xs sm:text-sm text-muted-foreground flex-shrink-0">Ended</span>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* End session confirm */}
      <DeleteConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            endSession.mutate(deleteId);
            setDeleteId(null);
          }
        }}
        title="End Session"
        description={
          deleteId === currentSessionId
            ? "This is your current session. Ending it will log you out immediately."
            : "Are you sure you want to end this session? The device will be logged out."
        }
      />

      {/* Clear history confirm */}
      <DeleteConfirmDialog
        open={showClearConfirm}
        onOpenChange={setShowClearConfirm}
        onConfirm={() => {
          clearHistory.mutate();
          setShowClearConfirm(false);
        }}
        title="Clear Session History"
        description="This will permanently delete all inactive session records from the server. Active sessions will not be affected."
        confirmText="Clear History"
      />
    </div>
  );
};

function getDeviceIcon(deviceName: string) {
  const name = deviceName.toLowerCase();
  if (name.includes('mobile') || name.includes('android') || name.includes('ios'))
    return <Smartphone className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />;
  if (name.includes('tablet') || name.includes('ipad'))
    return <Tablet className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />;
  return <Monitor className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground" />;
}

export default SessionsPage;
