-- ============================================================================
-- งานที่ 17: ระบบสมัครสมาชิกและบันทึกข้อมูลลงฐานข้อมูล Supabase
-- โปรเจกต์: My_profile_015 (register.html + supabase-client.js + register.js)
--
-- โครงสร้างไฟล์นี้แบ่งเป็น 3 ส่วน:
--   ส่วนที่ 1: ตรวจสอบของเดิม (Read-only) — รันก่อนเพื่อตรวจว่าไม่มีตาราง/Trigger ซ้ำ
--   ส่วนที่ 2: ติดตั้งระบบสมาชิกใน Transaction (BEGIN ... COMMIT)
--   ส่วนที่ 3: ตรวจสอบผลลัพธ์หลังติดตั้ง (Read-only)
--
-- หมายเหตุความปลอดภัย:
--   - Supabase Auth จัดการอีเมลและรหัสผ่าน (ไม่เก็บรหัสผ่านใน public.members)
--   - เปิด RLS บน public.members และอนุญาตเฉพาะ authenticated อ่านแถวของตน (SELECT)
--   - ห้ามหน้าเว็บเขียนตาราง public.members โดยตรง (Trigger บน auth.users เป็นผู้บันทึก)
--   - ไม่ลบข้อมูลเดิม และไม่แก้ไขตาราง public.profiles หรือ public.projects
-- ============================================================================


-- ============================================================================
-- ส่วนที่ 1: ตรวจสอบของเดิม (คัดลอกเฉพาะส่วนที่ 1 ไปรันใน SQL Editor ก่อน)
-- หากพบตาราง public.members หรือ Trigger สร้างสมาชิกบน auth.users อยู่แล้ว ให้หยุดก่อนแก้ไข
-- ============================================================================
/*
-- 1.1 ตรวจตารางเดิมใน schema public (ต้องไม่พบ members และ profiles/projects ยังอยู่ปกติ)
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('members', 'profiles', 'projects')
ORDER BY table_name;

-- 1.2 ตรวจ Trigger เดิมบน auth.users (ต้องไม่พบ Trigger ซ้ำ)
SELECT tgname AS trigger_name,
       pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 1.3 ตรวจฟังก์ชันเดิมใน schema private
SELECT n.nspname AS schema_name,
       p.proname AS function_name
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'private'
  AND p.proname = 'handle_new_member';
*/


-- ============================================================================
-- ส่วนที่ 2: ติดตั้งตาราง public.members, RLS และ Trigger อัตโนมัติ (รันใน Transaction)
-- คัดลอกตั้งแต่ BEGIN; จนถึง COMMIT; ไปรันใน Supabase SQL Editor
-- ============================================================================
BEGIN;

-- 2.1 สร้าง schema ส่วนตัว (ไม่เปิดผ่าน PostgREST API) สำหรับฟังก์ชัน Trigger
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- 2.2 สร้างตาราง public.members อ้างอิง auth.users(id)
-- ฟิลด์ที่จับคู่กับ register.html (ไม่เก็บรหัสผ่าน):
--   full_name -> #regFullName (name="fullname")
--   phone     -> #regPhone    (name="phone")
--   birthdate -> #regBirthdate (name="birthdate")
--   education -> #regEducation (name="education")
--   gender    -> input[name="gender"]
--   hobbies   -> input[name="hobbies"] (เลือกได้หลายรายการ)
CREATE TABLE public.members (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL
    CHECK (pg_catalog.char_length(pg_catalog.btrim(full_name)) BETWEEN 1 AND 120),
  phone TEXT NOT NULL
    CHECK (pg_catalog.btrim(phone) ~ '^[0-9\-\s]{9,15}$'),
  birthdate DATE NOT NULL
    CHECK (birthdate >= DATE '1900-01-01' AND birthdate <= CURRENT_DATE),
  education TEXT NOT NULL
    CHECK (education IN (
      'มัธยมศึกษาตอนต้น',
      'มัธยมศึกษาตอนปลาย',
      'ปวช.',
      'ปวส.',
      'ปริญญาตรี',
      'สูงกว่าปริญญาตรี'
    )),
  gender TEXT NOT NULL
    CHECK (gender IN ('ชาย', 'หญิง', 'ไม่ระบุ')),
  hobbies TEXT[] NOT NULL DEFAULT '{}'::TEXT[]
    CHECK (hobbies <@ ARRAY[
      'เขียนโปรแกรม',
      'พัฒนา IoT / อิเล็กทรอนิกส์',
      'เล่นเกม',
      'อ่านหนังสือ / เทคโนโลยี',
      'ฟังเพลง / ดูหนัง',
      'ออกกำลังกาย / กีฬา'
    ]::TEXT[]),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2.3 เปิด RLS และจำกัดสิทธิ์เฉพาะ SELECT แถวของตนเองสำหรับ authenticated เท่านั้น
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.members FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.members TO authenticated;

CREATE POLICY "members_select_own"
  ON public.members
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- 2.4 สร้างฟังก์ชัน SECURITY DEFINER ใน schema private สำหรับบันทึกข้อมูลสมาชิกอัตโนมัติ
CREATE FUNCTION private.handle_new_member()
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

  -- ตรวจและดึงเฉพาะฟิลด์ที่อนุญาต (ห้ามรับสิทธิ์/role หรือรหัสผ่านจากฟอร์ม)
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

-- จำกัดสิทธิ์ EXECUTE ไม่ให้ PUBLIC, anon, authenticated เรียกใช้ฟังก์ชันโดยตรง
REVOKE ALL ON FUNCTION private.handle_new_member() FROM PUBLIC, anon, authenticated;

-- 2.5 สร้าง Trigger หลัง INSERT บน auth.users
CREATE TRIGGER on_auth_user_created_insert_member
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_member();

COMMIT;


-- ============================================================================
-- ส่วนที่ 3: ตรวจสอบผลลัพธ์หลังติดตั้ง (คัดลอกเฉพาะส่วนที่ 3 ไปรันหลัง COMMIT)
-- ============================================================================
/*
-- 3.1 ตรวจคอลัมน์ของตาราง public.members
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'members'
ORDER BY ordinal_position;

-- 3.2 ตรวจสถานะเปิด RLS
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'members';

-- 3.3 ตรวจ RLS Policy
SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'members';

-- 3.4 ตรวจสิทธิ์ GRANT บน public.members (ต้องมีเฉพาะ SELECT ของ authenticated)
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'members'
  AND grantee IN ('PUBLIC', 'anon', 'authenticated')
ORDER BY grantee, privilege_type;

-- 3.5 ตรวจ Trigger บน auth.users
SELECT tgname AS trigger_name,
       pg_get_triggerdef(oid) AS trigger_definition
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- 3.6 ตรวจฟังก์ชัน SECURITY DEFINER และ search_path
SELECT n.nspname AS schema_name,
       p.proname AS function_name,
       p.prosecdef AS security_definer,
       p.proconfig AS config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'private'
  AND p.proname = 'handle_new_member';
*/
