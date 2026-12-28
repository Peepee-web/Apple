/**
 * Geometric Mushroom Forest — Minimalist UI Controller
 * Rounded frosted-glass capsules, 6-node forest trail map,
 * encyclopedia grid & 3D detail modal, subtle hover name label.
 */
window.GMF = window.GMF || {};

GMF.UI = function (handlers) {
  handlers = handlers || {};

  var root = document.documentElement;
  var locBtn = document.getElementById("btn-location");
  var locNameEl = document.getElementById("location-name");
  var bookBtn = document.getElementById("btn-book");
  var audioBtn = document.getElementById("btn-audio");
  var autoBtn = document.getElementById("btn-time-auto");
  var timeButtons = Array.prototype.slice.call(document.querySelectorAll("[data-time-btn]"));
  var fadeVeil = document.getElementById("fade-veil");
  var hoverLabel = document.getElementById("hover-label");

  // Map modal
  var mapModal = document.getElementById("map-modal");
  var mapCloseBtn = document.getElementById("map-close");
  var mapSvg = document.getElementById("map-svg");

  // Encyclopedia modal
  var bookModal = document.getElementById("book-modal");
  var bookCloseBtn = document.getElementById("book-close");
  var bookGrid = document.getElementById("book-grid");
  var bookCountEl = document.getElementById("book-count");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
  var resetBtn = document.getElementById("btn-reset");
  var resetConfirm = document.getElementById("reset-confirm");
  var resetYes = document.getElementById("btn-reset-yes");
  var resetCancel = document.getElementById("btn-reset-cancel");

  // Detail modal
  var detailModal = document.getElementById("detail-modal");
  var detailCloseBtn = document.getElementById("detail-close");
  var detailViewport = document.getElementById("detail-viewport");
  var detailName = document.getElementById("detail-name");
  var detailType = document.getElementById("detail-type");
  var detailCond = document.getElementById("detail-cond");
  var detailDesc = document.getElementById("detail-desc");
  var detailCount = document.getElementById("detail-count");
  var detailDate = document.getElementById("detail-date");

  var detailViewer = null;
  var currentFilter = "all";
  var currentLocationId = 1;
  var isAnyModalOpen = false;

  function updateModalState() {
    isAnyModalOpen = !mapModal.hidden || !bookModal.hidden || !detailModal.hidden;
    if (handlers.onModalToggle) handlers.onModalToggle(isAnyModalOpen);
    if (isAnyModalOpen) hoverLabel.classList.remove("visible");
  }

  // ---- Time theme sync to CSS variables ----
  this.applyTimeTheme = function (stateKey) {
    var st = GMF.TIME_STATES[stateKey];
    if (!st) return;
    root.style.setProperty("--ui-bg", st.uiBg);
    root.style.setProperty("--ui-text", st.uiText);
    root.style.setProperty("--ui-muted", st.uiMuted);
    root.style.setProperty("--ui-border", st.uiBorder);
    root.style.setProperty("--ui-surface", st.uiSurface);
    root.style.setProperty("--ui-card-bg", st.uiCardBg);
    root.style.setProperty("--ui-active-bg", st.uiActiveBg);
    root.style.setProperty("--fade-color", "#" + st.fogColor.toString(16).padStart(6, "0"));
    document.body.dataset.time = stateKey;

    timeButtons.forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-time-btn") === stateKey);
    });
  };

  this.setAutoMode = function (isAuto) {
    autoBtn.classList.toggle("active", Boolean(isAuto));
  };

  this.setAudioEnabled = function (enabled) {
    audioBtn.classList.toggle("active", Boolean(enabled));
    audioBtn.setAttribute("aria-label", enabled ? "關閉環境音" : "開啟環境音");
    var onIcon = audioBtn.querySelector(".icon-sound-on");
    var offIcon = audioBtn.querySelector(".icon-sound-off");
    if (onIcon && offIcon) {
      onIcon.style.display = enabled ? "block" : "none";
      offIcon.style.display = enabled ? "none" : "block";
    }
  };

  this.setLocationLabel = function (locId) {
    currentLocationId = locId;
    var loc = GMF.getLocationById(locId);
    locNameEl.textContent = loc.name;
    renderMap();
  };

  // ---- Subtle Hover Name Label (ONLY for collected species!) ----
  this.updateHoverLabel = function (info) {
    if (!info || isAnyModalOpen || !GMF.Storage.isCollected(info.mushroom.id)) {
      hoverLabel.classList.remove("visible");
      return;
    }
    hoverLabel.textContent = info.mushroom.name;
    var clampedX = Math.max(76, Math.min(window.innerWidth - 76, info.x));
    var clampedY = Math.max(58, Math.min(window.innerHeight - 24, info.y));
    hoverLabel.style.left = Math.round(clampedX) + "px";
    hoverLabel.style.top = Math.round(clampedY) + "px";
    hoverLabel.classList.add("visible");
  };

  // ---- Location Cross-Fade Veil (0.9s total) ----
  this.runLocationCrossfade = function (swapFn) {
    var halfMs = (GMF.GAME_CONFIG.locationFadeSeconds * 1000) * 0.5;
    fadeVeil.style.transitionDuration = halfMs + "ms";
    fadeVeil.classList.add("active");
    setTimeout(function () {
      if (swapFn) swapFn();
      requestAnimationFrame(function () {
        fadeVeil.classList.remove("active");
      });
    }, halfMs);
  };

  // ---- 6-Node Forest Trail Map ----
  function renderMap() {
    var ns = "http://www.w3.org/2000/svg";
    while (mapSvg.firstChild) mapSvg.removeChild(mapSvg.firstChild);

    // Draw soft curved trail paths
    GMF.LOCATION_MAP_PATHS.forEach(function (pair) {
      var a = GMF.getLocationById(pair[0]).mapPos;
      var b = GMF.getLocationById(pair[1]).mapPos;
      var midX = (a.x + b.x) * 0.5;
      var midY = (a.y + b.y) * 0.5 + (pair[0] % 2 === 0 ? -4 : 4);
      var path = document.createElementNS(ns, "path");
      path.setAttribute("d", "M " + a.x + " " + a.y + " Q " + midX + " " + midY + " " + b.x + " " + b.y);
      path.setAttribute("class", "map-trail");
      mapSvg.appendChild(path);
    });

    // Draw 6 clickable location nodes
    GMF.LOCATIONS.forEach(function (loc) {
      var g = document.createElementNS(ns, "g");
      g.setAttribute("class", "map-node" + (loc.id === currentLocationId ? " is-current" : ""));
      g.setAttribute("transform", "translate(" + loc.mapPos.x + "," + loc.mapPos.y + ")");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", "前往" + loc.name);

      var ring = document.createElementNS(ns, "circle");
      ring.setAttribute("r", "5.2");
      ring.setAttribute("class", "map-node-ring");
      g.appendChild(ring);

      var dot = document.createElementNS(ns, "circle");
      dot.setAttribute("r", "3.0");
      dot.setAttribute("class", "map-node-dot");
      g.appendChild(dot);

      var label = document.createElementNS(ns, "text");
      label.setAttribute("y", loc.mapPos.y > 50 ? 9.6 : -6.6);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", "map-node-label");
      label.textContent = loc.name;
      g.appendChild(label);

      function selectNode() {
        mapModal.hidden = true;
        updateModalState();
        if (loc.id !== currentLocationId && handlers.onSelectLocation) {
          handlers.onSelectLocation(loc.id);
        }
      }

      g.addEventListener("click", selectNode);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectNode();
        }
      });

      mapSvg.appendChild(g);
    });
  }

  // ---- Encyclopedia Grid ----
  function renderEncyclopedia() {
    var collected = GMF.Storage.getCollectedCount();
    bookCountEl.textContent = "已收錄 " + collected + " / " + GMF.MUSHROOMS.length;

    while (bookGrid.firstChild) bookGrid.removeChild(bookGrid.firstChild);

    var list = GMF.MUSHROOMS.filter(function (m) {
      return currentFilter === "all" || m.type === currentFilter;
    });

    list.forEach(function (m) {
      var isDone = GMF.Storage.isCollected(m.id);
      var card = document.createElement("button");
      card.type = "button";
      card.className = "book-card" + (isDone ? " collected" : " locked");

      var thumb = document.createElement("div");
      thumb.className = "book-thumb";

      if (isDone) {
        var img = document.createElement("img");
        img.alt = m.name;
        img.src = GMF.ThumbnailRenderer.getThumbnail(m);
        img.draggable = false;
        thumb.appendChild(img);
      } else {
        thumb.innerHTML = GMF.getArchetypeSilhouetteSVG(m.archetype);
      }

      var title = document.createElement("div");
      title.className = "book-card-name";
      title.textContent = isDone ? m.name : "未發現";

      var meta = document.createElement("div");
      meta.className = "book-card-meta";
      meta.textContent = isDone
        ? (GMF.TYPE_META[m.type] ? GMF.TYPE_META[m.type].label : m.type)
        : GMF.formatMushroomClue(m);

      card.appendChild(thumb);
      card.appendChild(title);
      card.appendChild(meta);

      if (isDone) {
        card.addEventListener("click", function () {
          openDetail(m);
        });
      }

      bookGrid.appendChild(card);
    });
  }

  function openDetail(m) {
    var rec = GMF.Storage.getRecord(m.id) || { count: 0, firstDate: "—" };
    var typeInfo = GMF.TYPE_META[m.type] || { badge: m.type };
    var locText = m.locations.map(function (id) { return GMF.getLocationById(id).name; }).join("、");
    var timeText = m.time === "ANY" ? "全時段" : GMF.TIME_STATES[m.time].label;

    detailName.textContent = m.name;
    detailType.textContent = typeInfo.badge;
    detailCond.textContent = locText + " · " + timeText;
    detailDesc.textContent = m.desc;
    detailCount.textContent = String(rec.count);
    detailDate.textContent = rec.firstDate;

    detailModal.hidden = false;
    updateModalState();

    if (!detailViewer) {
      detailViewer = new GMF.DetailViewer(detailViewport);
    }
    requestAnimationFrame(function () {
      detailViewer.show(m);
    });
  }

  function closeDetail() {
    detailModal.hidden = true;
    if (detailViewer) detailViewer.stop();
    updateModalState();
  }

  // ---- Event Listeners ----
  locBtn.addEventListener("click", function () {
    bookModal.hidden = true;
    closeDetail();
    renderMap();
    mapModal.hidden = !mapModal.hidden;
    updateModalState();
  });

  mapCloseBtn.addEventListener("click", function () {
    mapModal.hidden = true;
    updateModalState();
  });

  mapModal.addEventListener("click", function (e) {
    if (e.target === mapModal) {
      mapModal.hidden = true;
      updateModalState();
    }
  });

  bookBtn.addEventListener("click", function () {
    mapModal.hidden = true;
    closeDetail();
    resetConfirm.hidden = true;
    resetBtn.hidden = false;
    if (bookModal.hidden) {
      bookModal.hidden = false;
      renderEncyclopedia();
    } else {
      bookModal.hidden = true;
    }
    updateModalState();
  });

  bookCloseBtn.addEventListener("click", function () {
    bookModal.hidden = true;
    updateModalState();
  });

  bookModal.addEventListener("click", function (e) {
    if (e.target === bookModal) {
      bookModal.hidden = true;
      updateModalState();
    }
  });

  detailCloseBtn.addEventListener("click", closeDetail);
  detailModal.addEventListener("click", function (e) {
    if (e.target === detailModal) closeDetail();
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      currentFilter = btn.getAttribute("data-filter");
      filterButtons.forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderEncyclopedia();
    });
  });

  timeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-time-btn");
      if (handlers.onSelectTime) handlers.onSelectTime(key);
    });
  });

  autoBtn.addEventListener("click", function () {
    if (handlers.onToggleAuto) handlers.onToggleAuto();
  });

  audioBtn.addEventListener("click", function () {
    if (handlers.onToggleAudio) handlers.onToggleAudio();
  });

  // Two-step reset confirmation
  resetBtn.addEventListener("click", function () {
    resetBtn.hidden = true;
    resetConfirm.hidden = false;
  });

  resetCancel.addEventListener("click", function () {
    resetConfirm.hidden = true;
    resetBtn.hidden = false;
  });

  resetYes.addEventListener("click", function () {
    resetConfirm.hidden = true;
    resetBtn.hidden = false;
    if (handlers.onResetProgress) handlers.onResetProgress();
    renderEncyclopedia();
  });

  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!detailModal.hidden) closeDetail();
      else if (!bookModal.hidden) { bookModal.hidden = true; updateModalState(); }
      else if (!mapModal.hidden) { mapModal.hidden = true; updateModalState(); }
    }
  });

  window.addEventListener("resize", function () {
    if (detailViewer && !detailModal.hidden) detailViewer.resize();
  });

  // Initial state
  this.setAudioEnabled(false);
  this.setAutoMode(true);
  renderMap();
};
