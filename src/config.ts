import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || 'https://YOUR-PROJECT.supabase.co',
  key: import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR-ANON-KEY',
  card: import.meta.env.VITE_CARD_ID || 'christmas-2026',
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
    client = createClient(CONFIG.url, CONFIG.key);
  }
  return client;
};
