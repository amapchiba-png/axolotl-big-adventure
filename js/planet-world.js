import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js?v=470';
import { RESOURCE_DEFS, BUILDINGS } from './game-data.js?v=470';

export { RESOURCE_DEFS, BUILDINGS };

export const PLANET_RADIUS = 420;
export const GRID_SIZE = 4.0;
export const MIN_WATER_LEVEL = -6.8;
export const MAX_WATER_LEVEL = -2.4; // 水位の上限を Y = -2.4m に低め固定（岸辺・低地・拠点が広く安全に使える！）

let currentWorldType = 'prime';
export function setWorldType(type) {
  currentWorldType = type || 'prime';
}
export function getWorldType() {
  return currentWorldType;
}

export function getBiomeName(x, z) {
  const dist = Math.hypot(x, z);
  if (dist < 68) return '中央：着陸地点（中央盆地＆大湖）';
  if (dist > 305) return '外周：大赤色山脈';
  if (Math.hypot(x - 5, z + 112) < 44) return '北：硫黄の毒霧地帯（Sulfur Fields）';
  if (Math.hypot(x - 215, z + 195) < 58) return '北東奥：灼熱の火山カルデラ';
  if (Math.hypot(x - 92, z + 85) < 42) return '北東：イリジウム大洞窟';
  if (Math.hypot(x - 245, z + 5) < 54) return '東奥：巨大隕石クレーター';
  if (Math.hypot(x - 140, z + 5) < 38) return '東：高台メサ（放棄された前哨基地）';
  if (Math.hypot(x - 210, z - 190) < 60) return '南東奥：発光キノコ渓谷（Mushroom River）';
  if (Math.hypot(x - 15, z - 145) < 42) return '南：古代の異星遺跡（ワーデン神殿）';
  if (Math.hypot(x - 0, z - 248) < 54) return '南奥：紫水晶の結晶渓谷（Amethyst Canyon）';
  if (Math.hypot(x + 110, z - 10) < 46) return '西：アルミニウムの丘（Aluminum Hills）';
  if (Math.hypot(x + 215, z - 5) < 56) return '西奥：重力異常・浮遊岩渓谷';
  if (Math.hypot(x + 115, z + 105) < 48) return '北西：ウラン・クレーター';
  if (x >= 0 && z < 0) return '北東：赤色イリジウム渓谷';
  if (x < 0 && z < 0) return '北西：氷の氷河谷（Glacier Valley）';
  if (x >= 0 && z >= 0) return '南東：黄金砂丘＆巨大墜落船';
  return '南西：大アーチ＆砂の滝';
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

// 半径420mの超広大・多彩な地質地形（中央湖盆地＋火山カルデラ・巨大隕石クレーター・メサ台地・キノコ渓谷・紫水晶峡谷・硫黄盆地・浮遊岩裂谷・砂丘・外周大山脈！）
export function getTerrainY(x, z) {
  const dist = Math.hypot(x, z);
  // 中央の高台（着陸ポッドの島）＆広大な湖クレーター盆地
  const centerIsland = Math.exp(-(dist * dist) / 320) * 5.6;
  const basinRing = Math.exp(-Math.pow((dist - 50) / 26, 2)) * -6.2;

  // 基本の自然な起伏（中央付近は穏やかに）
  const farBlend = Math.min(1, Math.max(0, (dist - 24) / 55));
  const baseWaves =
    (Math.sin(x * 0.022) * Math.cos(z * 0.022) * 6.8 +
      Math.sin(x * 0.052 + z * 0.044) * 2.6 +
      Math.cos(x * 0.12 - z * 0.1) * 0.9) * farBlend;

  // 1. 北東奥：灼熱の火山カルデラ（外輪山 +23m、中央カルデラ火口へ落ち込む！）
  const dVolc = Math.hypot(x - 215, z + 195);
  const volcCone = Math.exp(-(dVolc * dVolc) / 2100) * 26.0 - Math.exp(-(dVolc * dVolc) / 420) * 19.0;

  // 2. 東奥：巨大隕石クレーター（クレーター外縁 +15m、中央大穴 -11m！）
  const dCrat = Math.hypot(x - 245, z + 5);
  const craterRim = Math.exp(-Math.pow((dCrat - 34) / 11, 2)) * 15.0;
  const craterPit = Math.exp(-(dCrat * dCrat) / 620) * -12.5;

  // 3. 東：平らな段丘メサ台地（放棄された前哨基地の高台 +9m）
  const dMesa = Math.hypot(x - 140, z + 5);
  const mesa = (1 / (1 + Math.exp((dMesa - 26) * 0.28))) * 9.5;

  // 4. 北：硫黄の毒霧盆地（平坦で低い硫黄池 -3.5m）
  const dSulf = Math.hypot(x - 5, z + 112);
  const sulfurBasin = Math.exp(-(dSulf * dSulf) / 1150) * -5.2;

  // 5. 南東奥：キノコの川・深い渓谷（-8.5m）
  const dMush = Math.hypot(x - 210, z - 190);
  const mushGorge = Math.exp(-(dMush * dMush) / 1800) * -9.0;

  // 6. 南奥：紫水晶の結晶渓谷（-7.5m）
  const dAme = Math.hypot(x - 0, z - 248);
  const ameCanyon = Math.exp(-(dAme * dAme) / 1450) * -8.2;

  // 7. 西奥：重力異常・浮遊岩の下の深い裂谷（-9.5m）
  const dGrav = Math.hypot(x + 215, z - 5);
  const gravChasm = Math.exp(-(dGrav * dGrav) / 1600) * -10.0;

  // 8. 南東：黄金砂丘の波紋リップル
  const dDune = Math.hypot(x - 100, z - 90);
  const dunes = Math.exp(-(dDune * dDune) / 2800) * Math.sin(x * 0.14 + z * 0.08) * 2.8;

  // 外周の壮大な山脈（半径295m以降）
  const outerMountains = Math.max(0, (dist - 295) * 0.3);

  let h =
    -0.6 +
    centerIsland +
    basinRing +
    baseWaves +
    volcCone +
    craterRim +
    craterPit +
    mesa +
    sulfurBasin +
    mushGorge +
    ameCanyon +
    gravChasm +
    dunes +
    outerMountains;

  // ワールドプリセットごとの地形特性（中央着陸島 r<22 は安全に維持）
  const presetBlend = Math.min(1, Math.max(0, (dist - 22) / 35));
  if (currentWorldType === 'archipelago') {
    h -= 3.2 * presetBlend;
    h += Math.sin(x * 0.045) * Math.sin(z * 0.045) * 6.5 * presetBlend;
  } else if (currentWorldType === 'canyon') {
    h += Math.abs(Math.sin(x * 0.032 + z * 0.02)) * 9.5 * presetBlend - 2.0 * presetBlend;
  } else if (currentWorldType === 'glacier') {
    h += Math.cos(x * 0.028) * Math.cos(z * 0.028) * 5.0 * presetBlend;
  }
  return h;
}

// === リアルな3D資源クラスター造形（原作の全10種鉱石＆結晶） ===
export function createRealisticResourceMesh(type) {
  const g = new THREE.Group();

  if (type === 'iron') {
    // 鉄鉱石（暗い鉄灰色の多面塊）
    const mat = new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.55, metalness: 0.65 });
    const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mat);
    main.scale.set(1.15, 0.78, 1.0);
    main.position.y = 0.3;
    g.add(main);
    const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mat);
    sub.position.set(0.32, 0.22, 0.18);
    g.add(sub);
  } else if (type === 'magnesium') {
    // マグネシウム（白銀色にきらめく結晶粒塊）
    const mat = new THREE.MeshStandardMaterial({ color: 0xf4ead8, emissive: 0x8a7d5c, emissiveIntensity: 0.28, roughness: 0.28, metalness: 0.75 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const chunk = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mat);
      chunk.position.set(Math.cos(a) * 0.22, 0.28 + (i % 2) * 0.1, Math.sin(a) * 0.22);
      chunk.rotation.set(i, a, 0.3);
      g.add(chunk);
    }
  } else if (type === 'aluminum') {
    // アルミニウム（鋭く銀色に輝く金属柱クラスター）
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8f1f8, emissive: 0x5c7c99, emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.92 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65 + (i % 2) * 0.25, 0.18), mat);
      bar.position.set(Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2);
      bar.rotation.set(Math.sin(a) * 0.28, a, Math.cos(a) * 0.28);
      g.add(bar);
    }
  } else if (type === 'superAlloy') {
    // 超合金（黄金＋メタリックの精密インゴット結晶）
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.92
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
    core.position.y = 0.42;
    g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 6, 16), mat);
    ring.position.y = 0.42;
    ring.rotation.x = Math.PI / 3;
    g.add(ring);
  } else if (type === 'uranium') {
    // ウラン（緑色に強く発光する放射性結晶クラスター）
    const mat = new THREE.MeshStandardMaterial({
      color: 0x52ff6e, emissive: 0x1ee642, emissiveIntensity: 0.95, roughness: 0.18, metalness: 0.35
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.72 + (i % 2) * 0.28, 6), mat);
      rod.position.set(Math.cos(a) * 0.22, 0.44, Math.sin(a) * 0.22);
      rod.rotation.set(Math.sin(a) * 0.32, a, Math.cos(a) * 0.32);
      g.add(rod);
    }
  } else if (type === 'ice') {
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
  } else if (type === 'waterBottle' || type === 'o2Capsule' || type === 'spaceFood' || type === 'microchip') {
    const col = RESOURCE_DEFS[type]?.color || 0x5ce1e6;
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.45 });
    const shape = type === 'microchip'
      ? new THREE.BoxGeometry(0.45, 0.14, 0.45)
      : type === 'spaceFood'
      ? new THREE.BoxGeometry(0.48, 0.28, 0.36)
      : new THREE.CapsuleGeometry(0.18, 0.34, 6, 10);
    const m = new THREE.Mesh(shape, mat);
    m.position.y = 0.32;
    g.add(m);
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
  } else if (typeId === 'heater' || typeId === 'heater_t2' || typeId === 'heater_t3') {
    const tier = typeId === 'heater_t3' ? 3 : typeId === 'heater_t2' ? 2 : 1;
    const s = tier === 3 ? 1.55 : tier === 2 ? 1.25 : 1.0;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * s, 1.35 * s, 0.6 * s, 12), mkMat(0x3f4a54));
    base.position.y = 0.3 * s; g.add(base);
    const coreCol = tier === 3 ? 0xff2a55 : tier === 2 ? 0xff5500 : 0xff7b3a;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.55 * s, 2.2 * s, 14), mkMat(coreCol, { emissive: coreCol, emissiveIntensity: 0.95 + tier * 0.15 }));
    core.position.y = 1.6 * s; g.add(core);
    for (let i = 0; i < 4 + tier; i++) {
      const a = (i / (4 + tier)) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16 * s, 2.5 * s, 0.55 * s), mkMat(tier === 3 ? 0xfbbf24 : 0x64748b, { map: METAL_TEX }));
      fin.position.set(Math.cos(a) * 0.85 * s, 1.65 * s, Math.sin(a) * 0.85 * s);
      fin.rotation.y = -a;
      g.add(fin);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * s, 1.05 * s, 0.35 * s, 12), mkMat(0x475569));
    cap.position.y = 2.95 * s; g.add(cap);
    animParts.push({ obj: core, axis: 'y', speed: 1.6 * tier });
  } else if (typeId === 'vegetube' || typeId === 'vegetube_t2') {
    const s = typeId === 'vegetube_t2' ? 1.38 : 1.0;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * s, 1.1 * s, 0.55 * s, 14), mkMat(0x4b5c6b));
    base.position.y = 0.28 * s; g.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.76 * s, 0.76 * s, 2.6 * s, 16), mkMat(0x9ef7ff, { transparent: true, opacity: isGhost ? 0.3 : 0.42 }));
    glass.position.y = 1.8 * s; g.add(glass);
    const plant = new THREE.Mesh(new THREE.ConeGeometry(0.45 * s, 1.8 * s, 7), mkMat(0x38d989, { emissive: 0x168a52, emissiveIntensity: 0.45 }));
    plant.position.y = 1.55 * s; g.add(plant);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.98 * s, 0.98 * s, 0.35 * s, 14), mkMat(0xdce6f0, { map: METAL_TEX }));
    top.position.y = 3.2 * s; g.add(top);
    animParts.push({ obj: plant, axis: 'y', speed: 1.2 * s });
  } else if (typeId === 'drill' || typeId === 'drill_t2' || typeId === 'drill_t3' || typeId === 'ore_extractor') {
    const tier = typeId === 'drill_t3' ? 3 : typeId === 'drill_t2' ? 2 : typeId === 'ore_extractor' ? 2.2 : 1;
    const s = tier >= 3 ? 1.55 : tier >= 2 ? 1.25 : 1.0;
    const frameCol = typeId === 'ore_extractor' ? 0xf97316 : tier === 3 ? 0xfbbf24 : 0x52606d;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 2.8 * s, 1.6 * s), mkMat(frameCol, { map: METAL_TEX }));
    frame.position.y = 1.9 * s; g.add(frame);
    const bit = new THREE.Mesh(new THREE.ConeGeometry(0.65 * s, 2.2 * s, 8), mkMat(0xffb703, { metalness: 0.8 }));
    bit.rotation.x = Math.PI;
    bit.position.y = 1.1 * s; g.add(bit);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 8, 8), mkMat(typeId === 'ore_extractor' ? 0x38bdf8 : 0xff595e, { emissive: typeId === 'ore_extractor' ? 0x0ea5e9 : 0xff2233, emissiveIntensity: 0.95 }));
    light.position.y = 3.5 * s; g.add(light);
    animParts.push({ obj: bit, axis: 'y', speed: 8.5 * tier });
  } else if (typeId === 'habitat' || typeId === 'glass_habitat') {
    const isGlass = typeId === 'glass_habitat';
    // 原作再現：中に入れる4x4x3m SF居住モジュール／全面ガラス居住区（隣接配置で壁が自動連結！）
    const wallMat = mkMat(0xe2e8f0, { map: METAL_TEX, roughness: 0.42, metalness: 0.35 });
    const trimMat = mkMat(0x334155, { metalness: 0.55, roughness: 0.38 });
    const floorMat = mkMat(0xcbd5e1, { map: GRATING_TEX, roughness: 0.5, metalness: 0.3 });
    const glassMat = mkMat(0x88f4ff, {
      emissive: 0x1ea8c4,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: isGhost ? 0.3 : 0.32,
      roughness: 0.08,
      metalness: 0.15,
      side: THREE.DoubleSide
    });
    const ledMat = mkMat(0xe6fbff, { emissive: 0x9ef7ff, emissiveIntensity: 0.95 });

    // 床スラブ
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 4.0), floorMat);
    floor.position.y = 0.1;
    g.add(floor);

    // 天井／屋根スラブ（glass_habitat は透明ガラス天井！）
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.2, 4.0),
      isGlass ? glassMat : wallMat
    );
    roof.position.y = 2.9;
    g.add(roof);

    if (!isGlass) {
      const ceilingLight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 2.2), ledMat);
      ceilingLight.position.y = 2.78;
      g.add(ceilingLight);
    }

    // 四隅の構造柱
    for (const [cx, cz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.22), trimMat);
      pillar.position.set(cx, 1.5, cz);
      g.add(pillar);
    }

    // パノラマ窓付き外壁ビルダー
    const makeWindowWall = (isXAxis, sign) => {
      const wg = new THREE.Group();
      const wLen = 3.6;
      const thick = 0.16;
      if (isGlass) {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(isXAxis ? thick : wLen, 0.3, isXAxis ? wLen : thick), trimMat);
        lower.position.y = 0.35;
        wg.add(lower);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(isXAxis ? 0.06 : wLen - 0.08, 2.3, isXAxis ? wLen - 0.08 : 0.06), glassMat);
        pane.position.y = 1.65;
        wg.add(pane);
      } else {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(isXAxis ? thick : wLen, 0.88, isXAxis ? wLen : thick), wallMat);
        lower.position.y = 0.64;
        wg.add(lower);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(isXAxis ? thick : wLen, 0.42, isXAxis ? wLen : thick), wallMat);
        upper.position.y = 2.59;
        wg.add(upper);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(isXAxis ? 0.06 : wLen - 0.12, 1.32, isXAxis ? wLen - 0.12 : 0.06), glassMat);
        pane.position.y = 1.72;
        wg.add(pane);
      }
      if (isXAxis) wg.position.x = sign * 1.92;
      else wg.position.z = sign * 1.92;
      return wg;
    };

    // 自動スライドエアロック扉付きエントランス壁ビルダー（前面 +Z & 背面 -Z の両方に設置して絶対に入りやすく！）
    const makeDoorWall = (signZ) => {
      const wg = new THREE.Group();
      wg.position.z = signZ * 1.92;
      const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.6, 0.18), isGlass ? glassMat : wallMat);
      jambL.position.set(-1.49, 1.5, 0);
      wg.add(jambL);
      const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.6, 0.18), isGlass ? glassMat : wallMat);
      jambR.position.set(1.49, 1.5, 0);
      wg.add(jambR);
      const transom = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.42, 0.2), trimMat);
      transom.position.set(0, 2.59, 0);
      wg.add(transom);
      // 入口の目印ライトバー（明るいミントグリーンで入口が一目瞭然！）
      const entrySign = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.12, 0.24),
        mkMat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 1.1 })
      );
      entrySign.position.set(0, 2.48, signZ * 0.04);
      wg.add(entrySign);
      // 入口スロープステップ
      const entryRamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.1), floorMat);
      entryRamp.position.set(0, 0.08, signZ * 0.58);
      wg.add(entryRamp);

      const dL = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.22, 0.08), mkMat(0x5ce1e6, { transparent: true, opacity: isGhost ? 0.3 : 0.48, metalness: 0.3 }));
      dL.position.set(-0.53, 1.31, 0);
      wg.add(dL);
      const dR = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.22, 0.08), mkMat(0x5ce1e6, { transparent: true, opacity: isGhost ? 0.3 : 0.48, metalness: 0.3 }));
      dR.position.set(0.53, 1.31, 0);
      wg.add(dR);
      return { group: wg, door: { left: dL, right: dR, localPos: new THREE.Vector3(0, 1.2, signZ * 1.92), openT: 0, maxSlide: 1.0, wallKey: signZ > 0 ? 'front' : 'back' } };
    };

    const frontDoorWall = makeDoorWall(1);
    const backDoorWall = makeDoorWall(-1);
    const leftWall = makeWindowWall(true, -1);
    const rightWall = makeWindowWall(true, 1);

    g.add(frontDoorWall.group, backDoorWall.group, leftWall, rightWall);
    g.userData.walls = { front: frontDoorWall.group, back: backDoorWall.group, left: leftWall, right: rightWall };
    g.userData.doors = [frontDoorWall.door, backDoorWall.door];
    g.userData.surfaceMeshes = [floor, roof];
  } else if (typeId === 'crafter') {
    // クラフトステーション T2（ホログラム作業台）
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.85), mkMat(0x334155, { map: METAL_TEX }));
    desk.position.y = 0.45; g.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 0.92), mkMat(0xcbd5e1, { metalness: 0.6 }));
    top.position.y = 0.94; g.add(top);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.06), mkMat(0x5ce1e6, { emissive: 0x2ec4e6, emissiveIntensity: 0.9 }));
    screen.position.set(0, 1.38, -0.32); screen.rotation.x = -0.18; g.add(screen);
    const holo = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mkMat(0x7ef2c9, { emissive: 0x38ef7d, emissiveIntensity: 0.95 }));
    holo.position.set(0, 1.22, 0.08); g.add(holo);
    animParts.push({ obj: holo, axis: 'y', speed: 2.6 });
  } else if (typeId === 'locker') {
    // ストレージロッカー（大型保管棚）
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.05, 0.72), mkMat(0x475569, { map: METAL_TEX, metalness: 0.55 }));
    body.position.y = 1.025; g.add(body);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.88, 0.06), mkMat(0x38bdf8, { metalness: 0.35, roughness: 0.4 }));
    door.position.set(0, 1.025, 0.36); g.add(door);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.08), mkMat(0xe0f7ff, { emissive: 0x5ce1e6, emissiveIntensity: 0.9 }));
    strip.position.set(0, 1.72, 0.38); g.add(strip);
  } else if (typeId === 'screen_ti') {
    // テラフォーミング進捗モニター画面
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.24), mkMat(0x334155));
    stand.position.y = 0.625; g.add(stand);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 0.1), mkMat(0x1e293b, { metalness: 0.6 }));
    frame.position.y = 1.52; g.add(frame);
    const disp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.12), mkMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.95 }));
    disp.position.y = 1.52; g.add(disp);
  } else if (typeId === 'food_grower') {
    // 食料栽培機（水耕ガラスチャンバー＋実る作物！）
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.55, 12), mkMat(0x475569, { map: METAL_TEX }));
    base.position.y = 0.275; g.add(base);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.15, 14), mkMat(0xa8ffe0, { transparent: true, opacity: isGhost ? 0.3 : 0.38 }));
    glass.position.y = 1.12; g.add(glass);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.18, 12), mkMat(0xdce6f0, { emissive: 0x7ef2c9, emissiveIntensity: 0.35 }));
    top.position.y = 1.78; g.add(top);
    const crop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mkMat(0x45e688, { emissive: 0x22c55e, emissiveIntensity: 0.55 }));
    crop.position.y = 0.95; g.add(crop);
    g.userData.cropMesh = crop;
  } else if (typeId === 'solar' || typeId === 'solar_t2') {
    const isT2 = typeId === 'solar_t2';
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, isT2 ? 2.8 : 2.2, 10), mkMat(0x64748b));
    pole.position.y = isT2 ? 1.4 : 1.1; g.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(isT2 ? 5.2 : 3.8, 0.14, isT2 ? 3.2 : 2.4), mkMat(isT2 ? 0x2563eb : 0x1d4ed8, { map: SOLAR_TEX, metalness: 0.6, roughness: 0.18 }));
    panel.position.y = isT2 ? 2.9 : 2.3; panel.rotation.x = 0.35; g.add(panel);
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
    // 中に入れる大型ウーパー保護バイオドーム（ガラス天井＋屋内プール＋自動扉エントランス）
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.65, 0.34, 28),
      mkMat(0xdce6f0, { map: METAL_TEX, roughness: 0.45 })
    );
    floor.position.y = 0.17;
    g.add(floor);

    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(2.15, 24),
      mkMat(0x2ec4e6, { emissive: 0x0d6b85, emissiveIntensity: 0.45, roughness: 0.12 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.36;
    g.add(pool);

    // プール縁リング
    const poolRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.18, 0.09, 8, 28),
      mkMat(0xe2e8f0, { metalness: 0.45 })
    );
    poolRim.rotation.x = Math.PI / 2;
    poolRim.position.y = 0.37;
    g.add(poolRim);

    // ガラスドーム（内側から空が見えるように DoubleSide）
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.35, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mkMat(0xb8f8ff, {
        transparent: true,
        opacity: isGhost ? 0.28 : 0.32,
        roughness: 0.08,
        metalness: 0.15,
        side: THREE.DoubleSide
      })
    );
    dome.position.y = 0.32;
    g.add(dome);

    // ドームの金属リブフレーム（4本）
    const ribMat = mkMat(0x94a3b8, { metalness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(4.36, 0.06, 6, 28, Math.PI), ribMat);
      rib.position.y = 0.32;
      rib.rotation.y = (i / 4) * Math.PI + Math.PI / 8;
      g.add(rib);
    }

    // 屋内の植物・木々
    const tree1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.3, 8), mkMat(0x34c77b));
    tree1.position.set(2.4, 1.55, -1.6);
    g.add(tree1);
    const tree2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.0, 8), mkMat(0x45df8f));
    tree2.position.set(-2.4, 1.4, -1.7);
    g.add(tree2);

    // +Z エントランス・エアロックトンネル（中へ歩いて入れる！）
    const tunnelMat = mkMat(0x475569, { map: METAL_TEX, metalness: 0.5 });
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.3), tunnelMat);
    archTop.position.set(0, 2.65, 4.25);
    g.add(archTop);
    const archL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 1.3), tunnelMat);
    archL.position.set(-0.96, 1.42, 4.25);
    g.add(archL);
    const archR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 1.3), tunnelMat);
    archR.position.set(0.96, 1.42, 4.25);
    g.add(archR);
    const stepFloor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 1.4), mkMat(0xcbd5e1, { map: GRATING_TEX }));
    stepFloor.position.set(0, 0.16, 4.35);
    g.add(stepFloor);

    // エントランス自動スライドドア
    const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.24, 0.08), mkMat(0x5ce1e6, { transparent: true, opacity: isGhost ? 0.3 : 0.55 }));
    doorLeft.position.set(-0.42, 1.44, 4.45);
    g.add(doorLeft);
    const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.24, 0.08), mkMat(0x5ce1e6, { transparent: true, opacity: isGhost ? 0.3 : 0.55 }));
    doorRight.position.set(0.42, 1.44, 4.45);
    g.add(doorRight);

    g.userData.door = { left: doorLeft, right: doorRight, localPos: new THREE.Vector3(0, 1.4, 4.45), openT: 0, maxSlide: 0.72 };
    g.userData.surfaceMeshes = [floor];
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
  } else if (typeId === 'tree_spreader') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.9, 12), mkMat(0x334155, { map: METAL_TEX }));
    base.position.y = 0.45; g.add(base);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.8, 14), mkMat(0x9ef7c8, { transparent: true, opacity: isGhost ? 0.3 : 0.42 }));
    tube.position.y = 2.2; g.add(tube);
    const sapling = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 8), mkMat(0x22c55e, { emissive: 0x16a34a, emissiveIntensity: 0.45 }));
    sapling.position.y = 2.1; g.add(sapling);
    animParts.push({ obj: sapling, axis: 'y', speed: 1.0 });
  } else if (typeId === 'butterfly_dome') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.5, 18), mkMat(0xdce6f0, { map: METAL_TEX }));
    base.position.y = 0.25; g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), mkMat(0xfde68a, { transparent: true, opacity: isGhost ? 0.3 : 0.34, side: THREE.DoubleSide }));
    dome.position.y = 0.45; g.add(dome);
    const swarm = new THREE.Group();
    swarm.position.y = 1.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bf = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mkMat(i % 2 ? 0xfbbf24 : 0xf472b6, { emissive: 0xf59e0b, emissiveIntensity: 0.8 }));
      bf.position.set(Math.cos(a) * 1.2, (i % 3 - 1) * 0.35, Math.sin(a) * 1.2);
      swarm.add(bf);
    }
    g.add(swarm);
    animParts.push({ obj: swarm, axis: 'y', speed: 1.8 });
  } else if (typeId === 'fusion_generator') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 1.4, 16), mkMat(0x1e293b, { map: METAL_TEX }));
    base.position.y = 0.7; g.add(base);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 16), mkMat(0x60a5fa, { emissive: 0x3b82f6, emissiveIntensity: 1.2 }));
    core.position.y = 3.2; g.add(core);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 10, 28), mkMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.5 }));
    r1.position.y = 3.2; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 10, 28), mkMat(0x38bdf8, { metalness: 0.8 }));
    r2.position.y = 3.2; r2.rotation.x = Math.PI / 2; g.add(r2);
    animParts.push({ obj: r1, axis: 'y', speed: 3.2 }, { obj: r2, axis: 'x', speed: 2.6 });
  } else if (typeId === 'aquarium') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 2.2), mkMat(0x334155, { map: METAL_TEX }));
    base.position.y = 0.28; g.add(base);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.1, 1.9), mkMat(0x38bdf8, { transparent: true, opacity: isGhost ? 0.3 : 0.38 }));
    tank.position.y = 1.6; g.add(tank);
    const school = new THREE.Group();
    school.position.y = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), mkMat(i % 2 ? 0xfbbf24 : 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.5 }));
      f.rotation.z = Math.PI / 2;
      f.position.set(Math.cos(a) * 0.8, (i % 2 - 0.5) * 0.4, Math.sin(a) * 0.4);
      school.add(f);
    }
    g.add(school);
    animParts.push({ obj: school, axis: 'y', speed: 1.6 });
  } else if (typeId === 'terra_spire') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.0, 1.4, 12), mkMat(0x1e293b, { map: METAL_TEX }));
    base.position.y = 0.7; g.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 8.5, 10), mkMat(0xe2e8f0, { map: METAL_TEX, metalness: 0.6 }));
    tower.position.y = 5.4; g.add(tower);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), mkMat(0x34d399, { emissive: 0x10b981, emissiveIntensity: 1.3 }));
    crystal.position.y = 10.6; g.add(crystal);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 28), mkMat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.8 }));
    halo.position.y = 10.6; halo.rotation.x = Math.PI / 2; g.add(halo);
    animParts.push({ obj: crystal, axis: 'y', speed: 2.8 }, { obj: halo, axis: 'z', speed: 1.5 });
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
    this.flowers = [];
    this.butterflies = [];
    this.fishList = [];
    this.lotusPads = [];
    this.supplyCrates = [];
    this.launchedRockets = [];
    this.lastGreenT = -1;

    this.skyRed = new THREE.Color(0xb85b34);
    this.skyWarm = new THREE.Color(0x5388b8);
    this.skyBlue = new THREE.Color(0x3298e6);
    this.underwaterCol = new THREE.Color(0x0a4d66);

    this.terrainRed = new THREE.Color(0xb55936);
    this.terrainGreen = new THREE.Color(0x46884c);

    this._buildSkyAndSun();
    this._buildTerrain();
    this._buildWaterPlane();
    this._buildLandingPod();
    this._buildBiomeLandmarks();
    this._buildSupplyCrates();
    this._buildGrowingNature();
    this._buildLateStageEcosystem();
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

    // 原作名物：空に浮かぶ巨大な環付きガス惑星＆衛星ムーン＆星空！
    const planetGroup = new THREE.Group();
    const gasGiant = new THREE.Mesh(
      new THREE.SphereGeometry(48, 28, 22),
      new THREE.MeshBasicMaterial({ color: 0xd98a5b, transparent: true, opacity: 0.85, fog: false })
    );
    gasGiant.position.set(-220, 190, -340);
    planetGroup.add(gasGiant);
    const gasRing = new THREE.Mesh(
      new THREE.RingGeometry(62, 92, 48),
      new THREE.MeshBasicMaterial({ color: 0xf3d5b5, transparent: true, opacity: 0.5, side: THREE.DoubleSide, fog: false })
    );
    gasRing.position.copy(gasGiant.position);
    gasRing.rotation.set(1.22, 0.35, 0.2);
    planetGroup.add(gasRing);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(18, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.78, fog: false })
    );
    moon.position.set(240, 160, -290);
    planetGroup.add(moon);
    this.skyPlanets = planetGroup;
    this.scene.add(planetGroup);

    // 星空（夜になると美しく瞬く！）
    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(0.15 + Math.random() * 0.85);
      const R = 540;
      starPos[i * 3] = R * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = R * Math.cos(ph);
      starPos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, transparent: true, opacity: 0.0, fog: false });
    this.starPoints = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.starPoints);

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
    const geo = new THREE.PlaneGeometry(size, size, 180, 180);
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
    // 1. 南東：中に入って探索できる墜落母船の残骸（貨物室に青い補給クレートが眠る！）
    const wx = 95, wz = 85;
    const wy = getTerrainY(wx, wz);
    const wreck = new THREE.Group();
    wreck.position.set(wx, wy, wz);
    const hullMat = new THREE.MeshStandardMaterial({ map: METAL_TEX, color: 0x7b8896, roughness: 0.68, metalness: 0.55 });
    const darkMat = new THREE.MeshStandardMaterial({ map: GRATING_TEX, color: 0x334155, roughness: 0.72, metalness: 0.45 });

    // 歩ける貨物室フロア＆壁＆天井（幅10m × 奥行18m × 高さ5m、北側 -Z が大開口入口！）
    const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 18), darkMat);
    bayFloor.position.set(0, 0.15, 0);
    wreck.add(bayFloor);
    const bayRoof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.4, 18.4), hullMat);
    bayRoof.position.set(0, 5.0, 0);
    wreck.add(bayRoof);
    const bayBack = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.0, 0.4), hullMat);
    bayBack.position.set(0, 2.5, 9.0);
    wreck.add(bayBack);
    for (const sx of [-5.0, 5.0]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.0, 18.0), hullMat);
      sideWall.position.set(sx, 2.5, 0);
      wreck.add(sideWall);
    }
    // 墜落した巨大エンジン＆折れた外殻
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.8, 12, 14), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
    engine.rotation.x = Math.PI / 2;
    engine.position.set(0, 3.2, 15.0);
    wreck.add(engine);
    const redBeacon = new THREE.PointLight(0xff4d5a, 7, 45);
    redBeacon.position.set(0, 4.2, -3);
    wreck.add(redBeacon);
    const innerRed = new THREE.PointLight(0xff6b35, 3.5, 22);
    innerRed.position.set(0, 4.0, 4);
    wreck.add(innerRed);
    this.scene.add(wreck);
    this.wreckPos = new THREE.Vector3(wx, wy, wz);

    if (this.physics) {
      const ow = 'wreck';
      this.physics.addStaticBox(wx, wy, wz, 10, 0.3, 18, 0, ow, false);
      this.physics.addStaticBox(wx, wy + 4.8, wz, 10.6, 0.4, 18.4, 0, ow, false);
      this.physics.addStaticBox(wx, wy + 0.2, wz + 9.0, 10.4, 4.8, 0.4, 0, ow, true);
      this.physics.addStaticBox(wx - 5.0, wy + 0.2, wz, 0.4, 4.8, 18.0, 0, ow, true);
      this.physics.addStaticBox(wx + 5.0, wy + 0.2, wz, 0.4, 4.8, 18.0, 0, ow, true);
    }

    // 2. 北西：氷の氷河谷＆ウラン・クレーター（光る緑の放射性結晶群＋墜落衛星！）
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8fbff, emissive: 0x2a88a8, emissiveIntensity: 0.22, roughness: 0.1, transmission: 0.45, transparent: true, opacity: 0.85
    });
    for (let i = 0; i < 20; i++) {
      const ix = -95 - Math.random() * 140;
      const iz = -90 - Math.random() * 140;
      const iy = getTerrainY(ix, iz);
      const h = 10 + Math.random() * 20;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.8 + Math.random() * 3.5, h, 6), iceMat);
      spire.position.set(ix, iy + h * 0.42, iz);
      spire.rotation.set((Math.random() - 0.5) * 0.28, Math.random() * 3, (Math.random() - 0.5) * 0.28);
      this.scene.add(spire);
    }
    const ux = -115, uz = -105;
    const uy = getTerrainY(ux, uz);
    const uraMat = new THREE.MeshStandardMaterial({ color: 0x52ff6e, emissive: 0x16a34a, emissiveIntensity: 0.95, roughness: 0.2 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 4 + (i % 3) * 4.5;
      const h = 3.5 + Math.random() * 5.5;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.75, h, 6), uraMat);
      rod.position.set(ux + Math.cos(a) * r, getTerrainY(ux + Math.cos(a) * r, uz + Math.sin(a) * r) + h * 0.4, uz + Math.sin(a) * r);
      rod.rotation.set((Math.random() - 0.5) * 0.45, a, (Math.random() - 0.5) * 0.45);
      this.scene.add(rod);
    }
    const uraLight = new THREE.PointLight(0x4ade80, 7, 45);
    uraLight.position.set(ux, uy + 5, uz);
    this.scene.add(uraLight);

    // 3. 南西：大アーチ峡谷＆砂の滝（湖誕生後はターコイズの滝へ変化！）
    const archMat = new THREE.MeshStandardMaterial({ color: 0x8a523c, roughness: 0.92 });
    for (const [ax, az, rot] of [[-120, 115, 0.4], [-175, 165, -0.3]]) {
      const ay = getTerrainY(ax, az);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(24, 4.2, 10, 24, Math.PI), archMat);
      arch.position.set(ax, ay - 2, az);
      arch.rotation.y = rot;
      this.scene.add(arch);
    }
    const sfX = -120, sfZ = 115, sfY = getTerrainY(sfX, sfZ);
    const sfCount = 220;
    const sfPos = new Float32Array(sfCount * 3);
    for (let i = 0; i < sfCount; i++) {
      sfPos[i * 3] = sfX + (Math.random() - 0.5) * 6.5;
      sfPos[i * 3 + 1] = sfY + Math.random() * 21;
      sfPos[i * 3 + 2] = sfZ + (Math.random() - 0.5) * 3.2;
    }
    const sfGeo = new THREE.BufferGeometry();
    sfGeo.setAttribute('position', new THREE.BufferAttribute(sfPos, 3));
    this.sandfallMat = new THREE.PointsMaterial({ color: 0xe6b87a, size: 0.72, transparent: true, opacity: 0.85 });
    this.sandfallPoints = new THREE.Points(sfGeo, this.sandfallMat);
    this.sandfallBaseY = sfY;
    this.scene.add(this.sandfallPoints);

    // 4. 北東：中に入って探索できる「イリジウム大洞窟」（赤く輝く巨大な結晶群！）
    const cx = 92, cz = -85;
    const cy = getTerrainY(cx, cz);
    const caveMat = new THREE.MeshStandardMaterial({ color: 0x3b2420, roughness: 0.94, side: THREE.DoubleSide });
    const caveDome = new THREE.Mesh(new THREE.SphereGeometry(17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), caveMat);
    caveDome.position.set(cx, cy - 1.5, cz);
    caveDome.scale.set(1.15, 0.82, 1.0);
    this.scene.add(caveDome);
    const iriCrysMat = new THREE.MeshStandardMaterial({ color: 0xff4d5a, emissive: 0xe11d48, emissiveIntensity: 0.95, roughness: 0.22, metalness: 0.35 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 4.5 + (i % 3) * 3.6;
      const h = 3.2 + Math.random() * 5.2;
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), iriCrysMat);
      sp.scale.set(0.7, h * 0.5, 0.7);
      sp.position.set(cx + Math.cos(a) * r, cy + h * 0.38, cz + Math.sin(a) * r);
      sp.rotation.set((Math.random() - 0.5) * 0.4, a, (Math.random() - 0.5) * 0.4);
      this.scene.add(sp);
    }
    const caveLight = new THREE.PointLight(0xff4d5a, 9, 42);
    caveLight.position.set(cx, cy + 7, cz);
    this.scene.add(caveLight);

    // 5. 西：原作名物「アルミニウムの丘」（銀灰色の六角柱状節理スパイア28本！）
    const alX = -110, alZ = 10;
    const alMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x334155, emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.78 });
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 38;
      const x = alX + Math.cos(a) * r;
      const z = alZ + Math.sin(a) * r;
      const y = getTerrainY(x, z);
      const h = 6 + Math.random() * 14;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9 + Math.random() * 0.7, 1.3 + Math.random() * 0.9, h, 6), alMat);
      spire.position.set(x, y + h * 0.45, z);
      spire.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * 3, (Math.random() - 0.5) * 0.22);
      spire.castShadow = true;
      spire.receiveShadow = true;
      this.scene.add(spire);
      if (this.physics) this.physics.addStaticCylinder(x, y, z, 1.2, h);
    }

    // 6. 南：古代の異星遺跡「ワーデン神殿」（砂岩オベリスク列柱＋浮遊する古代オーブ！）
    const rx = 15, rz = 145;
    const ry = getTerrainY(rx, rz);
    const ruinMat = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.85 });
    const ruinFloor = new THREE.Mesh(new THREE.CylinderGeometry(14, 15.5, 0.7, 8), ruinMat);
    ruinFloor.position.set(rx, ry + 0.35, rz);
    ruinFloor.receiveShadow = true;
    this.scene.add(ruinFloor);
    if (this.physics) this.physics.addStaticBox(rx, ry, rz, 24, 0.7, 24, 0, 'ruins', false);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = rx + Math.cos(a) * 11;
      const pz = rz + Math.sin(a) * 11;
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 11.5, 4), ruinMat);
      obelisk.position.set(px, ry + 6.0, pz);
      obelisk.castShadow = true;
      this.scene.add(obelisk);
      if (this.physics) this.physics.addStaticCylinder(px, ry, pz, 0.9, 11.5);
    }
    const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 1.8, 6), ruinMat);
    altar.position.set(rx, ry + 1.4, rz);
    this.scene.add(altar);
    this.wardenOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.35, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x38bdf8, emissiveIntensity: 1.1, metalness: 0.6, roughness: 0.15 })
    );
    this.wardenOrb.position.set(rx, ry + 4.4, rz);
    this.scene.add(this.wardenOrb);
    const ruinLight = new THREE.PointLight(0xfbbf24, 7, 38);
    ruinLight.position.set(rx, ry + 5.5, rz);
    this.scene.add(ruinLight);

    // 7. 東：放棄された前哨基地（先発探査隊が残した中に入れるシェルター小屋！）
    const ox = 140, oz = -5;
    const oy = getTerrainY(ox, oz);
    const outpost = createBuildingMesh('habitat', false);
    outpost.position.set(ox, oy, oz);
    this.scene.add(outpost);
    const oldSolar = createBuildingMesh('solar', false);
    oldSolar.position.set(ox + 5.5, getTerrainY(ox + 5.5, oz - 2), oz - 2);
    oldSolar.rotation.z = 0.25;
    this.scene.add(oldSolar);
    const outBeacon = new THREE.PointLight(0xf97316, 6, 36);
    outBeacon.position.set(ox, oy + 4.5, oz);
    this.scene.add(outBeacon);
    this.outpostBounds = { x: ox, y: oy, z: oz, halfX: 2.0, halfZ: 2.0, height: 2.8 };
    this.outpostDoors = outpost.userData.doors || [];
    this.outpostPos = new THREE.Vector3(ox, oy, oz);
    if (this.physics) {
      const oo = 'outpost';
      this.physics.addStaticBox(ox, oy, oz, 4.0, 0.2, 4.0, 0, oo, false);
      this.physics.addStaticBox(ox, oy + 2.8, oz, 4.0, 0.22, 4.0, 0, oo, false);
      this.physics.addStaticBox(ox - 1.92, oy + 0.15, oz, 0.2, 2.75, 4.0, 0, oo, true);
      this.physics.addStaticBox(ox + 1.92, oy + 0.15, oz, 0.2, 2.75, 4.0, 0, oo, true);
      this.physics.addStaticRamp(ox, oy - 1.0, oz + 2.5, 2.3, 1.2, 1.6, 0, oo);
      this.physics.addStaticRamp(ox, oy - 1.0, oz - 2.5, 2.3, 1.2, 1.6, Math.PI, oo);
    }

    // 8. 北：硫黄の毒霧地帯（Sulfur Fields — 黄色く光る硫黄噴気孔＆硫黄池！）
    const sx = 5, sz = -112;
    const sy = getTerrainY(sx, sz);
    const sulfurPool = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0xca8a04, emissiveIntensity: 0.55, roughness: 0.2 })
    );
    sulfurPool.rotation.x = -Math.PI / 2;
    sulfurPool.position.set(sx, sy + 0.15, sz);
    this.scene.add(sulfurPool);
    const ventMat = new THREE.MeshStandardMaterial({ color: 0xd4b238, emissive: 0x856404, emissiveIntensity: 0.3, roughness: 0.85 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 8 + (i % 3) * 7.5;
      const vx = sx + Math.cos(a) * r, vz = sz + Math.sin(a) * r;
      const vy = getTerrainY(vx, vz);
      const h = 2.5 + Math.random() * 4.5;
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.8, h, 7), ventMat);
      vent.position.set(vx, vy + h * 0.45, vz);
      this.scene.add(vent);
    }

    // 9. 北東奥：灼熱の火山カルデラ（黒曜石スパイア＋火口の溶岩湖！）
    const vx = 215, vz = -195;
    const vy = getTerrainY(vx, vz);
    const lavaLake = new THREE.Mesh(
      new THREE.CircleGeometry(17, 24),
      new THREE.MeshBasicMaterial({ color: 0xff4500 })
    );
    lavaLake.rotation.x = -Math.PI / 2;
    lavaLake.position.set(vx, vy + 0.5, vz);
    this.scene.add(lavaLake);
    const volcLight = new THREE.PointLight(0xff5500, 12, 65);
    volcLight.position.set(vx, vy + 9, vz);
    this.scene.add(volcLight);
    const obsMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.22, metalness: 0.65 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = 20 + (i % 2) * 10;
      const bx = vx + Math.cos(a) * r, bz = vz + Math.sin(a) * r;
      const h = 8 + Math.random() * 14;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(2.2, h, 5), obsMat);
      sp.position.set(bx, getTerrainY(bx, bz) + h * 0.4, bz);
      this.scene.add(sp);
    }

    // 10. 東奥：巨大隕石クレーター（クレーター中央の超巨大発光隕石コア！）
    const crX = 245, crZ = -5;
    const crY = getTerrainY(crX, crZ);
    const bigMeteor = new THREE.Mesh(
      new THREE.DodecahedronGeometry(6.5, 1),
      new THREE.MeshStandardMaterial({ color: 0x292524, emissive: 0xf97316, emissiveIntensity: 0.85, roughness: 0.45, metalness: 0.6 })
    );
    bigMeteor.position.set(crX, crY + 4.2, crZ);
    this.scene.add(bigMeteor);
    const crLight = new THREE.PointLight(0xf97316, 10, 55);
    crLight.position.set(crX, crY + 12, crZ);
    this.scene.add(crLight);
    if (this.physics) this.physics.addStaticCylinder(crX, crY, crZ, 6.2, 8.5);

    // 11. 南東奥：原作名物「発光キノコ渓谷（Mushroom River）」— 巨大発光キノコ18本！
    const mx = 210, mz = 190;
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65 });
    const capMats = [
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.75, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.75, roughness: 0.35 })
    ];
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4 + Math.random() * 44;
      const x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r;
      const y = getTerrainY(x, z);
      const h = 4.5 + Math.random() * 7.5;
      const mg = new THREE.Group();
      mg.position.set(x, y, z);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, h, 8), stemMat);
      st.position.y = h * 0.5;
      mg.add(st);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(2.4 + Math.random() * 2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMats[i % 2]);
      cap.position.y = h * 0.92;
      cap.scale.y = 0.58;
      mg.add(cap);
      this.scene.add(mg);
      if (this.physics) this.physics.addStaticCylinder(x, y, z, 0.8, h);
    }
    const mushLight = new THREE.PointLight(0xa855f7, 8, 52);
    mushLight.position.set(mx, getTerrainY(mx, mz) + 8, mz);
    this.scene.add(mushLight);

    // 12. 南奥：紫水晶＆ゼオライト結晶渓谷（Amethyst Canyon）
    const ax = 0, az = 248;
    const ameMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.16, metalness: 0.35 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 6 + (i % 4) * 9.5;
      const px = ax + Math.cos(a) * r, pz = az + Math.sin(a) * r;
      const h = 4.5 + Math.random() * 8.5;
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), ameMat);
      crys.scale.set(0.65, h * 0.48, 0.65);
      crys.position.set(px, getTerrainY(px, pz) + h * 0.38, pz);
      crys.rotation.set((Math.random() - 0.5) * 0.45, a, (Math.random() - 0.5) * 0.45);
      this.scene.add(crys);
    }

    // 13. 西奥：重力異常・浮遊岩渓谷（空中に浮かぶ9つの浮遊島！）
    const gx = -215, gz = 5;
    this.floatingIslands = [];
    const floatRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
    const floatCoreMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.0 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 14 + (i % 3) * 11;
      const fx = gx + Math.cos(a) * r, fz = gz + Math.sin(a) * r;
      const baseY = getTerrainY(fx, fz) + 10 + (i % 3) * 6;
      const fg = new THREE.Group();
      fg.position.set(fx, baseY, fz);
      const topRock = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 2.2, 4.2, 7), floatRockMat);
      fg.add(topRock);
      const antiCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), floatCoreMat);
      antiCore.position.y = -3.0;
      fg.add(antiCore);
      this.scene.add(fg);
      this.floatingIslands.push({ group: fg, baseY, phase: i * 0.9 });
      if (this.physics) this.physics.addStaticBox(fx, baseY + 1.6, fz, 7.6, 0.5, 7.6, 0, 'float_island', false);
    }

    // GPSレーダー＆コンパス用 全13大ランドマーク登録
    this.landmarks = [
      { name: '墜落母船', icon: '🚢', x: wx, z: wz, color: '#f97316' },
      { name: 'イリジウム洞窟', icon: '💎', x: cx, z: cz, color: '#ff4d5a' },
      { name: 'ウラン渓谷', icon: '☢️', x: ux, z: uz, color: '#4ade80' },
      { name: 'アルミの丘', icon: '🪙', x: alX, z: alZ, color: '#cbd5e1' },
      { name: '古代遺跡', icon: '🏛️', x: rx, z: rz, color: '#fbbf24' },
      { name: '前哨基地', icon: '⛺', x: ox, z: oz, color: '#38bdf8' },
      { name: '砂の滝', icon: '🏜️', x: sfX, z: sfZ, color: '#e6b87a' },
      { name: '硫黄地帯', icon: '🟡', x: sx, z: sz, color: '#eab308' },
      { name: '火山カルデラ', icon: '🌋', x: vx, z: vz, color: '#ef4444' },
      { name: '大隕石クレーター', icon: '☄️', x: crX, z: crZ, color: '#fb923c' },
      { name: 'キノコ渓谷', icon: '🍄', x: mx, z: mz, color: '#a855f7' },
      { name: '紫水晶渓谷', icon: '🔮', x: ax, z: az, color: '#c084fc' },
      { name: '浮遊岩渓谷', icon: '🪨', x: gx, z: gz, color: '#38bdf8' }
    ];
  }

  // 原作名物：惑星各地＆墜落船・ポッド内に配置された「青い補給クレート」
  _buildSupplyCrates() {
    const wy = this.wreckPos ? this.wreckPos.y + 0.3 : getTerrainY(95, 85);
    const py = this.podBounds ? this.podBounds.y + 0.22 : getTerrainY(0, -5.5) + 0.22;
    const specs = [
      // 1. 初期ポッド内の支給クレート（宇宙食・水ボトル・鉄・シード！）
      { id: 'crate_pod', x: -1.55, y: py, z: -6.9, loot: { spaceFood: 2, waterBottle: 2, iron: 2, seed: 1 } },
      // 2. 墜落母船の貨物室内（4個の高品質クレート！）
      { id: 'crate_wreck_1', x: 92, y: wy, z: 83, loot: { aluminum: 3, spaceFood: 2, microchip: 1 } },
      { id: 'crate_wreck_2', x: 98, y: wy, z: 86, loot: { iridium: 2, titanium: 3, waterBottle: 2 } },
      { id: 'crate_wreck_3', x: 92.5, y: wy, z: 90, loot: { uranium: 2, aluminum: 2, microchip: 1 } },
      { id: 'crate_wreck_4', x: 97.5, y: wy, z: 91, loot: { seed: 2, spaceFood: 2, o2Capsule: 2 } },
      // 3. 盆地周辺＆各バイオームの探索クレート
      { id: 'crate_basin_1', x: 24, y: null, z: -18, loot: { iron: 2, titanium: 2, waterBottle: 1, spaceFood: 1 } },
      { id: 'crate_basin_2', x: -28, y: null, z: 22, loot: { cobalt: 2, magnesium: 2, silicon: 2, seed: 1 } },
      { id: 'crate_iridium_1', x: 75, y: null, z: -68, loot: { iridium: 3, aluminum: 2, microchip: 1 } },
      { id: 'crate_iridium_2', x: 118, y: null, z: -102, loot: { iridium: 3, spaceFood: 2, o2Capsule: 2 } },
      { id: 'crate_ice_1', x: -85, y: null, z: -72, loot: { ice: 3, aluminum: 2, uranium: 1, waterBottle: 2 } },
      { id: 'crate_ice_2', x: -128, y: null, z: -115, loot: { uranium: 3, microchip: 1, spaceFood: 2 } },
      { id: 'crate_arch_1', x: -95, y: null, z: 95, loot: { aluminum: 3, seed: 2, microchip: 1 } },
      { id: 'crate_arch_2', x: -145, y: null, z: 135, loot: { iridium: 2, uranium: 2, spaceFood: 2 } },
      // 4. 秘密の「黄金のクレート」（原作の超レア探索アイテム：超合金＋チップ！）
      { id: 'gold_wreck', x: 95, y: wy, z: 93, golden: true, loot: { superAlloy: 3, microchip: 1, spaceFood: 2 } },
      { id: 'gold_arch', x: -120, y: null, z: 115, golden: true, loot: { superAlloy: 3, iridium: 2, microchip: 1 } },
      { id: 'gold_ice', x: -110, y: null, z: -98, golden: true, loot: { superAlloy: 3, uranium: 2, microchip: 1 } },
      // 5. 新ランドマーク専用クレート（イリジウム洞窟・アルミの丘・古代遺跡・前哨基地・ウラン渓谷！）
      { id: 'crate_iri_cave', x: 92, y: null, z: -85, loot: { iridium: 4, superAlloy: 2, o2Capsule: 2 } },
      { id: 'crate_al_hills', x: -110, y: null, z: 10, loot: { aluminum: 5, titanium: 3, microchip: 1 } },
      { id: 'gold_ruins', x: 15, y: getTerrainY(15, 145) + 0.7, z: 141, golden: true, loot: { superAlloy: 4, microchip: 2, seed: 3 } },
      { id: 'crate_outpost', x: 140, y: getTerrainY(140, -5) + 0.22, z: -6, loot: { spaceFood: 3, waterBottle: 3, microchip: 1, aluminum: 2 } },
      { id: 'crate_uranium', x: -115, y: null, z: -102, loot: { uranium: 4, superAlloy: 2, o2Capsule: 2 } },
      // 6. 新6バイオームの探索クレート＆黄金クレート！
      { id: 'crate_sulfur', x: 12, y: null, z: -112, loot: { magnesium: 4, silicon: 3, aluminum: 2, waterBottle: 2 } },
      { id: 'gold_volcano', x: 204, y: null, z: -188, golden: true, loot: { superAlloy: 4, iridium: 4, microchip: 1 } },
      { id: 'gold_crater', x: 238, y: null, z: -2, golden: true, loot: { superAlloy: 5, uranium: 3, microchip: 1 } },
      { id: 'crate_mushroom', x: 210, y: null, z: 185, loot: { seed: 4, spaceFood: 3, superAlloy: 2, microchip: 1 } },
      { id: 'crate_amethyst', x: 4, y: null, z: 245, loot: { iridium: 3, uranium: 2, superAlloy: 2, microchip: 1 } },
      { id: 'gold_floating', x: -215, y: getTerrainY(-215, 5) + 12.1, z: 5, golden: true, loot: { superAlloy: 5, microchip: 2, o2Capsule: 3 } }
    ];

    for (const s of specs) {
      const cy = s.y !== null ? s.y : getTerrainY(s.x, s.z);
      const g = new THREE.Group();
      g.position.set(s.x, cy, s.z);
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.58, 0.72),
        new THREE.MeshStandardMaterial({ color: s.golden ? 0xd97706 : 0x1d6fb8, roughness: 0.28, metalness: s.golden ? 0.8 : 0.45 })
      );
      base.position.y = 0.29;
      g.add(base);
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.14, 0.75),
        new THREE.MeshStandardMaterial({
          color: s.golden ? 0xfbbf24 : 0x38bdf8,
          emissive: s.golden ? 0xf59e0b : 0x0284c7,
          emissiveIntensity: s.golden ? 0.75 : 0.4,
          roughness: 0.22,
          metalness: s.golden ? 0.85 : 0.5
        })
      );
      lid.position.set(0, 0.65, 0);
      g.add(lid);
      const latch = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.12, 0.08),
        new THREE.MeshStandardMaterial({ color: s.golden ? 0xffffff : 0xffd166, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
      );
      latch.position.set(0, 0.52, 0.37);
      g.add(latch);

      const rec = { id: s.id, golden: !!s.golden, mesh: g, lid, pos: new THREE.Vector3(s.x, cy + 0.4, s.z), loot: { ...s.loot }, opened: false };
      g.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          o.userData.crateRec = rec;
        }
      });
      this.scene.add(g);
      this.supplyCrates.push(rec);
    }
  }

  markCrateOpened(crateRec) {
    if (!crateRec || crateRec.opened) return;
    crateRec.opened = true;
    crateRec.lid.rotation.x = -1.15;
    crateRec.lid.position.set(0, 0.92, -0.32);
    crateRec.lid.material.emissiveIntensity = 0.05;
  }

  _updateTerrainBiomeColors(greenT) {
    const pos = this.terrainGeo.attributes.position;
    const norm = this.terrainGeo.attributes.normal;
    const colAttr = this.terrainGeo.attributes.color;

    const cSand = new THREE.Color(0x9c7458).lerp(new THREE.Color(0x8a8268), greenT);
    const cSoil = new THREE.Color(0xb25c3c).lerp(new THREE.Color(0x3f7a47), greenT);
    const cRock = new THREE.Color(0x6b4132).lerp(new THREE.Color(0x5b6366), greenT);
    const cPeak = new THREE.Color(0x8c5642).lerp(new THREE.Color(0x7c8488), greenT);

    // バイオーム固有の鮮やかな大地パレット！
    const cSulfur = new THREE.Color(0xcab538);
    const cVolcano = new THREE.Color(0x282124);
    const cLavaGlow = new THREE.Color(0x9e2414);
    const cGlacier = new THREE.Color(0xc8e7f8);
    const cAluminum = new THREE.Color(0x6e7886);
    const cMushroom = new THREE.Color(0x264b5e);
    const cAmethyst = new THREE.Color(0x5c3c72);
    const cDune = new THREE.Color(0xd19858);
    const cIridium = new THREE.Color(0x8f2c28);
    const cGrav = new THREE.Color(0x33475c);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const slope = 1 - Math.max(0, Math.min(1, ny));

      if (y < 0.8) tmp.copy(cSand);
      else if (y > 9.5) tmp.copy(cPeak);
      else tmp.copy(cSoil);

      // 各バイオームの地質色を滑らかにブレンド
      const bSulf = Math.exp(-((x - 5) ** 2 + (z + 112) ** 2) / 1900);
      if (bSulf > 0.04) tmp.lerp(cSulfur, Math.min(1, bSulf * 1.15));

      const bVolc = Math.exp(-((x - 215) ** 2 + (z + 195) ** 2) / 3600);
      if (bVolc > 0.04) {
        const innerLava = Math.exp(-((x - 215) ** 2 + (z + 195) ** 2) / 480);
        tmp.lerp(innerLava > 0.25 ? cLavaGlow : cVolcano, Math.min(1, bVolc * 1.2));
      }

      const bIce = Math.exp(-((x + 135) ** 2 + (z + 135) ** 2) / 6200);
      if (bIce > 0.04) tmp.lerp(cGlacier, Math.min(1, bIce * 1.1));

      const bAl = Math.exp(-((x + 110) ** 2 + (z - 10) ** 2) / 2400);
      if (bAl > 0.04) tmp.lerp(cAluminum, Math.min(1, bAl * 1.05));

      const bMush = Math.exp(-((x - 210) ** 2 + (z - 190) ** 2) / 3400);
      if (bMush > 0.04) tmp.lerp(cMushroom, Math.min(1, bMush * 1.1));

      const bAme = Math.exp(-((x - 0) ** 2 + (z - 248) ** 2) / 2800);
      if (bAme > 0.04) tmp.lerp(cAmethyst, Math.min(1, bAme * 1.1));

      const bDune = Math.exp(-((x - 100) ** 2 + (z - 90) ** 2) / 3600);
      if (bDune > 0.04) tmp.lerp(cDune, Math.min(1, bDune * 0.85));

      const bIri = Math.exp(-((x - 92) ** 2 + (z + 85) ** 2) / 2200);
      if (bIri > 0.04) tmp.lerp(cIridium, Math.min(1, bIri * 0.95));

      const bGrav = Math.exp(-((x + 215) ** 2 + (z - 5) ** 2) / 2800);
      if (bGrav > 0.04) tmp.lerp(cGrav, Math.min(1, bGrav * 1.0));

      // ワールドプリセット固有の色調アレンジ
      if (currentWorldType === 'glacier') {
        tmp.lerp(cGlacier, 0.55 * (1 - greenT * 0.5));
      } else if (currentWorldType === 'canyon') {
        tmp.lerp(cIridium, 0.35 * (1 - greenT * 0.4));
      } else if (currentWorldType === 'archipelago') {
        tmp.lerp(cDune, 0.3 * (1 - greenT * 0.5));
      }

      // 急斜面は露岩色へブレンド
      if (slope > 0.16) {
        tmp.lerp(cRock, Math.min(0.85, (slope - 0.16) * 2.8));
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
    // 原作再現：中に入れる脱出宇宙ポッド（幅2.1mワイド自動スライド扉・クラフト＆通信モニター・酸素完全回復！）
    const g = new THREE.Group();
    const px = 0;
    const pz = -5.5;
    // ポッド床が地形に埋まらないように入口側と中央の最大高さを基準にする
    const y = Math.max(getTerrainY(px, pz), getTerrainY(px, pz + 2.4)) - 0.05;
    g.position.set(px, y, pz);

    const hullMat = new THREE.MeshStandardMaterial({ map: METAL_TEX, color: 0xe8f0f6, roughness: 0.36, metalness: 0.45 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const floorMat = new THREE.MeshStandardMaterial({ map: GRATING_TEX, color: 0xcbd5e1, roughness: 0.5, metalness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88f4ff, emissive: 0x1ea8c4, emissiveIntensity: 0.25,
      transparent: true, opacity: 0.36, roughness: 0.08, side: THREE.DoubleSide
    });

    // 床・天井（幅4.8 x 奥行4.4 x 高さ3.1m）
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 4.4), floorMat);
    floor.position.y = 0.11;
    floor.receiveShadow = true;
    g.add(floor);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.26, 4.6), hullMat);
    roof.position.y = 3.05;
    roof.castShadow = true;
    roof.receiveShadow = true;
    g.add(roof);

    // 屋根のピンクアクセント帯＆LED天井照明
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.18, 0.9), accentMat);
    roofStripe.position.y = 3.16;
    g.add(roofStripe);

    const ceilLed = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.06, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xe6fbff, emissive: 0x9ef7ff, emissiveIntensity: 1.0 })
    );
    ceilLed.position.y = 2.9;
    g.add(ceilLed);

    // 背面壁（-Z）
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.85, 0.2), hullMat);
    backWall.position.set(0, 1.55, -2.1);
    backWall.castShadow = true;
    g.add(backWall);

    // 左右壁（パノラマ窓付き）
    for (const sx of [-1, 1]) {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 4.2), hullMat);
      lower.position.set(sx * 2.3, 0.68, 0);
      g.add(lower);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 4.2), hullMat);
      upper.position.set(sx * 2.3, 2.68, 0);
      g.add(upper);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.28, 3.4), glassMat);
      win.position.set(sx * 2.3, 1.8, 0);
      g.add(win);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 4.25), accentMat);
      stripe.position.set(sx * 2.3, 1.12, 0);
      g.add(stripe);
    }

    // 前面壁（+Z：幅2.1mのワイド入口エアロック！）
    const fLeft = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.85, 0.2), hullMat);
    fLeft.position.set(-1.74, 1.55, 2.1);
    g.add(fLeft);
    const fRight = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.85, 0.2), hullMat);
    fRight.position.set(1.74, 1.55, 2.1);
    g.add(fRight);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.24), trimMat);
    fTop.position.set(0, 2.68, 2.1);
    g.add(fTop);

    // 入口ステップスロープ（歩き入りやすく）
    const entryStep = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.2), floorMat);
    entryStep.position.set(0, 0.08, 2.7);
    g.add(entryStep);

    // ポッド自動スライド扉
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x5ce1e6, transparent: true, opacity: 0.5, metalness: 0.35, roughness: 0.15 });
    const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.28, 0.08), doorMat);
    doorLeft.position.set(-0.52, 1.36, 2.1);
    g.add(doorLeft);
    const doorRight = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.28, 0.08), doorMat);
    doorRight.position.set(0.52, 1.36, 2.1);
    g.add(doorRight);

    // 屋内：クラフトステーション T1 コンソール（背面中央・[E]でクラフト可能！）
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 0.72), trimMat);
    desk.position.set(0, 0.67, -1.55);
    desk.userData.podCrafter = true;
    g.add(desk);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.78, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x5ce1e6, emissive: 0x2ec4e6, emissiveIntensity: 0.95 })
    );
    screen.position.set(0, 1.56, -1.85);
    screen.userData.podCrafter = true;
    g.add(screen);
    this.podCrafterMeshes = [desk, screen];

    // 屋内ライト＆屋上ビーコン
    const indoorLight = new THREE.PointLight(0xdff9ff, 2.0, 10);
    indoorLight.position.set(0, 2.5, 0);
    g.add(indoorLight);

    const beacon = new THREE.PointLight(0x7ef2c9, 3.2, 26);
    beacon.position.set(0, 4.6, 0);
    g.add(beacon);

    this.scene.add(g);
    this.podGroup = g;
    this.podDoor = { left: doorLeft, right: doorRight, worldPos: new THREE.Vector3(px, y + 1.3, pz + 2.1), openT: 0, maxSlide: 0.98 };
    this.podBounds = { x: px, y, z: pz, halfX: 2.35, halfZ: 2.15, height: 3.0 };
    this.podPos.set(px, y + 1.5, pz);
    this.buildableSurfaces.push(floor, roof);

    if (this.physics) {
      const podOwner = 'landing_pod';
      // 床（段差をスムーズに歩ける）＆屋根（乗れる＆頭ぶつけ判定）＆入口スロープ
      this.physics.addStaticBox(px, y, pz, 4.8, 0.22, 4.4, 0, podOwner, false);
      this.physics.addStaticBox(px, y + 2.92, pz, 5.0, 0.26, 4.6, 0, podOwner, false);
      this.physics.addStaticRamp(px, y - 0.5, pz + 2.7, 2.2, 0.72, 1.4, 0, podOwner);
      // 背面・左右壁
      this.physics.addStaticBox(px, y + 0.15, pz - 2.1, 4.8, 2.85, 0.24, 0, podOwner, true);
      this.physics.addStaticBox(px - 2.3, y + 0.15, pz, 0.24, 2.85, 4.2, 0, podOwner, true);
      this.physics.addStaticBox(px + 2.3, y + 0.15, pz, 0.24, 2.85, 4.2, 0, podOwner, true);
      // 前面左右の入口脇壁（中央2.1mは余裕で歩いて通れる！）
      this.physics.addStaticBox(px - 1.74, y + 0.15, pz + 2.1, 1.32, 2.85, 0.24, 0, podOwner, true);
      this.physics.addStaticBox(px + 1.74, y + 0.15, pz + 2.1, 1.32, 2.85, 0.24, 0, podOwner, true);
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

  // STAGE 8〜14 の新生態系（野花・蝶・魚群・蓮の花・極光オーロラ！）
  _buildLateStageEcosystem() {
    // 1. 野花（STAGE 8 Trees 7.8 MTi〜）
    const flowerCols = [0xfbbf24, 0xf472b6, 0x60a5fa, 0xc084fc, 0xffffff];
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 95;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      if (y < 1.6) continue;
      const fg = new THREE.Group();
      fg.position.set(x, y, z);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 5), stemMat);
      stem.position.y = 0.22;
      fg.add(stem);
      const petal = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], emissive: flowerCols[i % flowerCols.length], emissiveIntensity: 0.28 })
      );
      petal.position.y = 0.5;
      fg.add(petal);
      fg.scale.setScalar(0.001);
      this.scene.add(fg);
      this.flowers.push(fg);
    }

    // 2. 光る3D蝶（STAGE 9 Insects 11.5 MTi〜）
    const bfCols = [0xfbbf24, 0xf472b6, 0x38bdf8, 0xa78bfa, 0x34d399];
    for (let i = 0; i < 28; i++) {
      const bg = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: bfCols[i % bfCols.length], side: THREE.DoubleSide });
      const wGeo = new THREE.PlaneGeometry(0.32, 0.24);
      const wL = new THREE.Mesh(wGeo, mat);
      wL.position.x = -0.16;
      const wR = new THREE.Mesh(wGeo, mat);
      wR.position.x = 0.16;
      bg.add(wL, wR);
      bg.visible = false;
      this.scene.add(bg);
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * 68;
      this.butterflies.push({
        group: bg, wL, wR,
        homeX: Math.cos(a) * r, homeZ: Math.sin(a) * r,
        radius: 3.5 + Math.random() * 5.5,
        angle: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 0.7,
        phase: Math.random() * 6
      });
    }

    // 3. 湖の3D魚群（STAGE 11 Fish 24.0 MTi〜）
    const fishCols = [0x38bdf8, 0xfbbf24, 0xfb7185, 0x34d399, 0xf97316];
    for (let i = 0; i < 32; i++) {
      const fg = new THREE.Group();
      const fMat = new THREE.MeshStandardMaterial({ color: fishCols[i % fishCols.length], emissive: fishCols[i % fishCols.length], emissiveIntensity: 0.25, roughness: 0.3 });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), fMat);
      body.rotation.x = Math.PI / 2;
      fg.add(body);
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ color: fishCols[i % fishCols.length], side: THREE.DoubleSide }));
      tail.position.z = 0.38;
      tail.rotation.y = Math.PI / 2;
      fg.add(tail);
      fg.visible = false;
      this.scene.add(fg);
      const a = Math.random() * Math.PI * 2;
      const r = 24 + Math.random() * 34;
      this.fishList.push({
        group: fg, tail,
        homeX: Math.cos(a) * r, homeZ: Math.sin(a) * r,
        radius: 4.5 + Math.random() * 6.5,
        angle: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.6,
        depth: 0.6 + Math.random() * 2.2
      });
    }

    // 4. 湖面の蓮の葉＆蓮の花（STAGE 12 Amphibians 35.0 MTi〜）
    const padMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6, side: THREE.DoubleSide });
    const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xf472b6, emissiveIntensity: 0.35 });
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 22 + Math.random() * 44;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (getTerrainY(x, z) > 0.4) continue;
      const lg = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.65 + Math.random() * 0.35, 12, 0, Math.PI * 1.85), padMat);
      pad.rotation.x = -Math.PI / 2;
      lg.add(pad);
      if (i % 2 === 0) {
        const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lotusMat);
        flower.position.y = 0.16;
        lg.add(flower);
      }
      lg.position.set(x, 1.38, z);
      lg.visible = false;
      this.scene.add(lg);
      this.lotusPads.push({ group: lg, x, z, phase: Math.random() * 6 });
    }

    // 5. 極光オーロラ（STAGE 13 Mammals 52.0 MTi〜）
    this.auroraMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.auroraMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(160, 175, 42, 48, 1, true, 0, Math.PI * 1.3),
      this.auroraMat
    );
    this.auroraMesh.position.set(0, 78, 0);
    this.scene.add(this.auroraMesh);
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
    // 原作準拠の全10種資源を惑星全体＆各バイオームに豊富配置！
    const counts = {
      iron: 90,
      titanium: 80,
      silicon: 70,
      magnesium: 65,
      cobalt: 70,
      ice: 75,
      aluminum: 45,
      iridium: 40,
      uranium: 32,
      seed: 36
    };
    for (const [type, num] of Object.entries(counts)) {
      for (let i = 0; i < num; i++) this.spawnResource(type);
    }
    // 初期ポッド周辺（半径10〜24m）にすぐ拾える基本6資源を保証配置
    const starterPool = ['iron', 'iron', 'titanium', 'titanium', 'silicon', 'magnesium', 'cobalt', 'ice'];
    for (let i = 0; i < starterPool.length * 2; i++) {
      const a = (i / (starterPool.length * 2)) * Math.PI * 2;
      const r = 10 + (i % 3) * 4.5;
      this.spawnResource(starterPool[i % starterPool.length], new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
  }

  spawnResource(type, nearPos = null, popVel = null) {
    let x, z, y;
    if (nearPos) {
      const a = Math.random() * Math.PI * 2;
      const r = popVel ? 0.5 : 1.5 + Math.random() * 3.0;
      x = nearPos.x + Math.cos(a) * r;
      z = nearPos.z + Math.sin(a) * r;
      y = popVel ? nearPos.y : getTerrainY(x, z);
    } else if (type === 'iridium') {
      // 北東：イリジウム渓谷に集中分布
      x = 45 + Math.random() * 165;
      z = -45 - Math.random() * 165;
      y = getTerrainY(x, z);
    } else if (type === 'superAlloy') {
      // 南西：大アーチ峡谷の奥に点在
      x = -65 - Math.random() * 140;
      z = 65 + Math.random() * 140;
      y = getTerrainY(x, z);
    } else if (type === 'uranium') {
      // 北西：氷河谷＆遠方に分布
      x = -55 - Math.random() * 175;
      z = -55 - Math.random() * 175;
      y = getTerrainY(x, z);
    } else if (type === 'aluminum') {
      // 渓谷・残骸周辺に分布
      const a = Math.random() * Math.PI * 2;
      const r = 42 + Math.random() * 150;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      y = getTerrainY(x, z);
    } else {
      const minR = type === 'seed' ? 18 : 9;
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

    const rec = {
      typeId,
      def,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      yaw,
      mineTimer: 14,
      readyTimer: typeId === 'food_grower' ? 28 : typeId === 'condenser' ? 18 : typeId === 'ore_extractor' ? 20 : 0,
      readyProduct: typeId === 'food_grower' || typeId === 'condenser' || typeId === 'ore_extractor',
      surfaceMeshes: []
    };
    mesh.userData.buildingRec = rec;
    mesh.traverse((o) => {
      if (o.isMesh) o.userData.buildingRec = rec;
    });

    if (mesh.userData.surfaceMeshes) {
      rec.surfaceMeshes = mesh.userData.surfaceMeshes;
      this.buildableSurfaces.push(...rec.surfaceMeshes);
    } else if (def.isSurface) {
      rec.surfaceMeshes = [mesh];
      this.buildableSurfaces.push(mesh);
    }

    this.placedBuildings.push(rec);

    if (typeId === 'habitat' || typeId === 'glass_habitat') {
      this.refreshHabitatConnections();
    } else if (this.physics) {
      if (typeId === 'foundation') {
        this.physics.addStaticBox(x, y, z, 4.0, 0.34, 4.0, yaw, rec, false);
      } else if (typeId === 'stairs') {
        this.physics.addStaticRamp(x, y, z, 3.6, 3.0, 4.0, yaw, rec);
      } else if (typeId === 'biodome') {
        this.physics.addHollowCylinder(x, y, z, 4.05, 4.45, 0.34, 4.2, yaw, 0.48, rec);
        const stepX = x + Math.sin(yaw) * 4.55;
        const stepZ = z + Math.cos(yaw) * 4.55;
        this.physics.addStaticRamp(stepX, y - 0.6, stepZ, 2.4, 0.94, 1.6, yaw, rec);
      } else if (typeId === 'crafter' || typeId === 'locker' || typeId === 'screen_ti' || typeId === 'food_grower') {
        this.physics.addStaticCylinder(x, y, z, 0.62, 1.8, rec);
      } else {
        const colRadius = typeId === 'rocket' ? 2.6 : 1.15;
        const colHeight = 2.8;
        this.physics.addStaticCylinder(x, y, z, colRadius, colHeight, rec);
      }
    }

    if (def.spawnsFriend) {
      this.spawnWildAxolotl(x + 3.5, Math.max(y + 1.2, this.waterLevel - 0.6), z + 3.5);
    }
    return rec;
  }

  removePlacedBuilding(rec) {
    if (!rec) return false;
    const idx = this.placedBuildings.indexOf(rec);
    if (idx === -1) return false;
    this.placedBuildings.splice(idx, 1);
    this.scene.remove(rec.mesh);
    if (rec.surfaceMeshes && rec.surfaceMeshes.length) {
      this.buildableSurfaces = this.buildableSurfaces.filter((m) => !rec.surfaceMeshes.includes(m));
    }
    if (this.physics) {
      this.physics.removeCollidersByOwner(rec);
    }
    if (rec.typeId === 'habitat' || rec.typeId === 'glass_habitat') {
      this.refreshHabitatConnections();
    }
    return true;
  }

  // 隣接する居住モジュール＆全面ガラス居住区同士の間の壁を自動で開放し、1つの広大な連結基地にする！
  refreshHabitatConnections() {
    const habitats = this.placedBuildings.filter((b) => b.typeId === 'habitat' || b.typeId === 'glass_habitat');
    const localSides = [
      { key: 'front', lx: 0, lz: 1 },
      { key: 'back', lx: 0, lz: -1 },
      { key: 'left', lx: -1, lz: 0 },
      { key: 'right', lx: 1, lz: 0 }
    ];

    for (const h of habitats) {
      const walls = h.mesh.userData.walls;
      if (!walls) continue;
      const cos = Math.cos(h.yaw);
      const sin = Math.sin(h.yaw);
      const openSides = {};

      for (const s of localSides) {
        const wx = h.pos.x + (s.lx * cos + s.lz * sin) * GRID_SIZE;
        const wz = h.pos.z + (-s.lx * sin + s.lz * cos) * GRID_SIZE;
        const hasNeighbor = habitats.some(
          (o) =>
            o !== h &&
            Math.abs(o.pos.x - wx) < 0.6 &&
            Math.abs(o.pos.z - wz) < 0.6 &&
            Math.abs(o.pos.y - h.pos.y) < 0.5
        );
        openSides[s.key] = hasNeighbor;
        if (walls[s.key]) walls[s.key].visible = !hasNeighbor;
      }

      // 物理コライダーを中空＆連結壁に合わせて再構築
      if (this.physics) {
        this.physics.removeCollidersByOwner(h);
        const { x, y, z } = h.pos;
        const addLocalBox = (lx, ly, lz, sx, sy, sz, solidSides) => {
          const bx = x + (lx * cos + lz * sin);
          const bz = z + (-lx * sin + lz * cos);
          this.physics.addStaticBox(bx, y + ly, bz, sx, sy, sz, h.yaw, h, solidSides);
        };
        // 床＆屋根（中を歩けて屋根にも登れる！）
        addLocalBox(0, 0, 0, 4.0, 0.2, 4.0, false);
        addLocalBox(0, 2.8, 0, 4.0, 0.22, 4.0, false);

        // 繋がっていない壁だけ衝突判定を配置（前面＋背面の両方が幅2.16mのワイド入口＋スロープ付き！）
        if (!openSides.left) addLocalBox(-1.92, 0.15, 0, 0.2, 2.75, 4.0, true);
        if (!openSides.right) addLocalBox(1.92, 0.15, 0, 0.2, 2.75, 4.0, true);
        if (!openSides.front) {
          addLocalBox(-1.49, 0.15, 1.92, 0.82, 2.75, 0.2, true);
          addLocalBox(1.49, 0.15, 1.92, 0.82, 2.75, 0.2, true);
          const rampX = x + (2.5 * sin);
          const rampZ = z + (2.5 * cos);
          this.physics.addStaticRamp(rampX, y - 1.2, rampZ, 2.3, 1.4, 1.6, h.yaw, h);
        }
        if (!openSides.back) {
          addLocalBox(-1.49, 0.15, -1.92, 0.82, 2.75, 0.2, true);
          addLocalBox(1.49, 0.15, -1.92, 0.82, 2.75, 0.2, true);
          const rampX = x - (2.5 * sin);
          const rampZ = z - (2.5 * cos);
          this.physics.addStaticRamp(rampX, y - 1.2, rampZ, 2.3, 1.4, 1.6, h.yaw + Math.PI, h);
        }
      }
    }
  }

  // 宇宙ポッド・居住モジュール・保護ドームの自動スライドエアロック扉を滑らかに開閉
  updateDoors(dt, playerPos) {
    const animateDoor = (door, worldDoorPos, active = true) => {
      if (!door) return;
      const dist = active ? playerPos.distanceTo(worldDoorPos) : 99;
      const target = dist < 5.5 ? 1 : 0;
      door.openT += (target - door.openT) * Math.min(1, dt * 11.0);
      const slide = door.openT * door.maxSlide;
      const baseOffset = door.left.geometry.parameters.width * 0.5;
      door.left.position.x = -baseOffset - slide;
      door.right.position.x = baseOffset + slide;
    };

    if (this.podDoor) {
      animateDoor(this.podDoor, this.podDoor.worldPos, true);
    }
    if (this.outpostDoors && this.outpostPos) {
      const tmpO = new THREE.Vector3();
      for (const od of this.outpostDoors) {
        tmpO.copy(od.localPos).add(this.outpostPos);
        animateDoor(od, tmpO, true);
      }
    }

    const tmpWorld = new THREE.Vector3();
    for (const b of this.placedBuildings) {
      const doors = b.mesh.userData.doors || (b.mesh.userData.door ? [b.mesh.userData.door] : []);
      for (const door of doors) {
        const wallVisible = !b.mesh.userData.walls || !door.wallKey || b.mesh.userData.walls[door.wallKey].visible;
        tmpWorld.copy(door.localPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.yaw).add(b.pos);
        animateDoor(door, tmpWorld, wallVisible);
      }
    }
  }

  // プレイヤーが屋内（ポッド・居住モジュール・保護ドーム）にいるか判定
  isPlayerIndoors(pos) {
    // 1. 着陸ポッド内・放棄された前哨基地内
    if (this.podBounds) {
      const pb = this.podBounds;
      if (
        Math.abs(pos.x - pb.x) < pb.halfX &&
        Math.abs(pos.z - pb.z) < pb.halfZ &&
        pos.y >= pb.y - 0.1 &&
        pos.y < pb.y + pb.height - 0.2
      ) {
        return { indoors: true, name: '着陸ポッド内' };
      }
    }
    if (this.outpostBounds) {
      const ob = this.outpostBounds;
      if (
        Math.abs(pos.x - ob.x) < ob.halfX &&
        Math.abs(pos.z - ob.z) < ob.halfZ &&
        pos.y >= ob.y - 0.1 &&
        pos.y < ob.y + ob.height
      ) {
        return { indoors: true, name: '放棄された前哨基地内' };
      }
    }
    // 2. 設置済み居住モジュール・ガラス居住区・保護ドーム内
    for (const b of this.placedBuildings) {
      if (b.typeId === 'habitat' || b.typeId === 'glass_habitat') {
        const dx = pos.x - b.pos.x;
        const dz = pos.z - b.pos.z;
        const cos = Math.cos(b.yaw);
        const sin = Math.sin(b.yaw);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (Math.abs(lx) < 1.98 && Math.abs(lz) < 1.98 && pos.y >= b.pos.y - 0.1 && pos.y < b.pos.y + 2.75) {
          return { indoors: true, name: b.typeId === 'glass_habitat' ? 'ガラス居住区内' : '居住モジュール内' };
        }
      } else if (b.typeId === 'biodome') {
        const dist = Math.hypot(pos.x - b.pos.x, pos.z - b.pos.z);
        if (dist < 4.2 && pos.y >= b.pos.y - 0.1 && pos.y < b.pos.y + 4.2) {
          return { indoors: true, name: 'バイオドーム内' };
        }
      }
    }
    return { indoors: false, name: '' };
  }

  // 原作名物：ロケット発射台から本物のテラフォーミングロケットを軌道へ打ち上げる！
  launchRocketFromPad(padRec) {
    const g = new THREE.Group();
    g.position.set(padRec.pos.x, padRec.pos.y + 1.2, padRec.pos.z);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 5.8, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, map: METAL_TEX, metalness: 0.4, roughness: 0.3 })
    );
    body.position.y = 2.9;
    g.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.0, 14), new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.35 }));
    nose.position.y = 6.8;
    g.add(nose);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 4.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.92 })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -1.8;
    g.add(flame);
    const light = new THREE.PointLight(0xff9f1c, 12, 45);
    light.position.y = -1.2;
    g.add(light);
    this.scene.add(g);
    this.launchedRockets.push({ mesh: g, flame, velY: 2.5, age: 0 });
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

  update(dt, ti, isPlayerUnderwater) {
    this.time += dt;
    const tVal = Math.max(0, ti || 0);

    // === 15段階ステージに100%同期した惑星の3D視覚進化 ===
    // STAGE 4 Liquid Water (1250) → STAGE 5 Lakes (2100) で満水、上限 MAX_WATER_LEVEL (-0.8m) に完全固定！
    const lakeT = Math.max(0, Math.min(1, (tVal - 1150) / 1150));
    this.waterLevel = Math.min(MAX_WATER_LEVEL, MIN_WATER_LEVEL + lakeT * (MAX_WATER_LEVEL - MIN_WATER_LEVEL));
    this.waterMesh.position.y = this.waterLevel;
    this.waterMesh.visible = this.waterLevel > MIN_WATER_LEVEL + 0.4;
    this.waterNormalTex.offset.x += dt * 0.04;
    this.waterNormalTex.offset.y += dt * 0.025;

    // STAGE 1 Blue Sky (175) → STAGE 2 Clouds (380) ＋ 昼夜サイクル（約4.5分で1日）！
    const dayPhase = (this.time * 0.022 + 0.45) % (Math.PI * 2); // 朝〜昼スタート
    const sunElev = Math.sin(dayPhase); // -1(深夜) 〜 +1(正午)
    const dayFactor = Math.max(0.22, Math.min(1.0, (sunElev + 0.45) / 1.1));
    this.dayFactor = dayFactor;
    if (this.starMat) this.starMat.opacity = Math.max(0, Math.min(0.9, (0.42 - sunElev) * 1.4));
    if (this.skyPlanets) this.skyPlanets.visible = !isPlayerUnderwater;

    const skyT = Math.max(0, Math.min(1, (tVal - 80) / 420));
    if (isPlayerUnderwater) {
      this.skyDome.visible = false;
      this.scene.background.copy(this.underwaterCol);
      this.scene.fog.color.copy(this.underwaterCol);
      this.scene.fog.density = 0.028;
    } else {
      this.skyDome.visible = true;
      const sky = new THREE.Color();
      if (skyT < 0.45) sky.copy(this.skyRed).lerp(this.skyWarm, skyT / 0.45);
      else sky.copy(this.skyWarm).lerp(this.skyBlue, (skyT - 0.45) / 0.55);
      sky.multiplyScalar(dayFactor);
      this.scene.background.copy(sky);
      this.scene.fog.color.copy(sky);
      this.scene.fog.density = 0.0085 - skyT * 0.0038;

      this.skyUniforms.topColor.value.copy(sky).multiplyScalar(0.65);
      this.skyUniforms.horizonColor.value.copy(sky).lerp(new THREE.Color(0xfff1e0).multiplyScalar(dayFactor), 0.35);
    }

    // STAGE 2 Clouds (380〜)
    const cloudT = Math.max(0, Math.min(1, (tVal - 320) / 360));
    this.cloudMat.opacity = cloudT * 0.78;
    for (const c of this.clouds) {
      c.group.position.x += c.speed * dt;
      if (c.group.position.x > 110) c.group.position.x = -110;
    }

    // STAGE 6 Moss (3400〜5200) で大地が緑化！
    const greenT = Math.max(0, Math.min(1, (tVal - 3100) / 2200));
    if (Math.abs(greenT - this.lastGreenT) > 0.015) {
      this.lastGreenT = greenT;
      this._updateTerrainBiomeColors(greenT);
    }
    this.rockMat.color.setRGB(0.48 - greenT * 0.15, 0.29 + greenT * 0.14, 0.22 + greenT * 0.14);

    // STAGE 3 Rain (720〜4500) で恵みの雨！
    const rainOn = tVal > 700 && tVal < 4800 && !isPlayerUnderwater;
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

    // STAGE 7 Flora (5200) → STAGE 8 Trees (7800) で木々・水草・野花が成長！
    const floraT = Math.max(0, Math.min(1.4, (tVal - 4800) / 3600));
    for (const t of this.landTrees) {
      const s = Math.max(0.001, Math.min(1.35, (floraT - (t.threshold - 0.5) * 0.8) * 1.5));
      t.group.scale.setScalar(s);
    }
    for (const k of this.waterKelp) {
      const s = Math.max(0.001, Math.min(1.15, (floraT - (k.threshold - 0.48) * 0.7) * 1.6));
      k.mesh.scale.set(s, s, s);
      k.mesh.position.y = k.baseY + (k.h * 0.46) * s;
      k.mesh.rotation.z = Math.sin(this.time * 1.5 + k.phase) * 0.14;
    }
    const flowerS = Math.max(0.001, Math.min(1, (tVal - 7600) / 2200));
    for (const fl of this.flowers) fl.scale.setScalar(flowerS);

    // STAGE 9 Insects (11500〜)：3D蝶が舞う！
    const showButterflies = tVal >= 11500;
    for (const bf of this.butterflies) {
      bf.group.visible = showButterflies;
      if (!showButterflies) continue;
      bf.angle += dt * bf.speed;
      const bx = bf.homeX + Math.cos(bf.angle) * bf.radius;
      const bz = bf.homeZ + Math.sin(bf.angle) * bf.radius;
      const by = Math.max(getTerrainY(bx, bz), this.waterLevel) + 1.8 + Math.sin(this.time * 2.6 + bf.phase) * 0.7;
      bf.group.position.set(bx, by, bz);
      bf.group.rotation.y = -bf.angle;
      const flap = Math.sin(this.time * 16 + bf.phase) * 0.75;
      bf.wL.rotation.y = flap;
      bf.wR.rotation.y = -flap;
    }

    // STAGE 11 Fish (24000〜)：湖の中を魚群が泳ぐ！
    const showFish = tVal >= 24000 && this.waterLevel > -3.8;
    for (const f of this.fishList) {
      f.group.visible = showFish;
      if (!showFish) continue;
      f.angle += dt * f.speed;
      const fx = f.homeX + Math.cos(f.angle) * f.radius;
      const fz = f.homeZ + Math.sin(f.angle) * f.radius;
      const fy = Math.max(getTerrainY(fx, fz) + 0.45, this.waterLevel - f.depth);
      const dx = fx - f.group.position.x;
      const dz = fz - f.group.position.z;
      f.group.position.set(fx, fy, fz);
      f.group.rotation.y = Math.atan2(dx, dz);
      f.tail.rotation.y = Math.PI / 2 + Math.sin(this.time * 14 + f.angle) * 0.45;
    }

    // STAGE 12 Amphibians (35000〜)：蓮の葉＆蓮の花が湖面に浮かぶ！
    const showLotus = tVal >= 35000 && this.waterLevel > -3.8;
    for (const l of this.lotusPads) {
      l.group.visible = showLotus;
      if (showLotus) {
        l.group.position.y = this.waterLevel + 0.04 + Math.sin(this.time * 1.6 + l.phase) * 0.03;
      }
    }

    // STAGE 13 Mammals (52000〜)：極光オーロラが空に輝く！
    const auroraT = Math.max(0, Math.min(1, (tVal - 52000) / 14000));
    this.auroraMesh.visible = auroraT > 0.01 && !isPlayerUnderwater;
    if (this.auroraMesh.visible) {
      this.auroraMat.opacity = auroraT * (0.22 + Math.sin(this.time * 0.8) * 0.06);
      this.auroraMesh.rotation.y += dt * 0.04;
      const hue = (0.42 + Math.sin(this.time * 0.25) * 0.14 + 1) % 1;
      this.auroraMat.color.setHSL(hue, 0.85, 0.6);
    }

    // 古代ワーデン神殿オーブ回転＆浮遊岩ゆらぎ＆南西「砂の滝 → ターコイズの滝」アニメーション！
    if (this.wardenOrb) {
      this.wardenOrb.rotation.y += dt * 1.1;
      this.wardenOrb.position.y += Math.sin(this.time * 2.2) * dt * 0.35;
    }
    if (this.floatingIslands) {
      for (const fi of this.floatingIslands) {
        fi.group.position.y = fi.baseY + Math.sin(this.time * 0.9 + fi.phase) * 0.45;
      }
    }
    if (this.sandfallPoints) {
      const isWater = tVal >= 1250;
      this.sandfallMat.color.setHex(isWater ? 0x38bdf8 : 0xe6b87a);
      const sp = this.sandfallPoints.geometry.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        let sy = sp.getY(i) - dt * (isWater ? 14 : 9);
        if (sy < this.sandfallBaseY) sy = this.sandfallBaseY + 21;
        sp.setY(i, sy);
      }
      sp.needsUpdate = true;
    }

    // 仲間ウーパー（STAGE 7〜STAGE 12〜14 で賑やかに！）
    const targetWild = tVal >= 35000 ? 14 : tVal >= 16500 ? 8 : tVal >= 7800 ? 4 : tVal >= 5200 ? 2 : 0;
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

    // 打ち上げロケットの軌道上昇アニメーション
    for (let i = this.launchedRockets.length - 1; i >= 0; i--) {
      const r = this.launchedRockets[i];
      r.age += dt;
      r.velY += dt * 16.5;
      r.mesh.position.y += r.velY * dt;
      r.mesh.rotation.y += dt * 0.8;
      r.flame.scale.set(1 + Math.sin(this.time * 40) * 0.15, 1 + Math.cos(this.time * 32) * 0.25, 1);
      if (r.age > 11) {
        this.scene.remove(r.mesh);
        this.launchedRockets.splice(i, 1);
      }
    }

    // 建築物アニメーション・自動採掘・食料栽培・大気水回収
    for (const b of this.placedBuildings) {
      for (const ap of b.mesh.userData.animParts || []) {
        ap.obj.rotation[ap.axis] += dt * ap.speed;
      }
      if (b.def.minesResource && this.resourceNodes.length < 280) {
        b.mineTimer -= dt;
        if (b.mineTimer <= 0) {
          b.mineTimer = 14;
          const pool = ['iron', 'titanium', 'silicon', 'magnesium', 'cobalt', 'aluminum', 'iridium'];
          const popVel = new THREE.Vector3((Math.random() - 0.5) * 7, 7.5 + Math.random() * 3, (Math.random() - 0.5) * 7);
          this.spawnResource(pool[Math.floor(Math.random() * pool.length)], new THREE.Vector3(b.pos.x, b.pos.y + 2.2, b.pos.z), popVel);
        }
      }
      if (b.typeId === 'food_grower') {
        if (!b.readyProduct) {
          b.readyTimer -= dt;
          if (b.readyTimer <= 0) b.readyProduct = true;
        }
        const crop = b.mesh.userData.cropMesh;
        if (crop) {
          const growT = b.readyProduct ? 1.0 : Math.max(0.25, 1 - b.readyTimer / 28);
          crop.scale.setScalar(growT * (b.readyProduct ? 1.1 + Math.sin(this.time * 4) * 0.08 : 1));
        }
      }
      if ((b.typeId === 'condenser' || b.typeId === 'ore_extractor') && !b.readyProduct) {
        b.readyTimer -= dt;
        if (b.readyTimer <= 0) b.readyProduct = true;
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
