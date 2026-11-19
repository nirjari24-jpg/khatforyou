import React, { useState } from 'react';
import { X, Sparkles, Wand2, Upload, RefreshCw, Image as ImageIcon, Check, Loader2, Compass, Sun, Moon, Sunset, CloudRain, Snowflake, Flower2, Trash2, Palette } from 'lucide-react';
import { generateSceneBackground, processUploadedImage } from '../../services/imageService';
import { soundEngine } from '../../services/audioSynth';
import { createDefaultScene } from '../../types/animatedLetter';

export const CustomSceneModal = ({
  isOpen,
  onClose,
  onCreateScene,
  onSaveCustomLocation
}) => {
  const [locationName, setLocationName] = useState('');
  const [description, setDescription] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('golden_hour');
  const [weather, setWeather] = useState('sunset_glow');
  const [referenceImage, setReferenceImage] = useState(null);
  const [useUploadedDirectly, setUseUploadedDirectly] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState('');
  const [sceneText, setSceneText] = useState('Every step with you leads to a place I want to stay forever.');
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  const quickInspirations = [
    { name: 'Rainy Corner Bakery', desc: 'Warm glowing windows, freshly baked croissants on wooden counter, rain streaks on glass', tod: 'day', w: 'rain' },
    { name: 'Moonlit Parisian Balcony', desc: 'Wrought iron railing with fairy lights, distant illuminated monuments, quiet starry sky', tod: 'night', w: 'none' },
    { name: 'Autumn Kyoto Garden', desc: 'Red maple leaves floating over a koi pond, rustic stone lanterns, wooden pagoda', tod: 'golden_hour', w: 'petals' },
    { name: 'Seaside Sunset Lighthouse', desc: 'Gentle waves rolling over sandy beach, pink and amber twilight sky, warm lighthouse beacon', tod: 'golden_hour', w: 'sunset_glow' },
    { name: 'Snowy Mountain Lodge', desc: 'Snow blanketed pine trees, stone fireplace smoke rising into crisp winter air', tod: 'day', w: 'snow' },
    { name: 'Vintage Stained Glass Library', desc: 'Floor to ceiling wooden bookshelves, brass desk lamps, dust motes dancing in warm sunbeam', tod: 'day', w: 'none' }
  ];

  const handleSelectInspiration = (insp) => {
    soundEngine.playPop();
    setLocationName(insp.name);
    setDescription(insp.desc);
    setTimeOfDay(insp.tod);
    setWeather(insp.w);
    setGeneratedImage(null);
  };

  const handleUploadReference = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    soundEngine.playPop();
    try {
      const processed = await processUploadedImage(file, 900, 0.9);
      setReferenceImage(processed.url);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg('Could not process uploaded image: ' + err.message);
    }
  };

  const handleGenerateBackground = async () => {
    if (!locationName.trim()) {
      setErrorMsg('Please give your location a name first.');
      return;
    }

    soundEngine.playPop();
    setIsGenerating(true);
    setErrorMsg(null);
    setGenStatus('Synthesizing storybook environment...');

    try {
      const res = await generateSceneBackground({
        locationName,
        description,
        timeOfDay,
        referenceImage,
        seed: Math.floor(Math.random() * 1000000)
      });

      if (res && res.imageUrl) {
        setGeneratedImage(res.imageUrl);
        soundEngine.playPop();
      } else {
        throw new Error('Image generation did not return a valid result');
      }
    } catch (err) {
      console.error('Custom background generation error:', err);
      setErrorMsg('Generation encountered an issue. Please try again or use your uploaded photo.');
    } finally {
      setIsGenerating(false);
      setGenStatus('');
    }
  };

  const handleCreateAndAdd = () => {
    if (!locationName.trim()) {
      setErrorMsg('Please name your location before adding.');
      return;
    }

    soundEngine.playPop();
    const finalBgImage = useUploadedDirectly && referenceImage
      ? referenceImage
      : generatedImage || referenceImage || null;

    // Build the visual config for this custom scene
    const visualConfig = {
      setting: 'custom',
      locationName: locationName.trim(),
      locationDescription: description.trim(),
      customImageUrl: finalBgImage,
      timeOfDay,
      weather,
      props: ['steam'],
      characters: [
        { role: 'casual_01', position: 'left', x: 26, bottom: 14, scale: 1, flip: false },
        { role: 'casual_04', position: 'right', x: 66, bottom: 14, scale: 1, flip: true }
      ]
    };

    // Save as reusable custom location
    if (onSaveCustomLocation) {
      onSaveCustomLocation({
        id: 'loc_' + Date.now(),
        name: locationName.trim(),
        description: description.trim(),
        imageUrl: finalBgImage,
        timeOfDay,
        defaultWeather: weather
      });
    }

    // Create the actual new scene
    const newScene = createDefaultScene(1, locationName.trim(), visualConfig);

    // Update the narration text element if provided
    if (sceneText && newScene.elements) {
      const txtEl = newScene.elements.find((e) => e.type === 'text');
      if (txtEl) {
        txtEl.content = sceneText;
      }
    }

    onCreateScene(newScene);
    onClose();
  };

  const activeImagePreview = useUploadedDirectly && referenceImage
    ? referenceImage
    : generatedImage || referenceImage;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none">
      <div className="w-full max-w-3xl cream-card p-6 sm:p-7 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp my-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-5">
          <div className="w-10 h-10 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center text-xl shadow-xs">
            <Compass className="w-5 h-5 text-[#9a0002]" />
          </div>
          <div>
            <h3 className="text-xl font-bold font-display text-[#4a0717] flex items-center space-x-2">
              <span>Create Custom Location Scene</span>
              <span className="text-[10px] font-sans font-bold bg-[#9a0002] text-white px-2 py-0.5 rounded-full">
                AI Powered
              </span>
            </h3>
            <p className="text-xs text-[#883144]">
              Imagine any place in the world — generate or upload an atmospheric storybook background.
            </p>
          </div>
        </div>

        {/* Inspiration Pills */}
        <div className="mb-4">
          <span className="text-[10px] font-bold text-[#883144] uppercase tracking-wider block mb-1.5">
            Quick Inspirations:
          </span>
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
            {quickInspirations.map((insp, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectInspiration(insp)}
                className="px-2.5 py-1 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] font-semibold text-[11px] whitespace-nowrap transition-colors"
              >
                {insp.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Column: Form Controls (7 cols) */}
          <div className="md:col-span-7 space-y-3.5">
            {/* Location Name */}
            <div>
              <label className="block text-xs font-bold text-[#4a0717] mb-1">
                Location Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g. Moonlit Venetian Gondola Canal"
                className="w-full px-3 py-2 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl text-xs text-[#3b0914] font-medium focus:outline-none focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002]"
              />
            </div>

            {/* Atmosphere & Description */}
            <div>
              <label className="block text-xs font-bold text-[#4a0717] mb-1">
                Visual Description & Atmosphere
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe lighting, colors, scenery details (e.g. warm lanterns on weathered stone walls, quiet ripples on water)..."
                className="w-full p-2.5 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl text-xs text-[#3b0914] focus:outline-none focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] resize-none"
              />
            </div>

            {/* Time of Day & Weather Pickers */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#4a0717] mb-1">
                  Time of Day
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'day', label: 'Day', icon: Sun },
                    { id: 'golden_hour', label: 'Sunset', icon: Sunset },
                    { id: 'night', label: 'Night', icon: Moon }
                  ].map((tod) => {
                    const Icon = tod.icon;
                    const isSelected = timeOfDay === tod.id;
                    return (
                      <button
                        key={tod.id}
                        type="button"
                        onClick={() => setTimeOfDay(tod.id)}
                        className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold flex flex-col items-center space-y-0.5 transition-all ${
                          isSelected
                            ? 'bg-[#9a0002] text-white border-[#9a0002]'
                            : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#fff9fa]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tod.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4a0717] mb-1">
                  Weather Overlay
                </label>
                <select
                  value={weather}
                  onChange={(e) => setWeather(e.target.value)}
                  className="w-full px-2 py-2 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl text-xs text-[#3b0914] font-medium focus:outline-none focus:border-[#9a0002]"
                >
                  <option value="none">Clear Sky</option>
                  <option value="rain">Gentle Rain</option>
                  <option value="petals">Falling Petals</option>
                  <option value="snow">Soft Snow</option>
                  <option value="sunset_glow">Sunset Glow</option>
                </select>
              </div>
            </div>

            {/* Reference Image Upload */}
            <div>
              <label className="block text-[11px] font-bold text-[#4a0717] mb-1 flex items-center justify-between">
                <span>Reference Image (Optional)</span>
                {referenceImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setReferenceImage(null);
                      setUseUploadedDirectly(false);
                    }}
                    className="text-[10px] text-red-600 hover:underline flex items-center space-x-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </label>

              {!referenceImage ? (
                <label className="border-2 border-dashed border-[#ebdcd0] hover:border-[#f8c8ce] bg-[#faf4ec] hover:bg-[#fff9fa] rounded-xl p-2.5 flex items-center justify-center space-x-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-[#883144]" />
                  <span className="text-xs text-[#6e0d25] font-semibold">
                    Upload reference photo or location sketch
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadReference}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center space-x-2 p-2 rounded-xl bg-[#faf4ec] border border-[#ebdcd0]">
                  <img
                    src={referenceImage}
                    alt="Reference"
                    className="w-12 h-12 rounded-lg object-cover border"
                  />
                  <div className="flex-1 min-w-0">
                    <label className="flex items-center space-x-1.5 cursor-pointer text-[11px] font-bold text-[#4a0717]">
                      <input
                        type="checkbox"
                        checked={useUploadedDirectly}
                        onChange={(e) => setUseUploadedDirectly(e.target.checked)}
                        className="rounded text-[#9a0002] focus:ring-[#9a0002]"
                      />
                      <span>Use this photo directly as background</span>
                    </label>
                    <p className="text-[10px] text-[#883144] mt-0.5">
                      {useUploadedDirectly
                        ? 'Will use your uploaded photo without AI generation.'
                        : 'Will be used as inspiration for the AI painter.'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Scene Narration */}
            <div>
              <label className="block text-xs font-bold text-[#4a0717] mb-1">
                Scene Story Narration:
              </label>
              <input
                type="text"
                value={sceneText}
                onChange={(e) => setSceneText(e.target.value)}
                placeholder="A sweet memory or message for this scene..."
                className="w-full px-3 py-2 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl text-xs text-[#3b0914] font-serif focus:outline-none focus:border-[#9a0002]"
              />
            </div>
          </div>

          {/* Right Column: Background Preview & AI Generator (5 cols) */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-3 bg-[#faf4ec]/60 p-3.5 rounded-2xl border border-[#ebdcd0]">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#4a0717] flex items-center space-x-1">
                  <ImageIcon className="w-3.5 h-3.5 text-[#9a0002]" />
                  <span>Background Preview</span>
                </span>
                {activeImagePreview && (
                  <span className="text-[10px] text-[#9a0002] font-semibold bg-[#fdeaea] px-2 py-0.5 rounded-full">
                    {useUploadedDirectly ? 'Uploaded Photo' : 'AI Generated Art'}
                  </span>
                )}
              </div>

              {/* Background Canvas Preview Box */}
              <div className="aspect-[3/4] w-full rounded-xl border border-[#ebdcd0] bg-[#1f0b18] relative overflow-hidden flex items-center justify-center shadow-inner group">
                {activeImagePreview ? (
                  <>
                    <img
                      src={activeImagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />
                    {/* Atmospheric tint overlay preview */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: timeOfDay === 'night'
                          ? 'rgba(15, 6, 23, 0.4)'
                          : timeOfDay === 'golden_hour'
                          ? 'rgba(251, 191, 36, 0.15)'
                          : 'rgba(255, 253, 249, 0.05)'
                      }}
                    />
                    <div className="absolute bottom-2 left-2 right-2 p-2 rounded-lg bg-black/60 backdrop-blur-xs text-white text-[10px]">
                      <p className="font-bold truncate">{locationName || 'Custom Scene'}</p>
                      <p className="opacity-80 text-[9px] line-clamp-1">{description || 'Cozy atmosphere'}</p>
                    </div>
                  </>
                ) : (
                  <div className="p-4 text-center space-y-2">
                    <div className="w-12 h-12 rounded-full bg-[#fdeaea] text-[#9a0002] flex items-center justify-center mx-auto shadow-inner">
                      <Palette className="w-6 h-6 text-[#9a0002]" />
                    </div>
                    <p className="text-xs font-bold text-[#ebdcd0]">
                      No Background Art Yet
                    </p>
                    <p className="text-[10px] text-[#d5c0b6] max-w-[180px] mx-auto leading-relaxed">
                      Click below to generate a storybook illustration for your location!
                    </p>
                  </div>
                )}

                {/* Loading overlay during generation */}
                {isGenerating && (
                  <div className="absolute inset-0 bg-[#3b0914]/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center text-white space-y-2.5 animate-fadeIn">
                    <Loader2 className="w-8 h-8 text-[#f8c8ce] animate-spin" />
                    <div>
                      <p className="text-xs font-bold text-[#fed7aa]">Painting Background Art...</p>
                      <p className="text-[10px] text-[#f8c8ce] opacity-90 mt-0.5">
                        {genStatus || 'Balancing watercolor textures...'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Generation Actions */}
            <div className="space-y-2 pt-1">
              {!useUploadedDirectly && (
                <button
                  type="button"
                  disabled={isGenerating || !locationName.trim()}
                  onClick={handleGenerateBackground}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#db274d] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-[#9a0002]/20 transition-all active:scale-98"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating Art...</span>
                    </>
                  ) : generatedImage ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Regenerate Background</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate Matching Background</span>
                    </>
                  )}
                </button>
              )}

              {errorMsg && (
                <p className="text-[10px] text-red-600 bg-red-50 p-2 rounded-lg border border-red-200">
                  {errorMsg}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="flex items-center justify-end space-x-2 pt-4 mt-4 border-t border-[#ebdcd0]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-bold text-[#6e0d25] hover:bg-[#faf4ec]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleCreateAndAdd}
            disabled={!locationName.trim()}
            className="flex items-center space-x-1.5 px-6 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
          >
            <Check className="w-4 h-4" />
            <span>Create & Add Scene to Story →</span>
          </button>
        </div>
      </div>
    </div>
  );
};
