// ============================================
// CARD "MEU PARCEIRO AGORA" - MOODLINK
// ============================================

import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageSquare, Image, Clock, Zap, WifiOff } from 'lucide-react';
import { cn, formatTimeAgo, formatFullDate } from '@/lib/utils';
import type { MoodStatus, Profile } from '@/lib/types';
import { REACTION_CONFIG } from '@/lib/types';

interface MoodCardProps {
  partner: Profile | null;
  mood: MoodStatus | null;
  onReact: (type: keyof typeof REACTION_CONFIG) => void;
  onViewHistory: () => void;
  className?: string;
  compact?: boolean;
}

export function MoodCard({
  partner,
  mood,
  onReact,
  onViewHistory,
  className,
  compact = false,
}: MoodCardProps) {
  if (!partner) {
    return <EmptyPartnerState compact={compact} className={className} />;
  }

  if (!mood) {
    return <NoMoodState partner={partner} compact={compact} className={className} />;
  }

  const timeAgo = formatTimeAgo(mood.created_at);
  const fullDate = formatFullDate(mood.created_at);

  const getMoodTypeIcon = () => {
    switch (mood.mood_type) {
      case 'drawing': return <Image size={16} className="text-warm-500" />;
      case 'text': return <MessageSquare size={16} className="text-primary-500" />;
      case 'mixed': return <Zap size={16} className="text-accent-500" />;
      default: return <Heart size={16} className="text-red-500" />;
    }
  };

  const getMoodTypeLabel = () => {
    switch (mood.mood_type) {
      case 'drawing': return 'Desenho';
      case 'text': return 'Mensagem';
      case 'mixed': return 'Misto';
      default: return 'Humor';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={cn(
        'relative card-glass p-5 overflow-hidden',
        compact && 'p-4',
        className
      )}
    >
      {/* Background decorativo */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 via-transparent to-accent-500/5" />
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-2xl -translate-x-1/2 translate-y-1/2" />

      {/* Header: Avatar + Nome + Tempo */}
      <div className="relative flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('avatar-xl flex-shrink-0', partner.avatar_color)}>
            {partner.avatar_emoji}
          </div>
          <div className="min-w-0">
            <motion.h2
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn('font-display font-bold truncate', compact ? 'text-lg' : 'text-xl')}
            >
              {partner.display_name}
            </motion.h2>
            <div className="flex items-center gap-1.5 mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 }}
                className="flex items-center gap-1"
              >
                <Clock size={14} />
                <span>Atualizado {timeAgo}</span>
              </motion.span>
              <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 }}
              >
                {getMoodTypeIcon()}
                {getMoodTypeLabel()}
              </motion.span>
            </div>
          </div>
        </div>

        {/* Botão de histórico */}
        <button
          onClick={onViewHistory}
          className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-700 transition-colors"
          aria-label="Ver histórico"
        >
          <Clock size={20} className="text-slate-500 dark:text-slate-400" />
        </button>
      </div>

      {/* Conteúdo do Humor */}
      <AnimatePresence mode="wait">
        <motion.div
          key={mood.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="relative"
        >
          {/* Emoji Principal */}
          <motion.div
            initial={{ scale: 0.5, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
            className={cn('inline-block mb-3', compact ? 'text-5xl' : 'text-7xl')}
            role="img"
            aria-label={mood.emoji}
          >
            {mood.emoji}
          </motion.div>

          {/* Mensagem de texto */}
          {mood.message && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3 }}
              className={cn(
                'font-medium leading-relaxed break-words',
                compact ? 'text-base' : 'text-lg'
              )}
            >
              "{mood.message}"
            </motion.p>
          )}

          {/* Desenho */}
          {mood.drawing_data && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.3 }}
              className="mt-3 rounded-xl overflow-hidden bg-white/50 dark:bg-slate-800/50"
            >
              <img
                src={mood.drawing_data}
                alt="Desenho do parceiro"
                className="w-full max-h-64 object-contain"
                loading="lazy"
              />
            </motion.div>
          )}

          {/* Thumbnail do desenho (fallback se não tem drawing_data completo) */}
          {mood.drawing_thumb && !mood.drawing_data && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.3 }}
              className="mt-3 rounded-xl overflow-hidden bg-white/50 dark:bg-slate-800/50"
            >
              <img
                src={mood.drawing_thumb}
                alt="Desenho do parceiro (miniatura)"
                className="w-full max-h-48 object-contain"
                loading="lazy"
              />
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Botões de Reação Rápida */}
      <div className="relative mt-5 pt-4 border-t border-white/30 dark:border-slate-700/30">
        <ReactionButtons
          onReact={onReact}
          compact={compact}
          disabled={false}
        />
      </div>

      {/* Tooltip com data completa no hover */}
      <div className="tooltip">
        {fullDate}
      </div>
    </motion.div>
  );
}

// ============================================
// ESTADO VAZIO - SEM PARCEIRO
// ============================================

function EmptyPartnerState({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn(
      'card-glass p-8 text-center',
      compact && 'p-6',
      className
    )}>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 mb-4"
      >
        <span className="text-4xl">💑</span>
      </motion.div>
      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="font-display font-bold text-lg mb-2"
      >
        Nenhum parceiro conectado
      </motion.h3>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-slate-500 dark:text-slate-400 text-sm"
      >
        Convide seu amor para compartilhar humores juntos!
      </motion.p>
    </div>
  );
}

// ============================================
// ESTADO VAZIO - PARCEIRO SEM HUMOR
// ============================================

function NoMoodState({ partner, compact, className }: { partner: Profile; compact?: boolean; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('card-glass p-6 text-center', compact && 'p-4', className)}
    >
      <div className={cn('avatar-xl mx-auto mb-4', partner.avatar_color)}>
        {partner.avatar_emoji}
      </div>
      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="font-display font-bold text-lg mb-1"
      >
        {partner.display_name} ainda não compartilhou
      </motion.h3>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-slate-500 dark:text-slate-400 text-sm mb-4"
      >
        Seja o primeiro a enviar um carinho!
      </motion.p>
      <div className="flex justify-center gap-2">
        {['heart', 'hug', 'wave'].map((type) => (
          <button
            key={type}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors"
            aria-label={REACTION_CONFIG[type as keyof typeof REACTION_CONFIG].label}
          >
            <span className="text-xl">{REACTION_CONFIG[type as keyof typeof REACTION_CONFIG].emoji}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ============================================
// BOTÕES DE REAÇÃO RÁPIDA
// ============================================

interface ReactionButtonsProps {
  onReact: (type: keyof typeof REACTION_CONFIG) => void;
  compact?: boolean;
  disabled?: boolean;
  showLabels?: boolean;
}

export function ReactionButtons({
  onReact,
  compact = false,
  disabled = false,
  showLabels = false,
}: ReactionButtonsProps) {
  const reactions = Object.entries(REACTION_CONFIG) as [keyof typeof REACTION_CONFIG, typeof REACTION_CONFIG[keyof typeof REACTION_CONFIG]][];

  return (
    <div
      className={cn(
        'flex items-center justify-center gap-2',
        compact && 'gap-1'
      )}
      role="group"
      aria-label="Reações rápidas"
    >
      {reactions.map(([type, config]) => (
        <motion.button
          key={type}
          onClick={() => !disabled && onReact(type)}
          disabled={disabled}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.3 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          className={cn(
            'relative flex flex-col items-center gap-1 p-2 rounded-2xl',
            'transition-all',
            'bg-white/50 dark:bg-slate-800/50',
            'hover:bg-white dark:hover:bg-slate-700',
            'active:scale-95',
            disabled && 'opacity-50 cursor-not-allowed',
            compact ? 'px-3 py-1.5' : 'px-4 py-2',
          )}
          aria-label={config.label}
        >
          <span
            className={cn(
              'text-2xl filter drop-shadow-sm',
              compact && 'text-xl'
            )}
            role="img"
            aria-label={config.emoji}
          >
            {config.emoji}
          </span>
          {showLabels && !compact && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {config.label}
            </span>
          )}
        </motion.button>
      ))}
    </div>
  );
}