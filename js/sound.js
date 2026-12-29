// Web Audio API による幻想的水中RPGサウンドエンジン
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null;
    this.ambientStarted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this._startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.04, now + 0.15);
    }
    return this.muted;
  }

  _startAmbient() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;

    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * w) / 1.02;
      last = data[i];
      data[i] *= 2.6;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.85;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 100;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.muted ? 0 : 0.04;

    src.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);
    src.start();
  }

  _tone(freq, dur, type = 'sine', vol = 0.11, freqEnd = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playBubbleShot() {
    this._tone(340, 0.13, 'sine', 0.1, 660);
  }

  playDash() {
    this._tone(210, 0.24, 'triangle', 0.12, 520);
    this._tone(420, 0.18, 'sine', 0.07, 190, 0.05);
  }

  playHit() {
    this._tone(520, 0.09, 'triangle', 0.11, 280);
  }

  playPlayerHurt() {
    this._tone(190, 0.2, 'sawtooth', 0.09, 85);
  }

  playHeal() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, 0.36, 'sine', 0.09, f * 1.03, i * 0.055);
    });
  }

  playNova() {
    this._tone(160, 0.45, 'sine', 0.15, 640);
    [523.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this._tone(f, 0.48, 'triangle', 0.09, f * 0.96, 0.04 + i * 0.05);
    });
  }

  playPickup() {
    this._tone(659.25, 0.16, 'sine', 0.1, 987.77);
  }

  playChest() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this._tone(f, 0.32, 'triangle', 0.1, null, i * 0.06);
    });
  }

  playCrystal() {
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      this._tone(f, 0.52, 'sine', 0.12, null, i * 0.08);
    });
  }

  playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this._tone(f, 0.42, 'triangle', 0.11, null, i * 0.065);
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, 0.55, 'sine', 0.12, null, i * 0.09);
    });
  }
}
