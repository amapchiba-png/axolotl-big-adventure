import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js';

export const PLANET_RADIUS = 110;

// 中央に宇宙ポッドの高台、周囲に湖になるクレーター盆地、外周に陸の丘がある3D地形
export function getTerrainY(x, z) {
  const dist = Math.hypot(x, z);

  // 中央の高台（着陸ポッドの島: 常に陸地）
  const centerIsland = Math.exp(-(dist * dist) / 220) * 5.2;

  // 周囲のクレーター盆地（半径22〜58あたりが低くなっており、水位上昇で湖になる！）
  const basinRing = Math.exp(-Math.pow((dist - 38) / 18, 2)) * -5.4;

  // 外周の丘・山脈（陸地）
  const outerHills = Math.max(0, (dist - 58) * 0.19);

  // 自然な起伏
  const noise =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 1.9 +
    Math.sin(x * 0.14 + z * 0.12) * 0.7;

  return -0.6 + centerIsland + basinRing + outerHills + noise;
}

export const RESOURCE_DEFS = {
  ice: { name: '氷塊（水の素）', icon: '❄️', color: 0x9ef7ff },
  titanium: { name: 'チタン', icon: '⚙️', color: 0xb0c4d0 },
  cobalt: { name: '酸素鉱', icon: '🫧', color: 0x4da6ff },
  silicon: { name: 'シリコン', icon: '🧲', color: 0x7c8a96 },
  seed: { name: '胞子カプセル', icon: '🌱', color: 0x6ee7a8 },
  iridium: { name: 'イリジウム熱核', icon: '💎', color: 0xff6b6b }
};

export const BUILDINGS = [
  {
    id: 'wind',
    key: '1',
    name: '風力タービン',
    icon: '🌀',
    unlockTi: 0,
    power: 10,
    rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { titanium: 2 },
    desc: '電力 +10 kW'
  },
  {
    id: 'heater',
    key: '2',
    name: '氷融解ヒーター',
    icon: '🔥',
    unlockTi: 0,
    power: -3,
    rates: { heat: 2.8, oxygen: 0, water: 0.8, biomass: 0 },
    cost: { titanium: 2, silicon: 1, ice: 1 },
    desc: '熱量 +2.8/s・氷を溶かす'
  },
  {
    id: 'o2gen',
    key: '3',
    name: '大気酸素機',
    icon: '🫧',
    unlockTi: 0,
    power: -4,
    rates: { heat: 0.4, oxygen: 3.2, water: 0, biomass: 0 },
    cost: { cobalt: 2, titanium: 1, ice: 1 },
    o2Refill: true,
    desc: '酸素 +3.2/s (O2回復)'
  },
  {
    id: 'condenser',
    key: '4',
    name: '大気凝縮機',
    icon: '💧',
    unlockTi: 90,
    power: -6,
    rates: { heat: 0.8, oxygen: 0.8, water: 4.5, biomass: 0.4 },
    cost: { ice: 3, titanium: 2, silicon: 1 },
    desc: '水量 +4.5/s（湖を作る！）'
  },
  {
    id: 'solar',
    key: '5',
    name: 'ソーラーパネル',
    icon: '☀️',
    unlockTi: 220,
    power: 26,
    rates: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
    cost: { silicon: 2, titanium: 2, cobalt: 1 },
    desc: '電力 +26 kW'
  },
  {
    id: 'biosphere',
    key: '6',
    name: '水草ドーム',
    icon: '🌿',
    unlockTi: 460,
    power: -9,
    rates: { heat: 1.0, oxygen: 3.5, water: 2.0, biomass: 7.0 },
    cost: { seed: 2, ice: 2, titanium: 2, silicon: 1 },
    o2Refill: true,
    desc: '生態系 +7.0/s (緑と水草)'
  },
  {
    id: 'colony',
    key: '7',
    name: 'ウーパー移住基地',
    icon: '🏡',
    unlockTi: 950,
    power: -14,
    rates: { heat: 4.0, oxygen: 6.5, water: 6.5, biomass: 14.0 },
    cost: { titanium: 3, ice: 3, seed: 2, iridium: 2 },
    o2Refill: true,
    spawnsFriend: true,
    desc: '全指標UP・仲間が移住！'
  }
];

export function createBuildingMesh(typeId, isGhost = false) {
  const g = new THREE.Group();
  const animParts = [];
  const mkMat = (hex, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.45,
      metalness: 0.22,
      transparent: isGhost || !!extra.transparent,
      opacity: isGhost ? 0.46 : extra.opacity ?? 1.0,
      ...extra
    });

  if (typeId === 'wind') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 4.2, 8), mkMat(0xd0dde6));
    pole.position.y = 2.1;
    g.add(pole);
    const rotor = new THREE.Group();
    rotor.position.set(0, 4.1, 0.3);
    rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mkMat(0xffd166)));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 0.08), mkMat(0xe8f6ff));
      blade.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0);
      blade.rotation.z = a - Math.PI / 2;
      rotor.add(blade);
    }
    g.add(rotor);
    animParts.push({ obj: rotor, axis: 'z', speed: 4.5 });
  } else if (typeId === 'heater') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 2.2, 10), mkMat(0x4b5863));
    base.position.y = 1.1;
    g.add(base);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 1.7, 12),
      mkMat(0xff7b3a, { emissive: 0xff4500, emissiveIntensity: 0.9 })
    );
    core.position.y = 1.45;
    g.add(core);
    animParts.push({ obj: core, axis: 'y', speed: 1.8 });
  } else if (typeId === 'o2gen') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 2.1, 12), mkMat(0x3a86b7));
    body.position.y = 1.05;
    g.add(body);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.12, 8, 20),
      mkMat(0x9ef7ff, { emissive: 0x4ecdc4, emissiveIntensity: 0.75 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.15;
    g.add(ring);
    animParts.push({ obj: ring, axis: 'z', speed: 2.0 });
  } else if (typeId === 'condenser') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 3.0, 8), mkMat(0x2d7da3));
    tower.position.y = 1.5;
    g.add(tower);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.72, 0),
      mkMat(0x7ef2ff, { emissive: 0x2ec4e6, emissiveIntensity: 0.85 })
    );
    orb.position.y = 3.4;
    g.add(orb);
    animParts.push({ obj: orb, axis: 'y', speed: 2.4 });
  } else if (typeId === 'solar') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 2.0, 8), mkMat(0x7c8d99));
    stand.position.y = 1.0;
    g.add(stand);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.12, 2.1),
      mkMat(0x1b4f8c, { emissive: 0x1668b3, emissiveIntensity: 0.45 })
    );
    panel.position.y = 2.15;
    panel.rotation.x = 0.35;
    g.add(panel);
  } else if (typeId === 'biosphere') {
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.45, 18), mkMat(0x4b6a75));
    floor.position.y = 0.22;
    g.add(floor);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mkMat(0xa8f9ff, { transparent: true, opacity: isGhost ? 0.32 : 0.42, emissive: 0x2ec4e6, emissiveIntensity: 0.2 })
    );
    dome.position.y = 0.4;
    g.add(dome);
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 8), mkMat(0x52c482));
    tree.position.y = 1.45;
    g.add(tree);
  } else if (typeId === 'colony') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.6, 0.65, 20), mkMat(0xdce6ed));
    base.position.y = 0.32;
    g.add(base);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mkMat(0x9ef7ff, { transparent: true, opacity: isGhost ? 0.35 : 0.45, emissive: 0x5ce1e6, emissiveIntensity: 0.28 })
    );
    dome.position.y = 0.6;
    g.add(dome);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 10),
      mkMat(0xffd166, { emissive: 0xffb703, emissiveIntensity: 0.9 })
    );
    beacon.position.y = 4.1;
    g.add(beacon);
  }

  g.userData.animParts = animParts;
  return g;
}

export class PlanetWorld3D {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;

    // 湖の水位（最初は -6.5 で完全に干上がっている → 水量が増えると +1.35 まで上昇して湖が誕生！）
    this.waterLevel = -6.5;

    this.podPos = new THREE.Vector3(0, getTerrainY(0, 0), 0);
    this.resourceNodes = [];
    this.placedBuildings = [];
    this.landTrees = [];
    this.waterKelp = [];
    this.wildAxolotls = [];

    this.skyRed = new THREE.Color(0x7c412d);
    this.skyWarm = new THREE.Color(0x4d7ea8);
    this.skyBlue = new THREE.Color(0x52b6e8);
    this.underwaterCol = new THREE.Color(0x0b4c63);

    this.terrainRed = new THREE.Color(0x944f38);
    this.terrainGreen = new THREE.Color(0x4b7d54);

    this._buildTerrain();
    this._buildWaterPlane();
    this._buildLandingPod();
    this._buildGrowingNature();
    this._buildRainParticles();
    this._spawnInitialResources();
  }

  _buildTerrain() {
    const size = PLANET_RADIUS * 2.4;
    const geo = new THREE.PlaneGeometry(size, size, 108, 108);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, getTerrainY(pos.getX(i), pos.getZ(i)));
    }
    geo.computeVertexNormals();

    this.terrainMat = new THREE.MeshStandardMaterial({
      color: this.terrainRed.clone(),
      roughness: 0.94,
      metalness: 0.04
    });
    this.terrainMesh = new THREE.Mesh(geo, this.terrainMat);
    this.scene.add(this.terrainMesh);

    // 惑星の岩場
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    this.rockMat = new THREE.MeshStandardMaterial({ color: 0x6b3f30, roughness: 0.92 });
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * (PLANET_RADIUS - 18);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      const s = 1.3 + Math.random() * 4.2;
      const rock = new THREE.Mesh(rockGeo, this.rockMat);
      rock.position.set(x, y + s * 0.35, z);
      rock.scale.set(s * 1.15, s * 0.72, s);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      this.scene.add(rock);
    }
  }

  _buildWaterPlane() {
    // テラフォーミングで水位が上昇して湖になる3D水面！
    const geo = new THREE.CircleGeometry(PLANET_RADIUS * 1.1, 64);
    geo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x2ec4e6,
      emissive: 0x0b4c63,
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.15,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide
    });
    this.waterMesh = new THREE.Mesh(geo, this.waterMat);
    this.waterMesh.position.y = this.waterLevel;
    this.scene.add(this.waterMesh);
  }

  _buildLandingPod() {
    // 地球から脱出してきたウーパー宇宙ポッド（中央の高台：O2回復＆初期電力+12kW）
    const g = new THREE.Group();
    const y = getTerrainY(0, 0);
    g.position.set(0, y, -4.5);

    const hull = new THREE.Mesh(
      new THREE.CapsuleGeometry(2.1, 2.8, 12, 18),
      new THREE.MeshStandardMaterial({ color: 0xe6eff5, roughness: 0.35, metalness: 0.3 })
    );
    hull.rotation.z = Math.PI / 2;
    hull.position.y = 2.0;
    g.add(hull);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.15, 0.7, 18),
      new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.4 })
    );
    stripe.rotation.z = Math.PI / 2;
    stripe.position.y = 2.0;
    g.add(stripe);

    const windowMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0x7ef2ff, emissive: 0x2ec4e6, emissiveIntensity: 0.65 })
    );
    windowMesh.position.set(0, 2.2, 1.55);
    g.add(windowMesh);

    const beacon = new THREE.PointLight(0x7ef2c9, 3.2, 24);
    beacon.position.set(0, 4.5, 0);
    g.add(beacon);

    this.scene.add(g);
    this.podPos.set(0, y + 1.5, -4.5);
  }

  _buildGrowingNature() {
    // 陸地の木・苔（y > 1.6 の高台に育つ）
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3ea868, roughness: 0.7 });
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * (PLANET_RADIUS - 16);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      if (y < 1.5) continue;

      const tree = new THREE.Group();
      tree.position.set(x, y, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.8, 6), trunkMat);
      trunk.position.y = 0.9;
      tree.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 7), leafMat);
      crown.position.y = 2.9;
      tree.add(crown);
      tree.scale.setScalar(0.001);
      this.scene.add(tree);
      this.landTrees.push({ group: tree, threshold: 0.55 + Math.random() * 0.35 });
    }

    // 湖底の水草（y < 0.8 の盆地に育つ）
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x2ea67a, roughness: 0.65, side: THREE.DoubleSide });
    for (let i = 0; i < 75; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 16 + Math.random() * 44;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = getTerrainY(x, z);
      if (y > 0.6) continue;

      const h = 2.4 + Math.random() * 3.6;
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.65, h, 1, 4), kelpMat);
      blade.position.set(x, y, z);
      blade.rotation.y = Math.random() * Math.PI;
      blade.scale.setScalar(0.001);
      this.scene.add(blade);
      this.waterKelp.push({ mesh: blade, baseY: y, h, threshold: 0.52 + Math.random() * 0.35, phase: Math.random() * 6 });
    }
  }

  _buildRainParticles() {
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 1] = Math.random() * 36;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.PointsMaterial({
      color: 0xb8f4ff,
      size: 0.28,
      transparent: true,
      opacity: 0.0
    });
    this.rainPoints = new THREE.Points(geo, this.rainMat);
    this.scene.add(this.rainPoints);
  }

  _spawnInitialResources() {
    const counts = { ice: 34, titanium: 32, cobalt: 26, silicon: 22, seed: 18, iridium: 14 };
    for (const [type, num] of Object.entries(counts)) {
      for (let i = 0; i < num; i++) this.spawnResource(type);
    }
  }

  spawnResource(type) {
    const def = RESOURCE_DEFS[type];
    const minR = type === 'iridium' ? 38 : type === 'seed' ? 18 : 9;
    const maxR = PLANET_RADIUS - 12;
    const a = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getTerrainY(x, z) + 0.55;

    let geo;
    if (type === 'ice') geo = new THREE.OctahedronGeometry(0.65, 0);
    else if (type === 'titanium') geo = new THREE.BoxGeometry(0.75, 0.55, 0.75);
    else if (type === 'cobalt') geo = new THREE.DodecahedronGeometry(0.58, 0);
    else if (type === 'silicon') geo = new THREE.TetrahedronGeometry(0.65, 0);
    else if (type === 'seed') geo = new THREE.SphereGeometry(0.48, 10, 10);
    else geo = new THREE.OctahedronGeometry(0.7, 0);

    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: type === 'ice' || type === 'iridium' || type === 'cobalt' ? 0.48 : 0.2,
      roughness: 0.32
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.resourceNodes.push({
      type,
      mesh,
      pos: new THREE.Vector3(x, y, z),
      baseY: y,
      phase: Math.random() * 6,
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

    const rec = { typeId, def, mesh, pos: new THREE.Vector3(x, y, z) };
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
      axo,
      home,
      angle: Math.random() * Math.PI * 2,
      radius: 4.0 + Math.random() * 5.0,
      speed: 0.55 + Math.random() * 0.35
    });
  }

  // progress: 0..1 (Ti / 2600), waterMetric: 水量指標, isPlayerUnderwater: プレイヤーが水中にいるか
  update(dt, progress, waterMetric, isPlayerUnderwater) {
    this.time += dt;
    const p = Math.max(0, Math.min(1, progress));

    // 1. 水位（湖の誕生！水量とTiに応じて -6.5 → +1.35 へ上昇）
    const waterRatio = Math.min(1, (waterMetric / 550) * 0.7 + Math.max(0, (p - 0.16) / 0.65) * 0.3);
    this.waterLevel = -6.5 + waterRatio * 7.85;
    this.waterMesh.position.y = this.waterLevel;
    this.waterMesh.visible = this.waterLevel > -6.1;

    // 2. 空とフォグ（赤茶の異星 → 青空 ／ 水中に入ると自動で水中ブルーフォグ！）
    if (isPlayerUnderwater) {
      this.scene.background.copy(this.underwaterCol);
      this.scene.fog.color.copy(this.underwaterCol);
      this.scene.fog.density = 0.028;
    } else {
      const sky = new THREE.Color();
      if (p < 0.35) sky.copy(this.skyRed).lerp(this.skyWarm, p / 0.35);
      else sky.copy(this.skyWarm).lerp(this.skyBlue, (p - 0.35) / 0.65);
      this.scene.background.copy(sky);
      this.scene.fog.color.copy(sky);
      this.scene.fog.density = 0.011 - p * 0.0045;
    }

    // 3. 大地の緑化（赤茶の岩肌 → 苔と緑の大地）
    const greenT = Math.max(0, Math.min(1, (p - 0.38) / 0.55));
    this.terrainMat.color.copy(this.terrainRed).lerp(this.terrainGreen, greenT);
    this.rockMat.color.setRGB(0.42 - greenT * 0.14, 0.25 + greenT * 0.15, 0.19 + greenT * 0.14);

    // 4. 恵みの雨（Stage 2〜3 あたりで雨が降る！）
    const rainOn = p > 0.22 && p < 0.88 && !isPlayerUnderwater;
    this.rainMat.opacity = rainOn ? 0.45 : 0.0;
    if (rainOn) {
      const rPos = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        let ry = rPos.getY(i) - dt * 24;
        if (ry < this.waterLevel) ry = 34;
        rPos.setY(i, ry);
      }
      rPos.needsUpdate = true;
    }

    // 5. 陸の木々＆湖底の水草の成長
    for (const t of this.landTrees) {
      const s = Math.max(0.001, Math.min(1, (p - t.threshold) * 5.0));
      t.group.scale.setScalar(s);
    }
    for (const k of this.waterKelp) {
      const s = Math.max(0.001, Math.min(1, (p - k.threshold) * 5.0));
      k.mesh.scale.set(s, s, s);
      k.mesh.position.y = k.baseY + (k.h * 0.46) * s;
      k.mesh.rotation.z = Math.sin(this.time * 1.5 + k.phase) * 0.14;
    }

    // 6. 移住してくる仲間ウーパー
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

    // 7. 建築物アニメーション＆資源ノード
    for (const b of this.placedBuildings) {
      for (const ap of b.mesh.userData.animParts || []) {
        ap.obj.rotation[ap.axis] += dt * ap.speed;
      }
    }
    for (const rn of this.resourceNodes) {
      if (rn.collected) {
        rn.respawnTimer -= dt;
        if (rn.respawnTimer <= 0) {
          rn.collected = false;
          rn.mesh.visible = true;
        }
        continue;
      }
      rn.mesh.rotation.y += dt * 1.0;
      rn.mesh.position.y = rn.baseY + Math.sin(this.time * 2.0 + rn.phase) * 0.14;
    }
  }
}
