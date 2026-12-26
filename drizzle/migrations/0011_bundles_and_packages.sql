-- Migration 0011: Smart Home Packages & Industrial Bundles Management
-- Gives the Admin Dashboard full control (CRUD, visibility, ordering, discounts,
-- included items, features, and pricing) with live storefront realtime sync.

-- ─── 1. Smart Home Packages (/smart-homes) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.smart_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  property_type_en text NOT NULL DEFAULT 'Apartment',
  property_type_ar text NOT NULL DEFAULT 'شقة سكنية',
  rooms_count integer NOT NULL DEFAULT 3,
  tagline_en text NOT NULL DEFAULT '',
  tagline_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  description_ar text NOT NULL DEFAULT '',
  included_devices jsonb NOT NULL DEFAULT '[]'::jsonb,
  system_type text NOT NULL DEFAULT 'Zigbee',
  main_features jsonb NOT NULL DEFAULT '[]'::jsonb,
  equipment_price_egp integer NOT NULL DEFAULT 0,
  installation_price_egp integer NOT NULL DEFAULT 0,
  discount_percentage integer,
  is_popular boolean NOT NULL DEFAULT false,
  is_recommended boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  ideal_for_en text NOT NULL DEFAULT '',
  ideal_for_ar text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.smart_packages TO anon, authenticated;
GRANT ALL ON public.smart_packages TO service_role;
GRANT ALL ON public.smart_packages TO authenticated;

ALTER TABLE public.smart_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible smart packages" ON public.smart_packages;
CREATE POLICY "Public can view visible smart packages"
  ON public.smart_packages FOR SELECT TO anon, authenticated
  USING (is_hidden = false OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')));

DROP POLICY IF EXISTS "Admins insert smart packages" ON public.smart_packages;
CREATE POLICY "Admins insert smart packages"
  ON public.smart_packages FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update smart packages" ON public.smart_packages;
CREATE POLICY "Admins update smart packages"
  ON public.smart_packages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete smart packages" ON public.smart_packages;
CREATE POLICY "Admins delete smart packages"
  ON public.smart_packages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ─── 2. Industrial Facility Bundles (/products) ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.industrial_bundles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  facility_type_en text NOT NULL DEFAULT 'Workshop',
  facility_type_ar text NOT NULL DEFAULT 'ورشة صناعية',
  segment text NOT NULL DEFAULT 'workshop',
  zones_count integer NOT NULL DEFAULT 2,
  tagline_en text NOT NULL DEFAULT '',
  tagline_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  description_ar text NOT NULL DEFAULT '',
  included_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  voltage_standard text NOT NULL DEFAULT '380V 3-Phase',
  main_features jsonb NOT NULL DEFAULT '[]'::jsonb,
  equipment_price_egp integer NOT NULL DEFAULT 0,
  commissioning_price_egp integer NOT NULL DEFAULT 0,
  discount_percentage integer,
  is_recommended boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  ideal_for_en text NOT NULL DEFAULT '',
  ideal_for_ar text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.industrial_bundles TO anon, authenticated;
GRANT ALL ON public.industrial_bundles TO service_role;
GRANT ALL ON public.industrial_bundles TO authenticated;

ALTER TABLE public.industrial_bundles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible industrial bundles" ON public.industrial_bundles;
CREATE POLICY "Public can view visible industrial bundles"
  ON public.industrial_bundles FOR SELECT TO anon, authenticated
  USING (is_hidden = false OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')));

DROP POLICY IF EXISTS "Admins insert industrial bundles" ON public.industrial_bundles;
CREATE POLICY "Admins insert industrial bundles"
  ON public.industrial_bundles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update industrial bundles" ON public.industrial_bundles;
CREATE POLICY "Admins update industrial bundles"
  ON public.industrial_bundles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete industrial bundles" ON public.industrial_bundles;
CREATE POLICY "Admins delete industrial bundles"
  ON public.industrial_bundles FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Enable Realtime (safe if publication exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'smart_packages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.smart_packages;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'industrial_bundles'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.industrial_bundles;
    END IF;
  END IF;
END $$;
