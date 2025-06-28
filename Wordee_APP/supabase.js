// supabase.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://oiocsijvmrjylbpuhizu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pb2NzaWp2bXJqeWxicHVoaXp1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA2MDU0OTgsImV4cCI6MjA2NjE4MTQ5OH0.Aj22MsKIsAD4wLNMtWNjjgzL-8mwxKBdXSBp6JhTQww';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,      // utilise AsyncStorage pour stocker la session
    persistSession: true,       // persiste automatiquement access + refresh tokens
    autoRefreshToken: true,     // rafraîchit le token avant expiration
    detectSessionInUrl: false,   // non nécessaire sous React Native
  },
});
