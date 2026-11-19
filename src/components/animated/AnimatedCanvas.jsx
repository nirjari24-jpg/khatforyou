import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RotateCw,
  Trash2,
  Copy,
  Sparkles,
  Move,
  Maximize2,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Edit3,
  ZoomIn,
  ZoomOut,
  Maximize,
  Check,
  Palette,
  Upload,
  Layers,
  ChevronDown,
  MessageSquare
} from 'lucide-react';
import { SceneVisualLayer } from '../scenes/SceneVisualLayer';
import { FONTS, resolveFontFamily } from '../../data/templates';
import { processUploadedImage } from '../../services/imageService';
import { soundEngine } from '../../services/audioSynth';

export const AnimatedCanvas = ({
  scene,
  selectedElementId = null,
  onSelectElement,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  isPlaying = false,
  sceneLocalTime = 0,
  reducedMotion = false,
  selectedCharSlot = null,
  onSelectCharSlot = null,
  onUpdateSceneVisual = null,
  onOpenCharDrawer = null
}) => {
  const canvasRef = useRef(null);
  const [dragState, setDragState] = useState(null);
  const [editingTextId, setEditingTextId] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showFontPicker, setShowFontPicker] = useState(false);

  const elements = scene?.elements || [];
  const selectedElement = elements.find((el) => el.id === selectedElementId);

  const sceneChars = scene?.visual?.characters || [];
  const activeChar = selectedCharSlot !== null && selectedCharSlot !== undefined ? sceneChars[selectedCharSlot] : null;

  const handleStartCharMove = (e, charIdx, charData, currentX, currentBottom) => {
    if (isPlaying) return;
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
    if (clientX === undefined || clientY === undefined) return;

    soundEngine.playPop();
    if (onSelectCharSlot) onSelectCharSlot(charIdx);
    if (onSelectElement) onSelectElement(null);

    setDragState({
      mode: 'moveChar',
      charIndex: charIdx,
      startX: clientX,
      startY: clientY,
      origX: currentX,
      origBottom: currentBottom
    });
  };

  const handleFlipSelectedChar = () => {
    if (!activeChar || selectedCharSlot === null || !onUpdateSceneVisual) return;
    soundEngine.playPop();
    const currentFlip = activeChar.flip !== undefined ? Boolean(activeChar.flip) : (activeChar.position === 'right');
    const updated = sceneChars.map((c, i) => (i === selectedCharSlot ? { ...c, flip: !currentFlip } : c));
    onUpdateSceneVisual({ characters: updated });
  };

  const handleScaleSelectedChar = (delta) => {
    if (!activeChar || selectedCharSlot === null || !onUpdateSceneVisual) return;
    soundEngine.playPop();
    const curScale = typeof activeChar.scale === 'number' ? activeChar.scale : 1;
    const newScale = Math.max(0.5, Math.min(1.8, Math.round((curScale + delta) * 10) / 10));
    const updated = sceneChars.map((c, i) => (i === selectedCharSlot ? { ...c, scale: newScale } : c));
    onUpdateSceneVisual({ characters: updated });
  };

  const handleStartCharResize = (e, charIdx, charData, currentScale) => {
    if (isPlaying) return;
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
    if (clientY === undefined) return;

    soundEngine.playPop();
    if (onSelectCharSlot) onSelectCharSlot(charIdx);
    if (onSelectElement) onSelectElement(null);

    setDragState({
      mode: 'resizeChar',
      charIndex: charIdx,
      startY: clientY,
      origScale: typeof currentScale === 'number' ? currentScale : 1
    });
  };

  const handleSetSelectedCharScale = (newScale) => {
    if (!activeChar || selectedCharSlot === null || !onUpdateSceneVisual) return;
    const clamped = Math.max(0.5, Math.min(1.8, Math.round(newScale * 100) / 100));
    const updated = sceneChars.map((c, i) => (i === selectedCharSlot ? { ...c, scale: clamped } : c));
    onUpdateSceneVisual({ characters: updated });
  };

  // Keyboard shortcut listener: Delete / Backspace when element selected (not while typing)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedElementId || editingTextId) return;
      const isInput = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
      if (isInput) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onDeleteElement(selectedElementId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        onDuplicateElement(selectedElementId);
      } else if (e.key === 'Escape') {
        onSelectElement(null);
        setEditingTextId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementId, editingTextId, onDeleteElement, onDuplicateElement, onSelectElement]);

  // Pointer drag handler for moving, resizing, rotating
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
      const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
      if (clientX === undefined || clientY === undefined) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const deltaX = (clientX - dragState.startX) / zoomLevel;
      const deltaY = (clientY - dragState.startY) / zoomLevel;

      if (dragState.mode === 'move') {
        const deltaXPct = (deltaX / (rect.width / zoomLevel)) * 100;
        const deltaYPct = (deltaY / (rect.height / zoomLevel)) * 100;

        const newX = Math.max(5, Math.min(95, Math.round(dragState.origX + deltaXPct)));
        const newY = Math.max(5, Math.min(95, Math.round(dragState.origY + deltaYPct)));

        onUpdateElement(dragState.elId, { x: newX, y: newY });
      } else if (dragState.mode === 'moveChar') {
        const deltaXPct = (deltaX / (rect.width / zoomLevel)) * 100;
        const deltaYPct = (deltaY / (rect.height / zoomLevel)) * 100;

        const newX = Math.max(5, Math.min(95, Math.round(dragState.origX + deltaXPct)));
        const newBottom = Math.max(4, Math.min(50, Math.round(dragState.origBottom - deltaYPct)));

        const currentChars = scene?.visual?.characters || [];
        const updated = currentChars.map((c, i) => {
          if (i === dragState.charIndex) {
            return {
              ...c,
              x: newX,
              bottom: newBottom
            };
          }
          return c;
        });

        if (onUpdateSceneVisual) {
          onUpdateSceneVisual({ characters: updated });
        }
      } else if (dragState.mode === 'resizeChar') {
        const scaleDelta = (-deltaY / 140);
        const newScale = Math.max(0.5, Math.min(1.8, Math.round((dragState.origScale + scaleDelta) * 100) / 100));

        const currentChars = scene?.visual?.characters || [];
        const updated = currentChars.map((c, i) => {
          if (i === dragState.charIndex) {
            return {
              ...c,
              scale: newScale
            };
          }
          return c;
        });

        if (onUpdateSceneVisual) {
          onUpdateSceneVisual({ characters: updated });
        }
      } else if (dragState.mode === 'resize') {
        const corner = dragState.corner || 'se';
        let effDeltaX = deltaX;
        let effDeltaY = deltaY;

        if (corner === 'nw') {
          effDeltaX = -deltaX;
          effDeltaY = -deltaY;
        } else if (corner === 'ne') {
          effDeltaX = deltaX;
          effDeltaY = -deltaY;
        } else if (corner === 'sw') {
          effDeltaX = -deltaX;
          effDeltaY = deltaY;
        } else if (corner === 'w') {
          effDeltaX = -deltaX;
        } else if (corner === 'e') {
          effDeltaX = deltaX;
        }

        if (dragState.elType === 'text') {
          if (corner === 'e' || corner === 'w') {
            // Canva Side Pill Handle: Adjust width only to reflow & wrap text dynamically
            const newW = Math.max(80, Math.min((rect.width / zoomLevel) * 0.95, Math.round(dragState.origW + effDeltaX)));
            const deltaW = newW - dragState.origW;
            const deltaXPct = ((deltaW / 2) / (rect.width / zoomLevel)) * 100 * (corner === 'w' ? -1 : 1);
            const newX = Math.max(0, Math.min(100, Math.round(dragState.origX + deltaXPct)));
            onUpdateElement(dragState.elId, { width: newW, x: newX });
          } else {
            // Canva Corner Handle: Proportional font scale + box resize
            const newW = Math.max(80, Math.min((rect.width / zoomLevel) * 0.95, Math.round(dragState.origW + effDeltaX)));
            const scale = newW / dragState.origW;
            const newFontSize = Math.max(12, Math.min(64, Math.round(dragState.origFontSize * scale)));
            onUpdateElement(dragState.elId, { width: newW, fontSize: newFontSize });
          }
        } else if (dragState.elType === 'image') {
          const ratio = (dragState.origW || 220) / (dragState.origH || 220);
          const dominantDelta = Math.abs(effDeltaX) > Math.abs(effDeltaY) ? effDeltaX : effDeltaY * ratio;
          const newW = Math.max(60, Math.min((rect.width / zoomLevel) * 0.95, Math.round(dragState.origW + dominantDelta)));
          const newH = Math.max(60, Math.min((rect.height / zoomLevel) * 0.95, Math.round(newW / ratio)));
          onUpdateElement(dragState.elId, { width: newW, height: newH });
        } else if (dragState.elType === 'sticker') {
          const newW = Math.max(36, Math.min((rect.width / zoomLevel) * 0.8, Math.round(dragState.origW + effDeltaX)));
          const newFontSize = Math.max(20, Math.min(140, Math.round(newW * 0.75)));
          onUpdateElement(dragState.elId, { width: newW, height: newW, fontSize: newFontSize });
        } else {
          const newW = Math.max(50, Math.min((rect.width / zoomLevel) * 0.95, Math.round(dragState.origW + effDeltaX)));
          const newH = Math.max(30, Math.min((rect.height / zoomLevel) * 0.95, Math.round(dragState.origH + effDeltaY)));
          onUpdateElement(dragState.elId, { width: newW, height: newH });
        }
      } else if (dragState.mode === 'rotate') {
        const elXpx = (dragState.origX / 100) * (rect.width / zoomLevel);
        const elYpx = (dragState.origY / 100) * (rect.height / zoomLevel);

        const mouseXRel = (clientX - rect.left) / zoomLevel - elXpx;
        const mouseYRel = (clientY - rect.top) / zoomLevel - elYpx;

        let angle = Math.round((Math.atan2(mouseYRel, mouseXRel) * 180) / Math.PI) + 90;
        if (angle < 0) angle += 360;

        if (Math.abs(angle - 0) < 5 || Math.abs(angle - 360) < 5) angle = 0;
        else if (Math.abs(angle - 90) < 5) angle = 90;
        else if (Math.abs(angle - 180) < 5) angle = 180;
        else if (Math.abs(angle - 270) < 5) angle = 270;

        onUpdateElement(dragState.elId, { rotation: angle });
      }
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove);
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [dragState, zoomLevel, onUpdateElement]);

  const handleStartMove = (e, el) => {
    e.stopPropagation();
    if (editingTextId === el.id) return;
    onSelectElement(el.id);

    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    setDragState({
      mode: 'move',
      elId: el.id,
      startX: clientX,
      startY: clientY,
      origX: el.x || 50,
      origY: el.y || 50
    });
  };

  const handleStartResize = (e, el, corner = 'se') => {
    e.stopPropagation();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    setDragState({
      mode: 'resize',
      corner,
      elId: el.id,
      elType: el.type,
      startX: clientX,
      startY: clientY,
      origW: el.width || (el.type === 'image' ? 220 : el.type === 'text' ? 260 : 64),
      origH: el.height || (el.type === 'image' ? 220 : el.type === 'text' ? 70 : 64),
      origFontSize: el.fontSize || (el.type === 'text' ? 18 : 48)
    });
  };

  const handleStartRotate = (e, el) => {
    e.stopPropagation();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    setDragState({
      mode: 'rotate',
      elId: el.id,
      startX: clientX,
      startY: clientY,
      origX: el.x || 50,
      origY: el.y || 50
    });
  };

  // Typewriter text logic
  const renderTypewriterContent = (text = '', animDelay = 0, animDuration = 1.5) => {
    if (!isPlaying) return text;
    if (sceneLocalTime < animDelay) return '';
    const progress = Math.min(1, Math.max(0, (sceneLocalTime - animDelay) / Math.max(0.1, animDuration)));
    const charCount = Math.floor(progress * text.length);
    return text.substring(0, charCount);
  };

  // Replace photo for selected image
  const handleReplaceImage = async (e, elId) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processUploadedImage(file, 900, 0.9);
      onUpdateElement(elId, { content: processed.url });
      soundEngine.playPop();
    } catch (err) {
      console.error(err);
    }
  };

  const quickColorSwatches = [
    '#6e0d25', '#9a0002', '#3b0914', '#fffdf9',
    '#78350f', '#c81e3b', '#0284c7', '#166534',
    '#8b5cf6', '#d97706'
  ];

  const bgGradient = scene?.background?.gradient || 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)';
  const bgPattern = scene?.background?.pattern || 'gingham-pink';

  return (
    <div className="relative w-full flex flex-col items-center justify-center p-2 sm:p-4 select-none">
      {/* Canvas Viewport Zoom & Info Bar */}
      <div className="w-full max-w-[480px] flex items-center justify-between mb-2 px-1 text-xs text-[#883144]">
        <div className="flex items-center space-x-1.5 font-bold">
          <span className="px-2 py-0.5 rounded-full bg-[#fdeaea] text-[#9a0002] border border-[#f8c8ce] text-[11px]">
            Scene {scene?.order || 1}
          </span>
          <span className="text-[11px] truncate max-w-[180px] text-[#4a0717]">
            {scene?.visual?.locationName || scene?.title || 'Story Scene'}
          </span>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center space-x-1 bg-[#fffdf9] border border-[#ebdcd0] rounded-full px-2 py-0.5 shadow-2xs">
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.7, +(z - 0.1).toFixed(2)))}
            className="p-1 hover:text-[#9a0002] text-[#6e0d25] transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <span
            onClick={() => setZoomLevel(1)}
            className="text-[10px] font-mono cursor-pointer hover:underline px-1 font-semibold"
            title="Reset Zoom (100%)"
          >
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.4, +(z + 0.1).toFixed(2)))}
            className="p-1 hover:text-[#9a0002] text-[#6e0d25] transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Hero Canvas Container with Scaling */}
      <div
        style={{
          transform: `scale(${zoomLevel})`,
          transformOrigin: 'top center',
          transition: dragState ? 'none' : 'transform 0.2s ease-out'
        }}
        className="relative"
      >
        {/* Floating Contextual Toolbar (Floats directly above selected element) */}
        {selectedElement && !isPlaying && (
          <div
            className="absolute -top-13 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-1 bg-[#fffdf9]/95 backdrop-blur-md border border-[#ebdcd0] rounded-full px-2.5 py-1.5 shadow-xl animate-scaleUp text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {/* If Text Element */}
            {selectedElement.type === 'text' && (
              <>
                {/* Font Selector Trigger */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowFontPicker(!showFontPicker);
                      setShowColorPicker(false);
                    }}
                    className="flex items-center space-x-1 px-2 py-0.5 rounded-md hover:bg-[#faf4ec] text-[#6e0d25] font-bold text-[11px]"
                    title="Change font"
                  >
                    <Type className="w-3 h-3 text-[#9a0002]" />
                    <span className="truncate max-w-[80px]">
                      {FONTS.find((f) => f.family === resolveFontFamily(selectedElement.fontFamily) || f.id === selectedElement.fontFamily)?.name.split(' (')[0] || 'Font'}
                    </span>
                    <ChevronDown className="w-2.5 h-2.5 opacity-60" />
                  </button>

                  {/* Font Dropdown */}
                  {showFontPicker && (
                    <div className="absolute top-full left-0 mt-2 w-56 bg-[#fffdf9] border border-[#ebdcd0] rounded-xl shadow-xl p-1.5 z-50 space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
                      {FONTS.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => {
                            onUpdateElement(selectedElement.id, { fontFamily: f.family });
                            setShowFontPicker(false);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs truncate transition-colors ${
                            resolveFontFamily(selectedElement.fontFamily) === f.family
                              ? 'bg-[#fdeaea] text-[#9a0002] font-bold'
                              : 'hover:bg-[#faf4ec] text-[#4a0717]'
                          }`}
                        >
                          <span className="block text-[14px]" style={{ fontFamily: f.family }}>
                            {f.name}
                          </span>
                          <span className="block text-[9.5px] text-[#883144] opacity-80">
                            {f.style || f.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-4 w-px bg-[#ebdcd0]" />

                {/* Font Size Buttons */}
                <div className="flex items-center space-x-0.5">
                  <button
                    onClick={() => onUpdateElement(selectedElement.id, { fontSize: Math.max(10, (selectedElement.fontSize || 16) - 2) })}
                    className="w-5 h-5 rounded hover:bg-[#faf4ec] font-bold text-[#6e0d25] flex items-center justify-center text-xs"
                    title="Decrease font size"
                  >
                    -
                  </button>
                  <span className="text-[10px] font-mono px-1 font-semibold text-[#4a0717]">
                    {selectedElement.fontSize || 16}
                  </span>
                  <button
                    onClick={() => onUpdateElement(selectedElement.id, { fontSize: Math.min(60, (selectedElement.fontSize || 16) + 2) })}
                    className="w-5 h-5 rounded hover:bg-[#faf4ec] font-bold text-[#6e0d25] flex items-center justify-center text-xs"
                    title="Increase font size"
                  >
                    +
                  </button>
                </div>

                <div className="h-4 w-px bg-[#ebdcd0]" />

                {/* Color Swatch Trigger */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setShowColorPicker(!showColorPicker);
                      setShowFontPicker(false);
                    }}
                    className="w-5 h-5 rounded-full border border-black/20 shadow-2xs hover:scale-110 transition-transform flex items-center justify-center"
                    style={{ backgroundColor: selectedElement.color || '#4a0717' }}
                    title="Text color"
                  />

                  {/* Color Swatches Popover */}
                  {showColorPicker && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 p-2 bg-[#fffdf9] border border-[#ebdcd0] rounded-xl shadow-xl z-50 grid grid-cols-5 gap-1.5 w-36">
                      {quickColorSwatches.map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            onUpdateElement(selectedElement.id, { color: c });
                            setShowColorPicker(false);
                          }}
                          className="w-5 h-5 rounded-full border border-black/10 hover:scale-125 transition-transform"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-4 w-px bg-[#ebdcd0]" />

                {/* Typewriter Toggle */}
                <button
                  onClick={() => {
                    const isTypewriter = selectedElement.animation?.name === 'typewriter';
                    onUpdateElement(selectedElement.id, {
                      animation: {
                        ...(selectedElement.animation || {}),
                        name: isTypewriter ? 'fadeIn' : 'typewriter',
                        duration: 2.0
                      }
                    });
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all ${
                    selectedElement.animation?.name === 'typewriter'
                      ? 'bg-[#9a0002] text-white shadow-2xs'
                      : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fdeaea]'
                  }`}
                  title="Toggle typewriter effect"
                >
                  Typewriter
                </button>

                <div className="h-4 w-px bg-[#ebdcd0]" />

                {/* Edit Text inline */}
                <button
                  onClick={() => setEditingTextId(selectedElement.id)}
                  className="p-1 rounded-full hover:bg-[#faf4ec] text-[#6e0d25]"
                  title="Edit text"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* If Image Element */}
            {selectedElement.type === 'image' && (
              <>
                <label className="flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#faf4ec] hover:bg-[#fdeaea] text-[#9a0002] font-bold text-[10px] cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Replace Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleReplaceImage(e, selectedElement.id)}
                    className="hidden"
                  />
                </label>
                <div className="h-4 w-px bg-[#ebdcd0]" />
              </>
            )}

            {/* If Sticker Element */}
            {selectedElement.type === 'sticker' && (
              <>
                <div className="flex items-center space-x-0.5">
                  <button
                    onClick={() => onUpdateElement(selectedElement.id, { fontSize: Math.max(20, (selectedElement.fontSize || 48) - 6) })}
                    className="w-5 h-5 rounded hover:bg-[#faf4ec] font-bold text-[#6e0d25] flex items-center justify-center text-xs"
                    title="Smaller"
                  >
                    -
                  </button>
                  <span className="text-[10px] font-mono px-1 font-semibold text-[#4a0717]">
                    {selectedElement.fontSize || 48}px
                  </span>
                  <button
                    onClick={() => onUpdateElement(selectedElement.id, { fontSize: Math.min(120, (selectedElement.fontSize || 48) + 6) })}
                    className="w-5 h-5 rounded hover:bg-[#faf4ec] font-bold text-[#6e0d25] flex items-center justify-center text-xs"
                    title="Larger"
                  >
                    +
                  </button>
                </div>
                <div className="h-4 w-px bg-[#ebdcd0]" />
              </>
            )}

            {/* Common: Duplicate & Delete */}
            <button
              onClick={() => onDuplicateElement(selectedElement.id)}
              className="p-1 rounded-full hover:bg-[#faf4ec] text-[#6e0d25]"
              title="Duplicate (Ctrl+D)"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDeleteElement(selectedElement.id)}
              className="p-1 rounded-full hover:bg-red-50 text-red-600"
              title="Delete (Del)"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Floating Quick Action Bar for Active Character on Canvas */}
        {!selectedElement && activeChar && !isPlaying && (
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 z-30 bg-[#fffdf9]/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#ebdcd0] shadow-xl flex items-center space-x-2 text-xs text-[#6e0d25] animate-scaleUp">
            <div className="flex items-center space-x-1.5 pr-2 border-r border-[#ebdcd0]">
              <Move className="w-3.5 h-3.5 text-[#9a0002]" />
              <span className="font-bold text-[11px] text-[#6e0d25]">Char {selectedCharSlot + 1}</span>
              <span className="text-[10px] text-[#883144] font-mono bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0]/70">
                {activeChar.x ?? (selectedCharSlot === 0 ? 26 : 66)}%, {activeChar.bottom ?? 14}%
              </span>
            </div>

            <button
              onClick={handleFlipSelectedChar}
              className="px-2 py-0.5 rounded-md hover:bg-[#faf4ec] text-[#6e0d25] font-semibold text-[11px] flex items-center space-x-1 transition-colors"
              title="Flip Facing Direction"
            >
              <RotateCw className="w-3 h-3 text-[#9a0002]" />
              <span>Flip</span>
            </button>

            {/* Quick Speech Bubble Button */}
            <button
              onClick={() => {
                soundEngine.playPop();
                const curBubble = activeChar?.speechBubble;
                const willEnable = !curBubble || !curBubble.enabled || !curBubble.text;
                const updated = sceneChars.map((c, i) => {
                  if (i === selectedCharSlot) {
                    return {
                      ...c,
                      speechBubble: {
                        enabled: willEnable,
                        text: willEnable ? (curBubble?.text || 'I love you 💕') : '',
                        type: curBubble?.type || 'speech',
                        delay: curBubble?.delay ?? 0.8
                      }
                    };
                  }
                  return c;
                });
                if (onUpdateSceneVisual) onUpdateSceneVisual({ characters: updated });
                if (onOpenCharDrawer) onOpenCharDrawer();
              }}
              className={`px-2 py-0.5 rounded-md font-semibold text-[11px] flex items-center space-x-1 transition-colors ${
                activeChar?.speechBubble?.enabled && activeChar?.speechBubble?.text
                  ? 'bg-[#9a0002] text-white shadow-xs'
                  : 'hover:bg-[#faf4ec] text-[#6e0d25]'
              }`}
              title="Add or Edit Storybook Speech Bubble for this Character"
            >
              <MessageSquare className="w-3 h-3" />
              <span>{activeChar?.speechBubble?.enabled && activeChar?.speechBubble?.text ? 'Bubble 💬' : '+ Bubble 💬'}</span>
            </button>

            {/* Direct Size Controls with Slider & Quick Steppers */}
            <div className="flex items-center space-x-1.5 pl-1 pr-1.5 py-0.5 rounded-lg bg-[#faf4ec] border border-[#ebdcd0]/70">
              <span className="text-[10px] font-bold text-[#883144]">Size:</span>
              <button
                onClick={() => handleScaleSelectedChar(-0.1)}
                className="w-5 h-5 rounded hover:bg-[#fffdf9] font-bold text-[#6e0d25] flex items-center justify-center text-xs border border-transparent hover:border-[#ebdcd0]"
                title="Smaller Size (-10%)"
              >
                -
              </button>
              <input
                type="range"
                min="50"
                max="180"
                step="5"
                value={Math.round((activeChar.scale || 1) * 100)}
                onChange={(e) => handleSetSelectedCharScale(Number(e.target.value) / 100)}
                className="w-16 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
                title="Drag to adjust character scale"
              />
              <button
                onClick={() => handleScaleSelectedChar(0.1)}
                className="w-5 h-5 rounded hover:bg-[#fffdf9] font-bold text-[#6e0d25] flex items-center justify-center text-xs border border-transparent hover:border-[#ebdcd0]"
                title="Larger Size (+10%)"
              >
                +
              </button>
              <span className="text-[10px] font-mono px-1 font-bold text-[#9a0002] min-w-[32px] text-center">
                {Math.round((activeChar.scale || 1) * 100)}%
              </span>
            </div>

            {/* Quick Size Presets */}
            <div className="flex items-center space-x-1">
              {[
                { label: 'S', scale: 0.8, tip: 'Small (80%)' },
                { label: 'M', scale: 1.0, tip: 'Normal (100%)' },
                { label: 'L', scale: 1.3, tip: 'Large (130%)' }
              ].map((sz) => (
                <button
                  key={sz.label}
                  onClick={() => handleSetSelectedCharScale(sz.scale)}
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold transition-all ${
                    Math.abs((activeChar.scale || 1) - sz.scale) < 0.08
                      ? 'bg-[#9a0002] text-white'
                      : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#ebdcd0]'
                  }`}
                  title={sz.tip}
                >
                  {sz.label}
                </button>
              ))}
            </div>

            {onOpenCharDrawer && (
              <button
                onClick={onOpenCharDrawer}
                className="ml-0.5 px-2.5 py-0.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-[10px] transition-colors shadow-xs"
              >
                All Controls
              </button>
            )}
          </div>
        )}

        {/* The Card/Scene Visual Canvas */}
        <div
          ref={canvasRef}
          id="animated-card-stage"
          onClick={() => {
            onSelectElement(null);
            setEditingTextId(null);
            setShowColorPicker(false);
            setShowFontPicker(false);
          }}
          className="relative w-[340px] sm:w-[380px] md:w-[420px] aspect-[420/580] max-h-[calc(100vh-220px)] rounded-3xl overflow-hidden shadow-2xl border-4 border-[#fffdf9] select-none group"
          style={{
            aspectRatio: '420 / 580',
            background: bgGradient
          }}
        >
          {/* Background Gingham Layer */}
          <div
            className={`absolute inset-0 pointer-events-none opacity-25 z-0 ${
              bgPattern === 'gingham-red'
                ? 'bg-gingham-red'
                : bgPattern === 'gingham-vanilla'
                ? 'bg-gingham-vanilla'
                : 'bg-gingham-pink'
            }`}
          />

          {/* Illustrated Animated Scene Visual Layer (Background, Characters, Props, Weather) */}
          <SceneVisualLayer
            visual={scene?.visual}
            isPlaying={isPlaying}
            sceneLocalTime={sceneLocalTime}
            reducedMotion={reducedMotion}
            interactiveCharacters={!isPlaying}
            selectedCharIndex={selectedCharSlot}
            onSelectCharacter={(idx) => {
              if (onSelectCharSlot) onSelectCharSlot(idx);
              onSelectElement(null);
            }}
            onCharDragStart={handleStartCharMove}
            onCharResizeStart={handleStartCharResize}
            onOpenCharDrawer={(cIdx) => {
              if (typeof cIdx === 'number' && onSelectCharSlot) {
                onSelectCharSlot(cIdx);
              }
              if (onOpenCharDrawer) onOpenCharDrawer();
            }}
          />

          {/* Decorative Vintage Scallop Edge */}
          <div className="absolute inset-3 rounded-2xl border-2 border-dashed border-[#f8c8ce]/70 pointer-events-none z-10" />

          {/* Elements Rendering on Canvas */}
          {elements.map((el) => {
            const isSelected = selectedElementId === el.id;
            const anim = el.animation || { name: 'fadeIn', delay: 0.2, duration: 0.8, loop: false };
            const animDelay = anim.delay || 0;
            const animDuration = anim.duration || 0.8;

            // Visibility calculation during playback
            const isVisible = !isPlaying || sceneLocalTime >= animDelay;
            const opacity = isVisible ? 1 : 0;

            // Loop animation class
            let loopClass = '';
            if (anim.loop || anim.name === 'float') loopClass = 'anim-loop-float';
            else if (anim.name === 'wiggle') loopClass = 'anim-loop-wiggle';
            else if (anim.name === 'sparkle') loopClass = 'anim-loop-sparkle';

            const isEditing = editingTextId === el.id;

            return (
              <div
                key={el.id}
                onMouseDown={(e) => {
                  if (isEditing) return;
                  handleStartMove(e, el);
                }}
                onTouchStart={(e) => {
                  if (isEditing) return;
                  handleStartMove(e, el);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement(el.id);
                }}
                onDoubleClick={(e) => {
                  if (el.type === 'text') {
                    e.stopPropagation();
                    onSelectElement(el.id);
                    setEditingTextId(el.id);
                  }
                }}
                className={`absolute transition-opacity duration-300 ${
                  isSelected ? 'z-30 cursor-grab active:cursor-grabbing' : 'z-20 cursor-pointer'
                } ${isEditing ? 'cursor-text' : ''} ${loopClass}`}
                style={{
                  left: `${el.x || 50}%`,
                  top: `${el.y || 50}%`,
                  maxWidth: '360px',
                  width: el.width ? `${el.width}px` : 'fit-content',
                  transform: `translate(-50%, -50%) rotate(${el.rotation || 0}deg)`,
                  opacity: isPlaying ? opacity : 1
                }}
              >
                {/* Top Quick Drag & Delete Badge for Instant Control */}
                {isSelected && !isPlaying && !isEditing && (
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center space-x-1.5 z-40 whitespace-nowrap select-none">
                    <div
                      onMouseDown={(e) => handleStartMove(e, el)}
                      onTouchStart={(e) => handleStartMove(e, el)}
                      className="flex items-center space-x-1 px-2.5 py-0.5 bg-[#9a0002] text-white rounded-full text-[10px] font-bold cursor-grab active:cursor-grabbing shadow-md hover:scale-105 transition-transform"
                      title="Click and drag to reposition anywhere on the scene"
                    >
                      <Move className="w-2.5 h-2.5" />
                      <span>Drag</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteElement(el.id);
                      }}
                      className="p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md hover:scale-110 transition-transform"
                      title="Delete this element (Del)"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}

                {/* Element Content Box */}
                <div className="relative w-full h-full">
                  {el.type === 'text' && (
                    <div
                      style={{
                        fontFamily: resolveFontFamily(el.fontFamily),
                        fontSize: `${el.fontSize || 18}px`,
                        color: el.color || '#4a0717',
                        textAlign: el.textAlign || 'center',
                        fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                        fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal'),
                        lineHeight: 1.35
                      }}
                      className={`relative px-2 py-1 break-words transition-all ${
                        el.bubbleStyle === 'speech'
                          ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-2xl shadow-md p-2.5 backdrop-blur-xs'
                          : el.bubbleStyle === 'heart'
                          ? 'bg-[#fdeaea] border-2 border-[#e11d48] text-[#9a0002] rounded-2xl shadow-md p-2.5'
                          : el.bubbleStyle === 'thought'
                          ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-3xl shadow-md p-2.5'
                          : 'bg-transparent border-0 shadow-none'
                      }`}
                    >
                      {/* Optional Pointer Tail if styled as speech/dialogue bubble */}
                      {el.bubbleStyle === 'speech' && (
                        <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fffdf9] border-[#6e0d25]" />
                      )}
                      {el.bubbleStyle === 'heart' && (
                        <>
                          <span className="absolute -top-2.5 -right-2 text-xs select-none">💖</span>
                          <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fdeaea] border-[#e11d48]" />
                        </>
                      )}
                      {el.bubbleStyle === 'thought' && (
                        <div className="absolute left-1/2 -bottom-3 -translate-x-1/2 flex flex-col items-center space-y-0.5">
                          <div className="w-2 h-2 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                          <div className="w-1.5 h-1.5 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                        </div>
                      )}

                      {isEditing ? (
                        <div className="relative inline-block min-w-[50px] max-w-[340px]">
                          {/* Ghost text sizer that dynamically expands width & height to words */}
                          <div
                            className="invisible whitespace-pre-wrap break-words px-1"
                            style={{
                              fontFamily: resolveFontFamily(el.fontFamily),
                              fontSize: `${el.fontSize || 18}px`,
                              fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                              fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal'),
                              textAlign: el.textAlign || 'center',
                              lineHeight: 1.35
                            }}
                          >
                            {(el.content || '') + '\u200B'}
                          </div>
                          <textarea
                            autoFocus
                            value={el.content !== undefined ? el.content : ''}
                            onChange={(e) => onUpdateElement(el.id, { content: e.target.value })}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            onBlur={() => setEditingTextId(null)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.stopPropagation();
                                setEditingTextId(null);
                              }
                            }}
                            placeholder="Type words..."
                            style={{
                              fontFamily: resolveFontFamily(el.fontFamily),
                              fontSize: `${el.fontSize || 18}px`,
                              color: el.color || '#4a0717',
                              textAlign: el.textAlign || 'center',
                              fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                              fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal'),
                              lineHeight: 1.35
                            }}
                            className="absolute inset-0 w-full h-full bg-transparent border-0 focus:outline-none resize-none select-text p-0 m-0 overflow-hidden"
                          />
                        </div>
                      ) : (
                        <p
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            onSelectElement(el.id);
                            setEditingTextId(el.id);
                          }}
                          style={{
                            textAlign: el.textAlign || 'center',
                            fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                            fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal')
                          }}
                          className="whitespace-pre-wrap break-words font-medium cursor-pointer px-1 min-w-[40px] max-w-[340px] select-none bg-transparent"
                        >
                          {anim.name === 'typewriter'
                            ? renderTypewriterContent(el.content, animDelay, animDuration)
                            : el.content || 'Your sweet text...'}
                        </p>
                      )}
                    </div>
                  )}

                  {el.type === 'sticker' && (
                    <div className="flex items-center justify-center p-1 hover:scale-105 transition-transform">
                      <span
                        className="select-none leading-none drop-shadow-md"
                        style={{ fontSize: `${el.fontSize || 48}px` }}
                      >
                        {el.content || ''}
                      </span>
                    </div>
                  )}

                  {el.type === 'image' && (
                    <div className="p-2 rounded-2xl bg-[#fffdf9] border-2 border-[#f8c8ce] shadow-md flex flex-col items-center w-full h-full">
                      <img
                        src={el.content}
                        alt="Photo"
                        className="w-full h-full rounded-xl object-cover"
                        draggable={false}
                      />
                      {el.caption && (
                        <p className="font-handwritten text-xs text-[#9a0002] font-bold mt-1 text-center truncate w-full">
                          {el.caption}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Selection Outline & Transformation Controls */}
                {isSelected && !isPlaying && (
                  <>
                    <div className="absolute -inset-1 border-2 border-[#9a0002] rounded-xl pointer-events-none ring-2 ring-[#9a0002]/20 border-dashed" />

                    {/* Floating Action Toolbar */}
                    <div
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className={`absolute ${
                        (el.y || 50) < 22 ? 'top-[calc(100%+14px)]' : '-top-14'
                      } left-1/2 -translate-x-1/2 flex items-center space-x-1.5 bg-[#fffdf9]/95 backdrop-blur-md border border-[#ebdcd0] rounded-full px-3 py-1.5 shadow-2xl z-50 whitespace-nowrap text-xs text-[#4a0717]`}
                    >
                      <span
                        onMouseDown={(e) => handleStartMove(e, el)}
                        onTouchStart={(e) => handleStartMove(e, el)}
                        className="text-[#883144] cursor-grab active:cursor-grabbing flex items-center p-1 hover:bg-[#faf4ec] rounded-full"
                        title="Drag element to place"
                      >
                        <Move className="w-3.5 h-3.5" />
                      </span>

                      {/* TEXT CONTROLS */}
                      {el.type === 'text' && (
                        <>
                          {/* Edit Text Button */}
                          <button
                            onClick={() => setEditingTextId(el.id)}
                            className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] text-[#9a0002] font-bold text-[11px] transition-colors shadow-xs"
                            title="Edit text content (or double-click text)"
                          >
                            <Edit3 className="w-3 h-3 text-[#9a0002]" />
                            <span>Edit</span>
                          </button>

                          <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-full px-2 py-0.5 border border-[#ebdcd0]">
                            <button
                              onClick={() => {
                                const newSz = Math.max(12, (el.fontSize || 18) - 2);
                                onUpdateElement(el.id, { fontSize: newSz });
                              }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                              title="Decrease font size"
                            >
                              -
                            </button>
                            <span className="text-xs font-bold px-1 text-[#4a0717] min-w-[28px] text-center font-mono">
                              {el.fontSize || 18}px
                            </span>
                            <button
                              onClick={() => {
                                const newSz = Math.min(64, (el.fontSize || 18) + 2);
                                onUpdateElement(el.id, { fontSize: newSz });
                              }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                              title="Increase font size"
                            >
                              +
                            </button>
                          </div>

                          {/* Cute Fonts Select Dropdown */}
                          <select
                            value={resolveFontFamily(el.fontFamily)}
                            onChange={(e) => onUpdateElement(el.id, { fontFamily: e.target.value })}
                            className="bg-[#faf4ec] border border-[#ebdcd0] rounded-full px-2 py-0.5 text-xs font-medium text-[#4a0717] focus:outline-none max-w-[130px] truncate"
                            title="Select Cute Font"
                          >
                            {FONTS.map((f) => (
                              <option key={f.id} value={f.family} style={{ fontFamily: f.family }}>
                                {f.name}
                              </option>
                            ))}
                          </select>

                          {/* Bubble Style / Tail Toggle */}
                          <button
                            onClick={() => {
                              soundEngine.playPop();
                              const nextStyle = !el.bubbleStyle ? 'speech' : (el.bubbleStyle === 'speech' ? 'heart' : (el.bubbleStyle === 'heart' ? 'thought' : null));
                              onUpdateElement(el.id, { bubbleStyle: nextStyle });
                            }}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center space-x-1 border transition-all ${
                              el.bubbleStyle
                                ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-xs'
                                : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fffdf9]'
                            }`}
                            title="Turn this text box into a comic speech bubble with a tail"
                          >
                            <span>
                              {el.bubbleStyle === 'speech' ? 'Tail 💬' : el.bubbleStyle === 'heart' ? 'Heart 💖' : el.bubbleStyle === 'thought' ? 'Cloud 💭' : '+ Tail 💬'}
                            </span>
                          </button>

                          {/* Transfer this text into Character Speech Bubble */}
                          {sceneChars.length > 0 && (
                            <button
                              onClick={() => {
                                soundEngine.playPop();
                                const targetIdx = selectedCharSlot !== null && selectedCharSlot !== undefined ? selectedCharSlot : 0;
                                const updatedChars = sceneChars.map((c, i) => {
                                  if (i === targetIdx) {
                                    return {
                                      ...c,
                                      speechBubble: {
                                        enabled: true,
                                        text: el.content || 'Hey there! 💕',
                                        type: el.bubbleStyle || 'speech',
                                        delay: 0.8
                                      }
                                    };
                                  }
                                  return c;
                                });
                                if (onUpdateSceneVisual) onUpdateSceneVisual({ characters: updatedChars });
                                if (onDeleteElement) onDeleteElement(el.id);
                                if (onSelectCharSlot) onSelectCharSlot(targetIdx);
                              }}
                              className="px-2.5 py-0.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] text-[#9a0002] font-bold text-[11px] flex items-center space-x-1 border border-[#f8c8ce] transition-all shadow-xs"
                              title="Attach this text directly above the character's head as a speech bubble"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9a0002]" />
                              <span>Make Char Dialogue 💬</span>
                            </button>
                          )}
                        </>
                      )}

                      {/* IMAGE CONTROLS */}
                      {el.type === 'image' && (
                        <>
                          <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-full px-2 py-0.5 border border-[#ebdcd0]">
                            <button
                              onClick={() => {
                                const curW = el.width || 220;
                                const curH = el.height || 220;
                                const newW = Math.max(80, curW - 20);
                                const newH = Math.max(80, Math.round(curH * (newW / curW)));
                                onUpdateElement(el.id, { width: newW, height: newH });
                              }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                              title="Smaller photo"
                            >
                              -
                            </button>
                            <span className="text-xs font-bold px-1 text-[#4a0717] min-w-[38px] text-center font-mono">
                              {Math.round(el.width || 220)}px
                            </span>
                            <button
                              onClick={() => {
                                const curW = el.width || 220;
                                const curH = el.height || 220;
                                const newW = Math.min(420, curW + 20);
                                const newH = Math.min(420, Math.round(curH * (newW / curW)));
                                onUpdateElement(el.id, { width: newW, height: newH });
                              }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                              title="Larger photo"
                            >
                              +
                            </button>
                          </div>

                          <label className="cursor-pointer px-2.5 py-1 rounded-full bg-[#fdeaea] text-[#9a0002] font-bold text-xs hover:bg-[#fad4dc] transition-colors flex items-center space-x-1">
                            <Upload className="w-3 h-3" />
                            <span>Replace</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const processed = await processUploadedImage(file, 900, 0.85);
                                onUpdateElement(el.id, { content: processed.url });
                              }}
                            />
                          </label>
                        </>
                      )}

                      {/* STICKER CONTROLS */}
                      {el.type === 'sticker' && (
                        <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-full px-2 py-0.5 border border-[#ebdcd0]">
                          <button
                            onClick={() => {
                              const newSz = Math.max(20, (el.fontSize || 48) - 6);
                              onUpdateElement(el.id, { fontSize: newSz, width: newSz * 1.3, height: newSz * 1.3 });
                            }}
                            className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                            title="Smaller sticker"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold px-1 text-[#4a0717] font-mono">
                            {el.fontSize || 48}px
                          </span>
                          <button
                            onClick={() => {
                              const newSz = Math.min(140, (el.fontSize || 48) + 6);
                              onUpdateElement(el.id, { fontSize: newSz, width: newSz * 1.3, height: newSz * 1.3 });
                            }}
                            className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                            title="Larger sticker"
                          >
                            +
                          </button>
                        </div>
                      )}

                      <div className="w-px h-3.5 bg-[#ebdcd0]" />

                      {onDuplicateElement && (
                        <button
                          onClick={() => onDuplicateElement(el.id)}
                          className="p-1 rounded-full hover:bg-[#fdeaea] text-[#6e0d25] transition-colors"
                          title="Duplicate Element"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {onDeleteElement && (
                        <button
                          onClick={() => onDeleteElement(el.id)}
                          className="p-1 rounded-full hover:bg-[#ffe5e5] text-[#9a0002] transition-colors"
                          title="Delete Element"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Canva Selection Handles (Hidden while typing) */}
                    {!isEditing && (
                      <>
                        {/* 2 Canva Side Pill Handles for Text Elements */}
                        {el.type === 'text' && (
                          <>
                            {/* Left Side Pill Handle */}
                            <div
                              onMouseDown={(e) => handleStartResize(e, el, 'w')}
                              onTouchStart={(e) => handleStartResize(e, el, 'w')}
                              className="absolute -left-2 top-1/2 -translate-y-1/2 w-2 h-6 bg-white border-2 border-[#9a0002] rounded-full cursor-ew-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                              title="Drag side to adjust width & text wrapping"
                            >
                              <div className="w-0.5 h-3 bg-[#9a0002] rounded-full" />
                            </div>

                            {/* Right Side Pill Handle */}
                            <div
                              onMouseDown={(e) => handleStartResize(e, el, 'e')}
                              onTouchStart={(e) => handleStartResize(e, el, 'e')}
                              className="absolute -right-2 top-1/2 -translate-y-1/2 w-2 h-6 bg-white border-2 border-[#9a0002] rounded-full cursor-ew-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                              title="Drag side to adjust width & text wrapping"
                            >
                              <div className="w-0.5 h-3 bg-[#9a0002] rounded-full" />
                            </div>

                            {/* Quick Double-Click to Type Badge */}
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTextId(el.id);
                              }}
                              className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#fffdf9]/95 border border-[#ebdcd0] text-[#6e0d25] hover:text-[#9a0002] text-[10px] font-bold shadow-md cursor-pointer flex items-center space-x-1 z-40 whitespace-nowrap active:scale-95 transition-all select-none"
                              title="Double-click or click here to type"
                            >
                              <Edit3 className="w-2.5 h-2.5 text-[#9a0002]" />
                              <span>Double-click to type</span>
                            </div>
                          </>
                        )}

                        {/* 4 Corner Resize Handles */}
                        <div
                          onMouseDown={(e) => handleStartResize(e, el, 'se')}
                          onTouchStart={(e) => handleStartResize(e, el, 'se')}
                          className="absolute -bottom-2 -right-2 w-4.5 h-4.5 bg-white border-2 border-[#9a0002] rounded-full cursor-se-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                          title={el.type === 'text' ? 'Drag corner to scale text size' : 'Drag to resize'}
                        >
                          <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                        </div>
                        <div
                          onMouseDown={(e) => handleStartResize(e, el, 'nw')}
                          onTouchStart={(e) => handleStartResize(e, el, 'nw')}
                          className="absolute -top-2 -left-2 w-4.5 h-4.5 bg-white border-2 border-[#9a0002] rounded-full cursor-nw-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                          title={el.type === 'text' ? 'Drag corner to scale text size' : 'Drag to resize'}
                        >
                          <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                        </div>
                        <div
                          onMouseDown={(e) => handleStartResize(e, el, 'ne')}
                          onTouchStart={(e) => handleStartResize(e, el, 'ne')}
                          className="absolute -top-2 -right-2 w-4.5 h-4.5 bg-white border-2 border-[#9a0002] rounded-full cursor-ne-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                          title={el.type === 'text' ? 'Drag corner to scale text size' : 'Drag to resize'}
                        >
                          <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                        </div>
                        <div
                          onMouseDown={(e) => handleStartResize(e, el, 'sw')}
                          onTouchStart={(e) => handleStartResize(e, el, 'sw')}
                          className="absolute -bottom-2 -left-2 w-4.5 h-4.5 bg-white border-2 border-[#9a0002] rounded-full cursor-sw-resize shadow-md hover:scale-125 transition-transform flex items-center justify-center z-40"
                          title={el.type === 'text' ? 'Drag corner to scale text size' : 'Drag to resize'}
                        >
                          <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                        </div>

                        {/* Rotate Handle (Top-Center) */}
                        <div
                          onMouseDown={(e) => handleStartRotate(e, el)}
                          onTouchStart={(e) => handleStartRotate(e, el)}
                          className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 bg-[#fffdf9] border-2 border-[#9a0002] text-[#9a0002] rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md hover:scale-125 transition-transform z-40"
                          title="Drag to rotate"
                        >
                          <RotateCw className="w-2.5 h-2.5" />
                        </div>
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-[#9a0002]" />
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
