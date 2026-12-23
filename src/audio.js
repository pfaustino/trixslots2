export class CasinoAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.spinNodes = null;
  }

  async unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.22;
  }

  tone(freq, duration, type = 'sine', gain = 0.2, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  noise(duration, gain = 0.08) {
    if (!this.ctx || this.muted) return;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * duration, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
  }

  click() {
    this.tone(420, 0.08, 'square', 0.08);
    this.tone(180, 0.1, 'triangle', 0.06);
  }

  lever() {
    this.tone(140, 0.18, 'sawtooth', 0.08);
    this.tone(90, 0.22, 'triangle', 0.07, 0.05);
  }

  startSpin() {
    if (!this.ctx || this.muted) return;
    this.stopSpin();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.value = 70;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    g.gain.value = 0.05;
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    osc.start();
    this.spinNodes = { osc, g };
  }

  stopSpin() {
    if (!this.spinNodes) return;
    try {
      this.spinNodes.g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);
      this.spinNodes.osc.stop(this.ctx.currentTime + 0.1);
    } catch {
      /* already stopped */
    }
    this.spinNodes = null;
  }

  reelStop() {
    this.tone(160, 0.09, 'square', 0.1);
    this.noise(0.06, 0.05);
  }

  win(big = false) {
    const notes = big ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((note, i) => this.tone(note, 0.22, 'triangle', 0.12, i * 0.09));
  }

  jackpot() {
    [392, 523, 659, 784, 1046, 1318, 1568].forEach((note, i) => {
      this.tone(note, 0.28, 'sawtooth', 0.08, i * 0.08);
      this.tone(note * 2, 0.2, 'triangle', 0.05, i * 0.08);
    });
  }

  coin() {
    this.tone(980, 0.08, 'square', 0.05);
    this.tone(1320, 0.1, 'triangle', 0.04, 0.04);
  }
}
