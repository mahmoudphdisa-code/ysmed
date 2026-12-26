-- Migration 0010: Homepage Hero Advertising Studio
-- Powers the animated advertising studio beside the homepage hero text.
-- Fully managed from the Admin Dashboard with realtime storefront sync.

CREATE TABLE IF NOT EXISTS public.hero_ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_en text NOT NULL DEFAULT 'Featured',
  badge_ar text NOT NULL DEFAULT 'مميز',
  title_en text NOT NULL,
  title_ar text NOT NULL,
  subtitle_en text NOT NULL DEFAULT '',
  subtitle_ar text NOT NULL DEFAULT '',
  highlight_en text NOT NULL DEFAULT '',
  highlight_ar text NOT NULL DEFAULT '',
  cta_label_en text NOT NULL DEFAULT 'Learn More',
  cta_label_ar text NOT NULL DEFAULT 'اعرف المزيد',
  cta_url text NOT NULL DEFAULT '/products',
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  animation_style text NOT NULL DEFAULT 'ken-burns',
  duration_seconds integer NOT NULL DEFAULT 5,
  accent_color text NOT NULL DEFAULT 'cyan',
  is_hidden boolean NOT NULL DEFAULT false,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT ON public.hero_ads TO anon, authenticated;
GRANT ALL ON public.hero_ads TO service_role;
GRANT ALL ON public.hero_ads TO authenticated;

-- RLS
ALTER TABLE public.hero_ads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible hero ads" ON public.hero_ads;
CREATE POLICY "Public can view visible hero ads"
  ON public.hero_ads FOR SELECT TO anon, authenticated
  USING (is_hidden = false OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')));

DROP POLICY IF EXISTS "Admins insert hero ads" ON public.hero_ads;
CREATE POLICY "Admins insert hero ads"
  ON public.hero_ads FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update hero ads" ON public.hero_ads;
CREATE POLICY "Admins update hero ads"
  ON public.hero_ads FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete hero ads" ON public.hero_ads;
CREATE POLICY "Admins delete hero ads"
  ON public.hero_ads FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Enable Realtime (safe if publication exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'hero_ads'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.hero_ads;
    END IF;
  END IF;
END $$;

-- Optional: Seed starter advertising slides only if table is empty
INSERT INTO public.hero_ads (
  badge_en, badge_ar,
  title_en, title_ar,
  subtitle_en, subtitle_ar,
  highlight_en, highlight_ar,
  cta_label_en, cta_label_ar,
  cta_url, images,
  animation_style, duration_seconds, accent_color,
  is_hidden, order_index
)
SELECT * FROM (VALUES
  (
    'Industrial Offers', 'عروض صناعية',
    'Heavy-Duty Industrial Machines & CNC', 'ماكينات صناعية وأنظمة CNC للخدمة الشاقة',
    'Air compressors, servo stabilizers, frequency inverters, and industrial automation lines ready for delivery.',
    'ضواغط هواء، منظمات جهد، إنفرترات تردد، وخطوط أتمتة صناعية جاهزة للتوريد والتركيب.',
    'Up to -20%', 'خصم حتى 20%',
    'Explore Products', 'تصفح المنتجات',
    '/products', '[]'::jsonb,
    'ken-burns', 5, 'gold',
    false, 0
  ),
  (
    'Smart Homes', 'المنازل الذكية',
    'Upgrade Your Space to Smart Living', 'حوّل منزلك أو مكتبك إلى مساحة ذكية متكاملة',
    'Wi-Fi & Zigbee touch switches, smart locks, climate control, and voice-automated scenes.',
    'مفاتيح لمس ذكية، أقفال إلكترونية، تحكم في التكييف، ومشاهد أتمتة صوتية متكاملة.',
    'Turnkey Setup', 'توريد وتركيب',
    'View Smart Store', 'متجر المنازل الذكية',
    '/smart-homes', '[]'::jsonb,
    'zoom-pan', 5, 'cyan',
    false, 1
  ),
  (
    'Clean Energy', 'الطاقة النظيفة',
    'Solar, Wind & Backup Power Systems', 'أنظمة الطاقة الشمسية والرياح والطوارئ',
    'Reliable hybrid inverters, industrial UPS banks, and off-grid energy stations built for continuous operation.',
    'إنفرترات هجينة موثوقة، أنظمة UPS صناعية، ومحطات طاقة مستقلة لضمان استمرارية التشغيل.',
    'ISO Certified', 'معتمد ISO',
    'Request a Quote', 'اطلب مقايسة',
    '/request', '[]'::jsonb,
    'crossfade', 6, 'emerald',
    false, 2
  ),
  (
    'Graduation Projects', 'مشاريع التخرج',
    'Engineering Prototypes & PCB Studio', 'تنفيذ نماذج التخرج وتصميم الدوائر المطبوعة',
    'End-to-end hardware, embedded firmware, IoT dashboards, and academic engineering supervision.',
    'تصميم وتنفيذ متكامل للهاردوير، البرمجة، لوحات IoT، والإشراف الأكاديمي والهندسي.',
    'Student Support', 'دعم الطلاب',
    'Start Your Project', 'ابدأ مشروعك',
    '/engineering-services', '[]'::jsonb,
    'blur-reveal', 5, 'cyan',
    false, 3
  )
) AS seed(
  badge_en, badge_ar,
  title_en, title_ar,
  subtitle_en, subtitle_ar,
  highlight_en, highlight_ar,
  cta_label_en, cta_label_ar,
  cta_url, images,
  animation_style, duration_seconds, accent_color,
  is_hidden, order_index
)
WHERE NOT EXISTS (SELECT 1 FROM public.hero_ads LIMIT 1);
