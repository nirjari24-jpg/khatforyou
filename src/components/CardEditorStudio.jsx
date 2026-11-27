import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  LayoutTemplate,
  Type,
  Smile,
  Upload,
  Palette,
  Film,
  Layers,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Crop,
  Check,
  FolderPlus,
  ZoomIn,
  ZoomOut,
  Eye,
  Share2,
  Search,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react';
import { InteractiveCanvas } from './InteractiveCanvas';
import {
  THEME_PRESETS,
  FONTS,
  resolveFontFamily,
  STICKER_COLLECTION,
  WISH_PROMPTS,
  TEMPLATE_CARDS_GALLERY
} from '../data/templates';
import { processUploadedImage } from '../services/imageService';
import {
  saveAssetToLibrary,
  deleteAssetFromLibrary,
  getStoredAssets,
  getCustomTemplates,
  saveCustomTemplate
} from '../services/shareService';
import { soundEngine } from '../services/audioSynth';
import { triggerFX } from '../services/fxEngine';

export const CardEditorStudio = ({
  card,
  activePage = 'front',
  onChangePage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onReorderPages,
  onClearPage,
  onResetCard,
  onChangeCard,
  onAddElement,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onReorderElement,
  selectedElementId = null,
  onSelectElement,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onTriggerFX,
  onOpenReceiverMode,
  onOpenExport,
  onSelectTemplate,
  onGoBack,
  onSwitchToAnimated
}) => {
  // Canva-style Collapsible Flyout Drawer
  // Default: null (CLOSED initially so the canvas has maximum space and is not congested!)
  const [activeDrawer, setActiveDrawer] = useState(null);

  // Zoom level state (100% normal default)
  const [zoomLevel, setZoomLevel] = useState(1);

  // Search filter inside drawer (e.g. for templates or stickers)
  const [searchQuery, setSearchQuery] = useState('');
  const [stickerCategoryFilter, setStickerCategoryFilter] = useState('all');

  // Uploaded Assets Library
  const [uploadedAssets, setUploadedAssets] = useState(getStoredAssets());
  const [isUploading, setIsUploading] = useState(false);

  const cardRef = useRef(null);

  const cardSafe = card || {};
  const elements = cardSafe.elements || [];
  const selectedElement = elements.find((el) => el.id === selectedElementId);
  const pagesList = cardSafe.pages && cardSafe.pages.length > 0 ? cardSafe.pages : ['front', 'inside'];
  const isGreetingCard =
    (cardSafe.cardType === 'greeting' ||
    (pagesList.includes('front') && pagesList.includes('inside'))) &&
    pagesList.length <= 2;

  // Escape key handler: close drawer or deselect element
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeDrawer) {
          setActiveDrawer(null);
        } else if (selectedElementId) {
          onSelectElement(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer, selectedElementId, onSelectElement]);

  // When user selects an element on the canvas, if drawer is open, optionally switch to that tool
  useEffect(() => {
    if (!selectedElement || !activeDrawer) return;
    if (selectedElement.type === 'text' && activeDrawer !== 'text') {
      setActiveDrawer('text');
    } else if (selectedElement.type === 'image' && activeDrawer !== 'uploads') {
      setActiveDrawer('uploads');
    } else if (selectedElement.type === 'sticker' && activeDrawer !== 'elements') {
      setActiveDrawer('elements');
    }
  }, [selectedElementId]);

  // Multi-image upload handler
  const handleMultipleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploading(true);
      const processedList = [];

      for (const file of files) {
        const processed = await processUploadedImage(file, 900, 0.85);
        processedList.push(processed);
        saveAssetToLibrary(processed);
      }

      setUploadedAssets(getStoredAssets());

      // If at least 1 image was uploaded, place first onto active page and close drawer
      if (processedList.length > 0) {
        const first = processedList[0];
        onAddElement({
          type: 'image',
          side: activePage,
          url: first.url,
          name: first.name,
          x: 50,
          y: 50,
          width: 220,
          height: 220,
          rotation: 0,
          frame: 'polaroid',
          fit: 'cover',
          borderRadius: 16,
          opacity: 1,
          animation: { entrance: 'fadeIn', duration: 0.8, delay: 0.1 }
        });
        // Auto-close drawer so user has full canvas space to work on the photo!
        setActiveDrawer(null);
      }
    } catch (err) {
      console.error('Image upload failed:', err);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageFromAsset = (asset) => {
    soundEngine.playPop();
    onAddElement({
      type: 'image',
      side: activePage,
      url: asset.url,
      name: asset.name,
      x: 50,
      y: 50,
      width: 200,
      height: 200,
      rotation: 0,
      frame: 'polaroid',
      fit: 'cover',
      borderRadius: 16,
      opacity: 1,
      animation: { entrance: 'fadeIn', duration: 0.8, delay: 0.1 }
    });
    // Auto-close drawer so canvas has full space
    setActiveDrawer(null);
  };

  const handleDeleteAsset = (assetId, e) => {
    e.stopPropagation();
    const updated = deleteAssetFromLibrary(assetId);
    setUploadedAssets(updated);
  };

  const handleAddTextBox = (type = 'heading') => {
    soundEngine.playPop();
    const defaultTexts = {
      heading: { text: 'Happy Birthday!', fontSize: 28, fontWeight: 'bold' },
      subheading: { text: 'You are so special to me', fontSize: 18, fontWeight: 'bold' },
      body: {
        text: 'Wishing you a day filled with sweet memories, laughter, and endless lovely surprises!',
        fontSize: 14,
        fontWeight: 'normal'
      }
    };

    const preset = defaultTexts[type] || defaultTexts.heading;

    onAddElement({
      type: 'text',
      side: activePage,
      text: preset.text,
      fontSize: preset.fontSize,
      fontFamily: card.font?.class || "'Fraunces', serif",
      fontWeight: preset.fontWeight,
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#3b0914',
      x: 50,
      y: type === 'heading' ? 25 : type === 'subheading' ? 40 : 65,
      width: 260,
      height: type === 'body' ? 100 : 60,
      rotation: 0,
      animation: { entrance: 'slideUp', duration: 0.6, delay: 0.1 }
    });

    // Auto-close drawer so user has full canvas space
    setActiveDrawer(null);
  };

  const handleAddStickerToCanvas = (emoji) => {
    soundEngine.playPop();
    onAddElement({
      type: 'sticker',
      userAdded: true,
      side: activePage,
      emoji,
      x: Math.floor(Math.random() * 30) + 35,
      y: Math.floor(Math.random() * 30) + 35,
      fontSize: 48,
      width: 64,
      height: 64,
      scale: 1.4,
      rotation: Math.floor(Math.random() * 20) - 10,
      animation: { entrance: 'popBounce', duration: 0.5, delay: 0.1 }
    });

    // Auto-close drawer so user has full canvas space
    setActiveDrawer(null);
  };

  const COLOR_PALETTE = [
    '#9a0002', // Cherry Red
    '#6e0d25', // Deep Wine
    '#3b0914', // Dark Espresso
    '#c81e3b', // Bright Ribbon
    '#f8c8ce', // Soft Pink
    '#ffd1d8', // Cotton Candy
    '#78350f', // Warm Amber
    '#166534', // Forest Green
    '#1e3a8a', // Royal Blue
    '#ffffff' // Pure White
  ];

  // Tool Rail Definition (matching Canva screenshot pattern)
  const toolRailItems = [
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'elements', label: 'Elements', icon: Smile },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'pages', label: 'Pages', icon: BookOpen },
    { id: 'uploads', label: 'Uploads', icon: Upload },
    { id: 'theme', label: 'Design', icon: Palette },
    { id: 'animation', label: 'Motion', icon: Film },
    { id: 'layers', label: 'Layers', icon: Layers }
  ];

  const handleToggleDrawer = (drawerId) => {
    soundEngine.playPop();
    setActiveDrawer((prev) => (prev === drawerId ? null : drawerId));
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#faf4ec] text-[#3b0914] overflow-hidden select-none">
      {/* ================= TOP COMPACT TOOLBAR (h-14) ================= */}
      {/* 2. Top Navigation & Action Header */}
      <header className="h-12 sm:h-14 bg-[#fffdf9] border-b border-[#ebdcd0] px-1.5 sm:px-4 flex items-center justify-between z-30 shrink-0 shadow-xs gap-1 sm:gap-2">
        {/* Left: Back & Document Title */}
        <div className="flex items-center space-x-1 sm:space-x-2 flex-1 min-w-0 max-w-[120px] xs:max-w-[160px] sm:max-w-[240px] md:max-w-xs">
          <button
            onClick={onGoBack}
            className="flex items-center space-x-1 p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] font-bold text-xs transition-all active:scale-95 shrink-0 cursor-pointer"
            title="Go back to Home"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div className="h-4 w-px bg-[#ebdcd0] hidden md:block" />

          {/* Editable Document Title */}
          <div className="flex items-center space-x-1 min-w-0 flex-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9a0002] hidden md:inline">
              STUDIO:
            </span>
            <input
              type="text"
              value={card.coverTitle || ''}
              onChange={(e) => onChangeCard({ coverTitle: e.target.value })}
              placeholder="Card Title..."
              className="bg-transparent hover:bg-[#faf4ec] focus:bg-white border border-transparent hover:border-[#ebdcd0] focus:border-[#9a0002] rounded-lg px-1 sm:px-2 py-0.5 sm:py-1 text-xs font-bold text-[#3b0914] focus:outline-none w-[58px] xs:w-[85px] sm:w-[150px] md:w-[200px] truncate transition-all"
              title="Click to rename card"
            />

            {/* Document Format Switcher Badge (Visible on large screens) */}
            <div className="hidden lg:flex items-center bg-[#faf4ec] p-0.5 rounded-full border border-[#ebdcd0] shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onChangeCard({ cardType: 'greeting' });
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  card.cardType !== 'letter'
                    ? 'bg-[#9a0002] text-white shadow-xs'
                    : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                }`}
                title="Create 3D Greeting Card"
              >
                💌 Card
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  onChangeCard({ cardType: 'letter' });
                }}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  card.cardType === 'letter'
                    ? 'bg-[#9a0002] text-white shadow-xs'
                    : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                }`}
                title="Create Heartfelt Letter"
              >
                💖 Letter
              </button>
            </div>
          </div>
        </div>

        {/* Center: Undo/Redo & Page Switcher (ALWAYS VISIBLE ON BOTH MOBILE & DESKTOP) */}
        <div className="flex items-center space-x-0.5 sm:space-x-1.5 shrink-0">
          {/* Undo / Redo */}
          <div className="flex items-center space-x-0.5 bg-[#faf4ec] p-0.5 sm:p-1 rounded-xl border border-[#ebdcd0] shrink-0">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className="p-1 rounded-lg text-[#6e0d25] hover:bg-[#fffdf9] disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className="p-1 rounded-lg text-[#6e0d25] hover:bg-[#fffdf9] disabled:opacity-30 disabled:hover:bg-transparent transition-all cursor-pointer"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Page Switcher Pills (Front / Inside or P1 / P2) */}
          <div className="flex items-center space-x-0.5 bg-[#faf4ec] p-0.5 sm:p-1 rounded-xl border border-[#ebdcd0] shrink-0">
            {isGreetingCard ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    onChangePage('front');
                  }}
                  className={`px-1.5 xs:px-2 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activePage === 'front'
                      ? 'bg-[#9a0002] text-white shadow-xs'
                      : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                  }`}
                  title="Turn to Front Cover"
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    onChangePage('inside');
                  }}
                  className={`px-1.5 xs:px-2 sm:px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activePage === 'inside'
                      ? 'bg-[#9a0002] text-white shadow-xs'
                      : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                  }`}
                  title="Turn to Inside Letter"
                >
                  Inside
                </button>
              </>
            ) : (
              <>
                {pagesList.map((p, idx) => {
                  const label = p === 'front' ? 'Cover' : p === 'inside' ? 'Inside' : `P${idx + 1}`;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        soundEngine.playPageTurn();
                        onChangePage(p);
                      }}
                      className={`px-1.5 sm:px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        activePage === p
                          ? 'bg-[#9a0002] text-white shadow-xs'
                          : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                      }`}
                      title={`Switch to ${p}`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    if (onAddPage) onAddPage();
                  }}
                  className="p-1 rounded-lg text-[#9a0002] hover:bg-[#fdeaea] cursor-pointer"
                  title="Add Page"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Actions (PREVIEW & SHARE ALWAYS FULLY VISIBLE & NEVER PUSHED OFF SCREEN) */}
        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0 z-10">
          {/* Receiver Preview */}
          <button
            onClick={onOpenReceiverMode}
            className="p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-[#fdeaea] border border-[#f8c8ce] text-xs font-bold text-[#9a0002] hover:bg-[#fad4dc] transition-all shadow-xs active:scale-95 cursor-pointer shrink-0 flex items-center space-x-1"
            title="Unboxing Preview Experience"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Preview</span>
          </button>

          {/* Save & Share */}
          <button
            onClick={onOpenExport}
            className="flex items-center space-x-1 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 cursor-pointer shrink-0"
            title="Save and share your creation"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save & </span><span>Share</span>
          </button>
        </div>
      </header>

      {/* ================= CANVA TOP CONTEXTUAL FORMATTING BAR (FULL WIDTH & NEVER CLIPPED) ================= */}
      {selectedElement && selectedElement.type === 'text' && (
        <div className="h-10 sm:h-11 bg-[#fffdf9] border-b border-[#ebdcd0] px-3 sm:px-6 flex items-center justify-start sm:justify-center space-x-2 sm:space-x-3 z-30 shrink-0 shadow-xs overflow-x-auto no-scrollbar animate-fadeIn">
          {/* Font Family Selector Dropdown with all 15 cute fonts */}
          <div className="flex items-center space-x-1.5 shrink-0">
            <span className="text-[11px] font-bold text-[#6e0d25] hidden md:inline">Font:</span>
            <select
              value={resolveFontFamily(selectedElement.fontFamily || card.font?.class)}
              onChange={(e) => onUpdateElement(selectedElement.id, { fontFamily: e.target.value })}
              className="bg-[#faf4ec] border border-[#ebdcd0] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4a0717] focus:outline-none focus:ring-1 focus:ring-[#9a0002] cursor-pointer shadow-2xs hover:bg-[#fff5f6] transition-colors max-w-[150px] truncate"
              title="Select Cute Font"
            >
              {FONTS.map((f) => (
                <option key={f.id} value={f.family} style={{ fontFamily: f.family }}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="w-px h-5 bg-[#ebdcd0] shrink-0" />

          {/* Font Size Stepper (- / +) */}
          <div className="flex items-center space-x-1 bg-[#faf4ec] rounded-lg px-1.5 py-0.5 border border-[#ebdcd0] shrink-0">
            <button
              onClick={() => {
                const newSz = Math.max(10, (selectedElement.fontSize || 20) - 2);
                onUpdateElement(selectedElement.id, { fontSize: newSz });
              }}
              className="w-5 h-5 rounded flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95 cursor-pointer"
              title="Smaller font"
            >
              -
            </button>
            <span className="text-xs font-bold px-1 text-[#4a0717] min-w-[28px] text-center font-mono">
              {selectedElement.fontSize || 20}px
            </span>
            <button
              onClick={() => {
                const newSz = Math.min(84, (selectedElement.fontSize || 20) + 2);
                onUpdateElement(selectedElement.id, { fontSize: newSz });
              }}
              className="w-5 h-5 rounded flex items-center justify-center font-bold text-sm text-[#6e0d25] hover:bg-white active:scale-95 cursor-pointer"
              title="Larger font"
            >
              +
            </button>
          </div>

          <div className="w-px h-5 bg-[#ebdcd0] shrink-0" />

          {/* Color Palette */}
          <div className="flex items-center space-x-1 shrink-0">
            {['#9a0002', '#3b0914', '#c81e3b', '#78350f', '#166534', '#1e3a8a', '#ffffff'].map((c) => (
              <button
                key={c}
                onClick={() => onUpdateElement(selectedElement.id, { color: c })}
                className={`w-5 h-5 rounded-full border border-black/20 transition-transform cursor-pointer ${
                  (selectedElement.color || '#3b0914') === c ? 'scale-125 ring-2 ring-[#9a0002] ring-offset-1' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>

          <div className="w-px h-5 bg-[#ebdcd0] shrink-0" />

          {/* Bold / Italic */}
          <div className="flex items-center space-x-1 shrink-0">
            <button
              onClick={() => onUpdateElement(selectedElement.id, { fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold' })}
              className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs transition-colors cursor-pointer ${
                selectedElement.fontWeight === 'bold' ? 'bg-[#9a0002] text-white shadow-xs' : 'text-[#6e0d25] hover:bg-[#faf4ec]'
              }`}
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateElement(selectedElement.id, { fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic' })}
              className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs italic transition-colors cursor-pointer ${
                selectedElement.fontStyle === 'italic' ? 'bg-[#9a0002] text-white shadow-xs' : 'text-[#6e0d25] hover:bg-[#faf4ec]'
              }`}
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="w-px h-5 bg-[#ebdcd0] shrink-0" />

          {/* Alignment */}
          <div className="flex items-center space-x-0.5 bg-[#faf4ec] rounded-lg p-0.5 border border-[#ebdcd0] shrink-0">
            <button
              onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'left' })}
              className={`p-1 rounded cursor-pointer ${selectedElement.textAlign === 'left' ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
              title="Align Left"
            >
              <AlignLeft className="w-3 h-3" />
            </button>
            <button
              onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'center' })}
              className={`p-1 rounded cursor-pointer ${(!selectedElement.textAlign || selectedElement.textAlign === 'center') ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
              title="Align Center"
            >
              <AlignCenter className="w-3 h-3" />
            </button>
            <button
              onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'right' })}
              className={`p-1 rounded cursor-pointer ${selectedElement.textAlign === 'right' ? 'bg-[#9a0002] text-white' : 'text-[#6e0d25] hover:bg-white'}`}
              title="Align Right"
            >
              <AlignRight className="w-3 h-3" />
            </button>
          </div>

          <div className="w-px h-5 bg-[#ebdcd0] shrink-0" />

          {/* Actions: Duplicate & Delete */}
          <div className="flex items-center space-x-1 shrink-0">
            <button
              onClick={() => onDuplicateElement(selectedElement.id)}
              className="p-1 rounded-lg hover:bg-[#faf4ec] text-[#6e0d25] hover:text-[#9a0002] transition-colors cursor-pointer"
              title="Duplicate text"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDeleteElement(selectedElement.id)}
              className="p-1 rounded-lg hover:bg-[#ffe5e5] text-[#9a0002] transition-colors cursor-pointer"
              title="Delete text"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ================= WORKSPACE ARENA ================= */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* ================= 1. DESKTOP CANVA TOOL RAIL (72px) ================= */}
        <aside className="hidden sm:flex sm:w-[72px] bg-[#6e0d25] text-[#fff0f2] flex-col items-center py-2 sm:py-3 space-y-1 shrink-0 z-30 shadow-md select-none border-r border-[#881030]">
          {toolRailItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeDrawer === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleToggleDrawer(item.id)}
                className={`w-[60px] h-[60px] rounded-2xl flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-all relative group ${
                  isActive
                    ? 'bg-[#fff5f6] text-[#6e0d25] shadow-lg shadow-black/15 font-bold'
                    : 'text-[#f8c8ce] hover:bg-[#881030]/60 hover:text-white'
                }`}
                title={item.label}
              >
                {/* Active indicator bar */}
                {isActive && (
                  <span className="absolute left-0 top-3 bottom-3 w-1 bg-[#9a0002] rounded-r-full" />
                )}
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#9a0002]' : 'text-[#f8c8ce]'}`} />
                <span className="text-[10px] tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* ================= 2. COLLAPSIBLE FLYOUT DRAWER (340px / Mobile Bottom Sheet) ================= */}
        {/* Opens on the side on desktop, or as a sliding bottom sheet on mobile! */}
        <div
          className={`z-50 transition-all duration-300 ease-in-out shrink-0 flex ${
            activeDrawer
              ? 'fixed inset-x-0 bottom-14 sm:bottom-0 sm:relative top-auto sm:top-0 h-[65vh] max-h-[480px] sm:h-full sm:max-h-none w-full sm:w-[340px] max-w-full sm:max-w-[340px] rounded-t-2xl sm:rounded-none opacity-100'
              : 'w-0 h-0 opacity-0 pointer-events-none'
          }`}
        >
          {activeDrawer && (
            <div className="w-full h-full bg-[#fffdf9] border-r border-[#ebdcd0] flex flex-col shadow-2xl md:shadow-xl overflow-hidden relative">
              {/* Canva-style Rounded Collapse Button (<) on the vertical border */}
              <button
                onClick={() => setActiveDrawer(null)}
                className="absolute -right-3.5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full bg-[#fffdf9] border border-[#ebdcd0] shadow-md flex items-center justify-center text-[#6e0d25] hover:text-[#9a0002] hover:scale-110 transition-all cursor-pointer bg-gradient-to-r from-white to-[#faf4ec]"
                title="Collapse sidebar (<)"
              >
                <ChevronLeft className="w-4 h-4 text-[#9a0002]" />
              </button>

              {/* Drawer Header: Title & Close Button */}
              <div className="h-12 sm:h-14 border-b border-[#ebdcd0] px-4 flex items-center justify-between shrink-0 bg-[#fffdf9]">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9a0002]">
                    {toolRailItems.find((t) => t.id === activeDrawer)?.label}
                  </span>
                  <span className="text-[10px] text-[#883144] font-medium">(Press Esc to close)</span>
                </div>
                <button
                  onClick={() => setActiveDrawer(null)}
                  className="p-1 rounded-full text-[#6e0d25] hover:bg-[#fdeaea] hover:text-[#9a0002] transition-colors"
                  title="Close panel (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* ===== DRAWER 1: TEMPLATES ===== */}
                {activeDrawer === 'templates' && (
                  <div className="space-y-3.5">
                    {/* Add Custom Template Action */}
                    <label className="cursor-pointer block">
                      <div className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] hover:to-[#c81e3b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm shadow-[#9a0002]/20 transition-all active:scale-98">
                        <Plus className="w-4 h-4 text-[#f8c8ce]" />
                        <span>+ Add Your Own Template</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const processed = await processUploadedImage(file, 900, 0.88);
                            const name = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                            const newTpl = {
                              id: 'custom_tpl_' + Date.now(),
                              title: name || 'Custom Template',
                              tagline: 'Custom Sweet Template',
                              occasion: 'custom',
                              category: 'Custom',
                              badge: 'Custom',
                              coverTitle: name || 'My Custom Card',
                              templateImage: processed.url,
                              isCustom: true
                            };
                            saveCustomTemplate(newTpl);
                            onSelectTemplate(newTpl);
                            setActiveDrawer(null);
                          } catch (err) {
                            alert(err.message || 'Failed to upload template');
                          }
                        }}
                        className="hidden"
                      />
                    </label>

                    {/* Search Bar */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#883144] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search templates..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-[#faf4ec] border border-[#ebdcd0] text-[#3b0914] focus:outline-none focus:border-[#9a0002]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 max-h-[460px] overflow-y-auto pr-1 custom-scrollbar">
                      {[...getCustomTemplates(), ...TEMPLATE_CARDS_GALLERY].filter((t) =>
                        !searchQuery ||
                        t.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        t.occasion?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        t.coverTitle?.toLowerCase().includes(searchQuery.toLowerCase())
                      ).map((tpl) => (
                        <div
                          key={tpl.id}
                          onClick={() => {
                            onSelectTemplate(tpl);
                            setActiveDrawer(null); // Auto-close so user has full canvas space!
                          }}
                          className="p-2 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] hover:border-[#9a0002] hover:bg-[#fdeaea]/60 cursor-pointer transition-all shadow-xs group flex items-center space-x-3"
                        >
                          {tpl.templateImage ? (
                            <div className="h-20 aspect-[9/16] rounded-xl overflow-hidden shrink-0 bg-[#ebdcd0] border border-[#f8c8ce] flex items-center justify-center">
                              <img
                                src={tpl.templateImage}
                                alt={tpl.title}
                                onError={(e) => {
                                  const src = e.currentTarget.src;
                                  if (src.endsWith('.jpg')) {
                                    e.currentTarget.src = src.replace(/\.jpg$/, '.png');
                                  } else if (src.endsWith('.png')) {
                                    e.currentTarget.src = src.replace(/\.png$/, '.jpg');
                                  }
                                }}
                                className="w-full h-full object-contain select-none group-hover:scale-105 transition-transform"
                              />
                            </div>
                          ) : (
                            <div className="h-20 aspect-[9/16] rounded-xl shrink-0 bg-[#fdeaea] flex items-center justify-center text-xs text-[#9a0002]/40 font-bold border border-[#f8c8ce]">
                              CARD
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-[#4a0717] group-hover:text-[#9a0002] truncate">
                                {tpl.title || tpl.coverTitle}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] font-bold uppercase shrink-0">
                                {tpl.badge || tpl.category}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#883144] line-clamp-2 leading-tight">
                              {tpl.tagline || tpl.message}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 2: ELEMENTS / STICKERS ===== */}
                {activeDrawer === 'elements' && (
                  <div className="space-y-4">
                    <div className="p-2.5 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] text-xs text-[#6e0d25] font-medium flex items-center justify-between">
                      <span>Placing on: <strong className="text-[#9a0002] uppercase">{activePage}</strong></span>
                      <span className="text-[10px] text-[#883144]">(Click sticker to add)</span>
                    </div>

                    {/* Emoji Search Bar */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#883144]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search 180+ emojis & stickers..."
                        className="w-full bg-[#faf4ec] border border-[#ebdcd0] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#4a0717] placeholder:text-[#883144]/60 focus:outline-none focus:border-[#9a0002]"
                      />
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none pb-1">
                      {[
                        { id: 'all', label: `All (${STICKER_COLLECTION.length})` },
                        { id: 'romance', label: 'Romance' },
                        { id: 'sweets', label: 'Sweets' },
                        { id: 'cafe', label: 'Cafe' },
                        { id: 'birthday', label: 'Birthday' },
                        { id: 'animals', label: 'Animals' },
                        { id: 'moods', label: 'Moods' },
                        { id: 'letters', label: 'Letters' },
                        { id: 'nature', label: 'Nature' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setStickerCategoryFilter(cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${
                            stickerCategoryFilter === cat.id
                              ? 'bg-[#9a0002] text-white shadow-xs'
                              : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fdeaea]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Stickers Grid */}
                    <div className="grid grid-cols-4 gap-2 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                      {STICKER_COLLECTION.filter((s) => {
                        const matchesCat =
                          stickerCategoryFilter === 'all' || s.category === stickerCategoryFilter;
                        const matchesSearch =
                          !searchQuery.trim() ||
                          s.label?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.emoji?.includes(searchQuery);
                        return matchesCat && matchesSearch;
                      }).map((stk) => (
                        <button
                          key={stk.id}
                          onClick={() => {
                            handleAddStickerToCanvas(stk.emoji);
                            setActiveDrawer(null);
                          }}
                          className="h-12 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#9a0002] hover:bg-[#fdeaea] flex items-center justify-center text-2xl transition-all hover:scale-110 active:scale-95 shadow-xs"
                          title={stk.label}
                        >
                          <span>{stk.emoji}</span>
                        </button>
                      ))}
                    </div>

                    {/* Selected Sticker Controls */}
                    {selectedElement && selectedElement.type === 'sticker' && (
                      <div className="p-3.5 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-3 animate-scaleUp">
                        <div className="flex items-center justify-between pb-2 border-b border-[#ebdcd0]">
                          <span className="text-xs font-bold text-[#9a0002]">
                            Sticker Size ({selectedElement.fontSize || 48}px)
                          </span>
                          <button
                            onClick={() => onDeleteElement(selectedElement.id)}
                            className="text-[11px] font-bold text-[#9a0002] hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                        <input
                          type="range"
                          min="24"
                          max="120"
                          value={selectedElement.fontSize || 48}
                          onChange={(e) => onUpdateElement(selectedElement.id, {
                            fontSize: parseInt(e.target.value),
                            width: parseInt(e.target.value) * 1.3,
                            height: parseInt(e.target.value) * 1.3
                          })}
                          className="w-full accent-[#9a0002]"
                        />

                        {/* Position controls for sticker */}
                        <div className="pt-2 border-t border-[#ebdcd0]">
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                            <span className="flex items-center space-x-1">
                              <Move className="w-3 h-3 text-[#9a0002]" />
                              <span>Position</span>
                            </span>
                            <span className="text-[#883144] font-mono text-[10px]">
                              X:{Math.round(selectedElement.x || 50)}% Y:{Math.round(selectedElement.y || 50)}%
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="flex items-center space-x-1">
                              <span className="font-bold text-[#4a0717]">X:</span>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={Math.round(selectedElement.x || 50)}
                                onChange={(e) => onUpdateElement(selectedElement.id, { x: parseInt(e.target.value) })}
                                className="flex-1 accent-[#9a0002]"
                              />
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="font-bold text-[#4a0717]">Y:</span>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={Math.round(selectedElement.y || 50)}
                                onChange={(e) => onUpdateElement(selectedElement.id, { y: parseInt(e.target.value) })}
                                className="flex-1 accent-[#9a0002]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ===== DRAWER 3: TEXT ===== */}
                {activeDrawer === 'text' && (
                  <div className="space-y-4">
                    {/* Add Text Buttons */}
                    <div>
                      <label className="block text-xs font-bold text-[#4a0717] mb-2">
                        Add Text to Active Page ({activePage}):
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          onClick={() => handleAddTextBox('heading')}
                          className="p-2.5 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#9a0002] text-[#4a0717] font-bold text-xs shadow-xs hover:scale-[1.02] transition-all flex flex-col items-center"
                        >
                          <span className="font-display text-base">Heading</span>
                          <span className="text-[10px] text-[#883144] font-normal">+ Add Large</span>
                        </button>

                        <button
                          onClick={() => handleAddTextBox('subheading')}
                          className="p-2.5 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#9a0002] text-[#4a0717] font-semibold text-xs shadow-xs hover:scale-[1.02] transition-all flex flex-col items-center"
                        >
                          <span className="font-serif text-sm">Subhead</span>
                          <span className="text-[10px] text-[#883144] font-normal">+ Add Medium</span>
                        </button>

                        <button
                          onClick={() => handleAddTextBox('body')}
                          className="p-2.5 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#9a0002] text-[#4a0717] font-normal text-xs shadow-xs hover:scale-[1.02] transition-all flex flex-col items-center"
                        >
                          <span className="font-body text-xs">Body Note</span>
                          <span className="text-[10px] text-[#883144] font-normal">+ Add Paragraph</span>
                        </button>
                      </div>
                    </div>

                    {/* Cute Fonts (15 Styles Matching Poster) */}
                    <div className="pt-2 border-t border-[#ebdcd0]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[#4a0717] flex items-center space-x-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span>Cute Fonts (15 Styles)</span>
                        </span>
                        <span className="text-[10px] text-[#883144]">Click to add/apply</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                        {FONTS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playPop();
                              if (selectedElement && selectedElement.type === 'text') {
                                onUpdateElement(selectedElement.id, { fontFamily: f.family });
                              } else {
                                onAddElement({
                                  type: 'text',
                                  text: f.name,
                                  fontFamily: f.family,
                                  fontSize: 26,
                                  fontWeight: 'normal',
                                  fontStyle: 'normal',
                                  textAlign: 'center',
                                  color: '#4a0717',
                                  x: 50,
                                  y: 50,
                                  width: 280,
                                  height: 50,
                                  rotation: 0
                                });
                              }
                            }}
                            className="p-2 rounded-xl bg-[#fffdf9] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#9a0002] text-left transition-all group flex flex-col justify-between shadow-xs hover:scale-[1.02]"
                          >
                            <span
                              className="block text-sm leading-snug text-[#4a0717] group-hover:text-[#9a0002] truncate"
                              style={{ fontFamily: f.family }}
                            >
                              {f.name}
                            </span>
                            <span className="block text-[9.5px] text-[#883144] mt-0.5 truncate">
                              {f.style || f.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Selected Text Inspector Controls */}
                    {selectedElement && selectedElement.type === 'text' ? (
                      <div className="p-3.5 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-3 animate-scaleUp">
                        <div className="flex items-center justify-between pb-2 border-b border-[#ebdcd0]">
                          <span className="text-xs font-bold text-[#9a0002] flex items-center space-x-1.5">
                            <Type className="w-3.5 h-3.5" />
                            <span>Selected Text Settings</span>
                          </span>
                          <button
                            onClick={() => onDeleteElement(selectedElement.id)}
                            className="text-[11px] font-bold text-[#9a0002] hover:underline flex items-center space-x-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>

                        {/* Text content textarea */}
                        <div>
                          <label className="block text-[11px] font-bold text-[#4a0717] mb-1">
                            Content
                          </label>
                          <textarea
                            rows={3}
                            value={selectedElement.text || ''}
                            onChange={(e) => onUpdateElement(selectedElement.id, { text: e.target.value })}
                            className="w-full p-2.5 rounded-xl text-xs bg-[#fffdf9] border border-[#ebdcd0] text-[#3b0914] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] resize-none"
                          />
                        </div>

                        {/* Font selector */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1.5">
                            <span>Cute Font Collection (15 Types)</span>
                            <span className="text-[#883144] text-[10px]">Tap to apply</span>
                          </div>
                          
                          <select
                            value={resolveFontFamily(selectedElement.fontFamily)}
                            onChange={(e) => onUpdateElement(selectedElement.id, { fontFamily: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl text-xs bg-[#fffdf9] border border-[#ebdcd0] text-[#3b0914] focus:outline-none focus:border-[#9a0002] mb-2 font-medium"
                          >
                            {FONTS.map((f) => (
                              <option key={f.id} value={f.family} style={{ fontFamily: f.family }}>
                                {f.name}
                              </option>
                            ))}
                          </select>

                          {/* Visual Grid of Cute Fonts */}
                          <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-1.5 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] custom-scrollbar">
                            {FONTS.map((f) => {
                              const isSelected = resolveFontFamily(selectedElement.fontFamily) === f.family;
                              return (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => onUpdateElement(selectedElement.id, { fontFamily: f.family })}
                                  className={`p-2 rounded-lg text-left transition-all border ${
                                    isSelected
                                      ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-sm ring-1 ring-[#9a0002]'
                                      : 'bg-[#fffdf9] text-[#4a0717] border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#fff0f2]'
                                  }`}
                                >
                                  <span className="block text-[14px] leading-tight truncate" style={{ fontFamily: f.family }}>
                                    {f.name}
                                  </span>
                                  <span className={`block text-[9.5px] truncate ${isSelected ? 'text-white/80' : 'text-[#883144]'}`}>
                                    {f.style || f.name}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Font size */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                            <span>Font Size</span>
                            <span className="text-[#9a0002] font-mono font-bold">{selectedElement.fontSize || 20}px</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => {
                                const newSz = Math.max(12, (selectedElement.fontSize || 20) - 2);
                                onUpdateElement(selectedElement.id, { fontSize: newSz });
                              }}
                              className="w-7 h-7 rounded-lg bg-[#fffdf9] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center hover:bg-[#fdeaea] active:scale-95"
                              title="Smaller text"
                            >
                              -
                            </button>
                            <input
                              type="range"
                              min="12"
                              max="72"
                              value={selectedElement.fontSize || 20}
                              onChange={(e) => onUpdateElement(selectedElement.id, { fontSize: parseInt(e.target.value) })}
                              className="flex-1 accent-[#9a0002]"
                            />
                            <button
                              onClick={() => {
                                const newSz = Math.min(72, (selectedElement.fontSize || 20) + 2);
                                onUpdateElement(selectedElement.id, { fontSize: newSz });
                              }}
                              className="w-7 h-7 rounded-lg bg-[#fffdf9] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center hover:bg-[#fdeaea] active:scale-95"
                              title="Larger text"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Style & Align */}
                        <div className="flex items-center space-x-1 pt-1">
                          <button
                            onClick={() => onUpdateElement(selectedElement.id, {
                              fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold'
                            })}
                            className={`p-1.5 rounded-lg border text-xs ${
                              selectedElement.fontWeight === 'bold'
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] text-[#6e0d25]'
                            }`}
                            title="Bold"
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onUpdateElement(selectedElement.id, {
                              fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic'
                            })}
                            className={`p-1.5 rounded-lg border text-xs ${
                              selectedElement.fontStyle === 'italic'
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] text-[#6e0d25]'
                            }`}
                            title="Italic"
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'left' })}
                            className={`p-1.5 rounded-lg border text-xs ${
                              selectedElement.textAlign === 'left'
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] text-[#6e0d25]'
                            }`}
                            title="Align Left"
                          >
                            <AlignLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'center' })}
                            className={`p-1.5 rounded-lg border text-xs ${
                              (selectedElement.textAlign || 'center') === 'center'
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] text-[#6e0d25]'
                            }`}
                            title="Align Center"
                          >
                            <AlignCenter className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onUpdateElement(selectedElement.id, { textAlign: 'right' })}
                            className={`p-1.5 rounded-lg border text-xs ${
                              selectedElement.textAlign === 'right'
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] text-[#6e0d25]'
                            }`}
                            title="Align Right"
                          >
                            <AlignRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Color swatches */}
                        <div>
                          <label className="block text-[11px] font-bold text-[#4a0717] mb-1.5">
                            Text Color
                          </label>
                          <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                            {COLOR_PALETTE.map((c) => (
                              <button
                                key={c}
                                onClick={() => onUpdateElement(selectedElement.id, { color: c })}
                                className={`w-5 h-5 rounded-full border border-[#ebdcd0] transition-transform ${
                                  selectedElement.color === c ? 'scale-125 ring-2 ring-[#9a0002]' : 'hover:scale-110'
                                }`}
                                style={{ backgroundColor: c }}
                                title={c}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Position controls for text */}
                        <div className="pt-2 border-t border-[#ebdcd0]">
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                            <span className="flex items-center space-x-1">
                              <Move className="w-3 h-3 text-[#9a0002]" />
                              <span>Position on Card</span>
                            </span>
                            <span className="text-[#883144] font-mono text-[10px]">
                              X:{Math.round(selectedElement.x || 50)}% Y:{Math.round(selectedElement.y || 50)}%
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="flex items-center space-x-1">
                              <span className="font-bold text-[#4a0717]">X:</span>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={Math.round(selectedElement.x || 50)}
                                onChange={(e) => onUpdateElement(selectedElement.id, { x: parseInt(e.target.value) })}
                                className="flex-1 accent-[#9a0002]"
                              />
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="font-bold text-[#4a0717]">Y:</span>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={Math.round(selectedElement.y || 50)}
                                onChange={(e) => onUpdateElement(selectedElement.id, { y: parseInt(e.target.value) })}
                                className="flex-1 accent-[#9a0002]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-[#fdeaea]/60 border border-[#f8c8ce] text-center text-xs text-[#883144]">
                        Click any text on the card or add a new box above.
                      </div>
                    )}

                    {/* Curated Sweet Wishes & Prompts */}
                    <div className="pt-2 border-t border-[#ebdcd0]">
                      <span className="text-xs font-bold text-[#4a0717] mb-2 flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
                        <span>Sweet Wishes (1-Click Add)</span>
                      </span>
                      <div className="space-y-2 mt-2 max-h-48 overflow-y-auto">
                        {(WISH_PROMPTS[card.occasion] || WISH_PROMPTS.custom).map((p, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              soundEngine.playPop();
                              onAddElement({
                                type: 'text',
                                side: activePage,
                                text: `${p.title}\n\n${p.message}`,
                                fontSize: 14,
                                fontFamily: "'Fraunces', serif",
                                fontWeight: 'normal',
                                textAlign: 'center',
                                color: '#3b0914',
                                x: 50,
                                y: 55,
                                width: 280,
                                height: 120,
                                rotation: 0
                              });
                              setActiveDrawer(null); // Auto-close drawer
                            }}
                            className="p-2.5 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] hover:border-[#9a0002] hover:bg-[#fdeaea]/60 cursor-pointer transition-all text-left group"
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-[#9a0002] mb-0.5">
                              <span>{p.tone}</span>
                              <span className="text-[10px] text-[#9a0002] font-bold">+ Add</span>
                            </div>
                            <p className="text-xs text-[#4a0717] font-medium line-clamp-2">
                              {p.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ===== DRAWER: PAGES & MULTI-PAGE MANAGER ===== */}
                {activeDrawer === 'pages' && (
                  <div className="space-y-4">
                    {/* Top Action: + Add New Page */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playPageTurn();
                          if (onAddPage) onAddPage();
                        }}
                        className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-2xl bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md shadow-[#9a0002]/25 transition-all active:scale-98 cursor-pointer group"
                      >
                        <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                        <span>+ Add New Page</span>
                      </button>

                      {/* Overview Info Pill */}
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] text-[11px] text-[#6e0d25]">
                        <div className="flex items-center space-x-1.5 font-semibold">
                          <BookOpen className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span>Total Pages: <strong>{pagesList.length}</strong></span>
                        </div>
                        <span className="text-[10px] text-[#883144] italic">
                          {pagesList.length <= 2 && cardSafe.cardType !== 'letter' ? '2-Page Fold Card' : 'Multi-Page Letter'}
                        </span>
                      </div>
                    </div>

                    {/* Pages List */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-[#4a0717]">
                        <span>Pages in this Creation</span>
                        <span className="text-[10px] text-[#883144] font-medium">Click to edit</span>
                      </div>

                      <div className="space-y-2 max-h-[360px] overflow-y-auto pr-0.5">
                        {pagesList.map((pageId, index) => {
                          const isActive = activePage === pageId;
                          const pageTitle =
                            pageId === 'front'
                              ? 'Page 1: Front Cover'
                              : pageId === 'inside'
                              ? 'Page 2: Inside Letter'
                              : `Page ${index + 1}: ${pageId.replace('page_', 'Page ')}`;
                          const pageElements = elements.filter((el) => (el.side || 'front') === pageId);

                          return (
                            <div
                              key={pageId}
                              onClick={() => {
                                soundEngine.playPageTurn();
                                onChangePage(pageId);
                              }}
                              className={`p-3 rounded-2xl border transition-all cursor-pointer relative group ${
                                isActive
                                  ? 'bg-gradient-to-r from-[#fff5f6] to-[#fdeaea] border-[#9a0002] shadow-sm shadow-[#9a0002]/10 ring-1 ring-[#9a0002]/30'
                                  : 'bg-[#fffdf9] border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#faf4ec]'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center space-x-2">
                                  <div
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                                      isActive
                                        ? 'bg-[#9a0002] text-white shadow-xs'
                                        : 'bg-[#fdeaea] text-[#6e0d25] border border-[#f8c8ce]'
                                    }`}
                                  >
                                    {index + 1}
                                  </div>
                                  <span className={`text-xs font-bold tracking-tight ${isActive ? 'text-[#9a0002]' : 'text-[#4a0717]'}`}>
                                    {pageTitle}
                                  </span>
                                </div>

                                {isActive && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#9a0002] text-white text-[9px] font-bold shadow-2xs">
                                    Editing Now
                                  </span>
                                )}
                              </div>

                              {/* Page details & actions row */}
                              <div className="flex items-center justify-between pt-1 border-t border-[#f5e6e8] mt-1 text-[11px] text-[#883144]">
                                <span>
                                  {pageElements.length === 0
                                    ? 'Blank page'
                                    : pageElements.length === 1
                                    ? '1 element'
                                    : `${pageElements.length} elements`}
                                </span>

                                <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                                  {/* Duplicate Page */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onDuplicatePage) {
                                        onDuplicatePage(pageId);
                                      } else if (onAddPage) {
                                        onAddPage();
                                      }
                                    }}
                                    className="p-1 rounded-lg text-[#6e0d25] hover:bg-white hover:text-[#9a0002] transition-colors"
                                    title="Duplicate this page"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Move Up */}
                                  {index > 0 && onReorderPages && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newOrder = [...pagesList];
                                        const temp = newOrder[index - 1];
                                        newOrder[index - 1] = newOrder[index];
                                        newOrder[index] = temp;
                                        onReorderPages(newOrder);
                                      }}
                                      className="p-1 rounded-lg text-[#6e0d25] hover:bg-white hover:text-[#9a0002] transition-colors"
                                      title="Move page up"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* Move Down */}
                                  {index < pagesList.length - 1 && onReorderPages && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newOrder = [...pagesList];
                                        const temp = newOrder[index + 1];
                                        newOrder[index + 1] = newOrder[index];
                                        newOrder[index] = temp;
                                        onReorderPages(newOrder);
                                      }}
                                      className="p-1 rounded-lg text-[#6e0d25] hover:bg-white hover:text-[#9a0002] transition-colors"
                                      title="Move page down"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* Delete Page */}
                                  {pagesList.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onDeletePage) onDeletePage(pageId);
                                      }}
                                      className="p-1 rounded-lg text-[#883144] hover:bg-[#ffe5e5] hover:text-[#9a0002] transition-colors"
                                      title="Delete this page"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quick Starter Templates for New Pages */}
                    <div className="pt-2 border-t border-[#ebdcd0] space-y-2">
                      <span className="text-[11px] font-bold text-[#4a0717] block">
                        💡 Add Page with Starter Idea:
                      </span>
                      <div className="grid grid-cols-2 gap-2 text-left">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playPageTurn();
                            if (onAddPage) onAddPage();
                            const targetPage = 'page_' + (pagesList.length + 1);
                            setTimeout(() => {
                              onAddElement({
                                type: 'text',
                                userAdded: true,
                                side: targetPage,
                                text: 'My dearest love,\nEvery moment with you is a memory I treasure forever...',
                                fontSize: 16,
                                fontFamily: 'Caveat',
                                textAlign: 'left',
                                color: '#4a0717',
                                x: 35,
                                y: 40,
                                width: 250,
                                height: 120
                              });
                            }, 60);
                          }}
                          className="p-2.5 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#faf4ec] text-left transition-all"
                        >
                          <div className="text-sm mb-1">📜</div>
                          <p className="text-[11px] font-bold text-[#4a0717]">Love Letter Page</p>
                          <p className="text-[9.5px] text-[#883144]">Handwritten love note</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playPageTurn();
                            if (onAddPage) onAddPage();
                            const targetPage = 'page_' + (pagesList.length + 1);
                            setTimeout(() => {
                              onAddElement({
                                type: 'sticker',
                                userAdded: true,
                                side: targetPage,
                                emoji: '📸',
                                fontSize: 48,
                                x: 130,
                                y: 35,
                                width: 60,
                                height: 60
                              });
                            }, 60);
                          }}
                          className="p-2.5 rounded-xl bg-[#fffdf9] border border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#faf4ec] text-left transition-all"
                        >
                          <div className="text-sm mb-1">🖼️</div>
                          <p className="text-[11px] font-bold text-[#4a0717]">Photo Page</p>
                          <p className="text-[9.5px] text-[#883144]">Ready for photos</p>
                        </button>
                      </div>
                    </div>

                    {/* Romantic Hint Banner */}
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-[#fdeaea] to-[#fff5f6] border border-[#f8c8ce] text-left text-xs space-y-1">
                      <div className="flex items-center space-x-1.5 text-[#9a0002] font-bold text-[11px]">
                        <span>🎀</span>
                        <span>Pasindida Tip</span>
                      </div>
                      <p className="text-[10.5px] text-[#6e0d25] leading-relaxed">
                        Add as many pages as you like for poems, memories, anniversary letters, and photo albums!
                      </p>
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 4: UPLOADS & PHOTOS ===== */}
                {activeDrawer === 'uploads' && (
                  <div className="space-y-4">
                    {/* Upload button */}
                    <div>
                      <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-[#f8c8ce] bg-[#fdeaea]/40 hover:bg-[#fdeaea]/70 cursor-pointer transition-all">
                        <Upload className="w-6 h-6 text-[#9a0002] mb-1 animate-bounce" />
                        <span className="text-xs font-bold text-[#4a0717]">
                          {isUploading ? 'Uploading & Optimizing...' : 'Upload Photos from Device'}
                        </span>
                        <span className="text-[10px] text-[#883144] mt-0.5">
                          JPG, PNG, GIF
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleMultipleImageUpload}
                          disabled={isUploading}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Asset library */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-[#4a0717] flex items-center space-x-1.5">
                          <FolderPlus className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span>My Photos ({uploadedAssets.length})</span>
                        </label>
                        <span className="text-[10px] text-[#883144]">Click to place</span>
                      </div>

                      {uploadedAssets.length === 0 ? (
                        <div className="p-4 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] text-center text-xs text-[#883144]">
                          No photos uploaded yet. Click above to upload!
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                          {uploadedAssets.map((asset) => (
                            <div
                              key={asset.id}
                              onClick={() => handleAddImageFromAsset(asset)}
                              className="group relative h-20 rounded-xl overflow-hidden border border-[#ebdcd0] hover:border-[#9a0002] cursor-pointer shadow-xs bg-[#faf4ec]"
                            >
                              <img
                                src={asset.url}
                                alt={asset.name}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                              />
                              <button
                                onClick={(e) => handleDeleteAsset(asset.id, e)}
                                className="absolute top-1 right-1 p-1 rounded-full bg-[#9a0002] text-white opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                                title="Delete from Library"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Selected Image Inspector */}
                    {selectedElement && selectedElement.type === 'image' && (
                      <div className="p-3.5 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-3 animate-scaleUp">
                        <div className="flex items-center justify-between pb-2 border-b border-[#ebdcd0]">
                          <span className="text-xs font-bold text-[#9a0002] flex items-center space-x-1.5">
                            <Crop className="w-3.5 h-3.5" />
                            <span>Photo Frame Style</span>
                          </span>
                          <button
                            onClick={() => onDeleteElement(selectedElement.id)}
                            className="text-[11px] font-bold text-[#9a0002] hover:underline"
                          >
                            Delete
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          {[
                            { id: 'polaroid', label: 'Polaroid' },
                            { id: 'scallop', label: 'Scallop' },
                            { id: 'cherry-border', label: 'Cherry Border' },
                            { id: 'heart', label: 'Heart' },
                            { id: 'washi-tape', label: 'Tape' },
                            { id: 'none', label: 'Clean' }
                          ].map((f) => (
                            <button
                              key={f.id}
                              onClick={() => onUpdateElement(selectedElement.id, { frame: f.id })}
                              className={`py-1.5 px-1 rounded-xl text-center font-bold text-[11px] transition-all border ${
                                (selectedElement.frame || 'none') === f.id
                                  ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-xs'
                                  : 'bg-[#fffdf9] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#faf4ec]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>

                        {/* Photo size slider */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                            <span>Photo Size / Scale</span>
                            <span className="text-[#9a0002] font-mono font-bold">{Math.round(selectedElement.width || 180)}px</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => {
                                const curW = selectedElement.width || 180;
                                const curH = selectedElement.height || 180;
                                const newW = Math.max(60, curW - 20);
                                const newH = Math.max(60, Math.round(curH * (newW / curW)));
                                onUpdateElement(selectedElement.id, { width: newW, height: newH });
                              }}
                              className="w-7 h-7 rounded-lg bg-[#fffdf9] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center hover:bg-[#fdeaea] active:scale-95"
                              title="Smaller photo"
                            >
                              -
                            </button>
                            <input
                              type="range"
                              min="60"
                              max="400"
                              value={selectedElement.width || 180}
                              onChange={(e) => {
                                const newW = parseInt(e.target.value);
                                const curW = selectedElement.width || 180;
                                const curH = selectedElement.height || 180;
                                const newH = Math.round(curH * (newW / curW));
                                onUpdateElement(selectedElement.id, { width: newW, height: newH });
                              }}
                              className="flex-1 accent-[#9a0002]"
                            />
                            <button
                              onClick={() => {
                                const curW = selectedElement.width || 180;
                                const curH = selectedElement.height || 180;
                                const newW = Math.min(420, curW + 20);
                                const newH = Math.min(420, Math.round(curH * (newW / curW)));
                                onUpdateElement(selectedElement.id, { width: newW, height: newH });
                              }}
                              className="w-7 h-7 rounded-lg bg-[#fffdf9] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center hover:bg-[#fdeaea] active:scale-95"
                              title="Larger photo"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Polaroid caption if polaroid */}
                        {selectedElement.frame === 'polaroid' && (
                          <div>
                            <label className="block text-[11px] font-bold text-[#4a0717] mb-1">
                              Polaroid Handwritten Note
                            </label>
                            <input
                              type="text"
                              value={selectedElement.caption || ''}
                              onChange={(e) => onUpdateElement(selectedElement.id, { caption: e.target.value })}
                              placeholder="e.g. Forever yours"
                              className="w-full px-2.5 py-1.5 rounded-xl text-xs bg-[#fffdf9] border border-[#ebdcd0] text-[#3b0914] focus:outline-none focus:border-[#9a0002] font-handwritten"
                            />
                          </div>
                        )}

                        {/* Position Placement */}
                        <div className="pt-2 border-t border-[#ebdcd0]">
                          <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1.5">
                            <span>Placement on Card</span>
                            <button
                              onClick={() => onUpdateElement(selectedElement.id, { x: 50, y: 50 })}
                              className="text-[10px] text-[#9a0002] hover:underline"
                            >
                              Center
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <div className="flex justify-between text-[10px] text-[#6e0d25] mb-0.5">
                                <span>Left-Right</span>
                                <span className="font-mono">{selectedElement.x || 50}%</span>
                              </div>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={selectedElement.x || 50}
                                onChange={(e) => onUpdateElement(selectedElement.id, { x: parseInt(e.target.value) })}
                                className="w-full accent-[#9a0002] h-1.5"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10px] text-[#6e0d25] mb-0.5">
                                <span>Top-Bottom</span>
                                <span className="font-mono">{selectedElement.y || 50}%</span>
                              </div>
                              <input
                                type="range"
                                min="5"
                                max="95"
                                value={selectedElement.y || 50}
                                onChange={(e) => onUpdateElement(selectedElement.id, { y: parseInt(e.target.value) })}
                                className="w-full accent-[#9a0002] h-1.5"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ===== DRAWER 5: DESIGN & THEMES ===== */}
                {activeDrawer === 'theme' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-[#4a0717] mb-2.5">
                        Card Color Presets:
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {THEME_PRESETS.map((preset) => {
                          const isSelected = card.theme?.id === preset.id;
                          return (
                            <div
                              key={preset.id}
                              onClick={() => onChangeCard({ theme: preset })}
                              className={`p-2.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                isSelected
                                  ? 'border-[#9a0002] bg-[#fdeaea] shadow-xs ring-2 ring-[#9a0002]/20'
                                  : 'border-[#ebdcd0] bg-[#fffdf9] hover:border-[#f8c8ce]'
                              }`}
                            >
                              <div
                                className="h-8 rounded-xl mb-1.5 flex items-center justify-center text-xs shadow-inner"
                                style={{ background: preset.bgGradient }}
                              >
                                <span className="font-bold text-[11px]" style={{ color: preset.textColor }}>
                                  {preset.name}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-[#4a0717] truncate">
                                  {preset.name}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-[#9a0002] shrink-0" />}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Gingham Pattern Textures */}
                    <div className="pt-2 border-t border-[#ebdcd0]">
                      <label className="block text-xs font-bold text-[#4a0717] mb-2">
                        Background Textures:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'gingham-pink', label: 'Pink' },
                          { id: 'gingham-red', label: 'Red' },
                          { id: 'gingham-vanilla', label: 'Vanilla' }
                        ].map((p) => (
                          <button
                            key={p.id}
                            onClick={() => onChangeCard({
                              theme: { ...card.theme, cardPattern: p.id }
                            })}
                            className={`py-1.5 px-1 rounded-xl text-[11px] font-bold border transition-all text-center ${
                              card.theme?.cardPattern === p.id
                                ? 'bg-[#9a0002] text-white border-[#9a0002]'
                                : 'bg-[#fffdf9] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#faf4ec]'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 6: MOTION & ANIMATION ===== */}
                {activeDrawer === 'animation' && (
                  <div className="space-y-4">
                    <div className="p-3 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce]">
                      <h4 className="text-xs font-bold text-[#9a0002] flex items-center space-x-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>Atmospheric Celebration Effects</span>
                      </h4>
                      <p className="text-[11px] text-[#7e2a3c] mt-1 leading-relaxed">
                        Click to trigger live full-screen effects:
                      </p>
                      <div className="grid grid-cols-2 gap-2 mt-2.5">
                        {['confetti', 'hearts', 'sparkles', 'cherries'].map((fx) => (
                          <button
                            key={fx}
                            onClick={() => {
                              soundEngine.playSparkle();
                              triggerFX(fx);
                            }}
                            className="py-1.5 px-2 rounded-xl bg-white border border-[#f8c8ce] text-xs font-bold text-[#9a0002] hover:bg-[#fad4dc] capitalize shadow-xs transition-all"
                          >
                            {fx}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Element entrance animation */}
                    {selectedElement ? (
                      <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-2">
                        <span className="text-xs font-bold text-[#4a0717]">
                          Selected Element Entrance
                        </span>
                        <select
                          value={selectedElement.animation?.entrance || 'fadeIn'}
                          onChange={(e) => onUpdateElement(selectedElement.id, {
                            animation: {
                              ...(selectedElement.animation || {}),
                              entrance: e.target.value
                            }
                          })}
                          className="w-full px-3 py-2 rounded-xl text-xs bg-[#fffdf9] border border-[#ebdcd0] text-[#3b0914] focus:outline-none"
                        >
                          <option value="fadeIn">Fade In</option>
                          <option value="slideUp">Slide Up</option>
                          <option value="popBounce">Pop Bounce</option>
                          <option value="typewriter">Typewriter</option>
                        </select>
                      </div>
                    ) : (
                      <p className="text-xs text-[#883144] text-center">
                        Select an element to configure its entrance animation.
                      </p>
                    )}
                  </div>
                )}

                {/* ===== DRAWER 7: LAYERS ===== */}
                {activeDrawer === 'layers' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-[#4a0717]">
                      <span>Page Elements ({elements.filter((el) => (el.side || 'front') === activePage).length})</span>
                      <button
                        onClick={onClearPage}
                        className="text-[11px] text-[#9a0002] hover:underline"
                      >
                        Clear Page
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {elements
                        .filter((el) => (el.side || 'front') === activePage)
                        .slice()
                        .reverse()
                        .map((el) => {
                          const isSelected = selectedElementId === el.id;
                          return (
                            <div
                              key={el.id}
                              onClick={() => onSelectElement(el.id)}
                              className={`p-2 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-[#fdeaea] border-[#9a0002] shadow-xs'
                                  : 'bg-[#fffdf9] border-[#ebdcd0] hover:bg-[#faf4ec]'
                              }`}
                            >
                              <div className="flex items-center space-x-2 truncate">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#fdeaea] text-[#9a0002]">
                                  {el.type === 'text' ? 'TXT' : el.type === 'image' ? 'IMG' : (el.emoji || 'STK')}
                                </span>
                                <span className="text-xs font-medium text-[#4a0717] truncate max-w-[140px]">
                                  {el.type === 'text' ? el.text || 'Text' : el.type === 'image' ? 'Photo' : 'Sticker'}
                                </span>
                              </div>

                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderElement(el.id, 'forward');
                                  }}
                                  className="p-1 rounded text-[#6e0d25] hover:bg-[#fffdf9]"
                                  title="Bring Forward"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onReorderElement(el.id, 'backward');
                                  }}
                                  className="p-1 rounded text-[#6e0d25] hover:bg-[#fffdf9]"
                                  title="Send Backward"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteElement(el.id);
                                  }}
                                  className="p-1 rounded text-[#9a0002] hover:bg-[#ffe5e5]"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= 3. SPACIOUS HERO CANVAS STAGE ================= */}
        {/* Full flexible width without congestion, exactly as requested! */}
        <main
          onClick={() => {
            onSelectElement(null);
            if (activeDrawer) setActiveDrawer(null); // Clicking canvas closes sidebar so it's not congested!
          }}
          className="flex-1 relative flex flex-col items-center justify-center p-2 sm:p-4 overflow-y-auto bg-[#faf4ec] min-w-0"
        >
          {/* Zoom Level Wrapper */}
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
              transition: 'transform 0.15s ease-out'
            }}
            className="flex items-center justify-center select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* The Physical Card Canvas Container */}
            <div
              ref={cardRef}
              id="aura-card-element"
              className={`relative shadow-2xl transition-all border border-[#ebdcd0] ${
                card.templateImage || card.theme?.templateImage
                  ? 'h-[calc(100vh-180px)] max-h-[500px] min-h-[300px] aspect-[9/16] max-w-[calc(100vw-76px)] rounded-lg'
                  : 'w-[min(340px,calc(100vw-76px))] sm:w-[390px] md:w-[420px] h-[calc(100vh-180px)] max-h-[500px] min-h-[300px] rounded-xl'
              }`}
            >
              <InteractiveCanvas
                pageId={activePage}
                theme={card.theme || {}}
                font={card.font || {}}
                templateImage={card.templateImage || card.theme?.templateImage || null}
                elements={card.elements || []}
                selectedElementId={selectedElementId}
                onSelectElement={onSelectElement}
                onUpdateElement={onUpdateElement}
                onDuplicateElement={onDuplicateElement}
                onDeleteElement={onDeleteElement}
                onReorderElement={onReorderElement}
                cardType={card.cardType || 'greeting'}
              />
            </div>
          </div>

          {/* Quick Page Turn Pill (Easy thumb access on mobile & desktop) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 left-2 sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 z-20 flex items-center bg-[#fffdf9]/95 backdrop-blur-md border border-[#ebdcd0] rounded-full p-1 shadow-md shadow-[#6e0d25]/10 text-xs font-bold text-[#6e0d25]"
          >
            {isGreetingCard ? (
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    onChangePage('front');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activePage === 'front'
                      ? 'bg-[#9a0002] text-white shadow-xs'
                      : 'text-[#6e0d25] hover:bg-[#fdeaea]'
                  }`}
                  title="Turn to Front Cover"
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    onChangePage('inside');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activePage === 'inside'
                      ? 'bg-[#9a0002] text-white shadow-xs'
                      : 'text-[#6e0d25] hover:bg-[#fdeaea]'
                  }`}
                  title="Turn to Inside Letter"
                >
                  Inside
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-1">
                {pagesList.map((p, idx) => {
                  const label = p === 'front' ? 'Front' : p === 'inside' ? 'Inside' : `P${idx + 1}`;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        soundEngine.playPageTurn();
                        onChangePage(p);
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        activePage === p
                          ? 'bg-[#9a0002] text-white shadow-xs'
                          : 'text-[#6e0d25] hover:bg-[#fdeaea]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPageTurn();
                    if (onAddPage) onAddPage();
                  }}
                  className="p-1 rounded-full text-[#9a0002] hover:bg-[#fdeaea] transition-colors cursor-pointer"
                  title="Add Page"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Canva-style Bottom Right Zoom & Canvas Controls (Desktop only to prevent cluttering mobile screen) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="hidden sm:flex absolute bottom-2 right-2 sm:bottom-5 sm:right-5 items-center space-x-1.5 sm:space-x-2 bg-[#fffdf9]/95 backdrop-blur-md border border-[#ebdcd0] rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 shadow-lg z-20 text-xs font-bold text-[#6e0d25]"
          >
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.4, Math.round((z - 0.1) * 10) / 10))}
              className="p-1 rounded-full hover:bg-[#fdeaea] transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5 text-[#6e0d25]" />
            </button>

            {/* Slider track matching Canva screenshot */}
            <input
              type="range"
              min="0.4"
              max="1.6"
              step="0.05"
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
              className="hidden sm:inline-block w-20 sm:w-28 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
            />

            <span className="w-9 sm:w-10 text-center text-[10px] sm:text-[11px] font-mono font-bold text-[#4a0717]">
              {Math.round(zoomLevel * 100)}%
            </span>

            <button
              onClick={() => setZoomLevel((z) => Math.min(1.6, Math.round((z + 0.1) * 10) / 10))}
              className="p-1 rounded-full hover:bg-[#fdeaea] transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5 text-[#6e0d25]" />
            </button>

            <div className="w-px h-3.5 bg-[#ebdcd0]" />

            <button
              onClick={() => setZoomLevel(1)}
              className="text-[10px] px-1.5 py-0.5 rounded-full hover:bg-[#fdeaea] transition-colors text-[#9a0002] font-bold cursor-pointer"
              title="Reset Zoom (100%)"
            >
              Reset
            </button>
          </div>
        </main>
      </div>

      {/* Mobile Canva Bottom Tool Rail (< sm) */}
      <nav className="flex sm:hidden w-full bg-[#6e0d25] text-[#fff0f2] items-center space-x-1 px-2 py-1.5 shrink-0 z-30 shadow-lg border-t border-[#881030] overflow-x-auto no-scrollbar justify-between">
        {toolRailItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeDrawer === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleToggleDrawer(item.id)}
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl shrink-0 min-w-[50px] transition-all ${
                isActive
                  ? 'bg-[#fff5f6] text-[#6e0d25] shadow-xs font-bold'
                  : 'text-[#f8c8ce] hover:bg-[#881030]/60 active:scale-95'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#9a0002]' : 'text-[#f8c8ce]'}`} />
              <span className="text-[9px] tracking-tight mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
