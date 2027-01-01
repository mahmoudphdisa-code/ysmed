# توصيف نظام الأذكار الإسلامية المنبثقة (Islamic Adhkar Pop-up System Specification)

هذا الملف يحتوي على توصيف تقني ووظيفي كامل وجاهز لإعادة تنفيذ **نظام الأذكار الإسلامية المنبثقة مع لوحة تحكم الأدمن والتخزين في Supabase** على أي موقع إلكتروني أو تطبيق آخر (React / Next.js / Vue / Capacitor).

---

## 1. نظرة عامة على النظام

نظام خفيف وغير مزعج يعرض للمستخدمين (زوار ومسجّلين، ويب وموبايل) نافذة منبثقة (Pop-up) أنيقة بطابع إسلامي تحتوي على **ذكر أو دعاء صحيح بالتشكيل الكامل مع ذكر مصدره الموثّق**.

### المزايا الرئيسية
- **التحكم الكامل من لوحة الإدارة (Admin):**
  - تفعيل أو إيقاف ظهور الأذكار بالكامل.
  - تعديل **فاصل الظهور** (`intervalSeconds` — القيمة الافتراضية **`30` ثانية**).
  - تعديل **مدة بقاء الذكر على الشاشة** (`displaySeconds` — القيمة الافتراضية **`20` ثانية**).
  - **إضافة / تعديل / إظهار أو إخفاء / حذف** الأذكار وحفظها في قاعدة بيانات **Supabase**.
  - زر **«معاينة ذكر الآن»** داخل لوحة الأدمن لاختبار التصميم والحركة فوراً.
- **عرض متنوع بدون تكرار:** نظام خلط عشوائي (Shuffle Deck) يضمن عدم تكرار نفس الذكر حتى تنتهي كل الأذكار النشطة، ثم يُعاد الخلط دون عرض نفس الذكر مرتين متتاليتين.
- **تصميم إسلامي أنيق + حركة ناعمة:**
  - يظهر **أعلى الصفحة جهة اليمين** (ثابت `fixed` أسفل الهيدر مباشرة).
  - انيميشن دخول وخروج ناعم (**Fade + Slide Down + Scale**).
  - **شريط تقدم (Progress Bar)** يتناقص تدريجياً أثناء فترة عرض الذكر.
  - زر إغلاق يدوي (`×`) يخفي الذكر فوراً ثم يبدأ العدّاد من جديد.
  - متوافق مع الموبايل وتطبيقات الهواتف (يأخذ `env(safe-area-inset-top)` في الحسبان).
- **عمل بدون انقطاع (Graceful Fallback):** يحتوي على نسخة احتياطية محلية من الأذكار الصحيحة تُستخدم فقط إذا تعذر الاتصال بقاعدة البيانات.

---

## 2. بنية قاعدة البيانات (Supabase / PostgreSQL)

### أ) جدول الإعدادات العامة `platform_settings`
يُستخدم لحفظ إعدادات التوقيت والتفعيل عبر مفتاح `adhkar_settings`:

```sql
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

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- القراءة للجميع (الزوار والمسجّلين)
CREATE POLICY platform_settings_read_anon
  ON public.platform_settings FOR SELECT TO anon USING (true);

CREATE POLICY platform_settings_read_auth
  ON public.platform_settings FOR SELECT TO authenticated USING (true);

-- الكتابة والتعديل للأدمن فقط (استبدل public.is_admin() بدالة التحقق من الأدمن في مشروعك)
CREATE POLICY platform_settings_admin_write
  ON public.platform_settings FOR ALL TO authenticated
  USING (private.fn_is_admin())
  WITH CHECK (private.fn_is_admin());

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.platform_settings FROM anon;
```

### ب) جدول الأذكار `adhkar`

```sql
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

ALTER TABLE public.adhkar ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.adhkar FROM anon;

CREATE POLICY adhkar_read_anon
  ON public.adhkar FOR SELECT TO anon USING (is_active = true);

CREATE POLICY adhkar_read_auth
  ON public.adhkar FOR SELECT TO authenticated
  USING (is_active = true OR private.fn_is_admin());

CREATE POLICY adhkar_admin_write
  ON public.adhkar FOR ALL TO authenticated
  USING (private.fn_is_admin())
  WITH CHECK (private.fn_is_admin());
```

---

## 3. قائمة الأذكار الأساسية الموثّقة (20 ذكراً بالتشكيل الكامل)

جميع النصوص مأخوذة من القرآن الكريم، صحيح البخاري، صحيح مسلم، وحصن المسلم:

```sql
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
  ('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'سورة الفاتحة: 2', 20)
) AS v(text, source, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.adhkar a WHERE a.text = v.text);
```

---

## 4. طبقة البيانات والمنطق (Service Layer)

الملفات المرجعية في المشروع:
- `src/data/adhkar.ts` — قائمة الأذكار الاحتياطية المحلية.
- `src/services/adhkarSettingsService.ts` — دوال القراءة والكتابة.

### الواجهات (Interfaces)
```ts
export interface AdhkarSettings {
  enabled: boolean;        // افتراضي: true
  intervalSeconds: number; // افتراضي: 30 (النطاق المسموح: 5 - 3600)
  displaySeconds: number;  // افتراضي: 20 (النطاق المسموح: 3 - 300)
}

export interface DhikrRecord {
  id: string;
  text: string;
  source: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
}
```

### الدوال المطلوبة
- `getAdhkarSettings(forceRefresh?: boolean)` — يقرأ `adhkar_settings` مع كاش محلي لمدة 60 ثانية.
- `updateAdhkarSettings(settings, actorUid?)` — يحفظ الإعدادات في `platform_settings` ويُطلق الحدث `adhkar_settings_updated`.
- `listActiveAdhkar()` — يقرأ الأذكار حيث `is_active = true` (مع Fallback محلي).
- `listAllAdhkar()` — يقرأ كل الأذكار للوحة الأدمن.
- `addDhikr({ text, source, sortOrder, createdBy })` — يضيف ذكراً جديداً ويُطلق `adhkar_list_updated`.
- `updateDhikr(id, { text?, source?, isActive? })` — يعدّل النص أو المصدر أو حالة الإظهار.
- `deleteDhikr(id)` — يحذف الذكر نهائياً من Supabase.
- `triggerAdhkarPreview()` — يُطلق حدث `adhkar_preview` لعرض معاينة فورية.

### آلية التحديث الفوري داخل الجلسة
عند تغيير الإعدادات أو قائمة الأذكار من الأدمن، يتم إطلاق أحداث `window.dispatchEvent(new CustomEvent(...))`:
- `sann3ly:adhkar_settings_updated`
- `sann3ly:adhkar_list_updated`
- `sann3ly:adhkar_preview`

---

## 5. مواصفات مكوّن النافذة المنبثقة (`IslamicAdhkarPopup`)

### الموقع والتموضع
- ثابت `position: fixed; z-index: 50`.
- **أعلى الصفحة جهة اليمين** (في جميع اللغات):
  ```css
  top: calc(4.5rem + env(safe-area-inset-top, 0px)); /* lg: top: 5rem */
  right: 1rem; /* sm: right: 1.5rem */
  left: 1rem;  /* sm: left: auto; width: 390px */
  ```
- **مهم:** `pointer-events-none` على الحاوية الخارجية، و `pointer-events-auto` على البطاقة نفسها حتى لا تحجب النقرات عن الصفحة.

### التصميم البصري
- **الخط العربي:** خط **`Amiri`** من Google Fonts (مع دعم ممتاز للتشكيل):
  ```html
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap" rel="stylesheet" />
  ```
- **الألوان:**
  - **الوضع الفاتح:** خلفية متدرجة دافئة (`#fdfbf4` ← أبيض ← زمردي فاتح جداً) مع إطار ذهبي ناعم (`amber-300/70`) ونص زمردي داكن (`emerald-950`).
  - **الوضع الداكن:** خلفية متدرجة زمردية ليلية (`#0d221c` ← `#102620` ← `#0f172a`) مع نص عاجي دافئ (`amber-50`).
- **الزخرفة:** أيقونة هلال `☪` مع عنوان `ذِكْرٌ وَدُعَاءٌ` + زخرفان هندسيان SVG خفيفا الشفافية في الزوايا.
- **المحتوى:** النص بالتشكيل بين قوسي « » مع `line-height: 2.05` لوضوح التشكيل، وأسفله المصدر بخط صغير بلون ذهبي هادئ.

### دورة الحياة والانيميشن
1. الانتظار `intervalSeconds` (افتراضي `30` ثانية).
2. اختيار ذكر عشوائي جديد بدون تكرار (`shuffleIndices`).
3. الدخول الناعم (`duration-500 ease-out`): من `opacity-0 -translate-y-6 scale-95` إلى `opacity-100 translate-y-0 scale-100`.
4. تشغيل **شريط تقدم (Progress Bar)** عبر `requestAnimationFrame` ينخفض من `100%` إلى `0%` خلال `displaySeconds` (افتراضي `20` ثانية).
5. عند انتهاء المدة أو الضغط على `×`: خروج ناعم (`-translate-y-6 opacity-0 scale-95`) ثم إزالة العنصر من الـ DOM بعد `550ms`، ثم العودة للخطوة (1).

### التركيب العالمي
يُوضع `<IslamicAdhkarPopup />` مرة واحدة داخل المكون الجذر (`App.tsx`) خارج `<Routes>` حتى يظهر في جميع صفحات الموقع وتطبيق الموبايل.

---

## 6. مواصفات لوحة تحكم الأدمن

داخل تبويب **إعدادات الموقع (Site Settings)** أضف بطاقة **«الأذكار الإسلامية المنبثقة»** تشمل:
1. **مفتاح رئيسي (Switch):** تفعيل / إيقاف ظهور النافذة بالكامل.
2. **حقل فاصل الظهور (`intervalSeconds`):** رقم بين `5` و `3600` + أزرار سريعة (`15 / 30 (افتراضي) / 60 / 120 / 300`).
3. **حقل مدة البقاء (`displaySeconds`):** رقم بين `3` و `300` + أزرار سريعة (`10 / 15 / 20 (افتراضي) / 30 / 45`).
4. **أزرار:** «معاينة ذكر الآن» + «حفظ إعدادات الأذكار».
5. **قسم «إدارة قائمة الأذكار المحفوظة»:**
   - نموذج إضافة/تعديل: `Textarea` للنص بالتشكيل + `Input` للمصدر (اختياري) + زر إضافة/تحديث.
   - قائمة قابلة للتمرير تعرض كل الأذكار مع: **مفتاح إظهار/إخفاء (`Switch`)**، **زر تعديل**، **زر حذف**.

---

## 7. برومبت جاهز للنسخ لتنفيذ النظام على موقع آخر

يمكنك إعطاء هذا الملف (أو نسخ النص التالي) لأي مساعد برمجة لبناء نفس النظام فوراً:

> أنشئ نظام «أذكار إسلامية منبثقة (Pop-up)» مطابق للتوصيف الموجود في هذا الملف باستخدام Supabase:
> 1. طبّق جدولي `platform_settings` (بمفتاح `adhkar_settings` وقيم افتراضية `enabled: true, intervalSeconds: 30, displaySeconds: 20`) وجدول `adhkar` مع تفعيل RLS (القراءة للجميع، والكتابة للأدمن فقط) وزرع الأذكار الـ 20 الصحيحة بالتشكيل ومصادرها.
> 2. أنشئ طبقة الخدمة لقراءة وحفظ الإعدادات وإدارة الأذكار (إضافة، تعديل، إظهار/إخفاء، حذف) مع Fallback محلي عند انقطاع الاتصال.
> 3. أنشئ مكوّن `IslamicAdhkarPopup` وركّبه عالمياً ليظهر أعلى الصفحة جهة اليمين بخط `Amiri` وتصميم إسلامي أنيق (زمردي وذهبي وزخرفة هندسية خفيفة) مع شريط تقدم وحركة دخول/خروج ناعمة وزر إغلاق وتدوير عشوائي بدون تكرار.
> 4. أضف داخل لوحة الأدمن بطاقة للتحكم في التفعيل والتوقيت (فاصل الظهور ومدة البقاء) مع زر معاينة فورية وقسم لإضافة/تعديل/إخفاء/حذف الأذكار في Supabase.
