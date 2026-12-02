// ============================================
// SELETOR DE HUMOR (EMOJI PICKER) - MOODLINK
// ============================================

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smile, Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MOOD_EMOJIS, type MoodEmoji } from '@/lib/types';

interface MoodSelectorProps {
  selectedEmoji: string;
  onSelect: (emoji: string) => void;
  className?: string;
  showCategories?: boolean;
  maxVisible?: number;
}

export function MoodSelector({
  selectedEmoji,
  onSelect,
  className,
  showCategories = true,
  maxVisible = 24,
}: MoodSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<MoodEmoji['category'] | 'all'>('all');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  // Filtrar emojis
  const filteredEmojis = MOOD_EMOJIS.filter((emoji) => {
    const matchesCategory = activeCategory === 'all' || emoji.category === activeCategory;
    const matchesSearch = !searchQuery ||
      emoji.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emoji.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const displayedEmojis = filteredEmojis.slice(0, maxVisible);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (triggerRef.current?.contains(e.target as Node)) return;
      if (portalRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
      setSearchQuery('');
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Fechar com Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const handleSelect = useCallback((emoji: string) => {
    onSelect(emoji);
    setIsOpen(false);
    setSearchQuery('');
  }, [onSelect]);

  const categories: { value: MoodEmoji['category'] | 'all'; label: string; icon: string }[] = [
    { value: 'all', label: 'Todos', icon: '✨' },
    { value: 'positive', label: 'Positivos', icon: '😊' },
    { value: 'neutral', label: 'Neutros', icon: '😐' },
    { value: 'negative', label: 'Negativos', icon: '😔' },
    { value: 'special', label: 'Atividades', icon: '🎮' },
  ];

  return (
    <div className={cn('relative', className)}>
      {/* Botão trigger */}
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'relative w-14 h-14 rounded-2xl border-2 transition-all',
          'hover:scale-105 active:scale-95',
          'bg-white dark:bg-slate-800',
          selectedEmoji
            ? 'border-transparent shadow-soft'
            : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700'
        )}
        aria-label="Selecionar humor"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="text-4xl" role="img" aria-label={selectedEmoji || 'Nenhum humor selecionado'}>
          {selectedEmoji || '😐'}
        </span>
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: 180 }}
              exit={{ rotate: 0 }}
              className="absolute -top-1 right-1 text-xs text-slate-400"
            >
              <ChevronUp size={12} />
            </motion.div>
          )}
          {!isOpen && (
            <motion.div
              initial={{ rotate: 180 }}
              animate={{ rotate: 0 }}
              className="absolute -top-1 right-1 text-xs text-slate-400"
            >
              <ChevronDown size={12} />
            </motion.div>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={portalRef}
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute bottom-full left-0 mb-2 w-72 max-h-96 bg-white dark:bg-slate-900 rounded-2xl shadow-soft-lg border border-slate-200/50 dark:border-slate-700/50 overflow-hidden z-50"
            role="listbox"
            aria-label="Escolha seu humor"
          >
            {/* Header com busca */}
            <div className="p-3 border-b border-slate-200/50 dark:border-slate-700/50">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar humor..."
                  className="w-full pl-10 pr-3 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  aria-label="Buscar emoji"
                  autoFocus
                />
              </div>
            </div>

            {/* Categorias */}
            {showCategories && (
              <div className="px-3 py-2 border-b border-slate-200/50 dark:border-slate-700/50 overflow-x-auto scrollbar-hide">
                <div className="flex gap-1 min-w-max" role="tablist">
                  {categories.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => setActiveCategory(cat.value)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all',
                        'flex items-center gap-1',
                        activeCategory === cat.value
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 shadow-soft'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      )}
                      role="tab"
                      aria-selected={activeCategory === cat.value}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Grade de emojis */}
            <div className="p-3 max-h-[400px] overflow-y-auto" role="listbox">
              <div className="grid grid-cols-6 gap-1" role="presentation">
                {displayedEmojis.map((emoji) => (
                  <button
                    key={emoji.id}
                    onClick={() => handleSelect(emoji.emoji)}
                    className={cn(
                      'aspect-square rounded-xl transition-all',
                      'hover:scale-110 active:scale-95',
                      'flex items-center justify-center',
                      selectedEmoji === emoji.emoji
                        ? 'bg-primary-100 dark:bg-primary-900/30 ring-2 ring-primary-500 shadow-soft'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800',
                      emoji.color
                    )}
                    role="option"
                    aria-selected={selectedEmoji === emoji.emoji}
                    aria-label={emoji.label}
                    style={{ fontSize: '1.75rem' }}
                  >
                    {emoji.emoji}
                  </button>
                ))}

                {/* Botão de emoji personalizado */}
                <button
                  onClick={() => {
                    const custom = prompt('Digite um emoji:');
                    if (custom && custom.length <= 2) handleSelect(custom);
                  }}
                  className={cn(
                    'aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600',
                    'flex items-center justify-center',
                    'hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20',
                    'transition-all'
                  )}
                  aria-label="Emoji personalizado"
                >
                  <span className="text-2xl">+</span>
                </button>
              </div>

              {filteredEmojis.length > maxVisible && (
                <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                  Mostrando {displayedEmojis.length} de {filteredEmojis.length} resultados
                </p>
              )}

              {filteredEmojis.length === 0 && (
                <div className="flex flex-col items-center justify-center py-8 text-slate-500 dark:text-slate-400">
                  <Smile size={32} className="mb-2 opacity-50" />
                  <p>Nenhum humor encontrado</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-200/50 dark:border-slate-700/50">
              <button
                onClick={() => { setIsOpen(false); setSearchQuery(''); }}
                className="w-full py-2 px-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// COMPACT MOOD SELECTOR (para uso inline)
// ============================================

interface CompactMoodSelectorProps {
  selectedEmoji: string;
  onSelect: (emoji: string) => void;
  emojis?: MoodEmoji[];
  className?: string;
}

export function CompactMoodSelector({
  selectedEmoji,
  onSelect,
  emojis = MOOD_EMOJIS.slice(0, 18),
  className,
}: CompactMoodSelectorProps) {
  return (
    <div className={cn('flex flex-wrap gap-1', className)} role="group" aria-label="Humores rápidos">
      {emojis.map((emoji) => (
        <button
          key={emoji.id}
          onClick={() => onSelect(emoji.emoji)}
          className={cn(
            'w-11 h-11 rounded-xl transition-all',
            'hover:scale-110 active:scale-95',
            'flex items-center justify-center',
            'text-2xl',
            selectedEmoji === emoji.emoji
              ? 'ring-2 ring-primary-500 shadow-soft bg-primary-50 dark:bg-primary-900/20'
              : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700',
            emoji.color
          )}
          aria-label={emoji.label}
          aria-pressed={selectedEmoji === emoji.emoji}
        >
          {emoji.emoji}
        </button>
      ))}
    </div>
  );
}

// ============================================
// MOOD DISPLAY (para mostrar o humor selecionado grande)
// ============================================

interface MoodDisplayProps {
  emoji: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showLabel?: boolean;
  className?: string;
  animate?: boolean;
}

const sizeClasses = {
  sm: 'text-3xl',
  md: 'text-5xl',
  lg: 'text-7xl',
  xl: 'text-9xl',
  '2xl': 'text-[10rem]',
};

export function MoodDisplay({
  emoji,
  label,
  size = 'lg',
  showLabel = true,
  className,
  animate = true,
}: MoodDisplayProps) {
  return (
    <div className={cn('flex flex-col items-center', className)}>
      <motion.span
        initial={animate ? { scale: 0, rotate: -180 } : false}
        animate={animate ? { scale: 1, rotate: 0 } : false}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className={cn('inline-block', sizeClasses[size])}
        role="img"
        aria-label={label || emoji}
      >
        {emoji}
      </motion.span>
      {showLabel && label && (
        <motion.p
          initial={animate ? { opacity: 0, y: 10 } : false}
          animate={animate ? { opacity: 1, y: 0 } : false}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="mt-2 text-center font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </motion.p>
      )}
    </div>
  );
}