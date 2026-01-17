import { useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
import { useAudio } from '@/hooks/useAudio';

export const useKeyboardShortcuts = () => {
  const { sidebarHidden, setSidebarHidden, sidebarOpen, setSidebarOpen } = useAppStore();
  const { playClick } = useAudio();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+B or Cmd+B to toggle sidebar
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();
        playClick();
        
        if (sidebarHidden) {
          // Show sidebar and expand it
          setSidebarHidden(false);
          setSidebarOpen(true);
        } else {
          // Hide sidebar completely
          setSidebarHidden(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarHidden, setSidebarHidden, setSidebarOpen, playClick]);
};
