// ============================================
// NAVEGAÇÃO INFERIOR - MOODLINK
// ============================================

import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Heart, Edit, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', icon: Home, label: 'Início' },
  { href: '/status', icon: Edit, label: 'Meu Humor' },
  { href: '/history', icon: Heart, label: 'Histórico' },
  { href: '/settings', icon: Settings, label: 'Ajustes' },
];

// `active` é mantido apenas por compatibilidade: o item ativo vem da rota atual.
export function BottomNav(_props: { active?: string } = {}) {
  const { pathname } = useLocation();

  return (
    <motion.nav
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      className="fixed bottom-0 left-0 right-0 z-50 pb-safe bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-t border-slate-200/50 dark:border-slate-700/50"
    >
      <div className="flex items-center justify-around h-16">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-4 py-2 rounded-2xl transition-all touch-target',
                active
                  ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400'
                  : 'text-slate-500 dark:text-slate-400'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <item.icon size={24} />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </motion.nav>
  );
}
