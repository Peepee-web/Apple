/**
 * Geometric Mushroom Forest — Pure Web Audio API Procedural Soundscape
 * No external audio files required.
 */
window.GMF = window.GMF || {};

GMF.AudioEngine = (function () {
  var ctx = null;
  var masterGain = null;
  var dayGain = null;
  var nightGain = null;
  var cricketGain = null;
  var windFilter = null;
  var enabled = false;
  var initialized = false;
  var currentIsNight = false;
  var frogTimer = null;
  var activeFrogNodes = [];

  function createNoiseBuffer(audioCtx, type) {
    var length = audioCtx.sampleRate * 4;
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var out = buffer.getChannelData(0);

    if (type === "pink") {
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < length; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    } else {
      var lastOut = 0;
      for (var j = 0; j < length; j++) {
        var w = Math.random() * 2 - 1;
        out[j] = (lastOut + 0.02 * w) / 1.02;
        lastOut = out[j];
        out[j] *= 2.4;
      }
    }
    return buffer;
  }

  function initGraph() {
    if (initialized) return;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // 1. Daytime / shared filtered breeze (pink + brown blend)
    var windSrc = ctx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(ctx, "pink");
    windSrc.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 390;
    windFilter.Q.value = 0.7;

    var windSubSrc = ctx.createBufferSource();
    windSubSrc.buffer = createNoiseBuffer(ctx, "brown");
    windSubSrc.loop = true;

    var windSubFilter = ctx.createBiquadFilter();
    windSubFilter.type = "lowpass";
    windSubFilter.frequency.value = 260;

    var windSubGain = ctx.createGain();
    windSubGain.gain.value = 0.42;

    // Gentle LFO breathing on breeze volume and filter cutoff
    var windBreathGain = ctx.createGain();
    windBreathGain.gain.value = 0.55;

    var lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.11;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.22;
    lfo.connect(lfoGain);
    lfoGain.connect(windBreathGain.gain);

    var lfoCutoff = ctx.createOscillator();
    lfoCutoff.type = "sine";
    lfoCutoff.frequency.value = 0.07;
    var lfoCutoffGain = ctx.createGain();
    lfoCutoffGain.gain.value = 110;
    lfoCutoff.connect(lfoCutoffGain);
    lfoCutoffGain.connect(windFilter.frequency);

    dayGain = ctx.createGain();
    dayGain.gain.value = currentIsNight ? 0.34 : 1.0;

    windSrc.connect(windFilter);
    windFilter.connect(windBreathGain);
    windSubSrc.connect(windSubFilter);
    windSubFilter.connect(windSubGain);
    windSubGain.connect(windBreathGain);
    windBreathGain.connect(dayGain);
    dayGain.connect(masterGain);

    windSrc.start();
    windSubSrc.start();
    lfo.start();
    lfoCutoff.start();

    // 2. Night ambience: distant gentle crickets
    nightGain = ctx.createGain();
    nightGain.gain.value = currentIsNight ? 1.0 : 0.0001;
    nightGain.connect(masterGain);

    cricketGain = ctx.createGain();
    cricketGain.gain.value = 0.0;

    // Soft carrier frequencies for subtle layered distant crickets
    var freqs = [3920, 4180];
    freqs.forEach(function (f, idx) {
      var osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f;

      var band = ctx.createBiquadFilter();
      band.type = "lowpass";
      band.frequency.value = 4600;

      var chirpGain = ctx.createGain();
      chirpGain.gain.value = 0.014;

      var pulseLfo = ctx.createOscillator();
      pulseLfo.type = "sine";
      pulseLfo.frequency.value = idx === 0 ? 11.5 : 8.8;

      var pulseAmp = ctx.createGain();
      pulseAmp.gain.value = 0.012;

      pulseLfo.connect(pulseAmp);
      pulseAmp.connect(chirpGain.gain);

      // Separate slow envelope so distant crickets swell and pause naturally
      var envGain = ctx.createGain();
      envGain.gain.value = 0.55;

      var slowLfo = ctx.createOscillator();
      slowLfo.type = "sine";
      slowLfo.frequency.value = idx === 0 ? 0.32 : 0.21;
      var slowOffset = ctx.createGain();
      slowOffset.gain.value = 0.40;

      slowLfo.connect(slowOffset);
      slowOffset.connect(envGain.gain);

      osc.connect(band);
      band.connect(chirpGain);
      chirpGain.connect(envGain);
      envGain.connect(cricketGain);

      osc.start();
      pulseLfo.start();
      slowLfo.start();
    });

    cricketGain.gain.value = 0.55;
    cricketGain.connect(nightGain);

    initialized = true;
    scheduleNextFrog();
  }

  function triggerFrogCroak() {
    if (!ctx || !enabled || !currentIsNight || ctx.state !== "running") return;
    var now = ctx.currentTime;

    // Distant low double-croak through low-pass filter
    [0, 0.28].forEach(function (offset, idx) {
      var start = now + offset;
      var osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(idx === 0 ? 128 : 118, start);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 94 : 86, start + 0.16);

      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(280, start);
      filter.Q.value = 2.0;

      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.08, start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.20);

      osc.connect(filter);
      filter.connect(env);
      env.connect(nightGain);

      osc.start(start);
      osc.stop(start + 0.24);
      activeFrogNodes.push(osc);
      osc.onended = function () {
        var i = activeFrogNodes.indexOf(osc);
        if (i !== -1) activeFrogNodes.splice(i, 1);
      };
    });
  }

  function scheduleNextFrog() {
    if (frogTimer) {
      clearTimeout(frogTimer);
      frogTimer = null;
    }
    var delayMs = (8 + Math.random() * 6) * 1000; // 8 ~ 14s
    frogTimer = setTimeout(function () {
      triggerFrogCroak();
      scheduleNextFrog();
    }, delayMs);
  }

  return {
    isEnabled: function () {
      return enabled;
    },

    toggle: function () {
      initGraph();
      if (!ctx) return false;
      enabled = !enabled;
      var now = ctx.currentTime;
      if (enabled) {
        if (ctx.state === "suspended") {
          ctx.resume();
        }
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(GMF.GAME_CONFIG.masterVolume, now, 0.25);
        this.setTimeState(currentIsNight ? "NIGHT" : "NOON", true);
      } else {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
      return enabled;
    },

    setTimeState: function (stateKey, immediate) {
      var isNight = stateKey === "NIGHT";
      currentIsNight = isNight;
      if (!initialized || !ctx) return;

      var now = ctx.currentTime;
      var fade = immediate ? 0.1 : GMF.GAME_CONFIG.audioCrossfadeSeconds;
      var targetDay = isNight ? 0.34 : 1.0;
      var targetNight = isNight ? 1.0 : 0.0001;

      dayGain.gain.cancelScheduledValues(now);
      nightGain.gain.cancelScheduledValues(now);
      dayGain.gain.setValueAtTime(Math.max(0.0001, dayGain.gain.value), now);
      nightGain.gain.setValueAtTime(Math.max(0.0001, nightGain.gain.value), now);
      dayGain.gain.linearRampToValueAtTime(targetDay, now + fade);
      nightGain.gain.linearRampToValueAtTime(targetNight, now + fade);

      if (windFilter) {
        windFilter.frequency.cancelScheduledValues(now);
        windFilter.frequency.setTargetAtTime(isNight ? 280 : 390, now, fade * 0.35);
      }
    },

    playPick: function () {
      if (!enabled || !ctx || ctx.state !== "running") return;
      var now = ctx.currentTime;

      // Subtle woody low pop (triangle wave, ~0.08s decay)
      var osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(165, now + 0.075);

      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(860, now);

      var env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.32, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      osc.connect(filter);
      filter.connect(env);
      env.connect(masterGain);

      osc.start(now);
      osc.stop(now + 0.1);
    }
  };
})();
