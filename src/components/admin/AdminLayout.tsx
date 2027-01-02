import { Outlet, Navigate, NavLink, useNavigate } from '@/lib/router-compat';
import { Shield, LayoutDashboard, Users, Search, AlertTriangle, LogOut, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';
import { FullPageLoader } from '@/components/ui/LoadingSpinner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAdminCheck } from '@/hooks/useAdminCheck';

const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/seo', label: 'SEO Monitor', icon: Search },
  { to: '/admin/alerts', label: 'Alerts', icon: AlertTriangle },
];

export const AdminLayout = () => {
  const { user, isAdmin, isInitialized, isLoading } = useAuthStore();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  useAdminCheck();

  if (!isInitialized || isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/admin/auth" replace />;
  if (!isAdmin) return <Navigate to="/admin/auth" replace />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-white text-sm">Admin Panel</div>
              <div className="text-[10px] uppercase tracking-wider text-red-400/80">Restricted</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end ?? false}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2 text-xs text-slate-400">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Signed in</div>
            <div className="truncate text-slate-200">{user.email}</div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard')}
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to App
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => { await signOut(); navigate('/admin/auth'); }}
            className="w-full justify-start text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-30 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-red-400" />
          <span className="font-semibold text-sm">Admin</span>
        </div>
        <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-slate-300">
          <ArrowLeft className="h-4 w-4 mr-1" /> App
        </Button>
      </div>

      {/* Main */}
      <main className="flex-1 md:ml-0 pt-14 md:pt-0 min-h-screen">
        {/* Mobile nav strip */}
        <div className="md:hidden flex gap-1 p-2 overflow-x-auto border-b border-slate-800 bg-slate-900/60">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end ?? false}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs whitespace-nowrap',
                  isActive ? 'bg-red-500/15 text-red-300' : 'text-slate-400'
                )
              }
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
