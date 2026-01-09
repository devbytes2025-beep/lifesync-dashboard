import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Monitor, Smartphone, Tablet, Globe, Trash2, LogOut, Shield } from 'lucide-react';
import { Database } from '@/integrations/supabase/types';

type SessionRow = Database['public']['Tables']['sessions']['Row'];

export const SessionsPage = () => {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();

  // Create or update current session on page load
  useEffect(() => {
    const createOrUpdateSession = async () => {
      if (!user) return;
      
      const deviceName = getDeviceName();
      
      // Check if session exists for today
      const { data: existingSession } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('device_name', deviceName)
        .eq('is_active', true)
        .single();
      
      if (existingSession) {
        // Update last activity
        await supabase
          .from('sessions')
          .update({ last_activity: new Date().toISOString() })
          .eq('id', existingSession.id);
      } else {
        // Create new session
        await supabase.from('sessions').insert({
          user_id: user.id,
          device_name: deviceName,
        });
      }
      
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    };

    createOrUpdateSession();
  }, [user]);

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
  });

  const endSession = useMutation({
    mutationFn: async (sessionId: string) => {
      const { error } = await supabase
        .from('sessions')
        .update({ is_active: false })
        .eq('id', sessionId);
      if (error) throw error;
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
        .update({ is_active: false })
        .eq('user_id', user!.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('All sessions ended. Logging out...');
      await signOut();
    },
    onError: () => toast.error('Failed to end sessions'),
  });

  const activeSessions = sessions.filter(s => s.is_active);
  const inactiveSessions = sessions.filter(s => !s.is_active);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sessions</h1>
          <p className="text-muted-foreground">Manage your active sessions</p>
        </div>
        <Button
          variant="destructive"
          className="gap-2"
          onClick={() => endAllSessions.mutate()}
          disabled={activeSessions.length === 0}
        >
          <LogOut className="h-4 w-4" /> End All Sessions
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10">
            <Shield className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <p className="text-2xl font-bold">{activeSessions.length}</p>
            <p className="text-sm text-muted-foreground">Active Sessions</p>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-muted">
            <Globe className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <p className="text-2xl font-bold">{sessions.length}</p>
            <p className="text-sm text-muted-foreground">Total Sessions</p>
          </div>
        </GlassCard>
      </div>

      {/* Active Sessions */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Active Sessions</h3>
        {isLoading ? (
          <div className="text-center py-12">Loading sessions...</div>
        ) : activeSessions.length === 0 ? (
          <GlassCard className="text-center py-8">
            <p className="text-muted-foreground">No active sessions</p>
          </GlassCard>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {activeSessions.map(session => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <GlassCard className="flex items-center gap-4">
                    {getDeviceIcon(session.device_name || '')}
                    <div className="flex-1">
                      <p className="font-medium">{session.device_name || 'Unknown Device'}</p>
                      <p className="text-sm text-muted-foreground">
                        Last active: {format(new Date(session.last_activity || session.created_at), 'MMM d, yyyy HH:mm')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-green-500 text-sm">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        Active
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => endSession.mutate(session.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Session History */}
      {inactiveSessions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-4 text-muted-foreground">Session History</h3>
          <div className="space-y-3">
            {inactiveSessions.slice(0, 10).map(session => (
              <GlassCard key={session.id} className="flex items-center gap-4 opacity-60">
                {getDeviceIcon(session.device_name || '')}
                <div className="flex-1">
                  <p className="font-medium">{session.device_name || 'Unknown Device'}</p>
                  <p className="text-sm text-muted-foreground">
                    Ended: {format(new Date(session.last_activity || session.created_at), 'MMM d, yyyy HH:mm')}
                  </p>
                </div>
                <span className="text-sm text-muted-foreground">Ended</span>
              </GlassCard>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

function getDeviceName() {
  const ua = navigator.userAgent;
  if (/mobile/i.test(ua)) return 'Mobile Device';
  if (/tablet/i.test(ua)) return 'Tablet';
  if (/windows/i.test(ua)) return 'Windows PC';
  if (/mac/i.test(ua)) return 'Mac';
  if (/linux/i.test(ua)) return 'Linux PC';
  return 'Web Browser';
}

function getDeviceIcon(deviceName: string) {
  const name = deviceName.toLowerCase();
  if (name.includes('mobile')) return <Smartphone className="h-10 w-10 text-muted-foreground" />;
  if (name.includes('tablet')) return <Tablet className="h-10 w-10 text-muted-foreground" />;
  return <Monitor className="h-10 w-10 text-muted-foreground" />;
}

export default SessionsPage;
