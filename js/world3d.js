import * as THREE from 'three';
import { Axolotl3D } from './axolotl3d.js';

export const WORLD_RADIUS = 92;
export const WATER_SURFACE_Y = 26;

// 穏やかな起伏のある海底地形高さ
export function getTerrainHeight(x, z) {
  const dist = Math.hypot(x, z);
  const bowl = Math.max(0, (dist - 62) * 0.16);
  const dunes =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 1.9 +
    Math.sin(x * 0.14 + z * 0.11) * 0.7;
  // 中央の癒やしの泉付近は平坦に
  const centerFlat = Math.min(1, Math.max(0, (dist - 8) / 14));
  return -2.5 + dunes * centerFlat + bowl;
}

export function getAreaName(x, z) {
  const dist = Math.hypot(x, z);
  if (dist < 18) return 'はじまりの湧き水（保護区）';
  if (x >= 0 && z < 0) return 'チナンパの水草運河（プラごみ汚染）';
  if (x < 0 && z < 0) return '古の石門（外来種エリア）';
  if (x >= 0 && z >= 0) return '冷たい湧き水の洞窟（水温上昇）';
  return 'ヘドロの澱み（汚染源）';
}

export class World3D {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;

    this.seaweeds = [];
    this.rays = [];
    this.crystals = [];
    this.chests = [];
    this.bossBarrier = null;

    this.fountainPos = new THREE.Vector3(0, getTerrainHeight(0, 0) + 1.5, 0);
    this.npcPos = new THREE.Vector3(5.2, getTerrainHeight(5.2, -4.5) + 2.2, -4.5);
    this.bossPos = new THREE.Vector3(-48, getTerrainHeight(-48, 46) + 7.5, 46);
    this.storyNpcs = [];

    this._buildTerrain();
    this._buildWaterSurfaceAndRays();
    this._buildHealingFountainAndNPC();
    this._buildStoryNpcs();
    this._buildDecorations();
    this._buildAquaCrystals();
    this._buildChests();
    this._buildBossAltar();
    this._buildAmbientParticles();
  }

  _buildTerrain() {
    const size = WORLD_RADIUS * 2.4;
    const geo = new THREE.PlaneGeometry(size, size, 96, 96);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const cShallow = new THREE.Color(0x2d6d78);
    const cMid = new THREE.Color(0x1b4656);
    const cAbyss = new THREE.Color(0x13243b);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      let col = cMid.clone();
      if (Math.hypot(x, z) < 22) {
        col.lerp(cShallow, 0.7);
      } else if (x < -12 && z > 12) {
        col.lerp(cAbyss, 0.75);
      } else {
        col.lerp(cShallow, Math.max(0, (y + 3) * 0.08));
      }
      colors.push(col.r, col.g, col.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04
    });
    const floor = new THREE.Mesh(geo, mat);
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  _createRayTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(190, 250, 255, 0.0)');
    grad.addColorStop(0.12, 'rgba(190, 250, 255, 0.65)');
    grad.addColorStop(0.55, 'rgba(130, 235, 250, 0.25)');
    grad.addColorStop(1.0, 'rgba(110, 220, 240, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  _buildWaterSurfaceAndRays() {
    // 頭上にきらめく水面
    const surfGeo = new THREE.CircleGeometry(WORLD_RADIUS * 1.4, 48);
    surfGeo.rotateX(Math.PI / 2);
    const surfMat = new THREE.MeshBasicMaterial({
      color: 0x7ef2ff,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    });
    const surface = new THREE.Mesh(surfGeo, surfMat);
    surface.position.y = WATER_SURFACE_Y;
    this.scene.add(surface);

    // 差し込む光の柱（上下に柔らかくフェードする水中ゴッドレイ）
    const rayTex = this._createRayTexture();
    const rayGeo = new THREE.CylinderGeometry(2.6, 8.2, WATER_SURFACE_Y + 2, 16, 1, true);
    const rayMatBase = new THREE.MeshBasicMaterial({
      map: rayTex,
      color: 0xb8f8ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const rayPositions = [
      [0, -4], [28, -28], [-28, -25], [34, 24], [-18, 12], [12, -45], [52, -10]
    ];
    rayPositions.forEach(([rx, rz], i) => {
      const ray = new THREE.Mesh(rayGeo, rayMatBase.clone());
      ray.position.set(rx, WATER_SURFACE_Y * 0.54, rz);
      ray.rotation.z = -0.14;
      ray.rotation.x = 0.06;
      this.scene.add(ray);
      this.rays.push({ mesh: ray, phase: i * 1.3 });
    });
  }

  _buildHealingFountainAndNPC() {
    // 中央の癒やしの泉（光るリング）
    const ringGeo = new THREE.TorusGeometry(4.4, 0.22, 12, 40);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x7ef2c9,
      emissive: 0x45d9b5,
      emissiveIntensity: 0.85,
      roughness: 0.2
    });
    this.fountainRing = new THREE.Mesh(ringGeo, ringMat);
    this.fountainRing.rotation.x = Math.PI / 2;
    this.fountainRing.position.set(0, getTerrainHeight(0, 0) + 0.35, 0);
    this.scene.add(this.fountainRing);

    const fLight = new THREE.PointLight(0x7ef2c9, 3.2, 24);
    fLight.position.set(0, getTerrainHeight(0, 0) + 3.0, 0);
    this.scene.add(fLight);

    // 長老ウーパー（NPC）
    this.elder = new Axolotl3D('golden', { isElder: true, scale: 1.2 });
    this.elder.group.position.copy(this.npcPos);
    this.elder.group.rotation.y = Math.PI * 0.22;
    this.scene.add(this.elder.group);
  }

  _buildStoryNpcs() {
    const npcDefs = [
      {
        id: 'mio',
        name: '水草守ミオ',
        sceneKey: 'npc_mio',
        morph: 'leucistic',
        x: 24,
        z: -24,
        markerColor: 0x7ef2c9,
        rewardType: 'heal',
        rewardText: '🌿 ミオのチナンパ水草の恵みでHP・MPが全回復した！'
      },
      {
        id: 'nox',
        name: '記録官ノクス',
        sceneKey: 'npc_nox',
        morph: 'black',
        x: -28,
        z: -26,
        markerColor: 0x7ef2ff,
        rewardType: 'pearls',
        rewardAmount: 40,
        rewardText: '📜 ノクスから運河の真珠を40個もらった！'
      },
      {
        id: 'sora',
        name: '泉守ソラ',
        sceneKey: 'npc_sora',
        morph: 'golden',
        x: 26,
        z: 28,
        markerColor: 0xffd166,
        rewardType: 'atk',
        rewardAmount: 4,
        rewardText: '💧 ソラの涼風のお守りで浄化力（攻撃力）が +4 アップ！'
      }
    ];

    for (const def of npcDefs) {
      const y = getTerrainHeight(def.x, def.z) + 2.4;
      const model = new Axolotl3D(def.morph, { scale: 0.96 });
      model.group.position.set(def.x, y, def.z);
      model.group.rotation.y = Math.atan2(-def.x, -def.z);
      this.scene.add(model.group);

      // 頭上の会話マーカーリング
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: def.markerColor })
      );
      marker.position.set(def.x, y + 1.85, def.z);
      this.scene.add(marker);

      const light = new THREE.PointLight(def.markerColor, 2.2, 14);
      light.position.set(def.x, y + 1.2, def.z);
      this.scene.add(light);

      this.storyNpcs.push({
        ...def,
        pos: new THREE.Vector3(def.x, y, def.z),
        baseY: y,
        model,
        marker,
        talked: false
      });
    }
  }

  _buildDecorations() {
    // 1. 岩（全体）
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x264653, roughness: 0.9 });
    for (let i = 0; i < 55; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 14 + Math.random() * (WORLD_RADIUS - 18);
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const y = getTerrainHeight(x, z);
      const s = 1.4 + Math.random() * 3.8;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(x, y + s * 0.35, z);
      rock.scale.set(s * (0.9 + Math.random() * 0.5), s * 0.68, s * (0.9 + Math.random() * 0.5));
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      this.scene.add(rock);
    }

    // 2. サンゴ礁（北東エリア中心にカラフルなサンゴ）
    const coralColors = [0xff7b93, 0xffa66b, 0xc77dff, 0x5ce1e6, 0xffd166];
    for (let i = 0; i < 38; i++) {
      const inGarden = i < 24;
      const x = inGarden ? 12 + Math.random() * 58 : (Math.random() - 0.5) * 120;
      const z = inGarden ? -12 - Math.random() * 58 : (Math.random() - 0.5) * 120;
      if (Math.hypot(x, z) < 12) continue;

      const y = getTerrainHeight(x, z);
      const col = coralColors[i % coralColors.length];
      const coralGroup = new THREE.Group();
      coralGroup.position.set(x, y, z);

      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.16,
        roughness: 0.65
      });
      const branches = 3 + (i % 3);
      for (let b = 0; b < branches; b++) {
        const h = 1.6 + Math.random() * 2.8;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, h, 8), mat);
        cyl.position.set((Math.random() - 0.5) * 1.1, h * 0.45, (Math.random() - 0.5) * 1.1);
        cyl.rotation.set((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.45);
        coralGroup.add(cyl);
      }
      this.scene.add(coralGroup);
    }

    // 3. 古代の沈没遺跡（北西エリア：苔むした石柱＆アーチ）
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x58727c, roughness: 0.85 });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0x6ef7ff });
    const ruinCoords = [
      [-28, -22], [-38, -28], [-24, -38], [-44, -42], [-52, -26], [-34, -50], [-48, -18]
    ];
    ruinCoords.forEach(([rx, rz], i) => {
      const y = getTerrainHeight(rx, rz);
      const h = 8 + (i % 3) * 4;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, h, 10), pillarMat);
      pillar.position.set(rx, y + h * 0.46, rz);
      pillar.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
      this.scene.add(pillar);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.09, 8, 20), runeMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(rx, y + h * 0.55, rz);
      this.scene.add(ring);
    });

    // 4. 光るクリスタル洞窟の巨大結晶群（南東エリア）
    const crysMat = new THREE.MeshStandardMaterial({
      color: 0x7ef2ff,
      emissive: 0x2ec4e6,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86
    });
    for (let i = 0; i < 20; i++) {
      const x = 18 + Math.random() * 52;
      const z = 16 + Math.random() * 50;
      const y = getTerrainHeight(x, z);
      const h = 3.5 + Math.random() * 6.5;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9 + Math.random() * 0.8, h, 6), crysMat);
      spire.position.set(x, y + h * 0.42, z);
      spire.rotation.set((Math.random() - 0.5) * 0.35, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
      this.scene.add(spire);
    }

    // 5. ゆらゆら揺れる海藻・水草
    const kelpMat = new THREE.MeshStandardMaterial({
      color: 0x2d8a68,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 65; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 10 + Math.random() * (WORLD_RADIUS - 14);
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const y = getTerrainHeight(x, z);
      const h = 4 + Math.random() * 7.5;

      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.75, h, 1, 6), kelpMat);
      blade.position.set(x, y + h * 0.46, z);
      blade.rotation.y = Math.random() * Math.PI;
      this.scene.add(blade);
      this.seaweeds.push({ mesh: blade, phase: Math.random() * Math.PI * 2, baseRotY: blade.rotation.y });
    }
  }

  _buildAquaCrystals() {
    // クエスト目標の「自然再生の水晶」3つ
    const locs = [
      { name: '浄化の水晶', x: 46, z: -42, color: 0x5ce1e6 },
      { name: '共生の水晶', x: -46, z: -42, color: 0x7ef2c9 },
      { name: '湧き水の水晶', x: 48, z: 42, color: 0x9b8cff }
    ];

    locs.forEach((loc, idx) => {
      const y = getTerrainHeight(loc.x, loc.z) + 4.5;
      const group = new THREE.Group();
      group.position.set(loc.x, y, loc.z);

      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.5, 0),
        new THREE.MeshStandardMaterial({
          color: loc.color,
          emissive: loc.color,
          emissiveIntensity: 0.85,
          roughness: 0.12,
          metalness: 0.3
        })
      );
      group.add(core);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.08, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
      );
      group.add(ring);

      const light = new THREE.PointLight(loc.color, 4.0, 26);
      group.add(light);

      this.scene.add(group);
      this.crystals.push({
        id: idx,
        name: loc.name,
        pos: new THREE.Vector3(loc.x, y, loc.z),
        group,
        core,
        ring,
        collected: false
      });
    });
  }

  _buildChests() {
    const chestLocs = [
      { x: 24, z: -20, reward: 'pearls', amount: 35, label: '真珠 35個' },
      { x: -24, z: -26, reward: 'atk', amount: 4, label: 'サンゴのお守り (攻撃力+4)' },
      { x: 28, z: 24, reward: 'pearls', amount: 45, label: '真珠 45個' },
      { x: -58, z: -14, reward: 'hp', amount: 25, label: '深海の真珠貝 (最大HP+25)' },
      { x: 56, z: -16, reward: 'heal', amount: 100, label: '癒やしの霊水 (HP/MP全回復)' },
      { x: 16, z: 54, reward: 'atk', amount: 5, label: '蒼のヒレ飾り (攻撃力+5)' }
    ];

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.6, roughness: 0.3, emissive: 0x664400, emissiveIntensity: 0.35 });

    chestLocs.forEach((loc) => {
      const y = getTerrainHeight(loc.x, loc.z) + 0.8;
      const g = new THREE.Group();
      g.position.set(loc.x, y, loc.z);

      const box = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.25, 1.4), bodyMat);
      g.add(box);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.36, 1.52), trimMat);
      lid.position.y = 0.68;
      g.add(lid);

      this.scene.add(g);
      this.chests.push({
        ...loc,
        pos: new THREE.Vector3(loc.x, y + 0.5, loc.z),
        group: g,
        lid,
        opened: false
      });
    });
  }

  _buildBossAltar() {
    // 南西：深淵の祭壇
    const bx = this.bossPos.x;
    const bz = this.bossPos.z;
    const by = getTerrainHeight(bx, bz);

    const altarRing = new THREE.Mesh(
      new THREE.TorusGeometry(13, 0.45, 12, 48),
      new THREE.MeshStandardMaterial({
        color: 0xff5c8a,
        emissive: 0xaa1e4e,
        emissiveIntensity: 0.7
      })
    );
    altarRing.rotation.x = Math.PI / 2;
    altarRing.position.set(bx, by + 0.4, bz);
    this.scene.add(altarRing);

    // 3つの水晶が揃うまでボスを守る封印バリア
    this.bossBarrier = new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff5c8a,
        transparent: true,
        opacity: 0.16,
        wireframe: true
      })
    );
    this.bossBarrier.position.set(bx, by + 7.5, bz);
    this.scene.add(this.bossBarrier);
  }

  unlockBossBarrier() {
    if (this.bossBarrier) {
      this.scene.remove(this.bossBarrier);
      this.bossBarrier = null;
    }
  }

  _buildAmbientParticles() {
    // 浮遊プランクトン＆気泡（Instancedではなく軽量なPointsで600粒）
    const count = 650;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * WORLD_RADIUS * 2.1;
      positions[i * 3 + 1] = Math.random() * WATER_SURFACE_Y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * WORLD_RADIUS * 2.1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xc2f8ff,
      size: 0.36,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  update(dt) {
    this.time += dt;

    // 長老ウーパーのゆらぎ
    this.elder.group.position.y = this.npcPos.y + Math.sin(this.time * 1.8) * 0.35;
    this.elder.update(dt, 1.2);

    // ストーリー仲間NPCのアニメーション
    for (const npc of this.storyNpcs) {
      npc.model.group.position.y = npc.baseY + Math.sin(this.time * 2.0 + npc.x) * 0.32;
      npc.model.update(dt, 1.4);
      npc.marker.rotation.y += dt * 2.2;
      npc.marker.position.y = npc.model.group.position.y + 1.8 + Math.sin(this.time * 3.2) * 0.16;
      npc.marker.visible = !npc.talked;
    }

    // 癒やしの泉リングの回転
    this.fountainRing.rotation.z = this.time * 0.5;

    // 光の柱の揺らぎ
    for (const r of this.rays) {
      r.mesh.material.opacity = 0.13 + Math.sin(this.time * 0.9 + r.phase) * 0.05;
    }

    // 海藻の揺らぎ
    for (const s of this.seaweeds) {
      s.mesh.rotation.z = Math.sin(this.time * 1.4 + s.phase) * 0.14;
    }

    // 碧の水晶の回転＆浮遊
    for (const c of this.crystals) {
      if (c.collected) continue;
      c.core.rotation.y += dt * 1.6;
      c.ring.rotation.x += dt * 1.1;
      c.ring.rotation.y += dt * 0.9;
      c.group.position.y = c.pos.y + Math.sin(this.time * 2.2 + c.id) * 0.55;
    }

    // 封印バリア回転
    if (this.bossBarrier) {
      this.bossBarrier.rotation.y += dt * 0.35;
    }

    // 気泡＆プランクトンのゆっくり上昇
    const pos = this.particles.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * 0.65;
      if (y > WATER_SURFACE_Y) y = 0.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
}
