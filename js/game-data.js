// 原作『The Planet Crafter』完全再現データ定義（資源・超合金・T1〜T3設備・4種ロケット・指標別解放・全15ステージ）

export const GAME_VERSION = 'v4.7.1';

// 新規作成時に選べる4つの惑星ワールドタイプ
export const WORLD_PRESETS = [
  {
    id: 'prime',
    name: '惑星プライム（標準・全14バイオーム）',
    icon: '🪐',
    desc: '中央の湖・火山・キノコ渓谷・古代遺跡・氷河など全14バイオームが揃う王道ワールド'
  },
  {
    id: 'archipelago',
    name: 'アクア諸島（大海洋＆島々）',
    icon: '🏝️',
    desc: '広い海と点在する高台島！水上デッキや海底基地づくりに最適な海洋ワールド'
  },
  {
    id: 'canyon',
    name: '紅蓮の大渓谷（火山＆高台メサ）',
    icon: '🌋',
    desc: '切り立った渓谷とメサ台地が広がるダイナミック地形！空中足場＆飛行探索が楽しい'
  },
  {
    id: 'glacier',
    name: '氷結の星（極寒氷河ワールド）',
    icon: '❄️',
    desc: '白銀の氷原と深いクレーターが支配する極寒惑星！氷・コバルト・ウランが豊富'
  }
];

export const RESOURCE_DEFS = {
  iron: { name: '鉄', icon: '⚙️', color: 0x9aa5b1, kind: 'ore' },
  titanium: { name: 'チタン', icon: '🔩', color: 0xd0dce6, kind: 'ore' },
  silicon: { name: 'シリコン', icon: '🧲', color: 0x4b5563, kind: 'ore' },
  magnesium: { name: 'マグネシウム', icon: '✨', color: 0xf5e6c8, kind: 'ore' },
  cobalt: { name: 'コバルト', icon: '🫧', color: 0x3b8eff, kind: 'ore' },
  ice: { name: '氷', icon: '❄️', color: 0xb8f8ff, kind: 'ore' },
  aluminum: { name: 'アルミニウム', icon: '🪙', color: 0xe2e8f0, kind: 'rare' },
  iridium: { name: 'イリジウム', icon: '💎', color: 0xff4d5a, kind: 'rare' },
  uranium: { name: 'ウラン', icon: '☢️', color: 0x52ff6e, kind: 'rare' },
  superAlloy: { name: '超合金', icon: '⭐', color: 0xfbbf24, kind: 'rare', desc: 'T3設備・ロケット用の最高級合金' },
  seed: { name: '植物シード', icon: '🌱', color: 0x52d68a, kind: 'rare' },
  waterBottle: { name: '水ボトル', icon: '💧', color: 0x5ce1e6, kind: 'consumable', desc: '水分 +55% 回復' },
  o2Capsule: { name: '酸素カプセル', icon: '🫧', color: 0x7ef2ff, kind: 'consumable', desc: '酸素 +100% 回復' },
  spaceFood: { name: '宇宙食', icon: '🍱', color: 0xffd166, kind: 'consumable', desc: '空腹 +50% / 体力 +25% 回復' },
  microchip: { name: '設計図チップ', icon: '💾', color: 0xc084fc, kind: 'consumable', desc: '使用すると未解放レシピを解読 (+Ti)' }
};

export const ORE_KEYS = ['iron', 'titanium', 'silicon', 'magnesium', 'cobalt', 'ice', 'aluminum', 'iridium', 'uranium', 'superAlloy', 'seed'];
export const CONSUMABLE_KEYS = ['o2Capsule', 'waterBottle', 'spaceFood', 'microchip'];

// クラフトステーションのアイテム＆装備レシピ
export const CRAFT_RECIPES = [
  // 消耗品
  {
    id: 'craft_o2',
    category: 'consumable',
    output: 'o2Capsule',
    name: '酸素カプセル',
    icon: '🫧',
    desc: 'どこでも酸素(O2)を100%回復できる [V]',
    cost: { cobalt: 1 }
  },
  {
    id: 'craft_water',
    category: 'consumable',
    output: 'waterBottle',
    name: '水ボトル',
    icon: '💧',
    desc: '氷を溶かした飲料水。水分 +55% [H]',
    cost: { ice: 1 }
  },
  {
    id: 'craft_food',
    category: 'consumable',
    output: 'spaceFood',
    name: 'バイオ宇宙食',
    icon: '🍱',
    desc: '栄養満点の宇宙食。空腹 +50% / 体力 +25% [J]',
    cost: { seed: 1, ice: 1 }
  },
  {
    id: 'craft_super_alloy',
    category: 'consumable',
    output: 'superAlloy',
    name: '超合金 (Super Alloy)',
    icon: '⭐',
    desc: '原作再現：6種鉱石を融合したT3設備＆ロケット用の最高級合金！',
    cost: { iron: 1, titanium: 1, silicon: 1, magnesium: 1, cobalt: 1, aluminum: 1 }
  },
  // 装備アップグレード（原作のバックパック・酸素タンク・ブーツ・ジェットパック・浄水フィルター）
  {
    id: 'backpack_1',
    category: 'gear',
    slot: 'backpack',
    tier: 1,
    name: 'バックパック T1',
    icon: '🎒',
    desc: '所持上限を 16 → 26 スロットに拡張',
    cost: { iron: 2 }
  },
  {
    id: 'backpack_2',
    category: 'gear',
    slot: 'backpack',
    tier: 2,
    name: 'バックパック T2',
    icon: '🎒',
    desc: '所持上限を 40 スロットに拡張',
    cost: { iron: 2, titanium: 2, silicon: 1 }
  },
  {
    id: 'backpack_3',
    category: 'gear',
    slot: 'backpack',
    tier: 3,
    name: 'バックパック T3',
    icon: '🎒',
    desc: '所持上限を 60 スロットに拡張',
    cost: { titanium: 2, aluminum: 2, silicon: 1 }
  },
  {
    id: 'o2tank_1',
    category: 'gear',
    slot: 'o2tank',
    tier: 1,
    name: '酸素タンク T1',
    icon: '🫧',
    desc: '最大酸素量を 100 → 160 に増加',
    cost: { cobalt: 2, iron: 1, magnesium: 1 }
  },
  {
    id: 'o2tank_2',
    category: 'gear',
    slot: 'o2tank',
    tier: 2,
    name: '酸素タンク T2',
    icon: '🫧',
    desc: '最大酸素量を 240 に増加',
    cost: { cobalt: 2, titanium: 2, magnesium: 1 }
  },
  {
    id: 'o2tank_3',
    category: 'gear',
    slot: 'o2tank',
    tier: 3,
    name: '酸素タンク T3',
    icon: '🫧',
    desc: '最大酸素量を 370 に増加',
    cost: { cobalt: 2, aluminum: 2, silicon: 1 }
  },
  {
    id: 'boots_1',
    category: 'gear',
    slot: 'boots',
    tier: 1,
    name: 'アジリティブーツ T1',
    icon: '🥾',
    desc: '陸上移動速度 +25%',
    cost: { iron: 2, silicon: 1, magnesium: 1 }
  },
  {
    id: 'boots_2',
    category: 'gear',
    slot: 'boots',
    tier: 2,
    name: 'アジリティブーツ T2',
    icon: '🥾',
    desc: '陸上移動速度 +50%',
    cost: { aluminum: 2, titanium: 1, silicon: 1 }
  },
  {
    id: 'jetpack_1',
    category: 'gear',
    slot: 'jetpack',
    tier: 1,
    name: 'ジェットパック T1',
    icon: '🚀',
    desc: 'Space長押しで高速空中飛行が可能に！',
    cost: { titanium: 2, aluminum: 1, silicon: 1 }
  },
  {
    id: 'jetpack_2',
    category: 'gear',
    slot: 'jetpack',
    tier: 2,
    name: 'ジェットパック T2',
    icon: '🚀',
    desc: '超高速ジェット飛行＆ホバー安定化',
    cost: { aluminum: 2, iridium: 2, uranium: 1 }
  },
  {
    id: 'water_filter',
    category: 'gear',
    slot: 'waterFilter',
    tier: 1,
    name: '浄水フィルター',
    icon: '💧',
    desc: '湖に入ると自動で水分が回復する！',
    cost: { silicon: 2, magnesium: 1, aluminum: 1 }
  }
];

export const GEAR_STATS = {
  backpack: [20, 30, 44, 64],
  o2tank: [100, 160, 240, 370],
  boots: [1.0, 1.25, 1.5],
  jetpack: [0.65, 1.0, 1.55] // 0でも軽いホバー跳躍可能、T1で快適飛行、T2で超高速！
};

// 原作準拠の建築＆設備ラインナップ（19種類）
export const BUILDINGS = [
  // --- 構造物 ---
  {
    id: 'foundation', key: '1', category: 'structure', name: '金属足場 (4x4)', icon: '🧱', unlockTi: 0,
    power: 0, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 1 }, snapGrid: true, isSurface: true, desc: '繋げて空中・湖上デッキ建築！'
  },
  {
    id: 'stairs', key: '2', category: 'structure', name: '連絡階段', icon: '🪜', unlockTi: 0,
    power: 0, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 1 }, snapGrid: true, desc: '足場・屋根へ歩いて登れる (R回転)'
  },
  {
    id: 'habitat', key: '3', category: 'structure', name: '居住モジュール', icon: '🏠', unlockTi: 0,
    power: -1, rates: { heat: 0.2, pressure: 0, oxygen: 0.8, biomass: 0 },
    cost: { iron: 2, titanium: 1 }, snapGrid: true, isSurface: true, enterable: true, o2Refill: true,
    desc: '中に入れる基地 (隣接で壁が自動連結・O2回復)'
  },
  {
    id: 'glass_habitat', key: '4', category: 'structure', name: '全面ガラス居住区', icon: '🪟', unlockTi: 120,
    power: -1, rates: { heat: 0.3, pressure: 0, oxygen: 0.8, biomass: 0 },
    cost: { iron: 1, titanium: 1, silicon: 2 }, snapGrid: true, isSurface: true, enterable: true, o2Refill: true,
    desc: '天井＆壁が全面ガラス！居住区と自動連結'
  },

  // --- 屋内ステーション＆家具 ---
  {
    id: 'crafter', key: '5', category: 'interior', name: 'クラフト台 T2', icon: '🛠️', unlockTi: 0,
    power: -1, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 2, silicon: 1 }, interactive: 'crafter', desc: '[E] 装備・水・酸素カプセルをクラフト'
  },
  {
    id: 'locker', key: '6', category: 'interior', name: 'ストレージロッカー', icon: '🗄️', unlockTi: 0,
    power: 0, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 2 }, interactive: 'locker', desc: '[E] 資源を保管できる大型収納ロッカー'
  },
  {
    id: 'screen_ti', key: '7', category: 'interior', name: '進捗モニター画面', icon: '🖥️', unlockTi: 40,
    power: -1, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 1, silicon: 1, cobalt: 1 }, interactive: 'screen_ti', desc: '[E] 惑星のテラフォーミング詳細を表示'
  },
  {
    id: 'food_grower', key: '8', category: 'interior', name: '食料栽培機', icon: '🌱', unlockTi: 140,
    power: -3, rates: { heat: 0, pressure: 0, oxygen: 1.0, biomass: 1.2 },
    cost: { iron: 1, ice: 1, seed: 1 }, interactive: 'food_grower', desc: '屋内で宇宙食を自動栽培！[E]で収穫'
  },

  // --- 電力 ---
  {
    id: 'wind', key: '9', category: 'power', name: '風力タービン', icon: '🌀', unlockTi: 0,
    power: 12, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 1, titanium: 1 }, desc: '電力 +12 kW'
  },
  {
    id: 'solar', key: '0', category: 'power', name: 'ソーラーパネル T1', icon: '☀️', unlockTi: 90,
    power: 28, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { iron: 1, silicon: 2, cobalt: 1 }, desc: '電力 +28 kW'
  },
  {
    id: 'solar_t2', key: '', category: 'power', name: 'ソーラーパネル T2', icon: '🔆', unlockTi: 460,
    power: 68, rates: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { aluminum: 1, silicon: 2, magnesium: 1, cobalt: 1 }, desc: '高効率発電 +68 kW'
  },
  {
    id: 'reactor', key: '-', category: 'power', name: '原子炉 T1', icon: '⚛️', unlockTi: 1100,
    power: 95, rates: { heat: 4.5, pressure: 0, oxygen: 0, biomass: 0 },
    cost: { uranium: 2, aluminum: 2, titanium: 2 }, desc: '大電力 +95 kW・熱量 +4.5/s'
  },

  // --- テラフォーミング設備 (T1 → T2 → T3 原作ティア完全再現！) ---
  {
    id: 'drill', key: '=', category: 'terraform', name: '採掘ドリル T1', icon: '⛏️', unlockTi: 0,
    power: -3, rates: { heat: 0.8, pressure: 3.4, oxygen: 0, biomass: 0 },
    cost: { iron: 1, titanium: 1 }, minesResource: true, desc: '気圧 +3.4/s・熱 +0.8/s＆自動採掘'
  },
  {
    id: 'drill_t2', key: '', category: 'terraform', name: '採掘ドリル T2', icon: '🔩', unlockTi: 0, unlockMetric: 'pressure', unlockVal: 140,
    power: -7, rates: { heat: 3.2, pressure: 13.5, oxygen: 0, biomass: 0 },
    cost: { titanium: 2, iron: 2, aluminum: 1 }, minesResource: true, desc: '気圧 +13.5/s・熱 +3.2/s（気圧140nPa解放）'
  },
  {
    id: 'drill_t3', key: '', category: 'terraform', name: '採掘ドリル T3', icon: '🏗️', unlockTi: 0, unlockMetric: 'pressure', unlockVal: 1100,
    power: -16, rates: { heat: 14.0, pressure: 52.0, oxygen: 0, biomass: 0 },
    cost: { superAlloy: 1, aluminum: 2, titanium: 2 }, minesResource: true, desc: '気圧 +52/s・熱 +14/s（気圧1.1µPa解放）'
  },
  {
    id: 'ore_extractor', key: '', category: 'terraform', name: '鉱石抽出機 T1', icon: '🏭', unlockTi: 0, unlockMetric: 'pressure', unlockVal: 320,
    power: -12, rates: { heat: 2.0, pressure: 6.5, oxygen: 0, biomass: 0 },
    cost: { superAlloy: 1, aluminum: 2, titanium: 2, iridium: 1 }, interactive: 'ore_extractor',
    desc: '[E] 地面から希少鉱石を自動抽出して回収！（気圧320nPa解放）'
  },
  {
    id: 'heater', key: '[', category: 'terraform', name: 'ヒーター T1', icon: '🔥', unlockTi: 0,
    power: -3, rates: { heat: 3.8, pressure: 0.8, oxygen: 0, biomass: 0 },
    cost: { iron: 1, silicon: 1, magnesium: 1 }, desc: '熱量 +3.8/s・気圧 +0.8/s（屋内可）'
  },
  {
    id: 'heater_t2', key: '', category: 'terraform', name: 'ヒーター T2', icon: '🌋', unlockTi: 0, unlockMetric: 'heat', unlockVal: 140,
    power: -7, rates: { heat: 15.0, pressure: 3.5, oxygen: 0, biomass: 0 },
    cost: { iridium: 1, silicon: 2, titanium: 1, aluminum: 1 }, desc: '熱量 +15/s・気圧 +3.5/s（熱量140nK解放）'
  },
  {
    id: 'heater_t3', key: '', category: 'terraform', name: 'ヒーター T3', icon: '☄️', unlockTi: 0, unlockMetric: 'heat', unlockVal: 1100,
    power: -16, rates: { heat: 54.0, pressure: 14.0, oxygen: 0, biomass: 0 },
    cost: { superAlloy: 1, iridium: 2, aluminum: 2 }, desc: '熱量 +54/s・気圧 +14/s（熱量1.1µK解放）'
  },
  {
    id: 'vegetube', key: ']', category: 'terraform', name: 'ベジチューブ T1', icon: '🫧', unlockTi: 0,
    power: -3, rates: { heat: 0, pressure: 0, oxygen: 3.8, biomass: 0.8 },
    cost: { iron: 1, ice: 1, magnesium: 1 }, o2Refill: true, desc: '酸素 +3.8/s（屋内可・O2回復）'
  },
  {
    id: 'vegetube_t2', key: '', category: 'terraform', name: 'ベジチューブ T2', icon: '🧪', unlockTi: 0, unlockMetric: 'oxygen', unlockVal: 140,
    power: -6, rates: { heat: 0, pressure: 0, oxygen: 15.0, biomass: 3.2 },
    cost: { ice: 2, silicon: 2, magnesium: 1, aluminum: 1 }, o2Refill: true, desc: '酸素 +15/s・生物 +3.2/s（酸素140ppt解放）'
  },
  {
    id: 'condenser', key: '', category: 'terraform', name: '大気水回収機', icon: '💧', unlockTi: 260,
    power: -6, rates: { heat: 1.0, pressure: 3.2, oxygen: 2.5, biomass: 1.0 },
    cost: { aluminum: 1, titanium: 1, silicon: 1, ice: 1 }, interactive: 'condenser',
    desc: '大気から飲料水を回収！[E]で水ボトル入手'
  },
  {
    id: 'spreader', key: '', category: 'terraform', name: '芝生スプレッダー', icon: '🌿', unlockTi: 680,
    power: -8, rates: { heat: 0.6, pressure: 0.8, oxygen: 5.5, biomass: 11.5 },
    cost: { aluminum: 1, magnesium: 1, seed: 1, ice: 1 }, desc: 'バイオマス +11.5/s・酸素 +5.5/s'
  },
  {
    id: 'biodome', key: '', category: 'terraform', name: 'バイオドーム T1', icon: '🌐', unlockTi: 1550,
    power: -14, rates: { heat: 2.0, pressure: 2.5, oxygen: 12.0, biomass: 18.0 },
    cost: { titanium: 3, silicon: 2, aluminum: 2, seed: 2 }, enterable: true, o2Refill: true, spawnsFriend: true,
    desc: '中に入れる大型ガラスドーム (酸素＆バイオマス大幅増加)'
  },
  {
    id: 'rocket', key: '', category: 'terraform', name: 'ロケット発射台', icon: '🚀', unlockTi: 2300,
    power: -16, rates: { heat: 6.0, pressure: 6.0, oxygen: 6.0, biomass: 4.0 },
    cost: { titanium: 3, aluminum: 2, iridium: 2, silicon: 2 }, interactive: 'rocket',
    desc: '[E] 軌道ロケット発射！全テラフォーミング倍率 +50%'
  },
  {
    id: 'optimizer', key: '', category: 'terraform', name: '惑星オプティマイザー', icon: '📡', unlockTi: 4200,
    power: -24, rates: { heat: 16.0, pressure: 16.0, oxygen: 16.0, biomass: 20.0 },
    cost: { iridium: 3, uranium: 2, aluminum: 3, seed: 2 }, o2Refill: true, spawnsFriend: true,
    desc: '全指標を強力ブースト！'
  },
  {
    id: 'tree_spreader', key: '', category: 'terraform', name: 'ツリースプレッダー', icon: '🌳', unlockTi: 6500,
    power: -28, rates: { heat: 4.0, pressure: 6.0, oxygen: 26.0, biomass: 48.0 },
    cost: { aluminum: 2, seed: 3, magnesium: 2, ice: 2 }, desc: '大森林を広げる！生物+48/s・酸素+26/s'
  },
  {
    id: 'butterfly_dome', key: '', category: 'terraform', name: 'バタフライドーム', icon: '🦋', unlockTi: 10500,
    power: -32, rates: { heat: 8.0, pressure: 8.0, oxygen: 42.0, biomass: 88.0 },
    cost: { titanium: 3, silicon: 3, seed: 3, aluminum: 2 }, o2Refill: true, desc: '蝶が舞う生態ドーム！生物+88/s・酸素+42/s'
  },
  {
    id: 'fusion_generator', key: '', category: 'power', name: '核融合炉 T2', icon: '⚡', unlockTi: 14000,
    power: 320, rates: { heat: 65.0, pressure: 18.0, oxygen: 0, biomass: 0 },
    cost: { uranium: 3, iridium: 3, aluminum: 3, titanium: 3 }, desc: '超大電力 +320 kW・熱量 +65/s'
  },
  {
    id: 'aquarium', key: '', category: 'terraform', name: '水生生命ファーム', icon: '🐟', unlockTi: 20000,
    power: -36, rates: { heat: 12.0, pressure: 18.0, oxygen: 75.0, biomass: 165.0 },
    cost: { aluminum: 3, silicon: 3, ice: 3, seed: 3 }, o2Refill: true, spawnsFriend: true, desc: '湖に魚群と生命を増やす！生物+165/s'
  },
  {
    id: 'terra_spire', key: '', category: 'terraform', name: '惑星再生スパイア', icon: '🌟', unlockTi: 38000,
    power: -55, rates: { heat: 240.0, pressure: 240.0, oxygen: 240.0, biomass: 320.0 },
    cost: { iridium: 4, uranium: 4, aluminum: 4, seed: 4 }, o2Refill: true, spawnsFriend: true, desc: '最終惑星制御塔 全指標を超高速進化！'
  }
];

// 原作『The Planet Crafter』完全準拠の15段階テラフォーミングステージ（STAGE 0〜14）
export const STAGES = [
  {
    idx: 0, minTi: 0, nextTi: 175,
    name: 'STAGE 0: Barren（不毛の惑星）', nextName: 'Blue Sky（青い空）',
    commTitle: '📡 Sentinels Corp — テラフォーミング指令書',
    commBody: '惑星プライムへの着陸を確認。あなたの任務はこの不毛の赤い星を生命が住める世界へテラフォーミングすることだ。着陸ポッド内のクラフトステーション[E]でバックパックや酸素タンクを作り、周辺で「⚙️鉄」「🔩チタン」「🧲シリコン」「✨マグネシウム」「🫧コバルト」「❄️氷」を集めて「🌀風力タービン」「⛏️採掘ドリル」「🔥ヒーター」「🫧ベジチューブ」を設置せよ。'
  },
  {
    idx: 1, minTi: 175, nextTi: 380,
    name: 'STAGE 1: Blue Sky（青い空）', nextName: 'Clouds（雲の形成）',
    commTitle: '📡 Riley からの極秘通信（青い空！）',
    commBody: '空が赤茶色から青く変わり始めたな！順調だ。南東に墜落した巨大宇宙船の残骸や北東のイリジウム渓谷には、過去の探査隊が残した「青い補給クレート」が眠っている。「🪙アルミニウム」「💎イリジウム」「🍱宇宙食」「💾設計図チップ」を回収しろ！'
  },
  {
    idx: 2, minTi: 380, nextTi: 720,
    name: 'STAGE 2: Clouds（雲の形成）', nextName: 'Rain（恵みの雨）',
    commTitle: '📡 軌道気象衛星より（雲層を確認）',
    commBody: '大気中の水蒸気と気圧が上昇し、上空に白い雲が形成された。基地に「💧大気水回収機」と「🌱食料栽培機」を設置して、長期探索に備えた水と食料の自給体制を構築しよう。'
  },
  {
    idx: 3, minTi: 720, nextTi: 1250,
    name: 'STAGE 3: Rain（恵みの雨）', nextName: 'Liquid Water（液体の水）',
    commTitle: '📡 軌道気象衛星より（降雨を観測！）',
    commBody: '惑星プライムで史上初の雨が降り始めた！熱量と気圧をさらに高めれば、中央盆地に本物の「液体の水（湖）」が溜まり始めるぞ！'
  },
  {
    idx: 4, minTi: 1250, nextTi: 2100,
    name: 'STAGE 4: Liquid Water（液体の水）', nextName: 'Lakes（豊かな湖）',
    commTitle: '📡 Riley より（湖の誕生を確認！）',
    commBody: '中央盆地に透き通る湖が誕生したぞ！低地に建てた設備が水没しないよう高台への拠点拡張も検討しろ。「浄水フィルター」をクラフトすれば湖から直接水分を補給できる！'
  },
  {
    idx: 5, minTi: 2100, nextTi: 3400,
    name: 'STAGE 5: Lakes（豊かな湖）', nextName: 'Moss（苔の芽吹き）',
    commTitle: '📡 Sentinels Corp — 水圏形成完了',
    commBody: '惑星の水位が安定し、広大な湖が完成した。「🌐バイオドーム T1」や「🚀ロケット発射台」を建設し、軌道へロケットを打ち上げてテラフォーミング倍率を一気に加速させよ。'
  },
  {
    idx: 6, minTi: 3400, nextTi: 5200,
    name: 'STAGE 6: Moss（苔の芽吹き）', nextName: 'Flora（植物と森）',
    commTitle: '📡 生態系観測ログ（緑の大地）',
    commBody: '不毛だった赤い岩肌に瑞々しい苔と緑が広がり始めた。惑星が確実に息を吹き返している！'
  },
  {
    idx: 7, minTi: 5200, nextTi: 7800,
    name: 'STAGE 7: Flora（植物と森）', nextName: 'Trees（大樹と森林帯）',
    commTitle: '📡 Riley より（植物と水草が誕生！）',
    commBody: '陸地に草木が芽吹き、湖底に水草が揺れている！「🌳ツリースプレッダー」を建設して惑星全体に深い森を広げよう！'
  },
  {
    idx: 8, minTi: 7800, nextTi: 11500,
    name: 'STAGE 8: Trees（大樹と森林帯）', nextName: 'Insects（蝶と昆虫）',
    commTitle: '📡 森林観測班より（広大な森と花畑！）',
    commBody: '丘陵に大樹の森が育ち、色鮮やかな野花が咲き始めた！次は「🦋バタフライドーム」を建てて、昆虫たちの命を吹き込もう！'
  },
  {
    idx: 9, minTi: 11500, nextTi: 16500,
    name: 'STAGE 9: Insects（蝶と昆虫）', nextName: 'Breathable Atmosphere（呼吸可能な大気）',
    commTitle: '📡 Riley より（蝶が舞い始めた！）',
    commBody: '草原や湖畔に光る蝶たちが舞い始めたぞ！大気の酸素濃度も劇的に上がっている。まもなく酸素タンクなしで陸を歩ける日が来る！'
  },
  {
    idx: 10, minTi: 16500, nextTi: 24000,
    name: 'STAGE 10: Breathable Atmosphere（呼吸可能な大気）', nextName: 'Fish（湖の魚群）',
    commTitle: '📡 Sentinels Corp — 大気呼吸可能を確認！',
    commBody: 'おめでとう！惑星プライムの大気は完全に呼吸可能となった！これ以降、陸上では酸素（O2）が減らなくなるぞ！次は「🐟水生生命ファーム」で湖に魚群を誕生させよ！'
  },
  {
    idx: 11, minTi: 24000, nextTi: 35000,
    name: 'STAGE 11: Fish（湖の魚群）', nextName: 'Amphibians（両生類の楽園）',
    commTitle: '📡 水中生態班より（魚群を確認！）',
    commBody: '透き通った湖の中を色とりどりの魚群が泳ぎ始めた！水辺の生態系は今、両生類の誕生へと向かっている！'
  },
  {
    idx: 12, minTi: 35000, nextTi: 52000,
    name: 'STAGE 12: Amphibians（両生類の楽園）', nextName: 'Mammals（豊かな生態系とオーロラ）',
    commTitle: '📡 Riley より（蓮の花と仲間たち！）',
    commBody: '湖面に美しい蓮の葉と花が浮かび、たくさんのウーパーたちが水辺を元気に泳ぎ回っている！「🌟惑星再生スパイア」を建設して最終段階へ進もう！'
  },
  {
    idx: 13, minTi: 52000, nextTi: 80000,
    name: 'STAGE 13: Mammals（豊かな生態系とオーロラ）', nextName: 'Complete Ecosystem（完全なる生命の星）',
    commTitle: '📡 軌道観測局より（極光オーロラ発生！）',
    commBody: '安定した磁場と大気が織りなす神秘的なオーロラが空に輝いている！完全な生態系の完成まであとわずかだ！'
  },
  {
    idx: 14, minTi: 80000, nextTi: 80000,
    name: 'STAGE 14: Complete Ecosystem（完全なる生命の星 ✨）', nextName: 'TERRAFORMATION COMPLETE!',
    commTitle: '📡 Sentinels Corp — 全15段階テラフォーミング完全達成！',
    commBody: '歴史的偉業を達成！不毛の赤い惑星「プライム」は、青い空・豊かな湖・大森林・蝶・魚群・蓮の花・オーロラ・そして呼吸可能な大気を持つ完全な生命の星へと生まれ変わった！'
  }
];

// 原作『The Planet Crafter』の4種軌道ロケット（発射台[E]から選択して発射！）
export const ROCKET_TYPES = [
  {
    id: 'heat_rocket',
    name: 'イリジウム小惑星誘致ロケット',
    icon: '🔥',
    desc: '熱量倍率 +100% ＆ 上空からイリジウム隕石シャワーを即座に誘致！',
    cost: { iridium: 2, superAlloy: 1, titanium: 2 },
    bonus: { heat: 1.0, pressure: 0, oxygen: 0, biomass: 0 },
    meteorType: 'iridium'
  },
  {
    id: 'pressure_rocket',
    name: '磁場保護ロケット',
    icon: '💨',
    desc: '気圧倍率 +100% ＆ 上空からウラン隕石シャワーを即座に誘致！',
    cost: { uranium: 2, superAlloy: 1, titanium: 2 },
    bonus: { heat: 0, pressure: 1.0, oxygen: 0, biomass: 0 },
    meteorType: 'uranium'
  },
  {
    id: 'oxygen_rocket',
    name: '植物種子散布ロケット',
    icon: '🌱',
    desc: '酸素＆バイオマス倍率 +100%（惑星の緑化と呼吸可能大気を大幅加速！）',
    cost: { seed: 2, superAlloy: 1, magnesium: 2 },
    bonus: { heat: 0, pressure: 0, oxygen: 1.0, biomass: 1.0 },
    meteorType: null
  },
  {
    id: 'gps_satellite',
    name: 'GPS衛星 T1',
    icon: '🛰️',
    desc: 'リアルタイム惑星レーダー＆ミニマップを常時解放！さらに全指標 +50%',
    cost: { aluminum: 2, silicon: 2, cobalt: 2, titanium: 2 },
    bonus: { heat: 0.5, pressure: 0.5, oxygen: 0.5, biomass: 0.5 },
    unlocksGps: true,
    meteorType: null
  }
];

export function isBuildingUnlocked(b, metrics, unlockedIds) {
  if (unlockedIds.includes(b.id)) return true;
  if (b.unlockMetric) {
    return (metrics[b.unlockMetric] || 0) >= (b.unlockVal || 0);
  }
  const ti = (metrics.heat || 0) + (metrics.pressure || 0) + (metrics.oxygen || 0) + (metrics.biomass || 0);
  return ti >= (b.unlockTi || 0);
}

export function formatUnlockRequirement(b) {
  if (b.unlockMetric === 'heat') return `🔥 ${formatHeat(b.unlockVal)}`;
  if (b.unlockMetric === 'pressure') return `💨 ${formatPressure(b.unlockVal)}`;
  if (b.unlockMetric === 'oxygen') return `🫧 ${formatOxygen(b.unlockVal)}`;
  if (b.unlockMetric === 'biomass') return `🌿 ${formatBiomass(b.unlockVal)}`;
  return `🌍 ${formatTi(b.unlockTi)}`;
}

// 原作通りの単位フォーマッター (kTi/MTi/GTi, nK/µK, nPa/µPa, ppt/ppm, kg/t)
export function formatTi(tiVal) {
  if (tiVal >= 1000000) return `${(tiVal / 1000000).toFixed(2)} GTi`;
  if (tiVal >= 1000) return `${(tiVal / 1000).toFixed(2)} MTi`;
  return `${tiVal.toFixed(1)} kTi`;
}

export function formatHeat(v) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} µK`;
  return `${v.toFixed(1)} nK`;
}

export function formatPressure(v) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} µPa`;
  return `${v.toFixed(1)} nPa`;
}

export function formatOxygen(v) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} ppm`;
  return `${v.toFixed(1)} ppt`;
}

export function formatBiomass(v) {
  if (v >= 1000) return `${(v / 1000).toFixed(2)} t`;
  return `${v.toFixed(1)} kg`;
}
