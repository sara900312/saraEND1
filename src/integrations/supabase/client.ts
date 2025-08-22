// Enhanced Supabase client with environment variable support and better error handling
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Get environment variables with fallbacks
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://wkzjovhlljeaqzoytpeb.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndrempvdmhsbGplYXF6b3l0cGViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDkwNDY2MjIsImV4cCI6MjA2NDYyMjYyMn0.mx8PnQJaMochaPbjYUmwzlVNIULM05LUDBIM7OFFjZ8";

// Debug environment variables
console.log('🔧 Supabase Environment:', {
  url: SUPABASE_URL,
  hasKey: !!SUPABASE_PUBLISHABLE_KEY,
  keyLength: SUPABASE_PUBLISHABLE_KEY?.length,
  isProduction: import.meta.env.PROD,
  mode: import.meta.env.MODE,
  envVars: {
    VITE_SUPABASE_URL: !!import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: !!import.meta.env.VITE_SUPABASE_ANON_KEY,
  }
});

// Validate configuration
if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  console.error('❌ Missing Supabase configuration!', {
    url: !!SUPABASE_URL,
    key: !!SUPABASE_PUBLISHABLE_KEY
  });
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: typeof window !== 'undefined' ? localStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false, // Better for hosted environments
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
    heartbeatIntervalMs: 30000,
    reconnectAfterMs: (tries: number) => {
      const delay = Math.min(tries * 1000, 30000);
      console.log(`🔄 Realtime reconnecting in ${delay}ms (attempt ${tries})`);
      return delay;
    },
  },
  global: {
    headers: {
      'X-Client-Info': 'realtime-enhanced-client',
      'X-Environment': import.meta.env.MODE || 'production'
    }
  }
});

// Add connection monitoring
if (typeof window !== 'undefined') {
  // Monitor connection status
  supabase.auth.onAuthStateChange((event, session) => {
    console.log('🔐 Auth state changed:', event, !!session);
  });

  // Test connection on load
  supabase.from('stores').select('count', { count: 'exact', head: true })
    .then(({ error, count }) => {
      if (error) {
        console.error('❌ Supabase connection test failed:', error);
      } else {
        console.log('✅ Supabase connection test successful, stores count:', count);
      }
    })
    .catch(error => {
      console.error('❌ Supabase connection test exception:', error);
    });
}
