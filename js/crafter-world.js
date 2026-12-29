import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js';

export const LAKE_RADIUS = 88;
export const WATER_TOP_Y = 24;

export function getFloorY(x, z) {
  const dist = Math.hypot(x, z);
  const rim = Math.max(0, (dist - 58) * 0.16);
  const wave =
    Math.sin(x * 0.06) * Math.cos(z * 0.06) * 1.8 +
    Math.sin(x * 0.13 - z * 0.11) * 0.65;
  const centerFlat = Math.min(1, Math.max(0, (dist - 7) / 14));
  return -2.5 + wave * centerFlat + rim;
}

export const RESOURCE_DEFS = {
  plastic: { name: 'プラ欠片', icon: '♻️', color: 0xd6eef8 },
  mineral: { name: '鉱石', icon: '🪨', color: 0x8b9aa3 },
  seed: { name: '水草の種', icon: '🌱', color: 0x7ef2a6 },
  crystal: { name: '清流クリスタル', icon: '💎', color: 0x5ce1e6 },
  core: { name: '希少コア', icon: '🔋', color: 0xffd166 }
};

export const BUILDINGS = [
  {
    id: 'turbine',
    key: '1',
    name: '水流タービン',
    icon: '🌀',
    unlockLti: 0,
    power: 12,
    rates: { purify: 0, oxygen: 0, cooling: 0, biomass: 0 },
    cost: { plastic: 2, mineral: 1 },
    desc: '電力 +12 kW'
  },
  {
    id: 'aerator',
    key: '2',
    name: 'エアレーター',
    icon: '🫧',
    unlockLti: 0,
    power: -3,
    rates: { purify: 0.4, oxygen: 2.2, cooling: 0, biomass: 0 },
    cost: { mineral: 2, plastic: 1 },
    o2Refill: true,
    desc: '酸素 +2.2/s (O2回復)'
  },
  {
    id: 'filter',
    key: '3',
    name: 'プラ浄化機',
    icon: '💧',
    unlockLti: 0,
    power: -4,
    rates: { purify: 3.0, oxygen: 0.5, cooling: 0, biomass: 0 },
    cost: { plastic: 3, mineral: 2 },
    desc: '水質 +3.0/s'
  },
  {
    id: 'chinampa',
    key: '4',
    name: 'チナンパ浮島',
    icon: '🌿',
    unlockLti: 80,
    power: 0,
    rates: { purify: 2.2, oxygen: 1.0, cooling: 0.8, biomass: 4.2 },
    cost: { seed: 2, mineral: 2, plastic: 1 },
    desc: '生態系 +4.2/s・水質 +2.2/s'
  },
  {
    id: 'cooler',
    key: '5',
    name: '湧き水クーラー',
    icon: '❄️',
    unlockLti: 250,
    power: -8,
    rates: { purify: 1.5, oxygen: 1.8, cooling: 6.2, biomass: 0.5 },
    cost: { crystal: 2, mineral: 3 },
    desc: '冷却 +6.2/s'
  },
  {
    id: 'solar',
    key: '6',
    name: 'ソーラーブイ',
    icon: '☀️',
    unlockLti: 420,
    power: 30,
    rates: { purify: 0, oxygen: 0, cooling: 0, biomass: 0 },
    cost: { crystal: 2, plastic: 2, core: 1 },
    desc: '電力 +30 kW'
  },
  {
    id: 'biodome',
    key: '7',
    name: 'ウーパー保護ドーム',
    icon: '🏡',
    unlockLti: 850,
    power: -14,
    rates: { purify: 4.0, oxygen: 5.5, cooling: 4.0, biomass: 13.5 },
    cost: { crystal: 3, seed: 3, core: 2 },
    o2Refill: true,
    spawnsFriend: true,
    desc: '生態系 +13.5/s (仲間増加)'
  }
];

export function createBuildingMesh(typeId, isGhost = false) {
  const g = new THREE.Group();
  const animParts = [];

  const mkMat = (hex, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.45,
      metalness: 0.18,
      transparent: isGhost || !!extra.transparent,
      opacity: isGhost ? 0.48 : extra.opacity ?? 1.0,
      ...extra
    });

  if (typeId === 'turbine') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 1.8, 10), mkMat(0x526b78));
    base.position.y = 0.9;
    g.add(base);

    const rotor = new THREE.Group();
    rotor.position.y = 2.0;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mkMat(0xffd166, { emissive: 0x664400 }));
    rotor.add(hub);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.08), mkMat(0x7ef2ff));
      const a = (i / 3) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
      blade.rotation.z = a - Math.PI / 2;
      rotor.add(blade);
    }
    g.add(rotor);
    animParts.push({ obj: rotor, axis: 'z', speed: 4.2 });
  } else if (typeId === 'aerator') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 1.4, 12), mkMat(0x4ea8de));
    body.position.y = 0.7;
    g.add(body);
    const nozzle = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.12, 8, 20),
      mkMat(0x9ef7ff, { emissive: 0x5ce1e6, emissiveIntensity: 0.7 })
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.y = 1.45;
    g.add(nozzle);
    animParts.push({ obj: nozzle, axis: 'z', speed: 1.8 });
  } else if (typeId === 'filter') {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.0, 1.7), mkMat(0x3a6073));
    tank.position.y = 1.0;
    g.add(tank);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.35, 16),
      mkMat(0x5ce1e6, { emissive: 0x2ec4e6, emissiveIntensity: 0.65 })
    );
    ring.position.y = 1.4;
    g.add(ring);
    animParts.push({ obj: ring, axis: 'y', speed: 2.5 });
  } else if (typeId === 'chinampa') {
    // 伝統浮島「チナンパ」
    const island = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.65, 0.85, 12), mkMat(0x5a4634));
    island.position.y = 0.45;
    g.add(island);
    const moss = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.28, 12), mkMat(0x45b878));
    moss.position.y = 0.95;
    g.add(moss);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.9, 6), mkMat(0x7ef2a6));
      reed.position.set(Math.cos(a) * 1.15, 1.85, Math.sin(a) * 1.15);
      g.add(reed);
    }
  } else if (typeId === 'cooler') {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 2.8, 8), mkMat(0x2d7da3));
    spire.position.y = 1.4;
    g.add(spire);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      mkMat(0xa8f9ff, { emissive: 0x5ce1e6, emissiveIntensity: 0.9 })
    );
    crystal.position.y = 3.2;
    g.add(crystal);
    animParts.push({ obj: crystal, axis: 'y', speed: 2.2 });
  } else if (typeId === 'solar') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 3.6, 8), mkMat(0x6c7c89));
    pole.position.y = 1.8;
    g.add(pole);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.14, 1.9),
      mkMat(0x1e4e79, { emissive: 0x1b6ca8, emissiveIntensity: 0.55 })
    );
    panel.position.y = 3.65;
    panel.rotation.x = 0.25;
    g.add(panel);
    animParts.push({ obj: panel, axis: 'y', speed: 0.6 });
  } else if (typeId === 'biodome') {
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.5, 20), mkMat(0x3a6475));
    floor.position.y = 0.25;
    g.add(floor);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mkMat(0x9ef7ff, { transparent: true, opacity: isGhost ? 0.35 : 0.42, emissive: 0x2ec4e6, emissiveIntensity: 0.28 })
    );
    dome.position.y = 0.45;
    g.add(dome);
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.2, 8), mkMat(0x6ee7a8));
    tree.position.y = 1.5;
    g.add(tree);
  }

  g.userData.animParts = animParts;
  return g;
}

export class CrafterWorld3D {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;

    this.rays = [];
    this.kelpNodes = [];
    this.coralNodes = [];
    this.resourceNodes = [];
    this.placedBuildings = [];
    this.wildAxolotls = [];

    this.basePos = new THREE.Vector3(0, getFloorY(0, 0) + 1.5, 0);

    // リアルタイム補間用の色（濁った汚染湖 → 透き通る碧の楽園）
    this.colDirtyBg = new THREE.Color(0x283022);
    this.colMidBg = new THREE.Color(0x114552);
    this.colPureBg = new THREE.Color(0x0c637a);

    this._buildTerrain();
    this._buildBaseStation();
    this._buildSurfaceAndRays();
    this._buildGrowingFlora();
    this._buildParticles();
    this._spawnInitialResources();
  }

  _buildTerrain() {
    const size = LAKE_RADIUS * 2.4;
    const geo = new THREE.PlaneGeometry(size, size, 92, 92);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, getFloorY(pos.getX(i), pos.getZ(i)));
    }
    geo.computeVertexNormals();

    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0x454434,
      roughness: 0.94,
      metalness: 0.03
    });
    const floor = new THREE.Mesh(geo, this.floorMat);
    this.scene.add(floor);

    // 点在する岩
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x354549, roughness: 0.92 });
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 13 + Math.random() * (LAKE_RADIUS - 16);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getFloorY(x, z);
      const s = 1.2 + Math.random() * 3.4;
      const m = new THREE.Mesh(rockGeo, rockMat);
      m.position.set(x, y + s * 0.32, z);
      m.scale.set(s * 1.1, s * 0.65, s);
      m.rotation.set(Math.random(), Math.random(), Math.random());
      this.scene.add(m);
    }
  }

  _buildBaseStation() {
    // 中央の初期保護拠点（O2回復＆初期電力 +10 kW）
    const y = getFloorY(0, 0);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.2, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0x7ef2c9, emissive: 0x3ecfa2, emissiveIntensity: 0.8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, y + 0.3, 0);
    this.scene.add(ring);
    this.baseRing = ring;

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.75, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x5ce1e6, emissive: 0x2ec4e6, emissiveIntensity: 0.55 })
    );
    beacon.position.set(0, y + 1.2, -3.2);
    this.scene.add(beacon);

    const light = new THREE.PointLight(0x7ef2c9, 3.0, 22);
    light.position.set(0, y + 3.0, 0);
    this.scene.add(light);
  }

  _buildSurfaceAndRays() {
    const surfGeo = new THREE.CircleGeometry(LAKE_RADIUS * 1.35, 44);
    surfGeo.rotateX(Math.PI / 2);
    this.surfaceMat = new THREE.MeshBasicMaterial({
      color: 0x8ea882,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    });
    const surf = new THREE.Mesh(surfGeo, this.surfaceMat);
    surf.position.y = WATER_TOP_Y;
    this.scene.add(surf);

    const rayGeo = new THREE.ConeGeometry(8.5, WATER_TOP_Y + 6, 12, 1, true);
    const coords = [[0, 0], [26, -24], [-26, -22], [30, 26], [-28, 28], [46, -4]];
    coords.forEach(([rx, rz], i) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x9ef5ff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const ray = new THREE.Mesh(rayGeo, mat);
      ray.position.set(rx, WATER_TOP_Y * 0.5, rz);
      ray.rotation.z = -0.14;
      this.scene.add(ray);
      this.rays.push({ mesh: ray, phase: i * 1.4 });
    });
  }

  _buildGrowingFlora() {
    // 最初はスケール0（見えない）で、LTIが上がるとニョキニョキ生えてくる水草＆サンゴ！
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x35a876, roughness: 0.65, side: THREE.DoubleSide });
    for (let i = 0; i < 85; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 8 + Math.random() * (LAKE_RADIUS - 14);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getFloorY(x, z);
      const h = 3.2 + Math.random() * 6.5;

      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.75, h, 1, 4), kelpMat);
      blade.position.set(x, y, z);
      blade.rotation.y = Math.random() * Math.PI;
      blade.scale.set(0.001, 0.001, 0.001);
      this.scene.add(blade);
      this.kelpNodes.push({
        mesh: blade,
        baseY: y,
        h,
        threshold: 0.14 + (i / 85) * 0.48,
        phase: Math.random() * Math.PI * 2
      });
    }

    const coralPalette = [0xff7b93, 0xffa66b, 0x5ce1e6, 0xc77dff, 0xffd166];
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * (LAKE_RADIUS - 18);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getFloorY(x, z);
      const col = coralPalette[i % coralPalette.length];

      const g = new THREE.Group();
      g.position.set(x, y, z);
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18, roughness: 0.6 });
      for (let b = 0; b < 3; b++) {
        const ch = 1.4 + Math.random() * 2.2;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, ch, 7), mat);
        cyl.position.set((Math.random() - 0.5) * 0.9, ch * 0.45, (Math.random() - 0.5) * 0.9);
        cyl.rotation.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4);
        g.add(cyl);
      }
      g.scale.setScalar(0.001);
      this.scene.add(g);
      this.coralNodes.push({ group: g, threshold: 0.42 + (i / 36) * 0.45 });
    }
  }

  _buildParticles() {
    const count = 580;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * LAKE_RADIUS * 2;
      positions[i * 3 + 1] = Math.random() * WATER_TOP_Y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * LAKE_RADIUS * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleMat = new THREE.PointsMaterial({
      color: 0xaab08a,
      size: 0.34,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.particles = new THREE.Points(geo, this.particleMat);
    this.scene.add(this.particles);
  }

  _spawnInitialResources() {
    const counts = { plastic: 28, mineral: 26, seed: 18, crystal: 16, core: 10 };
    for (const [type, num] of Object.entries(counts)) {
      for (let i = 0; i < num; i++) {
        this.spawnResource(type);
      }
    }
  }

  spawnResource(type) {
    const def = RESOURCE_DEFS[type];
    const minR = type === 'core' ? 32 : type === 'crystal' ? 20 : 8;
    const maxR = LAKE_RADIUS - 10;
    const a = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getFloorY(x, z) + 0.65;

    let geo;
    if (type === 'plastic') geo = new THREE.BoxGeometry(0.75, 0.45, 0.75);
    else if (type === 'mineral') geo = new THREE.DodecahedronGeometry(0.58, 0);
    else if (type === 'seed') geo = new THREE.SphereGeometry(0.48, 10, 10);
    else if (type === 'crystal') geo = new THREE.OctahedronGeometry(0.65, 0);
    else geo = new THREE.CylinderGeometry(0.36, 0.36, 0.9, 8);

    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: type === 'crystal' || type === 'core' ? 0.55 : 0.22,
      roughness: 0.35
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.resourceNodes.push({
      type,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      baseY: y,
      phase: Math.random() * Math.PI * 2,
      collected: false,
      respawnTimer: 0
    });
  }

  addPlacedBuilding(typeId, x, y, z) {
    const def = BUILDINGS.find((b) => b.id === typeId);
    if (!def) return null;
    const mesh = createBuildingMesh(typeId, false);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    const record = { typeId, def, mesh, pos: new THREE.Vector3(x, y, z) };
    this.placedBuildings.push(record);

    if (def.spawnsFriend) {
      this.spawnWildAxolotl(x + 2.5, y + 3.0, z + 2.5);
    }
    return record;
  }

  spawnWildAxolotl(x, y, z) {
    const morphs = ['leucistic', 'golden', 'marble', 'black'];
    const morph = morphs[this.wildAxolotls.length % morphs.length];
    const axo = new Axolotl3D(morph, { scale: 0.85 });
    const home = new THREE.Vector3(x, y, z);
    axo.group.position.copy(home);
    this.scene.add(axo.group);
    this.wildAxolotls.push({
      axo,
      home,
      angle: Math.random() * Math.PI * 2,
      radius: 4.5 + Math.random() * 5.5,
      speed: 0.55 + Math.random() * 0.4
    });
  }

  // progress: 0.0 (汚染) 〜 1.0 (完全テラフォーミング)
  update(dt, progress) {
    this.time += dt;
    const p = Math.max(0, Math.min(1, progress));

    // 1. 水の色・フォグ・湖底色をリアルタイム補間
    const bg = new THREE.Color();
    if (p < 0.5) bg.copy(this.colDirtyBg).lerp(this.colMidBg, p * 2);
    else bg.copy(this.colMidBg).lerp(this.colPureBg, (p - 0.5) * 2);

    this.scene.background.copy(bg);
    this.scene.fog.color.copy(bg);
    this.scene.fog.density = 0.029 - p * 0.0165; // 視界がどんどんクリアに！

    this.floorMat.color.setRGB(
      0.27 - p * 0.09,
      0.27 + p * 0.16,
      0.2 + p * 0.28
    );
    this.surfaceMat.color.setRGB(0.55 - p * 0.1, 0.66 + p * 0.28, 0.5 + p * 0.5);
    this.particleMat.color.setRGB(0.67 + p * 0.2, 0.69 + p * 0.28, 0.54 + p * 0.46);

    // 2. 光の柱（LTI上昇で明るく差し込む）
    for (const r of this.rays) {
      const targetOp = Math.max(0, (p - 0.08) * 0.09) + Math.sin(this.time + r.phase) * 0.012;
      r.mesh.material.opacity = Math.max(0, targetOp);
    }

    // 3. 水草・サンゴのリアルタイム成長！
    for (const k of this.kelpNodes) {
      const growth = Math.max(0, Math.min(1, (p - k.threshold) * 5.5));
      const s = Math.max(0.001, growth);
      k.mesh.scale.set(s, s, s);
      k.mesh.position.y = k.baseY + (k.h * 0.46) * s;
      k.mesh.rotation.z = Math.sin(this.time * 1.4 + k.phase) * 0.15;
    }

    for (const c of this.coralNodes) {
      const growth = Math.max(0, Math.min(1, (p - c.threshold) * 4.5));
      c.group.scale.setScalar(Math.max(0.001, growth));
    }

    // 4. LTI が高くなると野生の仲間ウーパーも自然に戻ってくる！
    const targetWild = p >= 1.0 ? 8 : p >= 0.7 ? 4 : p >= 0.45 ? 2 : 0;
    while (this.wildAxolotls.length < targetWild) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 24;
      this.spawnWildAxolotl(Math.cos(a) * r, 4.5 + Math.random() * 5, Math.sin(a) * r);
    }

    for (const w of this.wildAxolotls) {
      w.angle += dt * w.speed;
      const nx = w.home.x + Math.cos(w.angle) * w.radius;
      const nz = w.home.z + Math.sin(w.angle) * w.radius;
      const ny = w.home.y + Math.sin(this.time * 1.6 + w.angle) * 0.8;
      const dx = nx - w.axo.group.position.x;
      const dz = nz - w.axo.group.position.z;
      w.axo.group.position.set(nx, ny, nz);
      w.axo.group.rotation.y = Math.atan2(-dx, -dz);
      w.axo.update(dt, 4.5);
    }

    // 5. 拠点リング＆建築物アニメーション
    this.baseRing.rotation.z = this.time * 0.55;
    for (const b of this.placedBuildings) {
      const parts = b.mesh.userData.animParts || [];
      for (const ap of parts) {
        ap.obj.rotation[ap.axis] += dt * ap.speed;
      }
    }

    // 6. 資源ノードのゆらぎ＆リスポーン
    for (const rn of this.resourceNodes) {
      if (rn.collected) {
        rn.respawnTimer -= dt;
        if (rn.respawnTimer <= 0) {
          rn.collected = false;
          rn.mesh.visible = true;
        }
        continue;
      }
      rn.mesh.rotation.y += dt * 1.1;
      rn.mesh.position.y = rn.baseY + Math.sin(this.time * 2.1 + rn.phase) * 0.18;
    }

    // 7. 浮遊パーティクル上昇
    const pos = this.particles.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * 0.55;
      if (y > WATER_TOP_Y) y = 0.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
}
