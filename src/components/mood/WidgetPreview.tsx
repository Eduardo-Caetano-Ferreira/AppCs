// ============================================
// PRÉ-VISUALIZAÇÃO DO WIDGET - MOODLINK
// ============================================

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Smartphone, Monitor, Layout, Copy, Check, ExternalLink } from 'lucide-react';
import { cn, formatWidgetTimeAgo } from '@/lib/utils';
import type { WidgetData, Profile } from '@/lib/types';
import { REACTION_CONFIG } from '@/lib/types';

interface WidgetPreviewProps {
  partner: Profile | null;
  mood: WidgetData | null;
  size?: 'small' | 'medium' | 'large';
  interactive?: boolean;
  className?: string;
}

// Tamanhos de widget simulados
const WIDGET_SIZES = {
  small: { width: 160, height: 160, fontScale: 0.8 },   // iOS Small / Android 2x2
  medium: { width: 320, height: 180, fontScale: 1 },     // iOS Medium / Android 4x2
  large: { width: 360, height: 360, fontScale: 1.2 },    // iOS Large / Android 4x4
};

export function WidgetPreview({
  partner,
  mood,
  size = 'medium',
  interactive = true,
  className,
}: WidgetPreviewProps) {
  const dimensions = WIDGET_SIZES[size];
  const fontScale = dimensions.fontScale;

  if (!partner || !mood) {
    return <EmptyWidgetPreview partner={partner} size={size} className={className} />;
  }

  const timeAgo = formatWidgetTimeAgo(mood.updatedAt);

  return (
    <div className={cn('relative', className)}>
      {/* Selector de tamanho */}
      {interactive && (
        <WidgetSizeSelector currentSize={size} dimensions={dimensions} />
      )}

      {/* Container do Widget */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative"
      >
        {/* iOS Style Widget */}
        <div className="relative inline-block">
          <WidgetFrame
            partner={partner}
            mood={mood}
            timeAgo={timeAgo}
            dimensions={dimensions}
            fontScale={fontScale}
            style="ios"
          />

          {/* Android Style Widget (toggle) */}
          <WidgetFrame
            partner={partner}
            mood={mood}
            timeAgo={timeAgo}
            dimensions={dimensions}
            fontScale={fontScale}
            style="android"
            className="hidden md:inline-block ml-4"
          />
        </div>

        {/* Info bar */}
        {interactive && (
          <WidgetInfoBar
            partner={partner}
            mood={mood}
            dimensions={dimensions}
          />
        )}
      </motion.div>
    </div>
  );
}

// ============================================
// FRAME DO WIDGET (iOS / Android)
// ============================================

interface WidgetFrameProps {
  partner: Profile;
  mood: WidgetData;
  timeAgo: string;
  dimensions: { width: number; height: number };
  fontScale: number;
  style: 'ios' | 'android';
  className?: string;
}

function WidgetFrame({
  partner,
  mood,
  timeAgo,
  dimensions,
  fontScale,
  style,
  className,
}: WidgetFrameProps) {
  const isDark = false; // Widgets usam aparência do sistema

  const bgStyle = style === 'ios'
    ? 'bg-white dark:bg-slate-900'
    : 'bg-white dark:bg-slate-900';

  const borderRadius = style === 'ios' ? 'rounded-2xl' : 'rounded-xl';
  const shadow = style === 'ios' ? 'shadow-soft-lg' : 'shadow-soft';

  return (
    <div
      className={cn(
        'relative inline-block',
        bgStyle,
        borderRadius,
        shadow,
        'border border-slate-200/50 dark:border-slate-700/50',
        'overflow-hidden',
        className
      )}
      style={{
        width: dimensions.width,
        height: dimensions.height,
      }}
      role="img"
      aria-label={`Widget ${style} preview`}
    >
      {/* Fundo decorativo sutil */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-accent-500/5" />

      {/* Conteúdo */}
      <div className="relative h-full p-4 flex flex-col justify-between">
        {/* Header: Avatar + Nome + Tempo */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className={cn('avatar-md flex-shrink-0', partner.avatar_color)}>
              {partner.avatar_emoji}
            </div>
            <div className="min-w-0">
              <p className={cn('font-display font-bold truncate text-slate-900 dark:text-slate-100', `text-[${0.875 * fontScale}rem]`)}>
                {partner.display_name}
              </p>
              <p className={cn('text-slate-500 dark:text-slate-400 truncate', `text-[${0.7 * fontScale}rem]`)}>
                {timeAgo}
              </p>
            </div>
          </div>

          {/* Indicador de tipo */}
          <div className={cn('px-2 py-0.5 rounded-full text-xs font-medium', `text-[${0.65 * fontScale}rem]`)}>
            {mood.moodType === 'drawing' && '🎨 Desenho'}
            {mood.moodType === 'text' && '💬 Mensagem'}
            {mood.moodType === 'mixed' && '✨ Misto'}
            {mood.moodType === 'emoji' && '😊 Humor'}
          </div>
        </div>

        {/* Centro: Emoji Grande + Mensagem/Desenho */}
        <div className="flex flex-col items-center justify-center flex-1 my-2">
          {/* Emoji Principal */}
          <motion.span
            initial={{ scale: 0.5, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className={cn('inline-block mb-1', `text-[${3.5 * fontScale}rem]`)}
          >
            {mood.emoji}
          </motion.span>

          {/* Mensagem */}
          {mood.message && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'text-center font-medium text-slate-900 dark:text-slate-100 px-2',
                'line-clamp-2',
                `text-[${0.875 * fontScale}rem]`
              )}
            >
              "{mood.message}"
            </motion.p>
          )}

          {/* Thumbnail do desenho */}
          {mood.drawingThumb && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-lg overflow-hidden bg-white/50 dark:bg-slate-800/50 max-w-full"
            >
              <img
                src={mood.drawingThumb}
                alt="Desenho"
                className="w-full max-h-32 object-cover"
              />
            </motion.div>
          )}
        </div>

        {/* Footer: App branding */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
          <span className={cn('font-medium text-slate-500 dark:text-slate-400', `text-[${0.65 * fontScale}rem]`)}>
            MoodLink
          </span>
          <span className={cn('text-slate-400 dark:text-slate-500', `text-[${0.6 * fontScale}rem]`)}>
            {style.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// SELETOR DE TAMANHO
// ============================================

interface WidgetSizeSelectorProps {
  currentSize: 'small' | 'medium' | 'large';
  dimensions: { width: number; height: number };
}

function WidgetSizeSelector({ currentSize, dimensions }: WidgetSizeSelectorProps) {
  const sizes: ('small' | 'medium' | 'large')[] = ['small', 'medium', 'large'];
  const labels = { small: 'Pequeno (2x2)', medium: 'Médio (4x2)', large: 'Grande (4x4)' };

  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Tamanho:</span>
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
        {sizes.map((size) => (
          <button
            key={size}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
              currentSize === size
                ? 'bg-white dark:bg-slate-700 shadow-soft text-primary-600 dark:text-primary-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            )}
            onClick={() => {}}
            // onClick seria controlado pelo parent via state
          >
            {labels[size]}
          </button>
        ))}
      </div>
      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
        {dimensions.width}×{dimensions.height}px
      </span>
    </div>
  );
}

// ============================================
// BARRA DE INFO DO WIDGET
// ============================================

interface WidgetInfoBarProps {
  partner: Profile;
  mood: WidgetData;
  dimensions: { width: number; height: number };
}

function WidgetInfoBar({ partner, mood, dimensions }: WidgetInfoBarProps) {
  const [copied] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/50 dark:border-slate-700/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
            📱
          </div>
          <div className="min-w-0">
            <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
              Widget na Tela de Início/Bloqueio
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {dimensions.width}×{dimensions.height}px • Atualiza em tempo real
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="btn-icon"
            aria-label="Copiar dados do widget"
          >
            {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
          </button>
          <button className="btn-icon">
            <ExternalLink size={18} />
          </button>
        </div>
      </div>

      {/* JSON dos dados (para desenvolvedores) */}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
          Ver dados JSON (para desenvolvedores)
        </summary>
        <pre className="mt-2 p-3 bg-slate-900 dark:bg-slate-950 rounded-xl text-xs text-green-300 overflow-x-auto max-h-40">
          {JSON.stringify({
            partnerName: partner.display_name,
            partnerEmoji: partner.avatar_emoji,
            partnerAvatarColor: partner.avatar_color,
            emoji: mood.emoji,
            message: mood.message,
            drawingThumb: mood.drawingThumb ? '[base64]' : null,
            moodType: mood.moodType,
            updatedAt: mood.updatedAt,
            timeAgo: mood.timeAgo,
          }, null, 2)}
        </pre>
      </details>
    </motion.div>
  );
}

// ============================================
// WIDGET VAZIO
// ============================================

function EmptyWidgetPreview({ partner, size, className }: { partner: Profile | null; size: 'small' | 'medium' | 'large'; className?: string }) {
  const dimensions = WIDGET_SIZES[size];

  return (
    <div className={cn('text-center py-8', className)}>
      <div className={cn(
        'inline-block rounded-2xl border border-slate-200/50 dark:border-slate-700/50',
        'bg-white dark:bg-slate-900 shadow-soft'
      )} style={{ width: dimensions.width, height: dimensions.height }}>
        <div className="h-full flex flex-col items-center justify-center p-4 text-slate-500 dark:text-slate-400">
          <span className="text-4xl mb-2">{partner?.avatar_emoji || '💑'}</span>
          <p className="font-medium">{partner?.display_name || 'Parceiro'}</p>
          <p className="text-sm mt-1">Aguardando primeiro humor...</p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// WIDGET PREVIEW COMPACTO (para uso em cards)
// ============================================

interface CompactWidgetPreviewProps {
  partner: Profile | null;
  mood: WidgetData | null;
  className?: string;
}

export function CompactWidgetPreview({ partner, mood, className }: CompactWidgetPreviewProps) {
  if (!partner || !mood) return null;

  return (
    <div className={cn('relative rounded-xl overflow-hidden bg-white/50 dark:bg-slate-800/50 p-3', className)}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={cn('avatar-sm', partner.avatar_color)}>
            {partner.avatar_emoji}
          </div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {partner.display_name}
          </span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {mood.timeAgo}
        </span>
      </div>

      <div className="flex items-center justify-center gap-3">
        <span className="text-3xl">{mood.emoji}</span>
        {mood.message && (
          <span className="text-sm text-slate-600 dark:text-slate-400 line-clamp-1 max-w-[120px]">
            "{mood.message}"
          </span>
        )}
        {mood.drawingThumb && (
          <img src={mood.drawingThumb} alt="Desenho" className="w-12 h-12 rounded-lg object-cover" />
        )}
      </div>
    </div>
  );
}