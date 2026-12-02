// ============================================
// PÁGINA MEU HUMOR - MOODLINK
// ============================================

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X, Image, Smile, Pen, Trash2, Check, Loader2, Heart } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui/Button';
import { DrawingCanvas } from '@/components/canvas/DrawingCanvas';
import { MoodSelector, CompactMoodSelector, MoodDisplay } from '@/components/mood/MoodSelector';
import { WidgetPreview } from '@/components/mood/WidgetPreview';
import { useAppStore, useAuth, useCouple, useMood } from '@/stores/useAppStore';
import { createMoodStatus, getLatestMoodStatus } from '@/lib/supabase';
import { resizeImage, createThumbnail, validateMessage } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { BottomNav } from '@/components/layout/BottomNav';
import { LIMITS, CANVAS_COLORS } from '@/lib/constants';
import type { MoodStatus } from '@/lib/types';

export function MyStatusPage() {
  const { user } = useAuth();
  const { couple, partner } = useCouple();
  const { myLatestMood, setMyLatestMood } = useMood();
  const { setLoading, setError } = useAppStore();

  // Form state
  const [selectedEmoji, setSelectedEmoji] = useState(myLatestMood?.emoji || '😊');
  const [message, setMessage] = useState(myLatestMood?.message || '');
  const [drawingData, setDrawingData] = useState<string | null>(myLatestMood?.drawing_data || null);
  const [drawingThumb, setDrawingThumb] = useState<string | null>(myLatestMood?.drawing_thumb || null);
  const [activeTab, setActiveTab] = useState<'emoji' | 'drawing'>('emoji');
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [charCount, setCharCount] = useState(message.length);

  // Refs
  const canvasRef = useRef<any>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  // Carregar humor atual ao montar
  useEffect(() => {
    if (user && !myLatestMood) {
      loadCurrentMood();
    }
  }, [user, myLatestMood]);

  const loadCurrentMood = useCallback(async () => {
    if (!user) return;
    const { data } = await getLatestMoodStatus(user.id);
    if (data) {
      setMyLatestMood(data);
      setSelectedEmoji(data.emoji);
      setMessage(data.message || '');
      setDrawingData(data.drawing_data);
      setDrawingThumb(data.drawing_thumb);
    }
  }, [user, setMyLatestMood]);

  // Handlers
  const handleEmojiSelect = useCallback((emoji: string) => {
    setSelectedEmoji(emoji);
    if ('vibrate' in navigator) navigator.vibrate(10);
  }, []);

  const handleMessageChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value.slice(0, LIMITS.maxMessageLength);
    setMessage(value);
    setCharCount(value.length);
  }, []);

  const handleDrawingChange = useCallback(async (dataUrl: string) => {
    setDrawingData(dataUrl);
    const thumb = await createThumbnail(dataUrl, 128);
    setDrawingThumb(thumb);
  }, []);

  const handleClearDrawing = useCallback(() => {
    setDrawingData(null);
    setDrawingThumb(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!user || !couple) return;

    // Validar
    if (!selectedEmoji && !message.trim() && !drawingData) {
      setError('Adicione um humor, mensagem ou desenho');
      return;
    }

    const msgValidation = validateMessage(message);
    if (!msgValidation.valid) {
      setError(msgValidation.error!);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Determinar tipo de humor
      let moodType: MoodStatus['mood_type'] = 'emoji';
      if (drawingData && message.trim()) moodType = 'mixed';
      else if (drawingData) moodType = 'drawing';
      else if (message.trim()) moodType = 'text';

      const { data, error } = await createMoodStatus({
        user_id: user.id,
        couple_id: couple.id,
        emoji: selectedEmoji,
        message: message.trim() || null,
        drawing_data: drawingData,
        drawing_thumb: drawingThumb,
        mood_type: moodType,
      });

      if (error) throw error;

      if (data) {
        setMyLatestMood(data);
        // Sucesso - fechar ou mostrar confirmação
        setShowPreview(true);
        setTimeout(() => setShowPreview(false), 3000);

        // Vibração de sucesso
        if ('vibrate' in navigator) navigator.vibrate([10, 50, 10]);
      }
    } catch (error) {
      console.error('Erro ao salvar humor:', error);
      setError('Falha ao salvar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }, [user, couple, selectedEmoji, message, drawingData, drawingThumb, setMyLatestMood, setError]);

  const handleClearAll = useCallback(() => {
    setSelectedEmoji('😐');
    setMessage('');
    setCharCount(0);
    handleClearDrawing();
    if (messageRef.current) messageRef.current.value = '';
  }, [handleClearDrawing]);

  // Se não tem casal
  if (!couple || couple.status !== 'active') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-glass p-8 text-center max-w-md"
        >
          <Heart size={48} className="mx-auto mb-4 text-slate-400" />
          <h2 className="font-display font-bold text-xl mb-2">Conecte-se primeiro</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6">
            Você precisa estar conectado com seu parceiro para compartilhar seu humor.
          </p>
          <Button size="lg" onClick={() => window.location.href = '/'}>
            Ir para Início
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-safe">
      {/* Header */}
      <header className={cn(
        'sticky top-0 z-40 px-4 py-3',
        'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl',
        'border-b border-slate-200/50 dark:border-slate-700/50'
      )}>
        <div className="flex items-center justify-between">
          <h1 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100">
            Meu Humor
          </h1>
          <Button variant="ghost" size="icon" onClick={handleClearAll} disabled={submitting} aria-label="Limpar tudo">
            <Trash2 size={22} />
          </Button>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Preview do Widget (colapsável) */}
        <AnimatePresence>
          {showPreview && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4"
            >
              <WidgetPreview
                partner={partner!}
                mood={{
                  partnerName: partner!.display_name,
                  partnerEmoji: partner!.avatar_emoji,
                  partnerAvatarColor: partner!.avatar_color,
                  emoji: selectedEmoji,
                  message: message.trim() || null,
                  drawingThumb,
                  moodType: drawingData && message.trim() ? 'mixed' : drawingData ? 'drawing' : message.trim() ? 'text' : 'emoji',
                  updatedAt: new Date().toISOString(),
                  timeAgo: 'agora',
                }}
                size="medium"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Abas de entrada */}
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-2xl p-1">
          <button
            onClick={() => setActiveTab('emoji')}
            className={cn(
              'flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all',
              activeTab === 'emoji'
                ? 'bg-white dark:bg-slate-700 shadow-soft text-primary-600 dark:text-primary-400'
                : 'text-slate-600 dark:text-slate-400'
            )}
          >
            <div className="flex items-center justify-center gap-1.5">
              <Smile size={18} />
              Humor
            </div>
          </button>
          <button
            onClick={() => setActiveTab('drawing')}
            className={cn(
              'flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all',
              activeTab === 'drawing'
                ? 'bg-white dark:bg-slate-700 shadow-soft text-warm-600 dark:text-warm-400'
                : 'text-slate-600 dark:text-slate-400'
            )}
          >
            <div className="flex items-center justify-center gap-1.5">
              <Pen size={18} />
              Desenho
            </div>
          </button>
        </div>

        {/* Conteúdo da aba ativa */}
        <AnimatePresence mode="wait">
          {activeTab === 'emoji' && (
            <motion.div
              key="emoji"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              {/* Emoji Principal */}
              <div className="text-center">
                <MoodDisplay
                  emoji={selectedEmoji}
                  size="2xl"
                  animate={true}
                />
              </div>

              {/* Seletor Compacto */}
              <CompactMoodSelector
                selectedEmoji={selectedEmoji}
                onSelect={handleEmojiSelect}
                emojis={[
                  { id: 'happy', emoji: '😊', label: 'Feliz', category: 'positive', color: 'bg-gradient-to-br from-yellow-400 to-orange-400' },
                  { id: 'love', emoji: '🥰', label: 'Apaixonado', category: 'positive', color: 'bg-gradient-to-br from-pink-400 to-rose-400' },
                  { id: 'excited', emoji: '🤩', label: 'Empolgado', category: 'positive', color: 'bg-gradient-to-br from-purple-400 to-pink-400' },
                  { id: 'grateful', emoji: '🙏', label: 'Grato', category: 'positive', color: 'bg-gradient-to-br from-emerald-400 to-teal-400' },
                  { id: 'tired', emoji: '😴', label: 'Cansado', category: 'negative', color: 'bg-gradient-to-br from-blue-500 to-indigo-600' },
                  { id: 'stressed', emoji: '😰', label: 'Estressado', category: 'negative', color: 'bg-gradient-to-br from-red-500 to-rose-500' },
                  { id: 'lonely', emoji: '🥺', label: 'Com saudade', category: 'negative', color: 'bg-gradient-to-br from-purple-500 to-pink-600' },
                  { id: 'hungry', emoji: '🍔', label: 'Com fome', category: 'negative', color: 'bg-gradient-to-br from-amber-500 to-orange-500' },
                  { id: 'neutral', emoji: '😐', label: 'Normal', category: 'neutral', color: 'bg-gradient-to-br from-slate-400 to-gray-400' },
                  { id: 'busy', emoji: '🏃', label: 'Ocupado', category: 'neutral', color: 'bg-gradient-to-br from-orange-400 to-red-400' },
                  { id: 'sleepy', emoji: '🌙', label: 'Sono', category: 'special', color: 'bg-gradient-to-br from-indigo-600 to-purple-700' },
                  { id: 'working', emoji: '💻', label: 'Trabalhando', category: 'special', color: 'bg-gradient-to-br from-slate-600 to-blue-600' },
                ]}
              />

              {/* Seletor Completo (Modal) */}
              <MoodSelector
                selectedEmoji={selectedEmoji}
                onSelect={handleEmojiSelect}
                className="w-full"
              />

              {/* Mensagem */}
              <Textarea
                ref={messageRef}
                value={message}
                onChange={handleMessageChange}
                placeholder="Deixe um recado carinhoso... (máx. 100 caracteres)"
                maxLength={LIMITS.maxMessageLength}
                showCount={true}
                rows={3}
                className="max-h-24"
              />
            </motion.div>
          )}

          {activeTab === 'drawing' && (
            <motion.div
              key="drawing"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Canvas de Desenho */}
              <DrawingCanvas
                width={320}
                height={320}
                backgroundColor="transparent"
                onChange={handleDrawingChange}
              />

              {/* Mensagem opcional para acompanhar o desenho */}
              <Textarea
                ref={messageRef}
                value={message}
                onChange={handleMessageChange}
                placeholder="Adicione uma mensagem ao seu desenho... (opcional)"
                maxLength={LIMITS.maxMessageLength}
                showCount={true}
                rows={2}
              />

              {/* Limpar desenho */}
              {drawingData && (
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={handleClearDrawing}
                  className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 size={18} className="mr-2" />
                  Limpar desenho
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Botão de Enviar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="pt-4"
        >
          <Button
            variant="primary"
            fullWidth
            size="lg"
            onClick={handleSubmit}
            loading={submitting}
            disabled={!selectedEmoji && !message.trim() && !drawingData}
            className="py-4"
          >
            <Send size={22} className="mr-2" />
            {submitting ? 'Enviando...' : 'Enviar para meu parceiro'}
          </Button>
        </motion.div>

        {/* Dica */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-sm text-slate-500 dark:text-slate-400"
        >
          Seu parceiro verá isso instantaneamente no widget da tela inicial dele 💕
        </motion.p>

        {/* Espaço para bottom nav */}
        <div className="h-20" />
      </main>

      {/* Bottom Navigation */}
      <BottomNav active="status" />
    </div>
  );
}
