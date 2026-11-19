import React, { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCw,
  Move,
  Sparkles,
  Heart,
  Maximize2,
  Check,
  Type,
  Upload,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Edit3
} from 'lucide-react';
import { FONTS, resolveFontFamily } from '../data/templates';
import { processUploadedImage } from '../services/imageService';

export const InteractiveCanvas = ({
  pageId = 'front',
  theme = {},
  font = {},
  templateImage = null,
  elements = [],
  selectedElementId = null,
  onSelectElement,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onReorderElement,
  isInteractive = true,
  cardType = 'greeting'
}) => {
  const canvasRef = useRef(null);
  const [dragState, setDragState] = useState(null); // { mode: 'move' | 'resize' | 'rotate', elId, startX, startY, origX, origY, origW, origH, origRot }
  const [editingTextId, setEditingTextId] = useState(null);

  // Filter elements belonging to the current active page
  const pageElements = elements.filter((el) => (el.side || 'front') === pageId);

  // Mouse & Touch Drag Handler
  useEffect(() => {
    if (!dragState || !isInteractive) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
      const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
      if (clientX === undefined || clientY === undefined) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const deltaX = clientX - dragState.startX;
      const deltaY = clientY - dragState.startY;

      if (dragState.mode === 'move') {
        // Calculate new percentage position relative to canvas
        const deltaXPct = (deltaX / rect.width) * 100;
        const deltaYPct = (deltaY / rect.height) * 100;

        const newX = Math.max(0, Math.min(100, Math.round(dragState.origX + deltaXPct)));
        const newY = Math.max(0, Math.min(100, Math.round(dragState.origY + deltaYPct)));

        onUpdateElement(dragState.elId, { x: newX, y: newY });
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
            const newW = Math.max(90, Math.min(rect.width * 0.95, Math.round(dragState.origW + effDeltaX)));
            const deltaW = newW - dragState.origW;
            const deltaXPct = ((deltaW / 2) / rect.width) * 100 * (corner === 'w' ? -1 : 1);
            const newX = Math.max(0, Math.min(100, Math.round(dragState.origX + deltaXPct)));
            onUpdateElement(dragState.elId, { width: newW, x: newX });
          } else {
            // Canva Corner Handle: Proportional font scale + box resize
            const newW = Math.max(90, Math.min(rect.width * 0.95, Math.round(dragState.origW + effDeltaX)));
            const scale = newW / dragState.origW;
            const newFontSize = Math.max(10, Math.min(84, Math.round(dragState.origFontSize * scale)));
            onUpdateElement(dragState.elId, { width: newW, fontSize: newFontSize });
          }
        } else if (dragState.elType === 'image') {
          const ratio = (dragState.origW || 180) / (dragState.origH || 180);
          const dominantDelta = Math.abs(effDeltaX) > Math.abs(effDeltaY) ? effDeltaX : effDeltaY * ratio;
          const newW = Math.max(60, Math.min(rect.width * 0.95, Math.round(dragState.origW + dominantDelta)));
          const newH = Math.max(60, Math.min(rect.height * 0.95, Math.round(newW / ratio)));
          onUpdateElement(dragState.elId, { width: newW, height: newH });
        } else if (dragState.elType === 'sticker') {
          const newW = Math.max(36, Math.min(rect.width * 0.8, Math.round(dragState.origW + effDeltaX)));
          const newFontSize = Math.max(20, Math.min(140, Math.round(newW * 0.75)));
          onUpdateElement(dragState.elId, { width: newW, height: newW, fontSize: newFontSize });
        } else {
          const newW = Math.max(40, Math.min(rect.width * 0.95, Math.round(dragState.origW + effDeltaX)));
          const newH = Math.max(30, Math.min(rect.height * 0.95, Math.round(dragState.origH + effDeltaY)));
          onUpdateElement(dragState.elId, { width: newW, height: newH });
        }
      } else if (dragState.mode === 'rotate') {
        // Calculate angle between center of element and mouse position
        const elXpx = (dragState.origX / 100) * rect.width;
        const elYpx = (dragState.origY / 100) * rect.height;

        const mouseXRel = clientX - rect.left - elXpx;
        const mouseYRel = clientY - rect.top - elYpx;

        let angle = Math.round((Math.atan2(mouseYRel, mouseXRel) * 180) / Math.PI) + 90;
        if (angle < 0) angle += 360;

        // Snap near 0, 90, 180, 270 degrees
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
  }, [dragState, isInteractive, onUpdateElement]);

  const handleStartMove = (e, el) => {
    if (!isInteractive) return;
    e.stopPropagation();
    onSelectElement(el.id);

    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    setDragState({
      mode: 'move',
      elId: el.id,
      startX: clientX,
      startY: clientY,
      origX: el.x || 50,
      origY: el.y || 50,
      origW: el.width || 180,
      origH: el.height || 180,
      origRot: el.rotation || 0
    });
  };

  const handleStartResize = (e, el, corner = 'se') => {
    if (!isInteractive) return;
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
      origX: el.x || 50,
      origY: el.y || 50,
      origW: el.width || (el.type === 'sticker' ? 64 : el.type === 'text' ? 240 : 180),
      origH: el.height || (el.type === 'sticker' ? 64 : el.type === 'text' ? 80 : 180),
      origFontSize: el.fontSize || (el.type === 'sticker' ? 48 : 20),
      origRot: el.rotation || 0
    });
  };

  const handleStartRotate = (e, el) => {
    if (!isInteractive) return;
    e.stopPropagation();

    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);

    setDragState({
      mode: 'rotate',
      elId: el.id,
      startX: clientX,
      startY: clientY,
      origX: el.x || 50,
      origY: el.y || 50,
      origW: el.width || 180,
      origH: el.height || 180,
      origRot: el.rotation || 0
    });
  };

  // Render Image Frames
  const renderImageElement = (el, isSelected) => {
    const frame = el.frame || 'none';
    const fit = el.fit || 'cover';

    if (frame === 'polaroid') {
      return (
        <div className="bg-[#fffdf9] p-3 pb-7 rounded-lg shadow-xl border border-[#ebdcd0] flex flex-col items-center justify-between w-full h-full relative">
          {/* Washi tape on top */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-5 bg-[#fdeaea]/90 border border-[#f8c8ce] -rotate-2 opacity-90 shadow-sm rounded-sm" />
          <div className="w-full h-full overflow-hidden rounded bg-[#faf4ec]">
            <img
              src={el.url}
              alt="Polaroid"
              className={`w-full h-full object-${fit}`}
              draggable={false}
            />
          </div>
          {el.caption && (
            <p className="font-handwritten text-xs text-[#6e0d25] font-bold mt-1 text-center truncate w-full">
              {el.caption}
            </p>
          )}
        </div>
      );
    }

    if (frame === 'scallop') {
      return (
        <div className="p-2.5 rounded-3xl bg-[#fdeaea] border-2 border-dashed border-[#f8c8ce] shadow-lg w-full h-full flex items-center justify-center">
          <img
            src={el.url}
            alt="Scallop"
            className={`w-full h-full rounded-2xl object-${fit}`}
            draggable={false}
          />
        </div>
      );
    }

    if (frame === 'cherry-border') {
      return (
        <div className="p-2 rounded-2xl bg-[#fffdf9] border-4 border-[#9a0002] shadow-xl w-full h-full">
          <img
            src={el.url}
            alt="Cherry Border"
            className={`w-full h-full rounded-xl object-${fit}`}
            draggable={false}
          />
        </div>
      );
    }

    if (frame === 'heart') {
      return (
        <div className="w-full h-full overflow-hidden rounded-full border-4 border-[#fffdf9] shadow-xl bg-[#fdeaea]">
          <img
            src={el.url}
            alt="Heart Crop"
            className={`w-full h-full object-${fit}`}
            draggable={false}
          />
        </div>
      );
    }

    if (frame === 'washi-tape') {
      return (
        <div className="relative w-full h-full p-2 bg-[#fffdf9] rounded-xl shadow-lg border border-[#ebdcd0]">
          <div className="absolute -top-2 -left-2 w-12 h-4 bg-[#fdeaea] border border-[#f8c8ce] -rotate-12 rounded-sm" />
          <div className="absolute -bottom-2 -right-2 w-12 h-4 bg-[#fdeaea] border border-[#f8c8ce] -rotate-12 rounded-sm" />
          <img
            src={el.url}
            alt="Washi Tape"
            className={`w-full h-full rounded-lg object-${fit}`}
            draggable={false}
          />
        </div>
      );
    }

    // Default clean
    return (
      <div
        className="w-full h-full overflow-hidden shadow-md"
        style={{
          borderRadius: `${el.borderRadius || 16}px`,
          border: el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor || '#f8c8ce'}` : 'none',
          opacity: el.opacity !== undefined ? el.opacity : 1
        }}
      >
        <img
          src={el.url}
          alt="Card Element"
          className={`w-full h-full object-${fit}`}
          draggable={false}
        />
      </div>
    );
  };

  // Render Text Box with Canva-style selection & inline editing
  const renderTextElement = (el, isSelected) => {
    const activeFamily = resolveFontFamily(el.fontFamily || font.class || "'Fraunces', serif");
    const fontSize = el.fontSize || 20;
    const isEditing = editingTextId === el.id;

    const textStyle = {
      fontFamily: activeFamily,
      fontSize: `${fontSize}px`,
      color: el.color || theme.textColor || '#3b0914',
      fontWeight: el.fontWeight || 'bold',
      fontStyle: el.fontStyle || 'normal',
      textAlign: el.textAlign || 'center',
      letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : 'normal',
      lineHeight: el.lineHeight || 1.35,
      backgroundColor: el.bgColor || 'transparent'
    };

    if (isEditing) {
      return (
        <div className="relative w-full">
          {/* Ghost text sizer that dynamically auto-expands the container height to fit words */}
          <div
            className="invisible whitespace-pre-wrap break-words p-2"
            style={textStyle}
          >
            {(el.text || '') + '\u200B'}
          </div>
          <textarea
            autoFocus
            value={el.text !== undefined ? el.text : 'Write your sweet words...'}
            onChange={(e) => onUpdateElement(el.id, { text: e.target.value })}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onBlur={() => setEditingTextId(null)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setEditingTextId(null);
              }
            }}
            placeholder="Write your sweet words..."
            style={textStyle}
            className="absolute inset-0 w-full h-full p-2 bg-transparent focus:outline-none resize-none overflow-hidden select-text border-0 rounded-lg text-center"
          />
        </div>
      );
    }

    return (
      <div
        onDoubleClick={(e) => {
          e.stopPropagation();
          setEditingTextId(el.id);
        }}
        style={textStyle}
        className="w-full p-2 whitespace-pre-wrap break-words rounded-lg transition-colors select-none"
      >
        {el.text || 'Write your sweet words...'}
      </div>
    );
  };

  // Render Sticker
  const renderStickerElement = (el, isSelected) => {
    return (
      <div className="w-full h-full flex items-center justify-center filter drop-shadow-md hover:scale-105 transition-transform">
        <span
          className="select-none leading-none block"
          style={{ fontSize: `${el.fontSize || 48}px` }}
        >
          {el.emoji || ''}
        </span>
      </div>
    );
  };

  const activeTemplateImage = templateImage || theme.templateImage;

  return (
    <div
      ref={canvasRef}
      onClick={() => isInteractive && onSelectElement(null)}
      className={`relative w-full h-full overflow-hidden select-none ${activeTemplateImage ? 'rounded-lg' : 'rounded-2xl'}`}
      style={{
        background: pageId === 'front' ? (theme.bgGradient || 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)') : (theme.innerGradient || 'linear-gradient(135deg, #fffdf9 0%, #faf4ec 100%)'),
        color: theme.textColor || '#3b0914'
      }}
    >
      {/* Template Background Image Layer */}
      {activeTemplateImage ? (
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden flex items-center justify-center">
          <img
            src={activeTemplateImage}
            alt="Card Template"
            onError={(e) => {
              const src = e.currentTarget.src;
              if (src.endsWith('.jpg')) {
                e.currentTarget.src = src.replace(/\.jpg$/, '.png');
              } else if (src.endsWith('.png')) {
                e.currentTarget.src = src.replace(/\.png$/, '.jpg');
              }
            }}
            className="w-full h-full object-fill select-none block"
            draggable={false}
          />
        </div>
      ) : (
        <>
          {/* Gingham Background Pattern Layer */}
          <div
            className={`absolute inset-0 pointer-events-none opacity-30 ${
              theme.cardPattern === 'gingham-red'
                ? 'bg-gingham-red'
                : theme.cardPattern === 'gingham-vanilla'
                ? 'bg-gingham-vanilla'
                : 'bg-gingham-pink'
            }`}
          />

          {/* Decorative Scallop Frame Border */}
          <div className="absolute inset-3 rounded-2xl border-2 border-[#f8c8ce] pointer-events-none z-10" />
        </>
      )}

      {/* Render all elements on active page */}
      {pageElements.map((el) => {
        const isSelected = selectedElementId === el.id;
        const isEditing = editingTextId === el.id;
        const width = el.width || (el.type === 'sticker' ? 64 : el.type === 'text' ? 240 : 180);
        const height = el.height || (el.type === 'sticker' ? 64 : el.type === 'text' ? 80 : 180);
        const rotation = el.rotation || 0;
        const zIndex = el.zIndex || 10;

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
            className={`absolute transition-shadow ${
              isSelected ? 'ring-2 ring-[#9a0002] ring-offset-2 ring-offset-[#fffdf9]' : ''
            } ${isEditing ? 'cursor-text' : isSelected ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
            style={{
              left: `${el.x}%`,
              top: `${el.y}%`,
              width: `${width}px`,
              height: el.type === 'text' ? 'auto' : `${height}px`,
              minHeight: el.type === 'text' ? '36px' : undefined,
              transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
              zIndex: isSelected ? 50 : zIndex
            }}
          >
            {/* Top Quick Drag Badge for Instant Placement */}
            {isSelected && isInteractive && !isEditing && (
              <div
                onMouseDown={(e) => handleStartMove(e, el)}
                onTouchStart={(e) => handleStartMove(e, el)}
                className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center space-x-1 px-2 py-0.5 bg-[#9a0002] text-white rounded-full text-[10px] font-bold cursor-grab active:cursor-grabbing shadow-md z-40 hover:scale-105 transition-transform whitespace-nowrap select-none"
                title="Click and drag to reposition anywhere on the card"
              >
                <Move className="w-2.5 h-2.5" />
                <span>Drag to Move</span>
              </div>
            )}

            {/* Element Body */}
            <div className="w-full h-full relative">
              {el.type === 'image' && renderImageElement(el, isSelected)}
              {el.type === 'text' && renderTextElement(el, isSelected)}
              {el.type === 'sticker' && renderStickerElement(el, isSelected)}
            </div>

            {/* Selection Bounding Box & Transform Handles */}
            {isSelected && isInteractive && (
              <>
                {/* Top/Bottom Floating Action Toolbar - Placed to never get clipped */}
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  className={`absolute ${
                    (el.y || 50) < 22 ? 'top-[calc(100%+14px)]' : '-top-14'
                  } left-1/2 -translate-x-1/2 flex items-center space-x-1.5 bg-[#fffdf9]/95 backdrop-blur-md border border-[#ebdcd0] rounded-full px-2.5 py-1 shadow-2xl z-50 animate-scaleUp whitespace-nowrap text-xs text-[#4a0717]`}
                  style={{ transform: `translateX(-50%) rotate(-${rotation}deg)` }}
                >
                  {/* TEXT CONTEXTUAL CONTROLS */}
                  {el.type === 'text' && (
                    <>
                      <span
                        onMouseDown={(e) => handleStartMove(e, el)}
                        onTouchStart={(e) => handleStartMove(e, el)}
                        className="text-[#883144] cursor-grab active:cursor-grabbing flex items-center p-1 hover:bg-[#faf4ec] rounded-full"
                        title="Drag element to place"
                      >
                        <Move className="w-3.5 h-3.5" />
                      </span>

                      {/* Edit Button */}
                      <button
                        onClick={() => setEditingTextId(el.id)}
                        className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] text-[#9a0002] font-bold text-xs transition-colors shadow-xs"
                        title="Edit text content (or double click)"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>

                      {/* Font Size Stepper */}
                      <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-full px-2 py-0.5 border border-[#ebdcd0]">
                        <button
                          onClick={() => {
                            const newSz = Math.max(10, (el.fontSize || 20) - 2);
                            onUpdateElement(el.id, { fontSize: newSz });
                          }}
                          className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                          title="Smaller text"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold px-1 text-[#4a0717] min-w-[28px] text-center font-mono">
                          {el.fontSize || 20}px
                        </span>
                        <button
                          onClick={() => {
                            const newSz = Math.min(84, (el.fontSize || 20) + 2);
                            onUpdateElement(el.id, { fontSize: newSz });
                          }}
                          className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                          title="Larger text"
                        >
                          +
                        </button>
                      </div>

                      {/* Cute Fonts Dropdown (15 Fonts Matching Reference) */}
                      <select
                        value={resolveFontFamily(el.fontFamily || font.class)}
                        onChange={(e) => onUpdateElement(el.id, { fontFamily: e.target.value })}
                        className="bg-[#faf4ec] border border-[#ebdcd0] rounded-full px-2 py-0.5 text-xs font-medium text-[#4a0717] focus:outline-none max-w-[135px] truncate"
                        title="Choose Cute Font"
                      >
                        {FONTS.map((f) => (
                          <option key={f.id} value={f.family} style={{ fontFamily: f.family }}>
                            {f.name}
                          </option>
                        ))}
                      </select>

                      {/* Bold Toggle */}
                      <button
                        onClick={() => onUpdateElement(el.id, { fontWeight: el.fontWeight === 'bold' ? 'normal' : 'bold' })}
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                          el.fontWeight === 'bold' ? 'bg-[#9a0002] text-white' : 'hover:bg-[#fdeaea] text-[#6e0d25]'
                        }`}
                        title="Bold"
                      >
                        B
                      </button>

                      {/* Italic Toggle */}
                      <button
                        onClick={() => onUpdateElement(el.id, { fontStyle: el.fontStyle === 'italic' ? 'normal' : 'italic' })}
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs italic ${
                          el.fontStyle === 'italic' ? 'bg-[#9a0002] text-white' : 'hover:bg-[#fdeaea] text-[#6e0d25]'
                        }`}
                        title="Italic"
                      >
                        I
                      </button>

                      {/* Alignment Stepper */}
                      <div className="flex items-center bg-[#faf4ec] rounded-full p-0.5 border border-[#ebdcd0]">
                        <button
                          onClick={() => onUpdateElement(el.id, { textAlign: 'left' })}
                          className={`p-1 rounded-full ${el.textAlign === 'left' ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
                          title="Align Left"
                        >
                          <AlignLeft className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onUpdateElement(el.id, { textAlign: 'center' })}
                          className={`p-1 rounded-full ${(!el.textAlign || el.textAlign === 'center') ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
                          title="Align Center"
                        >
                          <AlignCenter className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onUpdateElement(el.id, { textAlign: 'right' })}
                          className={`p-1 rounded-full ${el.textAlign === 'right' ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
                          title="Align Right"
                        >
                          <AlignRight className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center space-x-1 pl-1">
                        {['#9a0002', '#3b0914', '#c81e3b', '#78350f', '#166534', '#ffffff'].map((c) => (
                          <button
                            key={c}
                            onClick={() => onUpdateElement(el.id, { color: c })}
                            className={`w-3.5 h-3.5 rounded-full border border-black/15 transition-transform ${
                              el.color === c ? 'scale-125 ring-2 ring-[#9a0002]' : 'hover:scale-110'
                            }`}
                            style={{ backgroundColor: c }}
                            title={c}
                          />
                        ))}
                      </div>

                      <div className="w-px h-3.5 bg-[#ebdcd0]" />
                    </>
                  )}

                  {/* IMAGE CONTEXTUAL CONTROLS */}
                  {el.type === 'image' && (
                    <>
                      <span className="text-[#883144] cursor-move flex items-center pr-1" title="Drag image to place">
                        <Move className="w-3.5 h-3.5" />
                      </span>

                      {/* Image Size Stepper */}
                      <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-full px-2 py-0.5 border border-[#ebdcd0]">
                        <button
                          onClick={() => {
                            const curW = el.width || 180;
                            const curH = el.height || 180;
                            const newW = Math.max(60, curW - 20);
                            const newH = Math.max(60, Math.round(curH * (newW / curW)));
                            onUpdateElement(el.id, { width: newW, height: newH });
                          }}
                          className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95"
                          title="Smaller photo"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold px-1 text-[#4a0717] min-w-[38px] text-center font-mono">
                          {Math.round(el.width || 180)}px
                        </span>
                        <button
                          onClick={() => {
                            const curW = el.width || 180;
                            const curH = el.height || 180;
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

                      <select
                        value={el.frame || 'polaroid'}
                        onChange={(e) => onUpdateElement(el.id, { frame: e.target.value })}
                        className="bg-[#faf4ec] border border-[#ebdcd0] rounded-full px-2 py-0.5 text-xs font-medium text-[#4a0717] focus:outline-none"
                      >
                        <option value="polaroid">Polaroid</option>
                        <option value="scallop">Scallop</option>
                        <option value="cherry-border">Cherry Frame</option>
                        <option value="heart">Heart</option>
                        <option value="washi-tape">Tape</option>
                        <option value="none">Clean</option>
                      </select>

                      <label className="cursor-pointer px-2 py-0.5 rounded-full bg-[#fdeaea] text-[#9a0002] font-bold text-[11px] hover:bg-[#fad4dc] transition-colors flex items-center space-x-1">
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
                            onUpdateElement(el.id, { url: processed.url });
                          }}
                        />
                      </label>

                      <div className="w-px h-3.5 bg-[#ebdcd0]" />
                    </>
                  )}

                  {/* STICKER CONTEXTUAL CONTROLS */}
                  {el.type === 'sticker' && (
                    <>
                      <span className="text-[#883144] cursor-move flex items-center pr-1" title="Drag sticker to place">
                        <Move className="w-3.5 h-3.5" />
                      </span>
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

                      <div className="w-px h-3.5 bg-[#ebdcd0]" />
                    </>
                  )}

                  {/* COMMON ACTIONS */}
                  <button
                    onClick={() => onDuplicateElement(el.id)}
                    className="p-1 rounded-full hover:bg-[#fdeaea] text-[#6e0d25] transition-colors"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onReorderElement(el.id, 'forward')}
                    className="p-1 rounded-full hover:bg-[#fdeaea] text-[#6e0d25] transition-colors"
                    title="Bring Forward"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => onReorderElement(el.id, 'backward')}
                    className="p-1 rounded-full hover:bg-[#fdeaea] text-[#6e0d25] transition-colors"
                    title="Send Backward"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <div className="w-px h-3.5 bg-[#ebdcd0]" />

                  <button
                    onClick={() => onDeleteElement(el.id)}
                    className="p-1 rounded-full hover:bg-[#ffe5e5] text-[#9a0002] transition-colors"
                    title="Delete Element"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Canva Selection Handles (Hidden while actively typing so cursor isn't blocked) */}
                {!isEditing && (
                  <>
                    {/* Top Rotation Handle */}
                    <div
                      onMouseDown={(e) => handleStartRotate(e, el)}
                      onTouchStart={(e) => handleStartRotate(e, el)}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 bg-[#fffdf9] border-2 border-[#9a0002] rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md z-40 hover:scale-125 transition-transform"
                      title="Drag to Rotate"
                    >
                      <RotateCw className="w-2.5 h-2.5 text-[#9a0002]" />
                    </div>
                    {/* Connecting Line to Rotation Handle */}
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-[#9a0002]" />

                    {/* 2 Canva Side Pill Handles for Text Elements (Reflow / adjust text width) */}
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

                        {/* Quick Double Click to Type Hint Badge */}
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

                    {/* 4 Corner Resize Handles - Large and easy to grab! */}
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
                  </>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
