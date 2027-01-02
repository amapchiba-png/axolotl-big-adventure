// 全150種類のバイオーム ＆ 全50種類のプレイ可能惑星ワールドカタログ（v5.0.0）

export const WORLD_CATEGORIES = [
  { id: 'all', name: 'すべて (50)' },
  { id: 'terrestrial', name: '🪐 地球型・標準' },
  { id: 'volcanic', name: '🌋 火山・溶岩' },
  { id: 'ice', name: '❄️ 氷結・極寒' },
  { id: 'ocean', name: '🏝️ 海洋・諸島' },
  { id: 'crystal', name: '💎 結晶・神秘' },
  { id: 'desert', name: '🏜️ 砂漠・渓谷' },
  { id: 'exotic', name: '🌌 異星・重力異常' }
];

// === 全150種類の固有バイオーム ===
// 各要素: [name, icon, groundHex, accentHex, terrainStyle, propStyle]
const RAW_BIOMES = [
  // 1-20: 火山・溶岩・熱泉系
  ['灼熱の溶岩カルデラ', '🌋', 0x2a1d1f, 0xff4500, 'volcano', 'volcano'],
  ['黒曜石の尖塔群', '🖤', 0x1e1b22, 0xf97316, 'spire', 'spire'],
  ['マグマ河川渓谷', '🔥', 0x3b1c18, 0xff6b00, 'gorge', 'volcano'],
  ['灰色の火山灰原', '🌫️', 0x52525b, 0xfb923c, 'dunes', 'vent'],
  ['紅蓮の玄武岩台地', '🟥', 0x5c2018, 0xef4444, 'mesa', 'spire'],
  ['間欠泉の熱水盆地', '♨️', 0x6b5344, 0x38bdf8, 'basin', 'vent'],
  ['硫黄の毒霧地帯', '🟡', 0xcab538, 0xeab308, 'basin', 'vent'],
  ['黄金硫黄の結晶谷', '✨', 0xb89b28, 0xfde047, 'gorge', 'crystal'],
  ['焦土のクレーター原', '☄️', 0x452b24, 0xf97316, 'crater', 'wreck'],
  ['赤熱イリジウム大洞窟', '💎', 0x8f2c28, 0xff4d5a, 'gorge', 'crystal'],
  ['火口湖の黒砂浜', '⚫', 0x27272a, 0xea580c, 'basin', 'volcano'],
  ['溶岩トンネルの丘', '🕳️', 0x3d2522, 0xff5500, 'ridge', 'arch'],
  ['炎柱の断崖', '🔥', 0x612119, 0xf59e0b, 'mesa', 'volcano'],
  ['灼熱シルトの干潟', '🟠', 0x9a4a2a, 0xfb923c, 'basin', 'vent'],
  ['鉄錆の溶岩段丘', '⚙️', 0x7c3a24, 0xd97706, 'mesa', 'spire'],
  ['噴煙のカルスト台地', '💨', 0x57534e, 0xfbbf24, 'ridge', 'vent'],
  ['深紅のマグマ島', '🌋', 0x4c1d1d, 0xf87171, 'volcano', 'volcano'],
  ['焼結ガラスの砂漠', '🔮', 0x443338, 0xfb7185, 'dunes', 'crystal'],
  ['赤鉄鉱の溶岩原', '🪨', 0x6e2c26, 0xef4444, 'ridge', 'spire'],
  ['白煙の熱水噴出孔', '♨️', 0x78716c, 0xe0f2fe, 'basin', 'vent'],

  // 21-40: 氷結・氷河・極寒系
  ['氷の氷河谷', '❄️', 0xc8e7f8, 0x38bdf8, 'glacier', 'ice'],
  ['永久凍土の白雪原', '☃️', 0xe2f1fb, 0x93c5fd, 'dunes', 'ice'],
  ['蒼氷の巨大クレバス', '🧊', 0x7dd3fc, 0x0284c7, 'gorge', 'ice'],
  ['ウラン氷河クレーター', '☢️', 0x93c5bd, 0x4ade80, 'crater', 'crystal'],
  ['氷柱のクリスタル大聖堂', '🏰', 0xbae6fd, 0x60a5fa, 'spire', 'ice'],
  ['吹雪の凍結高原', '🌬️', 0xdbeafe, 0xbfdbfe, 'mesa', 'ice'],
  ['青氷の自然アーチ峡谷', '🌉', 0x99d6f5, 0x38bdf8, 'ridge', 'arch'],
  ['凍結メタンの湖底', '🫧', 0x67a8c4, 0x22d3ee, 'basin', 'ice'],
  ['白銀の霜柱丘陵', '🏔️', 0xe0f2fe, 0xf8fafc, 'ridge', 'ice'],
  ['極夜オーロラの雪原', '🌌', 0x8eaec9, 0x34d399, 'dunes', 'crystal'],
  ['ドライアイスの霧谷', '💨', 0xcbd5e1, 0x94a3b8, 'gorge', 'vent'],
  ['氷漬けの墜落船跡', '🚢', 0x9fb8cc, 0x38bdf8, 'basin', 'wreck'],
  ['凍土の古代石柱群', '🏛️', 0xb0c4d4, 0x60a5fa, 'mesa', 'obelisk'],
  ['銀雪のカルデラ', '❄️', 0xd8eefc, 0x7dd3fc, 'crater', 'ice'],
  ['コバルト氷結晶の丘', '🔵', 0x78b4e6, 0x3b82f6, 'ridge', 'crystal'],
  ['氷瀑の断崖', '💧', 0x8cc8e8, 0x0ea5e9, 'mesa', 'ice'],
  ['極寒ツンドラの苔原', '🌿', 0x7da698, 0x34d399, 'basin', 'ice'],
  ['流氷の入り江', '🧊', 0xa6d8f0, 0x38bdf8, 'basin', 'ice'],
  ['ダイヤモンドダスト渓谷', '✨', 0xe8f4fc, 0xfef08a, 'gorge', 'crystal'],
  ['蒼白の氷山連峰', '⛰️', 0xb8dcf0, 0x93c5fd, 'volcano', 'ice'],

  // 41-60: 砂漠・渓谷・メサ系
  ['黄金の砂丘海', '🏜️', 0xd49c5a, 0xfbbf24, 'dunes', 'arch'],
  ['大アーチ＆砂の滝', '🌉', 0xb56b45, 0xe6b87a, 'ridge', 'arch'],
  ['紅土の段丘メサ', '🧱', 0xa85236, 0xf97316, 'mesa', 'obelisk'],
  ['風食キノコ岩の荒野', '🪨', 0xb8764c, 0xd97706, 'spire', 'arch'],
  ['乾いた古代大河跡', '〰️', 0x9e6c4b, 0xc29b6c, 'gorge', 'wreck'],
  ['塩湖の白砂盆地', '🧂', 0xe6dec8, 0xfef3c7, 'basin', 'crystal'],
  ['砂嵐の巨大墜落船帯', '🚢', 0x9c6644, 0xf97316, 'dunes', 'wreck'],
  ['赤砂岩の迷宮峡谷', '🏜️', 0xa64e32, 0xea580c, 'gorge', 'arch'],
  ['夕焼け色のテーブルマウンテン', '🌅', 0xb85a3a, 0xfb923c, 'mesa', 'obelisk'],
  ['鉄砂の黒砂丘', '⚫', 0x4b4846, 0x94a3b8, 'dunes', 'spire'],
  ['オアシス予定の枯れ谷', '🌴', 0x8f7a56, 0x22c55e, 'basin', 'arch'],
  ['銅錆色の岩山', '🟤', 0x8a5840, 0x34d399, 'ridge', 'spire'],
  ['黄土の化石渓谷', '🦴', 0xc2955e, 0xfde68a, 'gorge', 'obelisk'],
  ['双子アーチの砂原', '🌉', 0xba7548, 0xfbbf24, 'dunes', 'arch'],
  ['赤茶の隕石衝突跡', '☄️', 0x8c4230, 0xf97316, 'crater', 'wreck'],
  ['白亜の石灰岩台地', '⬜', 0xd6cfc2, 0xf8fafc, 'mesa', 'obelisk'],
  ['風紋の琥珀砂漠', '🟠', 0xd98a3c, 0xf59e0b, 'dunes', 'crystal'],
  ['断層崖の赤色回廊', '⛰️', 0x99422c, 0xef4444, 'gorge', 'arch'],
  ['砂漠の前哨基地跡', '⛺', 0xb06c44, 0x38bdf8, 'mesa', 'wreck'],
  ['乾季のひび割れ盆地', '🌵', 0xa67c52, 0x84cc16, 'basin', 'vent'],

  // 61-80: 結晶・鉱脈・神秘系
  ['アルミニウムの六角丘', '🪙', 0x6e7886, 0xe2e8f0, 'spire', 'spire'],
  ['紫水晶の結晶渓谷', '🔮', 0x5c3c72, 0xc084fc, 'gorge', 'crystal'],
  ['ゼオライトの白結晶森', '🤍', 0xcbd5e1, 0xf8fafc, 'spire', 'crystal'],
  ['エメラルド鉱脈の谷', '💚', 0x2c5e4a, 0x34d399, 'gorge', 'crystal'],
  ['サファイア蒼結晶原', '💙', 0x27426b, 0x38bdf8, 'ridge', 'crystal'],
  ['トパーズ黄金鉱床', '💛', 0x8c6d24, 0xfbbf24, 'basin', 'crystal'],
  ['ルビー紅結晶のカルデラ', '❤️', 0x732434, 0xfb7185, 'crater', 'crystal'],
  ['オスミウムの蒼白洞窟', '💠', 0x364f6b, 0x60a5fa, 'gorge', 'crystal'],
  ['超合金の隕石結晶帯', '⭐', 0x786232, 0xfbbf24, 'crater', 'crystal'],
  ['虹色オパールの丘', '🌈', 0x665878, 0xf472b6, 'ridge', 'crystal'],
  ['水晶柱の鏡面盆地', '🪞', 0x94a3b8, 0xe0f2fe, 'basin', 'crystal'],
  ['蛍石の夜光渓谷', '✨', 0x2e4a52, 0x2dd4bf, 'gorge', 'crystal'],
  ['チタン鉱脈の銀台地', '🔩', 0x748290, 0xd0dce6, 'mesa', 'spire'],
  ['シリコン黒曜結晶原', '🧲', 0x333c48, 0x94a3b8, 'ridge', 'spire'],
  ['マグネシウム白銀谷', '⚡', 0xa8a498, 0xf5e6c8, 'gorge', 'crystal'],
  ['碧玉の段丘', '🟢', 0x3b6b58, 0x4ade80, 'mesa', 'crystal'],
  ['深紫アメジストの環状列石', '🔮', 0x4a2e63, 0xa855f7, 'crater', 'obelisk'],
  ['星屑クォーツの砂浜', '🌟', 0xa2b0c2, 0xfef08a, 'basin', 'crystal'],
  ['紅玉髄の峡谷', '♦️', 0x8a3430, 0xf87171, 'gorge', 'crystal'],
  ['月長石の静寂高原', '🌙', 0x64748b, 0xbae6fd, 'mesa', 'crystal'],

  // 81-100: キノコ・生態・森・湿原系
  ['発光キノコ渓谷', '🍄', 0x264b5e, 0xa855f7, 'gorge', 'mushroom'],
  ['シアン菌糸の幻想森', '🩵', 0x1e4c5a, 0x22d3ee, 'basin', 'mushroom'],
  ['巨大傘キノコの台地', '🍄', 0x3b3556, 0xc084fc, 'mesa', 'mushroom'],
  ['翠の苔むす湿原', '🌿', 0x3b6e4c, 0x4ade80, 'basin', 'mushroom'],
  ['古樹の根が張る大峡谷', '🌳', 0x4a6b3e, 0x22c55e, 'gorge', 'arch'],
  ['胞子霧のバイオ盆地', '🌱', 0x2f5e4e, 0x34d399, 'basin', 'mushroom'],
  ['黄金シダの草原', '🌾', 0x7c8a3c, 0xfbbf24, 'dunes', 'mushroom'],
  ['桜色サンゴ苔の丘', '🌸', 0x7c5268, 0xf472b6, 'ridge', 'mushroom'],
  ['深緑のジャングル盆地', '🌴', 0x245438, 0x16a34a, 'basin', 'mushroom'],
  ['蛍舞う発光湿原', '✨', 0x24424c, 0xfde047, 'basin', 'mushroom'],
  ['翡翠の棚田丘陵', '🟩', 0x387854, 0x34d399, 'mesa', 'obelisk'],
  ['紅紅葉の異星樹林', '🍁', 0x8a4234, 0xf97316, 'ridge', 'mushroom'],
  ['藍色の深層菌床', '🫐', 0x243054, 0x60a5fa, 'gorge', 'mushroom'],
  ['琥珀樹液の渓谷', '🍯', 0x8c622c, 0xf59e0b, 'gorge', 'mushroom'],
  ['蝶の楽園メドウ', '🦋', 0x4c8256, 0xfbbf24, 'dunes', 'mushroom'],
  ['水草ゆらぐ浅瀬原', '🌊', 0x2c6e68, 0x2dd4bf, 'basin', 'mushroom'],
  ['巨木切り株の遺跡森', '🪵', 0x5c4a38, 0x4ade80, 'mesa', 'obelisk'],
  ['蛍光プランクトン湿地', '🫧', 0x1d4d5e, 0x38bdf8, 'basin', 'vent'],
  ['白樺風の銀樹林', '🌲', 0x6b8274, 0xe2e8f0, 'ridge', 'spire'],
  ['花畑の楽園カルデラ', '🌺', 0x4d8252, 0xf472b6, 'crater', 'mushroom'],

  // 101-120: 海洋・諸島・滝・珊瑚系
  ['エメラルド環礁', '🏝️', 0x8a8262, 0x2dd4bf, 'basin', 'arch'],
  ['ターコイズの滝渓谷', '💧', 0x4a7682, 0x38bdf8, 'gorge', 'arch'],
  ['白砂のサンゴ諸島', '🐚', 0xd8d0b8, 0x38bdf8, 'dunes', 'crystal'],
  ['深海溝の沈没船海域', '⚓', 0x1e3a4c, 0x0ea5e9, 'gorge', 'wreck'],
  ['潮だまりの岩礁地帯', '🦀', 0x62706e, 0x22d3ee, 'basin', 'spire'],
  ['蒼の海食洞アーチ', '🌊', 0x466b7a, 0x38bdf8, 'ridge', 'arch'],
  ['真珠貝の干潟', '🫧', 0xbfb8a8, 0xf0f9ff, 'basin', 'crystal'],
  ['蓮の花咲く静寂湖', '🪷', 0x346b5e, 0xf472b6, 'basin', 'mushroom'],
  ['海底火山の熱水礁', '🌋', 0x2c3e4c, 0xf97316, 'volcano', 'vent'],
  ['紺碧のラグーン盆地', '🏖️', 0x386680, 0x38bdf8, 'basin', 'arch'],
  ['石灰棚の階段滝', '💦', 0xb0c4c8, 0x7dd3fc, 'mesa', 'vent'],
  ['海霧の灯台岬', '🗼', 0x5c6e78, 0xfbbf24, 'ridge', 'obelisk'],
  ['アクアマリン浅瀬', '💎', 0x4c8c96, 0x2dd4bf, 'basin', 'crystal'],
  ['難破貨物船の入り江', '🚢', 0x5a6870, 0xf97316, 'basin', 'wreck'],
  ['奇岩の海岸線', '🪨', 0x7a6c5e, 0x38bdf8, 'spire', 'spire'],
  ['マングローブ湿地帯', '🌿', 0x385e4c, 0x22c55e, 'basin', 'mushroom'],
  ['青い洞窟の入江', '💙', 0x244c6e, 0x38bdf8, 'gorge', 'arch'],
  ['黄金ビーチの砂嘴', '☀️', 0xd6b478, 0xfbbf24, 'dunes', 'arch'],
  ['満潮のクレーター湾', '🌙', 0x3a5c72, 0x60a5fa, 'crater', 'arch'],
  ['ウーパー湧水聖域', '✨', 0x347a74, 0x7ef2c9, 'basin', 'crystal'],

  // 121-150: 古代遺跡・重力異常・異星・宇宙系
  ['古代の異星遺跡（ワーデン神殿）', '🏛️', 0xc29b6c, 0xfbbf24, 'mesa', 'obelisk'],
  ['重力異常・浮遊岩渓谷', '🪨', 0x33475c, 0x38bdf8, 'gorge', 'floating'],
  ['宙に浮く結晶列島', '🌌', 0x2c3454, 0xa855f7, 'gorge', 'floating'],
  ['ワーデンの環状神殿', '⭕', 0xb89668, 0x38bdf8, 'crater', 'obelisk'],
  ['巨人のモノリス原野', '🗿', 0x585c68, 0xfbbf24, 'dunes', 'obelisk'],
  ['反重力リングの裂谷', '💫', 0x24344c, 0x22d3ee, 'gorge', 'floating'],
  ['星見の古代天文台', '🔭', 0x6e6a7c, 0xfde047, 'mesa', 'obelisk'],
  ['時空歪みの紫霧谷', '🌀', 0x3c2854, 0xc084fc, 'gorge', 'floating'],
  ['墜落宇宙母船の墓場', '🚀', 0x5a585c, 0xf97316, 'crater', 'wreck'],
  ['旧文明のエネルギー塔跡', '⚡', 0x485664, 0x38bdf8, 'mesa', 'obelisk'],
  ['磁気嵐の鉄柱渓谷', '🧲', 0x3d4452, 0x60a5fa, 'spire', 'spire'],
  ['放棄された前哨基地群', '⛺', 0x7a6050, 0xf97316, 'mesa', 'wreck'],
  ['星墜ちの巨大クレーター', '☄️', 0x4c3c44, 0xfb923c, 'crater', 'wreck'],
  ['異星文字の石板峡谷', '📜', 0x9e8462, 0xfbbf24, 'gorge', 'obelisk'],
  ['浮遊ピラミッドの空域', '🔺', 0x5e5468, 0xfbbf24, 'gorge', 'floating'],
  ['青白い月のクレーター原', '🌕', 0x8c929c, 0xe2e8f0, 'crater', 'spire'],
  ['深紅火星の大地溝帯', '🔴', 0x8c3828, 0xf97316, 'gorge', 'arch'],
  ['黄金都市の埋没遺跡', '👑', 0xc49c48, 0xfde047, 'mesa', 'obelisk'],
  ['プラズマ放電の尖塔原', '⚡', 0x2c3652, 0x38bdf8, 'spire', 'crystal'],
  ['星雲霧の静寂盆地', '🌌', 0x3a2e52, 0xf472b6, 'basin', 'floating'],
  ['古代ワープゲートの丘', '🌀', 0x525c72, 0x22d3ee, 'ridge', 'arch'],
  ['無重力クリスタル島', '💎', 0x344864, 0x7ef2ff, 'gorge', 'floating'],
  ['衛星残骸の軌道落下帯', '🛰️', 0x5e646e, 0x38bdf8, 'dunes', 'wreck'],
  ['黒鉄の古代要塞跡', '🏯', 0x343840, 0xf97316, 'mesa', 'obelisk'],
  ['翡翠の浮遊庭園', '🌿', 0x386658, 0x34d399, 'gorge', 'floating'],
  ['星環を見上げる展望峰', '🪐', 0x6e5c64, 0xfbbf24, 'volcano', 'obelisk'],
  ['深淵ダークマター盆地', '🕳️', 0x1a1a28, 0xa855f7, 'basin', 'floating'],
  ['黄金比の幾何学台地', '📐', 0x9a8868, 0xfbbf24, 'mesa', 'obelisk'],
  ['異星樹と遺跡の融合谷', '🌳', 0x4c6852, 0x34d399, 'gorge', 'obelisk'],
  ['創世のセントラル聖域', '🌟', 0x54787c, 0x7ef2c9, 'crater', 'floating']
];

export const BIOMES_150 = RAW_BIOMES.map((b, i) => ({
  id: `biome_${String(i + 1).padStart(3, '0')}`,
  index: i,
  name: b[0],
  icon: b[1],
  color: b[2],
  accent: b[3],
  terrainStyle: b[4],
  propStyle: b[5]
}));

// === 全50種類のプレイ可能惑星ワールド ===
// [id, name, icon, category, skyStartHex, skyEndHex, waterHex, biomeRangeStart, desc]
const RAW_WORLDS = [
  // 1-8: 地球型・標準
  ['prime', '惑星プライム（標準）', '🪐', 'terrestrial', 0xb85b34, 0x3298e6, 0x1ea8cc, 0, '王道プラネットクラフター！全要素がバランスよく揃う基準惑星'],
  ['aqua_nova', 'アクア・ノヴァ', '🌍', 'terrestrial', 0x9c5a3c, 0x2b9ce8, 0x1cc4d8, 80, '豊かな水と緑が芽吹きやすい生命の楽園候補星'],
  ['terra_deux', 'テラ・ドゥ', '🌎', 'terrestrial', 0xa8643e, 0x38a2eb, 0x22a6cc, 40, '大渓谷と広大な盆地が連なる第二の地球候補'],
  ['gaia_seed', 'ガイア・シード', '🌱', 'terrestrial', 0x8f623c, 0x30a8d8, 0x20b8a8, 84, '菌糸・キノコ・湿原バイオームが豊富な生態系重視ワールド'],
  ['eden_ridge', 'エデン・リッジ', '⛰️', 'terrestrial', 0xa45e42, 0x3894e0, 0x1d9cc4, 90, '棚田丘陵と花畑カルデラが織りなす絶景高地ワールド'],
  ['horizon_ix', 'ホライゾン IX', '🌅', 'terrestrial', 0xc2683a, 0x4298e6, 0x2298c4, 48, '夕焼け色のメサと広大な平原が広がる開拓惑星'],
  ['verdan_prime', 'ヴェルダン・プライム', '🌿', 'terrestrial', 0x826038, 0x2ca4d4, 0x1ea89a, 82, '古樹と苔原が広がる緑化特化ワールド'],
  ['solaris_iv', 'ソラリス IV', '☀️', 'terrestrial', 0xc47238, 0x3aa4f0, 0x24b4d4, 60, '鉱脈と草原が調和した明るい太陽系惑星'],

  // 9-16: 火山・溶岩系
  ['canyon', '紅蓮の大渓谷', '🌋', 'volcanic', 0x9e3420, 0x4b7cb0, 0x1e88a8, 0, '灼熱の溶岩カルデラと切り立った紅蓮渓谷が支配する火山惑星'],
  ['ignis_core', 'イグニス・コア', '🔥', 'volcanic', 0x8c2418, 0x5278a8, 0x227a96, 2, 'マグマ河川と黒曜石尖塔が連なる超高熱ワールド'],
  ['vulcan_omega', 'ヴァルカン Ω', '☄️', 'volcanic', 0x7a2a1e, 0x4c80b4, 0x1c84a2, 6, '硫黄の毒霧と間欠泉が噴き出す地熱エネルギー惑星'],
  ['obsidian_ring', 'オブシディアン・リング', '🖤', 'volcanic', 0x5c2424, 0x4472a4, 0x1e7c9e, 1, '黒曜石と赤熱イリジウム洞窟が輝く暗黒火山星'],
  ['pyro_caldera', 'パイロ・カルデラ', '♨️', 'volcanic', 0xa63a22, 0x4e84b8, 0x2290b0, 10, '無数の火口湖と熱水盆地が広がる温泉火山惑星'],
  ['cinder_fall', 'シンダー・フォール', '🌫️', 'volcanic', 0x6e4238, 0x5084b4, 0x228ca8, 3, '火山灰原と焦土クレーターに覆われた灰色の星'],
  ['magma_crown', 'マグマ・クラウン', '👑', 'volcanic', 0x962e1c, 0x487cb0, 0x1c84a4, 12, '炎柱の断崖と深紅マグマ島がそびえる王者の火山星'],
  ['sulfur_dawn', 'サルファー・ドーン', '🟡', 'volcanic', 0x9c8228, 0x4490c4, 0x24a2b8, 5, '黄金の硫黄結晶谷と白煙噴出孔が広がる化学惑星'],

  // 17-24: 氷結・極寒系
  ['glacier', '氷結の星（グレイシア）', '❄️', 'ice', 0x688ea8, 0x4aa8f0, 0x24b4dc, 20, '白銀の氷河谷と永久凍土が支配する極寒惑星'],
  ['cryo_haven', 'クライオ・ヘイヴン', '🧊', 'ice', 0x5c84a2, 0x3fa0e8, 0x1ea8d4, 22, '蒼氷クレバスとクリスタル大聖堂が輝く氷の秘境'],
  ['borealis_x', 'ボレアリス X', '🌌', 'ice', 0x4c6e94, 0x3894dc, 0x1c9ec8, 28, '極夜オーロラの雪原とコバルト氷結晶が美しい星'],
  ['frost_crater', 'フロスト・クレーター', '☢️', 'ice', 0x5a7e8a, 0x449cd8, 0x22a8c8, 23, 'ウラン氷河クレーターと凍結メタン湖が眠る寒冷星'],
  ['snow_arch', 'スノー・アーチ', '🌉', 'ice', 0x7298b2, 0x4eaef2, 0x28bce0, 26, '青氷の自然アーチと銀雪カルデラが連なる絶景氷星'],
  ['permafrost_v', 'パーマフロスト V', '☃️', 'ice', 0x64869e, 0x429ee0, 0x20a8ce, 21, '吹雪の凍結高原と氷漬けの墜落船が眠る極地ワールド'],
  ['cobalt_frost', 'コバルト・フロスト', '🔵', 'ice', 0x4e7aa4, 0x3896e4, 0x1ea4d8, 30, '青いコバルト氷結晶とダイヤモンドダスト渓谷の星'],
  ['icefall_peak', 'アイスフォール・ピーク', '🏔️', 'ice', 0x6c92ac, 0x48a4ec, 0x24b0d8, 34, '氷瀑の断崖と蒼白の氷山連峰がそびえるアルプス惑星'],

  // 25-31: 海洋・諸島系
  ['archipelago', 'アクア諸島（大海洋）', '🏝️', 'ocean', 0x8a6448, 0x28a4ec, 0x14b8dc, 100, '広い海とエメラルド環礁が点在する海洋建築ワールド'],
  ['coral_atoll', 'コーラル・アトール', '🐚', 'ocean', 0x9c7252, 0x2cb0f0, 0x18c4e0, 102, '白砂のサンゴ諸島と真珠貝干潟が広がる南国惑星'],
  ['pelagia_deep', 'ペラギア深海星', '⚓', 'ocean', 0x646274, 0x2494d8, 0x1094c4, 103, '深海溝の沈没船と海底火山熱水礁が眠る深海ワールド'],
  ['lagoon_prime', 'ラグーン・プライム', '🏖️', 'ocean', 0x9a7650, 0x30b2f0, 0x18c2dc, 108, '紺碧のラグーンとターコイズの滝渓谷が美しい水の星'],
  ['lotus_sea', 'ロータス・シー', '🪷', 'ocean', 0x7a6c64, 0x2ca8e0, 0x18baa8, 107, '蓮の花咲く静寂湖とウーパー湧水聖域の癒し惑星'],
  ['cascade_world', 'カスケード・ワールド', '💦', 'ocean', 0x7e6e60, 0x2ea8e8, 0x1cb4dc, 110, '石灰棚の階段滝と青い洞窟の入江が連なる滝の惑星'],
  ['marina_spire', 'マリーナ・スパイア', '🗼', 'ocean', 0x826a5a, 0x2a9ee4, 0x16accf, 111, '海霧の灯台岬と奇岩の海岸線が連なる冒険海洋星'],

  // 32-38: 結晶・神秘系
  ['prism_world', 'プリズム・ワールド', '💎', 'crystal', 0x7c5878, 0x4698e8, 0x24b4dc, 60, '虹色オパールと紫水晶渓谷が輝く宝石惑星'],
  ['amethyst_vale', 'アメジスト・ヴェイル', '🔮', 'crystal', 0x684274, 0x4c8ce0, 0x2a9ed8, 61, '紫水晶と深紫環状列石に包まれた神秘の紫色ワールド'],
  ['aluminum_nexus', 'アルミニウム・ネクサス', '🪙', 'crystal', 0x6e727c, 0x4498dc, 0x24a4cc, 60, '六角柱状節理とチタン・シリコン鉱脈が豊富な金属星'],
  ['emerald_gem', 'エメラルド・ジェム', '💚', 'crystal', 0x4e6e5c, 0x30a8c8, 0x1cb8a8, 63, 'エメラルド鉱脈と碧玉の段丘が輝く翠の宝石星'],
  ['sapphire_core', 'サファイア・コア', '💙', 'crystal', 0x465c84, 0x3496ea, 0x1ca4e0, 64, 'サファイア蒼結晶とオスミウム洞窟が眠る蒼玉惑星'],
  ['starlight_quartz', 'スターライト・クォーツ', '🌟', 'crystal', 0x786e82, 0x48a2ec, 0x28b8dc, 68, '超合金隕石帯と星屑クォーツ砂浜がきらめく星'],
  ['opal_mist', 'オパール・ミスト', '🌈', 'crystal', 0x7a5e72, 0x4aa0e4, 0x28b2d4, 69, '蛍石の夜光渓谷と水晶柱の鏡面盆地が広がる幻想星'],

  // 39-44: 砂漠・渓谷系
  ['dune_imperium', 'デューン・インペリウム', '🏜️', 'desert', 0xc88242, 0x4aa0e2, 0x22a8c8, 40, '果てしない黄金の砂丘海と琥珀砂漠が広がる砂の惑星'],
  ['red_labyrinth', 'レッド・ラビリンス', '🧱', 'desert', 0xb04e32, 0x4696dc, 0x209ec0, 42, '紅土の段丘メサと赤砂岩の迷宮峡谷が入り組む星'],
  ['salt_flats_ix', 'ソルトフラッツ IX', '🧂', 'desert', 0xc8b28c, 0x4ea8ea, 0x28b4d4, 45, '真っ白な塩湖盆地と白亜の石灰岩台地が広がる惑星'],
  ['fossil_gorge', 'フォッシル・ゴージ', '🦴', 'desert', 0xb87e4a, 0x489ce0, 0x22a4c4, 44, '古代大河跡と黄土の化石渓谷を巡る考古学ワールド'],
  ['amber_mesa', 'アンバー・メサ', '🌅', 'desert', 0xc46e38, 0x4498de, 0x20a0c4, 48, 'テーブルマウンテンと双子アーチが並ぶ大西部惑星'],
  ['iron_desert', 'アイアン・デザート', '⚙️', 'desert', 0x7a5444, 0x4690d4, 0x2298bc, 49, '鉄砂の黒砂丘と難破船帯が広がる重工業砂漠星'],

  // 45-50: 異星・重力異常・古代遺跡系
  ['warden_legacy', 'ワーデン・レガシー', '🏛️', 'exotic', 0x9e7a52, 0x3e9ce4, 0x20b0cc, 120, '古代ワーデン神殿と黄金都市の埋没遺跡が眠るロマン惑星'],
  ['aether_float', 'エーテル・フロート', '🪨', 'exotic', 0x4a5a7a, 0x3ca4ec, 0x20b4dc, 121, '重力異常の浮遊岩渓谷と宙に浮く結晶列島を飛び回る天空星'],
  ['nebula_rift', 'ネビュラ・リフト', '🌌', 'exotic', 0x563c6e, 0x4c8ce6, 0x2a9cd8, 126, '時空歪みの紫霧谷と星雲霧盆地が広がる異次元惑星'],
  ['monolith_zero', 'モノリス・ゼロ', '🗿', 'exotic', 0x5c5e6c, 0x4296dc, 0x22a4c8, 124, '巨人のモノリス原野と古代ワープゲートが立ち並ぶ謎の星'],
  ['wreck_graveyard', 'レック・グレイヴヤード', '🚀', 'exotic', 0x785042, 0x448ed4, 0x2098bc, 128, '無数の墜落宇宙母船と衛星残骸が眠るサルベージ惑星'],
  ['genesis_omega', 'ジェネシス Ω（究極星）', '🌟', 'exotic', 0x625a78, 0x38b2ec, 0x1cc4dc, 134, '浮遊ピラミッド・翡翠の浮遊庭園・創世の聖域が集う究極ワールド']
];

// 決定論的ハッシュで各惑星に「10個の固有バイオーム」を150種類から割り当て（1200m広大ワールドに配置！）
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const WORLD_PRESETS = RAW_WORLDS.map((w, idx) => {
  const rng = seededRand((idx + 1) * 9719 + 31337);
  const baseStart = w[7];
  const chosenIndices = new Set();

  // 最初の6個は惑星テーマ帯のバイオームから選定、残り4個は150種全体から多彩に選定
  for (let k = 0; k < 6; k++) {
    chosenIndices.add((baseStart + k * 2 + Math.floor(rng() * 3)) % BIOMES_150.length);
  }
  let guard = 0;
  while (chosenIndices.size < 10 && guard < 200) {
    guard++;
    chosenIndices.add(Math.floor(rng() * BIOMES_150.length));
  }

  // 半径1200mの超広大ワールドに内周(240〜480m)5個＋外周(580〜920m)5個の計10バイオームを配置！
  const biomeArr = [...chosenIndices].map((bi, slot) => {
    const isOuter = slot >= 5;
    const baseAngle = ((slot % 5) / 5) * Math.PI * 2 + (isOuter ? Math.PI / 5 : 0) + (rng() - 0.5) * 0.35;
    const dist = isOuter ? 600 + rng() * 290 : 210 + rng() * 220;
    const radius = isOuter ? 145 + rng() * 45 : 110 + rng() * 35;
    return {
      biome: BIOMES_150[bi],
      x: Math.round(Math.cos(baseAngle) * dist),
      z: Math.round(Math.sin(baseAngle) * dist),
      radius: Math.round(radius)
    };
  });

  return {
    id: w[0],
    index: idx,
    name: w[1],
    icon: w[2],
    category: w[3],
    skyStart: w[4],
    skyEnd: w[5],
    waterColor: w[6],
    desc: w[8],
    seed: (idx + 1) * 1337,
    regions: biomeArr
  };
});

export function getWorldConfig(worldId) {
  return WORLD_PRESETS.find((w) => w.id === worldId) || WORLD_PRESETS[0];
}

export function getBiomeAtWorld(worldId, x, z) {
  const cfg = getWorldConfig(worldId);
  const dist = Math.hypot(x, z);
  if (dist < 88) return { name: `中央：着陸地点（${cfg.name.split('（')[0]}盆地）`, icon: cfg.icon, biome: null };
  if (dist > 1030) return { name: '外周：惑星大山脈', icon: '⛰️', biome: null };

  let best = null;
  let bestScore = Infinity;
  for (const r of cfg.regions) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d < r.radius * 1.15 && d / r.radius < bestScore) {
      bestScore = d / r.radius;
      best = r;
    }
  }
  if (best) {
    return { name: `${best.biome.icon} ${best.biome.name}`, icon: best.biome.icon, biome: best.biome };
  }
  // どの固有領域の間でもない場合は最寄りバイオームの辺境として表示
  let nearest = cfg.regions[0];
  let nd = Infinity;
  for (const r of cfg.regions) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d < nd) { nd = d; nearest = r; }
  }
  return { name: `${nearest.biome.icon} ${nearest.biome.name}（外縁）`, icon: nearest.biome.icon, biome: nearest.biome };
}
