-- ============================================================================
-- fix-members.sql: แก้ไขฟังก์ชัน Trigger private.handle_new_member()
--
-- สาเหตุที่พบ (จาก Postgres Logs):
--   ERROR: function pg_catalog.coalesce(jsonb, jsonb) does not exist
--   เนื่องจาก COALESCE ใน PostgreSQL เป็น SQL conditional keyword ไม่ใช่ฟังก์ชันใน pg_catalog
--
-- สิ่งที่เปลี่ยน:
--   - อัปเดตเฉพาะฟังก์ชัน private.handle_new_member() ด้วย CREATE OR REPLACE FUNCTION
--     เปลี่ยน pg_catalog.coalesce(...) เป็น COALESCE(...) และ pg_catalog.char_length(...) เป็น pg_catalog.length(...)
--   - คง SECURITY DEFINER, SET search_path = '' และ REVOKE EXECUTE จาก PUBLIC/anon/authenticated
--
-- ผลกระทบ:
--   - ไม่ลบข้อมูลใด ๆ
--   - ไม่สร้าง Trigger ซ้ำ (ใช้ Trigger on_auth_user_created_insert_member เดิม)
--   - ไม่ปิด RLS และไม่แก้ไขตาราง public.profiles หรือ public.projects
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION private.handle_new_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_meta JSONB;
  v_full_name TEXT;
  v_phone TEXT;
  v_birthdate_text TEXT;
  v_birthdate DATE;
  v_education TEXT;
  v_gender TEXT;
  v_hobbies TEXT[];
BEGIN
  v_meta := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);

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
    hobbies
  )
  VALUES (
    NEW.id,
    v_full_name,
    v_phone,
    v_birthdate,
    v_education,
    v_gender,
    v_hobbies
  );

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_member() FROM PUBLIC, anon, authenticated;

COMMIT;

-- ============================================================================
-- ตรวจผลหลังรัน fix-members.sql (Read-only)
-- ============================================================================
/*
SELECT tgname AS trigger_name
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass
  AND NOT tgisinternal;

SELECT n.nspname AS schema_name,
       p.proname AS function_name,
       p.prosecdef AS security_definer,
       p.proconfig AS config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'private'
  AND p.proname = 'handle_new_member';
*/
