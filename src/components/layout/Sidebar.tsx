import { Link, useLocation, useNavigate } from '@/lib/router-compat';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  CheckSquare,
  ListTodo,
  DollarSign,
  Trophy,
  BookOpen,
  Calendar,
  BarChart3,
  Image,
  Monitor,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/appStore';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: CheckSquare, label: 'Tasks', path: '/tasks' },
  { icon: ListTodo, label: 'Todos', path: '/todos' },
  { icon: DollarSign, label: 'Expenses', path: '/expenses' },
  { icon: Trophy, label: 'Challenges', path: '/challenges' },
  { icon: BookOpen, label: 'Diary', path: '/diary' },
  { icon: Calendar, label: 'Calendar', path: '/calendar' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: Image, label: 'Proof Wall', path: '/proof-wall' },
  { icon: Monitor, label: 'Sessions', path: '/sessions' },
  { icon: Search, label: 'SEO', path: '/seo' },
];

const bottomNavItems = [
  { icon: User, label: 'Profile', path: '/profile' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export const Sidebar = () => {
  const { sidebarOpen, setSidebarOpen, sidebarHidden, setSidebarHidden } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { signOut } = useAuth();
  const { isAdmin } = useAuthStore();

  const handleNavClick = () => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/auth');
      toast.success('Signed out successfully');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  // If sidebar is completely hidden on desktop, don't render it
  if (!isMobile && sidebarHidden) {
    return null;
  }
  
  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobile && sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-16 bottom-0 bg-card border-r border-border transition-all duration-300 ease-in-out",
          // Mobile: slide in/out with overlay behavior
          isMobile ? (
            sidebarOpen 
              ? "translate-x-0 w-[280px] z-50" 
              : "-translate-x-full w-[280px] z-30"
          ) : (
            // Desktop: always visible, not overlapping, just change width
            sidebarOpen ? "w-60 z-20" : "w-20 z-20"
          )
        )}
      >
        <div className="flex flex-col h-full py-4">
          {/* Mobile close button */}
          {isMobile && sidebarOpen && (
            <div className="px-3 pb-2 flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          )}
          
          <div className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar">
            {navItems.filter((item) => item.path !== '/seo' || isAdmin).map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} onClick={handleNavClick}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                      isActive
                        ? 'gradient-bg text-white'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground',
                      !sidebarOpen && !isMobile && 'justify-center px-2'
                    )}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    {(sidebarOpen || isMobile) && (
                      <span className="text-sm font-medium whitespace-nowrap">
                        {item.label}
                      </span>
                    )}
                  </motion.div>
                </Link>
              );
            })}
          </div>

          {/* Profile & Settings */}
          <div className="px-3 pt-2 border-t border-border space-y-1">
            {bottomNavItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link key={item.path} to={item.path} onClick={handleNavClick}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                      isActive
                        ? 'gradient-bg text-white'
                        : 'hover:bg-muted text-muted-foreground hover:text-foreground',
                      !sidebarOpen && !isMobile && 'justify-center px-2'
                    )}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    {(sidebarOpen || isMobile) && (
                      <span className="text-sm font-medium whitespace-nowrap">
                        {item.label}
                      </span>
                    )}
                  </motion.div>
                </Link>
              );
            })}
          </div>

          {/* Sign Out Button */}
          <div className="px-3 pt-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className={cn(
                "w-full text-destructive hover:text-destructive hover:bg-destructive/10",
                sidebarOpen || isMobile ? "justify-start" : "justify-center"
              )}
            >
              <LogOut className="h-4 w-4 flex-shrink-0" />
              {(sidebarOpen || isMobile) && <span className="ml-2">Sign Out</span>}
            </Button>
          </div>

          {/* Collapse/Hide buttons - desktop only */}
          {!isMobile && (
            <div className="px-3 pt-2 border-t border-border space-y-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={cn("w-full", sidebarOpen ? "justify-start" : "justify-center")}
              >
                {sidebarOpen ? (
                  <>
                    <ChevronLeft className="h-4 w-4 mr-2" />
                    <span>Collapse</span>
                  </>
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
              {sidebarOpen && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSidebarHidden(true)}
                  className="w-full justify-start text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4 mr-2" />
                  <span>Hide Sidebar</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};