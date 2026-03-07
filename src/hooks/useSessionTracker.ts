import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthStore } from '@/store/authStore';

const SESSION_ID_KEY = 'lifesync_session_id';
const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const ACTIVITY_UPDATE_INTERVAL = 60 * 1000; // Update last_activity every 1 min

function getDetailedDeviceInfo(): string {
  const ua = navigator.userAgent;
  let browser = 'Unknown Browser';
  let os = 'Unknown OS';

  if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('OPR/') || ua.includes('Opera/')) browser = 'Opera';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Chrome';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';

  if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
  else if (ua.includes('Windows NT')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  let deviceType = 'Desktop';
  if (/Mobi|Android/i.test(ua)) deviceType = 'Mobile';
  else if (/Tablet|iPad/i.test(ua)) deviceType = 'Tablet';

  return `${browser} on ${os} (${deviceType})`;
}

export const useSessionTracker = () => {
  const user = useAuthStore((s) => s.user);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activityIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const sessionCreatedRef = useRef(false);

  const endCurrentSession = useCallback(async () => {
    const sessionId = localStorage.getItem(SESSION_ID_KEY);
    if (sessionId) {
      await supabase
        .from('sessions')
        .update({ is_active: false, last_activity: new Date().toISOString() })
        .eq('id', sessionId);
      localStorage.removeItem(SESSION_ID_KEY);
    }
  }, []);

  const autoLogout = useCallback(async () => {
    await endCurrentSession();
    await supabase.auth.signOut();
    window.location.href = '/auth';
  }, [endCurrentSession]);

  const resetInactivityTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    inactivityTimerRef.current = setTimeout(autoLogout, INACTIVITY_TIMEOUT);
  }, [autoLogout]);

  // Create session on login - ONE session per browser tab
  useEffect(() => {
    if (!user || sessionCreatedRef.current) return;
    sessionCreatedRef.current = true;

    const createSession = async () => {
      const existingSessionId = localStorage.getItem(SESSION_ID_KEY);

      // Check if existing session is still valid
      if (existingSessionId) {
        const { data } = await supabase
          .from('sessions')
          .select('id, is_active')
          .eq('id', existingSessionId)
          .eq('user_id', user.id)
          .eq('is_active', true)
          .single();

        if (data) {
          // Session exists and is active, just update activity
          await supabase
            .from('sessions')
            .update({ last_activity: new Date().toISOString() })
            .eq('id', existingSessionId);
          return;
        }
      }

      // Deactivate ALL other active sessions for this user first
      // This ensures only ONE active session per user at a time
      // If you want multi-device, remove this block
      await supabase
        .from('sessions')
        .update({ is_active: false, last_activity: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('is_active', true);

      // Create new session
      const deviceName = getDetailedDeviceInfo();
      const { data: newSession } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          device_name: deviceName,
        })
        .select('id')
        .single();

      if (newSession) {
        localStorage.setItem(SESSION_ID_KEY, newSession.id);
      }
    };

    createSession();
  }, [user]);

  // Reset ref when user changes (logout/login cycle)
  useEffect(() => {
    if (!user) {
      sessionCreatedRef.current = false;
    }
  }, [user]);

  // Activity tracking & inactivity auto-logout
  useEffect(() => {
    if (!user) return;

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    const handleActivity = () => resetInactivityTimer();

    activityEvents.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));
    resetInactivityTimer();

    // Periodically update last_activity in DB
    activityIntervalRef.current = setInterval(async () => {
      const sessionId = localStorage.getItem(SESSION_ID_KEY);
      if (sessionId && Date.now() - lastActivityRef.current < ACTIVITY_UPDATE_INTERVAL * 2) {
        await supabase
          .from('sessions')
          .update({ last_activity: new Date().toISOString() })
          .eq('id', sessionId);
      }
    }, ACTIVITY_UPDATE_INTERVAL);

    return () => {
      activityEvents.forEach((e) => window.removeEventListener(e, handleActivity));
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      if (activityIntervalRef.current) clearInterval(activityIntervalRef.current);
    };
  }, [user, resetInactivityTimer]);

  // Update last_activity on page close
  useEffect(() => {
    if (!user) return;

    const handleBeforeUnload = () => {
      const sessionId = localStorage.getItem(SESSION_ID_KEY);
      if (sessionId) {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/sessions?id=eq.${sessionId}`;
        const body = JSON.stringify({ is_active: false, last_activity: new Date().toISOString() });
        navigator.sendBeacon(
          url,
          new Blob([body], { type: 'application/json' })
        );
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [user]);

  return { endCurrentSession };
};
