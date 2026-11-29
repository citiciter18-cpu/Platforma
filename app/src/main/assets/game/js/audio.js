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
    }
  };
})();
