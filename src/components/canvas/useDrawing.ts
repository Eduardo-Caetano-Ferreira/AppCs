// ============================================
// HOOK DE DESENHO (CANVAS) - MOODLINK
// ============================================

import { useRef, useCallback, useState, useEffect } from 'react';
import { CANVAS_COLORS, BRUSH_SIZES as CANVAS_BRUSH_SIZES } from '@/lib/constants';
import type { MoodEmoji } from '@/lib/types';

interface Point {
  x: number;
  y: number;
  pressure?: number;
}

interface Stroke {
  points: Point[];
  color: string;
  size: number;
  tool: 'brush' | 'eraser';
}

interface UseDrawingOptions {
  width: number;
  height: number;
  backgroundColor?: string;
  onChange?: (dataUrl: string) => void;
}

export function useDrawing({
  width,
  height,
  backgroundColor = 'transparent',
  onChange,
}: UseDrawingOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Estado das ferramentas
  const [currentColor, setCurrentColor] = useState<string>(CANVAS_COLORS[0].hex);
  const [currentSize, setCurrentSize] = useState<number>(CANVAS_BRUSH_SIZES[2]); // 6
  const [currentTool, setCurrentTool] = useState<'brush' | 'eraser'>('brush');
  const [isDrawing, setIsDrawing] = useState(false);

  // Histórico para undo/redo
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const maxHistory = 30;

  // Referência para o stroke atual
  const currentStrokeRef = useRef<Stroke | null>(null);
  const isComposingRef = useRef(false);

  // Inicializar canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) return;

    ctxRef.current = ctx;

    // Configurações de qualidade
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Fundo
    if (backgroundColor !== 'transparent') {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    // Salvar estado inicial
    saveToHistory();

    // Redimensionar se necessário
    const handleResize = () => {
      const dataUrl = canvas.toDataURL();
      canvas.width = width;
      canvas.height = height;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Restaurar conteúdo
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
        saveToHistory();
      };
      img.src = dataUrl;
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [width, height, backgroundColor]);

  // Salvar no histórico
  const saveToHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL();
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(dataUrl);
      if (newHistory.length > maxHistory) newHistory.shift();
      return newHistory;
    });
    setHistoryIndex(prev => Math.min(prev + 1, maxHistory - 1));
  }, [historyIndex]);

  // Undo
  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;

    setHistoryIndex(prev => prev - 1);
    const dataUrl = history[historyIndex - 1];
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (backgroundColor !== 'transparent') {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  }, [history, historyIndex, backgroundColor]);

  // Redo
  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;

    setHistoryIndex(prev => prev + 1);
    const dataUrl = history[historyIndex + 1];
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (backgroundColor !== 'transparent') {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  }, [history, historyIndex, backgroundColor]);

  // Limpar canvas
  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (backgroundColor !== 'transparent') {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    saveToHistory();
  }, [backgroundColor, saveToHistory]);

  // Obter data URL
  const getDataUrl = useCallback(() => {
    return canvasRef.current?.toDataURL('image/png') || '';
  }, []);

  // Obter thumbnail
  const getThumbnail = useCallback((size = 128) => {
    const canvas = canvasRef.current;
    if (!canvas) return '';

    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = size;
    thumbCanvas.height = size;
    const thumbCtx = thumbCanvas.getContext('2d')!;

    // Calcular proporção
    const scale = Math.min(size / canvas.width, size / canvas.height);
    const w = canvas.width * scale;
    const h = canvas.height * scale;
    const x = (size - w) / 2;
    const y = (size - h) / 2;

    thumbCtx.fillStyle = backgroundColor === 'transparent' ? 'white' : backgroundColor;
    thumbCtx.fillRect(0, 0, size, size);
    thumbCtx.drawImage(canvas, x, y, w, h);

    return thumbCanvas.toDataURL('image/png', 0.7);
  }, [backgroundColor]);

  // Verificar se canvas está vazio
  const isEmpty = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return true;

    const ctx = canvas.getContext('2d');
    if (!ctx) return true;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Verificar se há pixels não transparentes (ou diferentes do background)
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) return false; // Alpha > 0
    }
    return true;
  }, []);

  // ============================================
  // EVENT HANDLERS
  // ============================================

  const getPoint = useCallback((e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
      pressure: 'pressure' in e ? (e as any).pressure : 1,
    };
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const ctx = ctxRef.current;
    if (!ctx) return;

    const point = getPoint(e);
    setIsDrawing(true);

    currentStrokeRef.current = {
      points: [point],
      color: currentTool === 'eraser' ? 'rgba(0,0,0,0)' : currentColor,
      size: currentSize,
      tool: currentTool,
    };

    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.strokeStyle = currentStrokeRef.current.color;
    ctx.lineWidth = currentStrokeRef.current.size;
    ctx.globalCompositeOperation = currentTool === 'eraser' ? 'destination-out' : 'source-over';
  }, [getPoint, currentColor, currentSize, currentTool]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();

    const ctx = ctxRef.current;
    const stroke = currentStrokeRef.current;
    if (!ctx || !stroke) return;

    const point = getPoint(e);
    stroke.points.push(point);

    // Suavização com quadraticCurveTo
    if (stroke.points.length > 2) {
      const p1 = stroke.points[stroke.points.length - 2];
      const p2 = stroke.points[stroke.points.length - 1];
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;

      ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX, midY);
    } else {
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
    }
  }, [isDrawing, getPoint]);

  const stopDrawing = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const ctx = ctxRef.current;
    const stroke = currentStrokeRef.current;
    if (!ctx || !stroke || stroke.points.length < 2) return;

    // Finalizar stroke
    ctx.stroke();
    currentStrokeRef.current = null;
    saveToHistory();
    onChange?.(getDataUrl());
  }, [isDrawing, saveToHistory, onChange, getDataUrl]);

  // Event handlers para anexar ao canvas
  const handlers = {
    onMouseDown: startDrawing,
    onMouseMove: draw,
    onMouseUp: stopDrawing,
    onMouseLeave: stopDrawing,
    onTouchStart: startDrawing,
    onTouchMove: draw,
    onTouchEnd: stopDrawing,
    onTouchCancel: stopDrawing,
  };

  return {
    canvasRef,
    handlers,
    // Estado
    currentColor,
    setCurrentColor,
    currentSize,
    setCurrentSize,
    currentTool,
    setCurrentTool,
    isDrawing,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    isEmpty: isEmpty(),
    // Ações
    undo,
    redo,
    clear,
    getDataUrl,
    getThumbnail,
    // Constantes
    colors: [...CANVAS_COLORS],
    brushSizes: [...CANVAS_BRUSH_SIZES],
  };
}