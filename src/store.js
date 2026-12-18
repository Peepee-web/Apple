(function () {
  window.GF = window.GF || {};

  const STORAGE_KEY = 'green_finger_ting_ting_save_v1';
  const PLOT_COUNT = 6;
  const ORDER_COUNT = 3;

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createEmptyPlots() {
    const plots = [];
    for (let i = 0; i < PLOT_COUNT; i++) {
      plots.push({
        id: i,
        plantId: null,
        plantedAt: null,
        wateredAt: null,
        readyAt: null,
      });
    }
    return plots;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateOrder(state, excludeCustomers) {
    const D = window.GF.Data;
    const AM = window.GF.AssetManifest;
    const pool = AM.customerIds.filter((id) => !(excludeCustomers || []).includes(id));
    const customerId = pickRandom(pool.length ? pool : AM.customerIds);

    // Favor plants the player already owns/discovered, plus occasional common plants
    const commonPlants = D.PLANTS.filter((p) => p.rarity === 'common');
    const discoveredRare = D.PLANTS.filter((p) => p.rarity !== 'common' && state.discoveredSeeds.includes(p.id));
    let chosenPlant;
    if (discoveredRare.length > 0 && Math.random() < 0.35) {
      chosenPlant = pickRandom(discoveredRare);
    } else {
      chosenPlant = pickRandom(commonPlants);
    }

    const lines = [
      `想買一盆可愛的「${chosenPlant.name}」放窗邊！`,
      `聽說你手藝很好，能幫我配一盆「${chosenPlant.name}」嗎？`,
      `今天心情真好，想帶走一盆「${chosenPlant.name}」～`,
      `朋友搬新家，想送他一盆漂亮的「${chosenPlant.name}」！`,
    ];

    return {
      id: uid('ord'),
      customerId,
      customerName: window.GF.CUSTOMER_NAMES[customerId] || '街角鄰居',
      plantId: chosenPlant.id,
      message: pickRandom(lines),
      accepted: false,
      bonusRate: 0.25, // +25% bonus on matching exact order
    };
  }

  function createInitialState() {
    const s = {
      version: 1,
      coins: 150,
      timeOffsetMs: 0, // Dev fast-forward offset
      seasonOverride: null,
      seeds: {
        c_sunflower: 3,
        c_daisy: 2,
        c_tulip: 1,
      },
      discoveredSeeds: ['c_sunflower', 'c_daisy', 'c_tulip'],
      unlockedPots: ['pot_classic'],
      decorations: [],
      harvestedPlants: [
        { uid: uid('hp'), plantId: 'c_sunflower' },
        { uid: uid('hp'), plantId: 'c_daisy' },
        { uid: uid('hp'), plantId: 'c_tulip' },
        { uid: uid('hp'), plantId: 'c_sunflower' },
      ],
      pottedProducts: [], // finished crafted potted plants ready to sell
      plots: createEmptyPlots(),
      orders: [],
      tutorialStage: 1, // 1..4, 5 = completed
      muted: false,
      stats: {
        crafted: 0,
        sold: 0,
        harvested: 0,
      },
    };
    ensureOrders(s);
    return s;
  }

  function ensureOrders(s) {
    while (s.orders.length < ORDER_COUNT) {
      const used = s.orders.map((o) => o.customerId);
      s.orders.push(generateOrder(s, used));
    }
  }

  let state = null;
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const base = createInitialState();
          state = Object.assign(base, parsed);
          state.seeds = Object.assign({}, parsed.seeds || base.seeds);
          state.stats = Object.assign(base.stats, parsed.stats || {});
          if (!Array.isArray(state.plots) || state.plots.length !== PLOT_COUNT) {
            state.plots = createEmptyPlots();
          }
          if (!Array.isArray(state.orders)) state.orders = [];
          ensureOrders(state);
          return state;
        }
      }
    } catch (e) {
      console.warn('Save load failed:', e);
    }
    state = createInitialState();
    save();
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Save failed:', e);
    }
  }

  function nowMs() {
    return Date.now() + (state ? state.timeOffsetMs || 0 : 0);
  }

  function emit() {
    save();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getDecorationBonus() {
    const D = window.GF.Data;
    return state.decorations.reduce((sum, id) => {
      const d = D.DECORATION_MAP[id];
      return sum + (d ? d.bonus : 0);
    }, 0);
  }

  function discoverSeed(plantId) {
    if (!state.discoveredSeeds.includes(plantId)) {
      state.discoveredSeeds.push(plantId);
      return true;
    }
    return false;
  }

  function addSeed(plantId, count) {
    count = count || 1;
    state.seeds[plantId] = (state.seeds[plantId] || 0) + count;
    discoverSeed(plantId);
  }

  function consumeSeed(plantId) {
    if ((state.seeds[plantId] || 0) <= 0) return false;
    state.seeds[plantId] -= 1;
    if (state.seeds[plantId] === 0) delete state.seeds[plantId];
    return true;
  }

  function addHarvestedPlant(plantId) {
    state.harvestedPlants.push({ uid: uid('hp'), plantId });
  }

  function removeHarvestedPlant(hpUid) {
    const idx = state.harvestedPlants.findIndex((x) => x.uid === hpUid);
    if (idx >= 0) return state.harvestedPlants.splice(idx, 1)[0];
    return null;
  }

  function addPottedProduct(prod) {
    const item = Object.assign({ uid: uid('pp'), createdAt: nowMs() }, prod);
    state.pottedProducts.push(item);
    state.stats.crafted += 1;
    return item;
  }

  function formatDuration(sec) {
    sec = Math.max(0, Math.ceil(sec));
    if (sec >= 3600) {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      return `${h}時${m}分`;
    }
    if (sec >= 60) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}分${String(s).padStart(2, '0')}秒`;
    }
    return `${sec}秒`;
  }

  window.GF.Store = {
    PLOT_COUNT,
    load,
    save,
    emit,
    subscribe,
    getState: () => state,
    nowMs,
    getDecorationBonus,
    discoverSeed,
    addSeed,
    consumeSeed,
    addHarvestedPlant,
    removeHarvestedPlant,
    addPottedProduct,
    generateOrder: () => generateOrder(state, state.orders.map((o) => o.customerId)),
    ensureOrders: () => ensureOrders(state),
    formatDuration,
    uid,
    resetTutorial() {
      state.tutorialStage = 1;
      // Ensure player has at least 4 starter plants so all 4 stages can be played immediately
      while (state.harvestedPlants.length < 4) {
        addHarvestedPlant(state.harvestedPlants.length % 2 === 0 ? 'c_sunflower' : 'c_daisy');
      }
      emit();
    },
    fastForwardOneHour() {
      state.timeOffsetMs = (state.timeOffsetMs || 0) + 3600 * 1000;
      emit();
    },
    addDevCoins(amount) {
      state.coins += amount || 500;
      emit();
    },
    hardReset() {
      state = createInitialState();
      emit();
    },
  };
})();
