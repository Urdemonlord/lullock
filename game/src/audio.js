// WebAudio synth only: a soft pad and a faint chime. No audio files.
// Sound starts on the first user gesture and fades one step per lock.
import { VOLUME_STEPS, PAD_BASE_GAIN } from './config.js';

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    locks: 0,
    started: false,

    // Build the context and the pad. Called on the first gesture, never before.
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 700;
        filter.connect(this.master);
        this.master.connect(this.ctx.destination);
        // Two detuned voices, a low sine and a soft triangle a fifth above.
        const voice = (type, freq, detune) => {
          const osc = this.ctx.createOscillator();
          osc.type = type;
          osc.frequency.value = freq;
          osc.detune.value = detune;
          osc.connect(filter);
          osc.start();
        };
        voice('sine', 110, 0);
        voice('triangle', 164.81, 4);
        voice('sine', 220, -3);
        this.started = true;
        this.applyGain();
      } catch {
        this.ctx = null; // no sound in this browser, the game still plays
      }
    },

    // One faint chime when a ring locks.
    chime() {
      if (!this.ctx || !this.master) return;
      try {
        const now = this.ctx.currentTime;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
        gain.connect(this.master);
        for (const freq of [880, 1318.5]) {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          osc.connect(gain);
          osc.start(now);
          osc.stop(now + 2.6);
        }
      } catch {
        // a failed chime is never worth breaking the game
      }
    },

    setLocks(n) {
      this.locks = n;
      this.applyGain();
    },

    toggleMute() {
      this.muted = !this.muted;
      this.applyGain();
      return this.muted;
    },

    // The master gain right now, so tests can watch the sound fade.
    level() {
      if (!this.ctx || !this.master) return 0;
      return this.master.gain.value;
    },

    applyGain() {
      if (!this.ctx || !this.master) return;
      const target = this.muted ? 0 : PAD_BASE_GAIN * VOLUME_STEPS[this.locks];
      this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
    },
  };
  return audio;
}
