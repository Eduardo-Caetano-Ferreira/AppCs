// ============================================
// STORE GLOBAL (ZUSTAND) - MOODLINK
// ============================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import type { Profile, Couple, MoodStatus, Reaction, ReactionType, WidgetData, AuthState, ConnectionState } from '@/lib/types';

// ============================================
// TIPOS DO STORE
// ============================================

interface AppState {
  // Auth & User
  authState: AuthState;
  user: Profile | null;
  session: any | null;

  // Couple
  couple: Couple | null;
  partner: Profile | null;

  // Mood Status
  myLatestMood: MoodStatus | null;
  partnerLatestMood: MoodStatus | null;
  moodHistory: MoodStatus[];

  // Reactions
  recentReactions: Reaction[];
  unreadReactionsCount: number;

  // Connection
  connectionState: ConnectionState;
  isOnline: boolean;

  // UI State
  isLoading: boolean;
  error: string | null;
  installPromptAvailable: boolean;
  deferredPrompt: any | null;

  // Actions - Auth
  setAuthState: (state: AuthState) => void;
  setUser: (user: Profile | null) => void;
  setSession: (session: any) => void;
  logout: () => void;

  // Actions - Couple
  setCouple: (couple: Couple | null) => void;
  setPartner: (partner: Profile | null) => void;
  clearCouple: () => void;

  // Actions - Mood
  setMyLatestMood: (mood: MoodStatus | null) => void;
  setPartnerLatestMood: (mood: MoodStatus | null) => void;
  setMoodHistory: (history: MoodStatus[]) => void;
  addMoodToHistory: (mood: MoodStatus) => void;

  // Actions - Reactions
  setRecentReactions: (reactions: Reaction[]) => void;
  addReaction: (reaction: Reaction) => void;
  incrementUnreadReactions: () => void;
  clearUnreadReactions: () => void;

  // Actions - Connection
  setConnectionState: (state: ConnectionState) => void;
  setIsOnline: (online: boolean) => void;

  // Actions - UI
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setInstallPromptAvailable: (available: boolean, prompt?: any) => void;

  // Widget Data (para SharedPreferences/App Groups)
  updateWidgetData: (data: WidgetData) => void;

  // Reset
  reset: () => void;
}

// ============================================
// ESTADO INICIAL
// ============================================

const initialState = {
  authState: 'loading' as AuthState,
  user: null,
  session: null,
  couple: null,
  partner: null,
  myLatestMood: null,
  partnerLatestMood: null,
  moodHistory: [],
  recentReactions: [],
  unreadReactionsCount: 0,
  connectionState: 'connecting' as ConnectionState,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isLoading: false,
  error: null,
  installPromptAvailable: false,
  deferredPrompt: null,
};

// ============================================
// STORE COM PERSISTÊNCIA
// ============================================

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Auth Actions
      setAuthState: (authState) => set({ authState }),
      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      logout: () => set({
        authState: 'unauthenticated',
        user: null,
        session: null,
        couple: null,
        partner: null,
        myLatestMood: null,
        partnerLatestMood: null,
        moodHistory: [],
        recentReactions: [],
        unreadReactionsCount: 0,
      }),

      // Couple Actions
      setCouple: (couple) => set({ couple }),
      setPartner: (partner) => set({ partner }),
      clearCouple: () => set({ couple: null, partner: null, authState: 'authenticated' }),

      // Mood Actions
      setMyLatestMood: (myLatestMood) => set({ myLatestMood }),
      setPartnerLatestMood: (partnerLatestMood) => set({ partnerLatestMood }),
      setMoodHistory: (moodHistory) => set({ moodHistory }),
      addMoodToHistory: (mood) => set((state) => ({
        moodHistory: [mood, ...state.moodHistory.filter(m => m.id !== mood.id)].slice(0, 100),
      })),

      // Reaction Actions
      setRecentReactions: (recentReactions) => set({ recentReactions }),
      addReaction: (reaction) => set((state) => ({
        recentReactions: [reaction, ...state.recentReactions].slice(0, 50),
        unreadReactionsCount: state.unreadReactionsCount + 1,
      })),
      incrementUnreadReactions: () => set((state) => ({
        unreadReactionsCount: state.unreadReactionsCount + 1,
      })),
      clearUnreadReactions: () => set({ unreadReactionsCount: 0 }),

      // Connection Actions
      setConnectionState: (connectionState) => set({ connectionState }),
      setIsOnline: (isOnline) => set({ isOnline }),

      // UI Actions
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),
      setInstallPromptAvailable: (installPromptAvailable, deferredPrompt) =>
        set({ installPromptAvailable, deferredPrompt }),

      // Widget Data
      updateWidgetData: (widgetData) => {
        // Salva no localStorage para o Service Worker / Capacitor ler
        if (typeof window !== 'undefined') {
          localStorage.setItem('moodlink_widget_data', JSON.stringify(widgetData));
        }
      },

      // Reset completo
      reset: () => set(initialState),
    }),
    {
      name: 'moodlink-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Persistir apenas o essencial
        user: state.user,
        couple: state.couple,
        partner: state.partner,
        myLatestMood: state.myLatestMood,
        partnerLatestMood: state.partnerLatestMood,
        theme: 'system', // será movido para store separado se necessário
      }),
      version: 1,
    }
  )
);

// ============================================
// HOOKS SELETIVOS PARA PERFORMANCE
// ============================================

export const useAuth = () => useAppStore(useShallow((state) => ({
  authState: state.authState,
  user: state.user,
  session: state.session,
  setAuthState: state.setAuthState,
  setUser: state.setUser,
  setSession: state.setSession,
  logout: state.logout,
})));

export const useCouple = () => useAppStore(useShallow((state) => ({
  couple: state.couple,
  partner: state.partner,
  setCouple: state.setCouple,
  setPartner: state.setPartner,
  clearCouple: state.clearCouple,
})));

export const useMood = () => useAppStore(useShallow((state) => ({
  myLatestMood: state.myLatestMood,
  partnerLatestMood: state.partnerLatestMood,
  moodHistory: state.moodHistory,
  setMyLatestMood: state.setMyLatestMood,
  setPartnerLatestMood: state.setPartnerLatestMood,
  setMoodHistory: state.setMoodHistory,
  addMoodToHistory: state.addMoodToHistory,
})));

export const useReactions = () => useAppStore(useShallow((state) => ({
  recentReactions: state.recentReactions,
  unreadReactionsCount: state.unreadReactionsCount,
  setRecentReactions: state.setRecentReactions,
  addReaction: state.addReaction,
  incrementUnreadReactions: state.incrementUnreadReactions,
  clearUnreadReactions: state.clearUnreadReactions,
})));

export const useConnection = () => useAppStore(useShallow((state) => ({
  connectionState: state.connectionState,
  isOnline: state.isOnline,
  setConnectionState: state.setConnectionState,
  setIsOnline: state.setIsOnline,
})));

export const useUI = () => useAppStore(useShallow((state) => ({
  isLoading: state.isLoading,
  error: state.error,
  installPromptAvailable: state.installPromptAvailable,
  deferredPrompt: state.deferredPrompt,
  setLoading: state.setLoading,
  setError: state.setError,
  setInstallPromptAvailable: state.setInstallPromptAvailable,
})));