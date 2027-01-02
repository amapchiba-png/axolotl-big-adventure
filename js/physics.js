import * as THREE from 'three';

// 軽量・高速・安定した3D剛体＆流体（浮力・抵抗）物理エンジン
export class PhysicsWorld {
  constructor(getTerrainY) {
    this.getTerrainY = getTerrainY;
    this.gravity = 19.6; // リアルかつゲームとして心地よい重力加速度
    this.staticColliders = []; // { x, y, z, radius, height, owner } 円柱コライダー
    this.staticBoxes = []; // { x, y, z, halfX, halfZ, minY, maxY, yaw, solidSides, owner } 回転対応ボックス
    this.staticRamps = []; // { x, y, z, width, height, length, yaw, owner } 歩いて登れる階段スロープ
    this.hollowCylinders = []; // { x, y, z, innerR, outerR, floorY, height, doorYaw, doorHalfAngle, owner } 保護ドーム等
    this.bodies = []; // 動的剛体
  }

  addStaticCylinder(x, baseY, z, radius, height, owner = null) {
    const col = { x, y: baseY, z, radius, height, owner };
    this.staticColliders.push(col);
    return col;
  }

  addStaticBox(x, baseY, z, sizeX, sizeY, sizeZ, yaw = 0, owner = null, solidSides = true) {
    const box = {
      x,
      y: baseY,
      z,
      halfX: sizeX * 0.5,
      halfZ: sizeZ * 0.5,
      minY: baseY,
      maxY: baseY + sizeY,
      yaw,
      solidSides,
      owner
    };
    this.staticBoxes.push(box);
    return box;
  }

  addStaticRamp(x, baseY, z, width, height, length, yaw = 0, owner = null) {
    const ramp = { x, y: baseY, z, width, height, length, yaw, owner };
    this.staticRamps.push(ramp);
    return ramp;
  }

  addHollowCylinder(x, baseY, z, innerR, outerR, floorThickness, height, doorYaw = 0, doorHalfAngle = 0.42, owner = null) {
    const hc = {
      x,
      y: baseY,
      z,
      innerR,
      outerR,
      floorY: baseY + floorThickness,
      height,
      doorYaw,
      doorHalfAngle,
      owner
    };
    this.hollowCylinders.push(hc);
    return hc;
  }

  removeCollidersByOwner(owner) {
    if (!owner) return;
    this.staticColliders = this.staticColliders.filter((c) => c.owner !== owner);
    this.staticBoxes = this.staticBoxes.filter((b) => b.owner !== owner);
    this.staticRamps = this.staticRamps.filter((r) => r.owner !== owner);
    this.hollowCylinders = this.hollowCylinders.filter((h) => h.owner !== owner);
  }

  addDynamicBody(opts) {
    const body = {
      mesh: opts.mesh,
      pos: opts.pos.clone(),
      vel: (opts.vel || new THREE.Vector3()).clone(),
      angVel: (opts.angVel || new THREE.Vector3()).clone(),
      radius: opts.radius ?? 0.5,
      restitution: opts.restitution ?? 0.42, // 反発係数（バウンド）
      density: opts.density ?? 1.25, // 1.0未満なら水に浮く、1.0以上ならゆっくり沈む
      friction: opts.friction ?? 0.88,
      onHitGround: opts.onHitGround || null,
      onSplash: opts.onSplash || null,
      wasInWater: false,
      userData: opts.userData || {},
      alive: true
    };
    body.mesh.position.copy(body.pos);
    this.bodies.push(body);
    return body;
  }

  removeDynamicBody(body) {
    body.alive = false;
    const idx = this.bodies.indexOf(body);
    if (idx !== -1) this.bodies.splice(idx, 1);
  }

  // 地形の法線ベクトルを数値微分で算出（坂道で転がる・跳ね返るリアル物理！）
  getTerrainNormal(x, z) {
    const e = 0.45;
    const hL = this.getTerrainY(x - e, z);
    const hR = this.getTerrainY(x + e, z);
    const hD = this.getTerrainY(x, z - e);
    const hU = this.getTerrainY(x, z + e);
    return new THREE.Vector3(hL - hR, 2 * e, hD - hU).normalize();
  }

  // プレイヤーと静的コライダー（円柱・回転ボックス・階段スロープ・中空ドーム）の衝突解決
  resolvePlayerCollisions(pos, vel, playerRadius = 0.32, playerHeight = 1.65) {
    let stoodOnCollider = false;

    // 1. 階段スロープ（ジャンプなしで滑らかに登り降りできる！）
    for (const r of this.staticRamps) {
      const dx = pos.x - r.x;
      const dz = pos.z - r.z;
      const cos = Math.cos(r.yaw);
      const sin = Math.sin(r.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= r.width * 0.55 && Math.abs(lz) <= r.length * 0.55) {
        // lz: +length/2 (下端) → -length/2 (上端) へ線形上昇
        const t = Math.max(0, Math.min(1, (r.length * 0.5 - lz) / r.length));
        const rampY = r.y + t * r.height;
        if (pos.y >= rampY - 1.1 && pos.y <= rampY + 0.65 && vel.y <= 1.5) {
          pos.y = rampY;
          if (vel.y < 0) vel.y = 0;
          stoodOnCollider = true;
        }
      }
    }

    // 2. 回転対応ボックス（足場・居住モジュールの床/屋根/壁・ポッド床/壁）
    for (const b of this.staticBoxes) {
      const dx = pos.x - b.x;
      const dz = pos.z - b.z;
      const cos = Math.cos(b.yaw);
      const sin = Math.sin(b.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;

      const marginX = b.halfX + playerRadius;
      const marginZ = b.halfZ + playerRadius;
      if (Math.abs(lx) > marginX || Math.abs(lz) > marginZ) continue;

      const onTopArea = Math.abs(lx) <= b.halfX + playerRadius * 0.45 && Math.abs(lz) <= b.halfZ + playerRadius * 0.45;
      const boxHeight = b.maxY - b.minY;
      const stepUp = b.solidSides ? 0.55 : 0.9;

      // 上面に乗る（床スラブは段差0.9mまでジャンプなしでスムーズにステップアップ！）
      if (onTopArea && pos.y >= b.maxY - stepUp && pos.y <= b.maxY + 0.35 && vel.y <= 1.0) {
        pos.y = b.maxY;
        if (vel.y < 0) vel.y = 0;
        stoodOnCollider = true;
        continue;
      }

      // 下面（天井）に頭をぶつける
      if (onTopArea && pos.y + playerHeight > b.minY && pos.y < b.minY - 0.25 && vel.y > 0) {
        pos.y = b.minY - playerHeight;
        vel.y = 0;
        continue;
      }

      // 側面押し戻し（壁や厚い構造物）
      if (b.solidSides && boxHeight > 0.45 && pos.y < b.maxY - 0.45 && pos.y + playerHeight > b.minY + 0.12) {
        const penX = marginX - Math.abs(lx);
        const penZ = marginZ - Math.abs(lz);
        let nlx = lx;
        let nlz = lz;
        if (penX < penZ) {
          nlx = lx >= 0 ? marginX : -marginX;
        } else {
          nlz = lz >= 0 ? marginZ : -marginZ;
        }
        pos.x = b.x + (nlx * cos + nlz * sin);
        pos.z = b.z + (-nlx * sin + nlz * cos);
      }
    }

    // 3. 中空円筒ドーム（ウーパー保護ドーム：入口から中へ歩いて入れる！）
    for (const h of this.hollowCylinders) {
      const dx = pos.x - h.x;
      const dz = pos.z - h.z;
      const dist = Math.hypot(dx, dz);
      if (dist > h.outerR + playerRadius + 0.2) continue;

      // 床面に乗る
      if (dist <= h.outerR + 0.15 && pos.y >= h.floorY - 0.65 && pos.y <= h.floorY + 0.35 && vel.y <= 0.8) {
        pos.y = h.floorY;
        if (vel.y < 0) vel.y = 0;
        stoodOnCollider = true;
      }

      // ドーム内部の天井カーブ制限
      if (dist < h.innerR && pos.y >= h.y && pos.y <= h.floorY + h.height) {
        const domeCeil = h.floorY + Math.sqrt(Math.max(0.25, h.outerR * h.outerR - dist * dist));
        if (pos.y + playerHeight > domeCeil && vel.y > 0) {
          pos.y = domeCeil - playerHeight;
          vel.y = 0;
        }
      }

      // 外壁リング判定（入口方向 doorYaw ± doorHalfAngle は開放！）
      if (pos.y >= h.y && pos.y < h.floorY + h.height - 0.2 && pos.y + playerHeight > h.floorY + 0.1) {
        // 入口角度（ローカル +Z 方向が yaw=0 の基準: atan2(dx, dz)）
        const ang = Math.atan2(dx, dz);
        let diff = ang - h.doorYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const inDoorway = Math.abs(diff) < h.doorHalfAngle && pos.y < h.floorY + 2.35;
        if (!inDoorway && dist > h.innerR - playerRadius && dist < h.outerR + playerRadius) {
          const midR = (h.innerR + h.outerR) * 0.5;
          const targetR = dist < midR ? h.innerR - playerRadius : h.outerR + playerRadius;
          const safeDist = dist || 0.001;
          pos.x = h.x + (dx / safeDist) * targetR;
          pos.z = h.z + (dz / safeDist) * targetR;
        }
      }
    }

    // 4. 円柱コライダー（岩・その他設備）
    for (const c of this.staticColliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const distSq = dx * dx + dz * dz;
      const minDist = playerRadius + c.radius;
      if (distSq >= minDist * minDist) continue;

      const topY = c.y + c.height;
      if (pos.y >= topY - 0.55 && pos.y <= topY + 0.35 && vel.y <= 0.5) {
        pos.y = topY;
        vel.y = 0;
        stoodOnCollider = true;
      } else if (pos.y < topY - 0.35 && pos.y + playerHeight > c.y) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = minDist - dist;
        pos.x += (dx / dist) * overlap;
        pos.z += (dz / dist) * overlap;
      }
    }
    return stoodOnCollider;
  }

  // プレイヤーが動的剛体（小石・資源・氷塊）にぶつかると蹴って転がせる！
  interactPlayerWithBodies(playerPos, playerVel, playerRadius = 0.85) {
    for (const b of this.bodies) {
      if (!b.alive) continue;
      const dx = b.pos.x - playerPos.x;
      const dy = b.pos.y - (playerPos.y + 0.6);
      const dz = b.pos.z - playerPos.z;
      const dist = Math.hypot(dx, dy, dz);
      const minD = playerRadius + b.radius;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist;
        const nz = dz / dist;
        const push = (minD - dist) * 1.1;
        b.pos.x += nx * push;
        b.pos.z += nz * push;
        const kick = Math.max(4.5, Math.hypot(playerVel.x, playerVel.z) * 1.25);
        b.vel.x += nx * kick;
        b.vel.z += nz * kick;
        b.vel.y = Math.max(b.vel.y, 2.2);
        b.angVel.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6);
      }
    }
  }

  step(dt, waterLevel, worldRadius) {
    const subSteps = 2;
    const sdt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      for (const b of this.bodies) {
        if (!b.alive) continue;

        // 1. 重力＆アルキメデスの浮力・流体抵抗
        const submergedDepth = waterLevel - (b.pos.y - b.radius);
        const subRatio = Math.max(0, Math.min(1, submergedDepth / (b.radius * 2)));
        const inWater = subRatio > 0.1;

        if (inWater && !b.wasInWater && Math.abs(b.vel.y) > 2.8 && b.onSplash) {
          b.onSplash(b.pos.clone(), Math.abs(b.vel.y));
        }
        b.wasInWater = inWater;

        // 浮力 = 重力 * (水没率 / 密度)
        const buoyancy = (this.gravity * subRatio) / Math.max(0.25, b.density);
        b.vel.y += (buoyancy - this.gravity) * sdt;

        if (subRatio > 0) {
          // 水の粘性抵抗
          const drag = Math.pow(0.18, sdt * subRatio);
          b.vel.multiplyScalar(drag);
          b.angVel.multiplyScalar(Math.pow(0.25, sdt * subRatio));
        } else {
          // 空気抵抗（ごくわずか）
          b.vel.multiplyScalar(Math.pow(0.96, sdt));
        }

        // 2. 位置＆回転更新
        b.pos.addScaledVector(b.vel, sdt);
        b.mesh.rotation.x += b.angVel.x * sdt;
        b.mesh.rotation.y += b.angVel.y * sdt;
        b.mesh.rotation.z += b.angVel.z * sdt;

        // 3. 地形との衝突・バウンド・傾斜転がり
        const floorY = this.getTerrainY(b.pos.x, b.pos.z) + b.radius;
        if (b.pos.y < floorY) {
          const impactSpeed = -b.vel.y;
          b.pos.y = floorY;
          const normal = this.getTerrainNormal(b.pos.x, b.pos.z);
          const vn = b.vel.dot(normal);
          if (vn < 0) {
            b.vel.addScaledVector(normal, -(1 + b.restitution) * vn);
            if (impactSpeed > 4.5 && b.onHitGround) {
              b.onHitGround(b.pos.clone(), impactSpeed);
            }
          }
          // 接地摩擦＆転がり回転の同期
          b.vel.x *= Math.pow(b.friction, sdt * 12);
          b.vel.z *= Math.pow(b.friction, sdt * 12);
          b.angVel.x = b.vel.z / Math.max(0.2, b.radius);
          b.angVel.z = -b.vel.x / Math.max(0.2, b.radius);
          b.angVel.y *= 0.94;
        }

        // 4. 静的コライダー（岩・建築物）との反発
        for (const c of this.staticColliders) {
          if (b.pos.y - b.radius > c.y + c.height || b.pos.y + b.radius < c.y) continue;
          const dx = b.pos.x - c.x;
          const dz = b.pos.z - c.z;
          const dist = Math.hypot(dx, dz);
          const minD = b.radius + c.radius;
          if (dist < minD && dist > 0.001) {
            const nx = dx / dist;
            const nz = dz / dist;
            b.pos.x = c.x + nx * minD;
            b.pos.z = c.z + nz * minD;
            const vn = b.vel.x * nx + b.vel.z * nz;
            if (vn < 0) {
              b.vel.x -= (1 + b.restitution) * vn * nx;
              b.vel.z -= (1 + b.restitution) * vn * nz;
            }
          }
        }

        // 5. 惑星境界
        const r2 = Math.hypot(b.pos.x, b.pos.z);
        if (r2 > worldRadius - 5) {
          const f = (worldRadius - 5) / r2;
          b.pos.x *= f;
          b.pos.z *= f;
          b.vel.x *= -0.5;
          b.vel.z *= -0.5;
        }

        b.mesh.position.copy(b.pos);
      }

      // 6. 動的剛体同士の球衝突（コロコロぶつかり合う！）
      for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < this.bodies.length; j++) {
          const b = this.bodies[j];
          if (!b.alive) continue;
          const dx = b.pos.x - a.pos.x;
          const dy = b.pos.y - a.pos.y;
          const dz = b.pos.z - a.pos.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          const minD = a.radius + b.radius;
          if (distSq < minD * minD && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            const overlap = (minD - dist) * 0.5;
            a.pos.x -= nx * overlap; a.pos.y -= ny * overlap; a.pos.z -= nz * overlap;
            b.pos.x += nx * overlap; b.pos.y += ny * overlap; b.pos.z += nz * overlap;

            const rvx = b.vel.x - a.vel.x;
            const rvy = b.vel.y - a.vel.y;
            const rvz = b.vel.z - a.vel.z;
            const vn = rvx * nx + rvy * ny + rvz * nz;
            if (vn < 0) {
              const e = Math.min(a.restitution, b.restitution);
              const imp = -(1 + e) * vn * 0.5;
              a.vel.x -= imp * nx; a.vel.y -= imp * ny; a.vel.z -= imp * nz;
              b.vel.x += imp * nx; b.vel.y += imp * ny; b.vel.z += imp * nz;
            }
          }
        }
      }
    }
  }
}
