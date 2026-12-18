import { supabase } from '../../lib/supabase';

export type KrovexSettings = {
  user_id: string;
  locale: string;
  theme: 'light' | 'dark' | 'system';
  accent_color: 'emerald' | 'blue' | 'custom';
  font_scale: number;
  font_family: string;
  notification_preferences: Record<string, boolean>;
  privacy_preferences: Record<string, boolean>;
};

const defaults = (userId: string): KrovexSettings => ({
  user_id: userId,
  locale: 'fa',
  theme: 'system',
  accent_color: 'emerald',
  font_scale: 1,
  font_family: 'system',
  notification_preferences: {},
  privacy_preferences: {},
});

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

export async function getOrCreateSettings(userId: string): Promise<KrovexSettings> {
  const { data, error } = await client()
    .from('user_settings')
    .select('user_id,locale,theme,accent_color,font_scale,font_family,notification_preferences,privacy_preferences')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (data) return data as KrovexSettings;

  const { data: created, error: createError } = await client()
    .from('user_settings')
    .insert(defaults(userId))
    .select('user_id,locale,theme,accent_color,font_scale,font_family,notification_preferences,privacy_preferences')
    .single();
  if (createError) throw createError;
  return created as KrovexSettings;
}

export async function saveSettings(
  userId: string,
  changes: Partial<Omit<KrovexSettings, 'user_id'>>,
): Promise<KrovexSettings> {
  const current = await getOrCreateSettings(userId);
  const next = { ...current, ...changes, user_id: userId };
  const { data, error } = await client()
    .from('user_settings')
    .upsert(next, { onConflict: 'user_id' })
    .select('user_id,locale,theme,accent_color,font_scale,font_family,notification_preferences,privacy_preferences')
    .single();
  if (error) throw error;
  return data as KrovexSettings;
}
