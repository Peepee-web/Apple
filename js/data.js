/**
 * Geometric Mushroom Forest — Location Metadata & 32-Species Mushroom Database
 */
window.GMF = window.GMF || {};

GMF.LOCATIONS = [
  {
    id: 1,
    name: "向陽松坡",
    subtitle: "多層松林 · 平緩綠坡",
    mapPos: { x: 18, y: 58 },
    fogMultiplier: 1.0,
    cameraLookAtOffsetY: 0.0
  },
  {
    id: 2,
    name: "靜謐白樺林",
    subtitle: "白灰樹幹 · 橫倒枯木",
    mapPos: { x: 35, y: 31 },
    fogMultiplier: 0.95,
    cameraLookAtOffsetY: 0.05
  },
  {
    id: 3,
    name: "溪畔石灘",
    subtitle: "淺平溪流 · 鵝卵石灘",
    mapPos: { x: 52, y: 66 },
    fogMultiplier: 1.05,
    cameraLookAtOffsetY: -0.04
  },
  {
    id: 4,
    name: "巨木樹蔭坡",
    subtitle: "寬冠巨木 · 苔蘚岩台",
    mapPos: { x: 64, y: 34 },
    fogMultiplier: 1.02,
    cameraLookAtOffsetY: 0.08
  },
  {
    id: 5,
    name: "薄霧蕨谷",
    subtitle: "淺谷蕨葉 · 層疊遠山",
    mapPos: { x: 78, y: 63 },
    fogMultiplier: 1.38,
    cameraLookAtOffsetY: 0.04
  },
  {
    id: 6,
    name: "高台星岩",
    subtitle: "開闊高地 · 遼闊天際",
    mapPos: { x: 86, y: 27 },
    fogMultiplier: 0.80,
    cameraLookAtOffsetY: 0.22
  }
];

GMF.LOCATION_MAP_PATHS = [
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 6],
  [5, 6]
];

GMF.MUSHROOMS = [
  { id: 1, name: "圓頂奶蓋菇", type: "common", archetype: "dome", colors: ["#E8DFCF", "#CFC8B8"], locations: [1, 2, 3, 4, 5], time: "ANY", cooldown: 180, desc: "經典的半球形圓蓋菇，色澤柔和如奶蓋。" },
  { id: 2, name: "紅陶小傘菇", type: "common", archetype: "flat", colors: ["#C47561", "#EFE6D8", "#DDD5C7"], locations: [1, 4, 6], time: "ANY", cooldown: 200, desc: "寬扁紅陶傘蓋，點綴數顆幾何白斑。" },
  { id: 3, name: "柔苔鈴菇", type: "common", archetype: "bell", colors: ["#8FA889", "#B7C1B0"], locations: [2, 3, 5], time: "ANY", cooldown: 210, desc: "雙朵高低並生的鐘形小菇，與青苔相融。" },
  { id: 4, name: "栗褐厚傘菇", type: "common", archetype: "dome", colors: ["#9B7358", "#D8C7AF"], locations: [1, 3, 4, 6], time: "ANY", cooldown: 220, desc: "敦厚沉穩的栗褐圓蓋，菌柄粗壯結實。" },
  { id: 5, name: "燕麥馬勃菇", type: "common", archetype: "puffball", colors: ["#DFD6C5", "#B8AD99"], locations: [1, 2, 5, 6], time: "ANY", cooldown: 230, desc: "貼地生長的雙球狀馬勃，質地樸實圓潤。" },
  { id: 6, name: "淡灰細珊瑚菇", type: "common", archetype: "coral", colors: ["#C2B7AD", "#D9D2C8"], locations: [3, 4, 5], time: "ANY", cooldown: 240, desc: "低多邊形分叉珊瑚簇，常藏於林蔭邊緣。" },

  { id: 7, name: "松針尖錐菇", type: "location_only", archetype: "cone", colors: ["#B6885E", "#D9CBB6"], locations: [1], time: "ANY", cooldown: 330, desc: "階梯狀松果切面尖帽，僅見於向陽松坡。" },
  { id: 8, name: "琥珀提燈菇", type: "location_only", archetype: "lantern", colors: ["#C7935B", "#DEC094"], locations: [1], time: "ANY", cooldown: 360, desc: "雙層垂邊裙擺提燈帽，僅出現在向陽松坡。" },
  { id: 9, name: "樺皮疊層菇", type: "location_only", archetype: "shelf", colors: ["#E2D9D3", "#A99F97"], locations: [2], time: "ANY", cooldown: 330, desc: "三朵錯落扁圓盤叢生，帶淡灰環紋。" },
  { id: 10, name: "白羽絨球菇", type: "location_only", archetype: "puffball", colors: ["#ECEAE3", "#C9CBC4"], locations: [2], time: "ANY", cooldown: 380, desc: "潔白胖梨狀球體，靜臥在白樺林草邊。" },
  { id: 11, name: "溪霧青傘菇", type: "location_only", archetype: "funnel", colors: ["#6FA0A2", "#C9D8D6"], locations: [3], time: "ANY", cooldown: 340, desc: "微上翹薄碟寬傘，僅生長於溪畔石灘。" },
  { id: 12, name: "鵝卵灰鐘菇", type: "location_only", archetype: "bell", colors: ["#8C9AA0", "#C6CDD0"], locations: [3], time: "ANY", cooldown: 360, desc: "三朵不等高的灰石色鐘菇，依傍溪邊石塊。" },
  { id: 13, name: "苔座寬帽菇", type: "location_only", archetype: "flat", colors: ["#6C8462", "#93A67C", "#B9AE9A"], locations: [4], time: "ANY", cooldown: 350, desc: "寬大平坦八角傘蓋，基部帶厚實苔蘚環。" },
  { id: 14, name: "樹瘤褐枝菇", type: "location_only", archetype: "coral", colors: ["#8C6B54", "#7E916D"], locations: [4], time: "ANY", cooldown: 400, desc: "粗短褐鹿角狀分枝簇，常生於巨木老根旁。" },
  { id: 15, name: "霧褶扇菇", type: "location_only", archetype: "shelf", colors: ["#9A96B0", "#CCCBD3"], locations: [5], time: "ANY", cooldown: 340, desc: "微側傾摺扇切面帽，偏好薄霧蕨谷濕氣。" },
  { id: 16, name: "煙嵐漏斗菇", type: "location_only", archetype: "funnel", colors: ["#7C928F", "#B9C9C6"], locations: [5], time: "ANY", cooldown: 380, desc: "深凹高杯喇叭帽，內緣泛著柔和霧灰綠。" },
  { id: 17, name: "星岩敦帽菇", type: "location_only", archetype: "hex", colors: ["#7E869E", "#BAC0CA"], locations: [6], time: "ANY", cooldown: 350, desc: "六角柱厚扁帽蓋，輪廓如高台小石燈籠。" },
  { id: 18, name: "風脊尖塔菇", type: "location_only", archetype: "cone", colors: ["#929AA8", "#BDC4CE"], locations: [6], time: "ANY", cooldown: 390, desc: "微傾斜高尖塔帽，安靜佇立於高台邊緣。" },

  { id: 19, name: "晨露透藍菇", type: "time_only", archetype: "dome", colors: ["#8FBCD0", "#EEF6F9", "#DFEAEE"], locations: [2, 3, 5], time: "DAWN", cooldown: 420, desc: "頂帶幾何露珠的透藍小菇，僅於清晨出現。" },
  { id: 20, name: "朝霧粉貝菇", type: "time_only", archetype: "shelf", colors: ["#CFA9A8", "#E4DBD9"], locations: [1, 2, 5], time: "DAWN", cooldown: 450, desc: "層疊粉霞貝殼薄蓋，只在清晨霧氣中現身。" },
  { id: 21, name: "向陽金鈕菇", type: "time_only", archetype: "dome", colors: ["#D9B866", "#E8E0CC"], locations: [1, 4, 6], time: "NOON", cooldown: 420, desc: "緊湊三朵金色圓鈕小傘，喜愛正午明亮日光。" },
  { id: 22, name: "晴空薄碟菇", type: "time_only", archetype: "funnel", colors: ["#C7C986", "#E5E3D5"], locations: [1, 2, 3], time: "NOON", cooldown: 450, desc: "淺平微翻邊亮米黃圓碟，僅見於正午時分。" },
  { id: 23, name: "暮霞杏傘菇", type: "time_only", archetype: "lantern", colors: ["#D4927A", "#DCC5BA"], locations: [2, 4, 6], time: "DUSK", cooldown: 430, desc: "寬裙擺杏桃垂帽菇，在黃昏斜陽下柔和發暖。" },
  { id: 24, name: "晚煙紫鐘菇", type: "time_only", archetype: "bell", colors: ["#9C849A", "#D2BFC8"], locations: [1, 5, 6], time: "DUSK", cooldown: 460, desc: "微傾紫灰長鐘帽，內褶帶極淡粉色。" },
  { id: 25, name: "微光螢傘菇", type: "time_only", archetype: "cone", colors: ["#A7D184", "#CFE89B", "#8FA2A5"], locations: [3, 5, 6], time: "NIGHT", cooldown: 420, emissive: true, desc: "修長尖頂鐘帽，夜晚泛出柔和黃綠微光。" },
  { id: 26, name: "月白氣囊菇", type: "time_only", archetype: "puffball", colors: ["#C8D8E6", "#A3C9E2"], locations: [1, 2, 4], time: "NIGHT", cooldown: 460, emissive: true, desc: "雙顆冷白小圓球，夜裡帶淡淡月藍微光。" },

  { id: 27, name: "金松午冠菇", type: "secret", archetype: "cone", colors: ["#CE9F58", "#ECE0BD"], locations: [1], time: "NOON", cooldown: 660, desc: "雙層寶塔金冠菇。限定：向陽松坡 × 正午。" },
  { id: 28, name: "霜露白珊瑚", type: "secret", archetype: "coral", colors: ["#D8E4E8", "#B5D5E4"], locations: [2], time: "DAWN", cooldown: 690, desc: "冰藍白尖端珊瑚簇。限定：靜謐白樺林 × 清晨。" },
  { id: 29, name: "幽溪藍燈菇", type: "secret", archetype: "lantern", colors: ["#6595AA", "#9ADBE3"], locations: [3], time: "NIGHT", cooldown: 720, emissive: true, desc: "冰青微光雙層提燈菇。限定：溪畔石灘 × 夜晚。" },
  { id: 30, name: "夕影巨盤菇", type: "secret", archetype: "flat", colors: ["#A86D52", "#E2B892"], locations: [4], time: "DUSK", cooldown: 700, desc: "斜切寬盤暖銅斑菇。限定：巨木樹蔭坡 × 黃昏。" },
  { id: 31, name: "曦嵐六角菇", type: "secret", archetype: "hex", colors: ["#86B3A8", "#C2E5DA"], locations: [5], time: "DAWN", cooldown: 680, emissive: true, desc: "淡薄荷微光六角雙帽。限定：薄霧蕨谷 × 清晨。" },
  { id: 32, name: "星芒夜稜菇", type: "secret", archetype: "hex", colors: ["#6B78A3", "#E1F09D"], locations: [6], time: "NIGHT", cooldown: 750, emissive: true, desc: "對稱六角星帽泛金綠星光。限定：高台星岩 × 夜晚。" }
];

GMF.getLocationById = function (id) {
  return GMF.LOCATIONS.find(function (l) { return l.id === id; }) || GMF.LOCATIONS[0];
};

GMF.getMushroomById = function (id) {
  return GMF.MUSHROOMS.find(function (m) { return m.id === id; }) || null;
};

GMF.formatMushroomClue = function (m) {
  var locPart = m.locations.length >= 3
    ? "多處林區"
    : m.locations.map(function (id) { return GMF.getLocationById(id).name; }).join(" / ");
  if (m.type === "common") {
    return locPart;
  }
  if (m.time === "ANY") {
    return locPart;
  }
  var timeLabel = GMF.TIME_STATES[m.time] ? GMF.TIME_STATES[m.time].label : m.time;
  if (m.type === "time_only") {
    return locPart + " · " + timeLabel;
  }
  return locPart + " · " + timeLabel;
};
