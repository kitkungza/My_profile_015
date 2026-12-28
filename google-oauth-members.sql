-- ============================================================================
-- google-oauth-members.sql: อัปเกรดตาราง public.members และ Trigger ให้รองรับ Google OAuth
--
-- สิ่งที่เปลี่ยน:
--   1. ผ่อนปรน NOT NULL เฉพาะคอลัมน์ phone, birthdate, education, gender บน public.members
--      เพื่อให้บัญชีที่ล็อกอินผ่าน Google (ซึ่งไม่มีข้อมูล 4 ช่องนี้จาก OAuth) บันทึกแถวได้
--      (ยังคง CHECK constraint เดิมไว้ครบทุกช่อง และบังคับครบทุกช่องใน Trigger สำหรับการสมัครด้วย email)
--   2. เพิ่มคอลัมน์ auth_provider ('email' | 'google') และ avatar_url (เฉพาะลิงก์ https://)
--   3. อัปเดตฟังก์ชัน private.handle_new_member() ให้ตรวจสอบ provider จาก raw_app_meta_data
--      (ฝั่งเซิร์ฟเวอร์ Supabase Auth เท่านั้น ไม่รับจากฟอร์ม)
--
-- ผลกระทบ:
--   - ไม่ลบข้อมูลเดิมใน public.members (แถวเดิมได้ auth_provider = 'email' อัตโนมัติ)
--   - ไม่สร้าง Trigger ซ้ำ, ไม่ปิด RLS และไม่แก้ไข public.profiles หรือ public.projects
-- ============================================================================

BEGIN;

-- 1. ปรับคอลัมน์ให้รองรับบัญชี Google OAuth โดยคง CHECK constraints และข้อมูลเดิมไว้
ALTER TABLE public.members
  ALTER COLUMN phone DROP NOT NULL,
  ALTER COLUMN birthdate DROP NOT NULL,
  ALTER COLUMN education DROP NOT NULL,
  ALTER COLUMN gender DROP NOT NULL;

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'email'
    CHECK (auth_provider IN ('email', 'google')),
  ADD COLUMN IF NOT EXISTS avatar_url TEXT
    CHECK (avatar_url IS NULL OR (avatar_url ~ '^https://' AND pg_catalog.length(avatar_url) <= 500));

-- 2. อัปเดตฟังก์ชัน Trigger ให้รองรับทั้ง email signup และ Google OAuth
CREATE OR REPLACE FUNCTION private.handle_new_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_meta JSONB;
  v_app_meta JSONB;
  v_provider TEXT;
  v_full_name TEXT;
  v_phone TEXT;
  v_birthdate_text TEXT;
  v_birthdate DATE;
  v_education TEXT;
  v_gender TEXT;
  v_hobbies TEXT[];
  v_avatar_raw TEXT;
  v_avatar_url TEXT;
BEGIN
  v_meta := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_app_meta := COALESCE(NEW.raw_app_meta_data, '{}'::jsonb);
  v_provider := pg_catalog.lower(pg_catalog.btrim(COALESCE(v_app_meta ->> 'provider', 'email')));

  -- กรณีเข้าสู่ระบบด้วย Google OAuth
  IF v_provider = 'google' THEN
    v_full_name := pg_catalog.left(
      COALESCE(
        NULLIF(pg_catalog.btrim(COALESCE(v_meta ->> 'full_name', '')), ''),
        NULLIF(pg_catalog.btrim(COALESCE(v_meta ->> 'name', '')), ''),
        NULLIF(pg_catalog.btrim(pg_catalog.split_part(COALESCE(NEW.email, ''), '@', 1)), ''),
        'Google Member'
      ),
      120
    );

    v_avatar_raw := pg_catalog.btrim(
      COALESCE(
        NULLIF(pg_catalog.btrim(COALESCE(v_meta ->> 'avatar_url', '')), ''),
        NULLIF(pg_catalog.btrim(COALESCE(v_meta ->> 'picture', '')), ''),
        ''
      )
    );
    IF v_avatar_raw ~ '^https://' AND pg_catalog.length(v_avatar_raw) <= 500 THEN
      v_avatar_url := v_avatar_raw;
    ELSE
      v_avatar_url := NULL;
    END IF;

    INSERT INTO public.members (
      id,
      full_name,
      phone,
      birthdate,
      education,
      gender,
      hobbies,
      auth_provider,
      avatar_url
    )
    VALUES (
      NEW.id,
      v_full_name,
      NULL,
      NULL,
      NULL,
      NULL,
      '{}'::TEXT[],
      'google',
      v_avatar_url
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
  END IF;

  -- กรณีสมัครสมาชิกผ่านฟอร์มอีเมล (คงความเข้มงวดครบทุกช่องเหมือนเดิม)
  v_full_name := pg_catalog.btrim(COALESCE(v_meta ->> 'full_name', ''));
  IF v_full_name = '' OR pg_catalog.length(v_full_name) > 120 THEN
    RAISE EXCEPTION 'Invalid full_name in user metadata';
  END IF;

  v_phone := pg_catalog.btrim(COALESCE(v_meta ->> 'phone', ''));
  IF v_phone !~ '^[0-9\-\s]{9,15}$' THEN
    RAISE EXCEPTION 'Invalid phone in user metadata';
  END IF;

  v_birthdate_text := pg_catalog.btrim(COALESCE(v_meta ->> 'birthdate', ''));
  IF v_birthdate_text !~ '^\d{4}-\d{2}-\d{2}$' THEN
    RAISE EXCEPTION 'Invalid birthdate format in user metadata';
  END IF;
  v_birthdate := v_birthdate_text::DATE;
  IF v_birthdate < DATE '1900-01-01' OR v_birthdate > CURRENT_DATE THEN
    RAISE EXCEPTION 'Invalid birthdate range in user metadata';
  END IF;

  v_education := pg_catalog.btrim(COALESCE(v_meta ->> 'education', ''));
  IF v_education NOT IN (
    'มัธยมศึกษาตอนต้น',
    'มัธยมศึกษาตอนปลาย',
    'ปวช.',
    'ปวส.',
    'ปริญญาตรี',
    'สูงกว่าปริญญาตรี'
  ) THEN
    RAISE EXCEPTION 'Invalid education in user metadata';
  END IF;

  v_gender := pg_catalog.btrim(COALESCE(v_meta ->> 'gender', ''));
  IF v_gender NOT IN ('ชาย', 'หญิง', 'ไม่ระบุ') THEN
    RAISE EXCEPTION 'Invalid gender in user metadata';
  END IF;

  IF pg_catalog.jsonb_typeof(v_meta -> 'hobbies') = 'array' THEN
    SELECT COALESCE(
      pg_catalog.array_agg(DISTINCT pg_catalog.btrim(item)),
      '{}'::TEXT[]
    )
    INTO v_hobbies
    FROM pg_catalog.jsonb_array_elements_text(v_meta -> 'hobbies') AS item
    WHERE pg_catalog.btrim(item) IN (
      'เขียนโปรแกรม',
      'พัฒนา IoT / อิเล็กทรอนิกส์',
      'เล่นเกม',
      'อ่านหนังสือ / เทคโนโลยี',
      'ฟังเพลง / ดูหนัง',
      'ออกกำลังกาย / กีฬา'
    );
  ELSE
    v_hobbies := '{}'::TEXT[];
  END IF;

  INSERT INTO public.members (
    id,
    full_name,
    phone,
    birthdate,
    education,
    gender,
    hobbies,
    auth_provider,
    avatar_url
  )
  VALUES (
    NEW.id,
    v_full_name,
    v_phone,
    v_birthdate,
    v_education,
    v_gender,
    v_hobbies,
    'email',
    NULL
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_member() FROM PUBLIC, anon, authenticated;

COMMIT;
