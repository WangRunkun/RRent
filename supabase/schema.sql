-- RRent: 马来西亚学生二手转租平台 Supabase PostgreSQL 一键初始化脚本（安全加固版）
-- 1. listings / listing_contacts / contact_unlock_logs 三张核心表
-- 2. 数据库层强校验租期 <= 365 天（不超过 1 年）
-- 3. 方案 A 隐私保护：联系方式独立表 + RLS (TO authenticated / (select auth.uid())) + 马来西亚时区每日 10 次限流 RPC
-- 4. 30 天自动过期机制 + 已转出自动隐藏联系方式
-- 5. listing-images 图片云存储桶与上传权限策略

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. 房源公开信息表
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '同学',
  author_school_tag TEXT,
  school_area TEXT NOT NULL CHECK (school_area IN ('um', 'sunway', 'upm', 'ukm')),
  condo_name TEXT NOT NULL,
  title TEXT NOT NULL,
  room_type TEXT NOT NULL CHECK (room_type IN ('master', 'medium', 'small', 'studio', 'whole', 'partition')),
  monthly_rent_rm INTEGER NOT NULL CHECK (monthly_rent_rm >= 100 AND monthly_rent_rm <= 20000),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  gender_pref TEXT NOT NULL DEFAULT 'any' CHECK (gender_pref IN ('female', 'male', 'any')),
  landlord_consent TEXT NOT NULL DEFAULT 'approved' CHECK (landlord_consent IN ('approved', 'negotiable', 'transfer')),
  deposit_type TEXT NOT NULL DEFAULT 'deposit_1_1',
  utility_type TEXT NOT NULL DEFAULT 'submeter_ac',
  tags TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  has_wechat BOOLEAN NOT NULL DEFAULT false,
  has_whatsapp BOOLEAN NOT NULL DEFAULT false,
  has_xiaohongshu BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'rented', 'expired', 'deleted')),
  unlock_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT lease_within_one_year CHECK (
    end_date > start_date AND (end_date - start_date) <= 365
  )
);

-- ============================================================
-- 2. 联系方式隐私独立表（前端匿名不可直读）
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listing_contacts (
  listing_id UUID PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  wechat_id TEXT,
  whatsapp_number TEXT,
  xiaohongshu_id TEXT,
  CONSTRAINT at_least_one_contact CHECK (
    NULLIF(TRIM(COALESCE(wechat_id, '')), '') IS NOT NULL
    OR NULLIF(TRIM(COALESCE(whatsapp_number, '')), '') IS NOT NULL
    OR NULLIF(TRIM(COALESCE(xiaohongshu_id, '')), '') IS NOT NULL
  )
);

-- ============================================================
-- 3. 联系方式解锁记录表（马来西亚时区每日限额 10 套）
-- ============================================================
CREATE TABLE IF NOT EXISTS public.contact_unlock_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  viewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  unlock_date DATE NOT NULL DEFAULT ((NOW() AT TIME ZONE 'Asia/Kuala_Lumpur')::DATE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (viewer_id, listing_id)
);

-- 索引优化（包含外键索引）
CREATE INDEX IF NOT EXISTS idx_listings_area_status ON public.listings (school_area, status, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_user ON public.listings (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_unlock_logs_daily ON public.contact_unlock_logs (viewer_id, unlock_date);
CREATE INDEX IF NOT EXISTS idx_unlock_logs_listing ON public.contact_unlock_logs (listing_id);

-- ============================================================
-- 4. 行级安全策略 (RLS)
-- ============================================================
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_unlock_logs ENABLE ROW LEVEL SECURITY;

-- 管理员判断函数（仅允许指定管理员邮箱访问后台与留言箱）
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT LOWER(COALESCE((select auth.jwt()) ->> 'email', '')) = 'runkunwangray1020@gmail.com';
$$;

DROP POLICY IF EXISTS "Public can view active listings" ON public.listings;
DROP POLICY IF EXISTS "Anon can view active listings" ON public.listings;
CREATE POLICY "Anon can view active listings"
  ON public.listings FOR SELECT
  TO anon
  USING (status = 'active' AND expires_at > NOW());

DROP POLICY IF EXISTS "Owners can view own listings" ON public.listings;
DROP POLICY IF EXISTS "Authenticated can view active or own listings" ON public.listings;
CREATE POLICY "Authenticated can view active or own listings"
  ON public.listings FOR SELECT
  TO authenticated
  USING (
    (status = 'active' AND expires_at > NOW())
    OR (select auth.uid()) = user_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Authenticated users can insert own listings" ON public.listings;
CREATE POLICY "Authenticated users can insert own listings"
  ON public.listings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Owners can update own listings" ON public.listings;
CREATE POLICY "Owners can update own listings"
  ON public.listings FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin())
  WITH CHECK ((select auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Owners can delete own listings" ON public.listings;
CREATE POLICY "Owners can delete own listings"
  ON public.listings FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id OR public.is_admin());

-- 联系方式表：仅房主本人与管理员可直接读写，其他人只能走下面的安全 RPC
DROP POLICY IF EXISTS "Owners can manage own contacts" ON public.listing_contacts;
CREATE POLICY "Owners can manage own contacts"
  ON public.listing_contacts FOR ALL
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can view own unlock logs" ON public.contact_unlock_logs;
CREATE POLICY "Users can view own unlock logs"
  ON public.contact_unlock_logs FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = viewer_id);

-- ============================================================
-- 5. 安全 RPC：方案 A 解锁联系方式（每日 10 套限流，仅 authenticated 可调用）
-- ============================================================
CREATE OR REPLACE FUNCTION public.unlock_listing_contact(p_listing_id UUID)
RETURNS TABLE (
  wechat_id TEXT,
  whatsapp_number TEXT,
  xiaohongshu_id TEXT,
  remaining_today INTEGER,
  already_unlocked BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_owner_id UUID;
  v_status TEXT;
  v_expires_at TIMESTAMPTZ;
  v_my_today DATE := (NOW() AT TIME ZONE 'Asia/Kuala_Lumpur')::DATE;
  v_already BOOLEAN;
  v_today_count INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'LOGIN_REQUIRED';
  END IF;

  SELECT l.user_id, l.status, l.expires_at
  INTO v_owner_id, v_status, v_expires_at
  FROM public.listings l
  WHERE l.id = p_listing_id;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  SELECT COUNT(*) INTO v_today_count
  FROM public.contact_unlock_logs
  WHERE viewer_id = v_uid AND unlock_date = v_my_today;

  IF v_owner_id = v_uid THEN
    RETURN QUERY
    SELECT
      c.wechat_id,
      c.whatsapp_number,
      c.xiaohongshu_id,
      GREATEST(0, 10 - v_today_count) AS remaining_today,
      TRUE AS already_unlocked
    FROM public.listing_contacts c
    WHERE c.listing_id = p_listing_id;
    RETURN;
  END IF;

  IF v_status <> 'active' OR v_expires_at <= NOW() THEN
    RAISE EXCEPTION 'LISTING_UNAVAILABLE';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.contact_unlock_logs
    WHERE viewer_id = v_uid AND listing_id = p_listing_id
  ) INTO v_already;

  IF NOT v_already THEN
    IF v_today_count >= 10 THEN
      RAISE EXCEPTION 'DAILY_LIMIT_REACHED';
    END IF;

    INSERT INTO public.contact_unlock_logs (viewer_id, listing_id, unlock_date)
    VALUES (v_uid, p_listing_id, v_my_today)
    ON CONFLICT (viewer_id, listing_id) DO NOTHING;

    UPDATE public.listings
    SET unlock_count = unlock_count + 1
    WHERE id = p_listing_id;

    v_today_count := v_today_count + 1;
  END IF;

  RETURN QUERY
  SELECT
    c.wechat_id,
    c.whatsapp_number,
    c.xiaohongshu_id,
    GREATEST(0, 10 - v_today_count) AS remaining_today,
    v_already AS already_unlocked
  FROM public.listing_contacts c
  WHERE c.listing_id = p_listing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.unlock_listing_contact(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unlock_listing_contact(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_unlock_state()
RETURNS TABLE (
  listing_id UUID,
  wechat_id TEXT,
  whatsapp_number TEXT,
  xiaohongshu_id TEXT,
  unlock_date DATE
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    c.listing_id,
    c.wechat_id,
    c.whatsapp_number,
    c.xiaohongshu_id,
    u.unlock_date
  FROM public.contact_unlock_logs u
  JOIN public.listings l ON l.id = u.listing_id
  JOIN public.listing_contacts c ON c.listing_id = l.id
  WHERE u.viewer_id = v_uid
    AND l.status = 'active'
    AND l.expires_at > NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_unlock_state() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_unlock_state() TO authenticated;

-- ============================================================
-- 6. 图片云存储桶（listing-images）与权限策略
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-images',
  'listing-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view listing images" ON storage.objects;
CREATE POLICY "Public can view listing images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'listing-images');

DROP POLICY IF EXISTS "Authenticated users can upload own listing images" ON storage.objects;
CREATE POLICY "Authenticated users can upload own listing images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'listing-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
  );

DROP POLICY IF EXISTS "Users can update own listing images" ON storage.objects;
CREATE POLICY "Users can update own listing images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'listing-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
  )
  WITH CHECK (
    bucket_id = 'listing-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
  );

DROP POLICY IF EXISTS "Users can delete own listing images" ON storage.objects;
CREATE POLICY "Users can delete own listing images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'listing-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
  );

-- ============================================================
-- 7. 联系作者 / 留言反馈表（feedback_messages）
-- ============================================================
CREATE TABLE IF NOT EXISTS public.feedback_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name TEXT,
  sender_contact TEXT,
  category TEXT NOT NULL DEFAULT 'suggestion'
    CHECK (category IN ('suggestion', 'add_school', 'bug', 'cooperation', 'other')),
  content TEXT NOT NULL CHECK (char_length(trim(content)) >= 2 AND char_length(content) <= 2000),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_created ON public.feedback_messages (is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_user ON public.feedback_messages (user_id);

ALTER TABLE public.feedback_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.feedback_messages;
CREATE POLICY "Anyone can submit feedback"
  ON public.feedback_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(content)) >= 2
    AND char_length(content) <= 2000
    AND is_read = false
    AND (user_id IS NULL OR user_id = (select auth.uid()))
  );

DROP POLICY IF EXISTS "Admin can view feedback" ON public.feedback_messages;
CREATE POLICY "Admin can view feedback"
  ON public.feedback_messages FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin can update feedback" ON public.feedback_messages;
CREATE POLICY "Admin can update feedback"
  ON public.feedback_messages FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin can delete feedback" ON public.feedback_messages;
CREATE POLICY "Admin can delete feedback"
  ON public.feedback_messages FOR DELETE
  TO authenticated
  USING (public.is_admin());
