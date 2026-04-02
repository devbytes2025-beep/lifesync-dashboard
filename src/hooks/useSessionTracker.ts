import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthStore } from '@/store/authStore';

const SESSION_ID_KEY = 'lifesync_session_id';
const LAST_ACTIVITY_KEY = 'lifesync_last_activity';
const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const ACTIVITY_UPDATE_INTERVAL = 60 * 1000; // Update last_activity every 1 min
const INACTIVITY_CHECK_INTERVAL = 30 * 1000; // Check inactivity every 30 sec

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

function recordActivity() {
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
}

function getLastActivity(): number {
  const stored = localStorage.getItem(LAST_ACTIVITY_KEY);
  return stored ? parseInt(stored, 10) : Date.now();
}

export const useSessionTracker = () => {
  const user = useAuthStore((s) => s.user);
  const activityIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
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

  const performAutoLogout = useCallback(async () => {
    console.log('[SessionTracker] Inactivity timeout reached, logging out...');
    await endCurrentSession();
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    await supabase.auth.signOut();
    window.location.href = '/auth';
  }, [endCurrentSession]);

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
          await supabase
            .from('sessions')
            .update({ last_activity: new Date().toISOString() })
            .eq('id', existingSessionId);
          recordActivity();
          return;
        }
      }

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
        recordActivity();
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

  // Activity tracking & inactivity auto-logout using localStorage timestamps
  useEffect(() => {
    if (!user) return;

    // Record activity on user interaction
    const handleActivity = () => recordActivity();
    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));
    recordActivity(); // initial

    // Periodically check if inactivity timeout has been exceeded
    checkIntervalRef.current = setInterval(() => {
      const lastActivity = getLastActivity();
      const elapsed = Date.now() - lastActivity;
      if (elapsed >= INACTIVITY_TIMEOUT) {
        performAutoLogout();
      }
    }, INACTIVITY_CHECK_INTERVAL);

    // Also check on visibility change (tab becomes active again)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const lastActivity = getLastActivity();
        const elapsed = Date.now() - lastActivity;
        if (elapsed >= INACTIVITY_TIMEOUT) {
          performAutoLogout();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Periodically update last_activity in DB
    activityIntervalRef.current = setInterval(async () => {
      const sessionId = localStorage.getItem(SESSION_ID_KEY);
      const lastActivity = getLastActivity();
      if (sessionId && Date.now() - lastActivity < ACTIVITY_UPDATE_INTERVAL * 2) {
        await supabase
          .from('sessions')
          .update({ last_activity: new Date().toISOString() })
          .eq('id', sessionId);
      }
    }, ACTIVITY_UPDATE_INTERVAL);

    return () => {
      activityEvents.forEach((e) => window.removeEventListener(e, handleActivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
      if (activityIntervalRef.current) clearInterval(activityIntervalRef.current);
    };
  }, [user, performAutoLogout]);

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
