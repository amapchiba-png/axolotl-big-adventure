import * as THREE from 'three';
import { getTerrainHeight, WATER_SURFACE_Y } from './world3d.js';

const ENEMY_TYPES = {
  jelly: {
    name: 'あわあわクラゲ',
    maxHp: 38,
    atk: 9,
    exp: 18,
    pearls: 10,
    speed: 4.5,
    radius: 1.35,
    aggroRange: 20,
    color: 0xff8fab
  },
  puffer: {
    name: 'トゲフグ',
    maxHp: 58,
    atk: 13,
    exp: 26,
    pearls: 14,
    speed: 5.4,
    radius: 1.45,
    aggroRange: 22,
    color: 0xffd166
  },
  crab: {
    name: 'クリスタルクラブ',
    maxHp: 85,
    atk: 17,
    exp: 40,
    pearls: 22,
    speed: 6.0,
    radius: 1.65,
    aggroRange: 24,
    color: 0x7ef2ff
  },
  boss: {
    name: '深淵のランタン・リヴァイアサン',
    maxHp: 460,
    atk: 24,
    exp: 200,
    pearls: 150,
    speed: 7.4,
    radius: 3.4,
    aggroRange: 30,
    color: 0xff4d79,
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
      emissive: color,
      emissiveIntensity: typeKey === 'boss' ? 0.35 : 0.22,
      roughness: 0.35,
      transparent: typeKey === 'jelly',
      opacity: typeKey === 'jelly' ? 0.84 : 1.0
    });

    if (typeKey === 'jelly') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        this.mainMat
      );
      this.group.add(dome);
      const tentMat = new THREE.MeshBasicMaterial({ color: 0xffc2d4, transparent: true, opacity: 0.72 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 1.8, 6), tentMat);
        t.position.set(Math.cos(a) * 0.55, -0.8, Math.sin(a) * 0.55);
        this.group.add(t);
        this.parts.push(t);
      }
    } else if (typeKey === 'puffer') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 14), this.mainMat);
      this.group.add(body);
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0xfff0b3, roughness: 0.5 });
      const spikeGeo = new THREE.ConeGeometry(0.16, 0.5, 6);
      for (let i = 0; i < 12; i++) {
        const phi = Math.acos(1 - 2 * ((i + 0.5) / 12));
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const dir = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
        const sp = new THREE.Mesh(spikeGeo, spikeMat);
        sp.position.copy(dir).multiplyScalar(1.18);
        sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        this.group.add(sp);
      }
      this._addEyes(0.42, 0.25, -1.0, 0.16);
    } else if (typeKey === 'crab') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 12), this.mainMat);
      shell.scale.set(1.25, 0.72, 1.0);
      this.group.add(shell);
      const crys = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.75, 0),
        new THREE.MeshStandardMaterial({ color: 0xb8f8ff, emissive: 0x45d9ff, emissiveIntensity: 0.65 })
      );
      crys.position.y = 0.85;
      this.group.add(crys);
      this._addEyes(0.45, 0.28, -1.05, 0.15);
    } else if (typeKey === 'boss') {
      // 巨大な発光アンコウ龍（深淵のランタン・リヴァイアサン）
      const body = new THREE.Mesh(new THREE.SphereGeometry(2.7, 22, 18), this.mainMat);
      body.scale.set(1.0, 0.9, 1.35);
      this.group.add(body);

      // 尾びれ
      const tail = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4.2, 10), this.mainMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = 4.4;
      this.group.add(tail);
      this.parts.push(tail);

      // 発光ランタン（頭から垂れる提灯）
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 3.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xff8fab })
      );
      stalk.position.set(0, 2.3, -2.1);
      stalk.rotation.x = -0.65;
      this.group.add(stalk);

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff099 })
      );
      lantern.position.set(0, 3.1, -3.5);
      this.group.add(lantern);

      const bLight = new THREE.PointLight(0xffd166, 5.5, 32);
      bLight.position.copy(lantern.position);
      this.group.add(bLight);

      this._addEyes(1.15, 0.6, -2.8, 0.34, 0xfff099);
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
      this.mainMat.emissiveIntensity = 1.1;
    } else {
      this.mainMat.emissiveIntensity = this.isBoss ? 0.35 : 0.22;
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

      // ボスは定期的に発光エネルギー弾を撃つ
      if (this.isBoss) {
        this.shotCd -= dt;
        if (this.shotCd <= 0 && onShootOrb) {
          this.shotCd = this.hp < this.maxHp * 0.5 ? 1.85 : 2.6;
          onShootOrb(this.pos.clone(), playerPos.clone());
        }
      }
    } else {
      // ホーム周辺をのんびり巡回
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

    // 固有アニメーション
    if (this.typeKey === 'jelly') {
      const pulse = 1 + Math.sin(this.time * 4.0) * 0.12;
      this.group.scale.set(pulse, 1 / pulse, pulse);
    } else if (this.isBoss && this.parts[0]) {
      this.parts[0].rotation.y = Math.sin(this.time * 5.2) * 0.35;
    }
  }
}

export function spawnWorldEnemies(scene, bossPos) {
  const list = [];
  const specs = [
    // サンゴの庭園（北東）
    ['jelly', 24, -18], ['jelly', 38, -28], ['jelly', 50, -34], ['puffer', 34, -46],
    // 古代遺跡（北西）
    ['puffer', -26, -24], ['puffer', -40, -34], ['crab', -48, -46], ['jelly', -32, -52],
    // クリスタル洞窟（南東）
    ['crab', 28, 26], ['crab', 44, 34], ['crab', 52, 46], ['puffer', 36, 48]
  ];

  for (const [type, x, z] of specs) {
    const y = getTerrainHeight(x, z) + 3.2 + Math.random() * 2.5;
    const e = new Enemy3D(type, x, y, z);
    scene.add(e.group);
    list.push(e);
  }

  // 深淵のボス
  const boss = new Enemy3D('boss', bossPos.x, bossPos.y, bossPos.z);
  scene.add(boss.group);
  list.push(boss);

  return list;
}
