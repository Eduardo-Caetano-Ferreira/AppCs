// ============================================
// CLIENTE SUPABASE - MOODLINK
// ============================================

import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { SUPABASE_CONFIG } from './constants';

export const isSupabaseConfigured = Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);

// Verificar configuração
if (!isSupabaseConfigured) {
  console.warn(
    '⚠️ Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env'
  );
}

// Cliente Supabase tipado
export const supabase: SupabaseClient<Database> = createClient<Database>(
  // placeholders evitam que o createClient lance erro e derrube o app; a UI mostra o aviso de configuração
  SUPABASE_CONFIG.url || 'http://localhost:54321',
  SUPABASE_CONFIG.anonKey || 'not-configured',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
    global: {
      headers: {
        'X-Client-Info': 'moodlink-web@1.0.0',
      },
    },
  }
);

// ============================================
// HELPERS DE AUTENTICAÇÃO
// ============================================

export async function signInWithEmail(email: string) {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      shouldCreateUser: true,
    },
  });
  return { data, error };
}

export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  return { data, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  return { session, error };
}

export async function getUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
}

export function onAuthStateChange(callback: (event: string, session: any) => void) {
  return supabase.auth.onAuthStateChange(callback);
}

// ============================================
// HELPERS DE PERFIL
// ============================================

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
}

export async function updateProfile(userId: string, updates: Partial<Database['public']['Tables']['profiles']['Update']>) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  return { data, error };
}

export async function upsertProfile(profile: Database['public']['Tables']['profiles']['Insert']) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert(profile, { onConflict: 'id' })
    .select()
    .single();
  return { data, error };
}

// ============================================
// HELPERS DE CASAL
// ============================================

export async function getCouple(userId: string) {
  const { data, error } = await supabase
    .from('couples')
    .select(`
      *,
      user_a:profiles!couples_user_a_id_fkey(*),
      user_b:profiles!couples_user_b_id_fkey(*)
    `)
    .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`)
    .eq('status', 'active')
    .maybeSingle();
  return { data, error };
}

// Cria (ou reaproveita) o convite pendente do usuário via RPC `create_invite`
export async function createCoupleInvite(_userId: string) {
  const { data, error } = await supabase.rpc('create_invite');
  return { data: data ?? null, error };
}

// Aceita um convite via RPC `accept_invite` (SECURITY DEFINER: quem aceita ainda não é membro do casal)
export async function acceptCoupleInvite(_userId: string, inviteCode: string) {
  const { data, error } = await supabase.rpc('accept_invite', { p_code: inviteCode });
  if (error) {
    const invalid = /invalid_invite|expired|already/i.test(error.message);
    return { data: null, error: invalid ? { ...error, code: 'PGRST116' } : error };
  }
  return { data: data ?? null, error: null };
}

export async function getPartnerProfile(userId: string, coupleId: string): Promise<{ data: Database['public']['Tables']['profiles']['Row'] | null; error: unknown }> {
  const { data: couple, error } = await supabase
    .from('couples')
    .select('user_a_id, user_b_id')
    .eq('id', coupleId)
    .single();

  if (error || !couple) return { data: null, error };

  const partnerId = couple.user_a_id === userId ? couple.user_b_id : couple.user_a_id;
  if (!partnerId) return { data: null, error: null };
  return getProfile(partnerId);
}

export async function archiveCouple(coupleId: string) {
  const { error } = await supabase
    .from('couples')
    .update({ status: 'archived' })
    .eq('id', coupleId);
  return { error };
}

// ============================================
// HELPERS DE HUMOR (MOOD STATUS)
// ============================================

export async function createMoodStatus(mood: Database['public']['Tables']['mood_status']['Insert']) {
  const { data, error } = await supabase
    .from('mood_status')
    .insert(mood)
    .select()
    .single();
  return { data, error };
}

export async function getLatestMoodStatus(userId: string) {
  const { data, error } = await supabase
    .from('mood_status')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return { data, error };
}

export async function getPartnerLatestMood(userId: string) {
  // Usa a function RPC do banco
  const { data, error } = await supabase.rpc('get_latest_partner_status', {
    p_user_id: userId,
  });
  return { data: data?.[0] || null, error };
}

export async function getMoodHistory(userId: string, limit = 50, offset = 0) {
  const { data, error } = await supabase
    .from('mood_status')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  return { data, error };
}

export async function getCoupleMoodHistory(coupleId: string, limit = 50, offset = 0) {
  const { data, error } = await supabase
    .from('mood_status')
    .select(`
      *,
      user:profiles(*)
    `)
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  return { data, error };
}

// ============================================
// HELPERS DE REAÇÕES
// ============================================

export async function createReaction(reaction: Database['public']['Tables']['reactions']['Insert']) {
  const { data, error } = await supabase
    .from('reactions')
    .insert(reaction)
    .select()
    .single();
  return { data, error };
}

export async function getRecentReactions(coupleId: string, limit = 20) {
  const { data, error } = await supabase
    .from('reactions')
    .select(`
      *,
      from_user:profiles!reactions_from_user_id_fkey(*),
      to_user:profiles!reactions_to_user_id_fkey(*)
    `)
    .eq('couple_id', coupleId)
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data, error };
}

// ============================================
// REALTIME SUBSCRIPTIONS
// ============================================

type RealtimeCallback<T> = (payload: { new: T; old: T; eventType: 'INSERT' | 'UPDATE' | 'DELETE' }) => void;

export function subscribeToMoodStatus(
  coupleId: string,
  callback: RealtimeCallback<Database['public']['Tables']['mood_status']['Row']>
): RealtimeChannel {
  return supabase
    .channel(`mood_status:${coupleId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'mood_status',
        filter: `couple_id=eq.${coupleId}`,
      },
      (payload) => callback(payload as any)
    )
    .subscribe();
}

export function subscribeToReactions(
  coupleId: string,
  callback: RealtimeCallback<Database['public']['Tables']['reactions']['Row']>
): RealtimeChannel {
  return supabase
    .channel(`reactions:${coupleId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'reactions',
        filter: `couple_id=eq.${coupleId}`,
      },
      (payload) => callback(payload as any)
    )
    .subscribe();
}

export function subscribeToCouple(
  coupleId: string,
  callback: RealtimeCallback<Database['public']['Tables']['couples']['Row']>
): RealtimeChannel {
  return supabase
    .channel(`couple:${coupleId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'couples',
        filter: `id=eq.${coupleId}`,
      },
      (payload) => callback(payload as any)
    )
    .subscribe();
}

export function unsubscribeFromChannel(channel: RealtimeChannel) {
  supabase.removeChannel(channel);
}

// ============================================
// STORAGE (DESENHOS)
// ============================================

export async function uploadDrawing(
  coupleId: string,
  userId: string,
  file: Blob,
  fileName: string
) {
  const path = `${coupleId}/${userId}/${fileName}`;
  const { data, error } = await supabase.storage
    .from('mood-drawings')
    .upload(path, file, {
      contentType: 'image/png',
      upsert: true,
    });
  return { data, error };
}

export async function getDrawingUrl(path: string) {
  const { data } = supabase.storage.from('mood-drawings').getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteDrawing(path: string) {
  const { error } = await supabase.storage.from('mood-drawings').remove([path]);
  return { error };
}

// ============================================
// PUSH NOTIFICATIONS
// ============================================

export async function savePushToken(userId: string, token: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ push_token: token, push_enabled: true, updated_at: new Date().toISOString() })
    .eq('id', userId);
  return { error };
}

export async function removePushToken(userId: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ push_token: null, push_enabled: false, updated_at: new Date().toISOString() })
    .eq('id', userId);
  return { error };
}

export async function logPushNotification(notification: Database['public']['Tables']['push_notifications']['Insert']) {
  const { error } = await supabase.from('push_notifications').insert(notification);
  return { error };
}

// ============================================
// HELPER PARA TIPOS
// ============================================

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type Inserts<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type Updates<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];

// Re-export do cliente para uso direto se necessário
export { supabase as default };