import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { motion } from 'framer-motion';
import { Search, RefreshCw, FileText, AlertTriangle, CheckCircle2, Info, AlertCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SeoAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  alert_type: string;
  title: string;
  message: string;
  resolved: boolean;
  created_at: string;
}

interface ReportData {
  period: { start: string; end: string };
  previousPeriod: { start: string; end: string };
  current: { clicks: number; impressions: number; ctr: number; position: number };
  previous: { clicks: number; impressions: number; ctr: number; position: number };
  trend: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
  topQueries: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
  topPages: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
}

const severityIcon = {
  info: Info,
  warning: AlertTriangle,
  critical: AlertCircle,
};

const severityClass = {
  info: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  warning: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  critical: 'bg-red-500/10 text-red-600 border-red-500/30',
};

const SeoPage = () => {
  const [alerts, setAlerts] = useState<SeoAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [generating, setGenerating] = useState(false);

  const loadAlerts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('seo_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error && data) setAlerts(data as SeoAlert[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const runMonitor = async () => {
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke('seo-monitor', {
        body: { source: 'manual' },
      });
      if (error) throw error;
      toast.success(`Monitor complete — ${data?.new ?? 0} new alert(s)`);
      await loadAlerts();
    } catch (e) {
      toast.error('Failed to run monitor: ' + (e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const resolveAlert = async (id: string) => {
    const { error } = await supabase
      .from('seo_alerts')
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) {
      setAlerts((a) => a.map((x) => (x.id === id ? { ...x, resolved: true } : x)));
    }
  };

  const formatPct = (now: number, prev: number) => {
    if (prev === 0) return now > 0 ? '+∞%' : '0%';
    const pct = ((now - prev) / prev) * 100;
    return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
  };

  const buildRecommendations = (r: ReportData): string[] => {
    const recs: string[] = [];
    if (r.current.impressions === 0) {
      recs.push('No impressions yet. Submit /sitemap.xml in Google Search Console and request indexing for the homepage.');
    }
    if (r.current.ctr < 0.02 && r.current.impressions > 100) {
      recs.push('Click-through rate is below 2%. Rewrite the meta title/description to be more compelling and keyword-targeted.');
    }
    if (r.current.position > 20 && r.current.impressions > 0) {
      recs.push('Average position is below 20. Improve on-page SEO: add more H2 sections, internal links, and target long-tail keywords.');
    }
    if (r.topQueries.length > 0 && r.current.position > 10) {
      const top = r.topQueries[0];
      recs.push(`Strongest query is "${top.keys[0]}" at position ${top.position.toFixed(1)}. Create dedicated landing content for it.`);
    }
    if (r.topPages.length === 1) {
      recs.push('Only one indexed page is receiving traffic. Add public landing pages (features, blog) to expand your indexable surface.');
    }
    if (recs.length === 0) {
      recs.push('Performance is on track. Keep publishing fresh content and monitoring weekly.');
    }
    return recs;
  };

  const generateReport = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke<ReportData>('seo-fetch-report');
      if (error) throw error;
      if (!data) throw new Error('No data returned');

      const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      let y = 50;

      pdf.setFontSize(22);
      pdf.setTextColor(34, 34, 34);
      pdf.text('LifeSync — Monthly SEO Report', 40, y);
      y += 24;
      pdf.setFontSize(11);
      pdf.setTextColor(100);
      pdf.text(
        `Period: ${data.period.start} to ${data.period.end} • Generated ${format(new Date(), 'dd MMM yyyy')}`,
        40,
        y,
      );
      y += 30;

      pdf.setFontSize(14);
      pdf.setTextColor(34, 34, 34);
      pdf.text('Performance Summary', 40, y);
      y += 20;
      pdf.setFontSize(10);
      const rows = [
        ['Metric', 'Current 30d', 'Previous 30d', 'Change'],
        ['Clicks', String(data.current.clicks), String(data.previous.clicks), formatPct(data.current.clicks, data.previous.clicks)],
        ['Impressions', String(data.current.impressions), String(data.previous.impressions), formatPct(data.current.impressions, data.previous.impressions)],
        ['CTR', `${(data.current.ctr * 100).toFixed(2)}%`, `${(data.previous.ctr * 100).toFixed(2)}%`, formatPct(data.current.ctr, data.previous.ctr)],
        ['Avg Position', data.current.position.toFixed(1), data.previous.position.toFixed(1), formatPct(data.previous.position, data.current.position)],
      ];
      const colW = [140, 110, 110, 100];
      rows.forEach((row, i) => {
        let x = 40;
        if (i === 0) {
          pdf.setFillColor(124, 58, 237);
          pdf.rect(40, y - 12, pageWidth - 80, 18, 'F');
          pdf.setTextColor(255);
        } else {
          pdf.setTextColor(34, 34, 34);
          if (i % 2 === 0) {
            pdf.setFillColor(245, 245, 250);
            pdf.rect(40, y - 12, pageWidth - 80, 18, 'F');
          }
        }
        row.forEach((cell, j) => {
          pdf.text(cell, x + 6, y);
          x += colW[j];
        });
        y += 18;
      });

      y += 20;
      pdf.setFontSize(14);
      pdf.text('Top Pages', 40, y);
      y += 18;
      pdf.setFontSize(9);
      if (data.topPages.length === 0) {
        pdf.setTextColor(120);
        pdf.text('No page data available yet.', 40, y);
        y += 18;
      } else {
        data.topPages.slice(0, 10).forEach((p) => {
          pdf.setTextColor(34);
          const url = (p.keys[0] || '').replace('https://lifesynctrack.lovable.app', '') || '/';
          pdf.text(`${url.slice(0, 60)}  —  ${p.clicks} clicks, ${p.impressions} impr, pos ${p.position.toFixed(1)}`, 40, y);
          y += 14;
          if (y > 760) { pdf.addPage(); y = 50; }
        });
      }

      y += 14;
      pdf.setFontSize(14);
      pdf.text('Top Queries', 40, y);
      y += 18;
      pdf.setFontSize(9);
      if (data.topQueries.length === 0) {
        pdf.setTextColor(120);
        pdf.text('No query data available yet.', 40, y);
        y += 18;
      } else {
        data.topQueries.slice(0, 10).forEach((q) => {
          pdf.setTextColor(34);
          pdf.text(`"${q.keys[0]}"  —  ${q.clicks} clicks, ${q.impressions} impr, pos ${q.position.toFixed(1)}`, 40, y);
          y += 14;
          if (y > 760) { pdf.addPage(); y = 50; }
        });
      }

      y += 14;
      if (y > 700) { pdf.addPage(); y = 50; }
      pdf.setFontSize(14);
      pdf.setTextColor(34);
      pdf.text('Action Recommendations', 40, y);
      y += 18;
      pdf.setFontSize(10);
      buildRecommendations(data).forEach((r, i) => {
        const lines = pdf.splitTextToSize(`${i + 1}. ${r}`, pageWidth - 80);
        pdf.text(lines, 40, y);
        y += lines.length * 14 + 4;
        if (y > 760) { pdf.addPage(); y = 50; }
      });

      pdf.save(`seo-report-${data.period.end}.pdf`);
      toast.success('SEO report downloaded');
    } catch (e) {
      toast.error('Failed to generate report: ' + (e as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const openCount = alerts.filter((a) => !a.resolved).length;
  const criticalCount = alerts.filter((a) => !a.resolved && a.severity === 'critical').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="container mx-auto p-4 md:p-6 max-w-6xl space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Search className="h-7 w-7 text-primary" />
            SEO Monitoring
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Daily checks on Search Console verification, sitemap, and indexing — plus a downloadable monthly report.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={runMonitor} disabled={running} variant="outline">
            <RefreshCw className={`h-4 w-4 mr-2 ${running ? 'animate-spin' : ''}`} />
            Run Check Now
          </Button>
          <Button onClick={generateReport} disabled={generating}>
            <FileText className="h-4 w-4 mr-2" />
            {generating ? 'Generating…' : 'Generate Report'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Open Alerts</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold">{openCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Critical Issues</CardTitle></CardHeader>
          <CardContent><div className={`text-3xl font-bold ${criticalCount > 0 ? 'text-red-600' : 'text-green-600'}`}>{criticalCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Daily Monitor</CardTitle></CardHeader>
          <CardContent><div className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-green-600" /> Scheduled at 06:00 UTC</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : alerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-600" />
              <p>No alerts yet — your SEO setup is healthy.</p>
              <p className="text-xs mt-1">First scheduled check runs at 06:00 UTC daily.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {alerts.map((a) => {
                const Icon = severityIcon[a.severity];
                let timestamp = '';
                try {
                  const d = parseISO(a.created_at);
                  timestamp = format(d, 'dd MMM yyyy, HH:mm');
                } catch { /* noop */ }
                return (
                  <div
                    key={a.id}
                    className={`border rounded-lg p-3 flex items-start gap-3 ${a.resolved ? 'opacity-50' : ''} ${severityClass[a.severity]}`}
                  >
                    <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground">{a.title}</span>
                        <Badge variant="outline" className="text-xs">{a.severity}</Badge>
                        {a.resolved && <Badge variant="secondary" className="text-xs">resolved</Badge>}
                      </div>
                      <p className="text-sm text-foreground/80 mt-1 break-words">{a.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">{timestamp}</p>
                    </div>
                    {!a.resolved && (
                      <Button size="sm" variant="ghost" onClick={() => resolveAlert(a.id)}>
                        Resolve
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-muted/30">
        <CardContent className="p-4 text-xs text-muted-foreground">
          <p><strong>Note:</strong> Email alerts and auto-emailed monthly reports require an email sender domain. Set one up in <em>Settings → Connectors → Lovable Cloud → Emails</em> and let me know when it's done — I'll wire up the email delivery.</p>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default SeoPage;
