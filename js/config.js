/**
 * Geometric Mushroom Forest — Central Configuration
 * All tunable gameplay, timing, camera, and visual constants live here.
 */
window.GMF = window.GMF || {};

GMF.GAME_CONFIG = {
  // Active mushrooms per location (strictly kept peaceful & sparse)
  minActiveMushrooms: 3,
  maxActiveMushrooms: 6,

  // Global multiplier applied to every mushroom's cooldownSec (1.0 = spec default)
  cooldownMultiplier: 1.0,

  // Secret (location + time) mushroom respawn priority
  prioritizeSecretSpawn: true,

  // Auto day-night cycle: total duration in seconds (12–16 min -> 720–960s)
  // Default: 14 minutes (840s) = 210s per phase
  fullDayCycleSeconds: 840,
  autoBlendSeconds: 15,      // Smooth cross-blend duration during automatic cycle
  manualBlendSeconds: 1.8,   // Smooth blend duration when player clicks a time button

  // Location transition cross-fade (seconds)
  locationFadeSeconds: 0.9,

  // Camera eye-level & mouse parallax
  cameraFov: 48,
  cameraHeight: 1.35,        // meters above ground (spec: 1.2 ~ 1.5m)
  cameraZ: 11.2,
  cameraLookAtY: 2.38,       // places horizon roughly at lower ~1/3–2/5 of screen
  cameraLookAtZ: -2.5,
  parallaxX: 0.8,            // ΔX ∈ [-0.8, +0.8]
  parallaxY: 0.3,            // ΔY ∈ [-0.3, +0.3]
  parallaxSmoothing: 0.045,

  // Ambient sway (spec: <= 2 degrees)
  swayMaxAngleRad: (1.6 * Math.PI) / 180,
  swaySpeed: 0.55,

  // Mushroom visual scale & placement tweaking
  mushroomBaseScale: 1.0,
  mushroomRandomScaleMin: 0.9,
  mushroomRandomScaleMax: 1.1,
  hoverScale: 1.08,
  hoverFloatY: 0.045,

  // Animations (seconds)
  pickSquashDuration: 0.1,
  pickFadeDuration: 0.4,
  respawnRiseDuration: 1.1,
  timeoutShrinkDuration: 1.0,

  // Audio defaults
  masterVolume: 0.30,        // soft ambient level (spec: 0.25 ~ 0.35)
  audioCrossfadeSeconds: 2.5,

  // LocalStorage key
  storageKey: "gmf_save_v1"
};

GMF.TIME_ORDER = ["DAWN", "NOON", "DUSK", "NIGHT"];

GMF.TIME_STATES = {
  DAWN: {
    label: "清晨",
    shortLabel: "晨",
    skyTop: 0x639aba,
    skyBottom: 0xc8ddda,
    fogColor: 0xc8ddda,
    fogDensity: 0.012,
    farHill: 0x618891,
    canopyLight: 0x447a52,
    canopyDark: 0x294f3f,
    trunk: 0x584537,
    rock: 0x76837d,
    grass: 0x598245,
    lightColor: 0xffdfb8,
    lightIntensity: 0.78,
    lightPos: { x: -14, y: 8, z: 6 },
    hemiSky: 0xcde3ec,
    hemiGround: 0x728a74,
    hemiIntensity: 0.62,
    particleColor: 0xfff9e8,
    particleCount: 65,
    fireflyMode: false,
    streamColor: 0x50909c,
    starOpacity: 0.0,
    uiBg: "rgba(250, 248, 242, 0.72)",
    uiText: "#3A4A43",
    uiMuted: "rgba(58, 74, 67, 0.62)",
    uiBorder: "rgba(255, 255, 255, 0.55)",
    uiSurface: "rgba(250, 248, 242, 0.90)",
    uiCardBg: "rgba(255, 255, 255, 0.56)",
    uiActiveBg: "rgba(58, 74, 67, 0.14)"
  },
  NOON: {
    label: "正午",
    shortLabel: "午",
    skyTop: 0x5091cc,
    skyBottom: 0xb8d9e8,
    fogColor: 0xb8d9e8,
    fogDensity: 0.0085,
    farHill: 0x598087,
    canopyLight: 0x3d7543,
    canopyDark: 0x234a30,
    trunk: 0x523b2b,
    rock: 0x6a7673,
    grass: 0x4c7a38,
    lightColor: 0xffecc4,
    lightIntensity: 0.86,
    lightPos: { x: -6, y: 18, z: 4 },
    hemiSky: 0xcfe7f5,
    hemiGround: 0x6f8c60,
    hemiIntensity: 0.60,
    particleColor: 0xf4f8f2,
    particleCount: 20,
    fireflyMode: false,
    streamColor: 0x448494,
    starOpacity: 0.0,
    uiBg: "rgba(248, 250, 247, 0.74)",
    uiText: "#32443B",
    uiMuted: "rgba(50, 68, 59, 0.62)",
    uiBorder: "rgba(255, 255, 255, 0.58)",
    uiSurface: "rgba(248, 250, 247, 0.90)",
    uiCardBg: "rgba(255, 255, 255, 0.58)",
    uiActiveBg: "rgba(50, 68, 59, 0.14)"
  },
  DUSK: {
    label: "黃昏",
    shortLabel: "昏",
    skyTop: 0x434d82,
    skyBottom: 0xdc8d66,
    fogColor: 0xd89370,
    fogDensity: 0.0095,
    farHill: 0x634d6c,
    canopyLight: 0x556833,
    canopyDark: 0x2d3a27,
    trunk: 0x483531,
    rock: 0x686166,
    grass: 0x53602d,
    lightColor: 0xffa86a,
    lightIntensity: 0.90,
    lightPos: { x: -16, y: 6, z: 8 },
    hemiSky: 0xd49a94,
    hemiGround: 0x5a5347,
    hemiIntensity: 0.66,
    particleColor: 0xffd088,
    particleCount: 45,
    fireflyMode: false,
    streamColor: 0x4e7080,
    starOpacity: 0.16,
    uiBg: "rgba(247, 237, 230, 0.72)",
    uiText: "#463C3F",
    uiMuted: "rgba(70, 60, 63, 0.64)",
    uiBorder: "rgba(255, 248, 242, 0.50)",
    uiSurface: "rgba(247, 237, 230, 0.90)",
    uiCardBg: "rgba(255, 250, 246, 0.54)",
    uiActiveBg: "rgba(70, 60, 63, 0.14)"
  },
  NIGHT: {
    label: "夜晚",
    shortLabel: "夜",
    skyTop: 0x14213b,
    skyBottom: 0x243957,
    fogColor: 0x253a57,
    fogDensity: 0.011,
    farHill: 0x1a2b42,
    canopyLight: 0x25464c,
    canopyDark: 0x142933,
    trunk: 0x303038,
    rock: 0x3f4e5e,
    grass: 0x24423b,
    lightColor: 0xa9c5e8,
    lightIntensity: 0.45,
    lightPos: { x: -10, y: 11, z: 6 },
    hemiSky: 0x567194,
    hemiGround: 0x27393f,
    hemiIntensity: 0.74,
    particleColor: 0xd6f57b,
    particleCount: 80,
    fireflyMode: true,
    streamColor: 0x254757,
    starOpacity: 0.85,
    uiBg: "rgba(38, 52, 70, 0.68)",
    uiText: "#DDE6EC",
    uiMuted: "rgba(221, 230, 236, 0.64)",
    uiBorder: "rgba(180, 204, 224, 0.22)",
    uiSurface: "rgba(34, 48, 66, 0.90)",
    uiCardBg: "rgba(56, 74, 96, 0.48)",
    uiActiveBg: "rgba(221, 230, 236, 0.16)"
  }
};

GMF.TYPE_META = {
  common: { label: "共通", badge: "共通林間菇" },
  location_only: { label: "地點限定", badge: "地點限定菇" },
  time_only: { label: "時段限定", badge: "時段限定菇" },
  secret: { label: "雙重限定", badge: "秘境雙重限定" }
};
