
const SUPABASE_URL = 'https://ngzuoulsfzyofjwnltba.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_oRDWRtPqEhgDMWsVTo_pAA_DnxgR25h';

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
        auth: {
            persistSession: true,
            storage: window.sessionStorage,
            storageKey: 'jubla-auth-session',
            autoRefreshToken: true,
            detectSessionInUrl: false
        }
    }
);
