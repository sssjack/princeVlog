/**
 * Procedural Web Audio Ambient Soundscape Engine.
 * Zero external audio files; muted by default; starts only on explicit user interaction.
 * Channels:
 *   - ocean : Warm low-pass pink noise modulated by a 0.13 Hz tidal LFO
 *   - rain  : Gentle band-pass rainfall noise
 *   - hearth: Cozy low rumble + subtle soft crackle impulses
 */
class SoundscapeEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.channels = {};
    this.levels = { ocean: 0, rain: 0, hearth: 0 };
    this.crackleTimer = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      this.buildChannels();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  makeNoiseBuffer(type = 'pink') {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') {
        out[i] = white * 0.45;
      } else if (type === 'brown') {
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 2.8;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  buildChannels() {
    const ctx = this.ctx;

    // 1. Ocean breeze & slow waves
    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = this.makeNoiseBuffer('pink');
    oceanSrc.loop = true;
    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 420;
    const oceanLfo = ctx.createOscillator();
    oceanLfo.frequency.value = 0.13;
    const oceanLfoGain = ctx.createGain();
    oceanLfoGain.gain.value = 210;
    oceanLfo.connect(oceanLfoGain);
    oceanLfoGain.connect(oceanFilter.frequency);
    const oceanGain = ctx.createGain();
    oceanGain.gain.value = 0;
    oceanSrc.connect(oceanFilter);
    oceanFilter.connect(oceanGain);
    oceanGain.connect(this.master);
    oceanSrc.start();
    oceanLfo.start();
    this.channels.ocean = oceanGain;

    // 2. Forest rain
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.makeNoiseBuffer('white');
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1450;
    rainFilter.Q.value = 0.55;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.master);
    rainSrc.start();
    this.channels.rain = rainGain;

    // 3. Cozy library hearth
    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = this.makeNoiseBuffer('brown');
    hearthSrc.loop = true;
    const hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = 'lowpass';
    hearthFilter.frequency.value = 220;
    const hearthGain = ctx.createGain();
    hearthGain.gain.value = 0;
    hearthSrc.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(this.master);
    hearthSrc.start();
    this.channels.hearth = hearthGain;
  }

  scheduleCrackle() {
    if (this.crackleTimer) window.clearTimeout(this.crackleTimer);
    if (this.levels.hearth <= 0.02 || !this.ctx) return;
    const delay = 280 + Math.random() * 950;
    this.crackleTimer = window.setTimeout(() => {
      if (this.levels.hearth > 0.02 && this.ctx && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(900 + Math.random() * 1400, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.028);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.035 * this.levels.hearth, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.036);
      }
      this.scheduleCrackle();
    }, delay);
  }

  setLevel(name, value) {
    const clamped = Math.max(0, Math.min(1, Number(value) || 0));
    this.levels[name] = clamped;
    const anyOn = Object.values(this.levels).some((v) => v > 0.01);
    if (!anyOn && !this.ctx) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.channels[name]) return;
    const scale = name === 'rain' ? 0.14 : name === 'hearth' ? 0.24 : 0.34;
    this.channels[name].gain.setTargetAtTime(clamped * scale, ctx.currentTime, 0.18);
    if (name === 'hearth') {
      if (clamped > 0.02) this.scheduleCrackle();
      else if (this.crackleTimer) {
        window.clearTimeout(this.crackleTimer);
        this.crackleTimer = 0;
      }
    }
  }

  stopAll() {
    ['ocean', 'rain', 'hearth'].forEach((k) => this.setLevel(k, 0));
  }

  getLevels() {
    return { ...this.levels };
  }
}

export const soundscapeEngine = new SoundscapeEngine();
