import * as THREE from 'three';

export const AXOLOTL_MORPHS = {
  leucistic: {
    name: 'リューシ',
    body: 0xfce1e8,
    belly: 0xfff5f8,
    fin: 0xffc8d8,
    gill: 0xef6c91,
    gillTip: 0xff9bb5,
    eye: 0x161b22,
    cheek: 0xff8ea8
  },
  golden: {
    name: 'ゴールデン',
    body: 0xf9db7e,
    belly: 0xfff4c4,
    fin: 0xffe08a,
    gill: 0xe68838,
    gillTip: 0xffbc6b,
    eye: 0x8f2d22,
    cheek: 0xff9e5e
  },
  marble: {
    name: 'マーブル',
    body: 0x87917e,
    belly: 0xc2c9b8,
    fin: 0x9aa38e,
    gill: 0x6b4b52,
    gillTip: 0x9a6d76,
    eye: 0x14181b,
    cheek: 0xa8767d
  },
  black: {
    name: 'ブラック',
    body: 0x34404d,
    belly: 0x526273,
    fin: 0x4b5c6e,
    gill: 0x514166,
    gillTip: 0x7c6499,
    eye: 0x0a0d12,
    cheek: 0x7c6ca6
  }
};

export class Axolotl3D {
  constructor(morphKey = 'leucistic', options = {}) {
    this.morphKey = morphKey;
    this.isElder = !!options.isElder;
    this.scale = options.scale || 1.0;

    this.group = new THREE.Group();
    this.group.scale.setScalar(this.scale);

    this.swimPhase = 0;
    this.time = 0;
    this.hurtFlash = 0;
    this.attackRecoil = 0;

    this.mats = {};
    this.gills = [];
    this.limbs = [];
    this.tailSegments = [];

    this._buildModel();
    this.setMorph(morphKey);
  }

  _buildModel() {
    const m = AXOLOTL_MORPHS[this.morphKey] || AXOLOTL_MORPHS.leucistic;

    this.mats.body = new THREE.MeshStandardMaterial({
      color: m.body,
      roughness: 0.42,
      metalness: 0.05
    });
    this.mats.fin = new THREE.MeshStandardMaterial({
      color: m.fin,
      roughness: 0.35,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    });
    this.mats.gill = new THREE.MeshStandardMaterial({
      color: m.gill,
      roughness: 0.55
    });
    this.mats.gillTip = new THREE.MeshStandardMaterial({
      color: m.gillTip,
      roughness: 0.5
    });
    this.mats.eye = new THREE.MeshStandardMaterial({
      color: m.eye,
      roughness: 0.15,
      metalness: 0.2
    });
    this.mats.cheek = new THREE.MeshStandardMaterial({
      color: m.cheek,
      roughness: 0.6,
      transparent: true,
      opacity: 0.55
    });

    // 頭部（前方が -Z 方向）
    this.headGroup = new THREE.Group();
    this.group.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.62, 22, 18);
    headGeo.scale(1.12, 0.82, 1.08);
    const headMesh = new THREE.Mesh(headGeo, this.mats.body);
    headMesh.position.set(0, 0, -0.78);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // つぶらな瞳＋ハイライト
    const eyeGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const glintGeo = new THREE.SphereGeometry(0.038, 8, 8);
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, this.mats.eye);
      eye.position.set(side * 0.38, 0.14, -1.24);
      this.headGroup.add(eye);

      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(side * 0.39, 0.18, -1.32);
      this.headGroup.add(glint);

      // ほっぺ
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), this.mats.cheek);
      cheek.scale.set(1.2, 0.65, 0.5);
      cheek.position.set(side * 0.48, -0.05, -1.06);
      this.headGroup.add(cheek);
    }

    // 6本のふさふさ外鰓（左右3本ずつ）
    const gillAngles = [
      { y: 0.24, rotZ: 0.42, rotY: 0.25, len: 0.62 },
      { y: 0.05, rotZ: 0.06, rotY: 0.18, len: 0.7 },
      { y: -0.14, rotZ: -0.28, rotY: 0.12, len: 0.56 }
    ];
    for (const side of [-1, 1]) {
      gillAngles.forEach((cfg, idx) => {
        const gillPivot = new THREE.Group();
        gillPivot.position.set(side * 0.54, cfg.y, -0.48);

        const stemGeo = new THREE.CylinderGeometry(0.042, 0.06, cfg.len, 8);
        stemGeo.rotateZ(-side * Math.PI / 2);
        stemGeo.translate(side * cfg.len * 0.5, 0, 0);
        const stem = new THREE.Mesh(stemGeo, this.mats.gill);
        gillPivot.add(stem);

        // フサフサの枝毛
        for (let k = 1; k <= 3; k++) {
          const frac = k / 3.4;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), this.mats.gillTip);
          puff.scale.set(0.9, 1.35, 0.9);
          puff.position.set(side * cfg.len * frac, 0.02, 0);
          gillPivot.add(puff);
        }

        gillPivot.rotation.z = side * cfg.rotZ;
        gillPivot.rotation.y = -side * cfg.rotY;
        this.headGroup.add(gillPivot);
        this.gills.push({ pivot: gillPivot, side, baseRotY: -side * cfg.rotY, phase: idx * 0.9 + side });
      });
    }

    // 長老ウーパー用の光の冠＆白いヒゲ
    if (this.isElder) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.05, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xffe48a })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.72, -0.75);
      this.headGroup.add(halo);
    }

    // 胴体（多関節のベース）
    const torsoGeo = new THREE.CapsuleGeometry(0.48, 0.95, 12, 18);
    torsoGeo.rotateX(Math.PI / 2);
    const torso = new THREE.Mesh(torsoGeo, this.mats.body);
    torso.scale.set(1.05, 0.85, 1.0);
    torso.position.set(0, 0, 0.12);
    torso.castShadow = true;
    this.group.add(torso);

    // 背びれ（胴体上部）
    const backFinGeo = new THREE.PlaneGeometry(0.1, 1.05);
    backFinGeo.rotateY(Math.PI / 2);
    backFinGeo.rotateX(Math.PI / 2);
    const backFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.15), this.mats.fin);
    backFin.position.set(0, 0.44, 0.18);
    this.group.add(backFin);

    // 小さな手足4本
    const limbSpecs = [
      { x: -0.44, z: -0.22, phase: 0 },
      { x: 0.44, z: -0.22, phase: Math.PI },
      { x: -0.42, z: 0.56, phase: Math.PI },
      { x: 0.42, z: 0.56, phase: 0 }
    ];
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.28, 6, 8);
    for (const sp of limbSpecs) {
      const side = Math.sign(sp.x);
      const pivot = new THREE.Group();
      pivot.position.set(sp.x, -0.22, sp.z);
      const leg = new THREE.Mesh(legGeo, this.mats.body);
      leg.rotation.z = side * 0.85;
      leg.position.set(side * 0.16, -0.08, 0);
      pivot.add(leg);
      this.group.add(pivot);
      this.limbs.push({ pivot, side, phase: sp.phase });
    }

    // 多関節の尾（6節の親子チェーンで滑らかにクネクネ！）
    let parent = this.group;
    let offsetZ = 0.72;
    const tailRadii = [0.36, 0.29, 0.23, 0.17, 0.12, 0.07];
    const finHeights = [0.58, 0.68, 0.72, 0.64, 0.52, 0.34];

    for (let i = 0; i < tailRadii.length; i++) {
      const segPivot = new THREE.Group();
      segPivot.position.set(0, 0, i === 0 ? offsetZ : 0.42);

      const segLen = 0.46;
      const segMesh = new THREE.Mesh(
        new THREE.SphereGeometry(tailRadii[i], 12, 10),
        this.mats.body
      );
      segMesh.scale.set(0.95, 0.95, 1.55);
      segMesh.position.set(0, 0, segLen * 0.38);
      segPivot.add(segMesh);

      // 半透明の尾びれ膜
      const finMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, finHeights[i], segLen * 1.15),
        this.mats.fin
      );
      finMesh.position.set(0, 0.04, segLen * 0.4);
      segPivot.add(finMesh);

      parent.add(segPivot);
      this.tailSegments.push(segPivot);
      parent = segPivot;
    }
  }

  setMorph(morphKey) {
    const m = AXOLOTL_MORPHS[morphKey];
    if (!m) return;
    this.morphKey = morphKey;
    this.mats.body.color.setHex(m.body);
    this.mats.fin.color.setHex(m.fin);
    this.mats.gill.color.setHex(m.gill);
    this.mats.gillTip.color.setHex(m.gillTip);
    this.mats.eye.color.setHex(m.eye);
    this.mats.cheek.color.setHex(m.cheek);
  }

  triggerHurt() {
    this.hurtFlash = 0.35;
  }

  triggerAttack() {
    this.attackRecoil = 0.18;
  }

  update(dt, speed = 0) {
    this.time += dt;
    this.swimPhase += dt * (3.2 + Math.min(speed * 0.7, 9.5));

    // 多関節の尾をクネクネうねらせる
    const amp = 0.14 + Math.min(speed * 0.02, 0.22);
    this.tailSegments.forEach((seg, i) => {
      seg.rotation.y = Math.sin(this.swimPhase - i * 0.62) * amp * (1 + i * 0.16);
    });

    // 外鰓が水流でふわふわ揺れる
    for (const g of this.gills) {
      g.pivot.rotation.y = g.baseRotY + Math.sin(this.time * 4.5 + g.phase) * 0.14;
    }

    // 手足のバタ足
    for (const l of this.limbs) {
      l.pivot.rotation.y = Math.sin(this.swimPhase * 0.9 + l.phase) * 0.38;
    }

    // 攻撃時のちょっとした前傾＆反動
    if (this.attackRecoil > 0) {
      this.attackRecoil = Math.max(0, this.attackRecoil - dt);
      this.headGroup.position.z = -Math.sin((this.attackRecoil / 0.18) * Math.PI) * 0.18;
    } else {
      this.headGroup.position.z = 0;
    }

    // ダメージ時の赤点滅
    if (this.hurtFlash > 0) {
      this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      this.mats.body.emissive.setHex(Math.sin(this.hurtFlash * 40) > 0 ? 0xff3355 : 0x000000);
      this.mats.body.emissiveIntensity = 0.55;
    } else {
      this.mats.body.emissive.setHex(0x000000);
    }
  }
}
