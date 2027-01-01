-- Migration 0014: Islamic Adhkar Pop-up System (40 Authentic Adhkar)
-- Creates platform_settings (key: adhkar_settings) and adhkar tables
-- with RLS using public.has_role(auth.uid(), 'admin') and Realtime enabled.

-- ─── 1. Platform Settings Table ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.platform_settings (key, value, description)
VALUES (
  'adhkar_settings',
  '{"enabled": true, "intervalSeconds": 30, "displaySeconds": 20}'::jsonb,
  'Controls Islamic Adhkar popup visibility, repeat interval (seconds), and display duration (seconds).'
)
ON CONFLICT (key) DO NOTHING;

GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.platform_settings FROM anon;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS platform_settings_read_anon ON public.platform_settings;
CREATE POLICY platform_settings_read_anon
  ON public.platform_settings FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS platform_settings_read_auth ON public.platform_settings;
CREATE POLICY platform_settings_read_auth
  ON public.platform_settings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS platform_settings_admin_write ON public.platform_settings;
CREATE POLICY platform_settings_admin_write
  ON public.platform_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ─── 2. Adhkar Table ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.adhkar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_adhkar_active_order
  ON public.adhkar (is_active, sort_order ASC, created_at ASC);

GRANT SELECT ON public.adhkar TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.adhkar TO authenticated;
GRANT ALL ON public.adhkar TO service_role;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.adhkar FROM anon;

ALTER TABLE public.adhkar ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS adhkar_read_anon ON public.adhkar;
CREATE POLICY adhkar_read_anon
  ON public.adhkar FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS adhkar_read_auth ON public.adhkar;
CREATE POLICY adhkar_read_auth
  ON public.adhkar FOR SELECT TO authenticated
  USING (is_active = true OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS adhkar_admin_write ON public.adhkar;
CREATE POLICY adhkar_admin_write
  ON public.adhkar FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ─── 3. Enable Supabase Realtime (safe if publication exists) ───────────────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'platform_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.platform_settings;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'adhkar'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.adhkar;
    END IF;
  END IF;
END $$;

-- ─── 4. Seed 40 Authentic Adhkar (idempotent insert) ─────────────────────────
INSERT INTO public.adhkar (text, source, sort_order, is_active)
SELECT v.text, v.source, v.sort_order, true
FROM (VALUES
  ('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'صحيح البخاري (6406) وصحيح مسلم (2694)', 1),
  ('سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ', 'صحيح مسلم (2137)', 2),
  ('لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', 'صحيح البخاري (6403) وصحيح مسلم (2691)', 3),
  ('لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'صحيح البخاري (4205) وصحيح مسلم (2704)', 4),
  ('أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 'صحيح البخاري (6307)', 5),
  ('اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ', 'صحيح مسلم (408)', 6),
  ('الْحَمْدُ لِلَّهِ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ', 'صحيح البخاري (799) وصحيح مسلم (600)', 7),
  ('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'صحيح البخاري (6405) وصحيح مسلم (2691)', 8),
  ('لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', 'سورة الأنبياء: 87', 9),
  ('حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', 'سورة آل عمران: 173 / صحيح البخاري (4563)', 10),
  ('اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا', 'سنن ابن ماجه (925) — حصن المسلم', 11),
  ('يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ', 'سنن الترمذي (3524) — حصن المسلم', 12),
  ('اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ', 'سنن أبي داود (1522) — حصن المسلم', 13),
  ('رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', 'صحيح مسلم (34)', 14),
  ('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', 'صحيح مسلم (2726)', 15),
  ('رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'سورة البقرة: 201 / صحيح البخاري (6389)', 16),
  ('اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', 'سنن الترمذي (3513)', 17),
  ('لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ', 'صحيح البخاري (6346) وصحيح مسلم (2730)', 18),
  ('اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي', 'صحيح مسلم (2697)', 19),
  ('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'سورة الفاتحة: 2', 20),
  ('يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ', 'سنن الترمذي (2140)', 21),
  ('اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى', 'صحيح مسلم (2721)', 22),
  ('أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ', 'سنن أبي داود (1517) والترمذي (3577)', 23),
  ('اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ', 'صحيح البخاري (6369)', 24),
  ('اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ', 'سنن الترمذي (3563)', 25),
  ('اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ', 'سنن أبي داود (5090) — حصن المسلم', 26),
  ('بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', 'سنن أبي داود (5088) والترمذي (3388)', 27),
  ('رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', 'سورة طه: 25–26', 28),
  ('رَبِّ زِدْنِي عِلْمًا', 'سورة طه: 114', 29),
  ('رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ', 'سورة آل عمران: 8', 30),
  ('اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ', 'سنن ابن ماجه (3871) — حصن المسلم', 31),
  ('اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ', 'صحيح مسلم (2654)', 32),
  ('اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ', 'صحيح مسلم (2739)', 33),
  ('اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي', 'صحيح مسلم (2720)', 34),
  ('سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ', 'سنن الترمذي (3464)', 35),
  ('اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا', 'صحيح مسلم (601)', 36),
  ('رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ', 'سنن أبي داود (1516) والترمذي (3434)', 37),
  ('اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ، وَحُبَّ مَنْ يُحِبُّكَ، وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ', 'سنن الترمذي (3490)', 38),
  ('لَا إِلَهَ إِلَّا اللَّهُ الْمَلِكُ الْحَقُّ الْمُبِينُ', 'صحيح البخاري (تفسير النمل) / حصن المسلم', 39),
  ('رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ', 'سورة إبراهيم: 41', 40)
) AS v(text, source, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.adhkar a WHERE a.text = v.text);
