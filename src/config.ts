import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const sharedCardId = new URLSearchParams(window.location.search).get(
  'card'
);
export const ownerPage = sharedCardId === null;

export const CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || 'https://YOUR-PROJECT.supabase.co',
  key: import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR-ANON-KEY',
  otpEnabled: import.meta.env.VITE_OWNER_OTP === 'true',
};

const isSupabaseConfigured = (): boolean =>
  Boolean(
    CONFIG.url &&
    CONFIG.key &&
    !CONFIG.url.includes('YOUR-') &&
    !CONFIG.key.includes('YOUR-')
  );

let client: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!client) {
    client = createClient(CONFIG.url, CONFIG.key, {
      auth: ownerPage
        ? {}
        : {
            storageKey: 'advent-guest-' + new URL(CONFIG.url).hostname,
            detectSessionInUrl: false,
          },
    });
  }
  return client;
};
