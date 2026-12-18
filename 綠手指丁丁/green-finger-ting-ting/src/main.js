(function () {
  window.GF = window.GF || {};

  let currentScene = 'home';

  function showToast(msg, type) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'gf-toast ' + (type || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }
  window.GF.Toast = showToast;

  function renderHUD() {
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const Art = window.GF.Art;
    const seasonId = S.seasonOverride || D.getCurrentSeason();
    const sea = D.SEASONS[seasonId];

    document.getElementById('hud-coins').innerHTML = `${Art.renderCoinSVG(20)} <span>${S.coins}</span>`;
    document.getElementById('hud-season').innerHTML = `<span>${sea.short}季</span>`;
    document.getElementById('hud-season').style.background = sea.bg;

    const audioBtn = document.getElementById('btn-audio');
    audioBtn.textContent = window.GF.Audio.isMuted() ? '🔇' : '🔊';

    document.getElementById('drawer-stats').innerHTML =
      `已發現種子：${S.discoveredSeeds.length}/${D.PLANTS.length} · 已解鎖花盆：${S.unlockedPots.length}/${D.POTS.length}<br/>已售出盆栽：${S.stats.sold} · 教學階段：${S.tutorialStage <= 4 ? S.tutorialStage + '/4' : '已完成'}`;

    const devInfo = document.getElementById('dev-info');
    if (devInfo) {
      const offsetHr = Math.round(((S.timeOffsetMs || 0) / 3600000) * 10) / 10;
      devInfo.textContent = `時間偏移：+${offsetHr} hr\n教學階段：${S.tutorialStage <= 4 ? S.tutorialStage + '/4' : '完成'}`;
    }
  }

  function closeDrawer() {
    document.getElementById('menu-drawer').classList.add('hidden');
    document.getElementById('drawer-backdrop').classList.add('hidden');
  }

  function openDrawer() {
    document.getElementById('menu-drawer').classList.remove('hidden');
    document.getElementById('drawer-backdrop').classList.remove('hidden');
  }

  function go(scene) {
    window.GF.Audio.unlock();
    // Enforce Workbench lock while crafting is in progress!
    if (currentScene === 'workbench' && scene !== 'workbench' && window.GF.Workbench.isLocked()) {
      window.GF.Audio.SFX.locked();
      showToast('盆栽製作中，完成後才能離開喔！🔒', 'warn');
      const stage = document.querySelector('.gf-wb-stage');
      if (stage) {
        stage.classList.remove('gf-shake');
        void stage.offsetWidth;
        stage.classList.add('gf-shake');
      }
      return;
    }

    currentScene = scene;
    closeDrawer();
    window.GF.Scenes.clearTimers();
    if (scene !== 'workbench') {
      window.GF.Workbench.clearWBAsync();
    }

    const bg = document.getElementById('scene-bg');
    const root = document.getElementById('scene-root');
    const bgs = window.GF.AssetManifest.backgrounds;
    bg.style.backgroundImage = `url("${encodeURI(bgs[scene] || bgs.home)}")`;

    window.GF.Audio.SFX.click();
    switch (scene) {
      case 'home': window.GF.Scenes.renderHome(root); break;
      case 'shop': window.GF.Scenes.renderShop(root); break;
      case 'garden': window.GF.Scenes.renderGarden(root); break;
      case 'workbench': window.GF.Workbench.renderWorkbench(root); break;
      case 'street': window.GF.Scenes.renderStreet(root); break;
      case 'potStudio': window.GF.Scenes.renderPotStudio(root); break;
      case 'seedStall': window.GF.Scenes.renderSeedStall(root); break;
      default: window.GF.Scenes.renderHome(root); break;
    }
    renderHUD();
  }

  window.GF.Router = {
    go,
    getScene: () => currentScene,
  };

  function bindGlobalUI() {
    document.getElementById('btn-hamburger').onclick = () => {
      window.GF.Audio.unlock();
      window.GF.Audio.SFX.click();
      openDrawer();
    };
    document.getElementById('btn-drawer-close').onclick = closeDrawer;
    document.getElementById('drawer-backdrop').onclick = closeDrawer;

    document.getElementById('btn-book').onclick = () => {
      window.GF.Audio.unlock();
      window.GF.Audio.SFX.click();
      window.GF.Modals.openEncyclopedia();
    };

    document.getElementById('btn-audio').onclick = () => {
      window.GF.Audio.unlock();
      const next = !window.GF.Audio.isMuted();
      window.GF.Audio.setMuted(next);
      window.GF.Store.getState().muted = next;
      window.GF.Store.save();
      renderHUD();
    };

    document.getElementById('btn-dev').onclick = () => {
      window.GF.Audio.SFX.click();
      document.getElementById('dev-panel').classList.toggle('hidden');
      renderHUD();
    };

    document.getElementById('dev-ff-hour').onclick = () => {
      window.GF.Store.fastForwardOneHour();
      window.GF.Audio.SFX.good();
      showToast('⏩ 時間已快轉 +1 小時！', 'good');
      if (currentScene === 'garden') go('garden');
    };

    document.getElementById('dev-reset-tut').onclick = () => {
      window.GF.Store.resetTutorial();
      window.GF.Workbench.forceReset();
      window.GF.Audio.SFX.click();
      showToast('🎓 已重置新手教學至第 1 階段！', 'good');
      if (currentScene === 'workbench') go('workbench');
    };

    document.getElementById('dev-add-coins').onclick = () => {
      window.GF.Store.addDevCoins(500);
      window.GF.Audio.SFX.coin();
      showToast('💰 已加入測試金幣 +500G', 'good');
    };

    document.getElementById('dev-reset-all').onclick = () => {
      window.GF.Workbench.forceReset();
      window.GF.Store.hardReset();
      showToast('↺ 已重置所有存檔資料');
      go('home');
    };

    document.querySelectorAll('.gf-drawer-item[data-modal]').forEach((btn) => {
      btn.onclick = () => {
        closeDrawer();
        window.GF.Audio.SFX.click();
        const m = btn.dataset.modal;
        if (m === 'encyclopedia') window.GF.Modals.openEncyclopedia();
        else if (m === 'warehouse') window.GF.Modals.openWarehouse();
        else if (m === 'decorShop') window.GF.Modals.openDecorShop();
      };
    });

    document.querySelectorAll('.gf-drawer-item[data-nav]').forEach((btn) => {
      btn.onclick = () => go(btn.dataset.nav);
    });

    // Close modal when clicking backdrop
    document.getElementById('modal-root').addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') {
        window.GF.Modals.closeModal();
      }
    });

    // Unlock audio on first interaction
    document.body.addEventListener('pointerdown', () => window.GF.Audio.unlock(), { once: true });
  }

  function init() {
    const state = window.GF.Store.load();
    window.GF.Audio.setMuted(!!state.muted);
    window.GF.Store.subscribe(renderHUD);
    bindGlobalUI();
    go('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
