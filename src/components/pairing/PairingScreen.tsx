// ============================================
// TELA DE PAREAMENTO - MOODLINK
// ============================================

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Copy, Check, RefreshCw, Link2, Mail, MessageSquare, Smartphone, ArrowLeft, Heart } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { cn, copyToClipboard, generateInviteCode, vibrate, formatTimeAgo } from '@/lib/utils';
import { createCoupleInvite, acceptCoupleInvite, getCouple, getPartnerProfile } from '@/lib/supabase';
import { useAppStore, useAuth, useCouple } from '@/stores/useAppStore';
import type { Profile, Couple } from '@/lib/types';

interface PairingScreenProps {
  mode?: 'create' | 'join' | 'auto';
  onBack?: () => void;
  className?: string;
}

export function PairingScreen({ mode = 'auto', onBack, className }: PairingScreenProps) {
  const { user, authState } = useAuth();
  const { couple, setCouple, setPartner, clearCouple } = useCouple();
  const { setAuthState, setLoading, setError } = useAppStore();

  const [inviteCode, setInviteCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [codeExpiresAt, setCodeExpiresAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [joining, setJoining] = useState(false);
  const [showQR, setShowQR] = useState(true);
  const [shareUrl, setShareUrl] = useState('');

  // Gerar código ao montar (modo create)
  useEffect(() => {
    if (mode === 'create' && user && !generatedCode) {
      generateNewCode();
    }
  }, [mode, user, generatedCode]);

  // Gerar URL de compartilhamento
  useEffect(() => {
    if (generatedCode) {
      const url = `${window.location.origin}/pair/${generatedCode}`;
      setShareUrl(url);
    }
  }, [generatedCode]);

  const generateNewCode = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await createCoupleInvite(user.id);
    setLoading(false);
    if (error) {
      setError('Erro ao criar convite. Tente novamente.');
      return;
    }
    if (data) {
      setGeneratedCode(data.invite_code);
      setCodeExpiresAt(data.invite_code_expires_at);
      // guarda o convite pendente: ativa o realtime para saber quando o parceiro entrar
      setCouple(data as unknown as Couple);
    }
  }, [user, setLoading, setError, setCouple]);

  const handleJoin = useCallback(async (code: string) => {
    if (!user || !validateInviteCode(code)) return;
    setJoining(true);
    setError(null);

    const { data, error } = await acceptCoupleInvite(user.id, code);
    setJoining(false);

    if (error) {
      if (error.code === 'PGRST116') {
        setError('Código inválido ou expirado. Peça um novo ao seu parceiro.');
      } else {
        setError('Erro ao aceitar convite. Tente novamente.');
      }
      vibrate([50, 50, 50]);
      return;
    }

    if (data) {
      vibrate([10, 50, 10]);
      setCouple(data);
      setAuthState('paired');

      // Buscar parceiro
      const partnerId = data.user_a_id === user.id ? data.user_b_id : data.user_a_id;
      const { data: partner } = await getPartnerProfile(user.id, data.id);
      if (partner) setPartner(partner);
    }
  }, [user, setCouple, setPartner, setAuthState, setError, setJoining]);

  const handleCopyCode = useCallback(async () => {
    if (!generatedCode) return;
    await copyToClipboard(generatedCode);
    setCopied(true);
    vibrate(10);
    setTimeout(() => setCopied(false), 2000);
  }, [generatedCode]);

  const handleCopyLink = useCallback(async () => {
    if (!shareUrl) return;
    await copyToClipboard(shareUrl);
    setCopied(true);
    vibrate(10);
    setTimeout(() => setCopied(false), 2000);
  }, [shareUrl]);

  const handleShare = useCallback(async () => {
    if (!shareUrl || !navigator.share) {
      await handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'MoodLink - Conecte-se comigo!',
        text: `Me adicione no MoodLink para compartilharmos nossos humores! 💕\nCódigo: ${generatedCode}`,
        url: shareUrl,
      });
    } catch {
      await handleCopyLink();
    }
  }, [shareUrl, generatedCode, handleCopyLink]);

  const handleRegenerate = useCallback(() => {
    setGeneratedCode(null);
    setCodeExpiresAt(null);
    generateNewCode();
  }, [generateNewCode]);

  // Verificar se já tem casal
  useEffect(() => {
    if (couple && authState === 'authenticated') {
      if (couple.status === 'active') {
        setAuthState('paired');
      } else if (couple.status === 'pending') {
        setAuthState('pairing');
      }
    }
  }, [couple, authState, setAuthState]);

  // Se já está pareado, mostrar status
  if (couple?.status === 'active') {
    return <PairedStatus couple={couple} onUnpair={clearCouple} className={className} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('min-h-screen flex flex-col', className)}
    >
      {/* Header */}
      <header className="flex items-center justify-between p-4 pb-2">
        {onBack && (
          <button onClick={onBack} className="btn-icon" aria-label="Voltar">
            <ArrowLeft size={24} />
          </button>
        )}
        <h1 className="font-display font-bold text-xl text-slate-900 dark:text-slate-100">
          Conectar com parceiro
        </h1>
        <div className="w-10" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-20">
        {/* Ícone principal */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="mb-6"
        >
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mx-auto shadow-soft-lg">
            <Heart size={36} className="text-white" />
          </div>
        </motion.div>

        {/* Título */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center mb-8"
        >
          <h2 className="font-display font-bold text-2xl mb-2">
            {generatedCode ? 'Seu código de convite' : 'Convide seu amor'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            {generatedCode
              ? 'Compartilhe este código com seu parceiro para conectar'
              : 'Crie um convite ou insira o código recebido'}
          </p>
        </motion.div>

        {/* Código de Convite (modo create) */}
        {generatedCode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full max-w-md mb-8"
          >
            <InviteCodeDisplay
              code={generatedCode}
              expiresAt={codeExpiresAt}
              onCopy={handleCopyCode}
              copied={copied}
              onRegenerate={handleRegenerate}
              shareUrl={shareUrl}
              onCopyLink={handleCopyLink}
              onShare={handleShare}
              copiedLink={copied}
              showQR={showQR}
              onToggleQR={() => setShowQR(!showQR)}
            />
          </motion.div>
        )}

        {/* Input para entrar com código (modo join ou fallback) */}
        {!generatedCode || mode === 'join' ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: generatedCode ? 0.3 : 0.2 }}
            className="w-full max-w-md"
          >
            <JoinWithCodeForm
              onSubmit={handleJoin}
              loading={joining}
              defaultValue={inviteCode}
              onChange={setInviteCode}
            />
          </motion.div>
        ) : null}

        {/* Ações secundárias */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-8 w-full max-w-md flex flex-col gap-3"
        >
          {generatedCode && (
            <button
              onClick={handleRegenerate}
              className="btn-secondary w-full"
            >
              <RefreshCw size={20} className="mr-2" />
              Gerar novo código
            </button>
          )}

          <button
            onClick={() => { setGeneratedCode(null); setCodeExpiresAt(null); }}
            className="btn-ghost w-full"
          >
            <ArrowLeft size={20} className="mr-2" />
            Voltar / Inserir código manualmente
          </button>
        </motion.div>

        {/* Dica */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400"
        >
          O código expira em 7 dias. Cada código só pode ser usado uma vez.
        </motion.p>
      </main>
    </motion.div>
  );
}

// ============================================
// EXIBIÇÃO DO CÓDIGO DE CONVITE
// ============================================

interface InviteCodeDisplayProps {
  code: string;
  expiresAt: string | null;
  onCopy: () => void;
  copied: boolean;
  onRegenerate: () => void;
  shareUrl: string;
  onCopyLink: () => void;
  onShare: () => void;
  copiedLink: boolean;
  showQR: boolean;
  onToggleQR: () => void;
}

function InviteCodeDisplay({
  code,
  expiresAt,
  onCopy,
  copied,
  onRegenerate,
  shareUrl,
  onCopyLink,
  onShare,
  copiedLink,
  showQR,
  onToggleQR,
}: InviteCodeDisplayProps) {
  const formattedCode = code.match(/.{1,3}/g)?.join(' ') || code;

  return (
    <div className="space-y-4">
      {/* Código Grande */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-soft-lg border border-slate-200/50 dark:border-slate-700/50"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">CÓDIGO DE CONVITE</span>
          <button
            onClick={onCopy}
            className={cn(
              'btn-icon p-2 rounded-xl',
              copied && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
            )}
            aria-label={copied ? 'Copiado!' : 'Copiar código'}
          >
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>

        <div className="flex items-center justify-center gap-4 font-mono text-3xl font-bold tracking-widest text-slate-900 dark:text-slate-100">
          {formattedCode.split(' ').map((part, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              {part}
            </motion.span>
          ))}
        </div>

        {expiresAt && (
          <p className="mt-4 text-center text-sm text-slate-500 dark:text-slate-400">
            Expira em {formatTimeAgo(expiresAt)}
          </p>
        )}
      </motion.div>

      {/* QR Code */}
      <AnimatePresence>
        {showQR && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-soft border border-slate-200/50 dark:border-slate-700/50"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">QR CODE</span>
              <button
                onClick={onToggleQR}
                className="btn-icon p-1"
                aria-label="Esconder QR Code"
              >
                <span className="text-xl">✕</span>
              </button>
            </div>
            <div className="flex justify-center p-2 bg-white dark:bg-slate-900 rounded-xl">
              <QRCodeSVG
                value={shareUrl}
                size={180}
                level="M"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#1e293b"
              />
            </div>
            <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
              Escaneie com a câmera do celular
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botões de compartilhamento */}
      <div className="flex gap-3">
        <button
          onClick={onCopyLink}
          className={cn(
            'btn-secondary flex-1 flex items-center justify-center gap-2',
            copiedLink && 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
          )}
          aria-label={copiedLink ? 'Link copiado!' : 'Copiar link'}
        >
          <Link2 size={18} />
          <span>{copiedLink ? 'Copiado!' : 'Copiar link'}</span>
        </button>

        <button
          onClick={onShare}
          className="btn-primary flex-1 flex items-center justify-center gap-2"
          aria-label="Compartilhar"
        >
          <Mail size={18} />
          <span>Compartilhar</span>
        </button>
      </div>
    </div>
  );
}

// ============================================
// FORMULÁRIO PARA ENTRAR COM CÓDIGO
// ============================================

interface JoinWithCodeFormProps {
  onSubmit: (code: string) => void;
  loading: boolean;
  defaultValue: string;
  onChange: (value: string) => void;
}

function JoinWithCodeForm({ onSubmit, loading, defaultValue, onChange }: JoinWithCodeFormProps) {
  const [code, setCode] = useState(defaultValue);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    setCode(defaultValue);
  }, [defaultValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.replace(/\s/g, '');
    const newErrors: string[] = [];

    if (!cleanCode) newErrors.push('Digite o código');
    if (cleanCode.length !== 6) newErrors.push('O código deve ter 6 dígitos');
    if (!/^\d{6}$/.test(cleanCode)) newErrors.push('Use apenas números');

    setErrors(newErrors);
    if (newErrors.length === 0) {
      onSubmit(cleanCode);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
    onChange(value);
    setErrors([]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center mb-4">
        <h3 className="font-display font-bold text-lg mb-1">Entrar com código</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Digite o código de 6 dígitos que seu parceiro te enviou
        </p>
      </div>

      <div className="relative">
        <input
          type="text"
          value={code}
          onChange={handleChange}
          placeholder="• • • • • •"
          maxLength={6}
          className={cn(
            'w-full text-center text-3xl font-mono tracking-widest py-4',
            'bg-white dark:bg-slate-900',
            'border-2 rounded-2xl',
            'focus:outline-none focus:ring-2 focus:ring-primary-500',
            errors.length > 0
              ? 'border-red-400 focus:border-red-500'
              : 'border-slate-200 dark:border-slate-700 focus:border-primary-500'
          )}
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          disabled={loading}
          aria-label="Código de convite de 6 dígitos"
          aria-invalid={errors.length > 0}
          aria-describedby={errors.length > 0 ? 'code-errors' : undefined}
        />
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 rounded-2xl">
            <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div id="code-errors" className="text-sm text-red-500 text-center" role="alert">
          {errors.map((err, i) => <p key={i}>{err}</p>)}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="btn-primary w-full py-3"
      >
        {loading ? (
          <>
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            Conectando...
          </>
        ) : (
          'Conectar'
        )}
      </button>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        Não tem código? Peça para seu parceiro gerar um na tela dele.
      </p>
    </form>
  );
}

// ============================================
// STATUS DE JÁ PAREADO
// ============================================

interface PairedStatusProps {
  couple: Couple;
  onUnpair: () => void;
  className?: string;
}

function PairedStatus({ couple, onUnpair, className }: PairedStatusProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('w-full max-w-md mx-auto px-4 py-8', className)}
    >
      <div className="card-glass p-8 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 mb-4"
        >
          <Check size={36} className="text-white" />
        </motion.div>

        <h2 className="font-display font-bold text-2xl mb-2">Vocês estão conectados! 💕</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">
          Pareado em {couple.paired_at ? formatTimeAgo(couple.paired_at) : 'recentemente'}
        </p>

        <div className="flex gap-3 justify-center">
          <button onClick={onUnpair} className="btn-secondary">
            Desconectar
          </button>
          <button className="btn-primary">
            Ir para o App
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// VALIDAÇÃO DE CÓDIGO
// ============================================

function validateInviteCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}