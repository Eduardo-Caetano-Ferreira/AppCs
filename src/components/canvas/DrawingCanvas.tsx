// ============================================
// COMPONENTE CANVAS DE DESENHO - MOODLINK
// ============================================

import { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCcw, Trash2, Download, Expand, Minimize } from 'lucide-react';
import { useDrawing } from './useDrawing';
import { cn } from '@/lib/utils';

interface DrawingCanvasProps {
  width?: number;
  height?: number;
  backgroundColor?: string;
  readOnly?: boolean;
  onChange?: (dataUrl: string) => void;
  className?: string;
}

export function DrawingCanvas({
  width = 320,
  height = 320,
  backgroundColor = 'transparent',
  readOnly = false,
  onChange,
  className,
}: DrawingCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const {
    canvasRef,
    handlers,
    currentColor,
    setCurrentColor,
    currentSize,
    setCurrentSize,
    currentTool,
    setCurrentTool,
    isDrawing,
    canUndo,
    canRedo,
    isEmpty,
    undo,
    redo,
    clear,
    getDataUrl,
    getThumbnail,
    colors,
    brushSizes,
  } = useDrawing({ width, height, backgroundColor, onChange });

  // Fullscreen handling
  useEffect(() => {
    if (isFullscreen && containerRef.current) {
      containerRef.current.requestFullscreen().catch(() => setIsFullscreen(false));
    } else if (!isFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [isFullscreen]);

  // Prevenir scroll no body quando em fullscreen
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isFullscreen]);

  if (readOnly) {
    return (
      <div className={cn('relative rounded-2xl overflow-hidden', className)}>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className="w-full h-full block"
          style={{ touchAction: 'none' }}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('relative bg-white dark:bg-slate-900 rounded-2xl overflow-hidden', className)}
      style={{ width, height }}
    >
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-full block touch-none select-none"
        style={{
          touchAction: 'none',
          cursor: currentTool === 'eraser' ? 'cell' : 'crosshair',
        }}
        {...handlers}
      />

      {/* Overlay de controles - aparece no hover/focus */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="absolute inset-0 pointer-events-none"
        >
          {/* Toolbar inferior */}
          <div className="pointer-events-auto absolute bottom-0 left-0 right-0 p-3 pb-safe bg-gradient-to-t from-white/95 dark:from-slate-900/95 to-transparent">
            <Toolbar
              currentColor={currentColor}
              onColorChange={setCurrentColor}
              currentSize={currentSize}
              onSizeChange={setCurrentSize}
              currentTool={currentTool}
              onToolChange={setCurrentTool}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={undo}
              onRedo={redo}
              onClear={clear}
              isEmpty={isEmpty}
              colors={colors}
              brushSizes={brushSizes}
            />
          </div>

          {/* Botões de canto superiores */}
          <div className="pointer-events-auto absolute top-2 right-2 flex gap-1">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-soft"
              aria-label={isFullscreen ? 'Sair de tela cheia' : 'Tela cheia'}
            >
              {isFullscreen ? <Minimize size={18} /> : <Expand size={18} />}
            </button>
            <button
              onClick={() => {
                const dataUrl = getDataUrl();
                const link = document.createElement('a');
                link.download = `moodlink-drawing-${Date.now()}.png`;
                link.href = dataUrl;
                link.click();
              }}
              disabled={isEmpty}
              className="p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-soft disabled:opacity-30"
              aria-label="Baixar desenho"
            >
              <Download size={18} />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Indicador de desenho ativo */}
      {isDrawing && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="absolute top-2 left-2 px-3 py-1 bg-primary-600 text-white text-xs font-medium rounded-full shadow-soft"
        >
          Desenhando...
        </motion.div>
      )}
    </div>
  );
}

// ============================================
// TOOLBAR DO CANVAS
// ============================================

interface ToolbarProps {
  currentColor: string;
  onColorChange: (color: string) => void;
  currentSize: number;
  onSizeChange: (size: number) => void;
  currentTool: 'brush' | 'eraser';
  onToolChange: (tool: 'brush' | 'eraser') => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  isEmpty: boolean;
  colors: { id: string; hex: string; name: string }[];
  brushSizes: number[];
}

function Toolbar({
  currentColor,
  onColorChange,
  currentSize,
  onSizeChange,
  currentTool,
  onToolChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  isEmpty,
  colors,
  brushSizes,
}: ToolbarProps) {
  return (
    <div className="flex flex-col gap-3 max-w-2xl mx-auto">
      {/* Linha 1: Ferramentas principais */}
      <div className="flex items-center justify-between gap-3">
        {/* Undo/Redo */}
        <div className="flex items-center gap-1">
          <IconButton
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Desfazer"
            className="btn-icon"
          >
            <RotateCcw size={20} />
          </IconButton>
          <IconButton
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Refazer"
            className="btn-icon"
          >
            <RotateCcw size={20} className="transform rotate-180" />
          </IconButton>
        </div>

        {/* Seleção de cor */}
        <div className="flex items-center gap-1.5 flex-1 justify-center">
          {colors.map((color) => (
            <button
              key={color.id}
              onClick={() => onColorChange(color.hex)}
              className={cn(
                'w-7 h-7 rounded-full border-2 transition-all',
                'hover:scale-110 active:scale-95',
                currentColor === color.hex
                  ? 'border-white dark:border-slate-900 ring-2 ring-offset-2 ring-primary-500'
                  : 'border-transparent'
              )}
              style={{
                backgroundColor: color.hex,
                boxShadow: currentColor === color.hex ? '0 0 0 2px white, 0 0 0 4px var(--color-primary)' : undefined,
              }}
              aria-label={color.name}
              aria-pressed={currentColor === color.hex}
            />
          ))}
        </div>

        {/* Tamanho do pincel / Borracha / Limpar */}
        <div className="flex items-center gap-1">
          <IconButton
            onClick={() => onToolChange(currentTool === 'brush' ? 'eraser' : 'brush')}
            className={cn('btn-icon', currentTool === 'eraser' && 'bg-primary-100 dark:bg-primary-900/30')}
            aria-label={currentTool === 'brush' ? 'Borracha' : 'Pincel'}
            aria-pressed={currentTool === 'eraser'}
          >
            {currentTool === 'eraser' ? (
              <span className="text-xl">🧽</span>
            ) : (
              <span className="text-xl">🖌️</span>
            )}
          </IconButton>

          <IconButton
            onClick={onClear}
            disabled={isEmpty}
            aria-label="Limpar tudo"
            className="btn-icon"
          >
            <Trash2 size={20} />
          </IconButton>
        </div>
      </div>

      {/* Linha 2: Slider de tamanho */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400 w-10 text-right">
          {currentSize}px
        </span>
        <input
          type="range"
          min={Math.min(...brushSizes)}
          max={Math.max(...brushSizes)}
          value={currentSize}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none accent-primary-500"
          aria-label="Tamanho do pincel"
        />
      </div>
    </div>
  );
}

// ============================================
// BOTÃO DE ÍCONE
// ============================================

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

function IconButton({ children, className = '', disabled, ...props }: IconButtonProps) {
  return (
    <button
      className={cn(
        'p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm shadow-soft',
        'hover:bg-white dark:hover:bg-slate-700',
        'active:scale-95 transition-all',
        'disabled:opacity-30 disabled:cursor-not-allowed',
        'text-slate-700 dark:text-slate-300',
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}