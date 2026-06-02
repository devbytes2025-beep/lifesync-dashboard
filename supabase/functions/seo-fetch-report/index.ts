// Returns Google Search Console data for the last 30 days for the SEO report
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_URL = "https://lifesynctrack.lovable.app/";
const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";

const fmt = (d: Date) => d.toISOString().slice(0, 10);

async function gscQuery(headers: Record<string, string>, body: unknown) {
  const r = await fetch(
    `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/searchAnalytics/query`,
    { method: "POST", headers, body: JSON.stringify(body) },
  );
  if (!r.ok) return { rows: [] };
  return await r.json();
}

async function verifyAdmin(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) {
    return { ok: false, status: 401, message: "Unauthorized" };
  }
  const jwt = authHeader.replace("Bearer ", "");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
  if (authError || !user) {
    return { ok: false, status: 401, message: "Unauthorized" };
  }
  const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
    _user_id: user.id,
    _role: "admin",
  });
  if (roleError || !isAdmin) {
    return { ok: false, status: 403, message: "Forbidden" };
  }
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const adminCheck = await verifyAdmin(req);
  if (!adminCheck.ok) {
    return new Response(
      JSON.stringify({ error: adminCheck.message }),
      { status: adminCheck.status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const GSC_KEY = Deno.env.get("GOOGLE_SEARCH_CONSOLE_API_KEY");

  if (!LOVABLE_API_KEY || !GSC_KEY) {
    return new Response(
      JSON.stringify({ error: "Google Search Console not configured" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const headers = {
    Authorization: `Bearer ${LOVABLE_API_KEY}`,
    "X-Connection-Api-Key": GSC_KEY,
    "Content-Type": "application/json",
  };

  const today = new Date();
  const end = fmt(today);
  const start = fmt(new Date(today.getTime() - 30 * 86400000));
  const prevEnd = fmt(new Date(today.getTime() - 31 * 86400000));
  const prevStart = fmt(new Date(today.getTime() - 60 * 86400000));

  try {
    const [trend, queries, pages, current, previous] = await Promise.all([
      gscQuery(headers, { startDate: start, endDate: end, dimensions: ["date"], rowLimit: 31 }),
      gscQuery(headers, { startDate: start, endDate: end, dimensions: ["query"], rowLimit: 15 }),
      gscQuery(headers, { startDate: start, endDate: end, dimensions: ["page"], rowLimit: 15 }),
      gscQuery(headers, { startDate: start, endDate: end, dimensions: [], rowLimit: 1 }),
      gscQuery(headers, { startDate: prevStart, endDate: prevEnd, dimensions: [], rowLimit: 1 }),
    ]);

    const summarize = (d: { rows?: { clicks: number; impressions: number; ctr: number; position: number }[] }) => {
      const r = d.rows?.[0];
      return {
        clicks: r?.clicks ?? 0,
        impressions: r?.impressions ?? 0,
        ctr: r?.ctr ?? 0,
        position: r?.position ?? 0,
      };
    };

    return new Response(
      JSON.stringify({
        period: { start, end },
        previousPeriod: { start: prevStart, end: prevEnd },
        current: summarize(current),
        previous: summarize(previous),
        trend: trend.rows || [],
        topQueries: queries.rows || [],
        topPages: pages.rows || [],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
