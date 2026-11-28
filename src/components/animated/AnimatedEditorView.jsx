import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Wand2,
  Play,
  Pause,
  RotateCcw,
  Undo2,
  Redo2,
  Sparkles,
  Save,
  Share2,
  Heart,
  Film,
  Check,
  Plus,
  ArrowLeft,
  Compass,
  MapPin,
  User,
  Users,
  Smile,
  Type,
  Upload,
  Palette,
  Mail,
  Music,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sliders,
  X,
  Trash2,
  Copy,
  Clock,
  ZoomIn,
  ZoomOut,
  Maximize,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Move,
  RotateCw,
  MessageSquare,
  Download
} from 'lucide-react';
import { AnimatedCanvas } from './AnimatedCanvas';
import { AnimatedSceneList } from './AnimatedSceneList';
import { AnimatedTimelineBar } from './AnimatedTimelineBar';
import { StoryPromptModal } from './StoryPromptModal';
import { AnimatedPlayerModal } from './AnimatedPlayerModal';
import { CustomSceneModal } from './CustomSceneModal';
import { AnimatedExportVideoModal } from './AnimatedExportVideoModal';
import { KhatPaymentModal } from '../KhatPaymentModal';
import { isItemPaid } from '../../services/paymentService';
import { CharacterFigure } from '../scenes/SceneCharacters';
import {
  SAMPLE_ANIMATED_LETTERS,
  createDefaultScene,
  normalizeAnimatedLetter,
  createBlankAnimatedLetter,
  ELEMENT_ANIMATIONS
} from '../../types/animatedLetter';
import { useTimeline } from '../../hooks/useTimeline';
import { soundEngine } from '../../services/audioSynth';
import { triggerFX } from '../../services/fxEngine';
import {
  saveToLocalCollection,
  saveAnimatedDraft,
  getSavedAnimatedDraft,
  encodeAnimatedLetterToURL,
  createSecureShareLink,
  saveAssetToLibrary,
  getStoredAssets
} from '../../services/shareService';
import { processUploadedImage } from '../../services/imageService';
import sceneAssets from '../../data/sceneAssets.json';
import { FONTS, STICKER_COLLECTION } from '../../data/templates';

export const AnimatedEditorView = ({
  initialLetter = null,
  onNavigateHome,
  onChangeLetter
}) => {
  // Load draft or initial sample
  const [letter, setLetter] = useState(() => {
    if (initialLetter) return normalizeAnimatedLetter(initialLetter);
    const draft = getSavedAnimatedDraft();
    return draft ? normalizeAnimatedLetter(draft) : normalizeAnimatedLetter(SAMPLE_ANIMATED_LETTERS[0]);
  });

  useEffect(() => {
    // Sanitize any loaded legacy draft to guarantee no stuck cups or unwanted stickers remain
    setLetter((prev) => normalizeAnimatedLetter(prev));
  }, []);

  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCustomSceneModal, setShowCustomSceneModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(false);

  // Canva-Style Collapsible Flyout Drawer
  // Default: null (CLOSED initially so the canvas has maximum space and is not congested!)
  const [activeDrawer, setActiveDrawer] = useState(null);

  // Drawer Search & Category Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [charCategoryFilter, setCharCategoryFilter] = useState('all');
  const [stickerCategoryFilter, setStickerCategoryFilter] = useState('all');
  const [selectedCharSlot, setSelectedCharSlot] = useState(0);

  // Asset Library & Uploading
  const [uploadedAssets, setUploadedAssets] = useState(getStoredAssets());
  const [isUploading, setIsUploading] = useState(false);

  // Zoom Level on Stage
  const [zoomLevel, setZoomLevel] = useState(1);

  // Stored reusable custom locations
  const [customLocations, setCustomLocations] = useState(() => {
    try {
      const stored = localStorage.getItem('khat_custom_locations');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const handleSaveCustomLocation = (newLoc) => {
    setCustomLocations((prev) => {
      const filtered = prev.filter((l) => l.name !== newLoc.name);
      const updated = [newLoc, ...filtered];
      try {
        localStorage.setItem('khat_custom_locations', JSON.stringify(updated));
      } catch { }
      return updated;
    });
  };

  const handleCreateCustomScene = (newScene) => {
    soundEngine.playPop();
    triggerFX('sparkles');
    const updatedScenes = [...(letter.scenes || []), newScene];
    updatedScenes.forEach((s, idx) => (s.order = idx + 1));
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setActiveSceneIndex(updatedScenes.length - 1);
    jumpToScene(updatedScenes.length - 1);
    // Auto-close drawer on creation
    setActiveDrawer(null);
  };

  // Undo / Redo history
  const [history, setHistory] = useState([letter]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const isUndoRedoRef = useRef(false);

  const commitHistory = useCallback((nextLetter) => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      return;
    }
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      const next = [...sliced, JSON.parse(JSON.stringify(nextLetter))];
      return next.slice(-25);
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 24));
    saveAnimatedDraft(nextLetter);
    if (onChangeLetter) onChangeLetter(nextLetter);
  }, [historyIndex, onChangeLetter]);

  // Hook into useTimeline for live editor playback
  const {
    currentTime,
    totalDuration,
    isPlaying,
    playbackSpeed,
    reducedMotion,
    currentScene,
    currentSceneIndex,
    sceneLocalTime,
    setPlaybackSpeed,
    play,
    pause,
    restart,
    seek,
    jumpToScene
  } = useTimeline(letter.scenes, {
    initialPlay: false,
    loop: false
  });

  // Keep activeSceneIndex synchronized when timeline is playing
  useEffect(() => {
    if (isPlaying && currentSceneIndex !== activeSceneIndex) {
      setActiveSceneIndex(currentSceneIndex);
    }
  }, [isPlaying, currentSceneIndex, activeSceneIndex]);

  // Escape key handler: closes drawer or deselects element
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeDrawer) {
          setActiveDrawer(null);
        } else if (selectedElementId) {
          setSelectedElementId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer, selectedElementId]);

  // Toggle Drawer handler
  const handleToggleDrawer = (drawerId) => {
    soundEngine.playPop();
    setActiveDrawer((prev) => (prev === drawerId ? null : drawerId));
  };

  // Select scene directly
  const handleSelectScene = (idx) => {
    soundEngine.playPop();
    setActiveSceneIndex(idx);
    setSelectedElementId(null);
    jumpToScene(idx);
    // Close drawer so canvas opens up
    setActiveDrawer(null);
  };

  // Add new scene
  const handleAddScene = () => {
    soundEngine.playPop();
    const newScene = createDefaultScene(
      (letter.scenes?.length || 0) + 1,
      `Scene ${(letter.scenes?.length || 0) + 1}`
    );
    const updatedScenes = [...(letter.scenes || []), newScene];
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setActiveSceneIndex(updatedScenes.length - 1);
    jumpToScene(updatedScenes.length - 1);
    // Auto-close drawer
    setActiveDrawer(null);
  };

  // Duplicate scene
  const handleDuplicateScene = (idx) => {
    soundEngine.playPop();
    const target = letter.scenes[idx];
    if (!target) return;
    const cloned = {
      ...JSON.parse(JSON.stringify(target)),
      id: 'sc_' + Date.now(),
      title: `${target.title} (Copy)`,
      order: target.order + 1
    };
    const updatedScenes = [...letter.scenes];
    updatedScenes.splice(idx + 1, 0, cloned);
    updatedScenes.forEach((s, i) => (s.order = i + 1));
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setActiveSceneIndex(idx + 1);
    jumpToScene(idx + 1);
    setActiveDrawer(null);
  };

  // Delete scene
  const handleDeleteScene = (idx) => {
    if ((letter.scenes || []).length <= 1) return;
    soundEngine.playPop();
    const updatedScenes = letter.scenes.filter((_, i) => i !== idx);
    updatedScenes.forEach((s, i) => (s.order = i + 1));
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    const nextIdx = Math.max(0, idx - 1);
    setActiveSceneIndex(nextIdx);
    jumpToScene(nextIdx);
  };

  // Reorder scenes
  const handleReorderScene = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= letter.scenes.length) return;
    soundEngine.playPop();
    const copy = [...letter.scenes];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    copy.forEach((s, i) => (s.order = i + 1));
    const nextLetter = { ...letter, scenes: copy };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setActiveSceneIndex(toIdx);
    jumpToScene(toIdx);
  };

  // Scene properties update
  const handleUpdateSceneDuration = (idx, newDuration) => {
    const updatedScenes = [...letter.scenes];
    if (!updatedScenes[idx]) return;
    updatedScenes[idx] = { ...updatedScenes[idx], duration: newDuration };
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
  };

  const handleUpdateSceneTransition = (idx, newTransition) => {
    const updatedScenes = [...letter.scenes];
    if (!updatedScenes[idx]) return;
    updatedScenes[idx] = { ...updatedScenes[idx], transition: newTransition };
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
  };

  const handleUpdateSceneBackground = (idx, newBg) => {
    const updatedScenes = [...letter.scenes];
    if (!updatedScenes[idx]) return;
    updatedScenes[idx] = { ...updatedScenes[idx], background: newBg };
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
  };

  const handleUpdateSceneVisual = (visualUpdates) => {
    const updatedScenes = [...letter.scenes];
    const currentSc = updatedScenes[activeSceneIndex];
    if (!currentSc) return;
    currentSc.visual = {
      ...(currentSc.visual || {}),
      ...visualUpdates
    };
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
  };

  // Active scene data
  const activeSceneData = letter.scenes[activeSceneIndex] || letter.scenes[0];
  const elements = activeSceneData?.elements || [];
  const selectedElement = elements.find((e) => e.id === selectedElementId);

  // Element CRUD within active scene
  const handleAddElement = (elData) => {
    soundEngine.playPop();
    const newId = 'el_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    const newEl = { id: newId, ...elData };
    const updatedScenes = [...letter.scenes];
    const currentSc = updatedScenes[activeSceneIndex];
    if (!currentSc) return;
    currentSc.elements = [...(currentSc.elements || []), newEl];
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setSelectedElementId(newId);
    // CRITICAL: Close sidebar after adding so user has expansive room!
    setActiveDrawer(null);
  };

  const handleUpdateElement = (elId, updates) => {
    const updatedScenes = [...letter.scenes];
    const currentSc = updatedScenes[activeSceneIndex];
    if (!currentSc) return;
    currentSc.elements = (currentSc.elements || []).map((el) => {
      if (el.id !== elId) return el;
      return { ...el, ...updates };
    });
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
  };

  const handleDuplicateElement = (elId) => {
    soundEngine.playPop();
    const updatedScenes = [...letter.scenes];
    const currentSc = updatedScenes[activeSceneIndex];
    if (!currentSc) return;
    const source = (currentSc.elements || []).find((e) => e.id === elId);
    if (!source) return;
    const newId = 'el_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    const cloned = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      x: Math.min(85, (source.x || 50) + 5),
      y: Math.min(85, (source.y || 50) + 5)
    };
    currentSc.elements.push(cloned);
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setSelectedElementId(newId);
  };

  const handleDeleteElement = (elId) => {
    soundEngine.playPop();
    const updatedScenes = [...letter.scenes];
    const currentSc = updatedScenes[activeSceneIndex];
    if (!currentSc) return;
    currentSc.elements = (currentSc.elements || []).filter((e) => e.id !== elId);
    const nextLetter = { ...letter, scenes: updatedScenes };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    if (selectedElementId === elId) {
      setSelectedElementId(null);
    }
  };

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      soundEngine.playPop();
      isUndoRedoRef.current = true;
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setLetter(JSON.parse(JSON.stringify(prev)));
      setSelectedElementId(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      soundEngine.playPop();
      isUndoRedoRef.current = true;
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setLetter(JSON.parse(JSON.stringify(next)));
      setSelectedElementId(null);
    }
  };

  // Save to My Letters collection
  const handleSaveToCollection = () => {
    soundEngine.playPop();
    triggerFX('hearts');
    const ok = saveToLocalCollection({
      ...letter,
      cardType: 'animated'
    });
    if (ok) {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2400);
    }
  };

  // Share & Copy link (server enforced paid link)
  const handleShareLink = async () => {
    soundEngine.playPop();
    try {
      const res = await createSecureShareLink(letter);
      if (res?.shareUrl) {
        navigator.clipboard.writeText(res.shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2400);
      }
    } catch (err) {
      setShowPaymentModal(true);
    }
  };

  // Start fresh blank animated letter
  const handleStartNewStory = () => {
    soundEngine.playPop();
    const blank = createBlankAnimatedLetter('New Animated Story');
    setLetter(blank);
    commitHistory(blank);
    setActiveSceneIndex(0);
    jumpToScene(0);
    saveAnimatedDraft(blank);
    if (onChangeLetter) onChangeLetter(blank);
  };

  // Apply AI scenes from StoryPromptModal
  const handleApplyAIScenes = (aiScenes) => {
    triggerFX('sparkles');
    const nextLetter = {
      ...letter,
      scenes: aiScenes
    };
    setLetter(nextLetter);
    commitHistory(nextLetter);
    setActiveSceneIndex(0);
    jumpToScene(0);
  };

  // Character roster & handling
  const allCharacters = sceneAssets.characters || [];
  const currentVisual = activeSceneData?.visual || {
    setting: 'street_coffee_stall',
    weather: 'rain',
    timeOfDay: 'day',
    characters: [
      { role: 'casual_01', position: 'left' },
      { role: 'casual_04', position: 'right' }
    ],
    props: [],
    camera: { motion: 'slow_zoom_in' }
  };

  const rawChars = currentVisual.characters || [];
  const currentChars = rawChars.length > 0 ? rawChars.map((c, i) => {
    let role = c.role;
    if (role === 'person_a') role = 'casual_01';
    if (role === 'person_b') role = 'casual_04';
    const defaultPos = c.position || (i === 0 ? 'left' : 'right');
    const defaultX = defaultPos === 'left' ? 26 : (defaultPos === 'right' ? 66 : 50);
    return {
      ...c,
      role,
      position: defaultPos,
      x: typeof c.x === 'number' ? c.x : defaultX,
      bottom: typeof c.bottom === 'number' ? c.bottom : (typeof c.y === 'number' ? c.y : 14),
      scale: typeof c.scale === 'number' ? c.scale : 1,
      flip: c.flip !== undefined ? Boolean(c.flip) : (defaultPos === 'right')
    };
  }) : [
    { role: 'casual_01', position: 'left', x: 26, bottom: 14, scale: 1, flip: false },
    { role: 'casual_04', position: 'right', x: 66, bottom: 14, scale: 1, flip: true }
  ];

  const safeSlot = Math.min(selectedCharSlot, Math.max(0, currentChars.length - 1));
  const activeChar = currentChars[safeSlot] || currentChars[0];

  const activeCharX = typeof activeChar?.x === 'number'
    ? activeChar.x
    : (activeChar?.position === 'left' ? 26 : (activeChar?.position === 'right' ? 66 : 50));

  const activeCharBottom = typeof activeChar?.bottom === 'number'
    ? activeChar.bottom
    : (typeof activeChar?.y === 'number' ? activeChar.y : 14);

  const activeCharScale = typeof activeChar?.scale === 'number'
    ? activeChar.scale
    : 1;

  const activeCharFlip = activeChar?.flip !== undefined
    ? Boolean(activeChar.flip)
    : (activeChar?.position === 'right');

  const handleSelectCharacter = (characterId) => {
    soundEngine.playPop();
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      updated[safeSlot] = { ...updated[safeSlot], role: characterId };
    } else {
      updated[safeSlot] = { role: characterId, position: safeSlot === 0 ? 'left' : 'right', x: safeSlot === 0 ? 26 : 66, bottom: 14, scale: 1, flip: safeSlot === 1 };
    }
    handleUpdateSceneVisual({ characters: updated });
    // CRITICAL: Close sidebar after selection so user sees character immediately with full room!
    setActiveDrawer(null);
  };

  const handleUpdateCharPlacement = (patch) => {
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      updated[safeSlot] = {
        ...updated[safeSlot],
        ...patch
      };
      handleUpdateSceneVisual({ characters: updated });
    }
  };

  const handleUpdateCharPreset = (preset) => {
    soundEngine.playPop();
    switch (preset) {
      case 'left':
        handleUpdateCharPlacement({ position: 'left', x: 20, flip: false });
        break;
      case 'mid-left':
        handleUpdateCharPlacement({ position: 'custom', x: 35, flip: false });
        break;
      case 'center':
        handleUpdateCharPlacement({ position: 'center', x: 50 });
        break;
      case 'mid-right':
        handleUpdateCharPlacement({ position: 'custom', x: 65, flip: true });
        break;
      case 'right':
        handleUpdateCharPlacement({ position: 'right', x: 80, flip: true });
        break;
      default:
        break;
    }
  };

  const handleFaceEachOther = () => {
    if (currentChars.length < 2) return;
    soundEngine.playPop();
    const updated = [...currentChars];
    updated[0] = { ...updated[0], x: 36, bottom: 14, flip: false };
    updated[1] = { ...updated[1], x: 64, bottom: 14, flip: true };
    handleUpdateSceneVisual({ characters: updated });
  };

  const handleSideBySide = () => {
    if (currentChars.length < 2) return;
    soundEngine.playPop();
    const updated = [...currentChars];
    updated[0] = { ...updated[0], x: 42, bottom: 14, flip: false };
    updated[1] = { ...updated[1], x: 58, bottom: 14, flip: false };
    handleUpdateSceneVisual({ characters: updated });
  };

  const handleResetCharPlacement = () => {
    soundEngine.playPop();
    const defaultX = safeSlot === 0 ? 26 : (safeSlot === 1 ? 66 : 50);
    const defaultFlip = safeSlot === 1;
    handleUpdateCharPlacement({
      x: defaultX,
      bottom: 14,
      scale: 1,
      flip: defaultFlip,
      position: safeSlot === 0 ? 'left' : (safeSlot === 1 ? 'right' : 'center')
    });
  };

  const handleAddCharacterSlot = () => {
    if (currentChars.length >= 3) return;
    soundEngine.playPop();
    const defaultNewId = currentChars.length === 1 ? 'casual_04' : 'ethnic_01';
    const newPos = currentChars.length === 0 ? 'left' : (currentChars.length === 1 ? 'right' : 'center');
    const newX = currentChars.length === 0 ? 26 : (currentChars.length === 1 ? 66 : 50);
    const updated = [...currentChars, { role: defaultNewId, position: newPos, x: newX, bottom: 14, scale: 1, flip: newPos === 'right' }];
    handleUpdateSceneVisual({ characters: updated });
    setSelectedCharSlot(updated.length - 1);
  };

  const handleRemoveCharacterSlot = () => {
    if (currentChars.length <= 1) return;
    soundEngine.playPop();
    const updated = currentChars.filter((_, idx) => idx !== safeSlot);
    handleUpdateSceneVisual({ characters: updated });
    setSelectedCharSlot(Math.max(0, safeSlot - 1));
  };

  const charBubble = activeChar?.speechBubble || {
    enabled: false,
    text: '',
    type: 'speech',
    delay: 0.8,
    duration: 1.6
  };
  const charEntrance = activeChar?.entrance || 'walkIn';
  const charEntranceDelay = typeof activeChar?.entranceDelay === 'number' ? activeChar.entranceDelay : (safeSlot * 0.35);

  const handleUpdateCharSpeechBubble = (patch) => {
    soundEngine.playPop();
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      const currentBubble = updated[safeSlot].speechBubble || {
        enabled: true,
        text: '',
        type: 'speech',
        delay: 0.8,
        duration: 1.6
      };
      updated[safeSlot] = {
        ...updated[safeSlot],
        speechBubble: {
          ...currentBubble,
          ...patch
        }
      };
      handleUpdateSceneVisual({ characters: updated });
    }
  };

  const handleUpdateCharEntrance = (entranceType, delay) => {
    soundEngine.playPop();
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      updated[safeSlot] = {
        ...updated[safeSlot],
        entrance: entranceType,
        ...(delay !== undefined ? { entranceDelay: delay } : {})
      };
      handleUpdateSceneVisual({ characters: updated });
    }
  };

  const handlePreviewEntrance = () => {
    soundEngine.playPop();
    seek(0);
    play();
  };

  // Image Upload handler
  const handleMultipleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      setIsUploading(true);
      for (const file of files) {
        const processed = await processUploadedImage(file, 900, 0.85);
        saveAssetToLibrary(processed);
        handleAddElement({
          type: 'image',
          content: processed.url,
          caption: 'Sweet Memory',
          x: 50,
          y: 50,
          width: 220,
          height: 220,
          rotation: -2,
          animation: { name: 'fadeIn', delay: 0.3, duration: 0.8, loop: false }
        });
      }
      setUploadedAssets(getStoredAssets());
      setActiveDrawer(null);
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Add Preset Text Box
  const handleAddTextBox = (presetType) => {
    if (presetType === 'dialogue') {
      soundEngine.playPop();
      const updated = [...currentChars];
      const targetIdx = safeSlot;
      const curBubble = updated[targetIdx]?.speechBubble;
      updated[targetIdx] = {
        ...updated[targetIdx],
        speechBubble: {
          enabled: true,
          text: curBubble?.text || 'I love you 💕',
          type: curBubble?.type || 'speech',
          delay: 0.8
        }
      };
      handleUpdateSceneVisual({ characters: updated });
      setActiveDrawer('characters');
      return;
    }

    const presets = {
      heading: {
        content: 'Our Special Chapter',
        fontFamily: "'Fraunces', serif",
        fontSize: 26,
        color: '#4a0717',
        width: 320,
        height: 56,
        y: 20
      },
      narration: {
        content: 'Under the gentle cherry blossoms, every moment with you felt like magic...',
        fontFamily: "'Caveat', cursive",
        fontSize: 22,
        color: '#3b0914',
        width: 340,
        height: 80,
        y: 35
      },
      subtitle: {
        content: 'A sweet letter written just for you',
        fontFamily: "'Great Vibes', cursive",
        fontSize: 24,
        color: '#6e0d25',
        width: 300,
        height: 50,
        y: 85
      }
    };
    const p = presets[presetType] || presets.heading;
    handleAddElement({
      type: 'text',
      content: p.content,
      fontFamily: p.fontFamily,
      fontSize: p.fontSize,
      color: p.color,
      width: p.width,
      height: p.height,
      x: 50,
      y: p.y,
      rotation: 0,
      animation: { name: 'fadeIn', delay: 0.2, duration: 0.8, loop: false }
    });
  };

  // Filtered Characters
  const filteredCharacters = allCharacters.filter((char) => {
    const matchesCat =
      charCategoryFilter === 'all' ||
      (charCategoryFilter === 'casual' && char.category === 'casual') ||
      (charCategoryFilter === 'ethnic' && char.category === 'ethnic') ||
      (charCategoryFilter === 'modern' && char.category === 'modern') ||
      (charCategoryFilter === 'couples' && char.category === 'couples') ||
      (charCategoryFilter === 'kids' && char.category === 'kids');
    const matchesQuery =
      !searchQuery.trim() ||
      char.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      char.id?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  // Tool Rail Definition (matching Canva screenshot)
  const toolRailItems = [
    { id: 'scenes', label: 'Scenes', icon: Film },
    { id: 'locations', label: 'Locations', icon: Compass },
    { id: 'characters', label: 'Characters', icon: Users },
    { id: 'elements', label: 'Elements', icon: Smile },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'uploads', label: 'Uploads', icon: Upload },
    { id: 'visual', label: 'Backdrop', icon: Palette },
    { id: 'motion', label: 'Motion', icon: Sparkles },
    { id: 'envelope', label: 'Envelope', icon: Mail }
  ];

  return (
    <div className="flex flex-col h-full w-full bg-[#fffdf9] overflow-hidden select-none animate-fadeIn">
      {/* ================= TOP STUDIO HEADER (RESPONSIVE & ALWAYS SHOWS PLAY & SHARE) ================= */}
      <header className="h-12 sm:h-14 bg-[#fffdf9] border-b border-[#ebdcd0] px-1.5 sm:px-4 md:px-6 flex items-center justify-between shrink-0 z-30 gap-1 sm:gap-2">
        <div className="flex items-center space-x-1 sm:space-x-2 flex-1 min-w-0 max-w-[120px] xs:max-w-[160px] sm:max-w-[220px] md:max-w-xs">
          {onNavigateHome && (
            <button
              onClick={onNavigateHome}
              className="flex items-center space-x-1 p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] hover:text-[#9a0002] font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Go back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}

          <div className="flex items-center space-x-1 sm:space-x-2 min-w-0 flex-1">
            <Film className="w-3.5 h-3.5 text-[#9a0002] shrink-0 hidden xs:block" />
            <input
              type="text"
              value={letter.title || ''}
              onChange={(e) => {
                const next = { ...letter, title: e.target.value };
                setLetter(next);
                commitHistory(next);
              }}
              placeholder="Story Title..."
              className="text-xs sm:text-base md:text-lg font-bold font-display text-[#4a0717] bg-transparent border-b border-dashed border-transparent hover:border-[#ebdcd0] focus:border-[#9a0002] focus:outline-none w-[65px] xs:w-[90px] sm:w-48 md:w-64 truncate"
            />
          </div>
        </div>

        {/* Right Action Buttons: Play Story & Share ALWAYS fully visible & accessible */}
        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0 z-10">
          {/* 1. AI Suggestion */}
          <button
            onClick={() => setShowStoryModal(true)}
            className="p-1.5 md:px-3 md:py-1.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-xs font-bold text-[#9a0002] shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 flex items-center space-x-1"
            title="AI Story & Scene Suggestions"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">AI Suggestions</span>
          </button>

          {/* 2. Play Story */}
          <button
            onClick={() => setShowPlayerModal(true)}
            className="flex items-center space-x-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#6e0d25] hover:bg-[#881030] text-white text-xs font-bold shadow-md shadow-[#6e0d25]/20 transition-all active:scale-95 cursor-pointer shrink-0"
            title="Interactive Story Unboxing Preview"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Play Story</span>
            <span className="sm:hidden">Play</span>
          </button>

          {/* 3. New Letter (Large screens only to preserve mobile action bar) */}
          <button
            onClick={handleStartNewStory}
            className="hidden lg:flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#fffdf9] hover:bg-[#faf4ec] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] shadow-xs transition-all active:scale-95 cursor-pointer shrink-0"
            title="Start a new blank animated letter"
          >
            <Plus className="w-3.5 h-3.5 text-[#9a0002]" />
            <span>New Letter</span>
          </button>

          {/* 4. Save */}
          <button
            onClick={handleSaveToCollection}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-full bg-[#fffdf9] hover:bg-[#faf4ec] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] transition-all cursor-pointer shrink-0 flex items-center space-x-1"
            title="Save animated letter to collection"
          >
            {savedSuccess ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Save className="w-3.5 h-3.5 text-[#6e0d25]" />}
            <span className="hidden sm:inline">{savedSuccess ? 'Saved!' : 'Save'}</span>
          </button>

          {/* 5. Share */}
          <button
            onClick={handleShareLink}
            className="flex items-center space-x-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 cursor-pointer shrink-0"
            title="Generate & copy paid share link"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied!' : 'Share'}</span>
          </button>
        </div>
      </header>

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
                className={`w-[60px] h-[60px] rounded-2xl flex flex-col items-center justify-center space-y-1 text-xs font-semibold transition-all relative group ${isActive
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
        {/* Opens right next to the rail on desktop, or as sliding sheet on mobile! */}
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
                  <span className="text-[10px] text-[#883144] font-medium">(Auto-closes on select)</span>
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
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {/* ===== DRAWER 1: SCENES ===== */}
                {/* ===== DRAWER 1: SCENES ===== */}
                {activeDrawer === 'scenes' && (
                  <div className="space-y-3">
                    <button
                      onClick={() => {
                        setShowCustomSceneModal(true);
                        setActiveDrawer(null);
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] hover:to-[#c81e3b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm shadow-[#9a0002]/20 transition-all active:scale-98"
                    >
                      <Compass className="w-4 h-4 text-[#f8c8ce]" />
                      <span>+ Custom Location Scene</span>
                    </button>
                    <AnimatedSceneList
                      scenes={letter.scenes}
                      activeSceneIndex={activeSceneIndex}
                      onSelectScene={handleSelectScene}
                      onAddScene={handleAddScene}
                      onDuplicateScene={handleDuplicateScene}
                      onDeleteScene={handleDeleteScene}
                      onReorderScene={handleReorderScene}
                      onOpenCustomSceneModal={() => {
                        setShowCustomSceneModal(true);
                        setActiveDrawer(null);
                      }}
                    />
                  </div>
                )}

                {/* ===== DRAWER: CUSTOM LOCATIONS ===== */}
                {activeDrawer === 'locations' && (
                  <div className="space-y-4">
                    {/* Big Action Button */}
                    <button
                      onClick={() => {
                        setShowCustomSceneModal(true);
                        setActiveDrawer(null);
                      }}
                      className="w-full py-3 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] hover:to-[#c81e3b] text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md shadow-[#9a0002]/20 transition-all active:scale-98"
                    >
                      <Compass className="w-4 h-4 text-[#f8c8ce]" />
                      <span>+ Create Custom Location Scene</span>
                    </button>

                    {/* Story to Scene AI Trigger */}
                    <button
                      onClick={() => {
                        setShowStoryModal(true);
                        setActiveDrawer(null);
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-xs font-bold text-[#9a0002] flex items-center justify-center space-x-1.5 transition-all"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Auto-Generate Scenes from Story</span>
                    </button>

                    {/* Saved Custom Locations */}
                    {customLocations.length > 0 && (
                      <div>
                        <h4 className="text-xs font-bold text-[#4a0717] mb-2">
                          Your Saved Custom Locations ({customLocations.length})
                        </h4>
                        <div className="space-y-2">
                          {customLocations.map((loc, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                soundEngine.playPop();
                                handleUpdateSceneVisual({
                                  customImageUrl: loc.imageUrl,
                                  locationName: loc.name
                                });
                                setActiveDrawer(null);
                              }}
                              className="p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#9a0002] cursor-pointer flex items-center space-x-3 transition-all group"
                            >
                              {loc.imageUrl ? (
                                <img
                                  src={loc.imageUrl}
                                  alt={loc.name}
                                  className="w-12 h-12 rounded-lg object-cover border border-[#ebdcd0] shrink-0 group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-[#ebdcd0] flex items-center justify-center shrink-0">
                                  <Compass className="w-5 h-5 text-[#9a0002]" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <span className="text-xs font-bold text-[#4a0717] block truncate">{loc.name}</span>
                                <span className="text-[10px] text-[#883144] line-clamp-1">{loc.description || 'Custom painted backdrop'}</span>
                                <span className="text-[9px] text-[#9a0002] font-semibold mt-0.5 inline-block">Click to apply to scene →</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Inspirations */}
                    <div>
                      <h4 className="text-xs font-bold text-[#4a0717] mb-2">Popular Location Inspirations</h4>
                      <div className="space-y-1.5">
                        {[
                          { name: 'Rainy Corner Bakery', desc: 'Warm glowing windows, rain streaks on glass' },
                          { name: 'Moonlit Parisian Balcony', desc: 'Wrought iron railing, quiet starry sky' },
                          { name: 'Autumn Kyoto Garden', desc: 'Red maple leaves, koi pond, wooden pagoda' },
                          { name: 'Seaside Sunset Lighthouse', desc: 'Waves rolling on beach, pink sunset beacon' }
                        ].map((insp, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              setShowCustomSceneModal(true);
                              setActiveDrawer(null);
                            }}
                            className="w-full p-2.5 rounded-xl bg-[#fffdf9] hover:bg-[#faf4ec] border border-[#ebdcd0] text-left flex items-center space-x-2.5 transition-all"
                          >
                            <Compass className="w-4 h-4 text-[#9a0002] shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="text-xs font-bold text-[#4a0717] block truncate">{insp.name}</span>
                              <span className="text-[10px] text-[#883144] line-clamp-1">{insp.desc}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 2: CHARACTERS (ALL 62) ===== */}
                {activeDrawer === 'characters' && (
                  <div className="space-y-3.5">
                    {/* Character Slot Switcher */}
                    <div className="bg-[#faf4ec] p-2.5 rounded-xl border border-[#ebdcd0]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-[#6e0d25]">Active Character Slot</span>
                        {currentChars.length < 3 && (
                          <button
                            onClick={handleAddCharacterSlot}
                            className="text-[10px] font-bold text-[#9a0002] hover:underline flex items-center space-x-0.5"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add 3rd Char</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center space-x-1.5">
                        {currentChars.map((c, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedCharSlot(idx)}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${safeSlot === idx
                                ? 'bg-[#9a0002] text-white shadow-xs'
                                : 'bg-[#fffdf9] text-[#6e0d25] border border-[#ebdcd0]'
                              }`}
                          >
                            Char {idx + 1}
                          </button>
                        ))}
                      </div>

                      {/* Character Summary Row & Remove */}
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#ebdcd0]/70 text-xs">
                        <span className="text-[10.5px] font-bold text-[#6e0d25]">
                          Editing: <span className="text-[#9a0002]">Char {safeSlot + 1} ({activeChar?.role})</span>
                        </span>
                        {currentChars.length > 1 && (
                          <button
                            onClick={handleRemoveCharacterSlot}
                            className="text-[10px] font-bold text-rose-600 hover:text-rose-800 hover:underline flex items-center space-x-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Character Place, Elevation & Size Adjuster */}
                    <div className="bg-[#fffdf9] p-3 rounded-2xl border border-[#ebdcd0] shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          <Move className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span className="text-xs font-bold text-[#6e0d25]">Adjust Character Place</span>
                        </div>
                        <button
                          onClick={handleResetCharPlacement}
                          className="text-[10px] font-semibold text-[#883144] hover:text-[#6e0d25] hover:underline flex items-center space-x-0.5"
                          title="Reset to default position"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reset</span>
                        </button>
                      </div>

                      {/* Canvas Drag Hint */}
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#faf4ec] border border-[#ebdcd0]/70 text-[10px] text-[#6e0d25] flex items-center space-x-1.5 font-medium">
                        <Sparkles className="w-3 h-3 text-[#9a0002] flex-shrink-0" />
                        <span>You can also click & drag the character directly on the card!</span>
                      </div>

                      {/* Quick Position Presets */}
                      <div>
                        <div className="flex items-center justify-between text-[10px] font-semibold text-[#883144] mb-1.5">
                          <span>Quick Presets:</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {[
                            { id: 'left', label: 'Left', desc: '20%' },
                            { id: 'mid-left', label: 'Mid-L', desc: '35%' },
                            { id: 'center', label: 'Center', desc: '50%' },
                            { id: 'mid-right', label: 'Mid-R', desc: '65%' },
                            { id: 'right', label: 'Right', desc: '80%' }
                          ].map((preset) => (
                            <button
                              key={preset.id}
                              onClick={() => handleUpdateCharPreset(preset.id)}
                              className="py-1 px-1 rounded-lg text-[10px] font-bold bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] hover:text-[#9a0002] border border-[#ebdcd0] transition-colors text-center"
                              title={`${preset.label} (${preset.desc})`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Interaction Presets for Couples */}
                      {currentChars.length >= 2 && (
                        <div className="flex items-center space-x-1.5 pt-1">
                          <button
                            onClick={handleFaceEachOther}
                            className="flex-1 py-1 px-2 rounded-lg text-[10px] font-bold bg-[#fdeaea] hover:bg-[#f8c8ce] text-[#6e0d25] border border-[#f8c8ce] transition-colors flex items-center justify-center space-x-1"
                            title="Position characters facing each other at romantic talking distance"
                          >
                            <Heart className="w-3 h-3 text-[#c81e3b] fill-current" />
                            <span>Face Each Other</span>
                          </button>
                          <button
                            onClick={handleSideBySide}
                            className="flex-1 py-1 px-2 rounded-lg text-[10px] font-bold bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] border border-[#ebdcd0] transition-colors flex items-center justify-center space-x-1"
                            title="Position characters closely side by side"
                          >
                            <Users className="w-3 h-3 text-[#6e0d25]" />
                            <span>Side by Side</span>
                          </button>
                        </div>
                      )}

                      {/* Horizontal Position (X) Slider */}
                      <div className="space-y-1 pt-1 border-t border-[#ebdcd0]/50">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-semibold text-[#6e0d25]">Horizontal Place (X)</span>
                          <span className="font-mono font-bold text-[#9a0002] text-[11px] bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0]">
                            {activeCharX}%
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleUpdateCharPlacement({ x: Math.max(5, activeCharX - 4) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Move Left 4%"
                          >
                            ‹
                          </button>
                          <input
                            type="range"
                            min="5"
                            max="95"
                            value={activeCharX}
                            onChange={(e) => handleUpdateCharPlacement({ x: Number(e.target.value) })}
                            className="flex-1 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
                          />
                          <button
                            onClick={() => handleUpdateCharPlacement({ x: Math.min(95, activeCharX + 4) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Move Right 4%"
                          >
                            ›
                          </button>
                        </div>
                      </div>

                      {/* Ground Elevation (Y) Slider */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-semibold text-[#6e0d25]">Ground Elevation (Y)</span>
                          <span className="font-mono font-bold text-[#9a0002] text-[11px] bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0]">
                            {activeCharBottom}%
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleUpdateCharPlacement({ bottom: Math.max(4, activeCharBottom - 2) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Lower 2%"
                          >
                            ↓
                          </button>
                          <input
                            type="range"
                            min="4"
                            max="45"
                            value={activeCharBottom}
                            onChange={(e) => handleUpdateCharPlacement({ bottom: Number(e.target.value) })}
                            className="flex-1 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
                          />
                          <button
                            onClick={() => handleUpdateCharPlacement({ bottom: Math.min(45, activeCharBottom + 2) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Raise 2%"
                          >
                            ↑
                          </button>
                        </div>
                      </div>

                      {/* Prominent Dedicated Character Size (Scale) Section */}
                      <div className="space-y-2 pt-2 border-t border-[#ebdcd0]/70">
                        <div className="flex items-center justify-between text-[11px]">
                          <div className="flex items-center space-x-1.5">
                            <Maximize className="w-3.5 h-3.5 text-[#9a0002]" />
                            <span className="font-bold text-[#6e0d25]">Character Size</span>
                            <span className="text-[9.5px] text-[#883144] italic">
                              {Math.round(activeCharScale * 100) < 85
                                ? '• Distance/Depth'
                                : Math.round(activeCharScale * 100) > 115
                                ? '• Close-up/Focus'
                                : '• Standard'}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <span className="font-mono font-bold text-[#9a0002] text-[11px] bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0]">
                              {Math.round(activeCharScale * 100)}%
                            </span>
                            {Math.abs(activeCharScale - 1) > 0.04 && (
                              <button
                                onClick={() => handleUpdateCharPlacement({ scale: 1 })}
                                className="text-[9px] text-[#883144] hover:text-[#9a0002] underline ml-1"
                                title="Reset to 100%"
                              >
                                100%
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick Size Presets */}
                        <div className="grid grid-cols-5 gap-1">
                          {[
                            { label: 'Tiny', scale: 0.7, pct: '70%' },
                            { label: 'Small', scale: 0.85, pct: '85%' },
                            { label: 'Regular', scale: 1.0, pct: '100%' },
                            { label: 'Large', scale: 1.2, pct: '120%' },
                            { label: 'Huge', scale: 1.45, pct: '145%' }
                          ].map((sz) => (
                            <button
                              key={sz.label}
                              onClick={() => {
                                soundEngine.playPop();
                                handleUpdateCharPlacement({ scale: sz.scale });
                              }}
                              className={`py-1 px-0.5 rounded-lg text-[9.5px] font-bold transition-all text-center ${
                                Math.abs(activeCharScale - sz.scale) < 0.06
                                  ? 'bg-[#9a0002] text-white shadow-xs'
                                  : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#fdeaea]'
                              }`}
                              title={`${sz.label} (${sz.pct})`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>

                        {/* Size Range Slider with Steppers */}
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              soundEngine.playPop();
                              handleUpdateCharPlacement({ scale: Math.max(0.5, Math.round((activeCharScale - 0.05) * 100) / 100) });
                            }}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Smaller Size (-5%)"
                          >
                            -
                          </button>
                          <input
                            type="range"
                            min="50"
                            max="175"
                            step="5"
                            value={Math.round(activeCharScale * 100)}
                            onChange={(e) => handleUpdateCharPlacement({ scale: Number(e.target.value) / 100 })}
                            className="flex-1 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
                          />
                          <button
                            onClick={() => {
                              soundEngine.playPop();
                              handleUpdateCharPlacement({ scale: Math.min(1.8, Math.round((activeCharScale + 0.05) * 100) / 100) });
                            }}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center flex-shrink-0"
                            title="Larger Size (+5%)"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Facing Direction Toggle */}
                      <div className="pt-2 border-t border-[#ebdcd0]/70 flex items-center justify-between">
                        <span className="text-[10.5px] font-semibold text-[#6e0d25]">Facing Direction</span>
                        <div className="flex items-center space-x-1.5 w-44">
                          <button
                            onClick={() => {
                              soundEngine.playPop();
                              handleUpdateCharPlacement({ flip: false });
                            }}
                            className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors ${!activeCharFlip
                                ? 'bg-[#6e0d25] text-white shadow-xs'
                                : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#fffdf9]'
                              }`}
                          >
                            ◀ Face Left
                          </button>
                          <button
                            onClick={() => {
                              soundEngine.playPop();
                              handleUpdateCharPlacement({ flip: true });
                            }}
                            className={`flex-1 py-1 rounded-lg text-[10px] font-bold transition-colors ${activeCharFlip
                                ? 'bg-[#6e0d25] text-white shadow-xs'
                                : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#fffdf9]'
                              }`}
                          >
                            Face Right ▶
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Character Speech Bubbles / Dialogue Clouds 💬 */}
                    <div className="bg-[#fffdf9] p-3 rounded-2xl border border-[#ebdcd0] shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span className="text-xs font-bold text-[#6e0d25]">Speech Bubble / Dialogue 💬</span>
                        </div>
                        <label className="flex items-center space-x-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={charBubble.enabled !== false && Boolean(charBubble.text)}
                            onChange={(e) => {
                              handleUpdateCharSpeechBubble({
                                enabled: e.target.checked,
                                text: e.target.checked && !charBubble.text ? 'I love you ❤️' : charBubble.text
                              });
                            }}
                            className="accent-[#9a0002] rounded cursor-pointer w-3.5 h-3.5"
                          />
                          <span className="text-[10.5px] font-bold text-[#883144]">
                            {charBubble.enabled && charBubble.text ? 'Active' : 'Off'}
                          </span>
                        </label>
                      </div>

                      {/* Bubble Styles: Speech, Thought, Heart, Whisper */}
                      <div>
                        <div className="text-[10px] font-semibold text-[#883144] mb-1">
                          Bubble Style:
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[
                            { id: 'speech', label: 'Speech 💬', tip: 'Comic Speech Bubble' },
                            { id: 'thought', label: 'Thought 💭', tip: 'Dreamy Cloud Bubble' },
                            { id: 'heart', label: 'Heart 💖', tip: 'Romantic Love Bubble' },
                            { id: 'whisper', label: 'Whisper 🤫', tip: 'Secret Whisper' }
                          ].map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => handleUpdateCharSpeechBubble({ type: st.id, enabled: true })}
                              className={`py-1 px-1 rounded-lg text-[9.5px] font-bold transition-all text-center ${
                                (charBubble.type || 'speech') === st.id
                                  ? 'bg-[#9a0002] text-white shadow-xs'
                                  : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#fdeaea]'
                              }`}
                              title={st.tip}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Dialogue Text Input */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-[#883144]">Spoken Text:</span>
                          <span className="font-mono text-[#883144]">
                            {(charBubble.text || '').length}/90 chars
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          maxLength={90}
                          value={charBubble.text || ''}
                          onChange={(e) => {
                            handleUpdateCharSpeechBubble({
                              text: e.target.value,
                              enabled: e.target.value.trim().length > 0
                            });
                          }}
                          placeholder="Type dialogue for this character..."
                          className="w-full text-xs font-handwritten font-bold p-2 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] focus:border-[#9a0002] focus:bg-white focus:outline-none text-[#4a0717] resize-none"
                        />
                      </div>

                      {/* Quick Dialogue Suggestion Chips */}
                      <div>
                        <span className="text-[9.5px] font-semibold text-[#883144] block mb-1">Quick Ideas:</span>
                        <div className="flex flex-wrap gap-1">
                          {[
                            'I love you ❤️',
                            'Thinking of you... ✨',
                            'Happy Birthday! 🎂',
                            'Let’s get coffee ☕',
                            'Forever & always 💕',
                            'You make me smile 😊'
                          ].map((idea) => (
                            <button
                              key={idea}
                              type="button"
                              onClick={() => handleUpdateCharSpeechBubble({ text: idea, enabled: true })}
                              className="px-2 py-0.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] text-[9.5px] font-medium border border-[#ebdcd0] transition-colors"
                            >
                              {idea}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Speech Timing Stepper */}
                      <div className="flex items-center justify-between text-[10.5px] pt-1 border-t border-[#ebdcd0]/50">
                        <span className="font-semibold text-[#6e0d25]">Appears at:</span>
                        <div className="flex items-center space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateCharSpeechBubble({ delay: Math.max(0.1, Math.round(((charBubble.delay ?? 0.8) - 0.2) * 10) / 10) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-[#9a0002] text-[11px] bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0]">
                            {typeof charBubble.delay === 'number' ? charBubble.delay : 0.8}s
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateCharSpeechBubble({ delay: Math.min(4.0, Math.round(((charBubble.delay ?? 0.8) + 0.2) * 10) / 10) })}
                            className="w-5 h-5 rounded bg-[#faf4ec] hover:bg-[#ebdcd0] text-[#6e0d25] font-bold text-xs flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Character Entrance Animation Card 🚶 */}
                    <div className="bg-[#fffdf9] p-3 rounded-2xl border border-[#ebdcd0] shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span className="text-xs font-bold text-[#6e0d25]">Entrance Animation 🚶</span>
                        </div>
                        <button
                          type="button"
                          onClick={handlePreviewEntrance}
                          className="px-2 py-0.5 rounded-full bg-[#fdeaea] hover:bg-[#f8c8ce] text-[#9a0002] font-bold text-[10px] flex items-center space-x-1 transition-colors border border-[#f8c8ce]"
                          title="Preview Entrance from Scene Start"
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>Preview ▶</span>
                        </button>
                      </div>

                      {/* Entrance Animation Pills */}
                      <div className="grid grid-cols-5 gap-1">
                        {[
                          { id: 'walkIn', label: 'Walk In 🚶', tip: 'Walks in with footsteps & tilt' },
                          { id: 'hopIn', label: 'Hop In 🐰', tip: 'Cute energetic hops from offscreen' },
                          { id: 'fadeIn', label: 'Fade In ✨', tip: 'Smooth cinematic entrance' },
                          { id: 'spotlight', label: 'Spotlight 💡', tip: 'Stage spotlight beam reveal' },
                          { id: 'idle', label: 'Idle 🧘', tip: 'Starts already on scene' }
                        ].map((anim) => (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() => handleUpdateCharEntrance(anim.id)}
                            className={`py-1.5 px-0.5 rounded-lg text-[9.5px] font-bold transition-all text-center ${
                              charEntrance === anim.id
                                ? 'bg-[#9a0002] text-white shadow-xs'
                                : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#fdeaea]'
                            }`}
                            title={anim.tip}
                          >
                            {anim.label}
                          </button>
                        ))}
                      </div>

                      {/* Entrance Delay Slider */}
                      <div className="space-y-1 pt-1 border-t border-[#ebdcd0]/50">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-[#883144]">Entrance Delay:</span>
                          <span className="font-mono font-bold text-[#9a0002]">
                            {charEntranceDelay.toFixed(2)}s
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input
                            type="range"
                            min="0"
                            max="3"
                            step="0.1"
                            value={charEntranceDelay}
                            onChange={(e) => handleUpdateCharEntrance(charEntrance, Number(e.target.value))}
                            className="flex-1 accent-[#9a0002] h-1.5 bg-[#ebdcd0] rounded-lg cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none pb-1">
                      {[
                        { id: 'all', label: `All (${allCharacters.length})` },
                        { id: 'casual', label: 'Casual' },
                        { id: 'ethnic', label: 'Ethnic' },
                        { id: 'modern', label: 'Modern' },
                        { id: 'couples', label: 'Couples' },
                        { id: 'kids', label: 'Kids' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setCharCategoryFilter(cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all ${charCategoryFilter === cat.id
                              ? 'bg-[#9a0002] text-white'
                              : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fdeaea]'
                            }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Search Characters */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#883144] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search 62 characters..."
                        className="w-full bg-[#faf4ec] border border-[#ebdcd0] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#4a0717] placeholder:text-[#883144]/60 focus:outline-none focus:border-[#9a0002]"
                      />
                    </div>

                    {/* 62 Characters Grid */}
                    <div className="grid grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                      {filteredCharacters.map((char) => {
                        const isCurrent = activeChar?.role === char.id;
                        return (
                          <div
                            key={char.id}
                            onClick={() => handleSelectCharacter(char.id)}
                            className={`p-2 rounded-xl border flex flex-col items-center justify-between text-center cursor-pointer transition-all hover:scale-[1.02] relative group ${isCurrent
                                ? 'bg-[#fdeaea] border-[#9a0002] ring-1 ring-[#9a0002] shadow-sm'
                                : 'bg-[#fffdf9] border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#fff7f8]'
                              }`}
                          >
                            <div className="h-24 w-full flex items-center justify-center overflow-hidden">
                              <img
                                src={`/characters/${char.id}.png`}
                                alt={char.name}
                                className="max-h-24 w-auto object-contain drop-shadow-sm select-none pointer-events-none group-hover:scale-110 transition-transform"
                                onError={(e) => {
                                  e.currentTarget.src = '/characters/casual_01.png';
                                }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-[#4a0717] mt-1 line-clamp-1">
                              {char.name}
                            </span>
                            <span className="text-[9px] font-mono text-[#883144] capitalize">
                              {char.category}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 3: ELEMENTS & STICKERS ===== */}
                {activeDrawer === 'elements' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#883144]">
                      Click any sticker to place it onto the scene. Sidebar auto-closes so you can position it freely!
                    </p>

                    {/* Category Filter Pills */}
                    <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none pb-1">
                      {['all', 'romance', 'sweets', 'birthday', 'celebrations', 'cute'].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setStickerCategoryFilter(cat)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition-all ${stickerCategoryFilter === cat
                              ? 'bg-[#9a0002] text-white'
                              : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fdeaea]'
                            }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Stickers Grid */}
                    <div className="grid grid-cols-4 gap-2.5 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                      {STICKER_COLLECTION.filter(
                        (s) => stickerCategoryFilter === 'all' || s.category === stickerCategoryFilter
                      ).map((stk, idx) => (
                        <button
                          key={idx}
                          onClick={() =>
                            handleAddElement({
                              type: 'sticker',
                              content: stk.emoji,
                              x: 50,
                              y: 50,
                              fontSize: 54,
                              width: 70,
                              height: 70,
                              rotation: 0,
                              animation: { name: 'popBounce', delay: 0.2, duration: 0.6, loop: false }
                            })
                          }
                          className="h-16 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] flex flex-col items-center justify-center p-1 hover:scale-110 active:scale-95 transition-all shadow-xs"
                          title={stk.label}
                        >
                          <span className="text-2xl">{stk.emoji}</span>
                          <span className="text-[9px] text-[#883144] truncate max-w-full">
                            {stk.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 4: TEXT ===== */}
                {activeDrawer === 'text' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#883144]">
                      Click a text box to insert. Click any text directly on the canvas to immediately edit, resize, or reposition!
                    </p>

                    <div className="space-y-2.5">
                      <button
                        onClick={() => handleAddTextBox('heading')}
                        className="w-full p-3 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all group"
                      >
                        <span className="block text-base font-bold font-display text-[#4a0717] group-hover:text-[#9a0002]">
                          Add a Story Title
                        </span>
                        <span className="text-[10px] text-[#883144]">Fraunces display serif</span>
                      </button>

                      <button
                        onClick={() => handleAddTextBox('narration')}
                        className="w-full p-3 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all group"
                      >
                        <span className="block text-sm font-handwritten text-[#4a0717] group-hover:text-[#9a0002]">
                          Add Story Narration
                        </span>
                        <span className="text-[10px] text-[#883144]">Warm Caveat handwritten script</span>
                      </button>

                      <button
                        onClick={() => handleAddTextBox('dialogue')}
                        className="w-full p-3 rounded-xl bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-left transition-all group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="block text-sm font-serif italic text-[#9a0002] font-bold">
                            “Character Dialogue Bubble” 💬
                          </span>
                          <span className="text-[9.5px] bg-[#9a0002] text-white px-2 py-0.5 rounded-full font-bold">
                            Anchored
                          </span>
                        </div>
                        <span className="text-[10px] text-[#883144] block mt-0.5">
                          Cute comic speech bubble floating directly above character
                        </span>
                      </button>

                      <button
                        onClick={() => handleAddTextBox('subtitle')}
                        className="w-full p-3 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all group"
                      >
                        <span className="block text-base font-calligraphy text-[#6e0d25]">
                          Sweet Calligraphy Note
                        </span>
                        <span className="text-[10px] text-[#883144]">Great Vibes calligraphy</span>
                      </button>
                    </div>

                    {/* Cute Fonts (15 Styles Matching Poster) */}
                    <div className="pt-3 border-t border-[#ebdcd0]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[#4a0717] flex items-center space-x-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
                          <span>Cute Fonts (15 Styles)</span>
                        </span>
                        <span className="text-[10px] text-[#883144]">Click to add text</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
                        {FONTS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playPop();
                              if (selectedElementId && activeSceneData?.elements?.find(e => e.id === selectedElementId && e.type === 'text')) {
                                handleUpdateElement(selectedElementId, { fontFamily: f.family });
                              } else {
                                handleAddElement({
                                  type: 'text',
                                  content: f.name,
                                  fontFamily: f.family,
                                  fontSize: 22,
                                  color: '#4a0717',
                                  x: 50,
                                  y: 50,
                                  width: 320,
                                  height: 60,
                                  rotation: 0
                                });
                              }
                            }}
                            className="p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#9a0002] text-left transition-all group flex flex-col justify-between shadow-xs hover:scale-[1.02]"
                          >
                            <span
                              className="block text-base leading-snug text-[#4a0717] group-hover:text-[#9a0002] truncate"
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
                  </div>
                )}

                {/* ===== DRAWER 5: UPLOADS & PHOTOS ===== */}
                {activeDrawer === 'uploads' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#883144]">
                      Upload personal photos. Photos auto-place on the canvas and the sidebar closes for easy styling.
                    </p>

                    <label className="block w-full border-2 border-dashed border-[#f8c8ce] hover:border-[#9a0002] rounded-xl p-4 text-center cursor-pointer bg-[#fffdf9] hover:bg-[#fdeaea]/40 transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleMultipleImageUpload}
                        className="hidden"
                      />
                      <Upload className="w-6 h-6 text-[#9a0002] mx-auto mb-1" />
                      <span className="text-xs font-bold text-[#6e0d25] block">
                        {isUploading ? 'Uploading...' : 'Upload Photos'}
                      </span>
                      <span className="text-[10px] text-[#883144]">JPG, PNG, WebP up to 10MB</span>
                    </label>

                    {/* Stored Assets Grid */}
                    {uploadedAssets.length > 0 && (
                      <div>
                        <span className="text-[11px] font-bold text-[#6e0d25] block mb-2">
                          Your Uploads ({uploadedAssets.length})
                        </span>
                        <div className="grid grid-cols-2 gap-2 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
                          {uploadedAssets.map((asset) => (
                            <div
                              key={asset.id}
                              onClick={() =>
                                handleAddElement({
                                  type: 'image',
                                  content: asset.url,
                                  caption: asset.name || 'Sweet Memory',
                                  x: 50,
                                  y: 50,
                                  width: 220,
                                  height: 220,
                                  rotation: 0,
                                  animation: { name: 'fadeIn', delay: 0.3, duration: 0.8, loop: false }
                                })
                              }
                              className="h-24 rounded-lg overflow-hidden border border-[#ebdcd0] hover:border-[#9a0002] cursor-pointer relative group"
                            >
                              <img
                                src={asset.url}
                                alt={asset.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ===== DRAWER 6: BACKDROP & SETTINGS ===== */}
                {activeDrawer === 'visual' && (
                  <div className="space-y-4">
                    {/* Create Custom Location Action */}
                    <button
                      onClick={() => {
                        setShowCustomSceneModal(true);
                        setActiveDrawer(null);
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] hover:to-[#c81e3b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm shadow-[#9a0002]/20 transition-all active:scale-98"
                    >
                      <Compass className="w-4 h-4 text-[#f8c8ce]" />
                      <span>+ Create Custom Location Scene</span>
                    </button>

                    {/* Setting Presets */}
                    <div>
                      <span className="text-xs font-bold text-[#4a0717] block mb-2">
                        Location & Backdrop Presets
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {sceneAssets.settings.map((s) => {
                          const isSelected =
                            (currentVisual.setting === s.id && !currentVisual.customImageUrl) ||
                            (s.imageUrl && currentVisual.customImageUrl === s.imageUrl);
                          return (
                            <button
                              key={s.id}
                              onClick={() => {
                                soundEngine.playPop();
                                handleUpdateSceneVisual({
                                  setting: s.id,
                                  weather: s.defaultWeather || 'none',
                                  customImageUrl: s.imageUrl || null,
                                  locationName: s.name
                                });
                                setActiveDrawer(null);
                              }}
                              className={`p-1.5 rounded-xl border text-left transition-all group overflow-hidden ${
                                isSelected
                                  ? 'bg-[#fdeaea] border-[#9a0002] ring-1 ring-[#9a0002] shadow-xs'
                                  : 'bg-[#faf4ec] border-[#ebdcd0] hover:border-[#f8c8ce]'
                              }`}
                            >
                              {s.imageUrl ? (
                                <div className="w-full h-24 rounded-lg overflow-hidden mb-1.5 bg-[#ecd8d0] relative">
                                  <img
                                    src={s.imageUrl}
                                    alt={s.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    loading="lazy"
                                  />
                                  <span className="absolute bottom-1 right-1 bg-black/60 backdrop-blur-xs text-[10px] px-1.5 py-0.5 rounded text-white font-medium">
                                    {s.icon}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xl block mb-1">{s.icon}</span>
                              )}
                              <span className="text-[11px] font-bold text-[#4a0717] block leading-tight px-0.5 truncate">
                                {s.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Locations List */}
                    {customLocations.length > 0 && (
                      <div>
                        <span className="text-xs font-bold text-[#4a0717] block mb-2">
                          Your Custom Locations
                        </span>
                        <div className="space-y-1.5">
                          {customLocations.map((loc, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                soundEngine.playPop();
                                handleUpdateSceneVisual({
                                  customImageUrl: loc.imageUrl,
                                  locationName: loc.name
                                });
                                setActiveDrawer(null);
                              }}
                              className="w-full p-2 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] flex items-center space-x-2 text-left"
                            >
                              {loc.imageUrl && (
                                <img
                                  src={loc.imageUrl}
                                  alt={loc.name}
                                  className="w-8 h-8 rounded-lg object-cover"
                                />
                              )}
                              <div>
                                <span className="text-xs font-bold text-[#4a0717] block">{loc.name}</span>
                                <span className="text-[9px] text-[#883144] line-clamp-1">{loc.description}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Weather & Lighting */}
                    <div>
                      <span className="text-xs font-bold text-[#4a0717] block mb-2">Weather & FX</span>
                      <div className="flex flex-wrap gap-1.5">
                        {sceneAssets.weathers.map((w) => (
                          <button
                            key={w.id}
                            onClick={() => {
                              soundEngine.playPop();
                              handleUpdateSceneVisual({ weather: w.id });
                            }}
                            className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center space-x-1 ${currentVisual.weather === w.id
                                ? 'bg-[#9a0002] text-white'
                                : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0]'
                              }`}
                          >
                            <span>{w.icon}</span>
                            <span>{w.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 7: MOTION & ANIMATION ===== */}
                {activeDrawer === 'motion' && (
                  <div className="space-y-4">
                    {selectedElement ? (
                      <div>
                        <span className="text-xs font-bold text-[#9a0002] block mb-1">
                          Element Animation: {selectedElement.type}
                        </span>
                        <div className="space-y-2 mt-2">
                          <label className="text-[11px] font-bold text-[#6e0d25] block">Entrance Style</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[
                              { id: 'fadeIn', label: 'Fade In' },
                              { id: 'popBounce', label: 'Pop Bounce' },
                              { id: 'slideUp', label: 'Slide Up' },
                              { id: 'float', label: 'Floating' },
                              { id: 'wiggle', label: 'Wiggle' },
                              { id: 'sparkle', label: 'Sparkle' }
                            ].map((a) => (
                              <button
                                key={a.id}
                                onClick={() => {
                                  soundEngine.playPop();
                                  handleUpdateElement(selectedElement.id, {
                                    animation: { ...(selectedElement.animation || {}), name: a.id }
                                  });
                                }}
                                className={`p-2 rounded-lg text-xs font-bold ${selectedElement.animation?.name === a.id
                                    ? 'bg-[#9a0002] text-white'
                                    : 'bg-[#faf4ec] text-[#6e0d25] border border-[#ebdcd0]'
                                  }`}
                              >
                                {a.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#883144] italic">
                        Select an element on canvas to adjust its entrance animation, or adjust scene timing below:
                      </p>
                    )}

                    {/* Scene Duration & Camera */}
                    <div className="pt-2 border-t border-[#ebdcd0]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-[#4a0717]">Scene Duration</span>
                        <span className="text-xs font-mono font-bold text-[#9a0002]">
                          {activeSceneData.duration || 4.5}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min="2"
                        max="12"
                        step="0.5"
                        value={activeSceneData.duration || 4.5}
                        onChange={(e) =>
                          handleUpdateSceneDuration(activeSceneIndex, parseFloat(e.target.value))
                        }
                        className="w-full accent-[#9a0002]"
                      />
                    </div>
                  </div>
                )}

                {/* ===== DRAWER 8: ENVELOPE & AUDIO ===== */}
                {activeDrawer === 'envelope' && (
                  <div className="space-y-4">
                    <span className="text-xs font-bold text-[#4a0717] block">Envelope Theme</span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'burgundy', name: 'Cherry Velvet', color: '#9a0002' },
                        { id: 'espresso', name: 'Deep Espresso', color: '#3b0914' },
                        { id: 'rose', name: 'Blush Pink', color: '#f8c8ce' },
                        { id: 'cream', name: 'Vintage Cream', color: '#faf4ec' }
                      ].map((env) => (
                        <button
                          key={env.id}
                          onClick={() => {
                            soundEngine.playPop();
                            const next = {
                              ...letter,
                              envelope: { ...(letter.envelope || {}), color: env.color, theme: env.id }
                            };
                            setLetter(next);
                            commitHistory(next);
                            setActiveDrawer(null);
                          }}
                          className="p-2.5 rounded-xl border border-[#ebdcd0] flex items-center space-x-2 text-left hover:border-[#9a0002]"
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                            style={{ backgroundColor: env.color }}
                          />
                          <span className="text-xs font-bold text-[#4a0717]">{env.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= 3. CENTER HERO CANVAS & BOTTOM TIMELINE ================= */}
        <main
          onClick={() => {
            if (activeDrawer) setActiveDrawer(null);
          }}
          className="flex-1 flex flex-col min-w-0 bg-[#faf4ec]/60 overflow-hidden relative"
        >
          {/* Main Canvas Stage (Maximum space, uncongested!) */}
          <div className="flex-1 flex items-center justify-center p-3 sm:p-5 overflow-auto relative">
            <div
              className="relative transition-transform duration-200"
              style={{ transform: `scale(${zoomLevel})` }}
            >
              <AnimatedCanvas
                scene={activeSceneData}
                selectedElementId={selectedElementId}
                onSelectElement={setSelectedElementId}
                onUpdateElement={handleUpdateElement}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                isPlaying={isPlaying}
                sceneLocalTime={sceneLocalTime}
                reducedMotion={reducedMotion}
                selectedCharSlot={selectedCharSlot}
                onSelectCharSlot={setSelectedCharSlot}
                onUpdateSceneVisual={handleUpdateSceneVisual}
                onOpenCharDrawer={(cIdx) => {
                  if (typeof cIdx === 'number') setSelectedCharSlot(cIdx);
                  setActiveDrawer('characters');
                }}
              />
            </div>

            {/* Bottom-Right Zoom Controls (Desktop only to prevent cluttering mobile stage) */}
            <div className="hidden sm:flex absolute right-4 bottom-4 z-20 items-center space-x-1.5 bg-[#fffdf9]/95 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-[#ebdcd0] shadow-md text-xs font-bold text-[#6e0d25]">
              <button
                onClick={() => setZoomLevel((prev) => Math.max(0.6, prev - 0.1))}
                className="p-1 hover:text-[#9a0002]"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center font-mono text-[11px]">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={() => setZoomLevel((prev) => Math.min(1.5, prev + 0.1))}
                className="p-1 hover:text-[#9a0002]"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setZoomLevel(1)}
                className="px-1.5 py-0.5 text-[10px] bg-[#faf4ec] rounded hover:bg-[#fdeaea] text-[#9a0002]"
                title="Reset Zoom"
              >
                Reset
              </button>
            </div>
          </div>

          {/* ================= BOTTOM ROW: STORY SCENE STRIP & COLLAPSIBLE TIMELINE ================= */}
          <div className="shrink-0 border-t border-[#ebdcd0] bg-[#fffdf9] z-20 shadow-sm select-none">
            {isTimelineExpanded ? (
              /* Expanded Detailed Timeline Mode */
              <div className="p-2 sm:p-3 relative">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#ebdcd0]/60">
                  <div className="flex items-center space-x-2 text-xs font-bold text-[#6e0d25]">
                    <Sliders className="w-3.5 h-3.5 text-[#9a0002]" />
                    <span>Story Timeline & Duration Editor</span>
                  </div>
                  <button
                    onClick={() => setIsTimelineExpanded(false)}
                    className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] hover:text-[#9a0002] border border-[#ebdcd0] text-xs font-bold transition-all cursor-pointer"
                    title="Minimize Timeline"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Minimize Timeline</span>
                  </button>
                </div>

                <AnimatedTimelineBar
                  scenes={letter.scenes}
                  activeSceneIndex={activeSceneIndex}
                  onSelectScene={handleSelectScene}
                  onUpdateSceneDuration={handleUpdateSceneDuration}
                  onUpdateSceneTransition={handleUpdateSceneTransition}
                  onUpdateSceneBackground={handleUpdateSceneBackground}
                  currentTime={currentTime}
                  totalDuration={totalDuration}
                  isPlaying={isPlaying}
                  onPlay={play}
                  onPause={pause}
                  onRestart={restart}
                  onSeek={seek}
                  playbackSpeed={playbackSpeed}
                  onChangeSpeed={setPlaybackSpeed}
                />
              </div>
            ) : (
              /* Compact, Uncluttered Scene Strip (Default on Mobile & Clean Studio) */
              <div className="h-12 px-2 sm:px-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                {/* Left: Play/Pause & Elapsed Time */}
                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    onClick={isPlaying ? pause : play}
                    className="w-8 h-8 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white flex items-center justify-center shadow-sm active:scale-95 transition-all cursor-pointer"
                    title={isPlaying ? 'Pause Story' : 'Play Story'}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                  </button>

                  <span className="font-mono text-[11px] font-bold text-[#4a0717] bg-[#fdeaea] px-2 py-1 rounded-lg border border-[#f8c8ce]">
                    {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
                  </span>
                </div>

                {/* Center: Scrollable Scene Navigation Pills */}
                <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-1">
                  {(letter.scenes || []).map((sc, sIdx) => {
                    const isActive = sIdx === activeSceneIndex;
                    return (
                      <button
                        key={sc.id || sIdx}
                        onClick={() => handleSelectScene(sIdx)}
                        className={`flex items-center space-x-1 px-2.5 py-1 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#9a0002] text-white shadow-xs'
                            : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fdeaea] border border-[#ebdcd0]'
                        }`}
                        title={`Switch to Scene ${sIdx + 1}`}
                      >
                        <span>Scene {sIdx + 1}</span>
                        <span className={`text-[10px] font-mono ${isActive ? 'text-pink-200' : 'text-[#883144]'}`}>
                          {sc.duration || 4.5}s
                        </span>
                      </button>
                    );
                  })}

                  <button
                    onClick={handleAddScene}
                    className="p-1 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] text-[#9a0002] border border-[#ebdcd0] text-xs font-bold transition-all shrink-0 cursor-pointer"
                    title="Add Scene"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Right: Expand Full Timeline Button */}
                <button
                  onClick={() => setIsTimelineExpanded(true)}
                  className="flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] hover:text-[#9a0002] border border-[#ebdcd0] text-xs font-bold transition-all shrink-0 cursor-pointer"
                  title="Expand Full Timeline Editor"
                >
                  <Sliders className="w-3.5 h-3.5 text-[#9a0002]" />
                  <span className="hidden xs:inline">Timeline</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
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
              className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl shrink-0 min-w-[48px] transition-all ${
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

      {/* ================= MODALS ================= */}
      <StoryPromptModal
        isOpen={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        onApplyScenes={handleApplyAIScenes}
        recipientName={letter.recipientName}
      />

      <CustomSceneModal
        isOpen={showCustomSceneModal}
        onClose={() => setShowCustomSceneModal(false)}
        onCreateScene={handleCreateCustomScene}
        onSaveCustomLocation={handleSaveCustomLocation}
      />

      {showPlayerModal && (
        <AnimatedPlayerModal
          letter={letter}
          isOpen={showPlayerModal}
          onClose={() => setShowPlayerModal(false)}
          isSharedView={false}
        />
      )}

      {showExportModal && (
        <AnimatedExportVideoModal
          letter={letter}
          activeSceneIndex={activeSceneIndex}
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
        />
      )}

      <KhatPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        itemId={letter?.id}
        cardData={letter}
        itemType="animated"
        onSuccess={async () => {
          try {
            const res = await createSecureShareLink(letter);
            if (res?.shareUrl) {
              navigator.clipboard.writeText(res.shareUrl);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2400);
            }
          } catch (err) {
            console.warn('Share link notice:', err.message);
          }
        }}
      />
    </div>
  );
};
