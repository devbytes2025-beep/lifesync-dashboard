// Daily SEO monitoring: verification, sitemap reachability, and indexing coverage
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_URL = "https://lifesynctrack.lovable.app/";
const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";

interface Alert {
  severity: "info" | "warning" | "critical";
  alert_type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

async function runChecks(): Promise<Alert[]> {
  const alerts: Alert[] = [];
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const GSC_KEY = Deno.env.get("GOOGLE_SEARCH_CONSOLE_API_KEY");

  // 1. Sitemap reachability
  try {
    const r = await fetch(`${SITE_URL}sitemap.xml`);
    if (!r.ok) {
      alerts.push({
        severity: "critical",
        alert_type: "sitemap_unreachable",
        title: "Sitemap not reachable",
        message: `Fetching /sitemap.xml returned HTTP ${r.status}.`,
      });
    } else {
      const text = await r.text();
      const urlCount = (text.match(/<loc>/g) || []).length;
      if (urlCount === 0) {
        alerts.push({
          severity: "warning",
          alert_type: "sitemap_empty",
          title: "Sitemap has no URLs",
          message: "Sitemap.xml is reachable but contains zero <loc> entries.",
        });
      }
    }
  } catch (e) {
    alerts.push({
      severity: "critical",
      alert_type: "sitemap_unreachable",
      title: "Sitemap fetch failed",
      message: `Network error fetching sitemap: ${(e as Error).message}`,
    });
  }

  // 2. Robots.txt reachability
  try {
    const r = await fetch(`${SITE_URL}robots.txt`);
    if (!r.ok) {
      alerts.push({
        severity: "warning",
        alert_type: "robots_unreachable",
        title: "robots.txt not reachable",
        message: `Fetching /robots.txt returned HTTP ${r.status}.`,
      });
    }
  } catch {/* ignore */}

  if (!LOVABLE_API_KEY || !GSC_KEY) {
    alerts.push({
      severity: "warning",
      alert_type: "gsc_not_configured",
      title: "Google Search Console not connected",
      message: "GSC connector credentials missing — verification & indexing checks were skipped.",
    });
    return alerts;
  }

  const headers = {
    Authorization: `Bearer ${LOVABLE_API_KEY}`,
    "X-Connection-Api-Key": GSC_KEY,
    "Content-Type": "application/json",
  };

  // 3. Site verification — confirm property is in user's GSC list
  try {
    const r = await fetch(`${GATEWAY}/webmasters/v3/sites`, { headers });
    if (r.ok) {
      const data = await r.json();
      const found = (data.siteEntry || []).some(
        (s: { siteUrl: string }) => s.siteUrl === SITE_URL,
      );
      if (!found) {
        alerts.push({
          severity: "critical",
          alert_type: "site_not_verified",
          title: "Site missing from Search Console",
          message: `${SITE_URL} is no longer present in your verified GSC properties.`,
        });
      }
    } else {
      alerts.push({
        severity: "warning",
        alert_type: "gsc_api_error",
        title: "Search Console API error",
        message: `Sites list returned HTTP ${r.status}.`,
      });
    }
  } catch (e) {
    alerts.push({
      severity: "warning",
      alert_type: "gsc_api_error",
      title: "Search Console unreachable",
      message: (e as Error).message,
    });
  }

  // 4. Sitemap submission status
  try {
    const r = await fetch(
      `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/sitemaps`,
      { headers },
    );
    if (r.ok) {
      const data = await r.json();
      const sitemap = (data.sitemap || []).find((s: { path: string }) =>
        s.path?.endsWith("/sitemap.xml")
      );
      if (!sitemap) {
        alerts.push({
          severity: "warning",
          alert_type: "sitemap_not_submitted",
          title: "Sitemap not submitted to Google",
          message: "Submit /sitemap.xml in Search Console so Google can crawl it.",
        });
      } else if (sitemap.errors > 0 || sitemap.warnings > 0) {
        alerts.push({
          severity: sitemap.errors > 0 ? "critical" : "warning",
          alert_type: "sitemap_errors",
          title: "Sitemap has issues in Search Console",
          message: `${sitemap.errors ?? 0} errors, ${sitemap.warnings ?? 0} warnings reported by Google.`,
          metadata: sitemap,
        });
      }
    }
  } catch {/* ignore */}

  // 5. Indexing coverage (last 7 days clicks/impressions presence as a signal)
  try {
    const today = new Date();
    const start = new Date(today.getTime() - 7 * 86400000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const r = await fetch(
      `${GATEWAY}/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/searchAnalytics/query`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          startDate: fmt(start),
          endDate: fmt(today),
          dimensions: ["page"],
          rowLimit: 25,
        }),
      },
    );
    if (r.ok) {
      const data = await r.json();
      const rows = data.rows || [];
      const totalImpressions = rows.reduce(
        (s: number, x: { impressions: number }) => s + (x.impressions || 0),
        0,
      );
      if (rows.length === 0 || totalImpressions === 0) {
        alerts.push({
          severity: "info",
          alert_type: "no_indexing_signal",
          title: "No search impressions in 7 days",
          message: "Google has not surfaced any pages in search results yet — this is normal for new sites.",
        });
      }
    }
  } catch {/* ignore */}

  return alerts;
}

async function verifyAdmin(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return { ok: false }; // cron job — no auth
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
  // If there's an auth header but user is not admin, block
  if (adminCheck.status) {
    return new Response(
      JSON.stringify({ error: adminCheck.message }),
      { status: adminCheck.status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const alerts = await runChecks();

    // Auto-resolve previous alerts for types we no longer detect
    const activeTypes = new Set(alerts.map((a) => a.alert_type));
    const { data: existing } = await supabase
      .from("seo_alerts")
      .select("id, alert_type")
      .eq("resolved", false);
    const toResolve = (existing || [])
      .filter((a) => !activeTypes.has(a.alert_type))
      .map((a) => a.id);
    if (toResolve.length) {
      await supabase
        .from("seo_alerts")
        .update({ resolved: true, resolved_at: new Date().toISOString() })
        .in("id", toResolve);
    }

    // Insert new alerts (dedupe against open alerts of same type)
    const openTypes = new Set((existing || []).map((a) => a.alert_type));
    const inserts = alerts.filter((a) => !openTypes.has(a.alert_type));
    if (inserts.length) {
      await supabase.from("seo_alerts").insert(inserts);
    }

    return new Response(
      JSON.stringify({ ok: true, checked: alerts.length, new: inserts.length, resolved: toResolve.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("seo-monitor error", e);
    return new Response(
      JSON.stringify({ ok: false, error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
