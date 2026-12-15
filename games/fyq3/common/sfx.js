// ═══════════════════════════════════════════════════════════════════════
//  STACKCLASS — FyQ 3º ESO · Sintetizador ligero de efectos Web Audio
//  Cero dependencias externas, con soporte de silencio (mute).
// ═══════════════════════════════════════════════════════════════════════

class ChemSFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('fyq3_sfx_muted') === '1';
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('fyq3_sfx_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  tone(freq = 440, duration = 0.12, type = 'triangle', volume = 0.12, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  laser() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  success() {
    this.tone(523.25, 0.09, 'triangle', 0.13, 0);
    this.tone(659.25, 0.09, 'triangle', 0.13, 0.07);
    this.tone(783.99, 0.16, 'triangle', 0.14, 0.14);
  }

  combo() {
    this.tone(587.33, 0.08, 'sine', 0.12, 0);
    this.tone(783.99, 0.08, 'sine', 0.12, 0.06);
    this.tone(1046.5, 0.2, 'triangle', 0.15, 0.12);
  }

  warn() {
    this.tone(330, 0.1, 'square', 0.08, 0);
    this.tone(261.63, 0.16, 'square', 0.08, 0.1);
  }

  error() {
    this.tone(190, 0.14, 'sawtooth', 0.1, 0);
    this.tone(140, 0.22, 'sawtooth', 0.1, 0.11);
  }

  stamp() {
    this.tone(150, 0.06, 'square', 0.12, 0);
    this.tone(95, 0.08, 'triangle', 0.14, 0.03);
  }

  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.14, i * 0.1);
    });
  }
}

export const sfx = new ChemSFX();
