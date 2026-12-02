// ============================================
// PÁGINA DE CONFIGURAÇÕES - MOODLINK
// ============================================

import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Bell, Moon, Sun, Monitor, Smartphone, Palette, Trash2, LogOut, Heart, Share2, Check, X, QrCode, RefreshCw, Shield, Info } from 'lucide-react';
import { Button, Input, Card } from '@/components/ui/Button';
import { PairingScreen } from '@/components/pairing/PairingScreen';
import { useAppStore, useAuth, useCouple } from '@/stores/useAppStore';
import { updateProfile, archiveCouple, getProfile } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { useAuthActions } from '@/hooks/useAuth';
import { getStoredTheme, setStoredTheme } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { BottomNav } from '@/components/layout/BottomNav';
import { AVATAR_GRADIENTS } from '@/lib/constants';
import type { Profile } from '@/lib/types';

export function SettingsPage() {
  const { user, authState, setAuthState } = useAuth();
  const { couple, partner, setCouple, clearCouple } = useCouple();
  const { setLoading, setError } = useAppStore();
  const { signOut } = useAuthActions();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [pushEnabled, setPushEnabled] = useState(false);
  const [showUnpairConfirm, setShowUnpairConfirm] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState('');

  // Carregar perfil e preferências
  useEffect(() => {
    if (user) {
      loadProfile();
      loadTheme();
    }
  }, [user]);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    const { data } = await getProfile(user.id);
    if (data) {
      setProfile(data);
      setDisplayName(data.display_name);
      setPushEnabled(data.push_enabled);
    }
  }, [user]);

  const loadTheme = useCallback(() => {
    const stored = getStoredTheme() || 'system';
    setTheme(stored);
  }, []);

  const handleThemeChange = useCallback((newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    setStoredTheme(newTheme);
    document.documentElement.classList.toggle('dark',
      newTheme === 'dark' || (newTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    );
  }, []);

  const handleNameSave = useCallback(async () => {
    if (!user || !displayName.trim()) return;
    setLoading(true);
    const { error } = await updateProfile(user.id, { display_name: displayName.trim() });
    setLoading(false);
    if (error) {
      setError('Erro ao salvar nome');
    } else {
      setProfile(prev => prev ? { ...prev, display_name: displayName.trim() } : null);
      setEditingName(false);
    }
  }, [user, displayName, setLoading, setError]);

  const handlePushToggle = useCallback(async () => {
    // Implementar toggle de push
    if (!user) return;
    setLoading(true);
    try {
      if (pushEnabled) {
        // Desabilitar
        await updateProfile(user.id, { push_enabled: false, push_token: null });
      } else {
        // Habilitar - solicitar permissão
        // await subscribeToPush(); // Implementar
      }
      setPushEnabled(!pushEnabled);
    } catch (error) {
      setError('Erro ao alterar notificações');
    }
    setLoading(false);
  }, [user, pushEnabled, setLoading, setError]);

  const handleUnpair = useCallback(async () => {
    if (!couple) return;
    setLoading(true);
    const { error } = await archiveCouple(couple.id);
    setLoading(false);
    if (error) {
      setError('Erro ao desconectar');
    } else {
      clearCouple();
      setAuthState('authenticated');
      setShowUnpairConfirm(false);
    }
  }, [couple, setLoading, setError, clearCouple, setAuthState]);

  const handleSignOut = useCallback(async () => {
    setLoading(true);
    await signOut();
    setLoading(false);
    setAuthState('unauthenticated');
  }, [setLoading, setAuthState]);

  // Se não tem casal, mostrar pareamento
  if (!couple || couple.status !== 'active') {
    return <PairingScreen mode="create" className="flex-1" />;
  }

  return (
    <div className="min-h-screen flex flex-col pb-safe">
      {/* Header */}
      <header className={cn(
        'sticky top-0 z-40 px-4 py-3',
        'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
        'border-b border-slate-200/50 dark:border-slate-700/50'
      )}>
        <h1 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
          Ajustes
        </h1>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Perfil */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <User size={22} className="text-primary-600" />
            Perfil
          </h2>

          <Card className="p-4 space-y-4">
            {/* Avatar e Nome */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className={cn('avatar-xl', profile?.avatar_color || 'avatar-gradient-1')}>
                  {profile?.avatar_emoji || '👤'}
                </div>
                <button
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-soft"
                  aria-label="Alterar avatar"
                >
                  <Palette size={16} />
                </button>
              </div>
              <div className="flex-1">
                {editingName ? (
                  <div className="flex gap-2">
                    <Input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Seu nome"
                      autoFocus
                      onKeyDown={(e) => e.key === 'Enter' && handleNameSave()}
                    />
                    <Button size="sm" onClick={handleNameSave}>
                      <Check size={16} />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setEditingName(false); setDisplayName(profile?.display_name || ''); }}>
                      <X size={16} />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-lg">{profile?.display_name || 'Usuário'}</h3>
                    <Button variant="ghost" size="icon" onClick={() => setEditingName(true)} aria-label="Editar nome">
                      <RefreshCw size={18} />
                    </Button>
                  </div>
                )}
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {user?.email || profile?.email || 'Conectado'}
                </p>
              </div>
            </div>

            {/* Avatar Colors */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Cor do avatar
              </label>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {AVATAR_GRADIENTS.map((gradient, i) => (
                  <button
                    key={i}
                    className={cn(
                      'w-12 h-12 rounded-2xl flex-shrink-0 border-3 transition-all',
                      'hover:scale-105 active:scale-95',
                      profile?.avatar_color === gradient
                        ? 'border-white dark:border-slate-900 ring-2 ring-primary-500'
                        : 'border-transparent'
                    )}
                    style={{ background: gradient }}
                    onClick={() => {
                      if (user) updateProfile(user.id, { avatar_color: gradient });
                      setProfile(prev => prev ? { ...prev, avatar_color: gradient } : null);
                    }}
                    aria-label={`Cor ${i + 1}`}
                    aria-pressed={profile?.avatar_color === gradient}
                  />
                ))}
              </div>
            </div>
          </Card>
        </motion.section>

        {/* Casal */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-4"
        >
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Heart size={22} className="text-red-500" />
            Seu Casal
          </h2>

          <Card className="p-4 space-y-4">
            <div className="flex items-center gap-4">
              <div className={cn('avatar-lg', partner?.avatar_color || 'avatar-gradient-1')}>
                {partner?.avatar_emoji || '👤'}
              </div>
              <div className="flex-1">
                <h3 className="font-display font-bold">{partner?.display_name || 'Parceiro'}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Conectado em {couple.paired_at ? new Date(couple.paired_at).toLocaleDateString('pt-BR') : 'recentemente'}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowUnpairConfirm(true)} aria-label="Desconectar">
                <Trash2 size={20} className="text-red-500" />
              </Button>
            </div>

            <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
              <h4 className="font-medium mb-3">Convite</h4>
              <div className="flex gap-2">
                <Button variant="secondary" fullWidth onClick={() => {}}>
                  <QrCode size={18} className="mr-2" />
                  Meu código QR
                </Button>
                <Button variant="secondary" fullWidth onClick={() => {}}>
                  <Share2 size={18} className="mr-2" />
                  Compartilhar link
                </Button>
              </div>
            </div>
          </Card>
        </motion.section>

        {/* Preferências */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-4"
        >
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Palette size={22} className="text-accent-600" />
            Aparência
          </h2>

          <Card className="p-4 space-y-4">
            {/* Tema */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                Tema
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'light', label: 'Claro', icon: Sun },
                  { value: 'dark', label: 'Escuro', icon: Moon },
                  { value: 'system', label: 'Sistema', icon: Monitor },
                ].map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    onClick={() => handleThemeChange(value as 'light' | 'dark' | 'system')}
                    className={cn(
                      'flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all',
                      theme === value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700'
                    )}
                  >
                    <Icon size={24} className={theme === value ? 'text-primary-600' : 'text-slate-500'} />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </motion.section>

        {/* Notificações */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-4"
        >
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Bell size={22} className="text-warm-500" />
            Notificações
          </h2>

          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Notificações push</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Receba avisos quando seu parceiro atualizar o humor
                </p>
              </div>
              <button
                onClick={handlePushToggle}
                className={cn(
                  'relative w-12 h-7 rounded-full transition-colors',
                  pushEnabled ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
                )}
                role="switch"
                aria-checked={pushEnabled}
                aria-label={pushEnabled ? 'Desativar notificações' : 'Ativar notificações'}
              >
                <span className={cn(
                  'absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-soft transition-transform',
                  pushEnabled ? 'translate-x-5' : 'translate-x-0.5'
                )} />
              </button>
            </div>
          </Card>
        </motion.section>

        {/* Segurança */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Shield size={22} className="text-green-600" />
            Segurança e Privacidade
          </h2>

          <Card className="p-4 space-y-3">
            <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <div className="flex items-center gap-3">
                <Info size={22} className="text-primary-600" />
                <div>
                  <p className="font-medium">Política de Privacidade</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Como usamos seus dados</p>
                </div>
              </div>
              <Share2 size={20} className="text-slate-400" />
            </button>

            <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <div className="flex items-center gap-3">
                <Shield size={22} className="text-green-600" />
                <div>
                  <p className="font-medium">Termos de Uso</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Regras e condições do serviço</p>
                </div>
              </div>
              <Share2 size={20} className="text-slate-400" />
            </button>

            <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-red-600">
              <div className="flex items-center gap-3">
                <Trash2 size={22} />
                <div>
                  <p className="font-medium">Excluir conta</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Remover todos os seus dados permanentemente</p>
                </div>
              </div>
            </button>
          </Card>
        </motion.section>

        {/* Sair */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            variant="ghost"
            fullWidth
            onClick={handleSignOut}
            className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <LogOut size={20} className="mr-2" />
            Sair da conta
          </Button>
        </motion.section>

        {/* Version */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center text-xs text-slate-400 dark:text-slate-500 pb-8"
        >
          MoodLink v1.0.0 • Feito com 💕
        </motion.p>

        {/* Espaço para bottom nav */}
        <div className="h-20" />
      </main>

      {/* Bottom Navigation */}
      <BottomNav active="settings" />

      {/* Modais */}
      <UnpairModal
        isOpen={showUnpairConfirm}
        onClose={() => setShowUnpairConfirm(false)}
        onConfirm={handleUnpair}
        loading={false}
      />

      <DeleteAccountModal
        isOpen={showDeleteAccount}
        onClose={() => setShowDeleteAccount(false)}
      />
    </div>
  );
}

// ============================================
// MODAL DE DESCONECTAR
// ============================================

import { Modal } from '@/components/ui/Button';

function UnpairModal({ isOpen, onClose, onConfirm, loading }: { isOpen: boolean; onClose: () => void; onConfirm: () => void; loading: boolean }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Desconectar do parceiro" size="sm">
      <p className="text-slate-600 dark:text-slate-400 mb-6">
        Tem certeza? Vocês deixarão de ver os humores um do outro. O histórico será mantido, mas você poderá conectar com outra pessoa depois.
      </p>
      <div className="flex gap-3">
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" fullWidth onClick={onConfirm} loading={loading}>
          Desconectar
        </Button>
      </div>
    </Modal>
  );
}

// ============================================
// MODAL DE EXCLUIR CONTA
// ============================================

function DeleteAccountModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Excluir conta" size="sm">
      <p className="text-slate-600 dark:text-slate-400 mb-4">
        <strong className="text-red-600">Esta ação é irreversível.</strong> Todos os seus dados, humores, desenhos e conexões serão permanentemente removidos.
      </p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        Digite "EXCLUIR" para confirmar:
      </p>
      <Input
        placeholder="EXCLUIR"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.currentTarget.value === 'EXCLUIR') {
            // TODO: Implementar exclusão
            onClose();
          }
        }}
      />
      <div className="flex gap-3 mt-4">
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="danger" fullWidth disabled>
          Excluir permanentemente
        </Button>
      </div>
    </Modal>
  );
}
