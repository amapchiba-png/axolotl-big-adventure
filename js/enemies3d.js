import * as THREE from 'three';
import { getTerrainHeight, WATER_SURFACE_Y } from './world3d.js';

// 環境問題がモチーフの3D水中モンスター定義
const ENEMY_TYPES = {
  jelly: {
    name: 'プラゴミ・クラゲ',
    maxHp: 38,
    atk: 9,
    exp: 18,
    pearls: 10,
    speed: 4.5,
    radius: 1.35,
    aggroRange: 20,
    color: 0xd8eef7
  },
  puffer: {
    name: '外来ティラピア',
    maxHp: 58,
    atk: 13,
    exp: 26,
    pearls: 14,
    speed: 5.8,
    radius: 1.45,
    aggroRange: 23,
    color: 0x7b4c5e
  },
  crab: {
    name: 'ヒート・スラッジ',
    maxHp: 85,
    atk: 17,
    exp: 40,
    pearls: 22,
    speed: 5.6,
    radius: 1.65,
    aggroRange: 24,
    color: 0x5c3630
  },
  boss: {
    name: 'ヘドロ・リヴァイアサン',
    maxHp: 460,
    atk: 24,
    exp: 200,
    pearls: 150,
    speed: 7.2,
    radius: 3.4,
    aggroRange: 30,
    color: 0x542b5e,
    isBoss: true
  }
};

export class Enemy3D {
  constructor(typeKey, x, y, z) {
    this.typeKey = typeKey;
    const def = ENEMY_TYPES[typeKey];
    this.name = def.name;
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.atk = def.atk;
    this.exp = def.exp;
    this.pearls = def.pearls;
    this.speed = def.speed;
    this.radius = def.radius;
    this.aggroRange = def.aggroRange;
    this.isBoss = !!def.isBoss;

    this.homePos = new THREE.Vector3(x, y, z);
    this.pos = new THREE.Vector3(x, y, z);
    this.vel = new THREE.Vector3();
    this.alive = true;
    this.respawnTimer = 0;
    this.hurtFlash = 0;
    this.attackCd = 0;
    this.shotCd = 2.4;
    this.time = Math.random() * 10;

    this.group = new THREE.Group();
    this.group.position.copy(this.pos);
    this.mainMat = null;
    this.parts = [];

    this._buildMesh(typeKey, def.color);
  }

  _buildMesh(typeKey, color) {
    this.mainMat = new THREE.MeshStandardMaterial({
      color,
      emissive: typeKey === 'crab' ? 0xff5522 : typeKey === 'boss' ? 0x8a2be2 : color,
      emissiveIntensity: typeKey === 'boss' ? 0.42 : typeKey === 'crab' ? 0.35 : 0.16,
      roughness: typeKey === 'jelly' ? 0.25 : 0.65,
      transparent: typeKey === 'jelly',
      opacity: typeKey === 'jelly' ? 0.72 : 1.0
    });

    if (typeKey === 'jelly') {
      // プラゴミ・クラゲ（漂うレジ袋＋マイクロプラスチック破片）
      const bag = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68),
        this.mainMat
      );
      bag.scale.set(1.0, 1.15, 0.85);
      this.group.add(bag);

      // レジ袋の持ち手風の耳
      const handleMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.6 });
      for (const s of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 14, Math.PI), handleMat);
        h.position.set(s * 0.45, 0.95, 0);
        this.group.add(h);
      }

      // ぶら下がるプラ破片（赤・青・黄のマイクロプラスチック）
      const microColors = [0xff595e, 0xffca3a, 0x1982c4, 0x8ac926];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.95, 0.08),
          new THREE.MeshBasicMaterial({ color: microColors[i % microColors.length], transparent: true, opacity: 0.82 })
        );
        shard.position.set(Math.cos(a) * 0.55, -0.55, Math.sin(a) * 0.55);
        this.group.add(shard);
        this.parts.push(shard);
      }
      this._addEyes(0.32, 0.25, -0.82, 0.13, 0xff4d6d);
    } else if (typeKey === 'puffer') {
      // 外来ティラピア（鋭い背びれ・尾びれを持つ侵略的な外来魚）
      const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 14), this.mainMat);
      body.scale.set(0.68, 0.95, 1.48);
      this.group.add(body);

      const finMat = new THREE.MeshStandardMaterial({ color: 0xb83b5e, roughness: 0.5, side: THREE.DoubleSide });
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 5), finMat);
      dorsal.rotation.x = -Math.PI / 2.6;
      dorsal.position.set(0, 0.95, 0.1);
      this.group.add(dorsal);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.2, 4), finMat);
      tail.rotation.x = Math.PI / 2;
      tail.scale.set(0.28, 1, 1);
      tail.position.set(0, 0, 1.9);
      this.group.add(tail);
      this.parts.push(tail);

      this._addEyes(0.48, 0.25, -1.05, 0.16, 0xffd166);
    } else if (typeKey === 'crab') {
      // ヒート・スラッジ（水温上昇・汚泥モンスター）
      const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), this.mainMat);
      mound.scale.set(1.2, 0.85, 1.1);
      this.group.add(mound);

      // 赤熱する温暖化コア結晶
      const heatCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.72, 0),
        new THREE.MeshStandardMaterial({ color: 0xff7b29, emissive: 0xff3c00, emissiveIntensity: 0.9 })
      );
      heatCore.position.y = 0.95;
      this.group.add(heatCore);
      this.parts.push(heatCore);

      this._addEyes(0.48, 0.2, -1.05, 0.17, 0xffee66);
    } else if (typeKey === 'boss') {
      // ヘドロ・リヴァイアサン（水質汚染・プラごみ・温暖化の巨大な渦）
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), this.mainMat);
      body.scale.set(1.05, 0.92, 1.32);
      this.group.add(body);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.4, 8), this.mainMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = 4.4;
      this.group.add(tail);
      this.parts.push(tail);

      // 周囲を回転する汚染デブリ＆熱リング
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.8, 0.22, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xff2a55, emissiveIntensity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2.4;
      this.group.add(ring);
      this.parts.push(ring);

      // 頭上の有毒汚染コア
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.05, 0),
        new THREE.MeshBasicMaterial({ color: 0xff9f1c })
      );
      core.position.set(0, 2.9, -2.2);
      this.group.add(core);

      const bLight = new THREE.PointLight(0xff4d79, 5.5, 34);
      bLight.position.copy(core.position);
      this.group.add(bLight);

      this._addEyes(1.2, 0.55, -2.75, 0.36, 0xffea00);
    }
  }

  _addEyes(x, y, z, r, color = 0x151920) {
    const eyeMat = new THREE.MeshBasicMaterial({ color });
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), eyeMat);
      e.position.set(s * x, y, z);
      this.group.add(e);
    }
  }

  takeDamage(amount) {
    if (!this.alive) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtFlash = 0.22;
    if (this.hp <= 0) {
      this.alive = false;
      this.group.visible = false;
      this.respawnTimer = this.isBoss ? 99999 : 22.0;
      return true;
    }
    return false;
  }

  update(dt, playerPos, bossUnlocked, onShootOrb) {
    this.time += dt;
    if (!this.alive) {
      if (!this.isBoss) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.alive = true;
          this.hp = this.maxHp;
          this.pos.copy(this.homePos);
          this.group.position.copy(this.pos);
          this.group.visible = true;
        }
      }
      return;
    }

    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.hurtFlash > 0) {
      this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      this.mainMat.emissiveIntensity = 1.15;
    } else {
      this.mainMat.emissiveIntensity = this.isBoss ? 0.42 : this.typeKey === 'crab' ? 0.35 : 0.16;
    }

    const distToPlayer = this.pos.distanceTo(playerPos);
    const canAggro = (!this.isBoss || bossUnlocked) && distToPlayer < this.aggroRange;

    if (canAggro) {
      const dir = new THREE.Vector3().subVectors(playerPos, this.pos);
      if (dir.lengthSq() > 0.01) {
        dir.normalize();
        const desiredSpd = this.isBoss && distToPlayer < 8 ? this.speed * 0.45 : this.speed;
        this.vel.lerp(dir.multiplyScalar(desiredSpd), Math.min(1, dt * 3.5));
      }

      if (this.isBoss) {
        this.shotCd -= dt;
        if (this.shotCd <= 0 && onShootOrb) {
          this.shotCd = this.hp < this.maxHp * 0.5 ? 1.85 : 2.6;
          onShootOrb(this.pos.clone(), playerPos.clone());
        }
      }
    } else {
      const orbit = new THREE.Vector3(
        this.homePos.x + Math.cos(this.time * 0.65) * 4.5,
        this.homePos.y + Math.sin(this.time * 1.1) * 1.4,
        this.homePos.z + Math.sin(this.time * 0.65) * 4.5
      );
      const dir = orbit.sub(this.pos);
      if (dir.lengthSq() > 0.05) {
        dir.normalize();
        this.vel.lerp(dir.multiplyScalar(this.speed * 0.45), Math.min(1, dt * 2.5));
      }
    }

    this.pos.addScaledVector(this.vel, dt);
    const floorY = getTerrainHeight(this.pos.x, this.pos.z) + this.radius + 0.5;
    if (this.pos.y < floorY) this.pos.y = floorY;
    if (this.pos.y > WATER_SURFACE_Y - 2.5) this.pos.y = WATER_SURFACE_Y - 2.5;

    this.group.position.copy(this.pos);
    if (this.vel.lengthSq() > 0.15) {
      const yaw = Math.atan2(-this.vel.x, -this.vel.z);
      this.group.rotation.y = yaw;
    }

    // モンスター固有モーション
    if (this.typeKey === 'jelly') {
      const pulse = 1 + Math.sin(this.time * 3.8) * 0.12;
      this.group.scale.set(pulse, 1 / pulse, pulse);
    } else if (this.typeKey === 'puffer' && this.parts[0]) {
      this.parts[0].rotation.y = Math.sin(this.time * 9.0) * 0.4;
    } else if (this.typeKey === 'crab' && this.parts[0]) {
      this.parts[0].rotation.y += dt * 2.4;
    } else if (this.isBoss) {
      if (this.parts[0]) this.parts[0].rotation.y = Math.sin(this.time * 5.0) * 0.35;
      if (this.parts[1]) this.parts[1].rotation.z += dt * 1.4;
    }
  }
}

export function spawnWorldEnemies(scene, bossPos) {
  const list = [];
  const specs = [
    // 第1章：チナンパの水草運河（プラゴミ・クラゲ中心）
    ['jelly', 24, -18], ['jelly', 38, -28], ['jelly', 50, -34], ['jelly', 34, -46],
    // 第2章：古の石門（外来ティラピア中心）
    ['puffer', -26, -24], ['puffer', -40, -34], ['puffer', -48, -46], ['jelly', -32, -52],
    // 第3章：冷たい湧き水の洞窟（ヒート・スラッジ中心）
    ['crab', 28, 26], ['crab', 44, 34], ['crab', 52, 46], ['puffer', 36, 48]
  ];

  for (const [type, x, z] of specs) {
    const y = getTerrainHeight(x, z) + 3.2 + Math.random() * 2.5;
    const e = new Enemy3D(type, x, y, z);
    scene.add(e.group);
    list.push(e);
  }

  // 最終章ボス：ヘドロ・リヴァイアサン
  const boss = new Enemy3D('boss', bossPos.x, bossPos.y, bossPos.z);
  scene.add(boss.group);
  list.push(boss);

  return list;
}
