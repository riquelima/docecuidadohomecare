import { createSupabasePbAdapter } from '@/lib/supabasePbAdapter';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

const pocketbaseClient = createSupabasePbAdapter({
  supabaseUrl: SUPABASE_URL,
  supabaseKey: SUPABASE_PUBLISHABLE_KEY,
  persistSession: true,
  isAgentRuntime: false,
  storageKey: 'salutis-supabase-auth',
});

export const supabase = pocketbaseClient.supabase;

export default pocketbaseClient;

export { pocketbaseClient };
