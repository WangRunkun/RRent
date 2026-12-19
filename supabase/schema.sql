-- RRent: 马来西亚学生二手转租平台 Supabase PostgreSQL 建表脚本（阶段二接入备用）
-- 核心特性：
-- 1. 数据库层强校验租期 <= 365 天（不超过 1 年）
-- 2. 联系方式独立拆表 + RLS 禁止匿名直读（方案 A）
-- 3. 每日每账号最多解锁 10 套不同房源（同一套重复查看不扣次）
-- 4. 30 天自动过期机制 + 已转出立即隐藏联系方式

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. 房源公开信息表
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_area TEXT NOT NULL CHECK (school_area IN ('um', 'sunway')),
  condo_name TEXT NOT NULL,
  title TEXT NOT NULL,
  room_type TEXT NOT NULL CHECK (room_type IN ('master', 'medium', 'small', 'studio', 'whole', 'partition')),
  monthly_rent_rm INTEGER NOT NULL CHECK (monthly_rent_rm > 0 AND monthly_rent_rm <= 20000),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  gender_pref TEXT NOT NULL DEFAULT 'any' CHECK (gender_pref IN ('female', 'male', 'any')),
  landlord_consent TEXT NOT NULL DEFAULT 'approved' CHECK (landlord_consent IN ('approved', 'negotiable', 'transfer')),
  deposit_type TEXT NOT NULL DEFAULT 'deposit_1_1',
  utility_type TEXT NOT NULL DEFAULT 'included',
  tags TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'rented', 'expired', 'deleted')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- 硬约束：转租租期必须大于 0 天且不超过 1 年（365 天）
  CONSTRAINT lease_within_one_year CHECK (
    end_date > start_date AND (end_date - start_date) <= 365
  )
);

-- 2. 联系方式隐私独立表（前端匿名不可直读）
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

-- 3. 联系方式解锁记录表（每日限额 10 套）
CREATE TABLE IF NOT EXISTS public.contact_unlock_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  viewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  unlock_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (viewer_id, listing_id)
);

-- 索引优化
CREATE INDEX IF NOT EXISTS idx_listings_area_status ON public.listings (school_area, status, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_user ON public.listings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_unlock_logs_daily ON public.contact_unlock_logs (viewer_id, unlock_date);

-- 开启行级安全策略 (RLS)
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_unlock_logs ENABLE ROW LEVEL SECURITY;

-- listings 策略：任何人可浏览在租且未过期的房源；房主可查看与管理自己的所有房源
CREATE POLICY "Public can view active listings"
  ON public.listings FOR SELECT
  USING (status = 'active' AND expires_at > NOW());

CREATE POLICY "Owners can view own listings"
  ON public.listings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own listings"
  ON public.listings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners can update own listings"
  ON public.listings FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Owners can delete own listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = user_id);

-- listing_contacts 策略：仅房主本人可读写；其他人必须通过安全 RPC 函数解锁
CREATE POLICY "Owners can manage own contacts"
  ON public.listing_contacts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_id AND l.user_id = auth.uid()
    )
  );

-- contact_unlock_logs 策略：用户仅可查看自己的解锁记录
CREATE POLICY "Users can view own unlock logs"
  ON public.contact_unlock_logs FOR SELECT
  USING (auth.uid() = viewer_id);

-- 安全 RPC：登录后解锁联系方式（检查在租状态 + 每日 10 套限流）
CREATE OR REPLACE FUNCTION public.unlock_listing_contact(p_listing_id UUID)
RETURNS TABLE (
  wechat_id TEXT,
  whatsapp_number TEXT,
  xiaohongshu_id TEXT,
  remaining_today INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_already_unlocked BOOLEAN;
  v_today_count INTEGER;
  v_listing_active BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'LOGIN_REQUIRED';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.listings
    WHERE id = p_listing_id AND status = 'active' AND expires_at > NOW()
  ) INTO v_listing_active;

  IF NOT v_listing_active THEN
    RAISE EXCEPTION 'LISTING_UNAVAILABLE';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.contact_unlock_logs
    WHERE viewer_id = v_uid AND listing_id = p_listing_id
  ) INTO v_already_unlocked;

  SELECT COUNT(*) INTO v_today_count
  FROM public.contact_unlock_logs
  WHERE viewer_id = v_uid AND unlock_date = CURRENT_DATE;

  IF NOT v_already_unlocked THEN
    IF v_today_count >= 10 THEN
      RAISE EXCEPTION 'DAILY_LIMIT_REACHED';
    END IF;

    INSERT INTO public.contact_unlock_logs (viewer_id, listing_id, unlock_date)
    VALUES (v_uid, p_listing_id, CURRENT_DATE)
    ON CONFLICT (viewer_id, listing_id) DO NOTHING;

    v_today_count := v_today_count + 1;
  END IF;

  RETURN QUERY
  SELECT
    c.wechat_id,
    c.whatsapp_number,
    c.xiaohongshu_id,
    GREATEST(0, 10 - v_today_count) AS remaining_today
  FROM public.listing_contacts c
  WHERE c.listing_id = p_listing_id;
END;
$$;
