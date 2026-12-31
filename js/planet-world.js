import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js';

export const PLANET_RADIUS = 420;
export const GRID_SIZE = 4.0;

export function getBiomeName(x, z) {
  const dist = Math.hypot(x, z);
  if (dist < 78) return '中央：不時着盆地（中央湖エリア）';
  if (x >= 0 && z < 0) return '北東：イリジウム渓谷';
  if (x < 0 && z < 0) return '北西：氷の氷河谷';
  if (x >= 0 && z >= 0) return '南東：墜落母船の残骸エリア';
  return '南西：大アーチ峡谷';
}

// === 物理ベース環境反射マップ（金属・ガラス・氷・水面が現実の空と太陽を反射！） ===
export function buildRealisticEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(50, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x3a82c4) },
      horizonColor: { value: new THREE.Color(0xd8eef8) },
      groundColor: { value: new THREE.Color(0x524438) },
      sunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 col = d.y >= 0.0
          ? mix(horizonColor, topColor, pow(d.y, 0.55))
          : mix(horizonColor, groundColor, pow(-d.y, 0.5));
        float sunDot = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.85) * (pow(sunDot, 32.0) * 1.6 + pow(sunDot, 6.0) * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));
  const rt = pmrem.fromScene(envScene, 0.04);
  scene.environment = rt.texture;
  pmrem.dispose();
}

// === プロシージャル高精細テクスチャ生成（リアルな岩肌・水面・ソーラー格子・金属パネル） ===
function createTerrainTexture(baseHex, accentHex, speckHex) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // 岩の層と砂紋
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 7;
    ctx.fillStyle = Math.random() < 0.5 ? accentHex : speckHex;
    ctx.globalAlpha = 0.08 + Math.random() * 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

function createWaterNormalTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8080ff';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 22;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(175, 195, 255, 0.35)');
    g.addColorStop(1, 'rgba(128, 128, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}

function createSolarTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d2b52';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#4ea8de';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createMetalPanelTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfd9e2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#8b9aa6';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.strokeRect(128, 4, 124, 248);
  ctx.fillStyle = '#6c7c89';
  for (const [rx, ry] of [[18, 18], [238, 18], [18, 238], [238, 238]]) {
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

function createGratingTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  for (let i = 16; i < 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i, 248); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, i); ctx.lineTo(248, i); ctx.stroke();
  }
  // コーナーの安全イエローストライプ
  ctx.fillStyle = '#eab308';
  ctx.fillRect(6, 6, 32, 8);
  ctx.fillRect(218, 6, 32, 8);
  ctx.fillRect(6, 242, 32, 8);
  ctx.fillRect(218, 242, 32, 8);
  return new THREE.CanvasTexture(c);
}

const SOLAR_TEX = createSolarTexture();
const METAL_TEX = createMetalPanelTexture();
const GRATING_TEX = createGratingTexture();

// 半径420mの超広大地形（中央湖盆地＋4方向の個性的な峡谷・氷河・高台・外周大山脈）
export function getTerrainY(x, z) {
  const dist = Math.hypot(x, z);
  // 中央の高台（宇宙ポッドの島）
  const centerIsland = Math.exp(-(dist * dist) / 320) * 5.6;
  // 中央の広大な湖クレーター盆地（半径24〜82m）
  const basinRing = Math.exp(-Math.pow((dist - 50) / 26, 2)) * -6.2;
  // 遠方にも点在するサブ湖・渓谷のくぼみ
  const valleyWaves =
    Math.sin(x * 0.022) * Math.cos(z * 0.022) * 8.5 +
    Math.sin(x * 0.052 + z * 0.044) * 3.2 +
    Math.cos(x * 0.12 - z * 0.1) * 1.1;
  // 外周の壮大な山脈（半径290m以降）
  const outerMountains = Math.max(0, (dist - 280) * 0.28);
  // 中央付近は穏やかに
  const farBlend = Math.min(1, Math.max(0, (dist - 24) / 55));

  return -0.6 + centerIsland + basinRing + valleyWaves * farBlend + outerMountains;
}

export const RESOURCE_DEFS = {
  ice: { name: '氷塊（水の素）', icon: '❄️', color: 0xb8f8ff },
  titanium: { name: 'チタン鉱石', icon: '⚙️', color: 0xb8c8d4 },
  cobalt: { name: 'コバルト酸素鉱', icon: '🫧', color: 0x3b8eff },
  silicon: { name: 'シリコン結晶', icon: '🧲', color: 0x4b5563 },
  seed: { name: '胞子カプセル', icon: '🌱', color: 0x52d68a },
  iridium: { name: 'イリジウム熱核', icon: '💎', color: 0xff4d5a }
};

// 全14種類のフルラインナップ設備（足場・階段を含む完全再現！）
export const BUILDINGS = [
  {
    id: 'foundation', key: '1', name: '金属足場 (4x4)', icon: '🧱', unlockTi: 0,
    power: 0, rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { titanium: 1 }, snapGrid: true, isSurface: true, desc: '繋げて空中・湖上デッキ建築！'
  },
  {
    id: 'stairs', key: '2', name: '連絡階段', icon: '🪜', unlockTi: 0,
    power: 0, rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { titanium: 1 }, snapGrid: true, desc: '足場・屋根へ歩いて登れる (R回転)'
  },
  {
    id: 'habitat', key: '3', name: '居住モジュール', icon: '🏠', unlockTi: 0,
    power: -2, rates: { heat: 0.5, oxygen: 1.8, water: 0, biomass: 0 },
    cost: { titanium: 2, silicon: 1 }, snapGrid: true, isSurface: true, o2Refill: true, desc: '4x4基地 (屋根に建築可・O2回復)'
  },
  {
    id: 'wind', key: '4', name: '風力タービン', icon: '🌀', unlockTi: 0,
    power: 12, rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { titanium: 2 }, desc: '電力 +12 kW'
  },
  {
    id: 'heater', key: '5', name: 'ヒーター T1', icon: '🔥', unlockTi: 0,
    power: -3, rates: { heat: 3.0, oxygen: 0, water: 0.8, biomass: 0 },
    cost: { titanium: 2, silicon: 1, ice: 1 }, desc: '熱量 +3.0/s'
  },
  {
    id: 'vegetube', key: '6', name: '酸素発生機', icon: '🫧', unlockTi: 0,
    power: -4, rates: { heat: 0.3, oxygen: 3.5, water: 0, biomass: 0.4 },
    cost: { cobalt: 2, titanium: 1, ice: 1 }, o2Refill: true, desc: '酸素 +3.5/s (O2回復)'
  },
  {
    id: 'drill', key: '7', name: '自動採掘ドリル', icon: '⛏️', unlockTi: 40,
    power: -5, rates: { heat: 2.2, oxygen: 0.8, water: 0.5, biomass: 0 },
    cost: { titanium: 2, silicon: 1, cobalt: 1 }, minesResource: true, desc: '熱+2.2/s＆自動採掘'
  },
  {
    id: 'solar', key: '8', name: 'ソーラーパネル', icon: '☀️', unlockTi: 100,
    power: 28, rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { silicon: 2, titanium: 2, cobalt: 1 }, desc: '電力 +28 kW'
  },
  {
    id: 'condenser', key: '9', name: '大気凝縮機', icon: '💧', unlockTi: 180,
    power: -7, rates: { heat: 0.8, oxygen: 1.0, water: 5.8, biomass: 0.6 },
    cost: { ice: 3, titanium: 2, silicon: 1 }, desc: '水量 +5.8/s（湖を形成）'
  },
  {
    id: 'spreader', key: '0', name: '水草スプレッダー', icon: '🌿', unlockTi: 360,
    power: -8, rates: { heat: 0.8, oxygen: 4.0, water: 2.2, biomass: 8.5 },
    cost: { seed: 2, ice: 2, titanium: 2 }, desc: '生態系 +8.5/s（緑化）'
  },
  {
    id: 'reactor', key: '-', name: '核融合炉', icon: '⚛️', unlockTi: 620,
    power: 85, rates: { heat: 4.5, oxygen: 0, water: 0, biomass: 0 },
    cost: { iridium: 2, titanium: 3, silicon: 2 }, desc: '大電力 +85 kW・熱+4.5/s'
  },
  {
    id: 'biodome', key: '=', name: 'ウーパー保護ドーム', icon: '🏡', unlockTi: 900,
    power: -14, rates: { heat: 2.0, oxygen: 8.5, water: 5.0, biomass: 16.0 },
    cost: { titanium: 3, ice: 3, seed: 2, silicon: 2 }, o2Refill: true, spawnsFriend: true, desc: '生態系 +16/s (仲間移住)'
  },
  {
    id: 'rocket', key: '[', name: 'ロケット発射台', icon: '🚀', unlockTi: 1350,
    power: -18, rates: { heat: 9.0, oxygen: 9.0, water: 9.0, biomass: 9.0 },
    cost: { titanium: 4, iridium: 2, silicon: 2, cobalt: 2 }, desc: '全指標 +9.0/s（衛星展開）'
  },
  {
    id: 'optimizer', key: ']', name: '惑星オプティマイザー', icon: '📡', unlockTi: 1850,
    power: -24, rates: { heat: 14.0, oxygen: 14.0, water: 14.0, biomass: 18.0 },
    cost: { iridium: 3, ice: 3, seed: 3, titanium: 4 }, o2Refill: true, spawnsFriend: true, desc: '最終装置 全指標超ブースト'
  }
];

// === リアルな3D資源クラスター造形 ===
export function createRealisticResourceMesh(type) {
  const g = new THREE.Group();
  const def = RESOURCE_DEFS[type];

  if (type === 'ice') {
    // 透き通る氷柱クラスター
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xd8fbff,
      emissive: 0x3ba8c4,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.55,
      transparent: true,
      opacity: 0.88
    });
    const specs = [[0, 0.45, 0, 0.34, 1.05, 0.1], [-0.28, 0.32, 0.18, 0.24, 0.72, -0.3], [0.26, 0.3, -0.15, 0.22, 0.68, 0.35]];
    for (const [x, y, z, r, h, rz] of specs) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
      m.position.set(x, y, z);
      m.rotation.set(rz * 0.5, x * 2, rz);
      g.add(m);
    }
  } else if (type === 'titanium') {
    // 金属光沢のあるチタン岩塊
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.85, metalness: 0.25 });
    const veinMat = new THREE.MeshStandardMaterial({ color: 0xd8e6f0, roughness: 0.22, metalness: 0.88 });
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), rockMat);
    base.scale.set(1.2, 0.75, 1.0);
    base.position.y = 0.34;
    g.add(base);
    for (let i = 0; i < 4; i++) {
      const nugget = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.26), veinMat);
      nugget.position.set((i - 1.5) * 0.2, 0.46 + (i % 2) * 0.12, (i % 2 - 0.5) * 0.28);
      nugget.rotation.set(i, i * 0.7, 0.4);
      g.add(nugget);
    }
  } else if (type === 'cobalt') {
    // 青く輝くコバルト酸素結晶クラスター
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.9 }));
    base.position.y = 0.25;
    g.add(base);
    const crysMat = new THREE.MeshStandardMaterial({
      color: 0x4da6ff, emissive: 0x1a6dff, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.35
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crysMat);
      c.scale.set(0.7, 1.8, 0.7);
      c.position.set(Math.cos(a) * 0.24, 0.52, Math.sin(a) * 0.24);
      c.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4);
      g.add(c);
    }
  } else if (type === 'silicon') {
    // 黒光りする六角シリコン鉱石
    const mat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.18, metalness: 0.82 });
    for (let i = 0; i < 4; i++) {
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.55 + (i % 2) * 0.25, 6), mat);
      hex.position.set((i - 1.5) * 0.22, 0.32, (i % 2 - 0.5) * 0.22);
      hex.rotation.set(0.2 * (i - 1), i, 0.25 * (i % 2 ? 1 : -1));
      g.add(hex);
    }
  } else if (type === 'seed') {
    // 地球から運んだガラス製バイオ胞子カプセル
    const capMat = new THREE.MeshStandardMaterial({ color: 0xcfd8e3, metalness: 0.65, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xa8ffe0, transparent: true, opacity: 0.48, roughness: 0.1 });
    const sproutMat = new THREE.MeshStandardMaterial({ color: 0x45e688, emissive: 0x1ea85a, emissiveIntensity: 0.5 });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.68, 12), glassMat);
    tube.position.y = 0.45;
    g.add(tube);
    for (const cy of [0.12, 0.78]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 12), capMat);
      cap.position.y = cy;
      g.add(cap);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), sproutMat);
    core.position.y = 0.45;
    g.add(core);
  } else {
    // イリジウム熱核（赤く脈打つ結晶群）
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff4d5a, emissive: 0xff1e38, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.4
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mat);
      spike.scale.set(0.65, 2.0, 0.65);
      spike.position.set(Math.cos(a) * 0.22, 0.55, Math.sin(a) * 0.22);
      spike.rotation.set(Math.sin(a) * 0.35, a, Math.cos(a) * 0.35);
      g.add(spike);
    }
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

// === 全12種類の精密3D設備モデル ===
export function createBuildingMesh(typeId, isGhost = false) {
  const g = new THREE.Group();
  const animParts = [];
  const mkMat = (hex, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      roughness: extra.roughness ?? 0.4,
      metalness: extra.metalness ?? 0.35,
      transparent: isGhost || !!extra.transparent,
      opacity: isGhost ? 0.45 : extra.opacity ?? 1.0,
      ...extra
    });

  if (typeId === 'foundation') {
    // The Planet Crafter 完全再現：グレーチング金属足場 (4x4m) + 4隅の自動伸縮支柱脚！
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.34, 4.0),
      mkMat(0xd8e2ec, { map: GRATING_TEX, metalness: 0.55, roughness: 0.38 })
    );
    deck.position.y = 0.17;
    g.add(deck);
    // 崖や湖の上でもしっかり地面まで届く長い4本の金属支柱
    const legGeo = new THREE.CylinderGeometry(0.14, 0.18, 12.0, 8);
    const legMat = mkMat(0x475569, { metalness: 0.65 });
    for (const [lx, lz] of [[-1.75, -1.75], [1.75, -1.75], [-1.75, 1.75], [1.75, 1.75]]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, -6.0, lz);
      g.add(leg);
    }
  } else if (typeId === 'stairs') {
    // 手すり付き連絡階段（10段ステップ：+Z下端 → -Z上端へ3.0m上昇）
    const stepMat = mkMat(0xcbd5e1, { map: GRATING_TEX, metalness: 0.5 });
    const railMat = mkMat(0xf59e0b, { metalness: 0.45 });
    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 0.46), stepMat);
      step.position.set(0, t * 3.0 - 0.1, 2.0 - t * 4.0);
      g.add(step);
    }
    // 左右の傾斜ビーム＆手すり
    for (const sx of [-1.75, 1.75]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 5.0), mkMat(0x475569));
      beam.position.set(sx, 1.4, 0);
      beam.rotation.x = Math.atan2(3.0, 4.0);
      g.add(beam);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 5.0), railMat);
      rail.position.set(sx, 2.35, 0);
      rail.rotation.x = Math.atan2(3.0, 4.0);
      g.add(rail);
    }
  } else if (typeId === 'wind') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.6, 10), mkMat(0x52606d));
    base.position.y = 0.3; g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 5.2, 12), mkMat(0xe2e8f0, { map: METAL_TEX }));
    pole.position.y = 2.9; g.add(pole);
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.15), mkMat(0xcbd5e1));
    nacelle.position.set(0, 5.5, -0.1); g.add(nacelle);
    const rotor = new THREE.Group();
    rotor.position.set(0, 5.5, 0.52);
    rotor.add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 10), mkMat(0xffd166)).rotateX(Math.PI / 2));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.06), mkMat(0xf8fafc));
      blade.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      blade.rotation.z = a - Math.PI / 2;
      rotor.add(blade);
    }
    g.add(rotor);
    animParts.push({ obj: rotor, axis: 'z', speed: 4.2 });
  } else if (typeId === 'heater') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.6, 12), mkMat(0x3f4a54));
    base.position.y = 0.3; g.add(base);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 14), mkMat(0xff7b3a, { emissive: 0xff3b00, emissiveIntensity: 0.95 }));
    core.position.y = 1.6; g.add(core);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.55), mkMat(0x64748b, { map: METAL_TEX }));
      fin.position.set(Math.cos(a) * 0.85, 1.65, Math.sin(a) * 0.85);
      fin.rotation.y = -a;
      g.add(fin);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 12), mkMat(0x475569));
    cap.position.y = 2.95; g.add(cap);
    animParts.push({ obj: core, axis: 'y', speed: 1.6 });
  } else if (typeId === 'vegetube') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.55, 14), mkMat(0x4b5c6b));
    base.position.y = 0.28; g.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 2.6, 16), mkMat(0x9ef7ff, { transparent: true, opacity: isGhost ? 0.3 : 0.42 }));
    glass.position.y = 1.8; g.add(glass);
    const plant = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 7), mkMat(0x38d989, { emissive: 0x168a52, emissiveIntensity: 0.4 }));
    plant.position.y = 1.55; g.add(plant);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.35, 14), mkMat(0xdce6f0, { map: METAL_TEX }));
    top.position.y = 3.2; g.add(top);
    animParts.push({ obj: plant, axis: 'y', speed: 1.2 });
  } else if (typeId === 'drill') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, 1.6), mkMat(0x52606d, { map: METAL_TEX, wireframe: false }));
    frame.position.y = 1.9; g.add(frame);
    const bit = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 8), mkMat(0xffb703, { metalness: 0.8 }));
    bit.rotation.x = Math.PI;
    bit.position.y = 1.1; g.add(bit);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mkMat(0xff595e, { emissive: 0xff2233, emissiveIntensity: 0.9 }));
    light.position.y = 3.5; g.add(light);
    animParts.push({ obj: bit, axis: 'y', speed: 9.0 });
  } else if (typeId === 'habitat') {
    // 4x4mグリッド完全対応のSF居住モジュール（金属外壁＋大型ガラス窓＋エアロック扉）
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.0, 4.0), mkMat(0xe2e8f0, { map: METAL_TEX }));
    body.position.y = 1.5; g.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.35, 4.08), mkMat(0x7ef2ff, { emissive: 0x2ec4e6, emissiveIntensity: 0.35, transparent: true, opacity: isGhost ? 0.35 : 0.65 }));
    win.position.y = 1.65; g.add(win);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.1, 0.22), mkMat(0x334155));
    door.position.set(0, 1.1, 2.04); g.add(door);
  } else if (typeId === 'solar') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 2.2, 10), mkMat(0x64748b));
    pole.position.y = 1.1; g.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 2.4), mkMat(0x1d4ed8, { map: SOLAR_TEX, metalness: 0.55, roughness: 0.2 }));
    panel.position.y = 2.3; panel.rotation.x = 0.35; g.add(panel);
  } else if (typeId === 'condenser') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.45, 1.2, 12), mkMat(0x335c67, { map: METAL_TEX }));
    base.position.y = 0.6; g.add(base);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.9, 3.2, 10), mkMat(0x4ea8de));
    spire.position.y = 2.5; g.add(spire);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mkMat(0x9ef7ff, { emissive: 0x2ec4e6, emissiveIntensity: 0.9 }));
    orb.position.y = 4.6; g.add(orb);
    animParts.push({ obj: orb, axis: 'y', speed: 2.5 });
  } else if (typeId === 'spreader') {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.9, 12), mkMat(0x3d6b52));
    pod.position.y = 0.45; g.add(pod);
    const rotor = new THREE.Group();
    rotor.position.y = 1.25;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 0.24), mkMat(0x7ef2a6, { emissive: 0x2ec476, emissiveIntensity: 0.45 }));
      arm.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
      arm.rotation.y = -a;
      rotor.add(arm);
    }
    g.add(rotor);
    animParts.push({ obj: rotor, axis: 'y', speed: 2.2 });
  } else if (typeId === 'reactor') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 1.2, 16), mkMat(0x334155, { map: METAL_TEX }));
    base.position.y = 0.6; g.add(base);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 16), mkMat(0x7ef2ff, { emissive: 0x38bdf8, emissiveIntensity: 1.0 }));
    core.position.y = 2.6; g.add(core);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.16, 10, 28), mkMat(0xffd166, { metalness: 0.8 }));
    ring1.position.y = 2.6; g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.16, 10, 28), mkMat(0xe2e8f0, { metalness: 0.8 }));
    ring2.position.y = 2.6; ring2.rotation.x = Math.PI / 2; g.add(ring2);
    animParts.push({ obj: ring1, axis: 'y', speed: 2.4 }, { obj: ring2, axis: 'x', speed: 1.9 });
  } else if (typeId === 'biodome') {
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.65, 24), mkMat(0xdce6f0, { map: METAL_TEX }));
    floor.position.y = 0.32; g.add(floor);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), mkMat(0x2ec4e6, { emissive: 0x0b556b, emissiveIntensity: 0.4 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.67; g.add(pool);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mkMat(0xb8f8ff, { transparent: true, opacity: isGhost ? 0.32 : 0.38, roughness: 0.08 }));
    dome.position.y = 0.6; g.add(dome);
    const tree = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.5, 8), mkMat(0x34c77b));
    tree.position.set(1.0, 1.9, -0.8); g.add(tree);
  } else if (typeId === 'rocket') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 5.2), mkMat(0x475569, { map: METAL_TEX }));
    pad.position.y = 0.3; g.add(pad);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.2, 0.9), mkMat(0xf59e0b));
    tower.position.set(-1.9, 3.9, 0); g.add(tower);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 5.6, 14), mkMat(0xf8fafc, { map: METAL_TEX }));
    body.position.set(0.4, 3.8, 0); g.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.9, 14), mkMat(0xff595e));
    nose.position.set(0.4, 7.55, 0); g.add(nose);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 10), mkMat(0xffd166, { emissive: 0xff6b00, emissiveIntensity: 1.0 }));
    flame.rotation.x = Math.PI; flame.position.set(0.4, 0.9, 0); g.add(flame);
    animParts.push({ obj: flame, axis: 'y', speed: 8.0 });
  } else if (typeId === 'optimizer') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 1.6, 12), mkMat(0x1e293b, { map: METAL_TEX }));
    base.position.y = 0.8; g.add(base);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mkMat(0xe2e8f0, { side: THREE.DoubleSide }));
    dish.position.y = 4.2; dish.rotation.x = Math.PI + 0.35; g.add(dish);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mkMat(0x7ef2c9, { emissive: 0x38ef7d, emissiveIntensity: 1.0 }));
    orb.position.y = 5.2; g.add(orb);
    animParts.push({ obj: dish, axis: 'y', speed: 0.9 }, { obj: orb, axis: 'y', speed: 3.2 });
  }

  g.traverse((o) => {
    if (o.isMesh && !isGhost) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  g.userData.animParts = animParts;
  return g;
}

export class PlanetWorld3D {
  constructor(scene, physics = null) {
    this.scene = scene;
    this.physics = physics;
    this.time = 0;
    this.waterLevel = -6.5;

    this.podPos = new THREE.Vector3(0, getTerrainY(0, 0), 0);
    this.resourceNodes = [];
    this.placedBuildings = [];
    this.buildableSurfaces = []; // レイキャスト対象（地形＋足場＋居住モジュール屋根）
    this.landTrees = [];
    this.waterKelp = [];
    this.clouds = [];
    this.wildAxolotls = [];
    this.lastGreenT = -1;

    this.skyRed = new THREE.Color(0x8a4832);
    this.skyWarm = new THREE.Color(0x4b80ad);
    this.skyBlue = new THREE.Color(0x3a9ae0);
    this.underwaterCol = new THREE.Color(0x0a4d66);

    this.terrainRed = new THREE.Color(0xa65a3e);
    this.terrainGreen = new THREE.Color(0x4d8252);

    this._buildSkyAndSun();
    this._buildTerrain();
    this._buildWaterPlane();
    this._buildLandingPod();
    this._buildBiomeLandmarks();
    this._buildGrowingNature();
    this._buildRainParticles();
    this._spawnInitialResources();
  }

  _buildSkyAndSun() {
    // 現実のような大気散乱GLSLスカイドーム（地平線ヘイズ＋太陽ハロー）
    const sunDir = new THREE.Vector3(55, 85, 38).normalize();
    this.skyUniforms = {
      topColor: { value: new THREE.Color(0x52281c) },
      horizonColor: { value: new THREE.Color(0xc97b58) },
      sunDir: { value: sunDir }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(620, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 horizonColor;
          uniform vec3 sunDir;
          varying vec3 vWorldDir;
          void main() {
            vec3 d = normalize(vWorldDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(horizonColor, topColor, pow(h, 0.55));
            float sunAmt = max(dot(d, sunDir), 0.0);
            // 太陽コア＆大気散乱ハロー
            col += vec3(1.0, 0.94, 0.82) * pow(sunAmt, 240.0) * 2.2;
            col += vec3(1.0, 0.86, 0.68) * pow(sunAmt, 14.0) * 0.35;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    this.skyDome = skyDome;
    this.scene.add(skyDome);

    // 流れる3D雲（大気が育つと現れる！）
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      transparent: true,
      opacity: 0.0
    });
    this.cloudMat = cloudMat;
    for (let i = 0; i < 18; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(4.5 + Math.random() * 3.5, 10, 8), cloudMat);
        puff.scale.set(1.6, 0.55, 1.1);
        puff.position.set((p - 1) * 5.2, Math.random() * 1.2, (Math.random() - 0.5) * 2.5);
        cg.add(puff);
      }
      cg.position.set((Math.random() - 0.5) * 190, 38 + Math.random() * 14, (Math.random() - 0.5) * 190);
      this.scene.add(cg);
      this.clouds.push({ group: cg, speed: 1.4 + Math.random() * 1.5 });
    }
  }

  _buildTerrain() {
    const size = PLANET_RADIUS * 2.25;
    const geo = new THREE.PlaneGeometry(size, size, 160, 160);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, getTerrainY(pos.getX(i), pos.getZ(i)));
    }
    geo.computeVertexNormals();

    const colors = new Float32Array(pos.count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.terrainGeo = geo;
    this._updateTerrainBiomeColors(0);

    const terrainTex = createTerrainTexture('#d8cec4', '#9e8c7e', '#ece4dc');
    terrainTex.repeat.set(55, 55);
    const bumpTex = createTerrainTexture('#808080', '#484848', '#b8b8b8');
    bumpTex.repeat.set(55, 55);
    this.terrainMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      bumpMap: bumpTex,
      bumpScale: 0.35,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04
    });
    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
    this.buildableSurfaces.push(this.terrainMesh);

    // 広大な惑星に点在する地層岩（140個）
    const rockGeo = new THREE.DodecahedronGeometry(1, 2);
    const rockTex = createTerrainTexture('#8e7b70', '#5c4d44', '#b0a096');
    this.rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      bumpMap: bumpTex,
      bumpScale: 0.25,
      color: 0x7c4a38,
      roughness: 0.88
    });
    for (let i = 0; i < 140; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * (PLANET_RADIUS - 36);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      const s = 1.8 + Math.random() * 6.8;
      const rock = new THREE.Mesh(rockGeo, this.rockMat);
      rock.position.set(x, y + s * 0.3, z);
      rock.scale.set(s * 1.3, s * 0.7, s);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
      if (this.physics) {
        this.physics.addStaticCylinder(x, y - 0.5, z, s * 0.95, s * 0.95);
      }
    }
  }

  _buildBiomeLandmarks() {
    // 1. 南東：墜落した巨大母船の残骸（全長45m級ランドマーク！）
    const wx = 145, wz = 125;
    const wy = getTerrainY(wx, wz);
    const wreck = new THREE.Group();
    wreck.position.set(wx, wy + 5, wz);
    wreck.rotation.set(0.28, -0.65, 0.22);
    const hullMat = new THREE.MeshStandardMaterial({ map: METAL_TEX, color: 0x8b98a6, roughness: 0.65, metalness: 0.55 });
    const mainHull = new THREE.Mesh(new THREE.CylinderGeometry(8, 11, 44, 16), hullMat);
    mainHull.rotation.z = Math.PI / 2;
    wreck.add(mainHull);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(5, 6.5, 10, 12), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
    engine.rotation.z = Math.PI / 2;
    engine.position.x = -24;
    wreck.add(engine);
    const redBeacon = new THREE.PointLight(0xff4d5a, 8, 60);
    redBeacon.position.set(16, 12, 0);
    wreck.add(redBeacon);
    this.scene.add(wreck);

    // 2. 北西：氷の氷河谷（そびえ立つ巨大氷柱群）
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8fbff, emissive: 0x2a88a8, emissiveIntensity: 0.22, roughness: 0.1, transmission: 0.45, transparent: true, opacity: 0.85
    });
    for (let i = 0; i < 18; i++) {
      const ix = -95 - Math.random() * 140;
      const iz = -90 - Math.random() * 140;
      const iy = getTerrainY(ix, iz);
      const h = 10 + Math.random() * 20;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.8 + Math.random() * 3.5, h, 6), iceMat);
      spire.position.set(ix, iy + h * 0.42, iz);
      spire.rotation.set((Math.random() - 0.5) * 0.28, Math.random() * 3, (Math.random() - 0.5) * 0.28);
      this.scene.add(spire);
    }

    // 3. 南西：大アーチ峡谷（巨大な自然の岩アーチ2連）
    const archMat = new THREE.MeshStandardMaterial({ color: 0x8a523c, roughness: 0.92 });
    for (const [ax, az, rot] of [[-120, 115, 0.4], [-175, 165, -0.3]]) {
      const ay = getTerrainY(ax, az);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(24, 4.2, 10, 24, Math.PI), archMat);
      arch.position.set(ax, ay - 2, az);
      arch.rotation.y = rot;
      this.scene.add(arch);
    }
  }

  _updateTerrainBiomeColors(greenT) {
    const pos = this.terrainGeo.attributes.position;
    const norm = this.terrainGeo.attributes.normal;
    const colAttr = this.terrainGeo.attributes.color;

    const cSand = new THREE.Color(0x8e6b54).lerp(new THREE.Color(0x8a8268), greenT);
    const cSoil = new THREE.Color(0xa6583c).lerp(new THREE.Color(0x3f7a47), greenT);
    const cRock = new THREE.Color(0x6b4132).lerp(new THREE.Color(0x5b6366), greenT);
    const cPeak = new THREE.Color(0x8c5642).lerp(new THREE.Color(0x7c8488), greenT);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const ny = norm.getY(i); // 1に近いほど平坦、小さいほど急斜面
      const slope = 1 - Math.max(0, Math.min(1, ny));

      if (y < 0.8) {
        tmp.copy(cSand);
      } else if (y > 6.8) {
        tmp.copy(cPeak);
      } else {
        tmp.copy(cSoil);
      }
      // 急斜面はゴツゴツした露岩色へブレンド
      if (slope > 0.14) {
        tmp.lerp(cRock, Math.min(1, (slope - 0.14) * 3.5));
      }
      colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colAttr.needsUpdate = true;
  }

  _buildWaterPlane() {
    const geo = new THREE.CircleGeometry(PLANET_RADIUS * 1.15, 72);
    geo.rotateX(-Math.PI / 2);
    this.waterNormalTex = createWaterNormalTexture();
    this.waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x1ea8cc,
      emissive: 0x073b4f,
      emissiveIntensity: 0.22,
      normalMap: this.waterNormalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.1,
      metalness: 0.12,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide
    });
    this.waterMesh = new THREE.Mesh(geo, this.waterMat);
    this.waterMesh.position.y = this.waterLevel;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);
  }

  _buildLandingPod() {
    const g = new THREE.Group();
    const y = getTerrainY(0, -4.5);
    g.position.set(0, y, -4.5);

    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(2.15, 3.0, 14, 20),
      new THREE.MeshStandardMaterial({ map: METAL_TEX, color: 0xe8f0f6, roughness: 0.35, metalness: 0.45 })
    );
    hull.rotation.z = Math.PI / 2;
    hull.position.y = 2.05;
    hull.castShadow = true;
    g.add(hull);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.75, 20),
      new THREE.MeshStandardMaterial({ color: 0xff7b93, roughness: 0.38 })
    );
    stripe.rotation.z = Math.PI / 2;
    stripe.position.y = 2.05;
    g.add(stripe);

    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x7ef2ff, emissive: 0x2ec4e6, emissiveIntensity: 0.65, roughness: 0.1 })
    );
    glass.position.set(0, 2.2, 1.65);
    g.add(glass);

    const beacon = new THREE.PointLight(0x7ef2c9, 3.2, 26);
    beacon.position.set(0, 4.8, 0);
    g.add(beacon);

    this.scene.add(g);
    this.podPos.set(0, y + 1.5, -4.5);
    if (this.physics) {
      this.physics.addStaticCylinder(0, y, -4.5, 2.8, 3.6);
    }
  }

  _buildGrowingNature() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x389e5a, roughness: 0.72 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x4dbf72, roughness: 0.68 });

    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 11 + Math.random() * (PLANET_RADIUS - 18);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      if (y < 1.5) continue;

      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 2.2, 7), trunkMat);
      trunk.position.y = 1.1; trunk.castShadow = true;
      tree.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.6, 8), leafMat1);
      c1.position.y = 2.6; c1.castShadow = true; tree.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 8), leafMat2);
      c2.position.y = 3.9; c2.castShadow = true; tree.add(c2);
      tree.scale.setScalar(0.001);
      this.scene.add(tree);
      this.landTrees.push({ group: tree, threshold: 0.52 + Math.random() * 0.36 });
    }

    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x269e72, roughness: 0.65, side: THREE.DoubleSide });
    for (let i = 0; i < 85; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 16 + Math.random() * 46;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      if (y > 0.6) continue;
      const h = 2.4 + Math.random() * 3.8;
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.62, h, 1, 4), kelpMat);
      blade.position.set(x, y, z);
      blade.rotation.y = Math.random() * Math.PI;
      blade.scale.setScalar(0.001);
      this.scene.add(blade);
      this.waterKelp.push({ mesh: blade, baseY: y, h, threshold: 0.48 + Math.random() * 0.38, phase: Math.random() * 6 });
    }
  }

  _buildRainParticles() {
    const count = 480;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 150;
      pos[i * 3 + 1] = Math.random() * 38;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 150;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.PointsMaterial({ color: 0xc2f6ff, size: 0.25, transparent: true, opacity: 0.0 });
    this.rainPoints = new THREE.Points(geo, this.rainMat);
    this.scene.add(this.rainPoints);
  }

  _spawnInitialResources() {
    // 広大ワールド全体に豊富に資源を配置（＋初期周辺にもすぐ拾える資源）
    const counts = { ice: 95, titanium: 95, cobalt: 75, silicon: 65, seed: 50, iridium: 42 };
    for (const [type, num] of Object.entries(counts)) {
      for (let i = 0; i < num; i++) this.spawnResource(type);
    }
  }

  spawnResource(type, nearPos = null, popVel = null) {
    let x, z, y;
    if (nearPos) {
      const a = Math.random() * Math.PI * 2;
      const r = popVel ? 0.5 : 2.5 + Math.random() * 4.5;
      x = nearPos.x + Math.cos(a) * r;
      z = nearPos.z + Math.sin(a) * r;
      y = popVel ? nearPos.y : getTerrainY(x, z);
    } else {
      const minR = type === 'iridium' ? 40 : type === 'seed' ? 18 : 9;
      const maxR = PLANET_RADIUS - 14;
      const a = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * (maxR - minR);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = getTerrainY(x, z);
    }
    const mesh = createRealisticResourceMesh(type);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    let body = null;
    if (this.physics && popVel) {
      // 物理挙動する動的資源！（氷と胞子は水に浮き、金属は沈む）
      const density = type === 'ice' || type === 'seed' ? 0.82 : 1.9;
      body = this.physics.addDynamicBody({
        mesh,
        pos: new THREE.Vector3(x, y + 0.55, z),
        vel: popVel,
        angVel: new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6),
        radius: 0.52,
        restitution: 0.45,
        density,
        userData: { resourceType: type }
      });
    }

    const node = {
      type,
      mesh,
      body,
      pos: body ? body.pos : new THREE.Vector3(x, y + 0.45, z),
      baseY: y,
      phase: Math.random() * 6,
      collected: false,
      respawnTimer: 0
    };
    this.resourceNodes.push(node);
    return node;
  }

  addPlacedBuilding(typeId, x, y, z, yaw = 0) {
    const def = BUILDINGS.find((b) => b.id === typeId);
    if (!def) return null;
    const mesh = createBuildingMesh(typeId, false);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);

    if (def.isSurface) {
      this.buildableSurfaces.push(mesh);
    }

    if (this.physics) {
      if (typeId === 'foundation') {
        this.physics.addStaticBox(x, y, z, 4.0, 0.35, 4.0);
      } else if (typeId === 'habitat') {
        this.physics.addStaticBox(x, y, z, 4.0, 3.0, 4.0);
      } else if (typeId === 'stairs') {
        this.physics.addStaticRamp(x, y, z, 3.6, 3.0, 4.0, yaw);
      } else {
        const colRadius = typeId === 'biodome' || typeId === 'rocket' ? 3.2 : 1.25;
        const colHeight = typeId === 'biodome' ? 3.6 : 2.8;
        this.physics.addStaticCylinder(x, y, z, colRadius, colHeight);
      }
    }

    const rec = { typeId, def, mesh, pos: new THREE.Vector3(x, y, z), yaw, mineTimer: 14 };
    this.placedBuildings.push(rec);

    if (def.spawnsFriend) {
      this.spawnWildAxolotl(x + 3.5, Math.max(y + 1.2, this.waterLevel - 0.6), z + 3.5);
    }
    return rec;
  }

  spawnWildAxolotl(x, y, z) {
    const morphs = ['leucistic', 'golden', 'marble', 'black'];
    const axo = new Axolotl3D(morphs[this.wildAxolotls.length % morphs.length], { scale: 0.85 });
    const home = new THREE.Vector3(x, y, z);
    axo.group.position.copy(home);
    this.scene.add(axo.group);
    this.wildAxolotls.push({
      axo, home, angle: Math.random() * Math.PI * 2, radius: 4.0 + Math.random() * 5.0, speed: 0.55 + Math.random() * 0.35
    });
  }

  update(dt, progress, waterMetric, isPlayerUnderwater) {
    this.time += dt;
    const p = Math.max(0, Math.min(1, progress));

    // 水位＆波紋スクロール
    const waterRatio = Math.min(1, (waterMetric / 550) * 0.7 + Math.max(0, (p - 0.16) / 0.65) * 0.3);
    this.waterLevel = -6.5 + waterRatio * 7.85;
    this.waterMesh.position.y = this.waterLevel;
    this.waterMesh.visible = this.waterLevel > -6.1;
    this.waterNormalTex.offset.x += dt * 0.04;
    this.waterNormalTex.offset.y += dt * 0.025;

    // 空・スカイドーム・雲・フォグ
    if (isPlayerUnderwater) {
      this.skyDome.visible = false;
      this.scene.background.copy(this.underwaterCol);
      this.scene.fog.color.copy(this.underwaterCol);
      this.scene.fog.density = 0.028;
    } else {
      this.skyDome.visible = true;
      const sky = new THREE.Color();
      if (p < 0.35) sky.copy(this.skyRed).lerp(this.skyWarm, p / 0.35);
      else sky.copy(this.skyWarm).lerp(this.skyBlue, (p - 0.35) / 0.65);
      this.scene.background.copy(sky);
      this.scene.fog.color.copy(sky);
      this.scene.fog.density = 0.0085 - p * 0.0038;

      this.skyUniforms.topColor.value.copy(sky).multiplyScalar(0.65);
      this.skyUniforms.horizonColor.value.copy(sky).lerp(new THREE.Color(0xfff1e0), 0.35);
    }

    this.cloudMat.opacity = Math.max(0, Math.min(0.75, (p - 0.12) * 1.4));
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 110) c.group.position.x = -110;
    }

    // 大地のリアルなマルチバイオーム緑化（変化があった時だけ頂点カラー再計算）
    const greenT = Math.max(0, Math.min(1, (p - 0.36) / 0.56));
    if (Math.abs(greenT - this.lastGreenT) > 0.015) {
      this.lastGreenT = greenT;
      this._updateTerrainBiomeColors(greenT);
    }
    this.rockMat.color.setRGB(0.48 - greenT * 0.15, 0.29 + greenT * 0.14, 0.22 + greenT * 0.14);

    // 恵みの雨
    const rainOn = p > 0.22 && p < 0.88 && !isPlayerUnderwater;
    this.rainMat.opacity = rainOn ? 0.48 : 0.0;
    if (rainOn) {
      const rPos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        let ry = rPos.getY(i) - dt * 26;
        if (ry < this.waterLevel) ry = 36;
        rPos.setY(i, ry);
      }
      rPos.needsUpdate = true;
    }

    // 木々・水草成長
    for (const t of this.landTrees) {
      t.group.scale.setScalar(Math.max(0.001, Math.min(1, (p - t.threshold) * 5.0)));
    }
    for (const k of this.waterKelp) {
      const s = Math.max(0.001, Math.min(1, (p - k.threshold) * 5.0));
      k.mesh.scale.set(s, s, s);
      k.mesh.position.y = k.baseY + (k.h * 0.46) * s;
      k.mesh.rotation.z = Math.sin(this.time * 1.5 + k.phase) * 0.14;
    }

    // 仲間ウーパー
    const targetWild = p >= 1.0 ? 8 : p >= 0.72 ? 4 : p >= 0.5 ? 2 : 0;
    while (this.wildAxolotls.length < targetWild) {
      const a = Math.random() * Math.PI * 2;
      const r = 24 + Math.random() * 18;
      this.spawnWildAxolotl(Math.cos(a) * r, this.waterLevel - 0.8, Math.sin(a) * r);
    }
    for (const w of this.wildAxolotls) {
      w.angle += dt * w.speed;
      const nx = w.home.x + Math.cos(w.angle) * w.radius;
      const nz = w.home.z + Math.sin(w.angle) * w.radius;
      const floor = getTerrainY(nx, nz) + 0.75;
      const swimY = this.waterLevel > floor + 0.8 ? this.waterLevel - 0.9 + Math.sin(this.time * 1.5 + w.angle) * 0.4 : floor;
      const dx = nx - w.axo.group.position.x;
      const dz = nz - w.axo.group.position.z;
      w.axo.group.position.set(nx, swimY, nz);
      w.axo.group.rotation.y = Math.atan2(-dx, -dz);
      w.axo.update(dt, 4.2);
    }

    // 建築物アニメーション＆自動採掘ドリルの資源生成
    for (const b of this.placedBuildings) {
      for (const ap of b.mesh.userData.animParts || []) {
        ap.obj.rotation[ap.axis] += dt * ap.speed;
      }
      if (b.def.minesResource && this.resourceNodes.length < 220) {
        b.mineTimer -= dt;
        if (b.mineTimer <= 0) {
          b.mineTimer = 15;
          const pool = ['titanium', 'silicon', 'cobalt', 'ice', 'iridium'];
          const popVel = new THREE.Vector3((Math.random() - 0.5) * 7, 7.5 + Math.random() * 3, (Math.random() - 0.5) * 7);
          this.spawnResource(pool[Math.floor(Math.random() * pool.length)], new THREE.Vector3(b.pos.x, b.pos.y + 2.2, b.pos.z), popVel);
        }
      }
    }

    // 資源ノードのリスポーン
    for (const rn of this.resourceNodes) {
      if (rn.collected) {
        rn.respawnTimer -= dt;
        if (rn.respawnTimer <= 0) {
          rn.collected = false;
          rn.mesh.visible = true;
        }
      }
    }
  }
}
