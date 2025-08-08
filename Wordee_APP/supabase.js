import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/**
 * Passe à true pour utiliser Supabase en local
 * Passe à false pour utiliser Supabase Cloud
 */
const USE_LOCAL_SUPABASE = true;

// ======= CONFIGURATION LOCALE ========
const LOCAL_SUPABASE_URL = 'http://192.168.1.80:54321';
const LOCAL_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

// ======= CONFIGURATION CLOUD (SUPABASE hébergé) ========
const CLOUD_SUPABASE_URL = 'https://oiocsijvmrjylbpuhizu.supabase.co';
const CLOUD_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pb2NzaWp2bXJqeWxicHVoaXp1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2MDU0OTgsImV4cCI6MjA2NjE4MTQ5OH0.Aj22MsKIsAD4wLNMtWNjjgzL-8mwxKBdXSBp6JhTQww';

// ======= SÉLECTION AUTO SELON LE SWITCH CI-DESSUS ========
const SUPABASE_URL = USE_LOCAL_SUPABASE ? LOCAL_SUPABASE_URL : CLOUD_SUPABASE_URL;
const SUPABASE_ANON_KEY = USE_LOCAL_SUPABASE ? LOCAL_SUPABASE_ANON_KEY : CLOUD_SUPABASE_ANON_KEY;

// ======= CRÉATION DU CLIENT SUPABASE ========
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
