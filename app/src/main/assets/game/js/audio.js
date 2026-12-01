/* Dragon Realm 3D — Procedural Web Audio Fantasy Synthesizer */
window.GameAudio = (function () {
  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = true;
  let musicInterval = null;
  let noteStep = 0;

  // Dreamy fantasy pentatonic harp progression (Hz)
  const MELODY = [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 293.66, 349.23, 440.00, 523.25, 659.25];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, slideTo) {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function startMusicLoop() {
    if (musicInterval) return;
    musicInterval = setInterval(() => {
      if (!musicEnabled || !ctx || ctx.state !== 'running') return;
      const freq = MELODY[noteStep % MELODY.length];
      noteStep++;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.15);
    }, 820);
  }

  function unlock() {
    ensureCtx();
    startMusicLoop();
  }

  return {
    unlock,
    startMusic() {
      ensureCtx();
      if (musicEnabled) startMusicLoop();
    },
    setSettings(sfx, music) {
      sfxEnabled = !!sfx;
      musicEnabled = !!music;
      if (musicEnabled) startMusicLoop();
    },
    setEnabled(sfx, music) {
      sfxEnabled = !!sfx;
      musicEnabled = !!music;
      if (musicEnabled) startMusicLoop();
    },
    playClick() {
      playTone(540, 0.08, 'triangle', 0.09, 760);
    },
    playCoin() {
      playTone(880, 0.11, 'sine', 0.11, 1320);
      setTimeout(() => playTone(1320, 0.13, 'triangle', 0.09, 1760), 55);
    },
    playRing() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.22, 'triangle', 0.11), i * 60);
      });
    },
    playMount() {
      playTone(320, 0.16, 'triangle', 0.11, 640);
    },
    playWingFlap() {
      playTone(170, 0.16, 'sine', 0.08, 95);
    },
    playFlap() {
      playTone(170, 0.16, 'sine', 0.08, 95);
    },
    playBoost() {
      playTone(360, 0.22, 'sawtooth', 0.07, 920);
    },
    playPotion() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.18, 'sine', 0.1), i * 65);
      });
    },
    playEggShake() {
      playTone(220, 0.09, 'square', 0.04, 310);
    },
    playHatch(rarityOrFlag) {
      const epic = rarityOrFlag === true || ['legendary', 'mythic', 'secret'].includes(rarityOrFlag);
      const chord = epic
        ? [392, 493.88, 587.33, 783.99, 987.77, 1174.66]
        : [392, 493.88, 587.33, 783.99];
      chord.forEach((f, i) => {
        setTimeout(() => playTone(f, 0.38, 'triangle', 0.12), i * 75);
      });
    },
    playQuestClaim() {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.24, 'triangle', 0.11), i * 70);
      });
    },
    playGunshot(kind) {
      if (!sfxEnabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const isSniper = kind === 'sniper';
      const isSilenced = kind === 'silenced';
      const isPistol = kind === 'pistol';
      const isKnife = kind === 'knife';
      const isShotgun = kind === 'shotgun';
      const isLauncher = kind === 'launcher';
      if (isKnife) {
        playTone(460, 0.09, 'triangle', 0.09, 170);
        return;
      }
      if (isLauncher) {
        playTone(170, 0.22, 'sawtooth', 0.19, 55);
        playTone(540, 0.26, 'triangle', 0.08, 180);
      }
      // Noise burst for crisp gunshot snap
      const dur = isSniper ? 0.28 : isShotgun ? 0.24 : isLauncher ? 0.30 : isSilenced ? 0.08 : isPistol ? 0.13 : 0.14;
      const bufSize = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, isSniper || isShotgun ? 1.5 : 2.4);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = isSilenced ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(isSniper ? 1100 : isShotgun ? 950 : isSilenced ? 2200 : isPistol ? 1800 : 1600, now);
      const g = ac.createGain();
      g.gain.setValueAtTime(isSniper || isShotgun ? 0.26 : isSilenced ? 0.09 : 0.17, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      noise.start(now);
      // Punchy low thump
      playTone(isSniper ? 140 : isShotgun ? 115 : isSilenced ? 240 : 185, isSniper || isShotgun ? 0.18 : 0.08, isSilenced ? 'sine' : 'sawtooth', isSniper || isShotgun ? 0.18 : 0.09, 42);
    },
    playHitmarker(headshot) {
      if (headshot) {
        playTone(1380, 0.07, 'triangle', 0.14, 1850);
        setTimeout(() => playTone(1960, 0.09, 'sine', 0.12, 2240), 40);
      } else {
        playTone(980, 0.05, 'square', 0.08, 620);
      }
    },
    playReload() {
      playTone(320, 0.07, 'square', 0.06, 220);
      setTimeout(() => playTone(560, 0.08, 'triangle', 0.08, 720), 220);
    },
    playKnifeTrick() {
      playTone(840, 0.06, 'triangle', 0.07, 1280);
      setTimeout(() => playTone(1120, 0.07, 'sine', 0.06, 620), 90);
    },
    playFlashbang() {
      if (!sfxEnabled) return;
      playTone(2600, 0.42, 'sine', 0.12, 1800);
      playTone(190, 0.14, 'sawtooth', 0.14, 60);
    },
    playSmoke() {
      if (!sfxEnabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const dur = 0.65;
      const bufSize = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1400, now);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(ac.destination);
      src.start(now);
    },
    playMolotov() {
      if (!sfxEnabled) return;
      playTone(1450, 0.09, 'square', 0.09, 420);
      setTimeout(() => playTone(260, 0.34, 'sawtooth', 0.13, 95), 55);
    },
    playExplosion() {
      if (!sfxEnabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const dur = 0.48;
      const bufSize = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.3);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(520, now);
      flt.frequency.exponentialRampToValueAtTime(80, now + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(ac.destination);
      src.start(now);
      playTone(95, 0.32, 'sawtooth', 0.2, 28);
    },
    playCaseTick() {
      playTone(720, 0.032, 'triangle', 0.07, 940);
    }
  };
})();
