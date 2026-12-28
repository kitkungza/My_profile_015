/* ==========================================================================
   Shared Supabase Auth UI & Google OAuth Handler
   - ใช้ window.supabaseClient เดิมจาก supabase-client.js (ไม่สร้าง Client ซ้ำ)
   - รองรับการเข้าสู่ระบบด้วย Google OAuth (auth.signInWithOAuth)
   - แสดงสถานะผู้ใช้ (ชื่อ/รูปโปรไฟล์) และปุ่มออกจากระบบบนแถบเมนูทั้ง index.html และ register.html
   - แสดงข้อความทั้งหมดผ่าน textContent เพื่อความปลอดภัย
   ========================================================================== */

(function authUiModule() {
  if (window.__authUiInitialized) return;
  window.__authUiInitialized = true;

  function isSafeHttpsUrl(url) {
    if (typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }

  function getInitial(name) {
    const trimmed = String(name || '').trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : 'U';
  }

  function getProviderLabel(user, memberRow) {
    const raw =
      memberRow?.auth_provider ||
      user?.app_metadata?.provider ||
      'email';
    return String(raw).toLowerCase() === 'google' ? 'Google' : 'Email';
  }

  function parseOAuthCallbackError() {
    try {
      const searchParams = new URLSearchParams(window.location.search || '');
      const hashText = (window.location.hash || '').replace(/^#/, '');
      const hashParams = new URLSearchParams(hashText);

      const errCode = searchParams.get('error') || hashParams.get('error') || '';
      const errDesc =
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        '';

      if (!errCode && !errDesc) return null;

      const combined = `${errCode} ${errDesc}`.toLowerCase();
      if (combined.includes('access_denied') || combined.includes('cancel')) {
        return 'คุณได้ยกเลิกการเข้าสู่ระบบด้วย Google กรุณาลองใหม่อีกครั้งเมื่อพร้อม';
      }
      if (combined.includes('provider is not enabled') || combined.includes('unsupported provider')) {
        return 'ยังไม่ได้เปิดใช้งาน Google Provider ใน Supabase กรุณาตั้งค่าที่ Authentication → Providers → Google ก่อนใช้งาน';
      }
      if (combined.includes('database error saving new user')) {
        return 'เกิดข้อผิดพลาดในการบันทึกข้อมูลสมาชิกใหม่ กรุณาตรวจสอบ Trigger ในฐานข้อมูล Supabase';
      }
      return 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาตรวจสอบการตั้งค่า Google OAuth และ Redirect URLs ใน Supabase แล้วลองอีกครั้ง';
    } catch (_) {
      return null;
    }
  }

  function clearOAuthErrorFromUrl() {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      ['error', 'error_code', 'error_description'].forEach((param) => {
        if (url.searchParams.has(param)) {
          url.searchParams.delete(param);
          changed = true;
        }
      });
      if (url.hash && /error=/.test(url.hash)) {
        url.hash = '';
        changed = true;
      }
      if (changed) {
        window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
      }
    } catch (_) {
      // Ignore history API limitations
    }
  }

  function isRegisterPage() {
    if (document.getElementById('registerForm')) return true;
    const path = String(window.location.pathname || '').toLowerCase();
    return path.endsWith('/register.html') || path.endsWith('register.html');
  }

  function getProfilePageUrl() {
    try {
      return new URL('index.html', window.location.href).href;
    } catch (_) {
      return 'index.html';
    }
  }

  function redirectToProfilePage() {
    window.location.replace(getProfilePageUrl());
  }

  function initAuthUi() {
    const client = window.supabaseClient;
    if (!client || !client.auth) return;

    // Header elements (present on index.html and register.html)
    const headerPill = document.getElementById('headerAuthPill');
    const headerAvatar = document.getElementById('headerUserAvatar');
    const headerInitial = document.getElementById('headerUserInitial');
    const headerName = document.getElementById('headerUserName');
    const headerLogoutBtn = document.getElementById('headerLogoutBtn');

    // Register page OAuth & Account elements (present on register.html)
    const googleAuthBlock = document.getElementById('googleAuthBlock');
    const googleLoginBtn = document.getElementById('googleLoginBtn');
    const googleBtnLabel = googleLoginBtn ? googleLoginBtn.querySelector('.google-btn-text') : null;
    const defaultGoogleLabel = googleBtnLabel ? googleBtnLabel.textContent : 'Continue with Google';
    const oauthStatus = document.getElementById('oauthStatus');

    const accountCard = document.getElementById('authAccountCard');
    const accountAvatar = document.getElementById('accountUserAvatar');
    const accountInitial = document.getElementById('accountUserInitial');
    const accountName = document.getElementById('accountUserName');
    const accountEmail = document.getElementById('accountUserEmail');
    const accountProvider = document.getElementById('accountUserProvider');
    const accountSyncNote = document.getElementById('accountSyncNote');
    const accountLogoutBtn = document.getElementById('accountLogoutBtn');

    let isOAuthBusy = false;

    function setOAuthStatus(type, message) {
      if (!oauthStatus) return;
      if (!message) {
        oauthStatus.style.display = 'none';
        oauthStatus.className = 'oauth-status-box';
        oauthStatus.textContent = '';
        return;
      }
      oauthStatus.className = `oauth-status-box ${type}`;
      oauthStatus.textContent = message;
      oauthStatus.style.display = 'block';
    }

    function applyAvatar(imgEl, initialEl, avatarUrl, displayName) {
      if (initialEl) {
        initialEl.textContent = getInitial(displayName);
      }
      if (!imgEl) return;

      if (isSafeHttpsUrl(avatarUrl)) {
        imgEl.src = avatarUrl;
        imgEl.alt = displayName;
        imgEl.style.display = 'block';
        if (initialEl) initialEl.style.display = 'none';
        imgEl.onerror = () => {
          imgEl.style.display = 'none';
          if (initialEl) initialEl.style.display = 'inline-flex';
        };
      } else {
        imgEl.removeAttribute('src');
        imgEl.style.display = 'none';
        if (initialEl) initialEl.style.display = 'inline-flex';
      }
    }

    async function fetchOwnMemberRow(userId) {
      try {
        const { data, error } = await client
          .from('members')
          .select('id, full_name, auth_provider, avatar_url')
          .eq('id', userId)
          .maybeSingle();
        if (error) return null;
        return data || null;
      } catch (_) {
        return null;
      }
    }

    async function renderSession(session) {
      const user = session?.user || null;

      if (!user) {
        document.body.classList.remove('auth-logged-in');
        if (headerPill) headerPill.style.display = 'none';
        if (accountCard) accountCard.style.display = 'none';
        if (googleAuthBlock) googleAuthBlock.style.display = 'block';
        return;
      }

      document.body.classList.add('auth-logged-in');

      // หากผู้ใช้เข้าสู่ระบบแล้วและอยู่ที่หน้าสมัครสมาชิก ให้พาไปหน้าโปรไฟล์ทันที
      // (ต้องออกจากระบบก่อนเท่านั้นจึงจะกลับมาหน้าสมัครสมาชิกได้)
      if (isRegisterPage()) {
        redirectToProfilePage();
        return;
      }

      const memberRow = await fetchOwnMemberRow(user.id);
      const meta = user.user_metadata || {};
      const displayName =
        memberRow?.full_name ||
        meta.full_name ||
        meta.name ||
        (user.email ? user.email.split('@')[0] : 'สมาชิก');
      const avatarUrl = memberRow?.avatar_url || meta.avatar_url || meta.picture || '';
      const providerLabel = getProviderLabel(user, memberRow);

      // Update Header Pill (both index.html and register.html)
      if (headerPill) {
        applyAvatar(headerAvatar, headerInitial, avatarUrl, displayName);
        if (headerName) headerName.textContent = displayName;
        headerPill.style.display = 'inline-flex';
      }

      // Update Register Page Signed-In Card
      if (accountCard) {
        applyAvatar(accountAvatar, accountInitial, avatarUrl, displayName);
        if (accountName) accountName.textContent = displayName;
        if (accountEmail) accountEmail.textContent = user.email || '-';
        if (accountProvider) accountProvider.textContent = `เข้าสู่ระบบด้วย ${providerLabel}`;
        if (accountSyncNote) {
          accountSyncNote.textContent = memberRow?.id
            ? 'เชื่อมต่อและบันทึกข้อมูลสมาชิกในตาราง public.members เรียบร้อยแล้ว'
            : 'เข้าสู่ระบบสำเร็จแล้ว';
        }
        accountCard.style.display = 'flex';
      }

      if (googleAuthBlock) {
        googleAuthBlock.style.display = 'none';
      }
      setOAuthStatus('', '');
    }

    async function handleGoogleLogin() {
      if (isOAuthBusy) return;

      if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') {
        setOAuthStatus(
          'error',
          'กรุณาเปิดเว็บไซต์ผ่าน Web Server (เช่น Live Server / http://localhost หรือเว็บไซต์จริง HTTPS) เพื่อเข้าสู่ระบบด้วย Google'
        );
        return;
      }

      isOAuthBusy = true;
      if (googleLoginBtn) {
        googleLoginBtn.disabled = true;
        googleLoginBtn.setAttribute('aria-busy', 'true');
      }
      if (googleBtnLabel) {
        googleBtnLabel.textContent = 'กำลังเชื่อมต่อบัญชี Google...';
      }
      setOAuthStatus('loading', 'กำลังพาไปยังหน้ายืนยันตัวตนของ Google กรุณารอสักครู่...');

      try {
        const redirectTo = getProfilePageUrl();
        const { error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo,
            queryParams: {
              access_type: 'offline',
              prompt: 'select_account',
            },
          },
        });

        if (error) {
          const msg = String(error.message || '').toLowerCase();
          if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
            setOAuthStatus(
              'error',
              'ยังไม่ได้เปิดใช้งาน Google Provider ใน Supabase กรุณาเปิดใช้งานและใส่ Client ID / Secret ใน Supabase ก่อน'
            );
          } else {
            setOAuthStatus(
              'error',
              'ไม่สามารถเริ่มการเข้าสู่ระบบด้วย Google ได้ กรุณาตรวจสอบการตั้งค่าแล้วลองใหม่อีกครั้ง'
            );
          }
          isOAuthBusy = false;
          if (googleLoginBtn) {
            googleLoginBtn.disabled = false;
            googleLoginBtn.setAttribute('aria-busy', 'false');
          }
          if (googleBtnLabel) {
            googleBtnLabel.textContent = defaultGoogleLabel;
          }
        }
      } catch (_) {
        setOAuthStatus(
          'error',
          'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ Google OAuth ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง'
        );
        isOAuthBusy = false;
        if (googleLoginBtn) {
          googleLoginBtn.disabled = false;
          googleLoginBtn.setAttribute('aria-busy', 'false');
        }
        if (googleBtnLabel) {
          googleBtnLabel.textContent = defaultGoogleLabel;
        }
      }
    }

    async function handleLogout(btn) {
      if (btn) btn.disabled = true;
      try {
        const { error } = await client.auth.signOut();
        if (error) {
          setOAuthStatus('error', 'ไม่สามารถออกจากระบบได้ กรุณาลองใหม่อีกครั้ง');
        } else {
          setOAuthStatus('info', 'ออกจากระบบเรียบร้อยแล้ว');
        }
      } catch (_) {
        setOAuthStatus('error', 'เกิดข้อผิดพลาดระหว่างออกจากระบบ กรุณาลองใหม่อีกครั้ง');
      } finally {
        if (btn) btn.disabled = false;
      }
    }

    if (googleLoginBtn) {
      googleLoginBtn.addEventListener('click', handleGoogleLogin);
    }
    if (headerLogoutBtn) {
      headerLogoutBtn.addEventListener('click', () => handleLogout(headerLogoutBtn));
    }
    if (accountLogoutBtn) {
      accountLogoutBtn.addEventListener('click', () => handleLogout(accountLogoutBtn));
    }

    // แสดงข้อผิดพลาดกรณีถูก redirect กลับมาจาก OAuth พร้อม error query/hash
    const callbackError = parseOAuthCallbackError();
    if (callbackError) {
      setOAuthStatus('error', callbackError);
      clearOAuthErrorFromUrl();
    }

    // โหลด session ปัจจุบันและฟังการเปลี่ยนแปลงสถานะแบบเรียลไทม์
    client.auth.getSession().then(({ data }) => {
      renderSession(data?.session || null);
    });

    client.auth.onAuthStateChange((_event, session) => {
      renderSession(session);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthUi);
  } else {
    initAuthUi();
  }
})();
