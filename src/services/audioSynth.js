// Web Audio API Synthesizer for instant, zero-dependency background music and sound effects

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.currentTrack = null;
    this.timeoutIds = [];
    this.masterGain = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(val) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  playTone(freq, type = 'sine', duration = 0.4, timeOffset = 0, gainLevel = 0.2) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + timeOffset);

    const startTime = this.ctx.currentTime + timeOffset;
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  playPageTurn() {
    this.init();
    if (!this.ctx) return;
    const now = 0;
    this.playTone(320, 'triangle', 0.12, now, 0.12);
    this.playTone(480, 'sine', 0.15, now + 0.04, 0.15);
  }

  playEnvelopeOpen() {
    this.init();
    // Whoosh + magical chime
    const now = 0;
    this.playTone(260, 'sine', 0.2, now, 0.15);
    this.playTone(440, 'triangle', 0.3, now + 0.1, 0.2);
    this.playTone(660, 'triangle', 0.35, now + 0.2, 0.25);
    this.playTone(880, 'sine', 0.5, now + 0.3, 0.3);
    this.playTone(1320, 'sine', 0.6, now + 0.4, 0.25);
  }

  playPop() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const startTime = this.ctx.currentTime;
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, startTime);
    osc.frequency.exponentialRampToValueAtTime(150, startTime + 0.1);
    
    gain.gain.setValueAtTime(0.4, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }

  playSuccess() {
    this.init();
    if (!this.ctx) return;
    const now = 0;
    this.playTone(523.25, 'sine', 0.15, now, 0.2);
    this.playTone(659.25, 'sine', 0.2, now + 0.1, 0.25);
    this.playTone(783.99, 'sine', 0.35, now + 0.2, 0.3);
  }

  playChime() {
    this.init();
    if (!this.ctx) return;
    const now = 0;
    // Ascending celebratory bell chime for payments & approvals (E6, G#6, B6, E7)
    this.playTone(1318.51, 'sine', 0.25, now, 0.22);
    this.playTone(1661.22, 'sine', 0.3, now + 0.08, 0.25);
    this.playTone(1975.53, 'sine', 0.35, now + 0.16, 0.28);
    this.playTone(2637.02, 'sine', 0.55, now + 0.24, 0.32);
  }

  playSparkle() {
    this.init();
    if (!this.ctx) return;
    const now = 0;
    // Magical twinkling fairy-tale arpeggio for FX & cute touches (C6, E6, G6, B6, C7)
    this.playTone(1046.50, 'triangle', 0.12, now, 0.18);
    this.playTone(1318.51, 'sine', 0.14, now + 0.06, 0.20);
    this.playTone(1567.98, 'triangle', 0.16, now + 0.12, 0.22);
    this.playTone(1975.53, 'sine', 0.18, now + 0.18, 0.24);
    this.playTone(2093.00, 'sine', 0.35, now + 0.24, 0.26);
  }

  playTrack(trackName) {
    this.init();
    this.stop();
    this.isPlaying = true;
    this.currentTrack = trackName;

    const loopNotes = (notes, tempoMs) => {
      if (!this.isPlaying) return;
      let totalTime = 0;

      notes.forEach(([freq, durRatio, wave = 'triangle']) => {
        const durSec = (tempoMs * durRatio) / 1000;
        this.playTone(freq, wave, durSec, totalTime / 1000, 0.18);
        totalTime += tempoMs * durRatio;
      });

      const tid = setTimeout(() => {
        if (this.isPlaying && this.currentTrack === trackName) {
          loopNotes(notes, tempoMs);
        }
      }, totalTime + 100);
      this.timeoutIds.push(tid);
    };

    if (trackName === 'birthday') {
      // Happy Birthday Melody in C Major
      const tempo = 360;
      const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, B4 = 493.88, C5 = 523.25;
      const melody = [
        [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
        [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [D4, 1], [C5, 2],
        [G4, 0.75], [G4, 0.25], [G4 * 2, 1], [E4 * 2, 1], [C5, 1], [B4, 1], [A4, 1.5],
        [F4 * 2, 0.75], [F4 * 2, 0.25], [E4 * 2, 1], [C5, 1], [D4 * 2, 1], [C5, 2.5]
      ];
      loopNotes(melody, tempo);
    } else if (trackName === 'romantic') {
      // Romantic Acoustic Piano Waltz
      const tempo = 450;
      const A3 = 220, C4 = 261.63, E4 = 329.63, G4 = 392, A4 = 440.00, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25;
      const melody = [
        [C4, 1, 'sine'], [E4, 1, 'sine'], [G4, 1, 'sine'], [B4, 1.5, 'sine'], [A3, 0.5, 'sine'],
        [C5, 1.5, 'sine'], [B4, 0.5, 'sine'], [G4, 1, 'sine'], [E4, 2, 'sine'],
        [D5, 1, 'sine'], [C5, 1, 'sine'], [B4, 1, 'sine'], [A4, 2, 'sine'],
        [G4, 1, 'sine'], [E4, 1, 'sine'], [G4, 1, 'sine'], [C5, 3, 'sine']
      ];
      loopNotes(melody, tempo);
    } else if (trackName === 'celebration') {
      // Festive Celebration Fanfare
      const tempo = 300;
      const C4 = 261.63, E4 = 329.63, G4 = 392, C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99;
      const melody = [
        [C4, 0.5], [E4, 0.5], [G4, 0.5], [C5, 1.5],
        [G4, 0.5], [C5, 0.5], [E5, 1.5],
        [D5, 0.5], [C5, 0.5], [D5, 0.5], [E5, 1], [C5, 1.5],
        [G5, 1.5], [E5, 0.5], [C5, 2]
      ];
      loopNotes(melody, tempo);
    } else if (trackName === 'festive_bells') {
      // Festive Jingle Bells / Sparkle chime
      const tempo = 280;
      const E4 = 329.63, G4 = 392, C4 = 261.63, D4 = 293.66, F4 = 349.23;
      const melody = [
        [E4, 1], [E4, 1], [E4, 2],
        [E4, 1], [E4, 1], [E4, 2],
        [E4, 1], [G4, 1], [C4, 1.5], [D4, 0.5], [E4, 3],
        [F4, 1], [F4, 1], [F4, 1.5], [F4, 0.5], [F4, 1], [E4, 1], [E4, 1], [E4, 0.5], [E4, 0.5],
        [E4, 1], [D4, 1], [D4, 1], [E4, 1], [D4, 2], [G4, 2]
      ];
      loopNotes(melody, tempo);
    } else if (trackName === 'serenade') {
      // Calm celestial glow
      const tempo = 600;
      const melody = [
        [220, 1, 'sine'], [277.18, 1, 'sine'], [329.63, 1, 'sine'], [440, 2, 'sine'],
        [392, 1, 'sine'], [329.63, 1, 'sine'], [277.18, 1, 'sine'], [220, 2.5, 'sine']
      ];
      loopNotes(melody, tempo);
    }
  }

  stop() {
    this.isPlaying = false;
    this.timeoutIds.forEach(id => clearTimeout(id));
    this.timeoutIds = [];
    this.currentTrack = null;
  }
}

export const soundEngine = new AudioEngine();
