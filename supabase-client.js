const SUPABASE_URL = 'https://hweorjecssyzzrqgpyvx.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_NssSMZGR345fth9NOP1T6g_DCc9g829';

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);
