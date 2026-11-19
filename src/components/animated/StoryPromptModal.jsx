import React, { useState } from 'react';
import { X, Sparkles, Wand2, Film, Check, ArrowRight, Loader2, Plus, Trash2, ArrowUp, ArrowDown, RefreshCw, Upload, Image as ImageIcon, MapPin, Compass, Clock, Cloud, Palette } from 'lucide-react';
import { soundEngine } from '../../services/audioSynth';
import { generateSceneBackground, processUploadedImage } from '../../services/imageService';
import { generateStoryScenes } from '../../services/aiStoryService';
import { createDefaultScene } from '../../types/animatedLetter';

export const StoryPromptModal = ({
  isOpen,
  onClose,
  onApplyScenes,
  recipientName = 'Sarah'
}) => {
  const [storyText, setStoryText] = useState(
    `We met on a rainy Tuesday at the little corner bakery. You ordered a cherry tart and laughed when the powdered sugar got on your nose.\n\nWe walked across the old stone bridge sharing memories of our childhoods and talking about everything under the sun.\n\nLooking up at the stars from the rooftop at midnight, you held my hand and said you never wanted this feeling to end. I love you so much.`
  );
  const [mood, setMood] = useState('romantic');
  const [isLoading, setIsLoading] = useState(false);
  const [previewScenes, setPreviewScenes] = useState(null);
  const [generatingBgIndex, setGeneratingBgIndex] = useState(null);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  // 1. Analyze story and extract distinct locations in narrative order
  const handleGenerateTimeline = async () => {
    if (!storyText.trim()) return;

    soundEngine.playPop();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const scenes = await generateStoryScenes({
        story: storyText,
        mood: mood,
        recipientName: recipientName
      });

      if (scenes && scenes.length > 0) {
        setPreviewScenes(scenes);
      } else {
        throw new Error('No scenes generated');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not auto-generate scenes. Please check the text and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Generate background for an individual scene
  const handleGenerateBackgroundForScene = async (idx) => {
    if (!previewScenes || !previewScenes[idx]) return;

    soundEngine.playPop();
    setGeneratingBgIndex(idx);
    const targetScene = previewScenes[idx];
    const locName = targetScene.visual?.locationName || targetScene.title || 'Cozy Scene';
    const locDesc = targetScene.visual?.locationDescription || '';
    const tod = targetScene.visual?.timeOfDay || 'day';

    try {
      const result = await generateSceneBackground({
        locationName: locName,
        description: locDesc,
        mood: mood,
        timeOfDay: tod,
        seed: Math.floor(Math.random() * 1000000)
      });

      if (result && result.imageUrl) {
        const updated = [...previewScenes];
        updated[idx] = {
          ...updated[idx],
          visual: {
            ...(updated[idx].visual || {}),
            customImageUrl: result.imageUrl,
            setting: 'custom'
          }
        };
        setPreviewScenes(updated);
        soundEngine.playPop();
      }
    } catch (err) {
      console.error('Error generating background for scene:', err);
    } finally {
      setGeneratingBgIndex(null);
    }
  };

  // 3. Generate backgrounds for all scenes that don't have one yet
  const handleGenerateAllBackgrounds = async () => {
    if (!previewScenes || previewScenes.length === 0) return;

    soundEngine.playPop();
    setIsGeneratingAll(true);

    const updated = [...previewScenes];

    for (let i = 0; i < updated.length; i++) {
      if (!updated[i].visual?.customImageUrl) {
        setGeneratingBgIndex(i);
        const locName = updated[i].visual?.locationName || updated[i].title || 'Story Location';
        const locDesc = updated[i].visual?.locationDescription || '';
        const tod = updated[i].visual?.timeOfDay || 'day';

        try {
          const result = await generateSceneBackground({
            locationName: locName,
            description: locDesc,
            mood: mood,
            timeOfDay: tod,
            seed: Math.floor(Math.random() * 1000000)
          });

          if (result && result.imageUrl) {
            updated[i] = {
              ...updated[i],
              visual: {
                ...(updated[i].visual || {}),
                customImageUrl: result.imageUrl,
                setting: 'custom'
              }
            };
            setPreviewScenes([...updated]);
          }
        } catch (err) {
          console.warn('Failed background for scene ' + i, err);
        }
      }
    }

    setGeneratingBgIndex(null);
    setIsGeneratingAll(false);
    soundEngine.playPop();
  };

  // 4. Upload photo directly for a specific scene
  const handleUploadPhotoForScene = async (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    soundEngine.playPop();
    try {
      const processed = await processUploadedImage(file, 900, 0.9);
      const updated = [...previewScenes];
      updated[idx] = {
        ...updated[idx],
        visual: {
          ...(updated[idx].visual || {}),
          customImageUrl: processed.url,
          setting: 'custom'
        }
      };
      setPreviewScenes(updated);
    } catch (err) {
      console.error('Error uploading photo for scene:', err);
    }
  };

  // 5. Add a new location scene to the story
  const handleAddLocationScene = () => {
    soundEngine.playPop();
    const newIdx = (previewScenes?.length || 0) + 1;
    const newSc = createDefaultScene(newIdx, `Location ${newIdx}`, {
      setting: 'custom',
      locationName: `New Location ${newIdx}`,
      locationDescription: 'Describe the atmosphere and scenery here...',
      timeOfDay: 'golden_hour',
      weather: 'none',
      customImageUrl: null
    });
    setPreviewScenes([...(previewScenes || []), newSc]);
  };

  // 6. Remove a location scene
  const handleRemoveLocationScene = (idx) => {
    soundEngine.playPop();
    if (!previewScenes || previewScenes.length <= 1) return;
    const updated = previewScenes.filter((_, i) => i !== idx);
    updated.forEach((sc, i) => (sc.order = i + 1));
    setPreviewScenes(updated);
  };

  // 7. Reorder scenes
  const handleReorderScene = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= previewScenes.length) return;
    soundEngine.playPop();
    const updated = [...previewScenes];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    updated.forEach((sc, i) => (sc.order = i + 1));
    setPreviewScenes(updated);
  };

  // 8. Edit scene details (location name, description, narration)
  const handleUpdateSceneMeta = (idx, field, val) => {
    const updated = [...previewScenes];
    if (field === 'locationName') {
      updated[idx].visual = { ...(updated[idx].visual || {}), locationName: val };
      updated[idx].title = val;
    } else if (field === 'locationDescription') {
      updated[idx].visual = { ...(updated[idx].visual || {}), locationDescription: val };
    } else if (field === 'text') {
      const txtEl = (updated[idx].elements || []).find((e) => e.type === 'text');
      if (txtEl) txtEl.content = val;
    }
    setPreviewScenes(updated);
  };

  // 9. Apply scenes to timeline studio
  const handleApply = () => {
    if (previewScenes && previewScenes.length > 0) {
      soundEngine.playPop();
      onApplyScenes(previewScenes);
      onClose();
    }
  };

  const sampleStoryStarters = [
    { label: 'How We Met', text: 'It started on a chilly rainy morning when we both reached for the last cherry scone at the corner bakery. We ended up sharing a table and talking for three hours.' },
    { label: 'Road Trip & Ocean', text: 'We packed two suitcases and drove to the seaside with the windows rolled down. Sitting on the pier watching sunset waves, you said this was the happiest day of your year.' },
    { label: 'Late Night Confession', text: 'Looking at the stars from the brick rooftop, you held my hand and said you never wanted this feeling to end. I felt the exact same way.' }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none">
      <div className="w-full max-w-3xl cream-card p-5 sm:p-7 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp my-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Title */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-xs">
            <Wand2 className="w-5 h-5 text-[#9a0002]" />
          </div>
          <div>
            <h3 className="text-xl font-bold font-display text-[#4a0717]">
              Tell Your Story with AI
            </h3>
            <p className="text-xs text-[#883144]">
              AI identifies every distinct location in your story, arranges scenes in sequence, and generates matching storybook backgrounds.
            </p>
          </div>
        </div>

        {/* ================= STEP 1: STORY INPUT ================= */}
        {!previewScenes ? (
          <div className="space-y-4">
            {/* Sample Story Prompts */}
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs scrollbar-none">
              <span className="text-[#883144] font-bold text-[11px] shrink-0">Try Inspiration:</span>
              {sampleStoryStarters.map((starter, sIdx) => (
                <button
                  key={sIdx}
                  onClick={() => setStoryText(starter.text)}
                  className="px-2.5 py-1 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] font-semibold text-[11px] whitespace-nowrap transition-colors"
                >
                  {starter.label}
                </button>
              ))}
            </div>

            {/* Story Text Box */}
            <div>
              <label className="block text-xs font-bold text-[#4a0717] mb-1">
                Your Story, Memories, or Narrative:
              </label>
              <textarea
                rows={6}
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="Write the memorable moments, places, and milestones of your story... Mention where each part happened (e.g. coffee shop, bridge, rooftop, park, beach)!"
                className="w-full p-3.5 bg-[#faf4ec] border border-[#ebdcd0] rounded-2xl text-xs sm:text-sm text-[#3b0914] font-serif leading-relaxed focus:outline-none focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] resize-none"
              />
            </div>

            {/* Mood Selector */}
            <div className="flex items-center space-x-3">
              <span className="text-xs font-bold text-[#4a0717]">Mood & Vibe:</span>
              <div className="flex space-x-1.5 text-xs">
                {[
                  { id: 'romantic', label: 'Romantic' },
                  { id: 'playful', label: 'Cute & Playful' },
                  { id: 'celebratory', label: 'Celebratory' },
                  { id: 'nostalgic', label: 'Nostalgic' }
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMood(m.id)}
                    className={`px-3 py-1 rounded-full font-bold border transition-all ${
                      mood === m.id
                        ? 'bg-[#9a0002] text-white border-[#9a0002]'
                        : 'bg-[#fffdf9] text-[#6e0d25] border-[#ebdcd0]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 bg-red-50 p-2 rounded-xl border border-red-200">{errorMsg}</p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#6e0d25] hover:bg-[#faf4ec]"
              >
                Cancel
              </button>

              <button
                disabled={isLoading || !storyText.trim()}
                onClick={handleGenerateTimeline}
                className="flex items-center space-x-1.5 px-6 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scouting Locations & Scenes...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Identify Locations & Create Scenes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* ================= STEP 2: REVIEW LOCATIONS, GENERATE BACKGROUNDS & CUSTOMIZE ================= */
          <div className="space-y-4 animate-fadeIn">
            {/* Sub-header with batch actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#ebdcd0]">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-[#9a0002] flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Identified {previewScenes.length} Distinct Locations in Story</span>
                </span>
              </div>

              <div className="flex items-center space-x-2">
                {/* Generate All Backgrounds Button */}
                <button
                  onClick={handleGenerateAllBackgrounds}
                  disabled={isGeneratingAll}
                  className="flex items-center space-x-1 px-3 py-1 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-60 text-white font-bold text-[11px] shadow-xs transition-all"
                  title="Generate AI background art for all scenes"
                >
                  {isGeneratingAll ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Generating Art...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3" />
                      <span>Paint All Backgrounds</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setPreviewScenes(null)}
                  className="text-xs text-[#6e0d25] hover:underline"
                >
                  ← Edit Story Text
                </button>
              </div>
            </div>

            {/* Scrollable Scene List with Locations & Background Generators */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1.5 custom-scrollbar">
              {previewScenes.map((sc, idx) => {
                const textEl = (sc.elements || []).find((e) => e.type === 'text');
                const locName = sc.visual?.locationName || sc.title || `Location ${idx + 1}`;
                const locDesc = sc.visual?.locationDescription || '';
                const bgImage = sc.visual?.customImageUrl;
                const isThisGenerating = generatingBgIndex === idx;

                return (
                  <div
                    key={sc.id || idx}
                    className="p-3.5 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] hover:border-[#f8c8ce] transition-all space-y-3"
                  >
                    {/* Scene Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 flex-1 min-w-0 mr-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#9a0002] text-white shrink-0">
                          Scene {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={locName}
                          onChange={(e) => handleUpdateSceneMeta(idx, 'locationName', e.target.value)}
                          className="font-bold text-xs text-[#4a0717] bg-white/70 hover:bg-white focus:bg-white px-2 py-0.5 rounded-lg border border-[#ebdcd0] w-full max-w-[260px] focus:outline-none focus:border-[#9a0002]"
                          placeholder="Location name..."
                        />
                      </div>

                      {/* Scene Controls: Reorder & Delete */}
                      <div className="flex items-center space-x-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => handleReorderScene(idx, idx - 1)}
                          className="p-1 rounded hover:bg-white text-[#6e0d25] disabled:opacity-30"
                          title="Move earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={idx === previewScenes.length - 1}
                          onClick={() => handleReorderScene(idx, idx + 1)}
                          className="p-1 rounded hover:bg-white text-[#6e0d25] disabled:opacity-30"
                          title="Move later"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {previewScenes.length > 1 && (
                          <button
                            onClick={() => handleRemoveLocationScene(idx)}
                            className="p-1 rounded hover:bg-red-50 text-red-600 ml-1 transition-colors"
                            title="Remove this location scene"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Content Row: Narration + Visual Atmosphere + Background Card */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      {/* Left: Narration & Atmosphere (8 cols) */}
                      <div className="sm:col-span-8 space-y-2">
                        {/* Atmosphere Description Input */}
                        <div>
                          <label className="text-[10px] font-bold text-[#883144] block mb-0.5">
                            Visual Atmosphere / Scenery:
                          </label>
                          <input
                            type="text"
                            value={locDesc}
                            onChange={(e) => handleUpdateSceneMeta(idx, 'locationDescription', e.target.value)}
                            placeholder="Atmosphere details (e.g. vintage cafe counter, rain on windows)..."
                            className="w-full px-2.5 py-1 text-[11px] text-[#4a0717] bg-white border border-[#ebdcd0] rounded-lg focus:outline-none focus:border-[#9a0002]"
                          />
                        </div>

                        {/* Story Narration */}
                        <div>
                          <label className="text-[10px] font-bold text-[#883144] block mb-0.5">
                            Story Narration:
                          </label>
                          <input
                            type="text"
                            value={textEl?.content || ''}
                            onChange={(e) => handleUpdateSceneMeta(idx, 'text', e.target.value)}
                            placeholder="Heartfelt narration for this moment..."
                            className="w-full px-2.5 py-1 text-[11px] font-serif italic text-[#3b0914] bg-white border border-[#ebdcd0] rounded-lg focus:outline-none focus:border-[#9a0002]"
                          />
                        </div>

                        {/* Badges: Time of Day, Weather, Duration */}
                        <div className="flex items-center space-x-2 text-[10px] text-[#883144]">
                          <span className="capitalize px-2 py-0.5 rounded-md bg-white border border-[#ebdcd0] flex items-center space-x-1">
                            <Clock className="w-2.5 h-2.5 text-[#883144]" />
                            <span>{sc.visual?.timeOfDay || 'Day'}</span>
                          </span>
                          <span className="capitalize px-2 py-0.5 rounded-md bg-white border border-[#ebdcd0] flex items-center space-x-1">
                            <Cloud className="w-2.5 h-2.5 text-[#883144]" />
                            <span>{sc.visual?.weather || 'Clear'}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#ebdcd0]">
                            {sc.duration || 4.5}s
                          </span>
                        </div>
                      </div>

                      {/* Right: Background Image Card & Generator (4 cols) */}
                      <div className="sm:col-span-4">
                        <div className="relative aspect-[4/3] rounded-xl border border-[#ebdcd0] bg-[#1f0b18] overflow-hidden flex flex-col items-center justify-center text-center p-2 group shadow-inner">
                          {bgImage ? (
                            <>
                              <img
                                src={bgImage}
                                alt={locName}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-1 space-y-1">
                                <button
                                  onClick={() => handleGenerateBackgroundForScene(idx)}
                                  disabled={isThisGenerating}
                                  className="px-2 py-1 rounded-md bg-white/90 hover:bg-white text-[#9a0002] font-bold text-[9px] flex items-center space-x-1 shadow-sm"
                                >
                                  <RefreshCw className="w-2.5 h-2.5" />
                                  <span>Regenerate</span>
                                </button>
                                <label className="px-2 py-1 rounded-md bg-white/90 hover:bg-white text-[#6e0d25] font-bold text-[9px] flex items-center space-x-1 shadow-sm cursor-pointer">
                                  <Upload className="w-2.5 h-2.5" />
                                  <span>Upload</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleUploadPhotoForScene(idx, e)}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1.5 p-1 flex flex-col items-center">
                              <Palette className="w-5 h-5 text-[#ebdcd0]" />
                              <p className="text-[10px] font-bold text-[#ebdcd0]">
                                No Background Yet
                              </p>
                              <div className="flex flex-col space-y-1">
                                <button
                                  onClick={() => handleGenerateBackgroundForScene(idx)}
                                  disabled={isThisGenerating}
                                  className="px-2.5 py-1 rounded-lg bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-50 text-white font-bold text-[10px] flex items-center justify-center space-x-1 shadow-xs"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>Generate Art</span>
                                </button>
                                <label className="px-2 py-0.5 rounded-lg bg-white/90 hover:bg-white text-[#6e0d25] font-semibold text-[9px] flex items-center justify-center space-x-1 border border-[#ebdcd0] cursor-pointer">
                                  <Upload className="w-2.5 h-2.5" />
                                  <span>Custom Photo</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleUploadPhotoForScene(idx, e)}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            </div>
                          )}

                          {/* Loading overlay */}
                          {isThisGenerating && (
                            <div className="absolute inset-0 bg-[#3b0914]/85 backdrop-blur-xs flex flex-col items-center justify-center p-2 text-center text-white space-y-1">
                              <Loader2 className="w-5 h-5 text-[#f8c8ce] animate-spin" />
                              <span className="text-[9px] font-bold text-[#fed7aa]">
                                Painting Scenery...
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Location Scene Button */}
            <button
              onClick={handleAddLocationScene}
              className="w-full py-2 px-3 rounded-xl border border-dashed border-[#ebdcd0] hover:border-[#9a0002] bg-[#faf4ec] hover:bg-[#fff9fa] text-[#9a0002] font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Location Scene to Story</span>
            </button>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-[#ebdcd0]">
              <div className="text-xs text-[#883144]">
                Total: <strong className="text-[#4a0717]">{previewScenes.length} scenes</strong> (
                {previewScenes.reduce((acc, sc) => acc + (sc.duration || 4.5), 0).toFixed(1)}s runtime)
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setPreviewScenes(null)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-[#6e0d25] hover:bg-[#faf4ec]"
                >
                  Back to Text
                </button>

                <button
                  onClick={handleApply}
                  className="flex items-center space-x-1.5 px-6 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Apply All Scenes to Studio →</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
