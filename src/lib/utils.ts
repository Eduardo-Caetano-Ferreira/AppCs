// ============================================
// UTILITÁRIOS - MOODLINK
// ============================================

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, format, isToday, isYesterday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { MOOD_EMOJIS, type MoodEmoji } from './types';

// ============================================
// CLASSNAMES
// ============================================

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ============================================
// FORMATAÇÃO DE TEMPO
// ============================================

export function formatTimeAgo(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
  } catch {
    return 'agora mesmo';
  }
}

export function formatFullDate(dateString: string): string {
  try {
    const date = parseISO(dateString);
    if (isToday(date)) {
      return `Hoje às ${format(date, 'HH:mm', { locale: ptBR })}`;
    }
    if (isYesterday(date)) {
      return `Ontem às ${format(date, 'HH:mm', { locale: ptBR })}`;
    }
    return format(date, "dd 'de' MMMM 'às' HH:mm", { locale: ptBR });
  } catch {
    return 'Data inválida';
  }
}

export function formatShortTime(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, 'HH:mm', { locale: ptBR });
  } catch {
    return '--:--';
  }
}

// ============================================
// EMOJIS E HUMORES
// ============================================

export function getMoodEmojiById(id: string): MoodEmoji | undefined {
  return MOOD_EMOJIS.find((m: MoodEmoji) => m.id === id);
}

export function getMoodEmojiByChar(emoji: string): MoodEmoji | undefined {
  return MOOD_EMOJIS.find((m: MoodEmoji) => m.emoji === emoji);
}

export function getRandomMoodEmoji(category?: MoodEmoji['category']): MoodEmoji {
  const pool = category ? MOOD_EMOJIS.filter(m => m.category === category) : MOOD_EMOJIS;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ============================================
// AVATAR GRADIENTS
// ============================================

export const AVATAR_GRADIENTS = [
  'avatar-gradient-1',
  'avatar-gradient-2',
  'avatar-gradient-3',
  'avatar-gradient-4',
  'avatar-gradient-5',
  'avatar-gradient-6',
] as const;

export function getRandomAvatarGradient(): string {
  return AVATAR_GRADIENTS[Math.floor(Math.random() * AVATAR_GRADIENTS.length)];
}

export function getAvatarGradientFromId(userId: string): string {
  // Determinístico baseado no ID
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

// ============================================
// VALIDAÇÃO
// ============================================

export function validateInviteCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}

export function validateMessage(message: string, maxLength = 100): { valid: boolean; error?: string } {
  if (message.length > maxLength) {
    return { valid: false, error: `Mensagem muito longa (máx. ${maxLength} caracteres)` };
  }
  return { valid: true };
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ============================================
// BASE64 / IMAGEM
// ============================================

export function dataUrlToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function resizeImage(
  dataUrl: string,
  maxWidth: number,
  maxHeight: number,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let { width, height } = img;

      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png', quality));
    };
    img.src = dataUrl;
  });
}

export function createThumbnail(dataUrl: string, size = 64): Promise<string> {
  return resizeImage(dataUrl, size, size, 0.6);
}

// ============================================
// STORAGE / PERSISTÊNCIA LOCAL
// ============================================

const STORAGE_KEYS = {
  THEME: 'moodlink_theme',
  INSTALL_PROMPT_DISMISSED: 'moodlink_install_dismissed',
  LAST_SEEN_MOOD_ID: 'moodlink_last_mood_id',
  ONBOARDING_COMPLETE: 'moodlink_onboarding',
  WIDGET_DATA: 'moodlink_widget_data',
} as const;

export function getStoredTheme(): 'light' | 'dark' | 'system' | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.THEME) as 'light' | 'dark' | 'system' | null;
}

export function setStoredTheme(theme: 'light' | 'dark' | 'system'): void {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

export function getInstallPromptDismissed(): boolean {
  return localStorage.getItem(STORAGE_KEYS.INSTALL_PROMPT_DISMISSED) === 'true';
}

export function setInstallPromptDismissed(): void {
  localStorage.setItem(STORAGE_KEYS.INSTALL_PROMPT_DISMISSED, 'true');
}

export function getLastSeenMoodId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.LAST_SEEN_MOOD_ID);
}

export function setLastSeenMoodId(id: string): void {
  localStorage.setItem(STORAGE_KEYS.LAST_SEEN_MOOD_ID, id);
}

export function getOnboardingComplete(): boolean {
  return localStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE) === 'true';
}

export function setOnboardingComplete(): void {
  localStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
}

// Dados para Widget (SharedPreferences / App Groups)
export function getWidgetData(): string | null {
  return localStorage.getItem(STORAGE_KEYS.WIDGET_DATA);
}

export function setWidgetData(data: string): void {
  localStorage.setItem(STORAGE_KEYS.WIDGET_DATA, data);
}

// ============================================
// DISPOSITIVO E PWA
// ============================================

export function isIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
}

export function isAndroid(): boolean {
  return /Android/.test(navigator.userAgent);
}

export function isPWA(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches ||
         (window.navigator as any).standalone === true;
}

export function isOnline(): boolean {
  return navigator.onLine;
}

export function getDeviceInfo() {
  return {
    isIOS: isIOS(),
    isAndroid: isAndroid(),
    isPWA: isPWA(),
    isOnline: isOnline(),
    userAgent: navigator.userAgent,
    screenWidth: screen.width,
    screenHeight: screen.height,
    pixelRatio: window.devicePixelRatio,
  };
}

// ============================================
// VIBRAÇÃO E HAPTICS
// ============================================

export function vibrate(pattern: number | number[] = [10, 50, 10]): void {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

export function hapticLight(): void {
  vibrate(10);
}

export function hapticMedium(): void {
  vibrate([10, 30, 10]);
}

export function hapticHeavy(): void {
  vibrate([10, 50, 10, 50, 10]);
}

export function hapticSuccess(): void {
  vibrate([10, 50, 10]);
}

export function hapticError(): void {
  vibrate([50, 50, 50]);
}

// ============================================
// COPY TO CLIPBOARD
// ============================================

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback para navegadores antigos
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  }
}

// ============================================
// SHARE API
// ============================================

export async function shareContent(data: ShareData): Promise<boolean> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

// ============================================
// DEBOUNCE / THROTTLE
// ============================================

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// ============================================
// ID GENERATION
// ============================================

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function generateInviteCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ============================================
// ERROR HANDLING
// ============================================

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }
  return 'Ocorreu um erro inesperado';
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError && error.message.includes('network')) return true;
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as any).code;
    return ['NETWORK_ERROR', 'CONNECTION_REFUSED', 'TIMEOUT'].includes(code);
  }
  return false;
}

// ============================================
// FORMATTERS PARA WIDGET
// ============================================

export function formatWidgetTimeAgo(dateString: string): string {
  const date = parseISO(dateString);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'agora';
  if (diffMins < 60) return `${diffMins}min`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return format(date, 'dd/MM', { locale: ptBR });
}