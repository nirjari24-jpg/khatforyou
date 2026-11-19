import React from 'react';
import { motion } from 'framer-motion';
import { SceneBackgrounds } from './SceneBackgrounds';
import { SceneWeather } from './SceneWeather';
import { SceneCharacters } from './SceneCharacters';
import { SceneProps } from './SceneProps';

export const SceneVisualLayer = ({
  visual = {},
  isPlaying = false,
  reducedMotion = false,
  interactiveCharacters = false,
  selectedCharIndex = null,
  onSelectCharacter = null,
  onCharDragStart = null,
  onCharResizeStart = null,
  sceneLocalTime = 0,
  onOpenCharDrawer = null
}) => {
  const {
    setting = 'street_coffee_stall',
    customImageUrl = null,
    locationName = '',
    weather = 'rain',
    timeOfDay = 'day',
    characters = [
      { role: 'casual_01', position: 'left' },
      { role: 'casual_04', position: 'right' }
    ],
    props = [],
    camera = { motion: 'slow_zoom_in' }
  } = visual || {};

  // Camera animations based on camera.motion
  const getCameraVariants = () => {
    if (reducedMotion || !isPlaying) {
      return {
        initial: { scale: 1, x: 0 },
        animate: { scale: 1, x: 0 }
      };
    }

    switch (camera?.motion) {
      case 'slow_zoom_in':
        return {
          initial: { scale: 1 },
          animate: { scale: 1.05 }
        };
      case 'slow_pan_right':
        return {
          initial: { x: -12, scale: 1.02 },
          animate: { x: 12, scale: 1.02 }
        };
      case 'slow_pan_left':
        return {
          initial: { x: 12, scale: 1.02 },
          animate: { x: -12, scale: 1.02 }
        };
      case 'static':
      default:
        return {
          initial: { scale: 1 },
          animate: { scale: 1 }
        };
    }
  };

  return (
    <motion.div
      variants={getCameraVariants()}
      initial="initial"
      animate="animate"
      transition={{ duration: 7, ease: 'easeOut' }}
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden"
    >
      {/* Layer 1: Illustrated Setting Background */}
      <SceneBackgrounds
        setting={setting}
        customImageUrl={customImageUrl}
        locationName={locationName}
        timeOfDay={timeOfDay}
      />

      {/* Layer 2: Props (Street lamps, coffee stalls, steam) */}
      <SceneProps props={props} />

      {/* Layer 3: Illustrated Characters (with idle breathing, blinking, poses) */}
      <SceneCharacters
        characters={characters}
        reducedMotion={reducedMotion}
        interactive={interactiveCharacters}
        selectedCharIndex={selectedCharIndex}
        onSelectCharacter={onSelectCharacter}
        onCharDragStart={onCharDragStart}
        onCharResizeStart={onCharResizeStart}
        isPlaying={isPlaying}
        sceneLocalTime={sceneLocalTime}
        onOpenCharDrawer={onOpenCharDrawer}
      />

      {/* Layer 4: Weather Overlay (Rain with puddle ripples, snow, petals, sunset glow) */}
      <SceneWeather weather={weather} reducedMotion={reducedMotion} />
    </motion.div>
  );
};
