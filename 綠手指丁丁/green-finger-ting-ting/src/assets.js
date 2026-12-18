(function () {
  window.GF = window.GF || {};

  const BASE = 'assets/picture/';

  const CUSTOMERS = {};
  for (let i = 1; i <= 18; i++) {
    const id = String(i).padStart(2, '0');
    CUSTOMERS[id] = BASE + id + '.png';
  }

  window.GF.AssetManifest = {
    characters: {
      DD: BASE + 'DD.png', // 主角丁丁（僅首頁出現）
      A: BASE + 'A.png',   // 種子攤販老闆
      B: BASE + 'B.png',   // 花盆工作室老闆 / 製陶師
    },
    customers: CUSTOMERS,
    customerIds: Object.keys(CUSTOMERS),
    backgrounds: {
      home: BASE + '首頁.jpeg',
      shop: BASE + '花店.jpeg',
      workbench: BASE + '工作臺.jpeg',
      garden: BASE + '花圃.jpeg',
      street: BASE + '街上.jpeg',
      potStudio: BASE + '花盆工作室.jpeg',
      seedStall: BASE + '種子攤販.jpeg',
    },
  };

  window.GF.CUSTOMER_NAMES = {
    '01': '馬可',
    '02': '盧卡',
    '03': '克萊拉',
    '04': '蘇菲亞',
    '05': '茱莉亞',
    '06': '艾蓮娜',
    '07': '比安卡',
    '08': '馬提歐',
    '09': '喬凡娜',
    '10': '蕾奧妮',
    '11': '阿歷克斯',
    '12': '薇奧拉',
    '13': '卡蜜拉',
    '14': '羅倫佐',
    '15': '安潔莉卡',
    '16': '尼可拉',
    '17': '費德莉卡',
    '18': '帕奧羅',
  };
})();
