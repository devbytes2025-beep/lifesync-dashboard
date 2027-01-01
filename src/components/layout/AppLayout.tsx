import { Outlet, Navigate, useLocation } from '@/lib/router-compat';
import { AnimatePresence } from 'framer-motion';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { MoodModal } from '@/components/modals/MoodModal';
import { useAuth } from '@/hooks/useAuth';
import { FullPageLoader } from '@/components/ui/LoadingSpinner';
import { useAppStore } from '@/store/appStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useSessionTracker } from '@/hooks/useSessionTracker';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import { useEffect } from 'react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { applyAccentTheme, getStoredTheme } from '@/components/settings/ThemeCustomizer';

export const AppLayout = () => {
  const { user, isLoading, isInitialized } = useAuth();
  const { showMoodModal, setShowMoodModal, lastMoodDate, setLastMoodDate, sidebarOpen, sidebarHidden } = useAppStore();
  const location = useLocation();

  // Initialize keyboard shortcuts
  useKeyboardShortcuts();
  
  // Initialize session tracking & auto-logout
  useSessionTracker();

  // Check admin role on mount / user change
  useAdminCheck();

  // Apply stored accent theme on mount
  useEffect(() => {
    applyAccentTheme(getStoredTheme());
  }, []);

  useEffect(() => {
    const checkMoodForToday = async () => {
      if (!user) return;

      const today = format(new Date(), 'yyyy-MM-dd');
      
      // Check if user already logged mood today
      const { data } = await supabase
        .from('moods')
        .select('id')
        .eq('user_id', user.id)
        .eq('mood_date', today)
        .single();

      if (!data && lastMoodDate !== today) {
        setShowMoodModal(true);
      }
    };

    if (user && isInitialized) {
      checkMoodForToday();
    }
  }, [user, isInitialized]);

  if (!isInitialized || isLoading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Sidebar />
      {/* Main content - properly offset from sidebar */}
      <main 
        className={cn(
          "pt-16 min-h-screen transition-all duration-300 ease-in-out",
          // Desktop: offset by sidebar width (w-60 = 240px, w-20 = 80px), or no offset if hidden
          sidebarHidden ? "lg:ml-0" : (sidebarOpen ? "lg:ml-60" : "lg:ml-20"),
          // Mobile: no offset (sidebar overlays)
          "ml-0"
        )}
      >
        <div className="p-4 md:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <Outlet key={location.pathname} />
          </AnimatePresence>
        </div>
      </main>
      <MoodModal 
        open={showMoodModal} 
        onClose={() => {
          setShowMoodModal(false);
          setLastMoodDate(format(new Date(), 'yyyy-MM-dd'));
        }} 
      />
    </div>
  );
};
