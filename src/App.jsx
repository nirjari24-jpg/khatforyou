import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { HomeView } from './components/HomeView';
import { TemplatesView } from './components/TemplatesView';
import { MyLettersView } from './components/MyLettersView';
import { CardEditorStudio } from './components/CardEditorStudio';
import { ReceiverExperience } from './components/ReceiverExperience';
import { ExportModal } from './components/ExportModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DraftLeaveModal } from './components/DraftLeaveModal';
import { AdminApprovalModal } from './components/AdminApprovalModal';
import { SecurityPrivacyShield } from './components/SecurityPrivacyShield';
import { THEME_PRESETS, FONTS } from './data/templates';
import { soundEngine } from './services/audioSynth';
import { triggerFX } from './services/fxEngine';
import { AnimatedEditorView } from './components/animated/AnimatedEditorView';
import { AnimatedPlayerModal } from './components/animated/AnimatedPlayerModal';
import { SAMPLE_ANIMATED_LETTERS } from './types/animatedLetter';
import {
  decodeCardFromURL,
  getLocalCollection,
  normalizeCardData,
  saveDraft,
  saveAnimatedDraft,
  getSavedDraft,
  getSavedAnimatedDraft,
  saveToLocalCollection,
  fetchSharedCreation,
  verifyItemPaymentOnServer
} from './services/shareService';
import { LandingPageView } from './components/LandingPageView';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { getCurrentUser, logoutUser } from './services/authService';
import { syncUserPaidItems } from './services/paymentService';

const INITIAL_CARD = {
  id: 'card_cherry_' + Date.now(),
  cardType: 'greeting', // 'greeting' | 'letter'
  occasion: 'birthday',
  coverBadge: 'Sweet Celebration',
  coverTitle: 'Happy Birthday, Dear Sarah!',
  recipientName: 'Sarah',
  senderName: 'Alex with Love',
  message: `May your special day be filled with sweetness, laughter, and endless lovely surprises!\n\nHere is to another wonderful adventure around the sun. Wishing you love, health, and limitless joy!`,
  theme: THEME_PRESETS[0],
  font: FONTS[0],
  photoUrl: null,
  musicTrack: 'birthday',
  activeFX: 'confetti',
  pages: ['front', 'inside'],
  activePage: 'front',
  uploadedAssets: [],
  elements: [
    // Front Cover Elements
    {
      id: 'el_title',
      type: 'text',
      side: 'front',
      text: 'Happy Birthday, Dear Sarah!',
      fontFamily: "'Fraunces', 'Playfair Display', serif",
      fontSize: 26,
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#4a0717',
      x: 50,
      y: 28,
      width: 320,
      height: 70,
      rotation: 0,
      zIndex: 10,
      animation: { entrance: 'slideUp', duration: 0.8, delay: 0.1 }
    },
    {
      id: 'el_sub',
      type: 'text',
      side: 'front',
      text: 'Especially for You',
      fontFamily: "'Caveat', cursive",
      fontSize: 22,
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#9a0002',
      x: 50,
      y: 45,
      width: 240,
      height: 40,
      rotation: 0,
      zIndex: 10,
      animation: { entrance: 'fadeIn', duration: 0.6, delay: 0.2 }
    },

    // Inside Letter Elements
    {
      id: 'el_inside_msg',
      type: 'text',
      side: 'inside',
      text: `Dear Sarah,\n\nMay your special day be filled with warmth, laughter, and endless lovely surprises!\n\nHere is to another wonderful adventure around the sun. Wishing you love, health, and limitless joy!`,
      fontFamily: "'Fraunces', serif",
      fontSize: 15,
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'center',
      color: '#3b0914',
      x: 50,
      y: 50,
      width: 330,
      height: 200,
      rotation: 0,
      zIndex: 10,
      animation: { entrance: 'fadeIn', duration: 0.8, delay: 0.1 }
    }
  ]
};
const VALID_TABS = new Set(['landing', 'home', 'create', 'templates', 'animated-letters', 'my-letters', 'saved', 'login', 'register']);

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash || '';
      if (hash.startsWith('#tab=')) {
        const parsed = hash.replace('#tab=', '').trim();
        if (VALID_TABS.has(parsed)) return parsed;
      }
      if (hash === '#home' || hash === '#studio') return 'home';
      if (hash === '#login') return 'login';
      if (hash === '#register') return 'register';
      if (hash === '#create') return 'create';
      if (hash === '#templates') return 'templates';
      if (hash === '#animated-letters') return 'animated-letters';
      if (hash === '#my-letters' || hash === '#saved') return 'my-letters';
    }
    return 'landing';
  });
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [activePage, setActivePage] = useState('front'); // 'front', 'inside', 'page_1', etc.
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [showReceiverMode, setShowReceiverMode] = useState(false);
  const [isSharedFromLink, setIsSharedFromLink] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [savedCount, setSavedCount] = useState(getLocalCollection().length);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmModal, setConfirmModal] = useState({ isOpen: false });
  const [showAdminModal, setShowAdminModal] = useState(false);

  // Sync currentUser when auth changes
  useEffect(() => {
    const handleAuthChange = (e) => {
      const user = e.detail || getCurrentUser();
      setCurrentUser(user);
      if (user && (user.id || user.email)) {
        syncUserPaidItems(user);
      }
    };
    window.addEventListener('khat:auth_changed', handleAuthChange);
    return () => window.removeEventListener('khat:auth_changed', handleAuthChange);
  }, []);

  // Sync paid creations on mount and when currentUser changes
  useEffect(() => {
    if (currentUser && (currentUser.id || currentUser.email)) {
      syncUserPaidItems(currentUser);
    }
  }, [currentUser]);


  // Navigation History & Draft Prompt State
  const [tabHistory, setTabHistory] = useState(['landing']);
  const [draftLeaveModal, setDraftLeaveModal] = useState({
    isOpen: false,
    onSaveAndLeave: () => {},
    onDiscardAndLeave: () => {},
    onStay: () => {}
  });

  // Animated Letters State
  const [animatedLetter, setAnimatedLetter] = useState(() => {
    const savedAnimDraft = getSavedAnimatedDraft();
    return savedAnimDraft || SAMPLE_ANIMATED_LETTERS[0];
  });
  const [showAnimatedPlayerModal, setShowAnimatedPlayerModal] = useState(false);
  const [isSharedAnimatedView, setIsSharedAnimatedView] = useState(false);

  // Load draft or initial card
  const [card, setCard] = useState(() => {
    const savedDraft = getSavedDraft();
    return savedDraft || INITIAL_CARD;
  });

  // Undo / Redo History Stack
  const [history, setHistory] = useState([INITIAL_CARD]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const isUndoRedoAction = useRef(false);

  // Commit history snapshot
  const commitHistory = useCallback((newCard) => {
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }
    setHistory((prev) => {
      const upToCurrent = prev.slice(0, historyIndex + 1);
      const next = [...upToCurrent, JSON.parse(JSON.stringify(newCard))];
      return next.slice(-30); // keep max 30 snapshots
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 29));
    saveDraft(newCard);
  }, [historyIndex]);

  // Always persist active card and animated letter drafts so item IDs never change unexpectedly on reload
  useEffect(() => {
    if (card && card.id) {
      saveDraft(card);
    }
  }, [card]);

  useEffect(() => {
    if (animatedLetter && animatedLetter.id) {
      saveAnimatedDraft(animatedLetter);
    }
  }, [animatedLetter]);

  // Navigate with prompt to save draft if leaving an active editor
  const navigateWithDraftCheck = (action) => {
    const isEditorActive = activeTab === 'create' || activeTab === 'animated-letters';
    if (isEditorActive) {
      setDraftLeaveModal({
        isOpen: true,
        onSaveAndLeave: () => {
          soundEngine.playPop();
          if (activeTab === 'create') {
            saveDraft(card);
            saveToLocalCollection(card);
          } else if (activeTab === 'animated-letters') {
            saveAnimatedDraft(animatedLetter);
            saveToLocalCollection(animatedLetter);
          }
          setSavedCount(getLocalCollection().length);
          setDraftLeaveModal({ isOpen: false });
          action();
        },
        onDiscardAndLeave: () => {
          soundEngine.playPop();
          setDraftLeaveModal({ isOpen: false });
          action();
        },
        onStay: () => {
          setDraftLeaveModal({ isOpen: false });
        }
      });
    } else {
      action();
    }
  };

  const handleSelectTab = (tab) => {
    if (tab === activeTab) return;
    soundEngine.playPop();
    navigateWithDraftCheck(() => {
      try {
        window.history.pushState({ tab }, '', `#tab=${tab}`);
      } catch (err) {}
      setTabHistory((prev) => [...prev, tab]);
      setActiveTab(tab);
    });
  };

  const handleGoBack = () => {
    soundEngine.playPop();
    navigateWithDraftCheck(() => {
      setTabHistory((prev) => {
        if (prev.length <= 1) {
          try {
            window.history.pushState({ tab: 'home' }, '', '#tab=home');
          } catch (err) {}
          setActiveTab('home');
          return ['home'];
        }
        const newStack = prev.slice(0, -1);
        const previousTab = newStack[newStack.length - 1] || 'home';
        try {
          window.history.pushState({ tab: previousTab }, '', `#tab=${previousTab}`);
        } catch (err) {}
        setActiveTab(previousTab);
        return newStack;
      });
    });
  };

  // Browser back / forward button listener
  useEffect(() => {
    const handlePopState = (e) => {
      const targetTab = e.state?.tab || 'home';
      navigateWithDraftCheck(() => {
        setActiveTab(targetTab);
        setTabHistory((prev) => {
          if (prev[prev.length - 1] === targetTab) return prev;
          return [...prev, targetTab];
        });
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeTab, card, animatedLetter]);

  // Check URL hash or query parameters on initial mount for shared card or animated letter
  useEffect(() => {
    const handleUrlRoute = async () => {
      const hash = window.location.hash || '';
      const search = window.location.search || '';

      if (hash === '#landing') {
        setActiveTab('landing');
        return;
      }
      if (hash === '#login') {
        setActiveTab('login');
        return;
      }
      if (hash === '#register') {
        setActiveTab('register');
        return;
      }

      // Check for /#share=<shareId> or ?share=<shareId>
      let shareId = null;
      if (hash.includes('share=')) {
        const raw = hash.split('share=')[1];
        if (raw) shareId = raw.split('&')[0].split('?')[0];
      } else if (search.includes('share=')) {
        const params = new URLSearchParams(search);
        shareId = params.get('share');
      }

      if (shareId) {
        const res = await fetchSharedCreation(shareId);
        if (res?.success && res?.cardData) {
          const item = { ...res.cardData, isServerVerifiedPaid: true };
          if (item.cardType === 'animated' || item.scenes) {
            setAnimatedLetter(item);
            setShowAnimatedPlayerModal(true);
            setIsSharedAnimatedView(true);
          } else {
            setCard(item);
            setShowReceiverMode(true);
            setIsSharedFromLink(true);
          }
        } else {
          // Unpaid, revoked, or non-existent share link: show locked barrier
          const lockedPlaceholder = {
            id: 'locked_' + shareId,
            isLockedUnpaid: true,
            recipientName: 'You',
            senderName: 'Someone Special'
          };
          setCard(lockedPlaceholder);
          setShowReceiverMode(true);
          setIsSharedFromLink(true);
        }
        return;
      }

      // Legacy direct hash: #card=... or #animated=...
      const sharedData = decodeCardFromURL();
      if (sharedData) {
        // Enforce server verification: verify if this item was genuinely paid on the server
        const verifyRes = await verifyItemPaymentOnServer(sharedData.id);
        if (!verifyRes.paid) {
          sharedData.isLockedUnpaid = true;
        } else {
          sharedData.isServerVerifiedPaid = true;
        }

        if (sharedData.cardType === 'animated' || sharedData.scenes) {
          setAnimatedLetter(sharedData);
          setShowAnimatedPlayerModal(true);
          setIsSharedAnimatedView(true);
        } else {
          setCard(sharedData);
          setShowReceiverMode(true);
          setIsSharedFromLink(true);
        }
      }
    };

    handleUrlRoute();
  }, []);

  // Keyboard Shortcuts: Undo (Ctrl+Z), Redo (Ctrl+Y), Duplicate (Ctrl+D), Delete (Del)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is currently typing in an input/textarea
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

      // Owner Admin shortcut: Ctrl+Shift+A
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setShowAdminModal((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedElementId) {
        e.preventDefault();
        handleDuplicateElement(selectedElementId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && !isInput) {
        e.preventDefault();
        handleDeleteElement(selectedElementId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedElementId, historyIndex, history]);

  // Update card state
  const handleUpdateCard = (updates) => {
    setCard((prev) => {
      const next = { ...prev, ...updates };
      commitHistory(next);
      return next;
    });
  };

  // Add a new element to canvas
  const handleAddElement = (elementData) => {
    soundEngine.playPop();
    const newId = 'el_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    const newElement = {
      id: newId,
      side: activePage,
      zIndex: (card.elements?.length || 0) + 10,
      ...elementData
    };

    setCard((prev) => {
      const next = {
        ...prev,
        elements: [...(prev.elements || []), newElement]
      };
      commitHistory(next);
      return next;
    });

    setSelectedElementId(newId);
  };

  // Update a specific element by ID
  const handleUpdateElement = (elId, updates) => {
    setCard((prev) => {
      const updatedElements = (prev.elements || []).map((el) => {
        if (el.id !== elId) return el;
        return { ...el, ...updates };
      });
      const next = { ...prev, elements: updatedElements };
      commitHistory(next);
      return next;
    });
  };

  // Duplicate an element
  const handleDuplicateElement = (elId) => {
    soundEngine.playPop();
    const source = (card.elements || []).find((el) => el.id === elId);
    if (!source) return;

    const newId = 'el_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    const cloned = {
      ...JSON.parse(JSON.stringify(source)),
      id: newId,
      x: Math.min(90, (source.x || 50) + 6),
      y: Math.min(90, (source.y || 50) + 6),
      zIndex: (card.elements?.length || 0) + 12
    };

    setCard((prev) => {
      const next = {
        ...prev,
        elements: [...(prev.elements || []), cloned]
      };
      commitHistory(next);
      return next;
    });

    setSelectedElementId(newId);
  };

  // Delete an element
  const handleDeleteElement = (elId) => {
    soundEngine.playPop();
    setCard((prev) => {
      const filtered = (prev.elements || []).filter((el) => el.id !== elId);
      const next = { ...prev, elements: filtered };
      commitHistory(next);
      return next;
    });

    if (selectedElementId === elId) {
      setSelectedElementId(null);
    }
  };

  // Reorder element zIndex (forward/backward)
  const handleReorderElement = (elId, direction) => {
    soundEngine.playPop();
    setCard((prev) => {
      const elementsList = [...(prev.elements || [])];
      const index = elementsList.findIndex((el) => el.id === elId);
      if (index === -1) return prev;

      const target = elementsList[index];
      if (direction === 'forward') {
        target.zIndex = (target.zIndex || 10) + 2;
      } else {
        target.zIndex = Math.max(1, (target.zIndex || 10) - 2);
      }

      const next = { ...prev, elements: elementsList };
      commitHistory(next);
      return next;
    });
  };

  // Multi-Page Management for Letters and Cards
  const handleAddPage = () => {
    soundEngine.playPop();
    const currentPages = card.pages && card.pages.length > 0 ? card.pages : ['front', 'inside'];
    const newPageId = 'page_' + (currentPages.length + 1);
    setCard((prev) => {
      const existingPages = prev.pages && prev.pages.length > 0 ? prev.pages : ['front', 'inside'];
      const next = {
        ...prev,
        cardType: 'letter',
        pages: [...existingPages, newPageId]
      };
      commitHistory(next);
      return next;
    });
    setActivePage(newPageId);
  };

  const handleDuplicatePage = (pageIdToDuplicate) => {
    soundEngine.playPop();
    const currentPages = card.pages && card.pages.length > 0 ? card.pages : ['front', 'inside'];
    const newPageId = 'page_' + (currentPages.length + 1);
    const elementsToDup = (card.elements || [])
      .filter((el) => (el.side || 'front') === pageIdToDuplicate)
      .map((el) => ({
        ...el,
        id: 'el_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        side: newPageId,
        x: (el.x || 50) + 5,
        y: (el.y || 50) + 5
      }));

    setCard((prev) => {
      const existingPages = prev.pages && prev.pages.length > 0 ? prev.pages : ['front', 'inside'];
      const next = {
        ...prev,
        cardType: 'letter',
        pages: [...existingPages, newPageId],
        elements: [...(prev.elements || []), ...elementsToDup]
      };
      commitHistory(next);
      return next;
    });
    setActivePage(newPageId);
  };

  const handleReorderPages = (newPagesOrder) => {
    if (!Array.isArray(newPagesOrder)) return;
    soundEngine.playPop();
    setCard((prev) => {
      const next = { ...prev, pages: newPagesOrder };
      commitHistory(next);
      return next;
    });
  };

  const handleDeletePage = (pageIdToDelete) => {
    const pagesList = card.pages && card.pages.length > 0 ? card.pages : ['front', 'inside'];
    if (pagesList.length <= 1) return;

    setConfirmModal({
      isOpen: true,
      title: 'Delete This Page?',
      message: 'All text, images, and stickers on this page will be removed.',
      onConfirm: () => {
        soundEngine.playPop();
        setCard((prev) => {
          const existingPages = prev.pages && prev.pages.length > 0 ? prev.pages : ['front', 'inside'];
          const newPages = existingPages.filter((p) => p !== pageIdToDelete);
          const newElements = (prev.elements || []).filter((el) => el.side !== pageIdToDelete);
          const next = { ...prev, pages: newPages, elements: newElements };
          commitHistory(next);
          return next;
        });
        setActivePage('front');
        setConfirmModal({ isOpen: false });
      }
    });
  };

  // Clear all elements on active page
  const handleClearPage = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clear Active Page Canvas?',
      message: 'All objects on this page will be cleared.',
      onConfirm: () => {
        soundEngine.playPop();
        setCard((prev) => {
          const filtered = (prev.elements || []).filter((el) => el.side !== activePage);
          const next = { ...prev, elements: filtered };
          commitHistory(next);
          return next;
        });
        setSelectedElementId(null);
        setConfirmModal({ isOpen: false });
      }
    });
  };

  // Reset entire card
  const handleResetCard = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Design to Default?',
      message: 'Your current edits will be replaced by the default template.',
      onConfirm: () => {
        soundEngine.playPop();
        isUndoRedoAction.current = true;
        setCard(INITIAL_CARD);
        setActivePage('front');
        setSelectedElementId(null);
        setHistory([INITIAL_CARD]);
        setHistoryIndex(0);
        saveDraft(INITIAL_CARD);
        setConfirmModal({ isOpen: false });
      }
    });
  };

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      soundEngine.playPop();
      isUndoRedoAction.current = true;
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setCard(JSON.parse(JSON.stringify(prev)));
      setSelectedElementId(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      soundEngine.playPop();
      isUndoRedoAction.current = true;
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setCard(JSON.parse(JSON.stringify(next)));
      setSelectedElementId(null);
    }
  };

  // Music Controls
  const handleToggleMusic = () => {
    if (isPlayingMusic) {
      soundEngine.stop();
      setIsPlayingMusic(false);
    } else {
      soundEngine.playTrack(card.musicTrack || 'birthday');
      setIsPlayingMusic(true);
    }
  };

  // Select a preset template from gallery
  const handleSelectTemplate = (template) => {
    soundEngine.playPop();
    const templateCard = normalizeCardData({
      ...template,
      id: 'card_' + Date.now(),
      theme: template.theme || THEME_PRESETS[0],
      font: FONTS[0]
    });

    isUndoRedoAction.current = true;
    setCard(templateCard);
    setActivePage('front');
    setSelectedElementId(null);
    commitHistory(templateCard);
    handleSelectTab('create');
  };

  const handleStartCustom = () => {
    soundEngine.playPop();
    isUndoRedoAction.current = true;
    setCard(INITIAL_CARD);
    setActivePage('front');
    setSelectedElementId(null);
    commitHistory(INITIAL_CARD);
    handleSelectTab('create');
  };

  const handleStartCard = () => {
    soundEngine.playPop();
    isUndoRedoAction.current = true;
    const cardData = {
      ...INITIAL_CARD,
      id: 'card_' + Date.now(),
      cardType: 'greeting',
      pages: ['front', 'inside']
    };
    setCard(cardData);
    saveDraft(cardData);
    setActivePage('front');
    setSelectedElementId(null);
    commitHistory(cardData);
    handleSelectTab('create');
  };

  const handleStartLetter = () => {
    soundEngine.playPop();
    isUndoRedoAction.current = true;
    const letterData = {
      ...INITIAL_CARD,
      id: 'letter_' + Date.now(),
      cardType: 'letter',
      coverTitle: 'A Heartfelt Letter for You',
      pages: ['front', 'inside'],
      elements: [
        {
          id: 'el_letter_title',
          type: 'text',
          side: 'front',
          text: 'A Heartfelt Letter',
          fontFamily: "'Fraunces', serif",
          fontSize: 28,
          fontWeight: 'bold',
          fontStyle: 'normal',
          textAlign: 'center',
          color: '#4a0717',
          x: 50,
          y: 25,
          width: 320,
          height: 60,
          rotation: 0,
          zIndex: 10
        },
        {
          id: 'el_letter_body',
          type: 'text',
          side: 'inside',
          text: 'Dearest,\n\nWriting this letter to remind you how deeply special you are to me. Every moment with you is a sweet memory.',
          fontFamily: "'Caveat', cursive",
          fontSize: 22,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textAlign: 'center',
          color: '#3b0914',
          x: 50,
          y: 48,
          width: 330,
          height: 220,
          rotation: 0,
          zIndex: 10
        }
      ]
    };
    setCard(letterData);
    saveDraft(letterData);
    setActivePage('front');
    setSelectedElementId(null);
    commitHistory(letterData);
    handleSelectTab('create');
  };

  return (
    <div className="h-screen flex bg-[#faf4ec] text-[#3b0914] selection:bg-[#9a0002] selection:text-white font-body relative overflow-hidden">
      {/* Left Sidebar (Cherry Cola) - Hidden on full-screen landing, login, and register pages */}
      {activeTab !== 'landing' && activeTab !== 'login' && activeTab !== 'register' && (
        <Sidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          savedCount={savedCount}
          onOpenAdmin={() => setShowAdminModal(true)}
          currentUser={currentUser}
          onOpenLogin={() => handleSelectTab('login')}
          onLogout={() => {
            logoutUser();
            setCurrentUser(getCurrentUser());
            handleSelectTab('landing');
          }}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header Bar (Only displayed on Home page; editor/creation pages have their own dedicated toolbars) */}
        {activeTab === 'home' && (
          <HeaderBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isPlayingMusic={isPlayingMusic}
            onToggleMusic={handleToggleMusic}
            onOpenReceiverMode={() => setShowReceiverMode(true)}
            onOpenExport={() => setShowExportModal(true)}
            canGoBack={false}
            onGoBack={handleGoBack}
            activeTab={activeTab}
          />
        )}

        {/* Dynamic View Canvas */}
        <main className={`flex-1 ${activeTab === 'create' || activeTab === 'animated-letters' ? 'p-0 overflow-hidden' : activeTab === 'landing' || activeTab === 'login' || activeTab === 'register' ? 'p-0 overflow-y-auto' : 'p-3 sm:p-6 lg:p-8 pb-20 md:pb-8 overflow-y-auto'}`}>
          {/* ================= VIEW 0: OPTION 1 COQUETTE LANDING PAGE ================= */}
          {(activeTab === 'landing' || !VALID_TABS.has(activeTab)) && (
            <LandingPageView
              onStartCreating={() => handleSelectTab('home')}
              onExploreTemplates={() => handleSelectTab('templates')}
              onOpenLogin={() => handleSelectTab('login')}
              onOpenRegister={() => handleSelectTab('register')}
              onOpenAnimated={() => handleSelectTab('animated-letters')}
              onStartCard={handleStartCard}
              onStartLetter={handleStartLetter}
              onAuthSuccess={(user) => {
                setCurrentUser(user);
                handleSelectTab('home');
              }}
              currentUser={currentUser}
            />
          )}

          {/* ================= VIEW: SEPARATE LOGIN PAGE ================= */}
          {activeTab === 'login' && (
            <LoginPage
              onNavigateHome={() => handleSelectTab('landing')}
              onSwitchToRegister={() => handleSelectTab('register')}
              onSuccess={(user) => {
                setCurrentUser(user);
                handleSelectTab('home');
              }}
            />
          )}

          {/* ================= VIEW: SEPARATE REGISTER PAGE ================= */}
          {activeTab === 'register' && (
            <RegisterPage
              onNavigateHome={() => handleSelectTab('landing')}
              onSwitchToLogin={() => handleSelectTab('login')}
              onSuccess={(user) => {
                setCurrentUser(user);
                handleSelectTab('home');
              }}
            />
          )}

          {/* ================= VIEW 1: HOME DASHBOARD ================= */}
          {activeTab === 'home' && (
            <HomeView
              onSelectTab={handleSelectTab}
              onSelectTemplate={handleSelectTemplate}
              onStartCustom={handleStartCustom}
              onStartCard={handleStartCard}
              onStartLetter={handleStartLetter}
            />
          )}

          {/* ================= VIEW 2: CREATE / CANVA STUDIO EDITOR ================= */}
          {activeTab === 'create' && (
            <div className="w-full h-full animate-fadeIn">
              <CardEditorStudio
                card={card}
                activePage={activePage}
                onChangePage={setActivePage}
                onAddPage={handleAddPage}
                onDuplicatePage={handleDuplicatePage}
                onDeletePage={handleDeletePage}
                onReorderPages={handleReorderPages}
                onClearPage={handleClearPage}
                onResetCard={handleResetCard}
                onChangeCard={handleUpdateCard}
                onAddElement={handleAddElement}
                onUpdateElement={handleUpdateElement}
                onDuplicateElement={handleDuplicateElement}
                onDeleteElement={handleDeleteElement}
                onReorderElement={handleReorderElement}
                selectedElementId={selectedElementId}
                onSelectElement={setSelectedElementId}
                canUndo={historyIndex > 0}
                canRedo={historyIndex < history.length - 1}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onTriggerFX={(fx) => triggerFX(fx || 'confetti')}
                onOpenReceiverMode={() => setShowReceiverMode(true)}
                onOpenExport={() => setShowExportModal(true)}
                onSelectTemplate={handleSelectTemplate}
                onGoBack={handleGoBack}
                onSwitchToAnimated={() => setActiveTab('animated-letters')}
              />
            </div>
          )}

          {/* ================= VIEW 3: TEMPLATES GALLERY ================= */}
          {activeTab === 'templates' && (
            <TemplatesView
              onSelectTemplate={handleSelectTemplate}
              onGoBack={handleGoBack}
            />
          )}

          {/* ================= VIEW 4: ANIMATED LETTERS STUDIO ================= */}
          {activeTab === 'animated-letters' && (
            <AnimatedEditorView
              initialLetter={animatedLetter}
              onNavigateHome={handleGoBack}
              onChangeLetter={(updated) => setAnimatedLetter(updated)}
            />
          )}

          {/* ================= VIEW 5: MY LETTERS / SAVED ================= */}
          {(activeTab === 'my-letters' || activeTab === 'saved') && (
            <MyLettersView
              onLoadCard={(loadedCard) => {
                if (loadedCard.cardType === 'animated' || loadedCard.scenes) {
                  setAnimatedLetter(loadedCard);
                  setActiveTab('animated-letters');
                  return;
                }
                isUndoRedoAction.current = true;
                const normalized = normalizeCardData(loadedCard);
                setCard(normalized);
                setActivePage('front');
                setSelectedElementId(null);
                setHistory([normalized]);
                setHistoryIndex(0);
                setActiveTab('create');
              }}
              onStartNew={handleStartCustom}
              onGoBack={handleGoBack}
            />
          )}
        </main>
      </div>

      {/* Animated Letter Unboxing Player Modal */}
      {showAnimatedPlayerModal && animatedLetter && (
        <AnimatedPlayerModal
          letter={animatedLetter}
          isOpen={showAnimatedPlayerModal}
          onClose={() => {
            setShowAnimatedPlayerModal(false);
            if (isSharedAnimatedView) {
              window.location.hash = '';
              setIsSharedAnimatedView(false);
            }
          }}
          isSharedView={isSharedAnimatedView}
        />
      )}

      {/* Receiver Experience Modal */}
      {showReceiverMode && (
        <ReceiverExperience
          card={card}
          onClose={() => setShowReceiverMode(false)}
          isSharedView={isSharedFromLink}
          onStartOwnCard={() => {
            setShowReceiverMode(false);
            setIsSharedFromLink(false);
            window.location.hash = '';
            setActiveTab('create');
          }}
        />
      )}

      {/* Export & Sharing Modal */}
      {showExportModal && (
        <ExportModal
          card={card}
          onClose={() => setShowExportModal(false)}
          onCardSaved={() => setSavedCount(getLocalCollection().length)}
          currentUser={currentUser}
        />
      )}

      {/* Destructive Action Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ isOpen: false })}
      />

      {/* Save Draft Before Leaving Modal */}
      <DraftLeaveModal
        isOpen={draftLeaveModal.isOpen}
        onSaveAndLeave={draftLeaveModal.onSaveAndLeave}
        onDiscardAndLeave={draftLeaveModal.onDiscardAndLeave}
        onStay={draftLeaveModal.onStay}
      />

      {/* Owner Payment Approvals Portal */}
      <AdminApprovalModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
      />

      {/* Scoped Anti-Screenshot & Screen Recording Deterrent Shield */}
      <SecurityPrivacyShield />
    </div>
  );
}
