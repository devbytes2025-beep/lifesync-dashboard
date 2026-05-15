-- Enable extensions for scheduled SEO monitoring
create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- Alerts table
create table if not exists public.seo_alerts (
  id uuid primary key default gen_random_uuid(),
  severity text not null check (severity in ('info','warning','critical')),
  alert_type text not null,
  title text not null,
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_seo_alerts_created_at on public.seo_alerts(created_at desc);
create index if not exists idx_seo_alerts_resolved on public.seo_alerts(resolved);

alter table public.seo_alerts enable row level security;

-- Any authenticated user (single-owner app) can read and resolve alerts
create policy "Authenticated can read seo alerts"
  on public.seo_alerts for select to authenticated using (true);

create policy "Authenticated can update seo alerts"
  on public.seo_alerts for update to authenticated using (true) with check (true);

-- No INSERT policy: service role only

-- Schedule daily monitor at 06:00 UTC
select cron.schedule(
  'seo-monitor-daily',
  '0 6 * * *',
  $$
  select net.http_post(
    url:='https://cppnoitkizkxuobupwbz.supabase.co/functions/v1/seo-monitor',
    headers:='{"Content-Type": "application/json", "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNwcG5vaXRraXpreHVvYnVwd2J6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc4NDMxMzAsImV4cCI6MjA4MzQxOTEzMH0.3H94G8YzQ7IJbPNeNKFfHgHStlMvBJ8lDdU3UwDmMxE"}'::jsonb,
    body:='{"source":"cron"}'::jsonb
  );
  $$
);