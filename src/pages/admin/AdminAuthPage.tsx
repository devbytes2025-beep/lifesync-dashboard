import { useEffect, useState } from 'react';
import { Navigate, useNavigate, Link } from '@/lib/router-compat';
import { motion } from 'framer-motion';
import { Shield, Lock, Mail, AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

/**
 * AdminAuthPage
 * - If no admin exists yet: shows "Claim Admin" flow — current logged-in user
 *   (or one who logs in here first) can claim THE single admin role.
 * - If admin exists: shows admin login form (email/password).
 *   After login, verifies has_role(admin) before routing to /admin.
 */
const AdminAuthPage = () => {
  const navigate = useNavigate();
  const { user, isAdmin, isInitialized } = useAuthStore();

  const [checking, setChecking] = useState(true);
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    const run = async () => {
      try {
        const { data, error } = await supabase.rpc('admin_exists');
        if (error) throw error;
        setAdminExists(!!data);
      } catch (err) {
        console.error('admin_exists check failed', err);
        setAdminExists(true); // fail-closed: assume admin exists, show login
      } finally {
        setChecking(false);
      }
    };
    run();
  }, []);

  // Already authenticated admin -> go to panel
  if (isInitialized && user && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('Login failed');

      // Verify admin role
      const { data: roleOk, error: roleErr } = await supabase.rpc('has_role', {
        _user_id: data.user.id,
        _role: 'admin',
      });
      if (roleErr) throw roleErr;
      if (!roleOk) {
        await supabase.auth.signOut();
        toast.error('This account does not have admin access.');
        return;
      }
      toast.success('Welcome, Admin');
      navigate('/admin', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaim = async () => {
    if (!user) {
      toast.error('You must be logged in to claim admin. Use the form below to sign in first, then try again.');
      return;
    }
    setClaiming(true);
    try {
      const { error } = await supabase.rpc('claim_admin_role');
      if (error) throw error;
      toast.success('You are now THE admin. Logging into the panel…');
      // Refresh role flag in store
      const { data: roleOk } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      useAuthStore.getState().setIsAdmin(!!roleOk);
      navigate('/admin', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Could not claim admin role');
      // Refresh existence flag in case someone else just claimed
      const { data } = await supabase.rpc('admin_exists');
      setAdminExists(!!data);
    } finally {
      setClaiming(false);
    }
  };

  const handleClaimLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('Login failed');
      // Try claiming right after login
      const { error: claimErr } = await supabase.rpc('claim_admin_role');
      if (claimErr) throw claimErr;
      useAuthStore.getState().setIsAdmin(true);
      toast.success('Admin account created. Welcome.');
      navigate('/admin', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Failed to claim admin');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-zinc-950 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500/20 to-orange-500/20 border border-red-500/30 mb-4">
            <Shield className="h-8 w-8 text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Admin Portal</h1>
          <p className="text-sm text-slate-400 mt-1">Restricted access — authorized personnel only</p>
        </div>

        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 shadow-2xl">
          {checking ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : adminExists === false ? (
            <>
              <div className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>One-time setup:</strong> No admin exists yet. The first person to claim this role becomes the
                  sole administrator. This cannot be undone from this screen.
                </span>
              </div>

              {user ? (
                <div className="space-y-4">
                  <div className="text-sm text-slate-300">
                    Logged in as <span className="font-medium text-white">{user.email}</span>
                  </div>
                  <Button
                    onClick={handleClaim}
                    disabled={claiming}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    {claiming ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Claim Admin Role'}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleClaimLogin} className="space-y-4">
                  <p className="text-sm text-slate-300">Sign in with your existing account to claim admin:</p>
                  <AdminField icon={<Mail className="h-4 w-4" />} label="Email" type="email" value={email} onChange={setEmail} />
                  <AdminField icon={<Lock className="h-4 w-4" />} label="Password" type="password" value={password} onChange={setPassword} />
                  <Button type="submit" disabled={submitting} className="w-full bg-red-600 hover:bg-red-700 text-white">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign in & Claim Admin'}
                  </Button>
                  <p className="text-xs text-slate-500 text-center">
                    Don't have an account?{' '}
                    <Link to="/auth?mode=signup" className="text-red-400 hover:text-red-300 underline">
                      Create one
                    </Link>{' '}
                    first, then return here.
                  </p>
                </form>
              )}
            </>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <AdminField icon={<Mail className="h-4 w-4" />} label="Admin Email" type="email" value={email} onChange={setEmail} />
              <AdminField icon={<Lock className="h-4 w-4" />} label="Password" type="password" value={password} onChange={setPassword} />
              <Button type="submit" disabled={submitting} className="w-full bg-red-600 hover:bg-red-700 text-white">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enter Admin Panel'}
              </Button>
            </form>
          )}
        </div>

        <div className="text-center mt-4">
          <Link to="/auth" className="text-xs text-slate-400 hover:text-white">
            ← Back to user login
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

const AdminField = ({
  icon, label, type, value, onChange,
}: { icon: React.ReactNode; label: string; type: string; value: string; onChange: (v: string) => void }) => (
  <div className="space-y-1.5">
    <Label className="text-slate-300 text-xs uppercase tracking-wide">{label}</Label>
    <div className="relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{icon}</div>
      <Input
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-9 bg-slate-950/60 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-red-500"
      />
    </div>
  </div>
);

export default AdminAuthPage;
