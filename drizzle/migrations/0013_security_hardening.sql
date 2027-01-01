-- Migration 0013: Defensive Security Hardening (DO NOT AUTO-APPLY — REVIEW WITH OWNER FIRST)
-- Addresses findings from the January 1, 2027 review:
--   1. Adds explicit admin role checks inside SECURITY DEFINER stock adjustment RPCs.
--   2. Revokes public anon execution on stock decrement RPCs (prevent unauthenticated stock wiping).
--   3. Adds safe quantity bounds (1..999) on public.cart_items to prevent runaway quantities in DB.
--   4. Prevents authenticated user_id spoofing and adds field length bounds on public.inquiries.

-- 1. Cart quantity safety constraint (clamps any pre-existing invalid rows first)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'cart_items'
  ) THEN
    UPDATE public.cart_items
    SET quantity = GREATEST(1, LEAST(999, quantity))
    WHERE quantity < 1 OR quantity > 999;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'cart_items_quantity_bounds'
    ) THEN
      ALTER TABLE public.cart_items
        ADD CONSTRAINT cart_items_quantity_bounds CHECK (quantity >= 1 AND quantity <= 999);
    END IF;
  END IF;
END $$;

-- 2. Admin-only guard on direct stock adjustment RPCs
CREATE OR REPLACE FUNCTION public.set_smart_product_stock(p_product_id text, p_quantity integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden: admin role required';
  END IF;

  UPDATE public.smart_products
  SET
    stock_quantity = GREATEST(0, p_quantity),
    in_stock = (GREATEST(0, p_quantity) > 0),
    updated_at = now()
  WHERE slug = p_product_id OR id::text = p_product_id;

  RETURN jsonb_build_object('success', FOUND, 'new_quantity', GREATEST(0, p_quantity));
END;
$$;

CREATE OR REPLACE FUNCTION public.set_industrial_product_stock(p_product_id text, p_quantity integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden: admin role required';
  END IF;

  UPDATE public.industrial_products
  SET
    stock_quantity = GREATEST(0, p_quantity),
    in_stock = (GREATEST(0, p_quantity) > 0),
    updated_at = now()
  WHERE slug = p_product_id OR sku = p_product_id OR id::text = p_product_id;

  RETURN jsonb_build_object('success', FOUND, 'new_quantity', GREATEST(0, p_quantity));
END;
$$;

-- 3. Revoke anonymous execution on stock decrement RPCs (should only be called server-side or by authenticated flow)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'decrement_smart_product_stock') THEN
    REVOKE EXECUTE ON FUNCTION public.decrement_smart_product_stock(jsonb) FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'decrement_industrial_product_stock') THEN
    REVOKE EXECUTE ON FUNCTION public.decrement_industrial_product_stock(jsonb) FROM anon;
  END IF;
END $$;

-- 4. Tighten public.inquiries INSERT policy (prevent user_id spoofing + bound text lengths)
DROP POLICY IF EXISTS "Anyone can submit an inquiry" ON public.inquiries;
CREATE POLICY "Anyone can submit an inquiry"
  ON public.inquiries FOR INSERT TO anon, authenticated
  WITH CHECK (
    ((auth.uid() IS NULL AND user_id IS NULL) OR user_id = auth.uid() OR user_id IS NULL)
    AND char_length(trim(name)) BETWEEN 1 AND 120
    AND char_length(trim(email)) BETWEEN 3 AND 255
    AND char_length(trim(message)) BETWEEN 1 AND 4000
  );
