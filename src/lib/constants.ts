// ============================================
// CONSTANTES E CONFIGURAÇÕES - MOODLINK
// ============================================

// Configuração do Supabase (preencher via .env)
export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || '',
  anonKey:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    '',
};

// Configuração do Web Push (VAPID)
export const PUSH_CONFIG = {
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY || '',
  subject: 'mailto:contato@moodlink.app',
};

// Configuração do App
export const APP_CONFIG = {
  name: 'MoodLink',
  shortName: 'MoodLink',
  description: 'Compartilhe seu humor com quem você ama em tempo real',
  version: '1.0.0',
  author: 'MoodLink Team',
  url: 'https://moodlink.app',
  repository: 'https://github.com/moodlink/moodlink',
  supportEmail: 'contato@moodlink.app',
};

// Limites e Validações
export const LIMITS = {
  maxMessageLength: 100,
  maxDrawingSizeKB: 500,
  maxDrawingDimensions: 1024,
  inviteCodeLength: 6,
  inviteCodeExpiryDays: 7,
  moodHistoryDays: 90,
  maxReactionsPerMinute: 10,
  pushNotificationCooldownMs: 30000, // 30 segundos
} as const;

// Cores do tema
export const THEME_COLORS = {
  light: {
    primary: '#6366f1',
    primaryHover: '#4f46e5',
    background: '#fafafa',
    surface: '#ffffff',
    surfaceHover: '#f8fafc',
    border: '#e2e8f0',
    text: '#0f172a',
    textMuted: '#64748b',
  },
  dark: {
    primary: '#818cf8',
    primaryHover: '#6366f1',
    background: '#0f172a',
    surface: '#1e293b',
    surfaceHover: '#334155',
    border: '#334155',
    text: '#f8fafc',
    textMuted: '#94a3b8',
  },
} as const;

// Gradientes para avatares
export const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
  'linear-gradient(135deg, #ec4899 0%, #f97316 100%)',
  'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
  'linear-gradient(135deg, #22c55e 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
  'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
  'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #f43f5e 0%, #a855f7 100%)',
] as const;

// Emojis de reação
export const REACTION_EMOJIS = {
  heart: '❤️',
  hug: '🫂',
  kiss: '😘',
  wave: '👋',
  thinking: '🤔',
} as const;

export const REACTION_LABELS = {
  heart: 'Amor',
  hug: 'Abraço',
  kiss: 'Beijo',
  wave: 'Oi',
  thinking: 'Pensando',
} as const;

// Categorias de humor
export const MOOD_CATEGORIES = {
  positive: { label: 'Positivos', color: 'text-emerald-600', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  neutral: { label: 'Neutros', color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  negative: { label: 'Negativos', color: 'text-rose-600', bg: 'bg-rose-100 dark:bg-rose-900/30' },
  special: { label: 'Atividades', color: 'text-primary-600', bg: 'bg-primary-100 dark:bg-primary-900/30' },
} as const;

// Tamanhos de pincel do canvas
export const BRUSH_SIZES = [2, 4, 6, 8, 12, 16, 24] as const;

// Cores do canvas
export const CANVAS_COLORS = [
  { id: 'black', hex: '#1e293b', name: 'Preto' },
  { id: 'white', hex: '#ffffff', name: 'Branco' },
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
  { id: 'brown', hex: '#a16207', name: 'Marrom' },
  { id: 'gray', hex: '#64748b', name: 'Cinza' },
] as const;

// Rotas do app
export const ROUTES = {
  home: '/',
  auth: '/auth',
  status: '/status',
  pairing: '/pairing',
  settings: '/settings',
  profile: '/profile',
  widgetPreview: '/widget-preview',
} as const;

// Chaves do localStorage
export const STORAGE_KEYS = {
  theme: 'moodlink_theme',
  installPromptDismissed: 'moodlink_install_dismissed',
  lastSeenMoodId: 'moodlink_last_mood_id',
  onboardingComplete: 'moodlink_onboarding',
  widgetData: 'moodlink_widget_data',
  pushSubscription: 'moodlink_push_subscription',
  offlineQueue: 'moodlink_offline_queue',
} as const;

// Chaves do IndexedDB (para drawings offline)
export const IDB_CONFIG = {
  dbName: 'MoodLinkDB',
  version: 1,
  stores: {
    drawings: 'drawings',
    moodQueue: 'mood_queue',
    reactionsQueue: 'reactions_queue',
  },
} as const;

// Eventos customizados
export const CUSTOM_EVENTS = {
  moodUpdated: 'moodlink:mood-updated',
  partnerMoodUpdated: 'moodlink:partner-mood-updated',
  reactionReceived: 'moodlink:reaction-received',
  pairingCompleted: 'moodlink:pairing-completed',
  connectionChanged: 'moodlink:connection-changed',
  themeChanged: 'moodlink:theme-changed',
  installPrompt: 'moodlink:install-prompt',
  pushReceived: 'moodlink:push-received',
} as const;

// Query Keys para React Query / SWR (se usado)
export const QUERY_KEYS = {
  profile: ['profile'],
  couple: ['couple'],
  partnerProfile: ['partner-profile'],
  moodStatus: ['mood-status'],
  latestMood: ['latest-mood'],
  moodHistory: ['mood-history'],
  reactions: ['reactions'],
  pushSubscription: ['push-subscription'],
} as const;

// Configuração de animações
export const ANIMATION_DURATION = {
  fast: 150,
  normal: 250,
  slow: 350,
  pageTransition: 300,
} as const;

// Breakpoints (devem coincidir com tailwind.config.js)
export const BREAKPOINTS = {
  xs: 375,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

// Z-index layers
export const Z_INDEX = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  fixed: 300,
  modalBackdrop: 400,
  modal: 500,
  popover: 600,
  tooltip: 700,
  toast: 800,
  installBanner: 900,
} as const;