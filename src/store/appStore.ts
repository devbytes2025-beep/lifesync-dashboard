import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  soundEnabled: boolean;
  darkMode: boolean;
  showMoodModal: boolean;
  lastMoodDate: string | null;
  sidebarOpen: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  setDarkMode: (enabled: boolean) => void;
  setShowMoodModal: (show: boolean) => void;
  setLastMoodDate: (date: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      soundEnabled: true,
      darkMode: false,
      showMoodModal: false,
      lastMoodDate: null,
      sidebarOpen: true,
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setDarkMode: (darkMode) => set({ darkMode }),
      setShowMoodModal: (showMoodModal) => set({ showMoodModal }),
      setLastMoodDate: (lastMoodDate) => set({ lastMoodDate }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    }),
    {
      name: 'lifesync-app-storage',
    }
  )
);
