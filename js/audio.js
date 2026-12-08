// Tiny synthesised sound kit (no audio files). Everything is created with WebAudio.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem('pf_muted') === '1'; } catch { /* ignore */ }
    this.slideGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
      this.noiseBuf = this.makeNoise();
      this.startSlide();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem('pf_muted', m ? '1' : '0'); } catch { /* ignore */ }
    if (this.master) this.master.gain.value = m ? 0 : 0.8;
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  startSlide() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    this.slideFilter = bp;
    src.connect(bp).connect(this.slideGain).connect(this.master);
    src.start();
  }

  // speed in units/s, called every frame
  slide(speed) {
    if (!this.slideGain) return;
    const t = Math.min(1, speed / 150);
    this.slideGain.gain.setTargetAtTime(t * 0.16, this.ctx.currentTime, 0.05);
    this.slideFilter.frequency.setTargetAtTime(500 + t * 1400, this.ctx.currentTime, 0.05);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  burst(dur, freq, vol, type = 'highpass', when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  click() { this.tone(1200, 0.05, 'triangle', 0.08); }
  hover() { this.tone(800, 0.03, 'sine', 0.03); }
  flick(p) { this.burst(0.12 + p * 0.1, 1800, 0.12 + p * 0.2); this.tone(140, 0.12, 'sine', 0.2 + p * 0.2, 0, 60); }
  hit(v) {
    const k = Math.min(1, v / 140);
    this.tone(1900 + Math.random() * 300, 0.07, 'triangle', 0.1 + k * 0.2);
    this.tone(2700, 0.05, 'square', 0.04 + k * 0.05, 0.012);
    this.tone(180, 0.1, 'sine', 0.15 + k * 0.2, 0, 90);
  }
  eraser() { this.tone(260, 0.12, 'sine', 0.25, 0, 120); this.burst(0.05, 600, 0.1, 'lowpass'); }
  hop() { this.burst(0.18, 2500, 0.1); this.tone(500, 0.18, 'sine', 0.12, 0, 900); this.tone(300, 0.08, 'sine', 0.2, 0.18, 120); }
  edge() { this.tone(500, 0.5, 'sine', 0.14, 0, 90); }
  bell() { [880, 1320, 1760].forEach((f, i) => this.tone(f, 1.2, 'sine', 0.12 / (i + 1), 0)); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.16, i * 0.09)); this.bell(); }
  lose() { [330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'sawtooth', 0.07, i * 0.14)); }
  round() { this.tone(660, 0.1, 'square', 0.06); this.tone(990, 0.16, 'square', 0.06, 0.1); }
  chat() { this.tone(880, 0.06, 'sine', 0.08); this.tone(1175, 0.08, 'sine', 0.08, 0.06); }
}
