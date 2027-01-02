import { Link, useLocation } from '@/lib/router-compat';
import { motion } from 'framer-motion';
import { Menu, X, LogOut, User, Settings, Moon, Sun, Sparkles, PanelLeft, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { useAppStore } from '@/store/appStore';
import { useAudio } from '@/hooks/useAudio';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { NotificationCenter } from '@/components/ui/NotificationCenter';
import { CommandPalette, useCommandPalette } from '@/components/ui/CommandPalette';

export const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const { darkMode, setDarkMode, setSidebarOpen, sidebarOpen, sidebarHidden, setSidebarHidden } = useAppStore();
  const { playClick } = useAudio();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { open: commandOpen, setOpen: setCommandOpen } = useCommandPalette();

  const isAuthPage = ['/auth', '/forgot-password'].includes(location.pathname);
  const isLandingPage = location.pathname === '/';

  const toggleDarkMode = () => {
    playClick();
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle('dark', !darkMode);
  };

  const handleClick = () => {
    playClick();
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={cn(
        'fixed top-0 left-0 right-0 z-50 px-4 py-3',
        isLandingPage ? 'bg-transparent' : 'glass-card rounded-none border-x-0 border-t-0'
      )}
    >
      <div className="container mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" onClick={handleClick}>
          <motion.div
            className="relative"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center shadow-lg shadow-primary/25">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <motion.div
              className="absolute inset-0 rounded-xl gradient-bg opacity-50"
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.div>
          <div className="flex flex-col">
            <span className={cn(
              'text-xl font-bold tracking-tight leading-none',
              isLandingPage ? 'text-white' : 'gradient-text'
            )}>
              LifeSync
            </span>
            <span className={cn(
              'text-[10px] font-medium tracking-widest uppercase',
              isLandingPage ? 'text-white/70' : 'text-muted-foreground'
            )}>
              Your Life, Synced
            </span>
          </div>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-2">
          {/* Command palette trigger */}
          {user && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCommandOpen(true)}
                    className={cn(
                      "gap-2 px-3",
                      isLandingPage ? 'text-white hover:bg-white/20' : ''
                    )}
                  >
                    <Search className="h-4 w-4" />
                    <span className="text-xs text-muted-foreground hidden lg:inline">Search</span>
                    <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded-sm border bg-muted px-1.5 font-mono text-[10px] font-medium sm:flex">
                      <span className="text-xs">⌘</span>K
                    </kbd>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Quick Search (⌘K)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {/* Notification Center */}
          {user && <NotificationCenter />}

          {/* Show sidebar toggle when sidebar is hidden */}
          {user && sidebarHidden && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSidebarHidden(false)}
                    className={isLandingPage ? 'text-white hover:bg-white/20' : ''}
                  >
                    <PanelLeft className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Show Sidebar</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleDarkMode}
            className={isLandingPage ? 'text-white hover:bg-white/20' : ''}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={profile?.avatar_url || ''} alt={profile?.username} />
                    <AvatarFallback className="gradient-bg text-white">
                      {profile?.username?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end">
                <div className="flex items-center gap-2 p-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile?.avatar_url || ''} />
                    <AvatarFallback className="gradient-bg text-white text-sm">
                      {profile?.username?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{profile?.username}</span>
                    <span className="text-xs text-muted-foreground">{profile?.email}</span>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="cursor-pointer text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : !isAuthPage && (
            <Link to="/auth">
              <Button className="gradient-bg text-white hover:opacity-90">
                Get Started
              </Button>
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center gap-2 md:hidden">
          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu className="h-6 w-6" />
            </Button>
          )}
          {!user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="md:hidden mt-4 glass-card rounded-xl p-4"
        >
          <div className="flex flex-col gap-2">
            <Button variant="ghost" onClick={toggleDarkMode} className="justify-start">
              {darkMode ? <Sun className="mr-2 h-5 w-5" /> : <Moon className="mr-2 h-5 w-5" />}
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </Button>
            {user ? (
              <>
                <Link to="/profile">
                  <Button variant="ghost" className="w-full justify-start">
                    <User className="mr-2 h-5 w-5" />
                    Profile
                  </Button>
                </Link>
                <Link to="/settings">
                  <Button variant="ghost" className="w-full justify-start">
                    <Settings className="mr-2 h-5 w-5" />
                    Settings
                  </Button>
                </Link>
                <Button 
                  variant="ghost" 
                  onClick={signOut}
                  className="w-full justify-start text-destructive"
                >
                  <LogOut className="mr-2 h-5 w-5" />
                  Sign Out
                </Button>
              </>
            ) : !isAuthPage && (
              <Link to="/auth">
                <Button className="w-full gradient-bg text-white">
                  Get Started
                </Button>
              </Link>
            )}
          </div>
        </motion.div>
      )}

      {/* Command Palette */}
      {user && <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />}
    </motion.nav>
  );
};
