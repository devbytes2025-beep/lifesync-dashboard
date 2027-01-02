import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  CheckSquare,
  ListTodo,
  Wallet,
  BookOpen,
  Calendar,
  Trophy,
  BarChart3,
  Image,
  Clock,
  User,
  Settings,
  Moon,
  Sun,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/store/appStore';
import { useAudio } from '@/hooks/useAudio';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const navigationItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', keywords: ['home', 'main', 'overview'] },
  { icon: CheckSquare, label: 'Tasks', path: '/tasks', keywords: ['goals', 'habits', 'tracking'] },
  { icon: ListTodo, label: 'Todos', path: '/todos', keywords: ['todo', 'list', 'checklist'] },
  { icon: Wallet, label: 'Expenses', path: '/expenses', keywords: ['money', 'budget', 'spending'] },
  { icon: BookOpen, label: 'Diary', path: '/diary', keywords: ['journal', 'notes', 'entries'] },
  { icon: Calendar, label: 'Calendar', path: '/calendar', keywords: ['schedule', 'dates', 'events'] },
  { icon: Trophy, label: 'Challenges', path: '/challenges', keywords: ['goals', 'achievements'] },
  { icon: BarChart3, label: 'Analytics', path: '/analytics', keywords: ['stats', 'charts', 'data'] },
  { icon: Image, label: 'Proof Wall', path: '/proof-wall', keywords: ['gallery', 'photos', 'images'] },
  { icon: Clock, label: 'Sessions', path: '/sessions', keywords: ['activity', 'login', 'history'] },
  { icon: User, label: 'Profile', path: '/profile', keywords: ['account', 'me', 'personal'] },
  { icon: Settings, label: 'Settings', path: '/settings', keywords: ['preferences', 'config'] },
];

export const CommandPalette = ({ open, onOpenChange }: CommandPaletteProps) => {
  const navigate = useNavigate();
  const { darkMode, setDarkMode } = useAppStore();
  const { playClick } = useAudio();

  const handleSelect = useCallback((path: string) => {
    playClick();
    navigate(path);
    onOpenChange(false);
  }, [navigate, onOpenChange, playClick]);

  const toggleTheme = useCallback(() => {
    playClick();
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark', !darkMode);
    onOpenChange(false);
  }, [darkMode, setDarkMode, onOpenChange, playClick]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command className="rounded-lg border shadow-2xl">
        <div className="flex items-center border-b px-3 gap-2">
          <Search className="h-4 w-4 shrink-0 opacity-50" />
          <CommandInput 
            placeholder="Search pages, actions..." 
            className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          />
          <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded-sm border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
            <span className="text-xs">ESC</span>
          </kbd>
        </div>
        <CommandList>
          <CommandEmpty>
            <div className="py-6 text-center">
              <Sparkles className="h-10 w-10 mx-auto mb-2 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No results found.</p>
            </div>
          </CommandEmpty>
          
          <CommandGroup heading="Navigation">
            {navigationItems.map((item) => (
              <CommandItem
                key={item.path}
                value={`${item.label} ${item.keywords.join(' ')}`}
                onSelect={() => handleSelect(item.path)}
                className="flex items-center gap-3 px-4 py-3 cursor-pointer"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <span className="font-medium">{item.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          
          <CommandSeparator />
          
          <CommandGroup heading="Actions">
            <CommandItem
              value="toggle theme dark light mode"
              onSelect={toggleTheme}
              className="flex items-center gap-3 px-4 py-3 cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                {darkMode ? (
                  <Sun className="h-4 w-4 text-primary" />
                ) : (
                  <Moon className="h-4 w-4 text-primary" />
                )}
              </div>
              <span className="font-medium">{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
};

// Hook to manage command palette state globally
export const useCommandPalette = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  return { open, setOpen };
};
