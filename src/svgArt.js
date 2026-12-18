(function () {
  window.GF = window.GF || {};
  const INK = '#4A3426';

  function renderPlantSVG(plant, opts) {
    opts = opts || {};
    const size = opts.size || 96;
    const stage = opts.stage || 'mature'; // seed | sprout | growing | mature
    const silhouette = !!opts.silhouette;

    if (stage === 'seed') {
      return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="gf-svg-plant">
        <ellipse cx="50" cy="76" rx="22" ry="8" fill="#8C6239" opacity="0.35"/>
        <path d="M50 58 C42 64 41 74 50 78 C59 74 58 64 50 58Z" fill="#B57B48" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M50 61 L50 74" stroke="#E0B180" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    }

    if (stage === 'sprout') {
      return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="gf-svg-plant">
        <ellipse cx="50" cy="84" rx="18" ry="6" fill="#5A3D28" opacity="0.25"/>
        <path d="M50 84 Q50 66 50 58" fill="none" stroke="#6B944F" stroke-width="5" stroke-linecap="round"/>
        <path d="M50 64 Q34 52 28 60 Q36 74 50 64Z" fill="#87B35F" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M50 62 Q66 50 72 58 Q64 72 50 62Z" fill="#77A351" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>`;
    }

    if (stage === 'growing') {
      return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="gf-svg-plant">
        <ellipse cx="50" cy="86" rx="20" ry="6" fill="#5A3D28" opacity="0.22"/>
        <path d="M50 86 Q48 64 50 44" fill="none" stroke="#5E8A48" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M49 70 Q28 60 22 68 Q34 80 49 70Z" fill="#7EAA58" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M51 64 Q72 54 78 62 Q66 74 51 64Z" fill="#6F9A4C" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M46 46 Q50 30 58 40 Q56 50 46 46Z" fill="${silhouette ? '#9C8D7E' : plant.primary}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M44 48 Q50 56 57 47 Q51 44 44 48Z" fill="#6F9A4C" stroke="${INK}" stroke-width="2"/>
      </svg>`;
    }

    const p = silhouette ? '#9E8F80' : plant.primary;
    const s = silhouette ? '#7D6E61' : plant.secondary;
    const l = silhouette ? '#8B7D70' : plant.leaf;
    const stroke = silhouette ? '#6A5B4E' : INK;
    const isUltra = !silhouette && plant.rarity === 'ultra';
    const isRare = !silhouette && plant.rarity === 'rare';

    const halo = isUltra
      ? `<circle cx="50" cy="40" r="32" fill="${p}" opacity="0.16"/><g fill="#F8D86B"><path d="M22 22 L24 27 L29 29 L24 31 L22 36 L20 31 L15 29 L20 27Z"/><path d="M79 18 L81 22 L85 24 L81 26 L79 30 L77 26 L73 24 L77 22Z"/></g>`
      : isRare
      ? `<circle cx="50" cy="40" r="28" fill="#FFF8DC" opacity="0.35"/><circle cx="77" cy="24" r="2.8" fill="#F6D568"/><circle cx="22" cy="28" r="2.2" fill="#F6D568"/>`
      : '';

    let stem = `<path d="M50 89 Q49 67 50 42" fill="none" stroke="${l}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M49 72 Q26 60 22 70 Q34 83 49 72Z" fill="${l}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M51 67 Q74 55 78 65 Q66 78 51 67Z" fill="${l}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>`;

    let bloom = '';
    switch (plant.shape) {
      case 'sun': {
        const petals = [];
        for (let i = 0; i < 12; i++) {
          const a = i * 30;
          petals.push(`<ellipse cx="50" cy="18" rx="5.5" ry="12" transform="rotate(${a} 50 38)" fill="${p}" stroke="${stroke}" stroke-width="2"/>`);
        }
        bloom = petals.join('') + `<circle cx="50" cy="38" r="12" fill="${s}" stroke="${stroke}" stroke-width="2.5"/><circle cx="46" cy="35" r="2" fill="#fff" opacity="0.25"/>`;
        break;
      }
      case 'daisy': {
        const petals = [];
        for (let i = 0; i < 10; i++) {
          const a = i * 36;
          petals.push(`<ellipse cx="50" cy="21" rx="5" ry="11" transform="rotate(${a} 50 38)" fill="${p}" stroke="${stroke}" stroke-width="2"/>`);
        }
        bloom = petals.join('') + `<circle cx="50" cy="38" r="8.5" fill="${s}" stroke="${stroke}" stroke-width="2.4"/>`;
        break;
      }
      case 'tulip': {
        bloom = `<path d="M31 44 C27 25 38 14 42 26 C46 12 54 12 58 26 C62 14 73 25 69 44 C66 53 34 53 31 44Z" fill="${p}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M39 48 C41 36 47 29 50 28 C53 29 59 36 61 48" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>`;
        break;
      }
      case 'spike': {
        const dots = [];
        for (let i = 0; i < 6; i++) {
          const y = 48 - i * 6.5;
          const r = 6.5 - i * 0.6;
          dots.push(`<ellipse cx="44" cy="${y}" rx="${r}" ry="${r * 0.72}" fill="${p}" stroke="${stroke}" stroke-width="1.8"/>`);
          dots.push(`<ellipse cx="56" cy="${y - 2}" rx="${r}" ry="${r * 0.72}" fill="${s}" stroke="${stroke}" stroke-width="1.8"/>`);
        }
        dots.push(`<circle cx="50" cy="14" r="4.5" fill="${p}" stroke="${stroke}" stroke-width="1.8"/>`);
        bloom = dots.join('');
        break;
      }
      case 'pom': {
        const puffs = [];
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          puffs.push(`<circle cx="${50 + Math.cos(a) * 12}" cy="${37 + Math.sin(a) * 11}" r="9" fill="${p}" stroke="${stroke}" stroke-width="2"/>`);
        }
        bloom = puffs.join('') + `<circle cx="50" cy="37" r="10" fill="${s}" stroke="${stroke}" stroke-width="2"/>`;
        break;
      }
      case 'rose': {
        bloom = `<circle cx="50" cy="37" r="19" fill="${p}" stroke="${stroke}" stroke-width="2.6"/>
          <path d="M38 35 C38 25 62 25 62 35 C62 46 42 48 41 38 C40 31 55 29 55 37 C55 41 47 42 47 37" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round"/>`;
        break;
      }
      case 'cluster': {
        const pts = [[38,38],[62,38],[50,26],[42,29],[58,29],[44,44],[56,44],[50,36]];
        bloom = pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${i % 2 ? p : s}" stroke="${stroke}" stroke-width="2"/>`).join('')
          + `<circle cx="50" cy="36" r="3" fill="#FFF7D6" opacity="0.85"/>`;
        break;
      }
      case 'ruffle': {
        bloom = `<path d="M31 40 Q28 24 41 25 Q46 15 55 23 Q69 18 68 35 Q76 47 60 49 Q50 56 40 49 Q25 48 31 40Z" fill="${p}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M39 38 Q50 28 61 38" fill="none" stroke="${s}" stroke-width="3" stroke-linecap="round"/>`;
        break;
      }
      case 'droop': {
        stem = `<path d="M40 89 Q34 52 44 22 Q54 14 66 28" fill="none" stroke="${l}" stroke-width="5" stroke-linecap="round"/>
          <path d="M38 72 Q20 62 18 72 Q29 82 38 72Z" fill="${l}" stroke="${stroke}" stroke-width="2.4"/>`;
        const bells = [[56,30],[64,34],[54,40],[62,45],[55,51],[60,57]];
        bloom = bells.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${6.5 - i * 0.45}" ry="${5.8 - i * 0.35}" fill="${i % 2 ? s : p}" stroke="${stroke}" stroke-width="1.9"/>`).join('');
        break;
      }
      case 'bell': {
        stem = `<path d="M44 89 Q38 56 46 28 Q54 20 64 30" fill="none" stroke="${l}" stroke-width="5" stroke-linecap="round"/>
          <path d="M43 74 Q22 52 24 66 Q32 82 43 74Z" fill="${l}" stroke="${stroke}" stroke-width="2.4"/>
          <path d="M46 68 Q68 50 74 62 Q64 78 46 68Z" fill="${l}" stroke="${stroke}" stroke-width="2.4"/>`;
        bloom = `<path d="M51 34 C51 22 69 22 69 34 L73 46 Q60 51 47 46Z" fill="${p}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
          <circle cx="60" cy="48" r="3.5" fill="${s}" stroke="${stroke}" stroke-width="1.8"/>`;
        break;
      }
      case 'star': {
        const petals = [];
        for (let i = 0; i < 6; i++) {
          const a = i * 60;
          petals.push(`<path d="M50 38 L44 21 Q50 10 56 21Z" transform="rotate(${a} 50 38)" fill="${p}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`);
        }
        bloom = petals.join('') + `<circle cx="50" cy="38" r="6.5" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>`;
        break;
      }
      case 'poppy': {
        bloom = `<circle cx="38" cy="34" r="14" fill="${p}" stroke="${stroke}" stroke-width="2.4"/>
          <circle cx="62" cy="34" r="14" fill="${p}" stroke="${stroke}" stroke-width="2.4"/>
          <circle cx="50" cy="26" r="14" fill="${p}" stroke="${stroke}" stroke-width="2.4"/>
          <circle cx="50" cy="44" r="14" fill="${p}" stroke="${stroke}" stroke-width="2.4"/>
          <circle cx="50" cy="35" r="8" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>`;
        break;
      }
      case 'orchid': {
        bloom = `<ellipse cx="50" cy="22" rx="9" ry="12" fill="${p}" stroke="${stroke}" stroke-width="2.3"/>
          <ellipse cx="32" cy="36" rx="13" ry="9" transform="rotate(-12 32 36)" fill="${p}" stroke="${stroke}" stroke-width="2.3"/>
          <ellipse cx="68" cy="36" rx="13" ry="9" transform="rotate(12 68 36)" fill="${p}" stroke="${stroke}" stroke-width="2.3"/>
          <path d="M40 42 Q50 58 60 42 Q50 33 40 42Z" fill="${s}" stroke="${stroke}" stroke-width="2.4"/>
          <circle cx="50" cy="40" r="3" fill="${p}"/>`;
        break;
      }
      case 'exotic': {
        bloom = `<path d="M28 44 Q50 30 74 36 Q60 48 34 50Z" fill="${s}" stroke="${stroke}" stroke-width="2.4"/>
          <path d="M40 38 L34 16 L49 34Z" fill="${p}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M50 36 L52 12 L61 33Z" fill="${p}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M60 35 L70 17 L71 36Z" fill="${p}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`;
        break;
      }
      case 'crown': {
        bloom = `<path d="M26 42 L31 20 L41 32 L50 14 L59 32 L69 20 L74 42 Q50 54 26 42Z" fill="${p}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
          <ellipse cx="50" cy="42" rx="16" ry="8" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>`;
        break;
      }
      case 'thistle': {
        const spikes = [];
        for (let i = 0; i < 12; i++) {
          const a = i * 30;
          spikes.push(`<polygon points="50,16 46,26 54,26" transform="rotate(${a} 50 36)" fill="${s}" stroke="${stroke}" stroke-width="1.6"/>`);
        }
        bloom = spikes.join('') + `<circle cx="50" cy="36" r="11" fill="${p}" stroke="${stroke}" stroke-width="2.5"/>`;
        break;
      }
      case 'bat': {
        bloom = `<path d="M50 34 Q28 10 15 30 Q26 42 42 44 L50 34Z" fill="${p}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M50 34 Q72 10 85 30 Q74 42 58 44 L50 34Z" fill="${p}" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M46 44 Q42 64 36 74 M54 44 Q58 64 64 74" fill="none" stroke="${s}" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="50" cy="38" r="8" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>`;
        break;
      }
      case 'clover': {
        bloom = `<path d="M50 44 L30 30 L42 50Z" fill="${l}" stroke="${stroke}" stroke-width="2.2"/>
          <path d="M50 44 L70 30 L58 50Z" fill="${l}" stroke="${stroke}" stroke-width="2.2"/>
          <path d="M50 44 L40 20 L60 20Z" fill="${l}" stroke="${stroke}" stroke-width="2.2"/>
          <circle cx="50" cy="24" r="6" fill="${p}" stroke="${stroke}" stroke-width="2"/>
          <circle cx="50" cy="24" r="2.2" fill="${s}"/>`;
        break;
      }
      case 'sakura': {
        const petals = [];
        for (let i = 0; i < 5; i++) {
          const a = i * 72;
          petals.push(`<path d="M50 37 C40 31 39 14 48 16 L50 21 L52 16 C61 14 60 31 50 37Z" transform="rotate(${a} 50 37)" fill="${p}" stroke="${stroke}" stroke-width="2.1" stroke-linejoin="round"/>`);
        }
        bloom = petals.join('') + `<circle cx="50" cy="37" r="6" fill="${s}" stroke="${stroke}" stroke-width="2"/>`;
        break;
      }
      case 'lotus': {
        bloom = `<ellipse cx="32" cy="39" rx="13" ry="8" transform="rotate(-24 32 39)" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>
          <ellipse cx="68" cy="39" rx="13" ry="8" transform="rotate(24 68 39)" fill="${s}" stroke="${stroke}" stroke-width="2.2"/>
          <ellipse cx="40" cy="32" rx="9" ry="15" transform="rotate(-18 40 32)" fill="${p}" stroke="${stroke}" stroke-width="2.2"/>
          <ellipse cx="60" cy="32" rx="9" ry="15" transform="rotate(18 60 32)" fill="${p}" stroke="${stroke}" stroke-width="2.2"/>
          <ellipse cx="50" cy="29" rx="9" ry="17" fill="${p}" stroke="${stroke}" stroke-width="2.3"/>`;
        break;
      }
      default: {
        bloom = `<circle cx="50" cy="36" r="16" fill="${p}" stroke="${stroke}" stroke-width="2.5"/>`;
      }
    }

    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="gf-svg-plant">
      ${halo}${stem}${bloom}
    </svg>`;
  }

  function renderPotSVG(pot, opts) {
    opts = opts || {};
    const size = opts.size || 110;
    const hasSoil = !!opts.hasSoil;
    const c = pot.color;
    const r = pot.rim;
    const a = pot.accent;

    let bodyPath = 'M22 42 L29 86 Q50 93 71 86 L78 42 Z';
    let rimRect = `<rect x="17" y="34" width="66" height="12" rx="5" fill="${r}" stroke="${INK}" stroke-width="3"/>`;
    let deco = '';

    if (pot.style === 'stripe') {
      deco = `<path d="M25 56 L75 56 L74 63 L26 63 Z" fill="${a}" opacity="0.85"/>
        <path d="M27 71 L73 71 L72 77 L28 77 Z" fill="${a}" opacity="0.7"/>`;
    } else if (pot.style === 'round') {
      bodyPath = 'M20 44 C15 68 26 90 50 90 C74 90 85 68 80 44 Z';
      rimRect = `<rect x="19" y="35" width="62" height="11" rx="5" fill="${r}" stroke="${INK}" stroke-width="3"/>`;
      deco = `<circle cx="38" cy="64" r="4" fill="${a}"/><circle cx="50" cy="68" r="4" fill="${a}"/><circle cx="62" cy="64" r="4" fill="${a}"/>`;
    } else if (pot.style === 'mosaic') {
      deco = `<path d="M24 56 L36 66 L48 56 L60 66 L72 56" fill="none" stroke="${a}" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="36" cy="75" r="3" fill="${a}"/><circle cx="50" cy="75" r="3" fill="${a}"/><circle cx="64" cy="75" r="3" fill="${a}"/>`;
    } else if (pot.style === 'cat') {
      deco = `<polygon points="24,35 30,20 39,34" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="76,35 70,20 61,34" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M39 60 Q43 65 47 60" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M53 60 Q57 65 61 60" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="50" cy="66" r="2.2" fill="${a}"/>
        <ellipse cx="36" cy="66" rx="4" ry="2.2" fill="#F0B5A5" opacity="0.7"/>
        <ellipse cx="64" cy="66" rx="4" ry="2.2" fill="#F0B5A5" opacity="0.7"/>`;
    } else if (pot.style === 'gold') {
      deco = `<rect x="25" y="54" width="50" height="5" rx="2.5" fill="${a}"/>
        <path d="M35 70 L50 61 L65 70 L50 79 Z" fill="none" stroke="${a}" stroke-width="3"/>`;
    } else if (pot.style === 'royal') {
      bodyPath = 'M21 44 C18 68 30 88 50 88 C70 88 82 68 79 44 Z';
      deco = `<circle cx="36" cy="60" r="2.5" fill="${a}"/><circle cx="62" cy="56" r="3" fill="#F8E287"/>
        <path d="M50 60 L53 67 L60 67 L54 71 L56 78 L50 74 L44 78 L46 71 L40 67 L47 67 Z" fill="#F8E287" opacity="0.9"/>`;
    } else {
      deco = `<path d="M27 52 L73 52" stroke="#FFFFFF" stroke-width="2.5" opacity="0.25" stroke-linecap="round"/>`;
    }

    const soil = hasSoil
      ? `<ellipse cx="50" cy="37" rx="30" ry="8.5" fill="#6E472D" stroke="${INK}" stroke-width="2.5"/>
         <ellipse cx="44" cy="35" rx="8" ry="2.8" fill="#8C5F3D"/>
         <ellipse cx="58" cy="38" rx="6" ry="2" fill="#59361F"/>`
      : '';

    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="gf-svg-pot">
      <ellipse cx="50" cy="90" rx="28" ry="5" fill="#4A3426" opacity="0.16"/>
      ${pot.style === 'cat' ? '' : ''}
      <path d="${bodyPath}" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${deco}
      ${soil}
      ${rimRect}
      ${hasSoil ? `<ellipse cx="50" cy="35" rx="27" ry="6.8" fill="#6B442A"/><circle cx="41" cy="34" r="2.5" fill="#8A5E3E"/><circle cx="59" cy="36" r="2" fill="#8A5E3E"/><circle cx="50" cy="33" r="1.8" fill="#54331C"/>` : ''}
    </svg>`;
  }

  function renderSoilBagSVG(size) {
    size = size || 88;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
      <ellipse cx="50" cy="88" rx="28" ry="6" fill="#4A3426" opacity="0.18"/>
      <path d="M26 28 Q50 22 74 28 L79 84 Q50 90 21 84 Z" fill="#C49A6C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 22 Q36 28 50 22 Q64 28 76 22 L73 32 Q50 28 27 32 Z" fill="#B08456" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="50" cy="56" r="16" fill="#784E31" stroke="${INK}" stroke-width="2.5"/>
      <path d="M50 61 L50 49 M50 53 Q42 47 41 53 Q45 58 50 54 M50 52 Q58 46 59 52 Q55 57 50 53" fill="#8BC063" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }

  function renderTrowelSVG(size) {
    size = size || 88;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
      <g transform="rotate(-35 50 50)">
        <rect x="43" y="54" width="14" height="32" rx="7" fill="#C47846" stroke="${INK}" stroke-width="3"/>
        <rect x="46" y="46" width="8" height="10" fill="#A5B0B8" stroke="${INK}" stroke-width="2.5"/>
        <path d="M32 34 L50 10 L68 34 Q68 49 50 49 Q32 49 32 34 Z" fill="#9FB0BD" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M40 31 L50 18 L54 31" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.45" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  function renderMysterySeedSVG(size) {
    size = size || 72;
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}">
      <rect x="20" y="14" width="60" height="72" rx="8" fill="#5D477C" stroke="${INK}" stroke-width="3"/>
      <path d="M20 26 L80 26" stroke="#EBC35B" stroke-width="3" stroke-dasharray="4 3"/>
      <circle cx="50" cy="52" r="18" fill="#F2CB61" stroke="${INK}" stroke-width="2.5"/>
      <text x="50" y="61" text-anchor="middle" font-size="26" font-weight="900" fill="${INK}">?</text>
      <circle cx="31" cy="37" r="3" fill="#FFF0A8"/>
      <circle cx="69" cy="70" r="3.5" fill="#FFF0A8"/>
    </svg>`;
  }

  function renderCoinSVG(size) {
    size = size || 22;
    return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" style="vertical-align:middle">
      <circle cx="16" cy="16" r="13" fill="#F4C146" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="#FCE394" stroke-width="2"/>
      <text x="16" y="21" text-anchor="middle" font-size="13" font-weight="900" fill="#8C591C">G</text>
    </svg>`;
  }

  function renderDecorIconSVG(icon, size) {
    size = size || 58;
    switch (icon) {
      case 'bunting':
        return `<svg viewBox="0 0 100 60" width="${size}" height="${size * 0.6}"><path d="M4 12 Q50 28 96 12" fill="none" stroke="${INK}" stroke-width="2.5"/><polygon points="14,16 28,20 20,38" fill="#E87266" stroke="${INK}" stroke-width="2"/><polygon points="34,21 48,22 40,41" fill="#F2C14E" stroke="${INK}" stroke-width="2"/><polygon points="54,22 68,21 62,40" fill="#80A45C" stroke="${INK}" stroke-width="2"/><polygon points="73,20 87,16 82,36" fill="#6F9EC9" stroke="${INK}" stroke-width="2"/></svg>`;
      case 'lantern':
        return `<svg viewBox="0 0 80 100" width="${size}" height="${size}"><line x1="40" y1="0" x2="40" y2="28" stroke="${INK}" stroke-width="3"/><circle cx="40" cy="52" r="26" fill="#FFE69A" opacity="0.45"/><polygon points="24,34 56,34 62,64 18,64" fill="#F5C34E" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/><rect x="30" y="26" width="20" height="8" rx="3" fill="#6B5342" stroke="${INK}" stroke-width="2.5"/></svg>`;
      case 'cat':
        return `<svg viewBox="0 0 100 80" width="${size}" height="${size * 0.8}"><ellipse cx="50" cy="60" rx="38" ry="15" fill="#D97C63" stroke="${INK}" stroke-width="2.8"/><path d="M28 54 C28 32 72 32 72 54 C72 64 28 64 28 54Z" fill="#F7DEC1" stroke="${INK}" stroke-width="2.6"/><polygon points="33,38 35,23 45,35" fill="#F7DEC1" stroke="${INK}" stroke-width="2.4"/><polygon points="67,38 65,23 55,35" fill="#F7DEC1" stroke="${INK}" stroke-width="2.4"/><path d="M40 46 Q44 49 47 46 M53 46 Q56 49 60 46" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
      case 'herbs':
        return `<svg viewBox="0 0 100 80" width="${size}" height="${size * 0.8}"><rect x="12" y="16" width="76" height="8" rx="3" fill="#B58052" stroke="${INK}" stroke-width="2.5"/><path d="M28 24 L20 60 M28 24 L28 64 M28 24 L36 60" stroke="#6E9454" stroke-width="4" stroke-linecap="round"/><path d="M50 24 L43 58 M50 24 L50 62 M50 24 L57 58" stroke="#D9A84E" stroke-width="4" stroke-linecap="round"/><path d="M72 24 L65 60 M72 24 L72 64 M72 24 L79 60" stroke="#8C78B8" stroke-width="4" stroke-linecap="round"/></svg>`;
      case 'vinyl':
        return `<svg viewBox="0 0 100 90" width="${size}" height="${size * 0.9}"><rect x="16" y="48" width="68" height="30" rx="6" fill="#C48752" stroke="${INK}" stroke-width="2.8"/><path d="M48 48 Q50 20 74 16 L80 34 Q58 34 52 48Z" fill="#E6BE5C" stroke="${INK}" stroke-width="2.6"/><circle cx="38" cy="63" r="9" fill="#3D312C"/><circle cx="38" cy="63" r="2.5" fill="#E6BE5C"/></svg>`;
      default:
        return `<svg viewBox="0 0 100 60" width="${size}" height="${size * 0.6}"><rect x="10" y="10" width="80" height="40" rx="8" fill="#FFF4D8" stroke="#D4A446" stroke-width="4"/><text x="50" y="36" text-anchor="middle" font-size="16" font-weight="800" fill="${INK}">FIORI</text></svg>`;
    }
  }

  window.GF.Art = {
    renderPlantSVG,
    renderPotSVG,
    renderSoilBagSVG,
    renderTrowelSVG,
    renderMysterySeedSVG,
    renderCoinSVG,
    renderDecorIconSVG,
  };
})();
