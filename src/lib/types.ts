// ============================================
// TIPOS TYPESCRIPT - MOODLINK
// ============================================

// Perfil do usuário (extends Supabase auth.users)
export interface Profile {
  id: string;
  display_name: string;
  avatar_emoji: string;
  avatar_color: string; // classe do gradiente: 'avatar-gradient-1' etc
  created_at: string;
  updated_at: string;
  push_enabled: boolean;
  push_token?: string | null;
  email?: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
}

// Casal/Vínculo
export interface Couple {
  id: string;
  user_a_id: string;
  user_b_id: string | null;
  invite_code: string;
  invite_code_expires_at: string | null;
  status: 'pending' | 'active' | 'archived';
  paired_at: string | null;
  created_at: string;
  updated_at: string;
  // Relações populadas
  user_a?: Profile;
  user_b?: Profile;
}

// Status de humor (entrada no histórico)
export interface MoodStatus {
  id: string;
  user_id: string;
  couple_id: string;
  emoji: string;
  message: string | null;
  drawing_data: string | null; // base64 PNG
  drawing_thumb: string | null; // base64 thumbnail
  mood_type: 'emoji' | 'text' | 'drawing' | 'mixed';
  created_at: string;
  sequence: number;
  // Relações populadas
  user?: Profile;
}

// Reação rápida
export interface Reaction {
  id: string;
  couple_id: string;
  from_user_id: string;
  to_user_id: string;
  reaction_type: ReactionType;
  created_at: string;
  from_user?: Profile;
  to_user?: Profile;
}

export type ReactionType = 'heart' | 'hug' | 'kiss' | 'wave' | 'thinking';

export const REACTION_CONFIG: Record<ReactionType, { emoji: string; label: string; color: string }> = {
  heart: { emoji: '❤️', label: 'Amor', color: 'text-red-500' },
  hug: { emoji: '🫂', label: 'Abraço', color: 'text-warm-500' },
  kiss: { emoji: '😘', label: 'Beijo', color: 'text-pink-500' },
  wave: { emoji: '👋', label: 'Oi', color: 'text-primary-500' },
  thinking: { emoji: '🤔', label: 'Pensando', color: 'text-amber-500' },
};

// Emojis de humor pré-definidos
export interface MoodEmoji {
  id: string;
  emoji: string;
  label: string;
  category: 'positive' | 'neutral' | 'negative' | 'special';
  color: string; // cor de fundo do card
}

export const MOOD_EMOJIS: MoodEmoji[] = [
  // Positivos
  { id: 'happy', emoji: '😊', label: 'Feliz', category: 'positive', color: 'bg-gradient-to-br from-yellow-400 to-orange-400' },
  { id: 'love', emoji: '🥰', label: 'Apaixonado', category: 'positive', color: 'bg-gradient-to-br from-pink-400 to-rose-400' },
  { id: 'excited', emoji: '🤩', label: 'Empolgado', category: 'positive', color: 'bg-gradient-to-br from-purple-400 to-pink-400' },
  { id: 'grateful', emoji: '🙏', label: 'Grato', category: 'positive', color: 'bg-gradient-to-br from-emerald-400 to-teal-400' },
  { id: 'proud', emoji: '😌', label: 'Orgulhoso', category: 'positive', color: 'bg-gradient-to-br from-blue-400 to-cyan-400' },
  { id: 'peaceful', emoji: '🧘', label: 'Em paz', category: 'positive', color: 'bg-gradient-to-br from-violet-400 to-indigo-400' },

  // Neutros
  { id: 'neutral', emoji: '😐', label: 'Normal', category: 'neutral', color: 'bg-gradient-to-br from-slate-400 to-gray-400' },
  { id: 'thinking', emoji: '🤔', label: 'Pensativo', category: 'neutral', color: 'bg-gradient-to-br from-amber-400 to-yellow-400' },
  { id: 'curious', emoji: '🧐', label: 'Curioso', category: 'neutral', color: 'bg-gradient-to-br from-indigo-400 to-blue-400' },
  { id: 'busy', emoji: '🏃', label: 'Ocupado', category: 'neutral', color: 'bg-gradient-to-br from-orange-400 to-red-400' },

  // Negativos
  { id: 'tired', emoji: '😴', label: 'Cansado', category: 'negative', color: 'bg-gradient-to-br from-blue-500 to-indigo-600' },
  { id: 'stressed', emoji: '😰', label: 'Estressado', category: 'negative', color: 'bg-gradient-to-br from-red-500 to-rose-500' },
  { id: 'sad', emoji: '😢', label: 'Triste', category: 'negative', color: 'bg-gradient-to-br from-slate-500 to-blue-600' },
  { id: 'anxious', emoji: '😟', label: 'Ansioso', category: 'negative', color: 'bg-gradient-to-br from-orange-500 to-amber-600' },
  { id: 'sick', emoji: '🤒', label: 'Doente', category: 'negative', color: 'bg-gradient-to-br from-green-500 to-emerald-600' },
  { id: 'angry', emoji: '😠', label: 'Irritado', category: 'negative', color: 'bg-gradient-to-br from-red-600 to-rose-600' },
  { id: 'lonely', emoji: '🥺', label: 'Com saudade', category: 'negative', color: 'bg-gradient-to-br from-purple-500 to-pink-600' },
  { id: 'hungry', emoji: '🍔', label: 'Com fome', category: 'negative', color: 'bg-gradient-to-br from-amber-500 to-orange-500' },

  // Especiais
  { id: 'sleepy', emoji: '🌙', label: 'Sono', category: 'special', color: 'bg-gradient-to-br from-indigo-600 to-purple-700' },
  { id: 'working', emoji: '💻', label: 'Trabalhando', category: 'special', color: 'bg-gradient-to-br from-slate-600 to-blue-600' },
  { id: 'gaming', emoji: '🎮', label: 'Jogando', category: 'special', color: 'bg-gradient-to-br from-violet-500 to-fuchsia-500' },
  { id: 'reading', emoji: '📚', label: 'Lendo', category: 'special', color: 'bg-gradient-to-br from-amber-600 to-orange-600' },
  { id: 'music', emoji: '🎵', label: 'Música', category: 'special', color: 'bg-gradient-to-br from-pink-500 to-rose-500' },
  { id: 'exercise', emoji: '🏋️', label: 'Exercitando', category: 'special', color: 'bg-gradient-to-br from-emerald-500 to-teal-500' },
];

// Cores para pincel do canvas
export const CANVAS_COLORS = [
  { id: 'black', hex: '#1e293b', name: 'Preto' },
  { id: 'red', hex: '#ef4444', name: 'Vermelho' },
  { id: 'orange', hex: '#f97316', name: 'Laranja' },
  { id: 'yellow', hex: '#eab308', name: 'Amarelo' },
  { id: 'green', hex: '#22c55e', name: 'Verde' },
  { id: 'teal', hex: '#14b8a6', name: 'Teal' },
  { id: 'blue', hex: '#3b82f6', name: 'Azul' },
  { id: 'indigo', hex: '#6366f1', name: 'Índigo' },
  { id: 'purple', hex: '#a855f7', name: 'Roxo' },
  { id: 'pink', hex: '#ec4899', name: 'Rosa' },
  { id: 'rose', hex: '#f43f5e', name: 'Rosa escuro' },
  { id: 'white', hex: '#ffffff', name: 'Branco (borracha)' },
];

export const CANVAS_BRUSH_SIZES = [2, 4, 6, 8, 12, 16, 24];

// Tipos para formulários
export interface MoodFormData {
  emoji: string;
  message: string;
  drawingData: string | null;
}

export interface PairingFormData {
  inviteCode: string;
}

export interface AuthFormData {
  email: string;
}

// Configuração do App
export interface AppConfig {
  maxMessageLength: number;
  maxDrawingSize: number; // bytes
  inviteCodeLength: number;
  inviteCodeExpiryDays: number;
  realtimeEnabled: boolean;
  pushEnabled: boolean;
}

export const APP_CONFIG: AppConfig = {
  maxMessageLength: 100,
  maxDrawingSize: 500 * 1024, // 500KB
  inviteCodeLength: 6,
  inviteCodeExpiryDays: 7,
  realtimeEnabled: true,
  pushEnabled: true,
};

// Tipos para Widget (dados compartilhados)
export interface WidgetData {
  partnerName: string;
  partnerEmoji: string;
  partnerAvatarColor: string;
  emoji: string;
  message: string | null;
  drawingThumb: string | null;
  moodType: MoodStatus['mood_type'];
  updatedAt: string;
  timeAgo: string;
}

// Tipos para Push Notification
export interface PushPayload {
  title: string;
  body: string;
  icon: string;
  badge: string;
  data: {
    type: 'mood_update' | 'reaction' | 'pairing';
    coupleId: string;
    fromUserId: string;
    moodId?: string;
    reactionType?: ReactionType;
  };
  actions: Array<{ action: string; title: string; icon: string }>;
  requireInteraction: boolean;
  silent: boolean;
}

// Estados da UI
export type AuthState = 'loading' | 'unauthenticated' | 'authenticated' | 'pairing' | 'paired';
export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';
export type InstallState = 'available' | 'installed' | 'dismissed' | 'unsupported';