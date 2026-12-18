'use strict';
/* Tiny synthesized chimes — no audio files, nothing autoplays.
   The context is only created after the player's first click/key. */

const LanternAudio = {
  context: null,
  muted: false,

  wake() {
    if (!this.context && typeof AudioContext !== 'undefined') {
      this.context = new AudioContext();
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
  },

  tone(frequency, seconds, type, volume, delay) {
    if (this.muted || !this.context) return;
    const start = this.context.currentTime + (delay || 0);
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume || 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  },

  selectCard() { this.tone(660, 0.09, 'triangle', 0.05); },
  playCard(suit) {
    const base = { ember: 392, tide: 330, stone: 262, gale: 494 }[suit] || 392;
    this.tone(base, 0.16, 'triangle', 0.09);
    this.tone(base * 1.5, 0.22, 'sine', 0.07, 0.07);
  },
  takeHit() { this.tone(140, 0.25, 'sawtooth', 0.06); this.tone(98, 0.3, 'sine', 0.09, 0.03); },
  heal() { this.tone(523, 0.2, 'sine', 0.07); this.tone(784, 0.3, 'sine', 0.06, 0.1); },
  resonance() { this.tone(880, 0.18, 'triangle', 0.08); this.tone(1318, 0.3, 'sine', 0.07, 0.08); },
  fanfare(win) {
    const notes = win ? [523, 659, 784, 1046] : [392, 330, 262, 196];
    notes.forEach((n, i) => this.tone(n, 0.4, 'triangle', 0.09, i * 0.14));
  },
};
