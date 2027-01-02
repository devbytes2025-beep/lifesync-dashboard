import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, AlertCircle, Info, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format, parseISO, isValid } from 'date-fns';

interface Alert {
  id: string;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical' | string;
  title: string;
  message: string;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
  metadata: any;
}

const severityStyle: Record<string, { wrap: string; icon: any; color: string }> = {
  critical: { wrap: 'border-red-500/40 bg-red-500/10', icon: AlertCircle, color: 'text-red-400' },
  warning:  { wrap: 'border-amber-500/40 bg-amber-500/10', icon: AlertTriangle, color: 'text-amber-400' },
  info:     { wrap: 'border-sky-500/40 bg-sky-500/10', icon: Info, color: 'text-sky-400' },
};

const fmt = (iso: string | null) => {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, 'PPp') : '—';
};

export const AdminAlerts = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('seo_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) toast.error(error.message);
    setAlerts((data as Alert[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resolve = async (id: string) => {
    setResolving(id);
    const { error } = await supabase
      .from('seo_alerts')
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success('Alert resolved'); load(); }
    setResolving(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Alerts</h1>
          <p className="text-slate-400 text-sm mt-1">SEO monitor and system alerts (most recent 100)</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800">
          <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
        </Button>
      </div>

      {loading ? (
        <div className="text-slate-400">Loading…</div>
      ) : alerts.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
          <div className="text-white font-medium">All clear</div>
          <div className="text-sm text-slate-400">No alerts have been raised.</div>
        </div>
      ) : (
        <ul className="space-y-3">
          {alerts.map(a => {
            const style = severityStyle[a.severity] ?? { wrap: 'border-sky-500/40 bg-sky-500/10', icon: Info, color: 'text-sky-400' };
            const Icon = style.icon;
            return (
              <li key={a.id} className={`border rounded-xl p-4 ${style.wrap} ${a.resolved ? 'opacity-60' : ''}`}>
                <div className="flex items-start gap-3">
                  <Icon className={`h-5 w-5 mt-0.5 ${style.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white">{a.title}</span>
                      <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm ${style.color} border border-current/30`}>
                        {a.severity}
                      </span>
                      {a.resolved && (
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm text-emerald-400 border border-emerald-500/30">
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 mt-1">{a.message}</p>
                    <div className="text-xs text-slate-500 mt-2">
                      {fmt(a.created_at)} · type: {a.alert_type}
                      {a.resolved_at && ` · resolved ${fmt(a.resolved_at)}`}
                    </div>
                  </div>
                  {!a.resolved && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={resolving === a.id}
                      onClick={() => resolve(a.id)}
                      className="border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AdminAlerts;
