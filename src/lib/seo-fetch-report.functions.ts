import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireCloudAdmin } from './cloud-auth.server';

const SITE_URL = 'https://lifesynctrack.lovable.app/';
const GATEWAY = 'https://connector-gateway.lovable.dev/google_search_console';
const rowSchema = z.object({ keys: z.array(z.string()).default([]), clicks: z.number(), impressions: z.number(), ctr: z.number(), position: z.number() });
const responseSchema = z.object({ rows: z.array(rowSchema).default([]) });
const fmt = (date: Date) => date.toISOString().slice(0, 10);

export const seoFetchReport = createServerFn({ method: 'POST' }).handler(async () => {
  await requireCloudAdmin();
  const apiKey = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['GOOGLE_SEARCH_CONSOLE_API_KEY'];
  if (!apiKey || !connectionKey) throw new Error('Google Search Console not configured');
  const headers = { Authorization: `Bearer ${apiKey}`, 'X-Connection-Api-Key': connectionKey, 'Content-Type': 'application/json' };
  const today = new Date();
  const end = fmt(today);
  const start = fmt(new Date(today.getTime() - 30 * 86400000));
  const prevEnd = fmt(new Date(today.getTime() - 31 * 86400000));
  const prevStart = fmt(new Date(today.getTime() - 60 * 86400000));
  async function query(body: unknown) {
    const response = await fetch(`${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/searchAnalytics/query`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!response.ok) throw new Error('Could not load Google Search Console data. Please try again.');
    return responseSchema.parse(await response.json());
  }
  const [trend, queries, pages, current, previous] = await Promise.all([
    query({ startDate: start, endDate: end, dimensions: ['date'], rowLimit: 31 }),
    query({ startDate: start, endDate: end, dimensions: ['query'], rowLimit: 15 }),
    query({ startDate: start, endDate: end, dimensions: ['page'], rowLimit: 15 }),
    query({ startDate: start, endDate: end, dimensions: [], rowLimit: 1 }),
    query({ startDate: prevStart, endDate: prevEnd, dimensions: [], rowLimit: 1 }),
  ]);
  const summarize = (data: z.infer<typeof responseSchema>) => {
    const row = data.rows[0];
    return { clicks: row?.clicks ?? 0, impressions: row?.impressions ?? 0, ctr: row?.ctr ?? 0, position: row?.position ?? 0 };
  };
  return { period: { start, end }, previousPeriod: { start: prevStart, end: prevEnd }, current: summarize(current), previous: summarize(previous), trend: trend.rows, topQueries: queries.rows, topPages: pages.rows };
});
