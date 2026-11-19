import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

/**
 * useTimeline - Unified playback engine for the Animated Letter Timeline
 * Used by both the Editor Preview and the Public Storybook Player.
 */
export const useTimeline = (scenes = [], options = {}) => {
  const {
    initialPlay = false,
    loop = false,
    defaultSpeed = 1,
    onEnded = null
  } = options;

  const [isPlaying, setIsPlaying] = useState(initialPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(defaultSpeed);
  const [reducedMotion, setReducedMotion] = useState(false);

  const requestRef = useRef(null);
  const lastTimeRef = useRef(null);
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mediaQuery.matches);
      const listener = (e) => setReducedMotion(e.matches);
      mediaQuery.addEventListener?.('change', listener);
      return () => mediaQuery.removeEventListener?.('change', listener);
    }
  }, []);

  // Compute scene time boundaries
  // [{ scene, startIndex, startTime, endTime, duration }]
  const sceneTimeline = useMemo(() => {
    let accumulated = 0;
    return scenes.map((scene, idx) => {
      const duration = Math.max(1, typeof scene.duration === 'number' ? scene.duration : 4.5);
      const startTime = accumulated;
      const endTime = accumulated + duration;
      accumulated = endTime;
      return {
        scene,
        index: idx,
        startTime,
        endTime,
        duration
      };
    });
  }, [scenes]);

  const totalDuration = useMemo(() => {
    if (sceneTimeline.length === 0) return 0;
    return sceneTimeline[sceneTimeline.length - 1].endTime;
  }, [sceneTimeline]);

  // Determine current active scene from currentTime
  const currentSceneMeta = useMemo(() => {
    if (sceneTimeline.length === 0) {
      return { scene: null, index: 0, startTime: 0, endTime: 0, duration: 4, localTime: 0, progress: 0 };
    }
    // Find matching scene block
    const found = sceneTimeline.find(
      (item) => currentTime >= item.startTime && currentTime < item.endTime
    ) || sceneTimeline[sceneTimeline.length - 1];

    const localTime = Math.max(0, currentTime - found.startTime);
    const progress = found.duration > 0 ? Math.min(1, localTime / found.duration) : 0;

    return {
      ...found,
      localTime,
      progress
    };
  }, [sceneTimeline, currentTime]);

  const currentSceneIndex = currentSceneMeta.index;
  const currentScene = currentSceneMeta.scene;
  const sceneLocalTime = currentSceneMeta.localTime;
  const sceneProgress = currentSceneMeta.progress;

  // Frame tick handler
  const tick = useCallback((timestamp) => {
    if (lastTimeRef.current !== null) {
      const deltaSec = ((timestamp - lastTimeRef.current) / 1000) * playbackSpeed;
      setCurrentTime((prevTime) => {
        const nextTime = prevTime + deltaSec;
        if (nextTime >= totalDuration) {
          if (loop) {
            return 0;
          } else {
            setIsPlaying(false);
            if (onEndedRef.current) {
              onEndedRef.current();
            }
            return totalDuration;
          }
        }
        return nextTime;
      });
    }
    lastTimeRef.current = timestamp;
    requestRef.current = requestAnimationFrame(tick);
  }, [playbackSpeed, totalDuration, loop]);

  useEffect(() => {
    if (isPlaying && totalDuration > 0) {
      lastTimeRef.current = null;
      requestRef.current = requestAnimationFrame(tick);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      lastTimeRef.current = null;
    }
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, tick, totalDuration]);

  // Controls
  const play = useCallback(() => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0);
    }
    setIsPlaying(true);
  }, [currentTime, totalDuration]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  const restart = useCallback(() => {
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const seek = useCallback((timeSec) => {
    const clamped = Math.max(0, Math.min(totalDuration, timeSec));
    setCurrentTime(clamped);
  }, [totalDuration]);

  const jumpToScene = useCallback((sceneIdx) => {
    if (sceneIdx >= 0 && sceneIdx < sceneTimeline.length) {
      const target = sceneTimeline[sceneIdx];
      setCurrentTime(target.startTime);
    }
  }, [sceneTimeline]);

  const nextScene = useCallback(() => {
    const nextIdx = currentSceneIndex + 1;
    if (nextIdx < sceneTimeline.length) {
      jumpToScene(nextIdx);
    }
  }, [currentSceneIndex, sceneTimeline.length, jumpToScene]);

  const prevScene = useCallback(() => {
    const prevIdx = currentSceneIndex - 1;
    if (prevIdx >= 0) {
      jumpToScene(prevIdx);
    } else {
      jumpToScene(0);
    }
  }, [currentSceneIndex, jumpToScene]);

  return {
    currentTime,
    totalDuration,
    isPlaying,
    playbackSpeed,
    reducedMotion,
    currentScene,
    currentSceneIndex,
    sceneProgress,
    sceneLocalTime,
    sceneTimeline,
    setPlaybackSpeed,
    play,
    pause,
    togglePlay,
    restart,
    seek,
    jumpToScene,
    nextScene,
    prevScene
  };
};
