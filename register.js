/* ==========================================================================
   Member Registration with Supabase Auth (งานที่ 17)
   - ใช้ window.supabaseClient เดิมจาก supabase-client.js (ไม่สร้าง Client ซ้ำ)
   - สมัครสมาชิกผ่าน auth.signUp() และส่งข้อมูลโปรไฟล์ผ่าน options.data
     ให้ Trigger private.handle_new_member() บันทึกลง public.members อัตโนมัติ
   - ห้าม INSERT ลง public.members จากหน้าเว็บโดยตรง และห้ามเก็บรหัสผ่านใน metadata/log
   ========================================================================== */

(function registerModule() {
  const ALLOWED_EDUCATION = new Set([
    'มัธยมศึกษาตอนต้น',
    'มัธยมศึกษาตอนปลาย',
    'ปวช.',
    'ปวส.',
    'ปริญญาตรี',
    'สูงกว่าปริญญาตรี',
  ]);

  const ALLOWED_GENDER = new Set(['ชาย', 'หญิง', 'ไม่ระบุ']);

  const ALLOWED_HOBBIES = new Set([
    'เขียนโปรแกรม',
    'พัฒนา IoT / อิเล็กทรอนิกส์',
    'เล่นเกม',
    'อ่านหนังสือ / เทคโนโลยี',
    'ฟังเพลง / ดูหนัง',
    'ออกกำลังกาย / กีฬา',
  ]);

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_REGEX = /^[0-9\-\s]{9,15}$/;
  const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
  const MIN_PASSWORD_LENGTH = 8;
  const MAX_PASSWORD_LENGTH = 72;
  const MAX_FULLNAME_LENGTH = 120;

  function getTodayLocalIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isValidCalendarDate(isoDate) {
    if (!ISO_DATE_REGEX.test(isoDate)) return false;
    const [year, month, day] = isoDate.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  }

  function initSupabaseRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    // ป้องกันการผูกเหตุการณ์ submit/reset/toggle ซ้ำ
    if (form.dataset.supabaseRegisterBound === 'true') return;
    form.dataset.supabaseRegisterBound = 'true';

    const fullNameInput = document.getElementById('regFullName');
    const emailInput = document.getElementById('regEmail');
    const passwordInput = document.getElementById('regPassword');
    const phoneInput = document.getElementById('regPhone');
    const birthdateInput = document.getElementById('regBirthdate');
    const educationSelect = document.getElementById('regEducation');
    const togglePasswordBtn = document.getElementById('togglePasswordBtn');
    const submitBtn = document.getElementById('registerSubmitBtn');
    const resetBtn = document.getElementById('registerResetBtn');
    const statusBox = document.getElementById('registerStatus');
    const genderFieldset = document.getElementById('genderFieldset');
    const hobbiesFieldset = document.getElementById('hobbiesFieldset');

    const errorElements = {
      fullname: document.getElementById('errFullName'),
      email: document.getElementById('errEmail'),
      password: document.getElementById('errPassword'),
      phone: document.getElementById('errPhone'),
      birthdate: document.getElementById('errBirthdate'),
      education: document.getElementById('errEducation'),
      gender: document.getElementById('errGender'),
      hobbies: document.getElementById('errHobbies'),
    };

    const submitLabelSpan = submitBtn ? submitBtn.querySelector('span') : null;
    const defaultSubmitLabel = submitLabelSpan ? submitLabelSpan.textContent : 'สมัครสมาชิก';
    let isSubmitting = false;

    if (birthdateInput) {
      birthdateInput.setAttribute('min', '1900-01-01');
      birthdateInput.setAttribute('max', getTodayLocalIso());
    }

    function setFieldError(fieldKey, message) {
      const errEl = errorElements[fieldKey];
      if (errEl) {
        errEl.textContent = message || '';
        errEl.style.display = message ? 'block' : 'none';
      }

      const controlMap = {
        fullname: fullNameInput,
        email: emailInput,
        password: passwordInput,
        phone: phoneInput,
        birthdate: birthdateInput,
        education: educationSelect,
        gender: genderFieldset,
        hobbies: hobbiesFieldset,
      };
      const target = controlMap[fieldKey];
      if (target) {
        target.classList.toggle('is-invalid', Boolean(message));
        if (target.tagName === 'INPUT' || target.tagName === 'SELECT') {
          if (message) {
            target.setAttribute('aria-invalid', 'true');
          } else {
            target.removeAttribute('aria-invalid');
          }
        }
      }
    }

    function clearAllFieldErrors() {
      Object.keys(errorElements).forEach((key) => setFieldError(key, ''));
    }

    function setStatus(type, message) {
      if (!statusBox) return;
      if (!message) {
        statusBox.style.display = 'none';
        statusBox.className = 'register-status-box';
        statusBox.textContent = '';
        return;
      }
      statusBox.className = `register-status-box ${type}`;
      statusBox.textContent = message;
      statusBox.style.display = 'block';
      statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function setLoadingState(loading) {
      isSubmitting = loading;
      if (submitBtn) {
        submitBtn.disabled = loading;
        submitBtn.setAttribute('aria-busy', loading ? 'true' : 'false');
      }
      if (resetBtn) {
        resetBtn.disabled = loading;
      }
      if (submitLabelSpan) {
        submitLabelSpan.textContent = loading ? 'กำลังสมัครสมาชิก...' : defaultSubmitLabel;
      }
    }

    function resetPasswordVisibility() {
      if (!passwordInput || !togglePasswordBtn) return;
      passwordInput.type = 'password';
      togglePasswordBtn.setAttribute('aria-pressed', 'false');
      const iconEl = togglePasswordBtn.querySelector('iconify-icon');
      if (iconEl) {
        iconEl.setAttribute('icon', 'lucide:eye');
      }
    }

    function collectAndValidate() {
      clearAllFieldErrors();

      const fullName = (fullNameInput?.value || '').trim();
      const email = (emailInput?.value || '').trim().toLowerCase();
      const password = passwordInput?.value || '';
      const phone = (phoneInput?.value || '').trim();
      const birthdate = (birthdateInput?.value || '').trim();
      const education = (educationSelect?.value || '').trim();
      const gender = form.querySelector('input[name="gender"]:checked')?.value || '';
      const hobbies = Array.from(form.querySelectorAll('input[name="hobbies"]:checked'))
        .map((el) => el.value.trim())
        .filter((val, idx, arr) => val && arr.indexOf(val) === idx);

      let firstInvalidEl = null;
      const markInvalid = (key, message, focusEl) => {
        setFieldError(key, message);
        if (!firstInvalidEl && focusEl) {
          firstInvalidEl = focusEl;
        }
      };

      if (!fullName) {
        markInvalid('fullname', 'กรุณากรอกชื่อ-นามสกุล', fullNameInput);
      } else if (fullName.length > MAX_FULLNAME_LENGTH) {
        markInvalid('fullname', `ชื่อ-นามสกุลต้องไม่เกิน ${MAX_FULLNAME_LENGTH} ตัวอักษร`, fullNameInput);
      }

      if (!email) {
        markInvalid('email', 'กรุณากรอกอีเมล', emailInput);
      } else if (!EMAIL_REGEX.test(email) || email.length > 254) {
        markInvalid('email', 'รูปแบบอีเมลไม่ถูกต้อง เช่น example@email.com', emailInput);
      }

      if (!password) {
        markInvalid('password', 'กรุณากำหนดรหัสผ่าน', passwordInput);
      } else if (password.length < MIN_PASSWORD_LENGTH) {
        markInvalid('password', `รหัสผ่านต้องมีความยาวอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`, passwordInput);
      } else if (password.length > MAX_PASSWORD_LENGTH) {
        markInvalid('password', `รหัสผ่านต้องไม่เกิน ${MAX_PASSWORD_LENGTH} ตัวอักษร`, passwordInput);
      }

      if (!phone) {
        markInvalid('phone', 'กรุณากรอกเบอร์โทรศัพท์', phoneInput);
      } else if (!PHONE_REGEX.test(phone)) {
        markInvalid('phone', 'กรุณากรอกเบอร์โทรศัพท์ 9-15 ตัวอักษร (ตัวเลข ขีดกลาง หรือเว้นวรรค)', phoneInput);
      }

      const todayIso = getTodayLocalIso();
      if (!birthdate) {
        markInvalid('birthdate', 'กรุณาเลือกวันเดือนปีเกิด', birthdateInput);
      } else if (!isValidCalendarDate(birthdate)) {
        markInvalid('birthdate', 'รูปแบบวันเดือนปีเกิดไม่ถูกต้อง', birthdateInput);
      } else if (birthdate < '1900-01-01' || birthdate > todayIso) {
        markInvalid('birthdate', 'วันเดือนปีเกิดต้องอยู่ระหว่างปี 1900 ถึงวันปัจจุบัน', birthdateInput);
      }

      if (!education) {
        markInvalid('education', 'กรุณาเลือกระดับการศึกษา', educationSelect);
      } else if (!ALLOWED_EDUCATION.has(education)) {
        markInvalid('education', 'ระดับการศึกษาที่เลือกไม่ถูกต้อง', educationSelect);
      }

      if (!gender) {
        markInvalid('gender', 'กรุณาเลือกเพศ', form.querySelector('input[name="gender"]'));
      } else if (!ALLOWED_GENDER.has(gender)) {
        markInvalid('gender', 'ข้อมูลเพศที่เลือกไม่ถูกต้อง', form.querySelector('input[name="gender"]'));
      }

      const invalidHobby = hobbies.find((item) => !ALLOWED_HOBBIES.has(item));
      if (invalidHobby) {
        markInvalid('hobbies', 'พบรายการงานอดิเรกที่ไม่อยู่ในตัวเลือกที่กำหนด', form.querySelector('input[name="hobbies"]'));
      }

      return {
        isValid: !firstInvalidEl,
        firstInvalidEl,
        payload: {
          email,
          password,
          metadata: {
            full_name: fullName,
            phone,
            birthdate,
            education,
            gender,
            hobbies,
          },
        },
      };
    }

    function getSafeThaiErrorMessage(error) {
      const rawMessage = String(error?.message || '').toLowerCase();
      const status = Number(error?.status || 0);

      // ห้ามเปิดเผยว่ามีบัญชีนี้อยู่ในระบบแล้วหรือไม่
      if (
        rawMessage.includes('already registered') ||
        rawMessage.includes('already exists') ||
        rawMessage.includes('user_already_exists')
      ) {
        return 'ไม่สามารถดำเนินการสมัครสมาชิกได้ในขณะนี้ กรุณาตรวจสอบข้อมูลที่กรอกหรือตรวจสอบกล่องอีเมลของคุณ';
      }

      if (status === 429 || rawMessage.includes('rate limit') || rawMessage.includes('too many')) {
        return 'มีการส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง';
      }

      if (rawMessage.includes('password')) {
        return `รหัสผ่านไม่ตรงตามเงื่อนไขความปลอดภัย กรุณาตั้งรหัสผ่านอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`;
      }

      if (rawMessage.includes('email') && (rawMessage.includes('invalid') || rawMessage.includes('format'))) {
        return 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีเมลและลองใหม่อีกครั้ง';
      }

      if (rawMessage.includes('database error saving new user')) {
        return 'เกิดข้อผิดพลาดระหว่างบันทึกข้อมูลสมาชิกในฐานข้อมูล กรุณาตรวจสอบข้อมูลที่กรอกแล้วลองใหม่อีกครั้ง';
      }

      if (rawMessage.includes('network') || rawMessage.includes('fetch')) {
        return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง';
      }

      return 'ไม่สามารถสมัครสมาชิกได้ในขณะนี้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง';
    }

    // สลับแสดง/ซ่อนรหัสผ่าน
    if (togglePasswordBtn && passwordInput) {
      togglePasswordBtn.addEventListener('click', () => {
        const isHidden = passwordInput.type === 'password';
        passwordInput.type = isHidden ? 'text' : 'password';
        togglePasswordBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
        const iconEl = togglePasswordBtn.querySelector('iconify-icon');
        if (iconEl) {
          iconEl.setAttribute('icon', isHidden ? 'lucide:eye-off' : 'lucide:eye');
        }
      });
    }

    // แสดงข้อความแจ้งเตือนใต้ช่องที่ข้อมูลไม่ครบ/ไม่ถูกต้องเมื่อ HTML5 constraint ทำงาน
    form.addEventListener(
      'invalid',
      (e) => {
        const target = e.target;
        if (!target || !target.name) return;
        const fieldName = target.name;
        if (fieldName === 'fullname') {
          setFieldError('fullname', 'กรุณากรอกชื่อ-นามสกุล');
        } else if (fieldName === 'email') {
          setFieldError('email', 'กรุณากรอกอีเมลให้ถูกต้อง เช่น example@email.com');
        } else if (fieldName === 'password') {
          setFieldError('password', `กรุณาตั้งรหัสผ่านอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`);
        } else if (fieldName === 'phone') {
          setFieldError('phone', 'กรุณากรอกเบอร์โทรศัพท์ 9-15 ตัวอักษร (ตัวเลข ขีดกลาง หรือเว้นวรรค)');
        } else if (fieldName === 'birthdate') {
          setFieldError('birthdate', 'กรุณาเลือกวันเดือนปีเกิดให้ถูกต้อง');
        } else if (fieldName === 'education') {
          setFieldError('education', 'กรุณาเลือกระดับการศึกษา');
        } else if (fieldName === 'gender') {
          setFieldError('gender', 'กรุณาเลือกเพศ');
        }
      },
      true
    );

    // ล้างข้อความแจ้งเตือนของช่องเมื่อผู้ใช้เริ่มแก้ไข
    form.addEventListener('input', (e) => {
      const name = e.target?.name;
      if (name && Object.prototype.hasOwnProperty.call(errorElements, name)) {
        setFieldError(name, '');
      }
    });

    form.addEventListener('change', (e) => {
      const name = e.target?.name;
      if (name && Object.prototype.hasOwnProperty.call(errorElements, name)) {
        setFieldError(name, '');
      }
    });

    // ส่งข้อมูลสมัครสมาชิกไปยัง Supabase Auth
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const { isValid, firstInvalidEl, payload } = collectAndValidate();
      if (!isValid) {
        setStatus('error', 'กรุณาตรวจสอบและแก้ไขข้อมูลในช่องที่ระบุให้ครบถ้วนก่อนส่ง');
        if (firstInvalidEl && typeof firstInvalidEl.focus === 'function') {
          firstInvalidEl.focus();
        }
        return;
      }

      if (!window.supabaseClient || !window.supabaseClient.auth) {
        setStatus('error', 'ยังไม่สามารถเชื่อมต่อระบบฐานข้อมูลได้ กรุณารีเฟรชหน้าเว็บแล้วลองใหม่อีกครั้ง');
        return;
      }

      setLoadingState(true);
      setStatus('loading', 'กำลังส่งข้อมูลสมัครสมาชิก กรุณารอสักครู่...');

      try {
        const { data, error } = await window.supabaseClient.auth.signUp({
          email: payload.email,
          password: payload.password,
          options: {
            data: payload.metadata,
          },
        });

        if (error) {
          setStatus('error', getSafeThaiErrorMessage(error));
          return;
        }

        if (data?.session && data?.user) {
          // มี session ทันที (กรณีปิดการยืนยันอีเมล) — ตรวจอ่านแถวของตนผ่าน RLS SELECT
          let memberConfirmed = false;
          try {
            const { data: memberRow, error: memberError } = await window.supabaseClient
              .from('members')
              .select('id')
              .eq('id', data.user.id)
              .maybeSingle();
            memberConfirmed = Boolean(!memberError && memberRow?.id);
          } catch (_) {
            memberConfirmed = false;
          }

          setStatus(
            'success',
            memberConfirmed
              ? 'สมัครสมาชิกและเข้าสู่ระบบเรียบร้อยแล้ว กำลังพาไปยังหน้าโปรไฟล์...'
              : 'สมัครสมาชิกและเข้าสู่ระบบเรียบร้อยแล้ว กำลังพาไปยังหน้าโปรไฟล์...'
          );
          form.reset();
          resetPasswordVisibility();
          window.location.replace(new URL('index.html', window.location.href).href);
          return;
        } else if (data?.user) {
          // ไม่มี session (ต้องยืนยันอีเมล หรือระบบปกป้องความเป็นส่วนตัวโดยไม่เปิดเผยว่ามีบัญชีเดิมหรือไม่)
          setStatus(
            'info',
            'ส่งคำขอสมัครสมาชิกเรียบร้อยแล้ว กรุณาตรวจสอบกล่องอีเมลของคุณเพื่อยืนยันตัวตนก่อนเข้าสู่ระบบ'
          );
          form.reset();
          resetPasswordVisibility();
        } else {
          setStatus('error', 'ไม่ได้รับการตอบกลับจากระบบสมัครสมาชิก กรุณาลองใหม่อีกครั้ง');
          return;
        }

        if (typeof playChimeSound === 'function') {
          playChimeSound(880, 0.3);
        }

        if (typeof createSparkles === 'function' && submitBtn) {
          const rect = submitBtn.getBoundingClientRect();
          createSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
      } catch (err) {
        setStatus('error', getSafeThaiErrorMessage(err));
      } finally {
        setLoadingState(false);
      }
    });

    // ปุ่มล้างข้อมูล (reset)
    form.addEventListener('reset', () => {
      clearAllFieldErrors();
      resetPasswordVisibility();
      if (!isSubmitting) {
        setStatus('', '');
      }
      if (typeof playChimeSound === 'function') {
        playChimeSound(440, 0.15);
      }
    });
  }

  window.initSupabaseRegisterForm = initSupabaseRegisterForm;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSupabaseRegisterForm);
  } else {
    initSupabaseRegisterForm();
  }
})();
