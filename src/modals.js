(function () {
  window.GF = window.GF || {};

  function getRoot() {
    return {
      backdrop: document.getElementById('modal-root'),
      card: document.getElementById('modal-card'),
    };
  }

  function closeModal() {
    const { backdrop, card } = getRoot();
    backdrop.classList.add('hidden');
    card.innerHTML = '';
  }

  function openHTML(title, bodyHTML, onBind) {
    const { backdrop, card } = getRoot();
    card.innerHTML = `
      <div class="gf-modal-head">
        <div class="gf-modal-title">${title}</div>
        <button class="gf-close-btn" id="gf-modal-x">✕</button>
      </div>
      <div class="gf-modal-body">${bodyHTML}</div>
    `;
    backdrop.classList.remove('hidden');
    card.querySelector('#gf-modal-x').onclick = () => {
      window.GF.Audio.SFX.click();
      closeModal();
    };
    if (onBind) onBind(card);
  }

  // === 種子百科 ===
  let encFilter = 'all';
  function openEncyclopedia() {
    const D = window.GF.Data;
    const S = window.GF.Store.getState();
    const Art = window.GF.Art;

    const total = D.PLANTS.length;
    const found = S.discoveredSeeds.length;

    const tabs = [
      { id: 'all', label: `全部 (${found}/${total})` },
      { id: 'common', label: '一般' },
      { id: 'spring', label: '春季稀有/極稀有' },
      { id: 'summer', label: '夏季稀有/極稀有' },
      { id: 'autumn', label: '秋季稀有/極稀有' },
      { id: 'winter', label: '冬季稀有/極稀有' },
    ];

    const list = D.PLANTS.filter((p) => {
      if (encFilter === 'all') return true;
      if (encFilter === 'common') return p.rarity === 'common';
      return p.season === encFilter && p.rarity !== 'common';
    });

    const body = `
      <div class="gf-tabs">
        ${tabs.map((t) => `<button class="gf-tab ${encFilter === t.id ? 'active' : ''}" data-filter="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="gf-card-grid">
        ${list.map((p) => {
          const unlocked = S.discoveredSeeds.includes(p.id);
          const rar = D.RARITIES[p.rarity];
          const sea = D.SEASONS[p.season];
          const svg = Art.renderPlantSVG(p, { size: 78, silhouette: !unlocked });
          if (!unlocked) {
            return `<div class="gf-mini-card locked">
              ${svg}
              <div class="name">？？？</div>
              <div>
                <span class="gf-badge gf-badge-${p.rarity}">${rar.name}</span>
                <span class="gf-badge" style="background:${sea.bg}">${sea.short}</span>
              </div>
              <div class="meta">${p.rarity === 'common' ? '種子攤販購入' : '神秘種子抽取'}</div>
            </div>`;
          }
          return `<div class="gf-mini-card">
            ${svg}
            <div class="name">${p.name}</div>
            <div>
              <span class="gf-badge gf-badge-${p.rarity}">${rar.name}</span>
              <span class="gf-badge" style="background:${sea.bg}">${sea.short}</span>
            </div>
            <div class="meta">價值 ${p.baseValue}G · ${window.GF.Store.formatDuration(p.growSec)}</div>
            <div class="meta">${p.desc}</div>
          </div>`;
        }).join('')}
      </div>
    `;

    openHTML('📖 種子百科', body, (card) => {
      card.querySelectorAll('[data-filter]').forEach((btn) => {
        btn.onclick = () => {
          window.GF.Audio.SFX.click();
          encFilter = btn.dataset.filter;
          openEncyclopedia();
        };
      });
    });
  }

  // === 倉庫（種子顯示數量；花盆為永久解鎖制，不計消耗數量） ===
  let whTab = 'seeds';
  function openWarehouse() {
    const D = window.GF.Data;
    const S = window.GF.Store.getState();
    const Art = window.GF.Art;

    const seedEntries = Object.keys(S.seeds).filter((id) => S.seeds[id] > 0);
    const body = `
      <div class="gf-tabs">
        <button class="gf-tab ${whTab === 'seeds' ? 'active' : ''}" data-whtab="seeds">🌱 種子 (${seedEntries.length}種)</button>
        <button class="gf-tab ${whTab === 'pots' ? 'active' : ''}" data-whtab="pots">🪴 花盆 (${S.unlockedPots.length}/${D.POTS.length} 永久解鎖)</button>
        <button class="gf-tab ${whTab === 'plants' ? 'active' : ''}" data-whtab="plants">💐 待移植 (${S.harvestedPlants.length})</button>
      </div>
      ${
        whTab === 'seeds'
          ? seedEntries.length === 0
            ? `<p style="text-align:center;color:#755844;font-weight:700;">目前沒有種子，去街上的「種子攤販」逛逛吧！</p>`
            : `<div class="gf-card-grid">${seedEntries.map((id) => {
                const p = D.PLANT_MAP[id];
                if (!p) return '';
                const rar = D.RARITIES[p.rarity];
                return `<div class="gf-mini-card">
                  ${Art.renderPlantSVG(p, { size: 70 })}
                  <div class="name">${p.name}</div>
                  <span class="gf-badge gf-badge-${p.rarity}">${rar.name}</span>
                  <div style="font-size:16px;font-weight:900;margin-top:2px;">× ${S.seeds[id]}</div>
                </div>`;
              }).join('')}</div>`
          : whTab === 'pots'
          ? `<div style="margin-bottom:10px;font-size:12px;font-weight:800;color:#755844;">花盆為「永久解鎖制」，製作盆栽不會消耗數量。</div>
             <div class="gf-card-grid">${D.POTS.map((pot) => {
               const owned = S.unlockedPots.includes(pot.id);
               return `<div class="gf-mini-card ${owned ? '' : 'locked'}">
                 <div style="${owned ? '' : 'filter:grayscale(1) opacity(0.55);'}">${Art.renderPotSVG(pot, { size: 74 })}</div>
                 <div class="name">${pot.name}</div>
                 ${owned ? `<span class="gf-badge gf-badge-perm">✓ 永久解鎖</span>` : `<span class="gf-badge">未解鎖</span>`}
                 <div class="meta">價值加成 ×${pot.multiplier.toFixed(2)}</div>
               </div>`;
             }).join('')}</div>`
          : S.harvestedPlants.length === 0
          ? `<p style="text-align:center;color:#755844;font-weight:700;">還沒有待移植植物，去「花圃」收成吧！</p>`
          : `<div class="gf-card-grid">${Object.entries(
              S.harvestedPlants.reduce((acc, item) => {
                acc[item.plantId] = (acc[item.plantId] || 0) + 1;
                return acc;
              }, {})
            ).map(([pid, count]) => {
              const p = D.PLANT_MAP[pid];
              if (!p) return '';
              return `<div class="gf-mini-card">
                ${Art.renderPlantSVG(p, { size: 70 })}
                <div class="name">${p.name}</div>
                <div style="font-size:16px;font-weight:900;">× ${count}</div>
              </div>`;
            }).join('')}</div>`
      }
    `;

    openHTML('🎒 倉庫', body, (card) => {
      card.querySelectorAll('[data-whtab]').forEach((btn) => {
        btn.onclick = () => {
          window.GF.Audio.SFX.click();
          whTab = btn.dataset.whtab;
          openWarehouse();
        };
      });
    });
  }

  // === 商店（購買花店裝飾品） ===
  function openDecorShop() {
    const D = window.GF.Data;
    const S = window.GF.Store.getState();
    const Art = window.GF.Art;
    const totalBonus = Math.round(window.GF.Store.getDecorationBonus() * 100);

    const body = `
      <div style="margin-bottom:12px;padding:10px 12px;border-radius:14px;background:#FFF2CE;border:2.5px solid #4A3426;font-weight:800;font-size:13px;">
        買下的裝飾品會直接佈置在「花店」中，並提升整體訂單小費加成！（目前加成：+${totalBonus}%）
      </div>
      <div class="gf-card-grid">
        ${D.DECORATIONS.map((dec) => {
          const owned = S.decorations.includes(dec.id);
          const canBuy = S.coins >= dec.price;
          return `<div class="gf-mini-card">
            <div style="height:64px;display:flex;align-items:center;justify-content:center;">${Art.renderDecorIconSVG(dec.icon, 62)}</div>
            <div class="name">${dec.name}</div>
            <div class="meta">小費 +${Math.round(dec.bonus * 100)}%</div>
            <div class="meta">${dec.desc}</div>
            ${
              owned
                ? `<span class="gf-badge gf-badge-perm" style="margin-top:6px;">已佈置</span>`
                : `<button class="gf-btn gf-btn-sm ${canBuy ? 'gf-btn-amber' : ''}" data-buy-decor="${dec.id}" ${canBuy ? '' : 'disabled'} style="margin-top:6px;">
                    ${Art.renderCoinSVG(16)} ${dec.price}
                   </button>`
            }
          </div>`;
        }).join('')}
      </div>
    `;

    openHTML('🛍 花店裝飾商店', body, (card) => {
      card.querySelectorAll('[data-buy-decor]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.buyDecor;
          const dec = D.DECORATION_MAP[id];
          if (!dec || S.decorations.includes(id) || S.coins < dec.price) return;
          S.coins -= dec.price;
          S.decorations.push(id);
          window.GF.Audio.SFX.coin();
          window.GF.Toast(`已佈置「${dec.name}」到花店囉！`, 'good');
          window.GF.Store.emit();
          openDecorShop();
        };
      });
    });
  }

  // === 神秘種子抽取結果 ===
  function openMysteryReveal(plant, isNew) {
    const D = window.GF.Data;
    const Art = window.GF.Art;
    const rar = D.RARITIES[plant.rarity];
    const sea = D.SEASONS[plant.season];
    const body = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px 0;text-align:center;">
        <div style="display:flex;gap:6px;">
          <span class="gf-badge gf-badge-${plant.rarity}">${rar.name}</span>
          <span class="gf-badge" style="background:${sea.bg}">${sea.name}</span>
          ${isNew ? `<span class="gf-badge gf-badge-perm">✨ 新發現！</span>` : ''}
        </div>
        <div style="transform:scale(1.15);margin:8px 0;">${Art.renderPlantSVG(plant, { size: 132 })}</div>
        <div style="font-size:24px;font-weight:900;">${plant.name} 種子 × 1</div>
        <div style="font-size:13px;color:#755844;max-width:360px;">${plant.desc}<br/>基礎價值 ${plant.baseValue}G · 生長 ${window.GF.Store.formatDuration(plant.growSec)}</div>
        <button class="gf-btn gf-btn-amber gf-btn-lg" id="gf-mystery-ok">收進倉庫！</button>
      </div>
    `;
    openHTML('✨ 神秘種子綻放！', body, (card) => {
      card.querySelector('#gf-mystery-ok').onclick = () => {
        window.GF.Audio.SFX.click();
        closeModal();
      };
    });
  }

  // === 盆栽完成結算 ===
  function openCraftSummary(product, nextTutStage) {
    const D = window.GF.Data;
    const Art = window.GF.Art;
    const plant = D.PLANT_MAP[product.plantId];
    const pot = D.POT_MAP[product.potId];
    const soilM = D.GRADE_MULTIPLIERS[product.soilGrade];
    const trimM = D.GRADE_MULTIPLIERS[product.trimGrade];

    const stageHint = nextTutStage && nextTutStage <= 4
      ? `<div style="padding:8px 12px;border-radius:12px;background:#EBF4FF;border:2px solid #4A3426;font-size:13px;font-weight:800;">
           教學進度：即將進入第 ${nextTutStage} / 4 階段！
         </div>`
      : nextTutStage === 5
      ? `<div style="padding:8px 12px;border-radius:12px;background:#E8F6DA;border:2px solid #4A3426;font-size:13px;font-weight:800;">
           🎉 恭喜完成 4 階段新手教學！現在你已成為獨當一面的花店主人！
         </div>`
      : '';

    const body = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;">
        <div style="position:relative;width:150px;height:175px;">
          <div style="position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:2;">${Art.renderPlantSVG(plant, { size: 112 })}</div>
          <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);z-index:1;">${Art.renderPotSVG(pot, { size: 108, hasSoil: true })}</div>
        </div>
        <div style="font-size:22px;font-weight:900;">${pot.name} × ${plant.name}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <span class="gf-badge gf-badge-common">鋪土：${product.soilGrade} (×${soilM.toFixed(2)})</span>
          <span class="gf-badge gf-badge-rare">修剪：${product.trimGrade} (×${trimM.toFixed(2)})</span>
        </div>
        <div style="padding:10px 14px;border-radius:14px;background:#FFF2CE;border:2.5px solid #4A3426;font-size:14px;font-weight:900;">
          售價公式：${plant.baseValue} × ${pot.multiplier.toFixed(2)} × ${soilM.toFixed(2)} × ${trimM.toFixed(2)} = <span style="font-size:20px;color:#C45A34;">${product.price}G</span>
        </div>
        ${stageHint}
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px;">
          <button class="gf-btn gf-btn-olive" id="gf-sum-again">再做一盆</button>
          <button class="gf-btn gf-btn-amber" id="gf-sum-shop">前往花店交付</button>
        </div>
      </div>
    `;
    openHTML('🪴 盆栽製作完成！', body, (card) => {
      card.querySelector('#gf-sum-again').onclick = () => {
        window.GF.Audio.SFX.click();
        closeModal();
      };
      card.querySelector('#gf-sum-shop').onclick = () => {
        window.GF.Audio.SFX.click();
        closeModal();
        window.GF.Router.go('shop');
      };
    });
  }

  window.GF.Modals = {
    openEncyclopedia,
    openWarehouse,
    openDecorShop,
    openMysteryReveal,
    openCraftSummary,
    closeModal,
  };
})();
