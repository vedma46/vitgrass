// Procedural Web Audio Organic Grass Friction Engine & Chiptune Music
// Synthesizes natural foliage rustle ("ТРРР-ВШШШ") and meditative ambient soundscapes
class PixelAudioManager {
  constructor() {
    this.ctx = null;
    this.isUnlocked = false;
    this.sfxEnabled = true;
    this.musicEnabled = true;

    // Foliage Acoustic Nodes
    this.leafNoiseBuffer = null;
    this.leafGain = null;
    this.leafBandpass = null;
    this.leafLowpass = null;
    this.leafSource = null;

    // Timing & Dynamics
    this.lastRustleTime = 0;
    this.lastVibrateTime = 0;
    this.lastStemPluckTime = 0;

    // Music State
    this.musicTimer = null;
    this.windGain = null;
    this.cricketTimer = null;
    this.isNight = false;
    this.currentSkin = 'wheatgrass';
    this.currentScale = [130.81, 164.81, 196.00, 220.00, 246.94, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
  }

  // Switch skin audio profile (unique swipe friction sound & unique meditative music scale)
  setSkinAudio(skinId) {
    this.currentSkin = skinId;
    const scales = {
      wheatgrass: [130.81, 164.81, 196.00, 220.00, 261.63, 329.63, 392.00, 523.25], // C pentatonic
      sunflower: [174.61, 220.00, 261.63, 293.66, 349.23, 440.00, 523.25],         // F major (sunny & bright)
      wheat: [146.83, 196.00, 246.94, 293.66, 392.00, 493.88, 587.33],             // G major (rustic golden harvest)
      broccoli: [164.81, 196.00, 220.00, 246.94, 329.63, 392.00, 440.00],          // E minor (peaceful zen garden)
      alfalfa: [146.83, 185.00, 220.00, 277.18, 293.66, 369.99, 440.00],           // D major (ethereal silky breeze)
      radish: [110.00, 130.81, 164.81, 220.00, 261.63, 329.63, 440.00]             // A minor (mystical spicy twilight)
    };
    this.currentScale = scales[skinId] || scales.wheatgrass;
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();
    this.buildPinkNoiseLeafBuffer();
    this.initLeafFrictionGraph();
    this.initWindAmbience();
    this.isUnlocked = true;

    if (this.musicEnabled) {
      this.startMeditativeMusic();
    }
  }

  unlock() {
    if (!this.ctx) {
      this.init();
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Pre-generate warm, organic pink noise for foliage/leaf friction (no harsh white hiss)
  buildPinkNoiseLeafBuffer() {
    const bufferSize = this.ctx.sampleRate * 2;
    this.leafNoiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = this.leafNoiseBuffer.getChannelData(0);

    // Paul Kellet's filter for realistic warm pink noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
  }

  // Realistic foliage friction graph (dual-filtered acoustic model)
  initLeafFrictionGraph() {
    this.leafSource = this.ctx.createBufferSource();
    this.leafSource.buffer = this.leafNoiseBuffer;
    this.leafSource.loop = true;

    // Resonant acoustic body of leaves brushing against skin (450Hz - 850Hz)
    this.leafBandpass = this.ctx.createBiquadFilter();
    this.leafBandpass.type = 'bandpass';
    this.leafBandpass.frequency.value = 580;
    this.leafBandpass.Q.value = 1.4;

    // Lowpass removes any digital hiss, keeping soft organic grass whisper
    this.leafLowpass = this.ctx.createBiquadFilter();
    this.leafLowpass.type = 'lowpass';
    this.leafLowpass.frequency.value = 1100;

    this.leafGain = this.ctx.createGain();
    this.leafGain.gain.value = 0.0;

    this.leafSource.connect(this.leafBandpass);
    this.leafBandpass.connect(this.leafLowpass);
    this.leafLowpass.connect(this.leafGain);
    this.leafGain.connect(this.ctx.destination);

    this.leafSource.start(0);
  }

  // Redesigned from scratch: Organic Grass Rustle ("ТРРР-ВШШШ")
  triggerRustle(intensity = 0.5, speed = 1.0, isTouch = false) {
    if (!this.isUnlocked || !this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const clamped = Math.max(0.1, Math.min(1.4, intensity));
    const normalizedSpeed = Math.max(0.2, Math.min(2.5, speed));

    // Unique friction profiles per skin
    const profiles = {
      wheatgrass: { base: 480, mult: 280, q: 1.4 },
      sunflower:  { base: 380, mult: 220, q: 1.2 }, // Round, soft, fleshy leaves
      wheat:      { base: 680, mult: 360, q: 2.1 }, // Dry, crispy, crunchy grain stalks
      broccoli:   { base: 540, mult: 290, q: 2.3 }, // Tight, crisp micro-rosettes
      alfalfa:    { base: 740, mult: 320, q: 1.1 }, // Silky, airy, delicate whisper
      radish:     { base: 460, mult: 340, q: 2.6 }  // Punchy, snappy, crunchy stems
    };
    const prof = profiles[this.currentSkin] || profiles.wheatgrass;

    const targetFreq = Math.min(1250, prof.base + normalizedSpeed * prof.mult);
    const targetGain = Math.min(0.55, clamped * 0.38);

    this.leafBandpass.Q.value = prof.q;

    // Smooth acoustic envelope
    this.leafBandpass.frequency.cancelScheduledValues(now);
    this.leafBandpass.frequency.setValueAtTime(this.leafBandpass.frequency.value, now);
    this.leafBandpass.frequency.linearRampToValueAtTime(targetFreq, now + 0.035);
    this.leafBandpass.frequency.exponentialRampToValueAtTime(420, now + 0.22);

    this.leafGain.gain.cancelScheduledValues(now);
    this.leafGain.gain.setValueAtTime(Math.max(0.001, this.leafGain.gain.value), now);
    this.leafGain.gain.linearRampToValueAtTime(targetGain, now + 0.03);
    this.leafGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    // Physical elastic blade plucks: individual stems flicking past fingers ("ТРР-ТРР")
    if (now - this.lastStemPluckTime > 0.045) {
      this.playStemFlick(now, clamped, normalizedSpeed);
      this.lastStemPluckTime = now;
    }

    // Mobile touchscreen tactile vibration: authentic micro-ticks
    if (isTouch) {
      this.triggerHapticPulse(normalizedSpeed);
    }
  }

  // Realistic stem flick / snap as individual wheatgrass blades release
  playStemFlick(time, intensity, speed) {
    const plucks = Math.min(3, 1 + Math.floor(speed * 0.7));

    for (let i = 0; i < plucks; i++) {
      const t = time + i * 0.032;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      // Soft woody/elastic transient (160Hz dropping to 60Hz in 14ms)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120 + Math.random() * 60, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.016);

      const vol = Math.min(0.12, intensity * 0.075);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.022);
    }
  }

  // Tactile micro-haptic vibration (поддерживает iPhone в Telegram через Taptic Engine и Android через Vibration API)
  triggerHapticPulse(speed) {
    const now = performance.now();
    if (now - this.lastVibrateTime < 45) return;
    this.lastVibrateTime = now;

    // 1. Telegram WebApp HapticFeedback (нативно работает на iPhone через Taptic Engine!)
    if (window.Telegram?.WebApp?.HapticFeedback) {
      try {
        window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
        return;
      } catch (e) {}
    }

    // 2. Стандартный Web Vibration API (Android Chrome, Firefox)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(8);
        return;
      } catch (e) {}
    }

    // 3. Акустический тактильный суб-импульс для динамика iPhone Safari (35 Гц)
    if (this.ctx) {
      try {
        this.playTactileSubThump(now / 1000);
      } catch (e) {}
    }
  }

  // Сверхнизкий акустический толчок на катушку динамика для тактильного отклика в iOS Safari
  playTactileSubThump(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(38, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(15, this.ctx.currentTime + 0.02);
    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.02);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.025);
  }

  // Ambient gentle wind through leaves
  initWindAmbience() {
    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.leafNoiseBuffer;
    windSource.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 260;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.035;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 120;

    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);

    windSource.start(0);
    lfo.start(0);
  }

  // Meditative Chiptune Ambient Engine
  startMeditativeMusic() {
    if (this.musicTimer) return;

    let step = 0;
    const chords = [
      [130.81, 196.00, 261.63, 329.63], // Cmaj
      [110.00, 164.81, 220.00, 261.63], // Amin
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [146.83, 196.00, 220.00, 293.66]  // Gsus4
    ];

    const playNextNote = () => {
      if (!this.musicEnabled || !this.isUnlocked || !this.ctx) {
        this.musicTimer = setTimeout(playNextNote, 800);
        return;
      }

      const chord = chords[Math.floor(step / 8) % chords.length];
      const isLead = (step % 2 === 0);

      if (isLead) {
        const noteFreq = this.currentScale[Math.floor(Math.random() * this.currentScale.length)];
        this.playZenNote(noteFreq, 0.055, 1.4);
      }

      if (step % 8 === 0) {
        this.playPadNote(chord[0] * 0.5, 0.035, 3.5);
      }

      step++;
      const delay = 420 + Math.random() * 80;
      this.musicTimer = setTimeout(playNextNote, delay);
    };

    playNextNote();
    this.startCricketAmbience();
  }

  playZenNote(freq, vol, duration) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = Math.random() < 0.7 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  playPadNote(freq, vol, duration) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.value = 200;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  startCricketAmbience() {
    const chirp = () => {
      if (this.isNight && this.sfxEnabled && this.isUnlocked && this.ctx) {
        const now = this.ctx.currentTime;
        for (let i = 0; i < 3; i++) {
          const t = now + i * 0.06;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'square';
          osc.frequency.setValueAtTime(4200 + Math.random() * 200, t);

          gain.gain.setValueAtTime(0.015, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);

          osc.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(t);
          osc.stop(t + 0.04);
        }
      }
      this.cricketTimer = setTimeout(chirp, 1800 + Math.random() * 2500);
    };
    chirp();
  }

  setNight(isNight) {
    this.isNight = isNight;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setValueAtTime(isNight ? 0.055 : 0.035, this.ctx.currentTime);
    }
  }

  // Crystal bell chime when collecting diamonds / Telegram Stars
  playGemChime() {
    if (!this.ctx || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = [1174.66, 1479.98, 1760.00, 2349.32]; // D6, F#6, A6, D7 sparkle
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    return this.sfxEnabled;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setValueAtTime(this.musicEnabled ? 0.035 : 0.0, this.ctx.currentTime);
    }
    return this.musicEnabled;
  }
}

window.PixelAudioManager = PixelAudioManager;
