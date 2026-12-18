(function () {
  window.GF = window.GF || {};

  let selectedSeedId = null;
  let gardenTimer = null;

  function clearTimers() {
    if (gardenTimer) {
      clearInterval(gardenTimer);
      gardenTimer = null;
    }
  }

  function navBarHTML(items) {
    return `<div class="gf-nav-bar">
      ${items.map((it) => `<button class="gf-btn gf-btn-sm ${it.cls || ''}" data-go="${it.to}">${it.label}</button>`).join('')}
    </div>`;
  }

  function bindNav(container) {
    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.onclick = () => window.GF.Router.go(btn.dataset.go);
    });
  }

  // === 1. 首頁（主角 DD 僅在此出現） ===
  function renderHome(root) {
    clearTimers();
    const AM = window.GF.AssetManifest;
    root.innerHTML = `
      <div class="gf-home">
        <div class="gf-home-logo">
          <h1>🌿 綠手指丁丁</h1>
          <p>Green Finger Ting-Ting · 義大利街角手作花店</p>
        </div>
        <div class="gf-home-hero">
          <div class="gf-dd-wrap">
            <div class="gf-dd-bubble">Ciao！今天想先去哪裡呢？</div>
            <img class="gf-dd-img" src="${AM.characters.DD}" alt="丁丁" />
          </div>
          <div class="gf-home-menu">
            <button class="gf-btn gf-btn-amber" data-go="shop">💐 花店</button>
            <button class="gf-btn gf-btn-terra" data-go="workbench">🪴 工作臺</button>
            <button class="gf-btn gf-btn-olive" data-go="garden">🌱 花圃</button>
            <button class="gf-btn gf-btn-sky" data-go="street">🏘 街上</button>
          </div>
        </div>
      </div>
    `;
    bindNav(root);
  }

  // === 2. 花店 ===
  function renderShop(root) {
    clearTimers();
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const AM = window.GF.AssetManifest;
    const Art = window.GF.Art;
    window.GF.Store.ensureOrders();

    const decorBonusPct = Math.round(window.GF.Store.getDecorationBonus() * 100);
    const decorPositions = {
      dec_bunting: 'top:2px;left:50%;transform:translateX(-50%);',
      dec_lantern: 'top:48px;right:24%;',
      dec_cat_cushion: 'bottom:78px;left:18%;',
      dec_herb_rack: 'top:88px;left:12%;',
      dec_music_box: 'bottom:82px;right:12%;',
      dec_gold_sign: 'top:54px;left:42%;',
    };

    const placedDecors = S.decorations.map((id) => {
      const dec = D.DECORATION_MAP[id];
      if (!dec) return '';
      return `<div class="gf-decor-placed" style="${decorPositions[id] || ''}">${Art.renderDecorIconSVG(dec.icon, id === 'dec_bunting' ? 180 : 68)}</div>`;
    }).join('');

    const ordersHTML = S.orders.map((ord) => {
      const plant = D.PLANT_MAP[ord.plantId];
      if (!plant) return '';
      const matchingProd = S.pottedProducts.find((pp) => pp.plantId === ord.plantId);
      const rar = D.RARITIES[plant.rarity];
      return `
        <div class="gf-order-card">
          <img class="gf-order-avatar" src="${AM.customers[ord.customerId]}" alt="${ord.customerName}" />
          <div class="gf-order-info">
            <div class="gf-order-name">${ord.customerName} <span class="gf-badge gf-badge-${plant.rarity}">${rar.name}·${plant.name}</span></div>
            <div class="gf-order-msg">${ord.message}</div>
            <div class="gf-order-actions">
              ${
                !ord.accepted
                  ? `<button class="gf-btn gf-btn-sm gf-btn-sky" data-accept="${ord.id}">接取訂單</button>`
                  : matchingProd
                  ? `<button class="gf-btn gf-btn-sm gf-btn-amber" data-deliver="${ord.id}" data-prod="${matchingProd.uid}">交付並收款 (+${Math.round(matchingProd.price * (1 + ord.bonusRate + window.GF.Store.getDecorationBonus()))}G)</button>`
                  : `<span class="gf-badge gf-badge-perm">已接單 · 需製作「${plant.name}」盆栽</span>`
              }
            </div>
          </div>
        </div>
      `;
    }).join('');

    const productsHTML = S.pottedProducts.length === 0
      ? `<div style="text-align:center;padding:24px 8px;color:#755844;font-weight:800;">
           成品架空空的～<br/>去「工作臺」製作漂亮的盆栽吧！
         </div>`
      : S.pottedProducts.map((pp) => {
          const plant = D.PLANT_MAP[pp.plantId];
          const pot = D.POT_MAP[pp.potId];
          const saleVal = Math.round(pp.price * (1 + window.GF.Store.getDecorationBonus()));
          return `
            <div class="gf-product-card">
              <div class="gf-potted-thumb">
                <div class="plant-layer">${Art.renderPlantSVG(plant, { size: 46 })}</div>
                <div class="pot-layer">${Art.renderPotSVG(pot, { size: 44, hasSoil: true })}</div>
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:900;font-size:13px;">${pot.name} × ${plant.name}</div>
                <div style="font-size:11px;color:#755844;">鋪土 ${pp.soilGrade} · 修剪 ${pp.trimGrade}</div>
                <div style="display:flex;align-items:center;gap:6px;margin-top:4px;">
                  <button class="gf-btn gf-btn-sm gf-btn-olive" data-direct-sell="${pp.uid}">零售 ${saleVal}G</button>
                </div>
              </div>
            </div>
          `;
        }).join('');

    root.innerHTML = `
      <div class="gf-shop-wrap">
        <div class="gf-shop-decors">${placedDecors}</div>
        <div class="gf-shop-panels">
          <div class="gf-panel">
            <div class="gf-panel-title">
              <span>📋 顧客訂單</span>
              <span class="gf-badge gf-badge-perm">裝飾加成 +${decorBonusPct}%</span>
            </div>
            <div class="gf-scroll-list">${ordersHTML}</div>
          </div>
          <div class="gf-panel">
            <div class="gf-panel-title">
              <span>🪴 成品架 (${S.pottedProducts.length})</span>
              <button class="gf-btn gf-btn-sm gf-btn-terra" data-go="workbench">去製作</button>
            </div>
            <div class="gf-scroll-list">${productsHTML}</div>
          </div>
        </div>
      </div>
      ${navBarHTML([
        { to: 'home', label: '🏠 首頁' },
        { to: 'workbench', label: '🪴 工作臺', cls: 'gf-btn-terra' },
        { to: 'garden', label: '🌱 花圃', cls: 'gf-btn-olive' },
        { to: 'street', label: '🏘 街上', cls: 'gf-btn-sky' },
      ])}
    `;

    bindNav(root);

    root.querySelectorAll('[data-accept]').forEach((btn) => {
      btn.onclick = () => {
        const ord = S.orders.find((o) => o.id === btn.dataset.accept);
        if (!ord) return;
        ord.accepted = true;
        window.GF.Audio.SFX.click();
        window.GF.Toast(`已接下 ${ord.customerName} 的訂單！`, 'good');
        window.GF.Store.emit();
        renderShop(root);
      };
    });

    root.querySelectorAll('[data-deliver]').forEach((btn) => {
      btn.onclick = () => {
        const ordIdx = S.orders.findIndex((o) => o.id === btn.dataset.deliver);
        const prodIdx = S.pottedProducts.findIndex((p) => p.uid === btn.dataset.prod);
        if (ordIdx < 0 || prodIdx < 0) return;
        const ord = S.orders[ordIdx];
        const prod = S.pottedProducts[prodIdx];
        const total = Math.round(prod.price * (1 + ord.bonusRate + window.GF.Store.getDecorationBonus()));
        S.coins += total;
        S.stats.sold += 1;
        S.pottedProducts.splice(prodIdx, 1);
        S.orders.splice(ordIdx, 1);
        S.orders.push(window.GF.Store.generateOrder());
        window.GF.Audio.SFX.coin();
        window.GF.Toast(`${ord.customerName} 超滿意！獲得 ${total}G（含訂單獎勵）`, 'good');
        window.GF.Store.emit();
        renderShop(root);
      };
    });

    root.querySelectorAll('[data-direct-sell]').forEach((btn) => {
      btn.onclick = () => {
        const prodIdx = S.pottedProducts.findIndex((p) => p.uid === btn.dataset.directSell);
        if (prodIdx < 0) return;
        const prod = S.pottedProducts[prodIdx];
        const total = Math.round(prod.price * (1 + window.GF.Store.getDecorationBonus()));
        S.coins += total;
        S.stats.sold += 1;
        S.pottedProducts.splice(prodIdx, 1);
        window.GF.Audio.SFX.coin();
        window.GF.Toast(`盆栽已售出！獲得 ${total}G`, 'good');
        window.GF.Store.emit();
        renderShop(root);
      };
    });
  }

  // === 3. 花圃 ===
  function renderGarden(root) {
    clearTimers();
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const Art = window.GF.Art;

    const seedIds = Object.keys(S.seeds).filter((id) => S.seeds[id] > 0);
    if (selectedSeedId && !S.seeds[selectedSeedId]) selectedSeedId = null;
    if (!selectedSeedId && seedIds.length > 0) selectedSeedId = seedIds[0];

    const sideItems = seedIds.length === 0
      ? `<div style="font-size:12px;text-align:center;color:#755844;padding:12px 4px;font-weight:700;">沒有種子了～<br/>去街上找種子攤販買吧！</div>`
      : seedIds.map((id) => {
          const p = D.PLANT_MAP[id];
          if (!p) return '';
          const rar = D.RARITIES[p.rarity];
          return `
            <button class="gf-side-item ${selectedSeedId === id ? 'selected' : ''}" data-pick-seed="${id}">
              ${Art.renderPlantSVG(p, { size: 52 })}
              <div class="label">${p.name}</div>
              <div class="sub">×${S.seeds[id]} · ${rar.name}</div>
            </button>
          `;
        }).join('');

    function plotsMarkup() {
      const now = window.GF.Store.nowMs();
      return S.plots.map((plot) => {
        if (!plot.plantId) {
          return `<div class="gf-plot-card" data-plot-plant="${plot.id}">
            <div class="gf-plot-status">空花圃</div>
            <div style="font-size:34px;opacity:0.45;">＋</div>
            <div class="gf-plot-status" style="font-size:11px;">點擊種植</div>
          </div>`;
        }
        const plant = D.PLANT_MAP[plot.plantId];
        if (!plot.wateredAt) {
          return `<div class="gf-plot-card" data-plot-card="${plot.id}">
            <div class="gf-plot-status" style="background:#FFF1D6;">${plant.name} · 待澆水</div>
            ${Art.renderPlantSVG(plant, { size: 68, stage: 'seed' })}
            <div class="gf-plot-actions">
              <button class="gf-btn gf-btn-sm gf-btn-sky" data-water="${plot.id}">💧 澆水(1次)</button>
            </div>
          </div>`;
        }
        const totalMs = plant.growSec * 1000;
        const remainMs = Math.max(0, plot.readyAt - now);
        const pct = Math.min(100, Math.round(((totalMs - remainMs) / totalMs) * 100));
        if (remainMs <= 0) {
          return `<div class="gf-plot-card watered ready" data-plot-card="${plot.id}">
            <div class="gf-plot-status" style="background:#FFF0A6;">✨ ${plant.name} 可收成！</div>
            ${Art.renderPlantSVG(plant, { size: 80, stage: 'mature' })}
            <div class="gf-plot-actions">
              <button class="gf-btn gf-btn-sm gf-btn-amber" data-harvest="${plot.id}">🧺 收成</button>
            </div>
          </div>`;
        }
        const remainSec = remainMs / 1000;
        const speedCost = D.getSpeedUpCost(remainSec);
        const stage = pct < 45 ? 'sprout' : 'growing';
        return `<div class="gf-plot-card watered" data-plot-card="${plot.id}">
          <div class="gf-plot-status">${plant.name} · ${window.GF.Store.formatDuration(remainSec)}</div>
          ${Art.renderPlantSVG(plant, { size: 70, stage })}
          <div class="gf-plot-progress"><div style="width:${pct}%"></div></div>
          <div class="gf-plot-actions">
            <button class="gf-btn gf-btn-sm gf-btn-terra" data-speedup="${plot.id}">⚡ 加速 ${speedCost}G</button>
          </div>
        </div>`;
      }).join('');
    }

    root.innerHTML = `
      <div class="gf-garden-layout">
        <aside class="gf-left-sidebar">
          <div class="gf-sidebar-title">🌱 種子選單<br/><span style="font-size:10px;color:#755844;">可滑動 / 滾輪捲動</span></div>
          <div class="gf-sidebar-scroll">${sideItems}</div>
        </aside>
        <div class="gf-plots-area">
          <div class="gf-plots-grid" id="gf-plots-grid">${plotsMarkup()}</div>
        </div>
      </div>
      ${navBarHTML([
        { to: 'shop', label: '💐 返回花店', cls: 'gf-btn-amber' },
        { to: 'workbench', label: '🪴 去工作臺', cls: 'gf-btn-terra' },
      ])}
    `;

    bindNav(root);

    root.querySelectorAll('[data-pick-seed]').forEach((btn) => {
      btn.onclick = () => {
        window.GF.Audio.SFX.click();
        selectedSeedId = btn.dataset.pickSeed;
        renderGarden(root);
      };
    });

    function bindPlotEvents() {
      const grid = root.querySelector('#gf-plots-grid');
      if (!grid) return;

      grid.querySelectorAll('[data-plot-plant]').forEach((el) => {
        el.onclick = () => {
          if (!selectedSeedId || !S.seeds[selectedSeedId]) {
            window.GF.Toast('請先從左側選擇種子（或去種子攤販購買）！', 'warn');
            return;
          }
          const pid = Number(el.dataset.plotPlant);
          const plot = S.plots[pid];
          if (!plot || plot.plantId) return;
          if (!window.GF.Store.consumeSeed(selectedSeedId)) return;
          plot.plantId = selectedSeedId;
          plot.plantedAt = window.GF.Store.nowMs();
          plot.wateredAt = null;
          plot.readyAt = null;
          window.GF.Audio.SFX.plant();
          window.GF.Toast(`已種下「${D.PLANT_MAP[selectedSeedId].name}」，記得澆水 1 次喔！`);
          window.GF.Store.emit();
          renderGarden(root);
        };
      });

      grid.querySelectorAll('[data-water]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const pid = Number(btn.dataset.water);
          const plot = S.plots[pid];
          if (!plot || !plot.plantId || plot.wateredAt) return;
          const plant = D.PLANT_MAP[plot.plantId];
          const now = window.GF.Store.nowMs();
          plot.wateredAt = now;
          plot.readyAt = now + plant.growSec * 1000;
          window.GF.Audio.SFX.water();
          window.GF.Toast(`已澆水！${plant.name} 正在長大中～`);
          window.GF.Store.emit();
          renderGarden(root);
        };
      });

      grid.querySelectorAll('[data-speedup]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const pid = Number(btn.dataset.speedup);
          const plot = S.plots[pid];
          if (!plot || !plot.wateredAt) return;
          const remainSec = Math.max(0, (plot.readyAt - window.GF.Store.nowMs()) / 1000);
          const cost = D.getSpeedUpCost(remainSec);
          if (S.coins < cost) {
            window.GF.Toast(`金幣不足！需要 ${cost}G`, 'warn');
            return;
          }
          S.coins -= cost;
          plot.readyAt = window.GF.Store.nowMs();
          window.GF.Audio.SFX.coin();
          window.GF.Toast('生長加速完成，可以收成囉！', 'good');
          window.GF.Store.emit();
          renderGarden(root);
        };
      });

      grid.querySelectorAll('[data-harvest]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const pid = Number(btn.dataset.harvest);
          const plot = S.plots[pid];
          if (!plot || !plot.plantId) return;
          const plant = D.PLANT_MAP[plot.plantId];
          window.GF.Store.addHarvestedPlant(plant.id);
          S.stats.harvested += 1;

          // Seed drop: Common 50%, Rare/Ultra 20%
          const dropRate = D.RARITIES[plant.rarity].dropRate;
          const dropped = Math.random() < dropRate;
          if (dropped) {
            window.GF.Store.addSeed(plant.id, 1);
          }

          plot.plantId = null;
          plot.plantedAt = null;
          plot.wateredAt = null;
          plot.readyAt = null;
          window.GF.Audio.SFX.harvest();
          window.GF.Toast(
            dropped
              ? `收成「${plant.name}」！幸運掉落 1 顆種子 ✨`
              : `收成「${plant.name}」！已送進工作臺待移植清單`,
            'good'
          );
          window.GF.Store.emit();
          renderGarden(root);
        };
      });
    }

    bindPlotEvents();
    gardenTimer = setInterval(() => {
      const grid = root.querySelector('#gf-plots-grid');
      if (!grid) {
        clearTimers();
        return;
      }
      grid.innerHTML = plotsMarkup();
      bindPlotEvents();
    }, 500);
  }

  // === 4. 街上 ===
  function renderStreet(root) {
    clearTimers();
    const AM = window.GF.AssetManifest;
    root.innerHTML = `
      <div class="gf-street-wrap">
        <div class="gf-street-banner">🏘 義大利陽光街區</div>
        <div class="gf-street-cards">
          <div class="gf-street-card" data-go="potStudio">
            <img src="${AM.characters.B}" alt="花盆工作室老闆" />
            <div class="title">🏺 花盆工作室</div>
            <div class="desc">購買永久解鎖的手工花盆造型</div>
          </div>
          <div class="gf-street-card" data-go="seedStall">
            <img src="${AM.characters.A}" alt="種子攤販老闆" />
            <div class="title">🌙 種子攤販</div>
            <div class="desc">選購一般種子與神秘種子</div>
          </div>
        </div>
      </div>
      ${navBarHTML([
        { to: 'shop', label: '💐 返回花店', cls: 'gf-btn-amber' },
      ])}
    `;
    bindNav(root);
  }

  // === 5. 花盆工作室（含老闆 B） ===
  function renderPotStudio(root) {
    clearTimers();
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const AM = window.GF.AssetManifest;
    const Art = window.GF.Art;

    root.innerHTML = `
      <div class="gf-vendor-layout">
        <div class="gf-vendor-npc">
          <div class="gf-npc-speech">歡迎來到我的窯場！每個花盆只要買一次，就能<strong>永久解鎖</strong>無限使用喔！</div>
          <img src="${AM.characters.B}" alt="製陶師老闆" />
        </div>
        <div class="gf-panel">
          <div class="gf-panel-title"><span>🏺 手工花盆目錄</span><span class="gf-badge gf-badge-perm">已解鎖 ${S.unlockedPots.length}/${D.POTS.length}</span></div>
          <div class="gf-scroll-list">
            <div class="gf-card-grid">
              ${D.POTS.map((pot) => {
                const owned = S.unlockedPots.includes(pot.id);
                const canBuy = S.coins >= pot.price;
                return `<div class="gf-mini-card">
                  ${Art.renderPotSVG(pot, { size: 78 })}
                  <div class="name">${pot.name}</div>
                  <div class="meta">價值倍率 ×${pot.multiplier.toFixed(2)}</div>
                  <div class="meta">${pot.desc}</div>
                  ${
                    owned
                      ? `<span class="gf-badge gf-badge-perm" style="margin-top:6px;">✓ 永久解鎖</span>`
                      : `<button class="gf-btn gf-btn-sm ${canBuy ? 'gf-btn-amber' : ''}" data-buy-pot="${pot.id}" ${canBuy ? '' : 'disabled'} style="margin-top:6px;">
                          ${Art.renderCoinSVG(16)} ${pot.price}
                         </button>`
                  }
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
      ${navBarHTML([
        { to: 'street', label: '🏘 返回街上', cls: 'gf-btn-sky' },
        { to: 'shop', label: '💐 返回花店', cls: 'gf-btn-amber' },
      ])}
    `;
    bindNav(root);

    root.querySelectorAll('[data-buy-pot]').forEach((btn) => {
      btn.onclick = () => {
        const pot = D.POT_MAP[btn.dataset.buyPot];
        if (!pot || S.unlockedPots.includes(pot.id) || S.coins < pot.price) return;
        S.coins -= pot.price;
        S.unlockedPots.push(pot.id);
        window.GF.Audio.SFX.coin();
        window.GF.Toast(`永久解鎖「${pot.name}」！`, 'good');
        window.GF.Store.emit();
        renderPotStudio(root);
      };
    });
  }

  // === 6. 種子攤販（含老闆 A 與神秘種子） ===
  function renderSeedStall(root) {
    clearTimers();
    const S = window.GF.Store.getState();
    const D = window.GF.Data;
    const AM = window.GF.AssetManifest;
    const Art = window.GF.Art;
    const commonSeeds = D.PLANTS.filter((p) => p.rarity === 'common');
    const canMystery = S.coins >= D.MYSTERY_SEED_COST;

    root.innerHTML = `
      <div class="gf-vendor-layout">
        <div class="gf-vendor-npc">
          <div class="gf-npc-speech">噓…想找稀世名花嗎？稀有與極稀有種子<strong>只能透過「神秘種子」</strong>抽出來喔！</div>
          <img src="${AM.characters.A}" alt="種子攤販老闆" />
        </div>
        <div class="gf-panel">
          <div class="gf-panel-title"><span>🌙 種子攤販</span></div>
          <div class="gf-mystery-banner">
            <div style="display:flex;align-items:center;gap:10px;">
              ${Art.renderMysterySeedSVG(58)}
              <div>
                <h3>✨ 神秘種子</h3>
                <p>稀有 ${Math.round(D.MYSTERY_ODDS.rare * 100)}% ／ 極稀有 ${Math.round(D.MYSTERY_ODDS.ultra * 100)}%（四季精選池）</p>
              </div>
            </div>
            <button class="gf-btn gf-btn-amber" id="btn-buy-mystery" ${canMystery ? '' : 'disabled'}>
              ${Art.renderCoinSVG(18)} ${D.MYSTERY_SEED_COST} 抽取
            </button>
          </div>
          <div class="gf-scroll-list">
            <div class="gf-card-grid">
              ${commonSeeds.map((p) => {
                const canBuy = S.coins >= p.seedPrice;
                const ownCnt = S.seeds[p.id] || 0;
                return `<div class="gf-mini-card">
                  ${Art.renderPlantSVG(p, { size: 70 })}
                  <div class="name">${p.name}</div>
                  <div class="meta">生長 ${p.growSec}秒 · 持有 ×${ownCnt}</div>
                  <button class="gf-btn gf-btn-sm ${canBuy ? 'gf-btn-olive' : ''}" data-buy-seed="${p.id}" ${canBuy ? '' : 'disabled'} style="margin-top:6px;">
                    ${Art.renderCoinSVG(16)} ${p.seedPrice}
                  </button>
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
      ${navBarHTML([
        { to: 'street', label: '🏘 返回街上', cls: 'gf-btn-sky' },
        { to: 'shop', label: '💐 返回花店', cls: 'gf-btn-amber' },
      ])}
    `;
    bindNav(root);

    root.querySelector('#btn-buy-mystery').onclick = () => {
      if (S.coins < D.MYSTERY_SEED_COST) return;
      S.coins -= D.MYSTERY_SEED_COST;
      const isUltra = Math.random() < D.MYSTERY_ODDS.ultra;
      const pool = D.PLANTS.filter((p) => p.rarity === (isUltra ? 'ultra' : 'rare'));
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      const isNew = !S.discoveredSeeds.includes(chosen.id);
      window.GF.Store.addSeed(chosen.id, 1);
      window.GF.Audio.SFX.mystery();
      window.GF.Store.emit();
      renderSeedStall(root);
      window.GF.Modals.openMysteryReveal(chosen, isNew);
    };

    root.querySelectorAll('[data-buy-seed]').forEach((btn) => {
      btn.onclick = () => {
        const p = D.PLANT_MAP[btn.dataset.buySeed];
        if (!p || S.coins < p.seedPrice) return;
        S.coins -= p.seedPrice;
        window.GF.Store.addSeed(p.id, 1);
        window.GF.Audio.SFX.coin();
        window.GF.Toast(`購入「${p.name}」種子 ×1！`, 'good');
        window.GF.Store.emit();
        renderSeedStall(root);
      };
    });
  }

  window.GF.Scenes = {
    renderHome,
    renderShop,
    renderGarden,
    renderStreet,
    renderPotStudio,
    renderSeedStall,
    clearTimers,
  };
})();
