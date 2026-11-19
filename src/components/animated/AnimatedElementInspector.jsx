import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Type,
  Smile,
  Image as ImageIcon,
  Mail,
  Palette,
  Clock,
  Play,
  Check,
  Plus,
  Heart,
  Upload,
  User,
  Trash2,
  Compass,
  RefreshCw,
  Loader2,
  Maximize2,
  Move
} from 'lucide-react';
import {
  ELEMENT_ANIMATIONS,
  OPEN_WHEN_PRESETS,
  ENVELOPE_STYLES
} from '../../types/animatedLetter';
import { FONTS, resolveFontFamily, STICKER_COLLECTION } from '../../data/templates';
import { processUploadedImage, generateSceneBackground } from '../../services/imageService';
import { saveAssetToLibrary, getStoredAssets } from '../../services/shareService';
import sceneAssets from '../../data/sceneAssets.json';

export const AnimatedElementInspector = ({
  selectedElement,
  onUpdateElement,
  onAddElement,
  letterData,
  onChangeLetterData,
  activeScene,
  onUpdateSceneVisual,
  customLocations = [],
  onOpenCustomSceneModal,
  onOpenStoryModal
}) => {
  const [activeTab, setActiveTab] = useState(selectedElement ? 'animation' : 'visual');
  const [uploadedAssets, setUploadedAssets] = useState(getStoredAssets());
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingSceneBg, setIsGeneratingSceneBg] = useState(false);

  // Auto-switch tab to match selected element type so controls respond immediately
  useEffect(() => {
    if (selectedElement) {
      if (selectedElement.type === 'text') {
        setActiveTab('text');
      } else if (selectedElement.type === 'image') {
        setActiveTab('media');
      } else if (selectedElement.type === 'sticker') {
        setActiveTab('stickers');
      } else {
        setActiveTab('animation');
      }
    }
  }, [selectedElement?.id]);

  // If user selects an element, switch or keep on animation tab
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploading(true);
      for (const file of files) {
        const processed = await processUploadedImage(file, 900, 0.85);
        saveAssetToLibrary(processed);
        onAddElement({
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
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const currentAnim = selectedElement?.animation || {
    name: 'fadeIn',
    delay: 0.2,
    duration: 0.8,
    loop: false
  };

  const tabs = [
    { id: 'visual', label: 'Scene Visual', icon: Palette },
    { id: 'animation', label: 'Animation', icon: Sparkles },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'stickers', label: 'Stickers', icon: Smile },
    { id: 'media', label: 'Photos', icon: ImageIcon },
    { id: 'envelope', label: 'Envelope', icon: Mail }
  ];

  // Characters State & Selection
  const [selectedCharSlot, setSelectedCharSlot] = useState(0);
  const [charCategoryFilter, setCharCategoryFilter] = useState('all');
  const [charGenderFilter, setCharGenderFilter] = useState('all');

  // Current Scene Visual Data
  const currentVisual = activeScene?.visual || {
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

  const allCharacters = sceneAssets.characters || [];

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
  const activeCharDef = allCharacters.find(c => c.id === activeChar?.role) || allCharacters[0];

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
    if (!onUpdateSceneVisual) return;
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      updated[safeSlot] = { ...updated[safeSlot], role: characterId };
    } else {
      updated[safeSlot] = { role: characterId, position: safeSlot === 0 ? 'left' : 'right', x: safeSlot === 0 ? 26 : 66, bottom: 14, scale: 1, flip: safeSlot === 1 };
    }
    onUpdateSceneVisual({ characters: updated });
  };

  const handleUpdateCharPlacement = (patch) => {
    if (!onUpdateSceneVisual) return;
    const updated = [...currentChars];
    if (updated[safeSlot]) {
      updated[safeSlot] = { ...updated[safeSlot], ...patch };
      onUpdateSceneVisual({ characters: updated });
    }
  };

  const handleUpdateCharPosition = (position) => {
    if (!onUpdateSceneVisual) return;
    const xMap = { left: 20, center: 50, right: 80 };
    handleUpdateCharPlacement({ position, x: xMap[position] || 50, flip: position === 'right' });
  };

  const handleAddCharacter = () => {
    if (!onUpdateSceneVisual) return;
    if (currentChars.length >= 3) return;
    const defaultNewId = currentChars.length === 1 ? 'casual_04' : 'ethnic_01';
    const newPos = currentChars.length === 0 ? 'left' : 'right';
    const updated = [...currentChars, { role: defaultNewId, position: newPos }];
    onUpdateSceneVisual({ characters: updated });
    setSelectedCharSlot(updated.length - 1);
  };

  const handleRemoveCharacter = () => {
    if (!onUpdateSceneVisual || currentChars.length <= 1) return;
    const updated = currentChars.filter((_, idx) => idx !== safeSlot);
    onUpdateSceneVisual({ characters: updated });
    setSelectedCharSlot(Math.max(0, safeSlot - 1));
  };

  const handleToggleProp = (propId) => {
    if (!onUpdateSceneVisual) return;
    const existingProps = currentVisual.props || [];
    const nextProps = existingProps.includes(propId)
      ? existingProps.filter(p => p !== propId)
      : [...existingProps, propId];
    onUpdateSceneVisual({ props: nextProps });
  };

  return (
    <div className="flex flex-col h-full bg-[#fffdf9] rounded-2xl border border-[#ebdcd0] p-4 shadow-sm select-none">
      {/* Tab Navigation Pill Bar */}
      <div className="flex items-center space-x-1 p-1 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] mb-4 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[65px] flex items-center justify-center space-x-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${isActive
                  ? 'bg-[#9a0002] text-white shadow-xs'
                  : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Container */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 custom-scrollbar text-xs">
        {/* ================= TAB 0: SCENE VISUAL (SETTING, WEATHER, CHARACTERS, PROPS) ================= */}
        {activeTab === 'visual' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Story-to-Scene AI Auto Detection Banner */}
            {onOpenStoryModal && (
              <div className="p-2.5 rounded-2xl bg-gradient-to-r from-[#fdeaea] to-[#fff0f2] border border-[#f8c8ce] flex items-center justify-between shadow-xs">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-[#9a0002] shrink-0 animate-pulse" />
                  <div>
                    <span className="text-[11px] font-bold text-[#4a0717] block leading-tight">
                      Story-to-Scene Generator
                    </span>
                    <span className="text-[9.5px] text-[#883144]">
                      Auto-detect locations from your story text
                    </span>
                  </div>
                </div>
                <button
                  onClick={onOpenStoryModal}
                  className="px-2.5 py-1 rounded-lg bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-[10px] shadow-xs shrink-0 transition-all active:scale-95"
                >
                  Detect Scenes
                </button>
              </div>
            )}

            {/* Active Scene Background Preview & AI Painter */}
            <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#4a0717] flex items-center space-x-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#9a0002]" />
                  <span>Scene Background Art</span>
                </span>
                {currentVisual.customImageUrl ? (
                  <span className="text-[9.5px] font-bold bg-[#9a0002] text-white px-2 py-0.5 rounded-full">
                    Custom Art Active
                  </span>
                ) : (
                  <span className="text-[9.5px] font-semibold bg-[#ebdcd0] text-[#6e0d25] px-2 py-0.5 rounded-full">
                    SVG Preset
                  </span>
                )}
              </div>

              {currentVisual.customImageUrl ? (
                <div className="space-y-2">
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-[#ebdcd0] bg-[#1f0b18] group">
                    <img
                      src={currentVisual.customImageUrl}
                      alt="Scene Background"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    <div className="absolute bottom-2 left-2 right-2 text-white">
                      <p className="text-xs font-bold truncate">
                        {currentVisual.locationName || 'Custom Storybook Setting'}
                      </p>
                      {currentVisual.locationDescription && (
                        <p className="text-[9.5px] opacity-80 line-clamp-1">
                          {currentVisual.locationDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      disabled={isGeneratingSceneBg}
                      onClick={async () => {
                        if (!onUpdateSceneVisual) return;
                        setIsGeneratingSceneBg(true);
                        try {
                          const res = await generateSceneBackground({
                            locationName: currentVisual.locationName || currentVisual.setting || 'Cozy Scene',
                            description: currentVisual.locationDescription || '',
                            timeOfDay: currentVisual.timeOfDay || 'day',
                            seed: Math.floor(Math.random() * 1000000)
                          });
                          if (res && res.imageUrl) {
                            onUpdateSceneVisual({ customImageUrl: res.imageUrl });
                          }
                        } catch (err) {
                          console.error('Regenerate error:', err);
                        } finally {
                          setIsGeneratingSceneBg(false);
                        }
                      }}
                      className="py-1.5 px-2 rounded-xl bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-50 text-white font-bold text-[10.5px] flex items-center justify-center space-x-1 shadow-xs"
                    >
                      {isGeneratingSceneBg ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Painting...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => onUpdateSceneVisual && onUpdateSceneVisual({ customImageUrl: null })}
                      className="py-1.5 px-2 rounded-xl bg-white hover:bg-red-50 text-[#883144] hover:text-[#9a0002] border border-[#ebdcd0] font-semibold text-[10.5px] flex items-center justify-center space-x-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Revert to SVG</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[10px] text-[#78350f] leading-relaxed">
                    This scene uses the default SVG illustration. You can paint a custom AI storybook background matching this location!
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      disabled={isGeneratingSceneBg}
                      onClick={async () => {
                        if (!onUpdateSceneVisual) return;
                        setIsGeneratingSceneBg(true);
                        try {
                          const res = await generateSceneBackground({
                            locationName: currentVisual.locationName || currentVisual.setting || 'Cozy Cafe',
                            description: currentVisual.locationDescription || 'cozy atmosphere with warm lighting',
                            timeOfDay: currentVisual.timeOfDay || 'day',
                            seed: Math.floor(Math.random() * 1000000)
                          });
                          if (res && res.imageUrl) {
                            onUpdateSceneVisual({
                              customImageUrl: res.imageUrl,
                              setting: 'custom'
                            });
                          }
                        } catch (err) {
                          console.error('Generate background error:', err);
                        } finally {
                          setIsGeneratingSceneBg(false);
                        }
                      }}
                      className="py-2 px-2 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#db274d] disabled:opacity-50 text-white font-bold text-[10.5px] flex items-center justify-center space-x-1 shadow-xs"
                    >
                      {isGeneratingSceneBg ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Paint with AI</span>
                        </>
                      )}
                    </button>

                    <label className="py-2 px-2 rounded-xl bg-white hover:bg-[#fff9fa] border border-[#ebdcd0] text-[#6e0d25] font-semibold text-[10.5px] flex items-center justify-center space-x-1 cursor-pointer shadow-xs">
                      <Upload className="w-3 h-3 text-[#9a0002]" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !onUpdateSceneVisual) return;
                          try {
                            const processed = await processUploadedImage(file, 900, 0.9);
                            onUpdateSceneVisual({
                              customImageUrl: processed.url,
                              setting: 'custom',
                              locationName: file.name.replace(/\.[^/.]+$/, '')
                            });
                          } catch (err) {
                            console.error('Upload error:', err);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Setting Picker & Custom Locations */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="font-bold text-[#4a0717]">
                  Location & Setting
                </label>
                <div className="flex items-center space-x-2">
                  {onOpenStoryModal && (
                    <button
                      onClick={onOpenStoryModal}
                      className="text-[10px] font-bold text-[#9a0002] hover:underline flex items-center space-x-1"
                      title="Auto-detect scenes from story"
                    >
                      <Sparkles className="w-3 h-3 text-[#9a0002]" />
                      <span>Story AI</span>
                    </button>
                  )}
                  {onOpenCustomSceneModal && (
                    <button
                      onClick={onOpenCustomSceneModal}
                      className="text-[10px] font-bold text-[#9a0002] hover:underline flex items-center space-x-1"
                      title="Create Custom Location"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Custom Location</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Custom Locations List (if user created any) */}
              {customLocations && customLocations.length > 0 && (
                <div className="mb-2.5 space-y-1.5">
                  <span className="text-[10px] font-bold text-[#883144] block">Your Custom Locations:</span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {customLocations.map((loc) => {
                      const isSelected = currentVisual.locationName === loc.name || currentVisual.customImageUrl === loc.imageUrl;
                      return (
                        <button
                          key={loc.id || loc.name}
                          onClick={() => {
                            if (!onUpdateSceneVisual) return;
                            onUpdateSceneVisual({
                              setting: 'custom',
                              locationName: loc.name,
                              locationDescription: loc.description || '',
                              customImageUrl: loc.imageUrl || null,
                              timeOfDay: loc.timeOfDay || currentVisual.timeOfDay,
                              weather: loc.defaultWeather || currentVisual.weather
                            });
                          }}
                          className={`p-2 rounded-xl text-left border transition-all flex items-center space-x-2.5 ${isSelected
                              ? 'bg-[#fdeaea] border-[#9a0002] ring-1 ring-[#9a0002] shadow-xs'
                              : 'bg-[#faf4ec] border-[#ebdcd0] hover:bg-[#fffdf9]'
                            }`}
                        >
                          {loc.imageUrl ? (
                            <img src={loc.imageUrl} alt={loc.name} className="w-8 h-8 rounded-lg object-cover border" />
                          ) : (
                            <Sparkles className="w-5 h-5 text-[#9a0002] shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-[#6e0d25] text-xs truncate">{loc.name}</p>
                            <p className="text-[9.5px] text-[#78350f] truncate">{loc.description || 'Custom storybook location'}</p>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#9a0002] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Built-in Settings */}
              <div className="grid grid-cols-1 gap-2">
                {sceneAssets.settings.map((stg) => {
                  const isSelected =
                    (currentVisual.setting === stg.id && !currentVisual.customImageUrl) ||
                    (stg.imageUrl && currentVisual.customImageUrl === stg.imageUrl);
                  return (
                    <button
                      key={stg.id}
                      onClick={() => {
                        if (!onUpdateSceneVisual) return;
                        onUpdateSceneVisual({
                          setting: stg.id,
                          customImageUrl: stg.imageUrl || null,
                          locationName: stg.name,
                          locationDescription: stg.description,
                          weather: stg.defaultWeather || currentVisual.weather,
                          props: stg.defaultProps ? [...stg.defaultProps] : currentVisual.props
                        });
                      }}
                      className={`p-2.5 rounded-xl text-left border transition-all flex items-start space-x-3 ${isSelected
                          ? 'bg-[#fdeaea] border-[#9a0002] ring-1 ring-[#9a0002] shadow-xs'
                          : 'bg-[#faf4ec] border-[#ebdcd0] hover:bg-[#fffdf9]'
                        }`}
                    >
                      {stg.imageUrl ? (
                        <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0 bg-[#ecd8d0] shadow-2xs">
                          <img src={stg.imageUrl} alt={stg.name} className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <span className="text-2xl select-none">{stg.icon}</span>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-[#6e0d25] flex items-center justify-between">
                          <span>{stg.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#9a0002]" />}
                        </div>
                        <p className="text-[10px] text-[#78350f] mt-0.5 line-clamp-2">
                          {stg.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Weather Overlay */}
            <div>
              <label className="block font-bold text-[#4a0717] mb-2 flex items-center justify-between">
                <span>Weather & Atmosphere</span>
                <span className="text-[10px] text-[#9a0002]">Animated Particles</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {sceneAssets.weathers.map((w) => {
                  const isSelected = currentVisual.weather === w.id;
                  return (
                    <button
                      key={w.id}
                      onClick={() => onUpdateSceneVisual && onUpdateSceneVisual({ weather: w.id })}
                      className={`p-2 rounded-xl text-left border transition-all flex items-center space-x-2 ${isSelected
                          ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-xs'
                          : 'bg-[#faf4ec] text-[#4a0717] border-[#ebdcd0] hover:bg-[#fffdf9]'
                        }`}
                    >
                      <span className="text-base select-none">{w.icon}</span>
                      <div className="font-bold text-[11px] truncate">{w.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time of Day */}
            <div>
              <label className="block font-bold text-[#4a0717] mb-1.5">
                Lighting & Time of Day
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'day', label: 'Daylight' },
                  { id: 'golden_hour', label: 'Sunset' },
                  { id: 'night', label: 'Night' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSceneVisual && onUpdateSceneVisual({ timeOfDay: t.id })}
                    className={`py-1.5 px-2 rounded-lg text-center text-[11px] font-bold border transition-all ${currentVisual.timeOfDay === t.id
                        ? 'bg-[#6e0d25] text-white border-[#6e0d25]'
                        : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fffdf9]'
                      }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Characters Section */}
            {(() => {
              const filteredCharacters = allCharacters.filter((c) => {
                if (charCategoryFilter !== 'all' && c.category !== charCategoryFilter) {
                  return false;
                }
                if (charGenderFilter !== 'all' && c.gender !== charGenderFilter) {
                  return false;
                }
                return true;
              });

              return (
                <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] space-y-3">
                  <div className="flex items-center justify-between border-b border-[#ebdcd0] pb-2">
                    <div>
                      <span className="font-bold text-[#6e0d25] text-xs">Scene Characters</span>
                      <span className="text-[10px] text-[#78350f] block">60 Handcrafted illustrated models</span>
                    </div>
                    {currentChars.length < 3 && (
                      <button
                        onClick={handleAddCharacter}
                        className="px-2 py-1 rounded-lg bg-[#9a0002] text-white text-[10px] font-bold flex items-center space-x-1 hover:bg-[#7e0002] transition-colors shadow-xs"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>

                  {/* Character Slots Selector */}
                  <div className="flex items-center space-x-1.5">
                    {currentChars.map((ch, idx) => {
                      const def = allCharacters.find(c => c.id === ch.role) || {};
                      const isSelectedSlot = safeSlot === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => setSelectedCharSlot(idx)}
                          className={`flex-1 py-1.5 px-2 rounded-xl border flex items-center space-x-1.5 transition-all ${
                            isSelectedSlot
                              ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-xs'
                              : 'bg-[#fffdf9] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fdeaea]'
                          }`}
                        >
                          <img
                            src={def.image || `/characters/${ch.role}.png`}
                            alt={def.name || ch.role}
                            className="w-5 h-7 object-contain drop-shadow-xs flex-shrink-0"
                          />
                          <div className="text-left min-w-0 flex-1">
                            <div className="text-[10px] font-bold truncate leading-tight">
                              {idx === 0 ? 'Person 1' : `Person ${idx + 1}`}
                            </div>
                            <div className={`text-[8.5px] truncate ${isSelectedSlot ? 'text-pink-100' : 'text-[#78350f]'}`}>
                              {def.name || ch.role}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Character Summary & Position */}
                  <div className="bg-[#fffdf9] p-2.5 rounded-xl border border-[#ebdcd0] space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div className="w-10 h-12 rounded-lg bg-[#faf4ec] border border-[#ebdcd0] flex items-center justify-center p-0.5 overflow-hidden flex-shrink-0">
                          <img
                            src={activeCharDef?.image || `/characters/${activeChar?.role}.png`}
                            alt={activeCharDef?.name}
                            className="h-full w-auto object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[11px] font-bold text-[#6e0d25] truncate">
                            {activeCharDef?.name || activeChar?.role}
                          </h4>
                          <span className="text-[8.5px] text-[#78350f] inline-block bg-[#faf4ec] px-1.5 py-0.5 rounded border border-[#ebdcd0] mt-0.5">
                            {activeCharDef?.category} • {activeCharDef?.gender === 'girl' ? 'Girl' : 'Boy'}
                          </span>
                        </div>
                      </div>

                      {currentChars.length > 1 && (
                        <button
                          onClick={handleRemoveCharacter}
                          title="Remove this character from scene"
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Position & Stance Adjustments */}
                    <div className="pt-2 border-t border-[#f4ede4] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-semibold text-[#78350f]">Position Preset:</span>
                        <div className="flex items-center space-x-1 bg-[#faf4ec] p-0.5 rounded-lg border border-[#ebdcd0]">
                          {[
                            { id: 'left', name: 'Left' },
                            { id: 'center', name: 'Center' },
                            { id: 'right', name: 'Right' }
                          ].map((pos) => (
                            <button
                              key={pos.id}
                              onClick={() => handleUpdateCharPosition(pos.id)}
                              className={`px-2 py-0.5 rounded text-[9.5px] font-bold transition-all ${
                                activeChar?.position === pos.id
                                  ? 'bg-[#6e0d25] text-white shadow-xs'
                                  : 'text-[#6e0d25] hover:bg-[#fffdf9]'
                              }`}
                            >
                              {pos.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Horizontal Placement Slider */}
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[9px] text-[#78350f]">
                          <span>Horizontal (X):</span>
                          <span className="font-mono font-bold text-[#6e0d25]">{activeCharX}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={activeCharX}
                          onChange={(e) => handleUpdateCharPlacement({ x: Number(e.target.value) })}
                          className="w-full accent-[#9a0002] h-1 bg-[#ebdcd0] rounded cursor-pointer"
                        />
                      </div>

                      {/* Ground Elevation Slider */}
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[9px] text-[#78350f]">
                          <span>Ground Elevation (Y):</span>
                          <span className="font-mono font-bold text-[#6e0d25]">{activeCharBottom}%</span>
                        </div>
                        <input
                          type="range"
                          min="4"
                          max="45"
                          value={activeCharBottom}
                          onChange={(e) => handleUpdateCharPlacement({ bottom: Number(e.target.value) })}
                          className="w-full accent-[#9a0002] h-1 bg-[#ebdcd0] rounded cursor-pointer"
                        />
                      </div>

                      {/* Character Size & Scale */}
                      <div className="pt-1.5 border-t border-[#f4ede4] space-y-1">
                        <div className="flex items-center justify-between text-[9px]">
                          <span className="font-semibold text-[#78350f]">Character Size:</span>
                          <span className="font-mono font-bold text-[#6e0d25]">{Math.round(activeCharScale * 100)}%</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          {[
                            { label: '70%', scale: 0.7 },
                            { label: '85%', scale: 0.85 },
                            { label: '100%', scale: 1.0 },
                            { label: '120%', scale: 1.2 },
                            { label: '145%', scale: 1.45 }
                          ].map((sz) => (
                            <button
                              key={sz.label}
                              onClick={() => handleUpdateCharPlacement({ scale: sz.scale })}
                              className={`flex-1 py-0.5 rounded text-[8px] font-bold ${
                                Math.abs(activeCharScale - sz.scale) < 0.06
                                  ? 'bg-[#6e0d25] text-white'
                                  : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#ebdcd0]'
                              }`}
                            >
                              {sz.label}
                            </button>
                          ))}
                        </div>
                        <input
                          type="range"
                          min="50"
                          max="175"
                          step="5"
                          value={Math.round(activeCharScale * 100)}
                          onChange={(e) => handleUpdateCharPlacement({ scale: Number(e.target.value) / 100 })}
                          className="w-full accent-[#9a0002] h-1 bg-[#ebdcd0] rounded cursor-pointer"
                        />
                      </div>

                      {/* Facing Direction */}
                      <div className="flex items-center justify-between pt-1 border-t border-[#f4ede4]">
                        <span className="text-[9px] text-[#78350f]">Facing:</span>
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => handleUpdateCharPlacement({ flip: false })}
                            className={`px-2 py-0.5 rounded text-[8.5px] font-bold ${!activeCharFlip ? 'bg-[#6e0d25] text-white' : 'bg-[#faf4ec] text-[#6e0d25]'}`}
                          >
                            ◀ Left
                          </button>
                          <button
                            onClick={() => handleUpdateCharPlacement({ flip: true })}
                            className={`px-2 py-0.5 rounded text-[8.5px] font-bold ${activeCharFlip ? 'bg-[#6e0d25] text-white' : 'bg-[#faf4ec] text-[#6e0d25]'}`}
                          >
                            Right ▶
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Character Model Picker */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#4a0717]">
                      <span>Choose Character Model</span>
                      <span className="text-[#9a0002] font-semibold">{filteredCharacters.length} available</span>
                    </div>

                    {/* Category Filter Pills */}
                    <div className="flex items-center space-x-1 overflow-x-auto pb-1 scrollbar-none">
                      {[
                        { id: 'all', label: 'All (62)' },
                        { id: 'Casual & College', label: 'Casual (18)' },
                        { id: 'Traditional & Festive', label: 'Desi/Ethnic (24)' },
                        { id: 'Stylish & Modern', label: 'Stylish Boys (10)' },
                        { id: 'Family & Couples', label: 'Couples/Elders (5)' },
                        { id: 'Kids & Siblings', label: 'Kids & Chibi (5)' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setCharCategoryFilter(cat.id)}
                          className={`px-2 py-0.5 rounded-lg text-[8.5px] font-bold whitespace-nowrap transition-all border ${
                            charCategoryFilter === cat.id
                              ? 'bg-[#6e0d25] text-white border-[#6e0d25]'
                              : 'bg-[#fffdf9] text-[#78350f] border-[#ebdcd0] hover:bg-[#faf4ec]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Gender & Type Filter Buttons */}
                    <div className="flex items-center space-x-1 overflow-x-auto pb-0.5 scrollbar-none">
                      {[
                        { id: 'all', label: 'All Styles' },
                        { id: 'girl', label: 'Girls' },
                        { id: 'boy', label: 'Boys' },
                        { id: 'couple', label: 'Couples & Elders' },
                        { id: 'kids', label: 'Kids & Siblings' }
                      ].map((g) => (
                        <button
                          key={g.id}
                          onClick={() => setCharGenderFilter(g.id)}
                          className={`px-2 py-0.5 rounded-md text-[8.5px] font-semibold whitespace-nowrap transition-all ${
                            charGenderFilter === g.id
                              ? 'bg-[#9a0002] text-white font-bold shadow-xs'
                              : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#fffdf9]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    {/* Grid of Character Sprites */}
                    <div className="grid grid-cols-5 gap-1.5 max-h-52 overflow-y-auto p-1.5 bg-[#fffdf9] rounded-xl border border-[#ebdcd0] custom-scrollbar">
                      {filteredCharacters.map((char) => {
                        const isSelected = activeChar?.role === char.id;
                        return (
                          <button
                            key={char.id}
                            onClick={() => handleSelectCharacter(char.id)}
                            title={`${char.name} - ${char.description}`}
                            className={`group relative flex flex-col items-center p-1 rounded-lg border transition-all ${
                              isSelected
                                ? 'bg-[#fdeaea] border-[#9a0002] ring-2 ring-[#9a0002]/40 shadow-xs scale-[1.02]'
                                : 'bg-[#fffdf9] border-[#ebdcd0] hover:border-[#c81e3b] hover:bg-[#faf4ec]'
                            }`}
                          >
                            <div className="w-full h-14 flex items-center justify-center overflow-hidden">
                              <img
                                src={char.image}
                                alt={char.name}
                                className="h-full w-auto object-contain transition-transform group-hover:scale-105 drop-shadow-xs"
                                loading="lazy"
                              />
                            </div>
                            <span className="text-[7.5px] font-bold text-[#4a0717] mt-1 truncate w-full text-center group-hover:text-[#9a0002]">
                              {char.name}
                            </span>
                            {isSelected && (
                              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#9a0002]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Props Section */}
            <div>
              <label className="block font-bold text-[#4a0717] mb-2 flex items-center justify-between">
                <span>Scene Props</span>
                <span className="text-[10px] text-[#9a0002]">Toggle to add</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {sceneAssets.props.map((prp) => {
                  const hasProp = (currentVisual.props || []).includes(prp.id);
                  return (
                    <button
                      key={prp.id}
                      onClick={() => handleToggleProp(prp.id)}
                      className={`p-2 rounded-xl text-left border transition-all flex items-center justify-between ${hasProp
                          ? 'bg-[#fdeaea] border-[#9a0002] text-[#9a0002] shadow-xs'
                          : 'bg-[#faf4ec] border-[#ebdcd0] text-[#6e0d25] hover:bg-[#fffdf9]'
                        }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <span className="text-sm select-none">{prp.icon}</span>
                        <span className="font-bold text-[11px] truncate">{prp.name}</span>
                      </div>
                      {hasProp && <Check className="w-3.5 h-3.5 flex-shrink-0 text-[#9a0002]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Camera Motion */}
            <div>
              <label className="block font-bold text-[#4a0717] mb-1.5">
                Camera Cinematic Motion
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'slow_zoom_in', label: 'Slow Zoom In' },
                  { id: 'slow_pan_right', label: 'Pan Right' },
                  { id: 'slow_pan_left', label: 'Pan Left' },
                  { id: 'static', label: 'Static' }
                ].map((cam) => {
                  const isCam = (currentVisual.camera?.motion || 'slow_zoom_in') === cam.id;
                  return (
                    <button
                      key={cam.id}
                      onClick={() => onUpdateSceneVisual && onUpdateSceneVisual({ camera: { motion: cam.id } })}
                      className={`py-1.5 px-2 rounded-lg text-center text-[10px] font-bold border transition-all ${isCam
                          ? 'bg-[#6e0d25] text-white border-[#6e0d25]'
                          : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fffdf9]'
                        }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 1: ANIMATION SETTINGS ================= */}
        {activeTab === 'animation' && (
          <div className="space-y-4">
            {selectedElement ? (
              <div className="space-y-3.5 animate-fadeIn">
                <div className="p-2.5 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#9a0002]">Selected:</span>{' '}
                    <span className="capitalize text-[#4a0717] font-semibold text-xs">
                      {selectedElement.type} ({selectedElement.content?.substring?.(0, 15) || 'Item'})
                    </span>
                  </div>
                  <button
                    onClick={() => onUpdateElement(selectedElement.id, { x: 50, y: 50 })}
                    className="text-[10px] font-bold text-[#6e0d25] hover:text-[#9a0002] bg-[#fffdf9] px-2 py-0.5 rounded-full border border-[#ebdcd0]"
                    title="Center element on scene"
                  >
                    Center
                  </button>
                </div>

                {/* Element Size & Placement Control Card */}
                <div className="p-3 bg-[#fffdf9] rounded-2xl border-2 border-[#f8c8ce] shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#ebdcd0]">
                    <span className="text-xs font-bold text-[#9a0002] flex items-center space-x-1.5">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Adjust Size & Placement</span>
                    </span>
                    <span className="text-[10px] text-[#883144] font-medium">Drag box or use controls</span>
                  </div>

                  {/* If Text */}
                  {selectedElement.type === 'text' && (
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between items-center text-xs font-bold text-[#4a0717] mb-1">
                          <span>Text Font Size:</span>
                          <span className="font-mono text-[#9a0002] font-bold text-sm">
                            {selectedElement.fontSize || 18}px
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() =>
                              onUpdateElement(selectedElement.id, {
                                fontSize: Math.max(12, (selectedElement.fontSize || 18) - 2)
                              })
                            }
                            className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                          >
                            -
                          </button>
                          <input
                            type="range"
                            min="12"
                            max="64"
                            value={selectedElement.fontSize || 18}
                            onChange={(e) =>
                              onUpdateElement(selectedElement.id, { fontSize: parseInt(e.target.value) })
                            }
                            className="flex-1 accent-[#9a0002]"
                          />
                          <button
                            onClick={() =>
                              onUpdateElement(selectedElement.id, {
                                fontSize: Math.min(64, (selectedElement.fontSize || 18) + 2)
                              })
                            }
                            className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Text Box Width */}
                      <div>
                        <div className="flex justify-between items-center text-xs font-bold text-[#4a0717] mb-1">
                          <span>Box Width:</span>
                          <span className="font-mono text-[#6e0d25]">
                            {selectedElement.width || 280}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min="100"
                          max="400"
                          value={selectedElement.width || 280}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, { width: parseInt(e.target.value) })
                          }
                          className="w-full accent-[#9a0002]"
                        />
                      </div>
                    </div>
                  )}

                  {/* If Image */}
                  {selectedElement.type === 'image' && (
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between items-center text-xs font-bold text-[#4a0717] mb-1">
                          <span>Photo Size / Scale:</span>
                          <span className="font-mono text-[#9a0002] font-bold text-sm">
                            {selectedElement.width || 220}px
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              const curW = selectedElement.width || 220;
                              const curH = selectedElement.height || 220;
                              const newW = Math.max(80, curW - 20);
                              const newH = Math.max(80, Math.round(curH * (newW / curW)));
                              onUpdateElement(selectedElement.id, { width: newW, height: newH });
                            }}
                            className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                          >
                            -
                          </button>
                          <input
                            type="range"
                            min="80"
                            max="400"
                            value={selectedElement.width || 220}
                            onChange={(e) => {
                              const newW = parseInt(e.target.value);
                              const curW = selectedElement.width || 220;
                              const curH = selectedElement.height || 220;
                              const newH = Math.round(curH * (newW / curW));
                              onUpdateElement(selectedElement.id, { width: newW, height: newH });
                            }}
                            className="flex-1 accent-[#9a0002]"
                          />
                          <button
                            onClick={() => {
                              const curW = selectedElement.width || 220;
                              const curH = selectedElement.height || 220;
                              const newW = Math.min(420, curW + 20);
                              const newH = Math.min(420, Math.round(curH * (newW / curW)));
                              onUpdateElement(selectedElement.id, { width: newW, height: newH });
                            }}
                            className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Photo Caption Note */}
                      <div>
                        <label className="block text-[11px] font-bold text-[#4a0717] mb-1">
                          Photo Caption Note:
                        </label>
                        <input
                          type="text"
                          value={selectedElement.caption || ''}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, { caption: e.target.value })
                          }
                          placeholder="e.g. Sweet Memory"
                          className="w-full px-2.5 py-1.5 rounded-xl text-xs bg-[#faf4ec] border border-[#ebdcd0] text-[#3b0914] focus:outline-none focus:border-[#9a0002] font-handwritten"
                        />
                      </div>
                    </div>
                  )}

                  {/* If Sticker */}
                  {selectedElement.type === 'sticker' && (
                    <div>
                      <div className="flex justify-between items-center text-xs font-bold text-[#4a0717] mb-1">
                        <span>Sticker Size:</span>
                        <span className="font-mono text-[#9a0002] font-bold text-sm">
                          {selectedElement.fontSize || 48}px
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() =>
                            onUpdateElement(selectedElement.id, {
                              fontSize: Math.max(20, (selectedElement.fontSize || 48) - 6),
                              width: Math.max(26, (selectedElement.fontSize || 48) - 6) * 1.3,
                              height: Math.max(26, (selectedElement.fontSize || 48) - 6) * 1.3
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                        >
                          -
                        </button>
                        <input
                          type="range"
                          min="20"
                          max="140"
                          value={selectedElement.fontSize || 48}
                          onChange={(e) => {
                            const newSz = parseInt(e.target.value);
                            onUpdateElement(selectedElement.id, { fontSize: newSz, width: newSz * 1.3, height: newSz * 1.3 });
                          }}
                          className="flex-1 accent-[#9a0002]"
                        />
                        <button
                          onClick={() =>
                            onUpdateElement(selectedElement.id, {
                              fontSize: Math.min(140, (selectedElement.fontSize || 48) + 6),
                              width: Math.min(140, (selectedElement.fontSize || 48) + 6) * 1.3,
                              height: Math.min(140, (selectedElement.fontSize || 48) + 6) * 1.3
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center active:scale-95"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Position Horizontal & Vertical Placement Sliders */}
                  <div className="pt-2 border-t border-[#ebdcd0] space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#6e0d25] mb-0.5">
                          <span>Position X</span>
                          <span className="font-mono">{selectedElement.x || 50}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={selectedElement.x || 50}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, { x: parseInt(e.target.value) })
                          }
                          className="w-full accent-[#9a0002] h-1.5"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#6e0d25] mb-0.5">
                          <span>Position Y</span>
                          <span className="font-mono">{selectedElement.y || 50}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={selectedElement.y || 50}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, { y: parseInt(e.target.value) })
                          }
                          className="w-full accent-[#9a0002] h-1.5"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Animation Type Grid */}
                <div>
                  <label className="block font-bold text-[#4a0717] mb-2">
                    Entrance & Story Animation
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {ELEMENT_ANIMATIONS.map((anim) => {
                      const isSelected = currentAnim.name === anim.id;
                      return (
                        <button
                          key={anim.id}
                          onClick={() =>
                            onUpdateElement(selectedElement.id, {
                              animation: {
                                ...currentAnim,
                                name: anim.id
                              }
                            })
                          }
                          className={`p-2 rounded-xl text-left border transition-all ${isSelected
                              ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-sm'
                              : 'bg-[#faf4ec] text-[#4a0717] border-[#ebdcd0] hover:bg-[#fffdf9]'
                            }`}
                        >
                          <div className="font-bold text-xs">{anim.label}</div>
                          <div className="text-[10px] opacity-75 mt-0.5 line-clamp-1">
                            {anim.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Delay Slider */}
                <div className="p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] space-y-1">
                  <div className="flex justify-between font-bold text-[#4a0717]">
                    <span>Entrance Delay</span>
                    <span>{(currentAnim.delay || 0).toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="0.1"
                    value={currentAnim.delay || 0}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        animation: {
                          ...currentAnim,
                          delay: parseFloat(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-[#9a0002]"
                  />
                  <p className="text-[10px] text-[#883144]">
                    Wait before this element appears on the scene.
                  </p>
                </div>

                {/* Duration Slider */}
                <div className="p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] space-y-1">
                  <div className="flex justify-between font-bold text-[#4a0717]">
                    <span>Animation Duration</span>
                    <span>{(currentAnim.duration || 1.0).toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="4"
                    step="0.1"
                    value={currentAnim.duration || 1.0}
                    onChange={(e) =>
                      onUpdateElement(selectedElement.id, {
                        animation: {
                          ...currentAnim,
                          duration: parseFloat(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-[#9a0002]"
                  />
                </div>

                {/* Continuous Loop Toggle */}
                <div className="flex items-center justify-between p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0]">
                  <div>
                    <span className="font-bold text-[#4a0717] block">Continuous Loop</span>
                    <span className="text-[10px] text-[#883144]">
                      Keep swaying / floating / sparkling throughout the scene
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      onUpdateElement(selectedElement.id, {
                        animation: {
                          ...currentAnim,
                          loop: !currentAnim.loop
                        }
                      })
                    }
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${currentAnim.loop ? 'bg-[#9a0002]' : 'bg-[#ebdcd0]'
                      }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${currentAnim.loop ? 'translate-x-5' : 'translate-x-0'
                        }`}
                    />
                  </button>
                </div>

                {/* Font Styling & Text Content if Text Element */}
                {selectedElement.type === 'text' && (
                  <div className="p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] space-y-3">
                    {/* Live Text Content Editor */}
                    <div>
                      <label className="font-bold text-[#4a0717] block mb-1">Edit Text Content</label>
                      <textarea
                        rows={2}
                        value={selectedElement.content !== undefined ? selectedElement.content : ''}
                        onChange={(e) => onUpdateElement(selectedElement.id, { content: e.target.value })}
                        placeholder="Write your sweet words..."
                        className="w-full p-2 bg-[#fffdf9] border border-[#ebdcd0] rounded-xl text-xs text-[#4a0717] focus:outline-none focus:border-[#9a0002] resize-none"
                      />
                    </div>

                    {/* Cute Fonts Collection (15 Types) */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                        <span>Cute Fonts (15 Styles)</span>
                        <span className="text-[#883144] text-[9.5px]">Tap to change</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-1 bg-[#fffdf9] rounded-xl border border-[#ebdcd0] custom-scrollbar">
                        {FONTS.map((f) => {
                          const isFontSelected = resolveFontFamily(selectedElement.fontFamily) === f.family;
                          return (
                            <button
                              key={f.id}
                              onClick={() => onUpdateElement(selectedElement.id, { fontFamily: f.family })}
                              className={`p-1.5 rounded-lg border text-left transition-all ${
                                isFontSelected
                                  ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-xs ring-1 ring-[#9a0002]'
                                  : 'bg-[#faf4ec] text-[#4a0717] border-[#ebdcd0] hover:border-[#f8c8ce]'
                              }`}
                            >
                              <span className="block text-[14px] leading-tight truncate" style={{ fontFamily: f.family }}>
                                {f.name}
                              </span>
                              <span className={`block text-[9.5px] truncate ${isFontSelected ? 'text-white/80' : 'text-[#883144]'}`}>
                                {f.style || f.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Font Size Steppers & Slider */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                        <span>Font Size</span>
                        <span className="text-[#9a0002] font-mono font-bold">{selectedElement.fontSize || 22}px</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            const newSz = Math.max(12, (selectedElement.fontSize || 22) - 2);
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
                          max="64"
                          value={selectedElement.fontSize || 22}
                          onChange={(e) =>
                            onUpdateElement(selectedElement.id, { fontSize: parseInt(e.target.value) })
                          }
                          className="flex-1 accent-[#9a0002]"
                        />
                        <button
                          onClick={() => {
                            const newSz = Math.min(64, (selectedElement.fontSize || 22) + 2);
                            onUpdateElement(selectedElement.id, { fontSize: newSz });
                          }}
                          className="w-7 h-7 rounded-lg bg-[#fffdf9] border border-[#ebdcd0] font-bold text-[#9a0002] flex items-center justify-center hover:bg-[#fdeaea] active:scale-95"
                          title="Larger text"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Placement / Position Quick Controls */}
                    <div className="pt-1 border-t border-[#ebdcd0]/60">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#4a0717] mb-1">
                        <span className="flex items-center space-x-1">
                          <Move className="w-3 h-3 text-[#9a0002]" />
                          <span>Placement Position</span>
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
            ) : (
              <div className="p-6 text-center bg-[#faf4ec] rounded-2xl border border-dashed border-[#ebdcd0] text-[#883144]">
                <p className="font-bold mb-1">No Element Selected</p>
                <p className="text-[11px]">
                  Click any text line or sticker on the canvas to configure its typewriter effect,
                  delays, and loops.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: TEXT PRESETS ================= */}
        {activeTab === 'text' && (
          <div className="space-y-3">
            <h4 className="font-bold text-[#4a0717]">Add Story Text Lines</h4>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() =>
                  onAddElement({
                    type: 'text',
                    content: 'Chapter Title',
                    fontFamily: "'Fraunces', serif",
                    fontSize: 26,
                    color: '#6e0d25',
                    x: 50,
                    y: 25,
                    width: 320,
                    height: 45,
                    animation: { name: 'fadeIn', delay: 0.2, duration: 0.8, loop: false }
                  })
                }
                className="p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-[#4a0717] font-serif">Story Title Heading</div>
                  <div className="text-[10px] text-[#883144]">Vintage Serif font with smooth fade</div>
                </div>
                <Plus className="w-4 h-4 text-[#9a0002]" />
              </button>

              <button
                onClick={() =>
                  onAddElement({
                    type: 'text',
                    content: 'The day we met, everything felt like a sweet movie...',
                    fontFamily: "'Caveat', cursive",
                    fontSize: 24,
                    color: '#4a0717',
                    x: 50,
                    y: 45,
                    width: 330,
                    height: 90,
                    animation: { name: 'typewriter', delay: 0.5, duration: 2.2, loop: false }
                  })
                }
                className="p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-[#4a0717] font-handwritten text-sm">
                    Handwritten Story Paragraph
                  </div>
                  <div className="text-[10px] text-[#883144]">Typewriter character-by-character reveal</div>
                </div>
                <Plus className="w-4 h-4 text-[#9a0002]" />
              </button>

              <button
                onClick={() =>
                  onAddElement({
                    type: 'text',
                    content: 'Forever & Always Yours',
                    fontFamily: "'Great Vibes', cursive",
                    fontSize: 28,
                    color: '#9a0002',
                    x: 50,
                    y: 65,
                    width: 300,
                    height: 50,
                    animation: { name: 'popIn', delay: 1.0, duration: 0.8, loop: false }
                  })
                }
                className="p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-left transition-all flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-[#9a0002] font-script text-sm">
                    Romantic Love Sign-off
                  </div>
                  <div className="text-[10px] text-[#883144]">Calligraphic script with cherry pop</div>
                </div>
                <Plus className="w-4 h-4 text-[#9a0002]" />
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: STICKERS ================= */}
        {activeTab === 'stickers' && (
          <div className="space-y-3">
            <h4 className="font-bold text-[#4a0717]">Cherry & Romantic Stickers</h4>
            <div className="grid grid-cols-4 gap-2">
              {STICKER_COLLECTION.map((stk) => (
                <button
                  key={stk.id}
                  onClick={() =>
                    onAddElement({
                      type: 'sticker',
                      content: stk.emoji,
                      fontSize: 48,
                      width: 60,
                      height: 60,
                      x: Math.floor(Math.random() * 40 + 30),
                      y: Math.floor(Math.random() * 30 + 45),
                      animation: { name: 'popIn', delay: 0.4, duration: 0.6, loop: false }
                    })
                  }
                  className="p-3 rounded-2xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 group shadow-xs"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">
                    {stk.emoji}
                  </span>
                  <span className="text-[9px] text-[#883144] truncate mt-1 max-w-[60px]">
                    {stk.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 4: PHOTOS & MEDIA ================= */}
        {activeTab === 'media' && (
          <div className="space-y-3">
            <h4 className="font-bold text-[#4a0717]">Polaroids & Photos</h4>
            <label className="flex flex-col items-center justify-center p-5 rounded-2xl bg-[#faf4ec] border-2 border-dashed border-[#f8c8ce] hover:bg-[#fdeaea] cursor-pointer transition-all">
              <Upload className="w-5 h-5 text-[#9a0002] mb-1" />
              <span className="font-bold text-[#4a0717] text-xs">
                {isUploading ? 'Processing Photo...' : 'Upload Polaroid Photo'}
              </span>
              <span className="text-[10px] text-[#883144]">PNG, JPG, WebP</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>

            {uploadedAssets.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="font-bold text-[#4a0717] text-xs">Recent Assets</span>
                <div className="grid grid-cols-3 gap-2">
                  {uploadedAssets.slice(0, 6).map((asset) => (
                    <img
                      key={asset.id}
                      src={asset.url}
                      alt="Thumbnail"
                      onClick={() =>
                        onAddElement({
                          type: 'image',
                          content: asset.url,
                          x: 50,
                          y: 50,
                          width: 200,
                          height: 200,
                          animation: { name: 'fadeIn', delay: 0.3, duration: 0.8, loop: false }
                        })
                      }
                      className="w-full h-16 object-cover rounded-xl border border-[#ebdcd0] cursor-pointer hover:border-[#9a0002] transition-all"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 5: ENVELOPE & OPEN WHEN SETTINGS ================= */}
        {activeTab === 'envelope' && (
          <div className="space-y-3.5">
            <div>
              <h4 className="font-bold text-[#4a0717] mb-1.5">"Open When..." Prompt</h4>
              <p className="text-[10px] text-[#883144] mb-2">
                Give your animated letter an emotional moment or mood to open.
              </p>
              <div className="space-y-1.5">
                {OPEN_WHEN_PRESETS.map((preset) => {
                  const isSelected =
                    letterData.envelopeStyle?.openWhenTag === preset.label;
                  return (
                    <button
                      key={preset.id}
                      onClick={() =>
                        onChangeLetterData({
                          envelopeStyle: {
                            ...letterData.envelopeStyle,
                            openWhenTag: preset.label
                          }
                        })
                      }
                      className={`w-full p-2 rounded-xl text-left border flex items-center justify-between transition-all ${isSelected
                          ? 'bg-[#9a0002] text-white border-[#9a0002] font-bold shadow-xs'
                          : 'bg-[#faf4ec] text-[#4a0717] border-[#ebdcd0] hover:bg-[#fffdf9]'
                        }`}
                    >
                      <div className="flex items-center space-x-2">
                        {preset.icon && <span>{preset.icon}</span>}
                        <span>{preset.label}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wax Seal Style */}
            <div className="pt-2 border-t border-[#ebdcd0]">
              <h4 className="font-bold text-[#4a0717] mb-2">Wax Seal & Envelope Stamp</h4>
              <div className="grid grid-cols-2 gap-2">
                {ENVELOPE_STYLES.map((style) => {
                  const isSelected =
                    letterData.envelopeStyle?.id === style.id;
                  return (
                    <button
                      key={style.id}
                      onClick={() =>
                        onChangeLetterData({
                          envelopeStyle: {
                            ...letterData.envelopeStyle,
                            id: style.id,
                            waxColor: style.waxColor,
                            sealEmoji: style.sealEmoji,
                            stamp: style.stamp
                          }
                        })
                      }
                      className={`p-2.5 rounded-xl text-left border transition-all ${isSelected
                          ? 'bg-[#fdeaea] border-[#9a0002] text-[#9a0002] font-bold'
                          : 'bg-[#faf4ec] text-[#4a0717] border-[#ebdcd0]'
                        }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        {style.sealEmoji ? (
                          <span className="text-base">{style.sealEmoji}</span>
                        ) : (
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-serif text-white font-bold"
                            style={{ backgroundColor: style.waxColor }}
                          >
                            K
                          </span>
                        )}
                        <span className="text-xs">{style.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Music Cue */}
            <div className="pt-2 border-t border-[#ebdcd0]">
              <h4 className="font-bold text-[#4a0717] mb-2">Background Music Track</h4>
              <select
                value={letterData.musicTrack || 'romantic'}
                onChange={(e) => onChangeLetterData({ musicTrack: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] focus:outline-none focus:border-[#9a0002]"
              >
                <option value="romantic">Romantic Serenade (Piano)</option>
                <option value="birthday">Sweet Birthday Jingle</option>
                <option value="celebration">Celebration Fanfare</option>
                <option value="serenade">Calm Celestial Harmony</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
