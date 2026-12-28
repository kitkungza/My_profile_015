(function initSupabaseClient() {
  if (window.supabaseClient) return;

  const SUPABASE_URL = 'https://hweorjecssyzzrqgpyvx.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_NssSMZGR345fth9NOP1T6g_DCc9g829';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('Supabase JS library must be loaded before supabase-client.js');
    return;
  }

  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
})();
