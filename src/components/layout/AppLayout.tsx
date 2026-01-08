import { Outlet, Navigate } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { MoodModal } from '@/components/modals/MoodModal';
import { useAuth } from '@/hooks/useAuth';
import { FullPageLoader } from '@/components/ui/LoadingSpinner';
import { useAppStore } from '@/store/appStore';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

export const AppLayout = () => {
  const { user, isLoading, isInitialized } = useAuth();
  const { showMoodModal, setShowMoodModal, lastMoodDate, setLastMoodDate } = useAppStore();
  const [sidebarWidth, setSidebarWidth] = useState(240);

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
      <main 
        className="pt-20 pl-[240px] min-h-screen transition-all duration-300"
        style={{ paddingLeft: sidebarWidth }}
      >
        <div className="p-6">
          <Outlet />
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
