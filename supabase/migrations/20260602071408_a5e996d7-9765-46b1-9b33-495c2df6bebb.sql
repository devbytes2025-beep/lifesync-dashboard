-- Restrict seo_alerts to admin users only
-- Drop old permissive policies
DROP POLICY IF EXISTS "Authenticated can read seo alerts" ON public.seo_alerts;
DROP POLICY IF EXISTS "Authenticated can update seo alerts" ON public.seo_alerts;

-- Ensure correct grants exist for the table
GRANT SELECT, UPDATE ON public.seo_alerts TO authenticated;
GRANT ALL ON public.seo_alerts TO service_role;

-- Admin-only RLS policies
CREATE POLICY "Admins can read seo alerts"
  ON public.seo_alerts FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update seo alerts"
  ON public.seo_alerts FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete seo alerts"
  ON public.seo_alerts FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));