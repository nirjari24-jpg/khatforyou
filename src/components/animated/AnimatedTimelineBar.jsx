import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Sliders,
  Volume2,
  Clock,
  Layers,
  ChevronRight,
  Maximize2
} from 'lucide-react';
import { TRANSITION_TYPES } from '../../types/animatedLetter';

export const AnimatedTimelineBar = ({
  scenes = [],
  activeSceneIndex = 0,
  onSelectScene,
  onUpdateSceneDuration,
  onUpdateSceneTransition,
  onUpdateSceneBackground,
  currentTime = 0,
  totalDuration = 10,
  isPlaying = false,
  onPlay,
  onPause,
  onRestart,
  onSeek,
  playbackSpeed = 1,
  onChangeSpeed
}) => {
  const timelineTrackRef = useRef(null);
  const [resizingSceneIndex, setResizingSceneIndex] = useState(null);
  const [showSceneSettings, setShowSceneSettings] = useState(false);

  // Compute scene blocks with proportional percentages
  const sceneBlocks = scenes.map((scene, idx) => {
    const dur = Math.max(1, scene.duration || 4.5);
    return {
      scene,
      index: idx,
      duration: dur,
      widthPercent: totalDuration > 0 ? (dur / totalDuration) * 100 : 100 / scenes.length
    };
  });

  // Scrub click & drag handler
  const handleScrub = (e) => {
    if (!timelineTrackRef.current || totalDuration <= 0) return;
    const rect = timelineTrackRef.current.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    if (clientX === undefined) return;

    const clickX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const targetTime = (clickX / rect.width) * totalDuration;
    onSeek(targetTime);
  };

  // Dragging edge of block to change scene duration
  useEffect(() => {
    if (resizingSceneIndex === null) return;

    const handlePointerMove = (e) => {
      const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
      if (clientX === undefined || !timelineTrackRef.current) return;

      const rect = timelineTrackRef.current.getBoundingClientRect();
      const currentScene = scenes[resizingSceneIndex];
      if (!currentScene) return;

      // Calculate new duration based on horizontal drag
      const pixelsPerSecond = rect.width / Math.max(1, totalDuration);
      const deltaX = clientX - resizingSceneIndex.startX;
      const deltaSec = deltaX / Math.max(10, pixelsPerSecond);
      const newDur = Math.max(1.5, Math.min(15, parseFloat((resizingSceneIndex.startDuration + deltaSec).toFixed(1))));

      onUpdateSceneDuration(resizingSceneIndex.index, newDur);
    };

    const handlePointerUp = () => {
      setResizingSceneIndex(null);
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
  }, [resizingSceneIndex, scenes, totalDuration, onUpdateSceneDuration]);

  const handleStartResize = (e, index) => {
    e.stopPropagation();
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
    setResizingSceneIndex({
      index,
      startX: clientX,
      startDuration: scenes[index]?.duration || 4.5
    });
  };

  const playheadPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;
  const activeScene = scenes[activeSceneIndex] || scenes[0];

  const formatTime = (sec) => {
    const mins = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1);
    return `${mins.toString().padStart(2, '0')}:${s.padStart(4, '0')}`;
  };

  return (
    <div className="w-full bg-[#fffdf9] rounded-2xl border border-[#ebdcd0] p-3 sm:p-4 shadow-sm select-none space-y-3">
      {/* Top Playback Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pb-2 border-b border-[#ebdcd0]">
        {/* Play / Pause / Restart */}
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          <button
            onClick={isPlaying ? onPause : onPlay}
            className="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Play Timeline</span>
                <span className="sm:hidden">Play</span>
              </>
            )}
          </button>

          <button
            onClick={onRestart}
            className="p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] border border-[#ebdcd0] transition-all"
            title="Restart Timeline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Speed Pills */}
          <div className="flex items-center bg-[#faf4ec] rounded-full p-0.5 border border-[#ebdcd0]">
            {[0.5, 1, 2].map((spd) => (
              <button
                key={spd}
                onClick={() => onChangeSpeed(spd)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all ${
                  playbackSpeed === spd
                    ? 'bg-[#9a0002] text-white shadow-xs'
                    : 'text-[#6e0d25] hover:text-[#9a0002]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          {/* Time Counter */}
          <span className="font-mono text-xs font-bold text-[#4a0717] bg-[#fdeaea] px-2 sm:px-2.5 py-1 rounded-lg border border-[#f8c8ce]">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </span>
        </div>

        {/* Per-Scene Quick Controls */}
        {activeScene && (
          <div className="flex items-center space-x-1.5 sm:space-x-2">
            <span className="hidden sm:inline text-xs font-bold text-[#4a0717]">
              Scene {activeSceneIndex + 1} Transition:
            </span>
            <span className="sm:hidden text-xs font-bold text-[#4a0717]">
              S{activeSceneIndex + 1}:
            </span>
            <select
              value={activeScene.transition || 'fade'}
              onChange={(e) => onUpdateSceneTransition(activeSceneIndex, e.target.value)}
              className="px-2.5 py-1 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] focus:outline-none focus:border-[#9a0002]"
            >
              {TRANSITION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.icon} {t.label}
                </option>
              ))}
            </select>

            <select
              value={activeScene.background?.pattern || 'gingham-pink'}
              onChange={(e) =>
                onUpdateSceneBackground(activeSceneIndex, {
                  ...activeScene.background,
                  pattern: e.target.value
                })
              }
              className="px-2.5 py-1 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] focus:outline-none focus:border-[#9a0002]"
            >
              <option value="gingham-pink">Pink Gingham</option>
              <option value="gingham-red">Red Gingham</option>
              <option value="gingham-vanilla">Vanilla Gingham</option>
              <option value="none">Plain Vanilla</option>
            </select>
          </div>
        )}
      </div>

      {/* Timeline Track Container */}
      <div className="space-y-1">
        {/* Time ruler ticks */}
        <div className="flex justify-between text-[10px] text-[#883144] font-mono px-1">
          <span>0s</span>
          <span>{(totalDuration * 0.25).toFixed(1)}s</span>
          <span>{(totalDuration * 0.5).toFixed(1)}s</span>
          <span>{(totalDuration * 0.75).toFixed(1)}s</span>
          <span>{totalDuration.toFixed(1)}s</span>
        </div>

        {/* Timeline Multi-Scene Track */}
        <div
          ref={timelineTrackRef}
          onClick={handleScrub}
          className="relative h-16 w-full rounded-xl bg-[#faf4ec] border border-[#ebdcd0] overflow-hidden flex cursor-pointer select-none"
        >
          {/* Scene Blocks */}
          {sceneBlocks.map((block) => {
            const isSelected = block.index === activeSceneIndex;
            return (
              <div
                key={block.scene.id || block.index}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectScene(block.index);
                }}
                className={`h-full relative border-r border-[#fffdf9]/60 flex flex-col justify-between p-2 transition-colors ${
                  isSelected
                    ? 'bg-[#f8c8ce]/70 ring-2 ring-[#9a0002] z-10'
                    : 'bg-[#ebdcd0]/40 hover:bg-[#ebdcd0]/60'
                }`}
                style={{ width: `${block.widthPercent}%` }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#4a0717] truncate">
                    Scene {block.index + 1}
                  </span>
                  <span className="text-[9px] font-mono text-[#883144] bg-[#fffdf9]/70 px-1 rounded">
                    {block.duration}s
                  </span>
                </div>

                <div className="flex items-center justify-between text-[9px] text-[#6e0d25]">
                  <span className="capitalize truncate opacity-75">
                    {block.scene.transition || 'fade'}
                  </span>
                  <span>{(block.scene.elements || []).length} items</span>
                </div>

                {/* Right Edge Drag Handle for changing duration */}
                <div
                  onMouseDown={(e) => handleStartResize(e, block.index)}
                  onTouchStart={(e) => handleStartResize(e, block.index)}
                  className="absolute right-0 top-0 bottom-0 w-2.5 bg-[#9a0002]/20 hover:bg-[#9a0002] cursor-ew-resize transition-colors flex items-center justify-center group"
                  title="Drag edge to change duration"
                >
                  <div className="w-0.5 h-4 bg-white/80 rounded" />
                </div>
              </div>
            );
          })}

          {/* Moving Playhead Red Line */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#9a0002] z-30 pointer-events-none transition-all duration-75"
            style={{ left: `${playheadPercent}%` }}
          >
            <div className="absolute -top-1 -left-1.5 w-3.5 h-3.5 bg-[#9a0002] rotate-45 rounded-xs shadow-md border border-white" />
          </div>
        </div>

        {/* Scrub Helper Bar (Desktop only, hidden on mobile for clean breathing room) */}
        <div className="hidden md:flex items-center justify-between text-[11px] text-[#883144] pt-0.5">
          <span>Click or drag anywhere on the timeline to scrub playhead</span>
          <span>Drag the right edge of any scene block to adjust its duration</span>
        </div>
      </div>
    </div>
  );
};
