(function () {
  window.GF = window.GF || {};

  // Workbench runtime state
  let wb = null;
  let rafId = null;
  let rhythmTimers = [];
  let keyHandler = null;
  let activeRoot = null;

  function resetWB() {
    clearWBAsync();
    wb = {
      phase: 'pickPot', // pickPot | soil | transplant | trim
      soilStep: 'needSoilBag', // needSoilBag | needPotForSoil | needTrowel | needPotForTrowel | rhythmListen | rhythmInput
      potId: null,
      hasSoil: false,
      plantUid: null,
      plantId: null,
      soilGrade: null,
      trimGrade: null,
      // Rhythm state
      patternNotes: [],
      patternIntervals: [],
      rhythmGrades: [],
      litDot: -1,
      inputStartTime: 0,
      lastTapTime: 0,
      rhythmExpectedTimes: [],
      rhythmIndex: 0,
      // Trim state
      trimSub: 'needDot', // needDot | playing
      trimRound: 0, // 0..2
      trimGrades: [],
      trimPos: 0, // 0..100
      trimDir: 1,
      trimTargetCenter: 50,
      trimGoodHalf: 18,
      trimPerfectHalf: 7,
      lastFrameTime: 0,
      locked: false,
      // Current stage speed captured at start of craft
      tutStageSnapshot: 1,
    };
  }

  function clearWBAsync() {
    rhythmTimers.forEach((t) => clearTimeout(t));
    rhythmTimers = [];
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  function isLocked() {
    return !!(wb && wb.locked);
  }

  function getSpeedMultiplier() {
    const st = wb ? wb.tutStageSnapshot : window.GF.Store.getState().tutorialStage;
    if (st === 3) return 1.3;
    if (st === 4) return 1.45;
    if (st >= 5) return 1.1;
    return 1.0;
  }

  function showHints() {
    return wb && wb.tutStageSnapshot === 1;
  }

  function getStageLabel() {
    const st = wb ? wb.tutStageSnapshot : window.GF.Store.getState().tutorialStage;
    if (st === 1) return '教學 1/4：引導操作';
    if (st === 2) return '教學 2/4：獨立操作';
    if (st === 3) return '教學 3/4：加速適應';
    if (st === 4) return '教學 4/4：整合實戰';
    return '自由手作模式';
  }

  function getTutorialPrompt() {
    if (!showHints()) return '';
    if (wb.phase === 'pickPot') return '選擇花盆';
    if (wb.phase === 'soil') {
      if (wb.soilStep === 'needSoilBag') return '點擊土壤';
      if (wb.soilStep === 'needPotForSoil') return '點擊花盆';
      if (wb.soilStep === 'needTrowel' || wb.soilStep === 'needPotForTrowel') return '點擊鏟子及土壤';
      if (wb.soilStep === 'rhythmListen') return '仔細聽 4 音節節奏…';
      if (wb.soilStep === 'rhythmInput') return '復刻節奏';
    }
    if (wb.phase === 'transplant') return '拖曳植物放進土裡';
    if (wb.phase === 'trim') {
      if (wb.trimSub === 'needDot') return '點擊黃色提示點';
      return '將線對準顏色區塊按下';
    }
    return '';
  }

  function avgGrade(grades) {
    if (!grades || grades.length === 0) return 'Good';
    const score = grades.reduce((s, g) => s + (g === 'Perfect' ? 3 : g === 'Good' ? 2 : 1), 0) / grades.length;
    if (score >= 2.45) return 'Perfect';
    if (score >= 1.65) return 'Good';
    return 'Bad';
  }

  // === Start 4-beat rhythm sequence ===
  function startRhythmChallenge() {
    clearWBAsync();
    const speed = getSpeedMultiplier();
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33]; // G4 A4 B4 C5 D5
    wb.patternNotes = [0, 1, 2, 3].map(() => scale[Math.floor(Math.random() * scale.length)]);
    // Create slightly varied rhythmic feel (4 beats)
    const baseGap = Math.round(540 / speed);
    const shortGap = Math.round(370 / speed);
    const patterns = [
      [baseGap, baseGap, baseGap],
      [baseGap, shortGap, baseGap],
      [shortGap, baseGap, baseGap],
      [baseGap, baseGap, shortGap],
    ];
    wb.patternIntervals = patterns[Math.floor(Math.random() * patterns.length)];
    wb.rhythmGrades = [];
    wb.rhythmIndex = 0;
    wb.soilStep = 'rhythmListen';
    wb.litDot = -1;
    render(activeRoot);

    let elapsed = 260;
    for (let i = 0; i < 4; i++) {
      const idx = i;
      const t1 = setTimeout(() => {
        if (!wb || wb.phase !== 'soil') return;
        wb.litDot = idx;
        window.GF.Audio.SFX.beat(wb.patternNotes[idx]);
        updateRhythmDots();
        const tOff = setTimeout(() => {
          if (wb && wb.litDot === idx) {
            wb.litDot = -1;
            updateRhythmDots();
          }
        }, 210);
        rhythmTimers.push(tOff);
      }, elapsed);
      rhythmTimers.push(t1);
      if (i < 3) elapsed += wb.patternIntervals[i];
    }

    const tDone = setTimeout(() => {
      if (!wb || wb.phase !== 'soil') return;
      wb.soilStep = 'rhythmInput';
      wb.inputStartTime = 0;
      wb.rhythmExpectedTimes = [];
      wb.litDot = -1;
      render(activeRoot);
    }, elapsed + Math.round(380 / speed));
    rhythmTimers.push(tDone);
  }

  function updateRhythmDots() {
    if (!activeRoot) return;
    activeRoot.querySelectorAll('.gf-rhythm-dot').forEach((el, idx) => {
      el.classList.toggle('lit', wb.litDot === idx);
      const g = wb.rhythmGrades[idx];
      el.classList.remove('hit-perfect', 'hit-good', 'hit-bad');
      if (g === 'Perfect') el.classList.add('hit-perfect');
      else if (g === 'Good') el.classList.add('hit-good');
      else if (g === 'Bad') el.classList.add('hit-bad');
    });
  }

  function handleRhythmTap() {
    if (!wb || wb.phase !== 'soil' || wb.soilStep !== 'rhythmInput') return;
    const now = performance.now();
    const idx = wb.rhythmIndex;
    if (idx >= 4) return;

    window.GF.Audio.SFX.beat(wb.patternNotes[idx]);
    let grade = 'Perfect';

    if (idx === 0) {
      // First tap anchors the player's tempo
      wb.inputStartTime = now;
      wb.rhythmExpectedTimes = [0];
      let sum = 0;
      for (let i = 0; i < 3; i++) {
        sum += wb.patternIntervals[i];
        wb.rhythmExpectedTimes.push(sum);
      }
      grade = 'Perfect';
    } else {
      const actual = now - wb.inputStartTime;
      const expected = wb.rhythmExpectedTimes[idx];
      const diff = Math.abs(actual - expected);
      const speed = getSpeedMultiplier();
      const perfectWin = 125 / Math.sqrt(speed);
      const goodWin = 250 / Math.sqrt(speed);
      if (diff <= perfectWin) grade = 'Perfect';
      else if (diff <= goodWin) grade = 'Good';
      else grade = 'Bad';
    }

    wb.rhythmGrades.push(grade);
    wb.rhythmIndex += 1;
    updateRhythmDots();

    if (wb.rhythmIndex >= 4) {
      wb.soilGrade = avgGrade(wb.rhythmGrades);
      if (wb.soilGrade === 'Perfect') window.GF.Audio.SFX.perfect();
      else if (wb.soilGrade === 'Good') window.GF.Audio.SFX.good();
      else window.GF.Audio.SFX.bad();
      window.GF.Toast(`鋪土節奏評價：${wb.soilGrade}！`, wb.soilGrade === 'Bad' ? 'warn' : 'good');
      const t = setTimeout(() => {
        if (!wb) return;
        wb.phase = 'transplant';
        render(activeRoot);
      }, 650);
      rhythmTimers.push(t);
    }
  }

  // === Pruning 3-round timing challenge ===
  function setupTrimRound(roundIdx) {
    wb.trimRound = roundIdx;
    const widths = [
      { good: 20, perfect: 8 },
      { good: 14, perfect: 5.5 },
      { good: 10, perfect: 3.8 },
    ];
    const w = widths[roundIdx] || widths[2];
    wb.trimGoodHalf = w.good;
    wb.trimPerfectHalf = w.perfect;
    wb.trimTargetCenter = 24 + Math.random() * 52;
    wb.trimPos = 0;
    wb.trimDir = 1;
    wb.lastFrameTime = performance.now();
  }

  function startTrimLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    const speedBase = [58, 86, 118]; // % per second across track
    function tick(now) {
      if (!wb || wb.phase !== 'trim' || wb.trimSub !== 'playing') return;
      const dt = Math.min(0.05, (now - wb.lastFrameTime) / 1000);
      wb.lastFrameTime = now;
      const spd = (speedBase[wb.trimRound] || 110) * getSpeedMultiplier();
      wb.trimPos += wb.trimDir * spd * dt;
      if (wb.trimPos >= 100) {
        wb.trimPos = 100;
        wb.trimDir = -1;
      } else if (wb.trimPos <= 0) {
        wb.trimPos = 0;
        wb.trimDir = 1;
      }
      const cursor = activeRoot && activeRoot.querySelector('#gf-trim-cursor');
      if (cursor) cursor.style.left = wb.trimPos + '%';
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function handleTrimStrike() {
    if (!wb || wb.phase !== 'trim' || wb.trimSub !== 'playing') return;
    window.GF.Audio.SFX.snip();
    const diff = Math.abs(wb.trimPos - wb.trimTargetCenter);
    let grade = 'Bad';
    if (diff <= wb.trimPerfectHalf) grade = 'Perfect';
    else if (diff <= wb.trimGoodHalf) grade = 'Good';

    wb.trimGrades.push(grade);
    window.GF.Toast(`第 ${wb.trimRound + 1} 回合：${grade}！`, grade === 'Bad' ? 'warn' : 'good');

    if (wb.trimRound < 2) {
      setupTrimRound(wb.trimRound + 1);
      render(activeRoot);
      startTrimLoop();
    } else {
      clearWBAsync();
      wb.trimGrade = avgGrade(wb.trimGrades);
      if (wb.trimGrade === 'Perfect') window.GF.Audio.SFX.perfect();
      else if (wb.trimGrade === 'Good') window.GF.Audio.SFX.good();
      else window.GF.Audio.SFX.bad();
      finishCrafting();
    }
  }

  function finishCrafting() {
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const price = D.calculatePrice({
      plantId: wb.plantId,
      potId: wb.potId,
      soilGrade: wb.soilGrade,
      trimGrade: wb.trimGrade,
    });
    const product = window.GF.Store.addPottedProduct({
      plantId: wb.plantId,
      potId: wb.potId,
      soilGrade: wb.soilGrade,
      trimGrade: wb.trimGrade,
      price,
    });

    // Advance 4-stage tutorial progression
    let nextStage = null;
    if (S.tutorialStage <= 4) {
      S.tutorialStage += 1;
      nextStage = S.tutorialStage;
    }

    wb.locked = false;
    window.GF.Store.emit();
    resetWB();
    wb.tutStageSnapshot = S.tutorialStage;
    render(activeRoot);
    window.GF.Modals.openCraftSummary(product, nextStage);
  }

  // === Drag-and-drop for Transplant phase ===
  function attachPlantDrag(el, plantUid, plantId) {
    const Art = window.GF.Art;
    const D = window.GF.Data;
    const plant = D.PLANT_MAP[plantId];

    el.addEventListener('pointerdown', (e) => {
      if (wb.phase !== 'transplant') return;
      e.preventDefault();
      const ghost = document.createElement('div');
      ghost.className = 'gf-drag-ghost';
      ghost.innerHTML = Art.renderPlantSVG(plant, { size: 96 });
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
      document.body.appendChild(ghost);

      const dropZone = activeRoot && activeRoot.querySelector('#gf-drop-zone');
      if (dropZone) dropZone.classList.add('active');

      function onMove(ev) {
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
      }

      function onUp(ev) {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        ghost.remove();
        if (dropZone) {
          dropZone.classList.remove('active');
          const r = dropZone.getBoundingClientRect();
          const pad = 42;
          const inside =
            ev.clientX >= r.left - pad &&
            ev.clientX <= r.right + pad &&
            ev.clientY >= r.top - pad &&
            ev.clientY <= r.bottom + pad;
          if (inside) {
            const removed = window.GF.Store.removeHarvestedPlant(plantUid);
            if (!removed) return;
            wb.plantUid = plantUid;
            wb.plantId = plantId;
            wb.phase = 'trim';
            wb.trimSub = 'needDot';
            wb.trimGrades = [];
            window.GF.Audio.SFX.plant();
            window.GF.Store.emit();
            render(activeRoot);
          }
        }
      }

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    });
  }

  function render(root) {
    if (!root) return;
    activeRoot = root;
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const Art = window.GF.Art;
    if (!wb) {
      resetWB();
      wb.tutStageSnapshot = S.tutorialStage;
    }

    const hints = showHints();
    const prompt = getTutorialPrompt();
    const pot = wb.potId ? D.POT_MAP[wb.potId] : null;
    const plant = wb.plantId ? D.PLANT_MAP[wb.plantId] : null;

    // Left sidebar content depends on phase
    let sideTitle = '🪴 花盆選單';
    let sideHTML = '';
    if (wb.phase === 'transplant') {
      sideTitle = '💐 待移植植物';
      if (S.harvestedPlants.length === 0) {
        sideHTML = `<div style="font-size:12px;text-align:center;color:#755844;padding:12px 4px;font-weight:800;">
          暫無待移植植物～<br/>先去花圃收成吧！
        </div>`;
      } else {
        sideHTML = S.harvestedPlants.map((hp, i) => {
          const p = D.PLANT_MAP[hp.plantId];
          if (!p) return '';
          const hl = hints && i === 0 ? 'gf-highlight' : '';
          return `<div class="gf-side-item ${hl}" data-drag-uid="${hp.uid}" data-drag-pid="${hp.plantId}" style="touch-action:none;cursor:grab;">
            ${Art.renderPlantSVG(p, { size: 54 })}
            <div class="label">${p.name}</div>
            <div class="sub">拖曳進盆土</div>
          </div>`;
        }).join('');
      }
    } else {
      sideHTML = S.unlockedPots.map((id, i) => {
        const pt = D.POT_MAP[id];
        if (!pt) return '';
        const selected = wb.potId === id;
        const hl = hints && wb.phase === 'pickPot' && i === 0 ? 'gf-highlight' : '';
        return `<button class="gf-side-item ${selected ? 'selected' : ''} ${hl}" data-pick-pot="${id}" ${wb.phase !== 'pickPot' ? 'disabled' : ''}>
          ${Art.renderPotSVG(pt, { size: 56 })}
          <div class="label">${pt.name}</div>
          <div class="sub">×${pt.multiplier.toFixed(2)}</div>
        </button>`;
      }).join('');
    }

    const phaseList = [
      { id: 'pickPot', label: '1.挑盆' },
      { id: 'soil', label: '2.鋪土' },
      { id: 'transplant', label: '3.移植' },
      { id: 'trim', label: '4.修剪' },
    ];
    const phaseIdx = phaseList.findIndex((p) => p.id === wb.phase);

    // Highlight flags (only Stage 1)
    const hlSoilBag = hints && wb.phase === 'soil' && wb.soilStep === 'needSoilBag';
    const hlPotForSoil = hints && wb.phase === 'soil' && wb.soilStep === 'needPotForSoil';
    const hlTrowel = hints && wb.phase === 'soil' && wb.soilStep === 'needTrowel';
    const hlPotForTrowel = hints && wb.phase === 'soil' && wb.soilStep === 'needPotForTrowel';
    const hlDropZone = hints && wb.phase === 'transplant';
    const hlTrimDot = hints && wb.phase === 'trim' && wb.trimSub === 'needDot';

    // Mini-game overlay (Rhythm or Trim)
    let minigameHTML = '';
    if (wb.phase === 'soil' && (wb.soilStep === 'rhythmListen' || wb.soilStep === 'rhythmInput')) {
      const listening = wb.soilStep === 'rhythmListen';
      minigameHTML = `
        <div class="gf-minigame-card">
          <div style="font-weight:900;font-size:17px;">${listening ? '🎵 記住這 4 拍節奏…' : '👏 復刻節奏！'}</div>
          <div class="gf-rhythm-dots">
            ${[0, 1, 2, 3].map((i) => `<div class="gf-rhythm-dot ${wb.litDot === i ? 'lit' : ''} ${
              wb.rhythmGrades[i] === 'Perfect' ? 'hit-perfect' : wb.rhythmGrades[i] === 'Good' ? 'hit-good' : wb.rhythmGrades[i] === 'Bad' ? 'hit-bad' : ''
            }">${i + 1}</div>`).join('')}
          </div>
          ${
            listening
              ? `<div style="font-size:13px;color:#755844;font-weight:800;">播放速度 ${getSpeedMultiplier().toFixed(2)}×</div>`
              : `<button class="gf-rhythm-pad ${hints ? 'gf-highlight' : ''}" id="gf-rhythm-tap">點擊拍打（${wb.rhythmIndex}/4）</button>
                 <button class="gf-btn gf-btn-sm" id="gf-rhythm-replay">↺ 重聽一次</button>`
          }
        </div>
      `;
    } else if (wb.phase === 'trim' && wb.trimSub === 'playing') {
      const goodLeft = wb.trimTargetCenter - wb.trimGoodHalf;
      const goodWidth = wb.trimGoodHalf * 2;
      const perfLeft = wb.trimTargetCenter - wb.trimPerfectHalf;
      const perfWidth = wb.trimPerfectHalf * 2;
      minigameHTML = `
        <div class="gf-minigame-card">
          <div style="font-weight:900;font-size:16px;">✂ 修剪挑戰 · 第 ${wb.trimRound + 1} / 3 回合</div>
          <div style="display:flex;justify-content:center;gap:6px;">
            ${[0, 1, 2].map((i) => `<span class="gf-badge ${
              wb.trimGrades[i] === 'Perfect' ? 'gf-badge-common' : wb.trimGrades[i] === 'Good' ? 'gf-badge-perm' : wb.trimGrades[i] === 'Bad' ? 'gf-badge-ultra' : ''
            }">${wb.trimGrades[i] || `R${i + 1}`}</span>`).join('')}
          </div>
          <div class="gf-trim-track ${hints ? 'gf-highlight' : ''}" id="gf-trim-track">
            <div class="gf-trim-zone-good" style="left:${goodLeft}%;width:${goodWidth}%;"></div>
            <div class="gf-trim-zone-perfect" style="left:${perfLeft}%;width:${perfWidth}%;"></div>
            <div class="gf-trim-cursor" id="gf-trim-cursor" style="left:${wb.trimPos}%;"></div>
          </div>
          <button class="gf-btn gf-btn-terra gf-btn-lg" id="gf-trim-btn">✂ 剪下去！（空白鍵）</button>
        </div>
      `;
    }

    const showTools = wb.phase === 'soil' && wb.soilStep !== 'rhythmListen' && wb.soilStep !== 'rhythmInput';

    root.innerHTML = `
      <div class="gf-wb-layout">
        <aside class="gf-left-sidebar">
          <div class="gf-sidebar-title">${sideTitle}<br/><span style="font-size:10px;color:#755844;">可滑動 / 滾輪捲動</span></div>
          <div class="gf-sidebar-scroll">${sideHTML}</div>
        </aside>
        <div class="gf-wb-stage">
          <div class="gf-wb-top-banner">
            <div class="gf-phase-pills">
              <span class="gf-tut-stage-tag">${getStageLabel()}</span>
              ${phaseList.map((p, i) => `<span class="gf-phase-pill ${i === phaseIdx ? 'active' : i < phaseIdx ? 'done' : ''}">${p.label}</span>`).join('')}
            </div>
            ${prompt ? `<div class="gf-tut-banner">${prompt}</div>` : ''}
          </div>

          ${minigameHTML}

          <div class="gf-wb-table">
            ${
              showTools
                ? `<button class="gf-wb-tool ${wb.soilStep === 'needPotForSoil' ? 'armed' : ''} ${hlSoilBag ? 'gf-highlight' : ''} ${wb.soilStep !== 'needSoilBag' && wb.soilStep !== 'needPotForSoil' ? 'disabled' : ''}" id="wb-soil-bag">
                     ${Art.renderSoilBagSVG(76)}
                     <span>土壤包</span>
                   </button>`
                : ''
            }

            <div class="gf-wb-center-pot ${hlPotForSoil || hlPotForTrowel ? 'gf-highlight' : ''}" id="wb-center-pot">
              ${
                wb.phase === 'transplant'
                  ? `<div class="gf-drop-zone ${hlDropZone ? 'gf-highlight' : ''}" id="gf-drop-zone">拖曳植物到這裡</div>`
                  : ''
              }
              ${
                plant
                  ? `<div class="gf-wb-plant-layer">${Art.renderPlantSVG(plant, { size: 150 })}</div>`
                  : ''
              }
              ${
                wb.phase === 'trim' && wb.trimSub === 'needDot'
                  ? `<button class="gf-trim-dot ${hlTrimDot ? 'gf-highlight' : ''}" id="wb-trim-dot" style="top:34px;right:48px;" title="點擊修剪">●</button>`
                  : ''
              }
              <div class="gf-wb-pot-layer">
                ${
                  pot
                    ? Art.renderPotSVG(pot, { size: 152, hasSoil: wb.hasSoil })
                    : `<div style="padding:18px 20px;border-radius:18px;border:3px dashed #4A3426;background:rgba(255,248,234,0.75);font-weight:900;font-size:14px;">請從左側挑選花盆</div>`
                }
              </div>
            </div>

            ${
              showTools
                ? `<button class="gf-wb-tool ${wb.soilStep === 'needPotForTrowel' ? 'armed' : ''} ${hlTrowel ? 'gf-highlight' : ''} ${wb.soilStep !== 'needTrowel' && wb.soilStep !== 'needPotForTrowel' ? 'disabled' : ''}" id="wb-trowel">
                     ${Art.renderTrowelSVG(76)}
                     <span>鏟子</span>
                   </button>`
                : ''
            }
          </div>
        </div>
      </div>
      <div class="gf-nav-bar">
        <button class="gf-btn gf-btn-sm gf-btn-amber" id="wb-btn-back-shop">💐 返回花店 ${wb.locked ? '🔒' : ''}</button>
      </div>
    `;

    // Bind back button (respects crafting lock!)
    root.querySelector('#wb-btn-back-shop').onclick = () => {
      window.GF.Router.go('shop');
    };

    // Bind pot selection
    root.querySelectorAll('[data-pick-pot]').forEach((btn) => {
      btn.onclick = () => {
        if (wb.phase !== 'pickPot') return;
        if (S.harvestedPlants.length === 0) {
          window.GF.Toast('你還沒有待移植植物！先去「花圃」收成再來製作吧～', 'warn');
          return;
        }
        wb.potId = btn.dataset.pickPot;
        wb.phase = 'soil';
        wb.soilStep = 'needSoilBag';
        wb.locked = true; // Lock Workbench while crafting is in progress!
        wb.tutStageSnapshot = S.tutorialStage;
        window.GF.Audio.SFX.click();
        render(root);
      };
    });

    // Bind soil bag
    const soilBag = root.querySelector('#wb-soil-bag');
    if (soilBag) {
      soilBag.onclick = () => {
        if (wb.soilStep === 'needSoilBag') {
          wb.soilStep = 'needPotForSoil';
          window.GF.Audio.SFX.click();
          render(root);
        }
      };
    }

    // Bind trowel
    const trowel = root.querySelector('#wb-trowel');
    if (trowel) {
      trowel.onclick = () => {
        if (wb.soilStep === 'needTrowel') {
          wb.soilStep = 'needPotForTrowel';
          window.GF.Audio.SFX.click();
          render(root);
        }
      };
    }

    // Bind center pot interactions
    const centerPot = root.querySelector('#wb-center-pot');
    if (centerPot) {
      centerPot.onclick = () => {
        if (wb.phase === 'soil' && wb.soilStep === 'needPotForSoil') {
          wb.hasSoil = true;
          wb.soilStep = 'needTrowel';
          window.GF.Audio.SFX.soil();
          render(root);
        } else if (wb.phase === 'soil' && wb.soilStep === 'needPotForTrowel') {
          window.GF.Audio.SFX.soil();
          startRhythmChallenge();
        }
      };
    }

    // Rhythm pad
    const rhythmTap = root.querySelector('#gf-rhythm-tap');
    if (rhythmTap) {
      rhythmTap.onclick = handleRhythmTap;
    }
    const rhythmReplay = root.querySelector('#gf-rhythm-replay');
    if (rhythmReplay) {
      rhythmReplay.onclick = () => {
        window.GF.Audio.SFX.click();
        startRhythmChallenge();
      };
    }

    // Transplant drag items
    root.querySelectorAll('[data-drag-uid]').forEach((el) => {
      attachPlantDrag(el, el.dataset.dragUid, el.dataset.dragPid);
    });

    // Trim yellow dot
    const trimDot = root.querySelector('#wb-trim-dot');
    if (trimDot) {
      trimDot.onclick = (e) => {
        e.stopPropagation();
        wb.trimSub = 'playing';
        wb.trimGrades = [];
        setupTrimRound(0);
        window.GF.Audio.SFX.click();
        render(root);
        startTrimLoop();
      };
    }

    // Trim button & track click & Spacebar
    const trimBtn = root.querySelector('#gf-trim-btn');
    if (trimBtn) trimBtn.onclick = handleTrimStrike;
    const trimTrack = root.querySelector('#gf-trim-track');
    if (trimTrack) trimTrack.onclick = handleTrimStrike;

    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
    if (wb.phase === 'trim' && wb.trimSub === 'playing') {
      keyHandler = (ev) => {
        if (ev.code === 'Space') {
          ev.preventDefault();
          handleTrimStrike();
        }
      };
      window.addEventListener('keydown', keyHandler);
    }
  }

  function renderWorkbench(root) {
    const S = window.GF.Store.getState();
    if (!wb || !wb.locked) {
      resetWB();
      wb.tutStageSnapshot = S.tutorialStage;
    }
    render(root);
  }

  window.GF.Workbench = {
    renderWorkbench,
    isLocked,
    clearWBAsync,
    forceReset() {
      resetWB();
      wb.tutStageSnapshot = window.GF.Store.getState().tutorialStage;
    },
  };
})();
