import { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isAfter,
  isBefore,
  startOfDay,
} from 'date-fns';
import { ArrowLeft, Download, FileText, Table as TableIcon, GitCompare } from 'lucide-react';
import jsPDF from 'jspdf';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PageTransition } from '@/components/ui/PageTransition';
import { Database } from '@/integrations/supabase/types';
import { toast } from 'sonner';

type TaskRow = Database['public']['Tables']['tasks']['Row'];
type CompletionRow = Database['public']['Tables']['task_completions']['Row'];

const monthInputValue = (d: Date) => format(d, 'yyyy-MM');
const parseMonth = (s: string) => {
  // s is yyyy-MM
  const [y, m] = s.split('-').map(Number);
  return new Date(y ?? new Date().getFullYear(), (m || 1) - 1, 1);
};

const buildDays = (monthDate: Date) => {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  return eachDayOfInterval({ start, end });
};

const downloadCSV = (filename: string, rows: (string | number)[][]) => {
  const csv = rows
    .map((r) =>
      r
        .map((c) => {
          const s = String(c ?? '');
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const TaskRecordsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const today = new Date();
  const [month, setMonth] = useState(monthInputValue(today));
  const [compareMonth, setCompareMonth] = useState(
    monthInputValue(new Date(today.getFullYear(), today.getMonth() - 1, 1))
  );
  const [taskFilter, setTaskFilter] = useState<string>('all');

  const { data: tasks = [] } = useQuery({
    queryKey: ['records-tasks'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as TaskRow[];
    },
    enabled: !!user,
  });

  const monthDate = parseMonth(month);
  const compareDate = parseMonth(compareMonth);
  const rangeStart = startOfMonth(monthDate);
  const rangeEnd = endOfMonth(monthDate);
  const compareStart = startOfMonth(compareDate);
  const compareEnd = endOfMonth(compareDate);

  const queryStart = format(
    isBefore(rangeStart, compareStart) ? rangeStart : compareStart,
    'yyyy-MM-dd'
  );
  const queryEnd = format(
    isAfter(rangeEnd, compareEnd) ? rangeEnd : compareEnd,
    'yyyy-MM-dd'
  );

  const { data: completions = [] } = useQuery({
    queryKey: ['records-completions', queryStart, queryEnd],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('task_completions')
        .select('*')
        .gte('completed_date', queryStart)
        .lte('completed_date', queryEnd);
      if (error) throw error;
      return data as CompletionRow[];
    },
    enabled: !!user,
  });

  const completionSet = useMemo(() => {
    const set = new Set<string>();
    completions.forEach((c) => set.add(`${c.task_id}__${c.completed_date}`));
    return set;
  }, [completions]);

  const visibleTasks = useMemo(
    () => (taskFilter === 'all' ? tasks : tasks.filter((t) => t.id === taskFilter)),
    [tasks, taskFilter]
  );

  const isMarked = (taskId: string, date: Date, task?: TaskRow) => {
    const dStr = format(date, 'yyyy-MM-dd');
    if (task?.start_date && dStr < task.start_date) return 'na';
    if (task?.end_date && dStr > task.end_date) return 'na';
    if (isAfter(startOfDay(date), startOfDay(today))) return 'na';
    return completionSet.has(`${taskId}__${dStr}`) ? 'yes' : 'no';
  };

  const days = buildDays(monthDate);
  const compareDays = buildDays(compareDate);

  const exportLabel =
    taskFilter === 'all'
      ? 'All Tasks'
      : tasks.find((t) => t.id === taskFilter)?.name || 'Task';
  const monthLabel = format(monthDate, 'MMMM yyyy');

  const buildExportRows = () => {
    const header =
      taskFilter === 'all'
        ? ['Date', 'Day', ...visibleTasks.map((t) => t.name)]
        : ['Date', 'Day', 'Status'];
    const rows: string[][] = [header];
    days.forEach((d) => {
      const base = [format(d, 'yyyy-MM-dd'), format(d, 'EEEE')];
      if (taskFilter === 'all') {
        rows.push([
          ...base,
          ...visibleTasks.map((t) => {
            const s = isMarked(t.id, d, t);
            return s === 'yes' ? 'Yes' : s === 'no' ? 'No' : '-';
          }),
        ]);
      } else {
        const t = visibleTasks[0];
        const s = t ? isMarked(t.id, d, t) : 'na';
        rows.push([...base, s === 'yes' ? 'Yes' : s === 'no' ? 'No' : '-']);
      }
    });
    return rows;
  };

  const exportCurrent = () => {
    const stats = monthStats(days);
    const meta: string[][] = [
      [`Task Records Export`],
      [`Task: ${exportLabel}`],
      [`Month: ${monthLabel}`],
      [`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`],
      [`Marked: ${stats.yes}  |  Missed: ${stats.no}  |  Completion Rate: ${stats.rate}%`],
      [],
    ];
    const rows = [...meta, ...buildExportRows()];
    downloadCSV(
      `task-records-${exportLabel.replace(/\s+/g, '_')}-${month}.csv`,
      rows
    );
    toast.success('Exported CSV');
  };

  const exportPDF = () => {
    const rows = buildExportRows();
    const header = rows[0];
    if (!header) { toast.error('No records to export'); return; }
    const stats = monthStats(days);
    const doc = new jsPDF({ orientation: header.length > 4 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 32;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Task Records', margin, margin + 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Task: ${exportLabel}`, margin, margin + 22);
    doc.text(`Month: ${monthLabel}`, margin, margin + 36);
    doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, margin, margin + 50);
    doc.text(
      `Marked: ${stats.yes}   Missed: ${stats.no}   Completion Rate: ${stats.rate}%`,
      margin,
      margin + 64
    );

    const body = rows.slice(1);
    const colCount = header.length;
    const tableWidth = pageWidth - margin * 2;
    // Date and Day columns slightly wider
    const fixedCols = taskFilter === 'all' ? 2 : 2;
    const fixedWidth = 80 + 70;
    const dynamicWidth = (tableWidth - fixedWidth) / (colCount - fixedCols);
    const colWidths = header.map((_, i) =>
      i === 0 ? 80 : i === 1 ? 70 : dynamicWidth
    );

    let y = margin + 90;
    const rowH = 18;

    const drawHeader = () => {
      doc.setFillColor(240, 240, 245);
      doc.rect(margin, y, tableWidth, rowH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(40);
      let x = margin;
      header.forEach((h, i) => {
        doc.text(String(h), x + 4, y + 12, { maxWidth: (colWidths[i] ?? 0) - 6 });
        x += colWidths[i] ?? 0;
      });
      y += rowH;
      doc.setFont('helvetica', 'normal');
    };

    drawHeader();

    body.forEach((r) => {
      if (y + rowH > pageHeight - margin) {
        doc.addPage();
        y = margin;
        drawHeader();
      }
      let x = margin;
      doc.setDrawColor(220);
      doc.line(margin, y, margin + tableWidth, y);
      r.forEach((cell, i) => {
        const val = String(cell);
        if (i >= fixedCols) {
          if (val === 'Yes') doc.setTextColor(22, 163, 74);
          else if (val === 'No') doc.setTextColor(220, 38, 38);
          else doc.setTextColor(120);
        } else {
          doc.setTextColor(40);
        }
        doc.text(val, x + 4, y + 12, { maxWidth: (colWidths[i] ?? 0) - 6 });
        x += colWidths[i] ?? 0;
      });
      y += rowH;
    });

    doc.save(`task-records-${exportLabel.replace(/\s+/g, '_')}-${month}.pdf`);
    toast.success('Exported PDF');
  };

  const monthStats = (monthDays: Date[]) => {
    let yes = 0;
    let no = 0;
    monthDays.forEach((d) => {
      visibleTasks.forEach((t) => {
        const s = isMarked(t.id, d, t);
        if (s === 'yes') yes++;
        else if (s === 'no') no++;
      });
    });
    const total = yes + no;
    return {
      yes,
      no,
      total,
      rate: total > 0 ? Math.round((yes / total) * 100) : 0,
    };
  };

  const StatusCell = ({ s }: { s: 'yes' | 'no' | 'na' }) => {
    if (s === 'yes')
      return (
        <span className="inline-flex min-w-[44px] justify-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/15 text-green-600 dark:text-green-400 border border-green-500/30">
          Yes
        </span>
      );
    if (s === 'no')
      return (
        <span className="inline-flex min-w-[44px] justify-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
          No
        </span>
      );
    return <span className="text-xs text-muted-foreground">—</span>;
  };

  return (
    <PageTransition>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/tasks')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                <TableIcon className="h-6 w-6 text-primary" />
                Task Records
              </h1>
              <p className="text-sm text-muted-foreground">
                Day-by-day marking history. Filter, compare and export.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={exportCurrent} variant="outline" className="gap-2">
              <Download className="h-4 w-4" /> CSV
            </Button>
            <Button onClick={exportPDF} variant="outline" className="gap-2">
              <FileText className="h-4 w-4" /> PDF
            </Button>
          </div>
        </div>

        <GlassCard className="p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <Label className="text-xs">Task</Label>
              <Select value={taskFilter} onValueChange={setTaskFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  {tasks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Month</Label>
              <Input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Compare With</Label>
              <Input
                type="month"
                value={compareMonth}
                onChange={(e) => setCompareMonth(e.target.value)}
              />
            </div>
          </div>
        </GlassCard>

        <Tabs defaultValue="month" className="space-y-4">
          <TabsList>
            <TabsTrigger value="month">Monthly View</TabsTrigger>
            <TabsTrigger value="compare" className="gap-1">
              <GitCompare className="h-3.5 w-3.5" /> Compare Months
            </TabsTrigger>
          </TabsList>

          <TabsContent value="month" className="space-y-4">
            {visibleTasks.length === 0 ? (
              <GlassCard className="text-center py-12 text-muted-foreground">
                No tasks found.
              </GlassCard>
            ) : (
              <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr>
                        <th className="text-left p-3 font-medium whitespace-nowrap">
                          Date
                        </th>
                        <th className="text-left p-3 font-medium whitespace-nowrap">
                          Day
                        </th>
                        {taskFilter === 'all' ? (
                          visibleTasks.map((t) => (
                            <th
                              key={t.id}
                              className="text-center p-3 font-medium whitespace-nowrap"
                            >
                              {t.name}
                            </th>
                          ))
                        ) : (
                          <th className="text-center p-3 font-medium">Status</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {days.map((d, idx) => {
                        const isToday =
                          format(d, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
                        return (
                          <tr
                            key={idx}
                            className={`border-t border-border/40 ${
                              isToday ? 'bg-primary/5' : ''
                            }`}
                          >
                            <td className="p-3 whitespace-nowrap">
                              {format(d, 'dd MMM yyyy')}
                            </td>
                            <td className="p-3 whitespace-nowrap text-muted-foreground">
                              {format(d, 'EEE')}
                            </td>
                            {taskFilter === 'all' ? (
                              visibleTasks.map((t) => (
                                <td key={t.id} className="p-3 text-center">
                                  <StatusCell s={isMarked(t.id, d, t)} />
                                </td>
                              ))
                            ) : (
                              <td className="p-3 text-center">
                                <StatusCell
                                  s={visibleTasks[0] ? isMarked(visibleTasks[0].id, d, visibleTasks[0]) : 'na'}
                                />
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </GlassCard>
            )}

            <GlassCard className="p-4">
              {(() => {
                const s = monthStats(days);
                return (
                  <div className="flex flex-wrap gap-4 sm:gap-6 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">Marked</p>
                      <p className="text-lg font-semibold text-green-500">{s.yes}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Missed</p>
                      <p className="text-lg font-semibold text-red-500">{s.no}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Total Slots</p>
                      <p className="text-lg font-semibold">{s.total}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Completion Rate</p>
                      <p className="text-lg font-semibold text-primary">{s.rate}%</p>
                    </div>
                  </div>
                );
              })()}
            </GlassCard>
          </TabsContent>

          <TabsContent value="compare" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: format(monthDate, 'MMMM yyyy'), data: monthStats(days) },
                {
                  label: format(compareDate, 'MMMM yyyy'),
                  data: monthStats(compareDays),
                },
              ].map((m, i) => (
                <GlassCard key={i} className="p-4 space-y-3">
                  <h3 className="font-semibold">{m.label}</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Marked</p>
                      <p className="text-xl font-bold text-green-500">
                        {m.data.yes}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Missed</p>
                      <p className="text-xl font-bold text-red-500">{m.data.no}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-xl font-bold">{m.data.total}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Rate</p>
                      <p className="text-xl font-bold text-primary">{m.data.rate}%</p>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            <GlassCard className="p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-3 font-medium">Day #</th>
                      <th className="text-center p-3 font-medium">
                        {format(monthDate, 'MMM yyyy')}
                      </th>
                      <th className="text-center p-3 font-medium">
                        {format(compareDate, 'MMM yyyy')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({
                      length: Math.max(days.length, compareDays.length),
                    }).map((_, i) => {
                      const d1 = days[i];
                      const d2 = compareDays[i];
                      const status = (d?: Date) => {
                        if (!d) return 'na' as const;
                        let yes = 0;
                        let no = 0;
                        visibleTasks.forEach((t) => {
                          const s = isMarked(t.id, d, t);
                          if (s === 'yes') yes++;
                          else if (s === 'no') no++;
                        });
                        if (yes + no === 0) return 'na' as const;
                        return yes >= no ? 'yes' : 'no';
                      };
                      return (
                        <tr key={i} className="border-t border-border/40">
                          <td className="p-3">Day {i + 1}</td>
                          <td className="p-3 text-center">
                            <StatusCell s={status(d1)} />
                          </td>
                          <td className="p-3 text-center">
                            <StatusCell s={status(d2)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          </TabsContent>
        </Tabs>
      </div>
    </PageTransition>
  );
};

export default TaskRecordsPage;
