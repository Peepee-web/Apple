(function () {
  window.GF = window.GF || {};

  let ctx = null;
  let muted = false;
  let bgmTimer = null;
  let bgmStep = 0;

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

  function playTone(freq, duration, opts) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    opts = opts || {};
    const now = ac.currentTime + (opts.delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = opts.type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(opts.slideTo, now + duration);
    }
    const peak = opts.gain != null ? opts.gain : 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + (opts.attack || 0.015));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  // Cheerful modern Italian street-corner waltz / mandolin arpeggio
  const BGM_CHORDS = [
    [261.63, 329.63, 392.00, 523.25], // C
    [220.00, 261.63, 329.63, 440.00], // Am
    [174.61, 261.63, 349.23, 440.00], // F
    [196.00, 246.94, 293.66, 392.00], // G
  ];
  const BGM_MELODY = [
    523.25, 0, 587.33, 659.25, 0, 523.25, 440.00, 0,
    523.25, 493.88, 440.00, 392.00, 0, 440.00, 523.25, 0,
    349.23, 0, 440.00, 523.25, 0, 587.33, 523.25, 440.00,
    392.00, 0, 493.88, 587.33, 0, 493.88, 392.00, 0,
  ];

  function startBGM() {
    if (bgmTimer || muted) return;
    bgmTimer = setInterval(() => {
      if (muted) return;
      const ac = ctx;
      if (!ac || ac.state !== 'running') return;
      const chordIdx = Math.floor(bgmStep / 8) % BGM_CHORDS.length;
      const chord = BGM_CHORDS[chordIdx];
      const sub = bgmStep % 8;
      if (sub === 0) {
        playTone(chord[0] * 0.5, 0.55, { type: 'sine', gain: 0.045, attack: 0.02 });
      }
      if (sub === 2 || sub === 6) {
        playTone(chord[1], 0.22, { type: 'triangle', gain: 0.028 });
        playTone(chord[2], 0.22, { type: 'triangle', gain: 0.025, delay: 0.02 });
      }
      const mel = BGM_MELODY[bgmStep % BGM_MELODY.length];
      if (mel > 0) {
        playTone(mel, 0.34, { type: 'sine', gain: 0.042, attack: 0.015 });
      }
      bgmStep++;
    }, 340);
  }

  function stopBGM() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function unlock() {
    ensureCtx();
    if (!muted) startBGM();
  }

  function setMuted(val) {
    muted = !!val;
    if (muted) stopBGM();
    else {
      ensureCtx();
      startBGM();
    }
  }

  const SFX = {
    click() { playTone(560, 0.09, { type: 'triangle', gain: 0.09, slideTo: 700 }); },
    coin() {
      playTone(880, 0.14, { type: 'sine', gain: 0.12 });
      playTone(1174.66, 0.26, { type: 'sine', gain: 0.12, delay: 0.08 });
    },
    water() {
      playTone(420, 0.12, { type: 'sine', gain: 0.09, slideTo: 680 });
      playTone(540, 0.12, { type: 'sine', gain: 0.08, delay: 0.07, slideTo: 820 });
      playTone(680, 0.14, { type: 'sine', gain: 0.07, delay: 0.14, slideTo: 960 });
    },
    plant() { playTone(260, 0.12, { type: 'triangle', gain: 0.14, slideTo: 180 }); },
    soil() { playTone(165, 0.14, { type: 'triangle', gain: 0.16, slideTo: 105 }); },
    harvest() {
      playTone(523, 0.11, { type: 'triangle', gain: 0.12 });
      playTone(659, 0.13, { type: 'triangle', gain: 0.12, delay: 0.07 });
      playTone(784, 0.24, { type: 'triangle', gain: 0.13, delay: 0.14 });
    },
    beat(noteFreq) {
      playTone(noteFreq || 440, 0.2, { type: 'triangle', gain: 0.18 });
    },
    snip() {
      playTone(980, 0.06, { type: 'sawtooth', gain: 0.06, slideTo: 420 });
    },
    perfect() {
      playTone(659.25, 0.14, { type: 'triangle', gain: 0.14 });
      playTone(783.99, 0.14, { type: 'triangle', gain: 0.14, delay: 0.08 });
      playTone(1046.5, 0.28, { type: 'sine', gain: 0.15, delay: 0.16 });
    },
    good() {
      playTone(523.25, 0.15, { type: 'triangle', gain: 0.12 });
      playTone(659.25, 0.22, { type: 'sine', gain: 0.12, delay: 0.09 });
    },
    bad() {
      playTone(270, 0.18, { type: 'triangle', gain: 0.12, slideTo: 210 });
    },
    mystery() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => playTone(n, 0.24, { type: 'sine', gain: 0.11, delay: i * 0.08 }));
    },
    locked() {
      playTone(220, 0.1, { type: 'triangle', gain: 0.11 });
      playTone(190, 0.15, { type: 'triangle', gain: 0.1, delay: 0.09 });
    },
  };

  window.GF.Audio = {
    unlock,
    setMuted,
    isMuted: () => muted,
    SFX,
  };
})();
