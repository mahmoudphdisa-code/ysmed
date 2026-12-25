-- Migration 0009: Industrial Products, Machinery & Offers Catalog
-- Mirrors public.smart_products to support full Admin Dashboard management,
-- dynamic pricing, offers/discounts, stock tracking, and realtime storefront sync.

CREATE TABLE IF NOT EXISTS public.industrial_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  sku text NOT NULL DEFAULT 'YSM-IND-001',
  title_en text NOT NULL,
  title_ar text NOT NULL,
  category text NOT NULL,
  category_name_en text NOT NULL,
  category_name_ar text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  description_ar text NOT NULL DEFAULT '',
  features_en jsonb NOT NULL DEFAULT '[]'::jsonb,
  features_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  base_price_egp integer NOT NULL,
  original_price_egp integer,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  voltage text NOT NULL DEFAULT '380V 3-Phase',
  grade text NOT NULL DEFAULT 'Heavy Duty',
  in_stock boolean NOT NULL DEFAULT true,
  stock_quantity integer NOT NULL DEFAULT 10,
  is_popular boolean NOT NULL DEFAULT false,
  is_deal boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  rating numeric(3,2) NOT NULL DEFAULT 4.90,
  reviews_count integer NOT NULL DEFAULT 18,
  variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  available_capacities jsonb NOT NULL DEFAULT '[]'::jsonb,
  available_grades jsonb NOT NULL DEFAULT '["Standard", "Heavy Duty"]'::jsonb,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT ON public.industrial_products TO anon, authenticated;
GRANT ALL ON public.industrial_products TO service_role;
GRANT ALL ON public.industrial_products TO authenticated;

-- RLS
ALTER TABLE public.industrial_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible industrial products" ON public.industrial_products;
CREATE POLICY "Public can view visible industrial products"
  ON public.industrial_products FOR SELECT TO anon, authenticated
  USING (is_hidden = false OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin')));

DROP POLICY IF EXISTS "Admins insert industrial products" ON public.industrial_products;
CREATE POLICY "Admins insert industrial products"
  ON public.industrial_products FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update industrial products" ON public.industrial_products;
CREATE POLICY "Admins update industrial products"
  ON public.industrial_products FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete industrial products" ON public.industrial_products;
CREATE POLICY "Admins delete industrial products"
  ON public.industrial_products FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Atomic stock decrement on order confirmation
CREATE OR REPLACE FUNCTION public.decrement_industrial_product_stock(order_items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item jsonb;
  target_id text;
  req_qty integer;
  updated_count integer := 0;
BEGIN
  IF order_items IS NULL OR jsonb_array_length(order_items) = 0 THEN
    RETURN jsonb_build_object('success', true, 'updated', 0);
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(order_items)
  LOOP
    target_id := COALESCE(item->>'productId', item->>'id', item->>'slug');
    req_qty := GREATEST(1, COALESCE((item->>'quantity')::integer, 1));

    IF target_id IS NOT NULL THEN
      UPDATE public.industrial_products
      SET
        stock_quantity = GREATEST(0, stock_quantity - req_qty),
        in_stock = (GREATEST(0, stock_quantity - req_qty) > 0),
        updated_at = now()
      WHERE slug = target_id OR sku = target_id OR id::text = target_id;

      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'updated', updated_count);
END;
$$;

-- Direct admin stock adjustment
CREATE OR REPLACE FUNCTION public.set_industrial_product_stock(p_product_id text, p_quantity integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.industrial_products
  SET
    stock_quantity = GREATEST(0, p_quantity),
    in_stock = (GREATEST(0, p_quantity) > 0),
    updated_at = now()
  WHERE slug = p_product_id OR sku = p_product_id OR id::text = p_product_id;

  RETURN jsonb_build_object('success', FOUND, 'new_quantity', GREATEST(0, p_quantity));
END;
$$;

GRANT EXECUTE ON FUNCTION public.decrement_industrial_product_stock(jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_industrial_product_stock(text, integer) TO authenticated, service_role;

-- Seed initial catalog rows (idempotent upsert by slug)
INSERT INTO public.industrial_products (
  slug, sku, title_en, title_ar, category, category_name_en, category_name_ar,
  description_en, description_ar, base_price_egp, original_price_egp,
  voltage, grade, in_stock, stock_quantity, is_popular, is_deal, order_index, specs
)
VALUES
(
  'servo-voltage-stabilizer-3ph', 'YSM-STAB-3P-30',
  '3-Phase Industrial Servo Voltage Stabilizer', 'منظم جهد صناعي ثلاثي الطور (سيرفو)',
  'stabilizers', 'Voltage Stabilizers', 'منظمات الجهد',
  'Heavy-duty automatic servo voltage regulator protecting CNC machines, production lines, chillers, and medical equipment from grid fluctuations.',
  'منظم جهد أوتوماتيكي عالي التحمل لحماية ماكينات CNC وخطوط الإنتاج والمبردات والأجهزة الطبية من تذبذب الجهد الكهربائي.',
  28500, 33500, '380V 3-Phase', 'Heavy Duty', true, 14, true, true, 1,
  '{"powerRating":"15 – 100 kVA","protectionRating":"IP31 / IP54 Optional","certification":"CE • ISO 9001"}'::jsonb
),
(
  'industrial-online-ups-3ph', 'YSM-UPS-ONL-10',
  'Industrial Double-Conversion Online UPS', 'نظام UPS صناعي أونلاين مزدوج التحويل',
  'power', 'UPS & Backup Power', 'أنظمة UPS والطاقة',
  'Zero-transfer-time true online UPS built for factories, hospital labs, server rooms, and continuous control panels.',
  'وحدة طاقة غير منقطعة أونلاين بزمن تحويل صفر لحماية غرف السيرفرات والمعامل الطبية ولوحات التحكم الصناعية.',
  36900, 42500, '380V 3-Phase', 'Industrial Pro', true, 9, true, true, 2,
  '{"powerRating":"6 – 40 kVA","protectionRating":"IP20 / Filtered Intake","certification":"IEC 62040 • CE"}'::jsonb
),
(
  'custom-plc-scada-control-panel', 'YSM-PLC-PNL-V2',
  'Custom Industrial PLC & HMI Automation Panel', 'لوحة تحكم وأتمتة صناعية مبرمجة (PLC + HMI)',
  'automation', 'PLC & Control Panels', 'لوحات التحكم والأتمتة',
  'Turnkey IP65 control cabinet featuring PLC, color HMI touchscreen, VFD speed drives, safety relays, and SCADA telemetry.',
  'لوحة تحكم صناعية متكاملة بدرجة حماية IP65 تضم وحدة PLC وشاشة لمس HMI ومغيرات سرعة VFD ومرحلات حماية.',
  42000, 49500, '380V 3-Phase', 'Industrial Pro', true, 6, true, false, 3,
  '{"powerRating":"5.5 – 75 kW","protectionRating":"IP65 Dust/Water Tight","certification":"IEC 61439 • CE"}'::jsonb
),
(
  'variable-frequency-drive-vfd', 'YSM-VFD-3P-11',
  'Heavy-Duty Variable Frequency Drive (VFD Inverter)', 'مغير سرعة صناعي (إنفرتر VFD) للمحركات',
  'automation', 'PLC & Control Panels', 'لوحات التحكم والأتمتة',
  'Vector-control AC motor inverter delivering soft start/stop, torque control, and up to 35% energy savings.',
  'إنفرتر تحكم متجهي في سرعة المحركات يوفر بدء وتشغيل ناعم وتوفيراً يصل إلى 35% من استهلاك الكهرباء.',
  9800, 11800, '380V 3-Phase', 'Heavy Duty', true, 22, false, true, 4,
  '{"powerRating":"2.2 – 37 kW","protectionRating":"IP20 (Cabinet Mount)","certification":"CE • RoHS"}'::jsonb
),
(
  'rotary-screw-air-compressor', 'YSM-CMP-SCR-15',
  'Rotary Screw Air Compressor (Integrated Tank & Dryer)', 'ضاغط هواء حلزوني صناعي (خزان ومجفف مدمج)',
  'compressors', 'Air Compressors', 'ضواغط الهواء',
  'Continuous 24/7 duty rotary screw compressor engineered for silent, energy-efficient compressed air supply.',
  'ضاغط هواء حلزوني للعمل المتواصل 24/7 بتشغيل هادئ وكفاءة عالية في استهلاك الطاقة للورش ومصانع التعبئة.',
  118000, 135000, '380V 3-Phase', 'Industrial Pro', true, 4, true, true, 5,
  '{"powerRating":"7.5 – 22 kW (10–30 HP)","protectionRating":"IP54 Enclosed Motor","certification":"CE • ISO 1217"}'::jsonb
),
(
  'industrial-centrifugal-pump-3ph', 'YSM-PMP-CF-75',
  'Cast-Iron Industrial Centrifugal Water Pump', 'مضخة طرد مركزي صناعية من الزهر المقوى',
  'motors', 'Motors & Industrial Pumps', 'المحركات والمضخات',
  'High-flow stainless-impeller centrifugal pump engineered for factory cooling loops, irrigation, and aquaculture.',
  'مضخة طرد مركزي عالية التدفق بمروحة ستانلس ستيل مثالية لدوائر التبريد الصناعية والري الزراعي والاستزراع السمكي.',
  18900, 22400, '380V 3-Phase', 'Heavy Duty', true, 11, false, false, 6,
  '{"powerRating":"3 – 15 kW (4–20 HP)","protectionRating":"IP55 Weatherproof","certification":"CE • ISO 9906"}'::jsonb
),
(
  'ie3-three-phase-induction-motor', 'YSM-MTR-IE3-11',
  'IE3 Premium Efficiency 3-Phase Electric Motor', 'محرك كهربائي صناعي ثلاثي الطور IE3',
  'motors', 'Motors & Industrial Pumps', 'المحركات والمضخات',
  'TEFC cast-iron induction motor designed for continuous S1 industrial duty on conveyors, mixers, and blowers.',
  'محرك حثي صناعي مبرد بالمروحة بهيكل زهر متين للعمل المتواصل S1 على السيور الناقلة والخلاطات والمراوح.',
  11200, 13400, '380V 3-Phase', 'Standard', true, 18, false, false, 7,
  '{"powerRating":"2.2 – 22 kW","protectionRating":"IP55 Dust & Jet Proof","certification":"IEC 60034 • CE"}'::jsonb
),
(
  'digital-mig-tig-inverter-welder', 'YSM-WLD-MIG-350',
  'Digital IGBT MIG/MAG & MMA Inverter Welder', 'ماكينة لحام صناعية رقمية IGBT (MIG/MAG/MMA)',
  'welding', 'Welding & Fabrication', 'ماكينات اللحام والتشكيل',
  'Industrial synergic MIG/MAG & stick welding machine with heavy-duty wire feeder and stable arc control.',
  'ماكينة لحام صناعية متعددة الأنظمة بتقنية IGBT مع وحدة تغذية سلك قوية وثبات قوس كهربائي ممتاز.',
  24900, 29500, '380V 3-Phase', 'Heavy Duty', true, 7, true, false, 8,
  '{"powerRating":"250 – 500 A Output","protectionRating":"IP23S Workshop Grade","certification":"CE • EN 60974-1"}'::jsonb
),
(
  'industrial-hybrid-solar-inverter', 'YSM-SOL-HYB-15',
  '3-Phase Industrial Hybrid Solar Inverter & MPPT', 'إنفرتر طاقة شمسية هجين ثلاثي الطور صناعي',
  'solar', 'Solar & Hybrid Systems', 'الطاقة الشمسية الصناعية',
  'High-voltage dual-MPPT hybrid inverter combining solar PV, lithium battery storage, grid power, and generator backup.',
  'إنفرتر هجين عالي الجهد يجمع بين الألواح الشمسية والبطاريات وشبكة الكهرباء والمولد لتأمين طاقة مستمرة.',
  68500, 79000, 'Hybrid', 'Industrial Pro', true, 8, true, true, 9,
  '{"powerRating":"10 – 50 kW","protectionRating":"IP65 Outdoor Ready","certification":"CE • IEC 62109"}'::jsonb
),
(
  'stainless-conveyor-sealing-machine', 'YSM-PKG-CNV-200',
  'Stainless Steel Packaging Conveyor & Sealer Line', 'سير تعبئة وتغليف ستانلس ستيل مع ماكينة لحام',
  'packaging', 'Packaging & Conveyors', 'التعبئة وخطوط المناولة',
  'Food-grade AISI 304 motorized conveyor belt paired with continuous band sealer and optical product counter.',
  'سير نقل كهربائي من الستانلس ستيل الغذائي مزود بماكينة لحام مستمر للأكياس وحساس عدّ ضوئي.',
  39500, 46000, '220V 1-Phase', 'Heavy Duty', true, 3, false, false, 10,
  '{"powerRating":"1.5 kW Integrated","protectionRating":"IP54 Washdown Zone","certification":"CE • Food-Grade 304"}'::jsonb
),
(
  'compact-digital-voltage-stabilizer', 'YSM-STAB-1P-10',
  'Single-Phase Digital Voltage Stabilizer (Clinics & Offices)', 'منظم جهد رقمي أحادي الطور للعيادات والمكاتب',
  'stabilizers', 'Voltage Stabilizers', 'منظمات الجهد',
  'Quiet, compact automatic voltage stabilizer protecting dental chairs, analyzers, HVAC units, and electronics.',
  'منظم جهد أوتوماتيكي هادئ ومضغوط لحماية كراسي الأسنان وأجهزة التحاليل والتكييفات والإلكترونيات.',
  12400, 14900, '220V 1-Phase', 'Standard', true, 25, false, true, 11,
  '{"powerRating":"5 – 15 kVA","protectionRating":"IP20 Indoor Enclosure","certification":"CE • ISO 9001"}'::jsonb
),
(
  'automatic-transfer-switch-ats-panel', 'YSM-ATS-100A',
  'Automatic Transfer Switch (ATS) Generator Panel', 'لوحة تحويل تلقائي (ATS) بين الشبكة والمولد',
  'power', 'UPS & Backup Power', 'أنظمة UPS والطاقة',
  'Fully automatic mains-to-generator changeover panel with programmable warm-up timer and interlock protection.',
  'لوحة تحويل أوتوماتيكية متكاملة بين كهرباء الشبكة والمولد الاحتياطي مع حماية إنترلوك ميكانيكية وكهربائية.',
  21800, 25500, '380V 3-Phase', 'Heavy Duty', true, 10, false, false, 12,
  '{"powerRating":"63A – 400A","protectionRating":"IP54 Steel Cabinet","certification":"IEC 60947-6-1"}'::jsonb
)
ON CONFLICT (slug) DO UPDATE SET
  base_price_egp = EXCLUDED.base_price_egp,
  original_price_egp = EXCLUDED.original_price_egp,
  in_stock = EXCLUDED.in_stock,
  stock_quantity = EXCLUDED.stock_quantity,
  is_deal = EXCLUDED.is_deal,
  is_popular = EXCLUDED.is_popular,
  updated_at = now();
