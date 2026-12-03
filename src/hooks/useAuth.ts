// ============================================
// HOOK DE AUTENTICAÇÃO - MOODLINK
// ============================================

import { useEffect, useCallback } from 'react';
import { supabase, getProfile, upsertProfile, getCouple, getPartnerProfile, acceptCoupleInvite } from '@/lib/supabase';
import { useAppStore, useAuth, useCouple } from '@/stores/useAppStore';
import { getStoredTheme, setStoredTheme } from '@/lib/utils';
import type { Profile, Couple } from '@/lib/types';

export function useAuthInitializer() {
  const { setAuthState, setUser, setSession, logout } = useAuth();
  const { setCouple, setPartner } = useCouple();
  const setLoading = useAppStore((state) => state.setLoading);
  const setError = useAppStore((state) => state.setError);

  // Inicializar tema
  useEffect(() => {
    const theme = getStoredTheme() || 'system';
    setStoredTheme(theme);
    document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches));
  }, []);

  // Listener de mudança de auth
  useEffect(() => {
    let loadedUserId: string | null = null;

    const loadSession = async (session: NonNullable<Parameters<typeof setSession>[0]>) => {
      {
        setLoading(true);
        setError(null);

        try {
          // Buscar ou criar perfil
          let { data: profile, error: profileError } = await getProfile(session.user.id);

          if (profileError && profileError.code === 'PGRST116') {
            // Perfil não existe, criar
            const newProfile: Profile = {
              id: session.user.id,
              display_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Usuário',
              avatar_emoji: '👤',
              avatar_color: 'avatar-gradient-1',
              push_enabled: true,
              theme: 'system',
              language: 'pt-BR',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            const { data, error } = await upsertProfile(newProfile);
            if (error) throw error;
            profile = data;
          } else if (profileError) {
            throw profileError;
          }

          setUser(profile);
          setAuthState('authenticated');

          // Buscar casal se perfil existe
          if (profile) {
            // Convite recebido por link antes do login (/pair/:code)
            let pendingCode: string | null = null;
            try {
              pendingCode = sessionStorage.getItem('moodlink_pending_invite');
              if (pendingCode) sessionStorage.removeItem('moodlink_pending_invite');
            } catch { /* ignore */ }
            if (pendingCode) await acceptCoupleInvite(profile.id, pendingCode.toUpperCase());

            const { data: couple, error: coupleError } = await getCouple(profile.id);
            if (coupleError && coupleError.code !== 'PGRST116') {
              console.error('Erro ao buscar casal:', coupleError);
            }

            if (couple) {
              setCouple(couple as unknown as Couple);
              if (couple.status === 'active') {
                setAuthState('paired');
                // Buscar parceiro
                const { data: partner } = await getPartnerProfile(profile.id, couple.id);
                if (partner) setPartner(partner);
              } else {
                setAuthState('pairing');
              }
            } else {
              setAuthState('pairing');
            }
          }
        } catch (err) {
          console.error('Erro na inicialização:', err);
          loadedUserId = null; // permite tentar de novo
          setError('Falha ao carregar perfil. Tente novamente.');
          setAuthState('unauthenticated');
        } finally {
          setLoading(false);
        }
      }
    };

    // IMPORTANTE: o callback do supabase-js não pode aguardar outras chamadas ao Supabase (deadlock).
    // Por isso ele é síncrono e adia o trabalho com setTimeout.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);

      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        if (loadedUserId === session.user.id) return; // evita recarregar ao voltar para a aba
        loadedUserId = session.user.id;
        setTimeout(() => { void loadSession(session); }, 0);
      } else if (event === 'SIGNED_OUT') {
        loadedUserId = null;
        logout();
        setAuthState('unauthenticated');
      } else if (event === 'INITIAL_SESSION' && !session) {
        setAuthState('unauthenticated');
      }
    });

    // Verificar sessão inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // O onAuthStateChange será chamado
      } else {
        setAuthState('unauthenticated');
      }
    });

    return () => subscription.unsubscribe();
  }, [setAuthState, setUser, setSession, setCouple, setPartner, setLoading, setError, logout]);

  // Listener de online/offline
  useEffect(() => {
    const handleOnline = () => {
      useAppStore.getState().setIsOnline(true);
      useAppStore.getState().setConnectionState('connected');
    };
    const handleOffline = () => {
      useAppStore.getState().setIsOnline(false);
      useAppStore.getState().setConnectionState('disconnected');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return useAuthActions();
}

// Ações de autenticação (sem efeitos) — seguro para usar em qualquer componente
export function useAuthActions() {
  const setLoading = useAppStore((state) => state.setLoading);
  const setError = useAppStore((state) => state.setError);

  const signInWithEmail = useCallback(async (email: string) => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: true },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return { error };
    }
    return { error: null };
  }, [setLoading, setError]);

  // Login só com nome de usuário. Se o nome já existe, entra; se não existe, a conta é criada na hora.
  // Internamente usa um e-mail sintético (usuario@moodlink.app); nenhum e-mail é enviado.
  const signInWithUsername = useCallback(async (rawUsername: string) => {
    const username = rawUsername.trim();
    const key = username.toLowerCase();
    if (!/^[a-z0-9._-]{3,20}$/.test(key)) {
      return { error: 'Usuário deve ter 3 a 20 caracteres (letras, números, ponto, _ ou -).' };
    }
    const email = `${key}@moodlink.app`;
    // Sem senha para o usuário: o Supabase exige uma, então ela é derivada do nome (login só por nome de usuário).
    const password = `moodlink::${key}::v1`;

    // A função garante que a conta existe (cria sem exigir e-mail real); depois é só entrar.
    const ensure = await supabase.functions.invoke('username-login', { body: { username } });
    if (ensure.error) return { error: 'Não foi possível entrar agora. Tente novamente.' };

    const signIn = await supabase.auth.signInWithPassword({ email, password });
    if (signIn.error) return { error: 'Este nome já existe com outra senha (conta antiga). Escolha outro nome de usuário.' };
    return { error: null };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return { error };
    }
    return { error: null };
  }, [setLoading, setError]);

  const signOut = useCallback(async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    setLoading(false);
    if (error) setError(error.message);
    return { error };
  }, [setLoading, setError]);

  return {
    signInWithEmail,
    signInWithGoogle,
    signInWithUsername,
    signOut,
  };
}