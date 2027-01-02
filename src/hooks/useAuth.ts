import { useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

export const useAuth = () => {
  const navigate = useNavigate();
  const { 
    user, 
    session, 
    profile, 
    isLoading, 
    isInitialized,
    setUser, 
    setSession, 
    setProfile, 
    setIsAdmin,
    setIsLoading,
    setIsInitialized,
    reset 
  } = useAuthStore();

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Defer profile fetch to avoid deadlock
          setTimeout(() => {
            fetchProfile(session.user.id);
          }, 0);
        } else {
          setProfile(null);
        }
        
        setIsLoading(false);
        setIsInitialized(true);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      
      setIsLoading(false);
      setIsInitialized(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, email, avatar_url, bio, date_of_birth, gender, dark_mode, sound_enabled, notifications_enabled, created_at, updated_at')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile({ ...data, sound_enabled: data.sound_enabled ?? true, dark_mode: data.dark_mode ?? false, notifications_enabled: data.notifications_enabled ?? true });
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const signUp = async (email: string, password: string, username: string) => {
    try {
      setIsLoading(true);
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            username,
          },
        },
      });

      if (error) throw error;

      toast.success('Account created successfully! You can now log in.');
      return { data, error: null };
    } catch (error: any) {
      const message = error.message || 'An error occurred during sign up';
      toast.error(message);
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      toast.success('Welcome back!');
      navigate('/dashboard');
      return { data, error: null };
    } catch (error: any) {
      const message = error.message || 'Invalid credentials';
      toast.error(message);
      return { data: null, error };
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;
    } catch (error: any) {
      toast.error(error.message || 'Google sign in failed');
    }
  };

  const signOut = async () => {
    try {
      // Force-end ALL active sessions for this user
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        await supabase
          .from('sessions')
          .update({ is_active: false, last_activity: new Date().toISOString() })
          .eq('user_id', currentUser.id)
          .eq('is_active', true);
      }
      localStorage.removeItem('lifesync_session_id');
      
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      reset();
      navigate('/');
      toast.success('Signed out successfully');
    } catch (error: any) {
      toast.error(error.message || 'Sign out failed');
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      
      toast.success('Password reset email sent!');
      return { error: null };
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset email');
      return { error };
    }
  };

  return {
    user,
    session,
    profile,
    isLoading,
    isInitialized,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    resetPassword,
    fetchProfile,
  };
};
