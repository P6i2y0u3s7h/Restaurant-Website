import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const STORAGE_BUCKET =
  import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'restaurant-images';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Helper to resolve a Supabase Storage object path to a public URL,
 * or return the URL unchanged when already absolute or local.
 */
export function resolveFoodImageUrl(imageUrlOrPath) {
  if (!imageUrlOrPath) return '/images/hero-steak.jpg';
  if (
    imageUrlOrPath.startsWith('http://') ||
    imageUrlOrPath.startsWith('https://') ||
    imageUrlOrPath.startsWith('data:') ||
    imageUrlOrPath.startsWith('/')
  ) {
    return imageUrlOrPath;
  }
  if (supabase) {
    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(imageUrlOrPath);
    return data?.publicUrl || '/images/hero-steak.jpg';
  }
  return `/${imageUrlOrPath}`;
}
