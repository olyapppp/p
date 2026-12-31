// Cozy Web Audio API chiptune SFX + calm dreamy background music loop
class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.stepToggle = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.scratchCooldown = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopMusic();
    } else {
      this.startMusic();
    }
    return this.muted;
  }

  tone(freq, dur = 0.08, type = 'square', vol = 0.05, delay = 0, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  // Calm cozy Stardew-like music-box loop (C - G - Am - F soft arpeggios)
  startMusic() {
    if (this.muted || this.musicTimer) return;
    const ctx = this.ensure();
    if (!ctx) return;

    const melody = [
      // Gentle music-box notes (Hz), 0 = rest
      523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0,
      493.88, 0, 587.33, 0, 783.99, 0, 587.33, 0,
      440.00, 0, 523.25, 0, 659.25, 0, 523.25, 0,
      349.23, 0, 440.00, 0, 523.25, 0, 659.25, 0,
    ];
    const bass = [
      261.63, 0, 0, 0, 0, 0, 0, 0,
      196.00, 0, 0, 0, 0, 0, 0, 0,
      220.00, 0, 0, 0, 0, 0, 0, 0,
      174.61, 0, 0, 0, 0, 0, 0, 0,
    ];
    const sparkle = [
      0, 0, 0, 1046.5, 0, 0, 0, 0,
      0, 0, 0, 987.77, 0, 0, 0, 0,
      0, 0, 0, 880.00, 0, 0, 0, 0,
      0, 0, 0, 783.99, 0, 0, 0, 0,
    ];

    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const i = this.musicStep % melody.length;
      if (melody[i]) this.tone(melody[i], 0.55, 'triangle', 0.024);
      if (bass[i]) this.tone(bass[i], 1.85, 'sine', 0.028);
      if (sparkle[i]) this.tone(sparkle[i], 0.72, 'sine', 0.012);
      this.musicStep++;
    }, 340);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playScratch() {
    const now = performance.now();
    if (now - this.scratchCooldown < 55 || this.muted) return;
    this.scratchCooldown = now;
    const ctx = this.ensure();
    if (!ctx) return;
    const bufSize = Math.floor(ctx.sampleRate * 0.032);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 1400;
    filter.Q.value = 2.2;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  playReveal() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.tone(n, 0.22, 'triangle', 0.055, i * 0.055);
    });
  }

  playGiftOpen() {
    [523, 659, 784, 1046, 1318].forEach((n, i) => this.tone(n, 0.16, 'triangle', 0.06, i * 0.065));
  }

  playStart() {
    this.tone(440, 0.11, 'square', 0.03, 0);
    this.tone(554, 0.11, 'square', 0.03, 0.08);
    this.tone(659, 0.2, 'triangle', 0.05, 0.16);
  }

  playStep() {
    this.stepToggle = !this.stepToggle;
    this.tone(this.stepToggle ? 175 : 210, 0.04, 'triangle', 0.02);
  }

  playChestOpen() {
    [392, 523, 659, 784].forEach((n, i) => this.tone(n, 0.11, 'square', 0.026, i * 0.055));
  }

  playPolaroid() {
    this.tone(784, 0.07, 'triangle', 0.04, 0, 1046);
  }

  playAchievement() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.2, 'triangle', 0.06, i * 0.075));
    this.tone(1318.5, 0.36, 'sine', 0.05, 0.32);
  }

  playGrumpy() {
    this.tone(165, 0.15, 'sawtooth', 0.026, 0, 120);
    this.tone(132, 0.19, 'sawtooth', 0.026, 0.15, 92);
  }

  playButton() {
    this.tone(560, 0.045, 'square', 0.025, 0, 680);
  }

  playFirework() {
    this.tone(320, 0.18, 'sine', 0.026, 0, 920);
    this.tone(980, 0.16, 'triangle', 0.022, 0.19, 440);
  }
}

window.retroAudio = new RetroAudio();
