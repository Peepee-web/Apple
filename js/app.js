/**
 * Geometric Mushroom Forest — Main Application Bootstrap & Slow-Paced Scheduler
 */
(function () {
  if (typeof THREE === "undefined") {
    var fallback = document.getElementById("webgl-fallback");
    if (fallback) fallback.hidden = false;
    return;
  }

  var cfg = GMF.GAME_CONFIG;
  GMF.Storage.load();

  // ---- Time-of-Day Cycle State ----
  var timeIndex = 1; // Start at serene Noon (matching ref image 1)
  var currentTimeKey = GMF.TIME_ORDER[timeIndex];
  var autoCycle = true;
  var phaseDuration = cfg.fullDayCycleSeconds / GMF.TIME_ORDER.length;
  var phaseElapsed = 0;

  var currentLocationId = 1;
  var slotAnchors = [];
  var isTransitioning = false;

  // ---- Spawn Scheduler Helpers ----
  function getEligibleMushrooms(locId, timeKey) {
    return GMF.MUSHROOMS.filter(function (m) {
      var locOk = m.locations.indexOf(locId) !== -1;
      var timeOk = m.time === "ANY" || m.time === timeKey;
      return locOk && timeOk;
    });
  }

  function isSlotEligibleForTime(mushroom, timeKey) {
    return Boolean(mushroom && (mushroom.time === "ANY" || mushroom.time === timeKey));
  }

  function getReadyEmptySlots(locId, nowMs) {
    var ready = [];
    for (var i = 0; i < slotAnchors.length; i++) {
      var active = engine.getActiveMushroomData(i);
      if (active) continue;
      var saved = GMF.Storage.getSlot(locId, i);
      if (!saved || !saved.pickedAt) {
        ready.push(i);
      } else {
        var cdMs = (saved.cooldownSec || 180) * cfg.cooldownMultiplier * 1000;
        if (nowMs - saved.pickedAt >= cdMs) {
          ready.push(i);
        }
      }
    }
    return ready;
  }

  function pickCandidateMushroom(locId, timeKey, existingIds) {
    var eligible = getEligibleMushrooms(locId, timeKey);
    if (eligible.length === 0) return null;

    // Prioritize secret mushroom to fill 1 slot if eligible & not already present
    if (cfg.prioritizeSecretSpawn) {
      var secretCandidates = eligible.filter(function (m) {
        return m.type === "secret" && existingIds.indexOf(m.id) === -1;
      });
      if (secretCandidates.length > 0 && Math.random() < 0.72) {
        return secretCandidates[Math.floor(Math.random() * secretCandidates.length)];
      }
    }

    // Prefer variety (avoid duplicates when possible)
    var unique = eligible.filter(function (m) {
      return existingIds.indexOf(m.id) === -1;
    });
    var pool = unique.length > 0 ? unique : eligible;

    // Mild natural weighting: common slightly more frequent than rare
    var weighted = [];
    pool.forEach(function (m) {
      var w = m.type === "common" ? 4 : (m.type === "location_only" ? 3 : (m.type === "time_only" ? 3 : 2));
      for (var i = 0; i < w; i++) weighted.push(m);
    });
    return weighted[Math.floor(Math.random() * weighted.length)];
  }

  function randomScale() {
    return cfg.mushroomRandomScaleMin + Math.random() * (cfg.mushroomRandomScaleMax - cfg.mushroomRandomScaleMin);
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  /**
   * Populates the current location strictly respecting 3–6 active mushrooms
   * and persisted background cooldowns.
   */
  function syncLocationMushrooms(animateNew) {
    var nowMs = Date.now();
    var activeIndices = engine.getActiveSlotIndices();
    var existingIds = activeIndices.map(function (idx) {
      var d = engine.getActiveMushroomData(idx);
      return d ? d.id : -1;
    });

    // 1. Restore saved still-unpicked valid mushrooms on fresh location entry
    if (!animateNew) {
      var restored = [];
      for (var i = 0; i < slotAnchors.length; i++) {
        var saved = GMF.Storage.getSlot(currentLocationId, i);
        if (saved && saved.mushroomId && !saved.pickedAt) {
          var mData = GMF.getMushroomById(saved.mushroomId);
          if (mData && isSlotEligibleForTime(mData, currentTimeKey) && restored.length < cfg.maxActiveMushrooms) {
            engine.spawnMushroom(i, mData, {
              yaw: saved.yaw,
              scale: saved.scale,
              animateRise: false
            });
            restored.push(i);
            existingIds.push(mData.id);
          }
        }
      }
      activeIndices = engine.getActiveSlotIndices();
    }

    // 2. Count how many slots are ready to grow
    var activeCount = activeIndices.length;
    if (activeCount >= cfg.maxActiveMushrooms) return;

    var readyEmpty = shuffle(getReadyEmptySlots(currentLocationId, nowMs));
    if (readyEmpty.length === 0) return;

    // On initial load / returning to location, target a calm balanced count (4–5) within 3–6
    var targetTotal = animateNew
      ? Math.min(cfg.maxActiveMushrooms, activeCount + 1)
      : Math.max(cfg.minActiveMushrooms, Math.min(cfg.maxActiveMushrooms, 4 + (Math.random() > 0.55 ? 1 : 0)));

    var toSpawn = Math.min(readyEmpty.length, Math.max(0, targetTotal - activeCount));

    // If entering an unvisited location, make sure we reach at least minActiveMushrooms
    for (var s = 0; s < toSpawn; s++) {
      var slotIdx = readyEmpty[s];
      var candidate = pickCandidateMushroom(currentLocationId, currentTimeKey, existingIds);
      if (!candidate) break;

      var yaw = Math.random() * Math.PI * 2;
      var scale = randomScale();
      GMF.Storage.setSlot(currentLocationId, slotIdx, {
        mushroomId: candidate.id,
        pickedAt: null,
        cooldownSec: candidate.cooldown,
        yaw: yaw,
        scale: scale
      });

      engine.spawnMushroom(slotIdx, candidate, {
        yaw: yaw,
        scale: scale,
        animateRise: Boolean(animateNew)
      });
      existingIds.push(candidate.id);
    }
  }

  /**
   * Gracefully retracts any unpicked time-limited mushrooms that no longer match currentTimeKey.
   */
  function handleTimeChangeMushrooms() {
    var activeIndices = engine.getActiveSlotIndices();
    activeIndices.forEach(function (idx) {
      var d = engine.getActiveMushroomData(idx);
      if (d && !isSlotEligibleForTime(d, currentTimeKey)) {
        engine.startTimeExit(idx);
        // Clear slot without penalty so another eligible mushroom can quietly take its place
        GMF.Storage.setSlot(currentLocationId, idx, null);
      }
    });
  }

  function applyTimeState(newKey, durationSec, isManual) {
    if (newKey === currentTimeKey && isManual) {
      autoCycle = false;
      ui.setAutoMode(false);
      return;
    }
    currentTimeKey = newKey;
    timeIndex = GMF.TIME_ORDER.indexOf(newKey);
    if (timeIndex < 0) timeIndex = 1;
    phaseElapsed = 0;

    engine.setTargetTimeState(newKey, durationSec);
    ui.applyTimeTheme(newKey);
    GMF.AudioEngine.setTimeState(newKey, false);

    if (isManual) {
      autoCycle = false;
      ui.setAutoMode(false);
    }

    handleTimeChangeMushrooms();
  }

  function switchLocation(locId) {
    if (isTransitioning || locId === currentLocationId) return;
    isTransitioning = true;
    ui.runLocationCrossfade(function () {
      currentLocationId = locId;
      slotAnchors = engine.loadLocation(locId);
      ui.setLocationLabel(locId);
      syncLocationMushrooms(false);
      isTransitioning = false;
    });
  }

  // ---- Initialize UI & 3D Engine ----
  var canvas = document.getElementById("scene-canvas");

  var ui = new GMF.UI({
    onSelectLocation: function (locId) {
      switchLocation(locId);
    },
    onSelectTime: function (timeKey) {
      applyTimeState(timeKey, cfg.manualBlendSeconds, true);
    },
    onToggleAuto: function () {
      autoCycle = !autoCycle;
      phaseElapsed = 0;
      ui.setAutoMode(autoCycle);
    },
    onToggleAudio: function () {
      var enabled = GMF.AudioEngine.toggle();
      ui.setAudioEnabled(enabled);
      if (enabled) {
        GMF.AudioEngine.setTimeState(currentTimeKey, true);
      }
    },
    onModalToggle: function (open) {
      engine.setInteractionEnabled(!open);
    },
    onResetProgress: function () {
      GMF.Storage.resetAll();
      engine.clearMushrooms();
      syncLocationMushrooms(false);
    }
  });

  var engine = new GMF.ForestEngine(canvas, {
    onHoverChange: function (info) {
      ui.updateHoverLabel(info);
    },
    onPickMushroom: function (slotIdx, mushroomData) {
      // Silently record into encyclopedia — NO badges, NO popups, NO flying trails!
      GMF.Storage.recordPick(mushroomData.id);
      GMF.Storage.setSlot(currentLocationId, slotIdx, {
        mushroomId: null,
        pickedAt: Date.now(),
        cooldownSec: mushroomData.cooldown,
        yaw: 0,
        scale: 1
      });
      GMF.AudioEngine.playPick();
    }
  });

  // Load initial scene
  slotAnchors = engine.loadLocation(currentLocationId);
  engine.snapTimeState(currentTimeKey);
  ui.applyTimeTheme(currentTimeKey);
  ui.setLocationLabel(currentLocationId);
  syncLocationMushrooms(false);

  // ---- Main Animation Loop ----
  var lastTime = performance.now();
  var spawnCheckAccum = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastTime) * 0.001);
    lastTime = now;

    // Auto day-night cycle
    if (autoCycle) {
      phaseElapsed += dt;
      if (phaseElapsed >= phaseDuration) {
        phaseElapsed = 0;
        var nextIdx = (timeIndex + 1) % GMF.TIME_ORDER.length;
        applyTimeState(GMF.TIME_ORDER[nextIdx], cfg.autoBlendSeconds, false);
      }
    }

    // Periodically check background cooldowns for live respawn animation
    spawnCheckAccum += dt;
    if (spawnCheckAccum >= 1.5) {
      spawnCheckAccum = 0;
      syncLocationMushrooms(true);
    }

    engine.update(dt);
  }

  requestAnimationFrame(loop);
})();
