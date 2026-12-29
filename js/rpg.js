import * as THREE from 'three';
import { SoundManager } from './sound.js';
import { Axolotl3D, AXOLOTL_MORPHS } from './axolotl3d.js';
import { World3D, WORLD_RADIUS, WATER_SURFACE_Y, getTerrainHeight, getAreaName } from './world3d.js';
import { spawnWorldEnemies } from './enemies3d.js';
import { StoryManager } from './story.js';

// === DOM 参照 ===
const container = document.getElementById('canvas-container');
const titleScreen = document.getElementById('title-screen');
const hud = document.getElementById('hud');
const npcModal = document.getElementById('npc-modal');
const helpModal = document.getElementById('help-modal');
const storyLogModal = document.getElementById('story-log-modal');
const endingScreen = document.getElementById('ending-screen');

const btnSound = document.getElementById('btn-sound');
const btnStoryLog = document.getElementById('btn-story-log');
const btnHelp = document.getElementById('btn-help');
const btnStart = document.getElementById('btn-start');
const btnCloseNpc = document.getElementById('btn-close-npc');
const btnCloseHelp = document.getElementById('btn-close-help');
const btnCloseLog = document.getElementById('btn-close-log');
const btnContinue = document.getElementById('btn-continue');
const btnRestart = document.getElementById('btn-restart');

const hudLevel = document.getElementById('hud-level');
const hudMorphName = document.getElementById('hud-morph-name');
const hudPearls = document.getElementById('hud-pearls');
const hpFill = document.getElementById('hp-fill');
const hpText = document.getElementById('hp-text');
const mpFill = document.getElementById('mp-fill');
const mpText = document.getElementById('mp-text');
const expFill = document.getElementById('exp-fill');
const expText = document.getElementById('exp-text');
const questChapter = document.getElementById('quest-chapter');
const questText = document.getElementById('quest-text');
const areaBanner = document.getElementById('area-banner');
const bossBarWrap = document.getElementById('boss-bar-wrap');
const bossFill = document.getElementById('boss-fill');
const interactPrompt = document.getElementById('interact-prompt');
const toastLog = document.getElementById('toast-log');

const skillNovaBtn = document.getElementById('skill-nova');
const novaCostEl = document.getElementById('nova-cost');
const cdDashEl = document.getElementById('cd-dash');
const cdHealEl = document.getElementById('cd-heal');
const cdNovaEl = document.getElementById('cd-nova');

const npcDialogue = document.getElementById('npc-dialogue');
const shopPearls = document.getElementById('shop-pearls');
const priceAtkEl = document.getElementById('price-atk');
const priceHpEl = document.getElementById('price-hp');
const priceMpEl = document.getElementById('price-mp');
const buyAtkBtn = document.getElementById('buy-atk');
const buyHpBtn = document.getElementById('buy-hp');
const buyMpBtn = document.getElementById('buy-mp');

const endLevel = document.getElementById('end-level');
const endKills = document.getElementById('end-kills');
const endTime = document.getElementById('end-time');

const minimapCanvas = document.getElementById('minimap-canvas');
const mmCtx = minimapCanvas.getContext('2d');

// === Three.js シーン初期化 ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x093548);
scene.fog = new THREE.FogExp2(0x0a384c, 0.0155);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

// 水中ライティング（柔らかい環境光＋太陽光＋ウーパーを優しく照らす補助光）
const hemiLight = new THREE.HemisphereLight(0xb2f4ff, 0x123a4d, 1.45);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xdafbff, 1.55);
sunLight.position.set(22, 48, 26);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x6ad8eb, 0.55);
fillLight.position.set(-24, 14, -18);
scene.add(fillLight);

const playerLight = new THREE.PointLight(0x9cf7ff, 1.6, 22, 1.4);
scene.add(playerLight);

// === サウンド・ワールド・キャラクター ===
const sound = new SoundManager();
const world = new World3D(scene);
const playerModel = new Axolotl3D('leucistic', { scale: 1.0 });
scene.add(playerModel.group);

let enemies = spawnWorldEnemies(scene, world.bossPos);
let bossEnemy = enemies.find((e) => e.isBoss);

// === ゲーム状態 ===
let gameState = 'title'; // 'title' | 'playing' | 'story' | 'modal' | 'ending'
let playTime = 0;
let totalKills = 0;
let crystalsCollected = 0;
let bossDefeated = false;
let bossIntroSeen = false;

const story = new StoryManager(sound, (isStoryActive) => {
  if (isStoryActive) {
    gameState = 'story';
    interactPrompt.classList.add('hidden');
  } else if (gameState === 'story') {
    gameState = 'playing';
  }
});

const stats = {
  level: 1,
  exp: 0,
  expNext: 40,
  hp: 100,
  maxHp: 100,
  mp: 50,
  maxMp: 50,
  atk: 16,
  pearls: 15,
  shopAtkCost: 30,
  shopHpCost: 30,
  shopMpCost: 25
};

const player = {
  pos: new THREE.Vector3(0, 3.2, 8),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  invulnTimer: 0,
  dashTimer: 0,
  attackCd: 0,
  dashCd: 0,
  healCd: 0,
  novaCd: 0
};

// カメラ（三人称オービット）
let camYaw = 0;
let camPitch = 0.28;
let isDragging = false;
let dragMoved = false;
let lastMouseX = 0;
let lastMouseY = 0;

// 入力
const keys = {};
let nearestInteract = null;

// 弾・エフェクト
const projectiles = [];
const effects = [];

// === トースト通知 ===
function showToast(text, color = '#aef9ff') {
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.style.color = color;
  el.textContent = text;
  toastLog.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.35s ease';
    setTimeout(() => el.remove(), 360);
  }, 2400);
}

// === 3D エフェクト生成 ===
function spawnRingEffect(pos, color, maxScale = 6, duration = 0.45) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.85, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  mesh.position.copy(pos);
  mesh.rotation.x = Math.PI / 2;
  scene.add(mesh);
  effects.push({ mesh, age: 0, duration, maxScale, type: 'ring' });
}

function spawnBurst(pos, color, count = 8) {
  const geo = new THREE.SphereGeometry(0.18, 6, 6);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.3) * 8,
      (Math.random() - 0.5) * 9
    );
    scene.add(mesh);
    effects.push({ mesh, vel, age: 0, duration: 0.48 + Math.random() * 0.25, type: 'spark' });
  }
}

// === RPG アクション＆スキル ===
function getForwardDir() {
  return new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).normalize();
}

function doBubbleAttack() {
  if (gameState !== 'playing' || player.attackCd > 0) return;
  sound.init();
  sound.playBubbleShot();
  player.attackCd = 0.26;
  playerModel.triggerAttack();

  // 最寄りの敵へのオートエイム補正（3Dで遊びやすく！）
  let dir = getForwardDir();
  let bestEnemy = null;
  let bestDist = 24;
  for (const e of enemies) {
    if (!e.alive) continue;
    if (e.isBoss && crystalsCollected < 3) continue;
    const toE = new THREE.Vector3().subVectors(e.pos, player.pos);
    const d = toE.length();
    if (d < bestDist && toE.clone().normalize().dot(dir) > 0.35) {
      bestDist = d;
      bestEnemy = e;
    }
  }
  if (bestEnemy) {
    dir = new THREE.Vector3().subVectors(bestEnemy.pos, player.pos).normalize();
    player.yaw = Math.atan2(-dir.x, -dir.z);
  }

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0x9ef7ff,
      emissive: 0x5ce1e6,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.9
    })
  );
  mesh.position.copy(player.pos).addScaledVector(dir, 1.3);
  scene.add(mesh);

  projectiles.push({
    fromPlayer: true,
    mesh,
    vel: dir.multiplyScalar(32),
    damage: stats.atk,
    radius: 0.6,
    life: 1.35
  });
}

function doSpiralDash() {
  if (gameState !== 'playing' || player.dashCd > 0) return;
  if (stats.mp < 10) {
    showToast('MPが足りません！', '#8ecaff');
    return;
  }
  sound.init();
  sound.playDash();
  stats.mp -= 10;
  player.dashCd = 3.2;
  player.dashTimer = 0.32;
  player.invulnTimer = 0.5;

  const dir = getForwardDir();
  player.vel.copy(dir.multiplyScalar(30));
  spawnRingEffect(player.pos, 0x5ce1e6, 5.5, 0.4);
  spawnBurst(player.pos, 0x9ef7ff, 10);

  // ダッシュ開始時の周囲範囲ダメージ
  for (const e of enemies) {
    if (!e.alive || (e.isBoss && crystalsCollected < 3)) continue;
    if (e.pos.distanceTo(player.pos) < e.radius + 5.2) {
      damageEnemy(e, Math.round(stats.atk * 1.45));
    }
  }
  updateHud();
}

function doLuminaHeal() {
  if (gameState !== 'playing' || player.healCd > 0) return;
  if (stats.mp < 18) {
    showToast('MPが足りません！', '#8ecaff');
    return;
  }
  sound.init();
  sound.playHeal();
  stats.mp -= 18;
  player.healCd = 6.5;

  const healAmt = Math.round(stats.maxHp * 0.45);
  stats.hp = Math.min(stats.maxHp, stats.hp + healAmt);
  spawnRingEffect(player.pos, 0x7ef2c9, 7.5, 0.65);
  spawnBurst(player.pos, 0x7ef2c9, 14);
  showToast(`✨ ルミナヒール！ HP +${healAmt}`, '#7ef2c9');

  // 周囲の敵を優しくノックバック
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = e.pos.distanceTo(player.pos);
    if (d < 9.5) {
      const push = new THREE.Vector3().subVectors(e.pos, player.pos).normalize();
      e.vel.addScaledVector(push, 14);
    }
  }
  updateHud();
}

function doTidalNova() {
  if (gameState !== 'playing' || stats.level < 3 || player.novaCd > 0) return;
  if (stats.mp < 28) {
    showToast('MPが足りません！', '#8ecaff');
    return;
  }
  sound.init();
  sound.playNova();
  stats.mp -= 28;
  player.novaCd = 9.0;

  spawnRingEffect(player.pos, 0x7ef2ff, 15.0, 0.75);
  spawnRingEffect(player.pos, 0xffd166, 11.0, 0.6);
  spawnBurst(player.pos, 0x7ef2ff, 22);
  showToast('🌊 タイダルノヴァ発動！', '#7ef2ff');

  for (const e of enemies) {
    if (!e.alive || (e.isBoss && crystalsCollected < 3)) continue;
    if (e.pos.distanceTo(player.pos) < e.radius + 14.5) {
      damageEnemy(e, Math.round(stats.atk * 2.8));
    }
  }
  updateHud();
}

function damageEnemy(enemy, amount) {
  sound.playHit();
  spawnBurst(enemy.pos, 0x9ef7ff, 7);
  const defeated = enemy.takeDamage(amount);
  if (defeated) {
    totalKills += 1;
    stats.exp += enemy.exp;
    stats.pearls += enemy.pearls;
    spawnBurst(enemy.pos, 0xffd166, enemy.isBoss ? 30 : 14);
    showToast(`✨ ${enemy.name} を浄化した！ EXP+${enemy.exp} 🫧+${enemy.pearls}`, '#ffe08a');
    checkLevelUp();

    if (enemy.isBoss) {
      bossDefeated = true;
      sound.playVictory();
      setTimeout(() => {
        story.play('boss_outro', () => {
          openEnding();
        });
      }, 700);
    }
  }
  updateHud();
}

function checkLevelUp() {
  while (stats.exp >= stats.expNext) {
    stats.exp -= stats.expNext;
    stats.level += 1;
    stats.expNext = Math.round(stats.expNext * 1.45);
    stats.maxHp += 20;
    stats.maxMp += 10;
    stats.atk += 4;
    stats.hp = stats.maxHp;
    stats.mp = stats.maxMp;

    sound.playLevelUp();
    spawnRingEffect(player.pos, 0xffd166, 10, 0.8);
    spawnBurst(player.pos, 0xffd166, 18);
    showToast(`🎉 LEVEL UP! Lv.${stats.level} になった！`, '#ffd166');
    if (stats.level === 3) {
      showToast('🌊 大技「タイダルノヴァ」を習得した！', '#7ef2ff');
    }
  }
}

function damagePlayer(amount) {
  if (player.invulnTimer > 0 || gameState !== 'playing') return;
  sound.playPlayerHurt();
  stats.hp = Math.max(0, stats.hp - amount);
  player.invulnTimer = 0.85;
  playerModel.triggerHurt();

  if (stats.hp <= 0) {
    // 優しいRPG仕様：癒やしの泉へ帰還して復活
    stats.hp = stats.maxHp;
    stats.mp = stats.maxMp;
    player.pos.set(0, 3.2, 7.5);
    player.vel.set(0, 0, 0);
    showToast('💫 癒やしの泉の力で回復して帰還した！', '#7ef2c9');
  }
  updateHud();
}

// === インタラクト（NPC・宝箱） ===
function handleInteract() {
  if (gameState === 'modal') {
    closeModals();
    return;
  }
  if (gameState !== 'playing' || !nearestInteract) return;

  if (nearestInteract.type === 'npc') {
    openNpcModal();
  } else if (nearestInteract.type === 'storyNpc') {
    const npc = nearestInteract.target;
    story.play(npc.sceneKey, () => {
      if (!npc.talked) {
        npc.talked = true;
        if (npc.rewardType === 'heal') {
          stats.hp = stats.maxHp;
          stats.mp = stats.maxMp;
          sound.playHeal();
        } else if (npc.rewardType === 'pearls') {
          stats.pearls += npc.rewardAmount;
          sound.playPickup();
        } else if (npc.rewardType === 'atk') {
          stats.atk += npc.rewardAmount;
          sound.playPickup();
        }
        showToast(npc.rewardText, '#ffd166');
        updateHud();
      }
    });
  } else if (nearestInteract.type === 'chest') {
    const ch = nearestInteract.target;
    if (ch.opened) return;
    ch.opened = true;
    ch.lid.rotation.x = -0.85;
    ch.lid.position.y = 0.95;
    ch.lid.position.z = -0.45;
    sound.playChest();
    spawnBurst(ch.pos, 0xffd166, 16);

    if (ch.reward === 'pearls') stats.pearls += ch.amount;
    else if (ch.reward === 'atk') stats.atk += ch.amount;
    else if (ch.reward === 'hp') { stats.maxHp += ch.amount; stats.hp = stats.maxHp; }
    else if (ch.reward === 'heal') { stats.hp = stats.maxHp; stats.mp = stats.maxMp; }

    showToast(`🎁 宝箱を開けた！ ${ch.label} を入手！`, '#ffd166');
    updateHud();
  }
}

function openNpcModal() {
  gameState = 'modal';
  npcModal.classList.remove('hidden');
  if (bossDefeated) {
    npcDialogue.textContent = 'おお、見事ヘドロ・リヴァイアサンを浄化してソチミルコ湖を救ってくれたのじゃな！これからもチナンパの恵みと湧き水を大切に守っていこう。';
  } else if (crystalsCollected >= 3) {
    npcDialogue.textContent = '3つの再生水晶が揃ったのじゃな！南西「ヘドロの澱み」の汚染バリアが解けておる。十分に浄化の力を高めてから挑むのじゃ！';
  } else {
    npcDialogue.textContent = `ようこそ、若きウーパーよ。ミニマップの青い印を頼りに、あと ${3 - crystalsCollected} つの「再生の水晶」を取り戻しておくれ。真珠があれば浄化の力を強めてやろう。`;
  }
  syncShopUI();
}

function syncShopUI() {
  shopPearls.textContent = String(stats.pearls);
  priceAtkEl.textContent = `${stats.shopAtkCost} 🫧`;
  priceHpEl.textContent = `${stats.shopHpCost} 🫧`;
  priceMpEl.textContent = `${stats.shopMpCost} 🫧`;
}

function closeModals() {
  npcModal.classList.add('hidden');
  helpModal.classList.add('hidden');
  storyLogModal.classList.add('hidden');
  if (gameState === 'modal') gameState = 'playing';
}

function openEnding() {
  gameState = 'ending';
  endingScreen.classList.remove('hidden');
  endLevel.textContent = `Lv.${stats.level}`;
  endKills.textContent = `${totalKills}体`;
  const m = Math.floor(playTime / 60);
  const s = String(Math.floor(playTime % 60)).padStart(2, '0');
  endTime.textContent = `${m}:${s}`;
}

// === HUD・ミニマップ更新 ===
function updateHud() {
  hudLevel.textContent = String(stats.level);
  hudMorphName.textContent = AXOLOTL_MORPHS[playerModel.morphKey].name;
  hudPearls.textContent = String(stats.pearls);

  hpFill.style.width = `${(stats.hp / stats.maxHp) * 100}%`;
  hpText.textContent = `${Math.ceil(stats.hp)}/${stats.maxHp}`;
  mpFill.style.width = `${(stats.mp / stats.maxMp) * 100}%`;
  mpText.textContent = `${Math.floor(stats.mp)}/${stats.maxMp}`;
  expFill.style.width = `${(stats.exp / stats.expNext) * 100}%`;
  expText.textContent = `${stats.exp}/${stats.expNext}`;

  // クエスト表示
  document.querySelectorAll('.c-slot').forEach((el, idx) => {
    const got = world.crystals[idx]?.collected;
    el.textContent = got ? '◆' : '◇';
    el.classList.toggle('collected', !!got);
  });

  if (bossDefeated) {
    questChapter.textContent = 'EPILOGUE';
    questText.textContent = '✨ 蘇ったソチミルコ湖を自由に泳ごう';
  } else if (crystalsCollected === 0) {
    questChapter.textContent = 'CHAPTER 1';
    questText.textContent = '北東のチナンパ運河でミオと浄化の水晶を探そう (0/3)';
  } else if (crystalsCollected === 1) {
    questChapter.textContent = 'CHAPTER 2';
    questText.textContent = '北西の古の石門でノクスと共生の水晶を探そう (1/3)';
  } else if (crystalsCollected === 2) {
    questChapter.textContent = 'CHAPTER 3';
    questText.textContent = '南東の湧き水洞窟でソラと湧き水の水晶を探そう (2/3)';
  } else {
    questChapter.textContent = 'FINAL CHAPTER';
    questText.textContent = '南西「ヘドロの澱み」で汚染源を浄化しよう！';
  }

  // スキル3解放
  const unlocked = stats.level >= 3;
  skillNovaBtn.classList.toggle('locked', !unlocked);
  novaCostEl.textContent = unlocked ? 'MP 28' : 'Lv3解放';

  // クールダウン表示
  updateCdBadge(cdDashEl, player.dashCd);
  updateCdBadge(cdHealEl, player.healCd);
  updateCdBadge(cdNovaEl, player.novaCd);

  // ボスHPバー
  const showBoss = bossEnemy && bossEnemy.alive && player.pos.distanceTo(bossEnemy.pos) < 38;
  bossBarWrap.classList.toggle('hidden', !showBoss);
  if (showBoss) {
    bossFill.style.width = `${(bossEnemy.hp / bossEnemy.maxHp) * 100}%`;
  }
}

function updateCdBadge(el, val) {
  if (val > 0.05) {
    el.classList.add('active');
    el.textContent = val.toFixed(1);
  } else {
    el.classList.remove('active');
  }
}

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = (w * 0.44) / WORLD_RADIUS;

  mmCtx.clearRect(0, 0, w, h);

  // 外枠円
  mmCtx.strokeStyle = 'rgba(130, 232, 245, 0.28)';
  mmCtx.lineWidth = 1.5;
  mmCtx.beginPath();
  mmCtx.arc(cx, cy, w * 0.45, 0, Math.PI * 2);
  mmCtx.stroke();

  const toMap = (x, z) => ({ x: cx + x * scale, y: cy + z * scale });

  // 癒やしの泉（中央）
  mmCtx.fillStyle = 'rgba(126, 242, 201, 0.45)';
  mmCtx.beginPath();
  mmCtx.arc(cx, cy, 5, 0, Math.PI * 2);
  mmCtx.fill();

  // 宝箱
  for (const ch of world.chests) {
    if (ch.opened) continue;
    const p = toMap(ch.pos.x, ch.pos.z);
    mmCtx.fillStyle = '#ffd166';
    mmCtx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
  }

  // ストーリー仲間NPC
  for (const npc of world.storyNpcs) {
    const p = toMap(npc.pos.x, npc.pos.z);
    mmCtx.fillStyle = '#7ef2c9';
    mmCtx.beginPath();
    mmCtx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // 碧の水晶
  for (const c of world.crystals) {
    if (c.collected) continue;
    const p = toMap(c.pos.x, c.pos.z);
    mmCtx.fillStyle = '#5ce1e6';
    mmCtx.beginPath();
    mmCtx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // 敵＆ボス
  for (const e of enemies) {
    if (!e.alive) continue;
    const p = toMap(e.pos.x, e.pos.z);
    mmCtx.fillStyle = e.isBoss ? '#ff4d79' : 'rgba(255, 145, 165, 0.72)';
    mmCtx.beginPath();
    mmCtx.arc(p.x, p.y, e.isBoss ? 5.2 : 2.3, 0, Math.PI * 2);
    mmCtx.fill();
  }

  // プレイヤー矢印
  const pp = toMap(player.pos.x, player.pos.z);
  mmCtx.save();
  mmCtx.translate(pp.x, pp.y);
  mmCtx.rotate(-player.yaw);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath();
  mmCtx.moveTo(0, -6);
  mmCtx.lineTo(4.2, 4.5);
  mmCtx.lineTo(-4.2, 4.5);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.restore();
}

// === イベント登録 ===
document.querySelectorAll('.morph-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.init();
    sound.playPickup();
    document.querySelectorAll('.morph-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    playerModel.setMorph(btn.dataset.morph);
  });
});

btnSound.addEventListener('click', () => {
  sound.init();
  btnSound.textContent = sound.toggleMute() ? '🔇' : '🔊';
});

btnHelp.addEventListener('click', () => {
  if (gameState === 'playing') {
    gameState = 'modal';
    helpModal.classList.remove('hidden');
  }
});
btnStoryLog.addEventListener('click', () => {
  if (gameState === 'playing') {
    gameState = 'modal';
    storyLogModal.classList.remove('hidden');
  }
});
btnCloseHelp.addEventListener('click', closeModals);
btnCloseNpc.addEventListener('click', closeModals);
btnCloseLog.addEventListener('click', closeModals);

buyAtkBtn.addEventListener('click', () => {
  if (stats.pearls < stats.shopAtkCost) return showToast('真珠が足りません！', '#ff8fa3');
  stats.pearls -= stats.shopAtkCost;
  stats.atk += 5;
  stats.shopAtkCost += 15;
  sound.playPickup();
  showToast('⚔️ 攻撃力が +5 アップ！', '#ffd166');
  syncShopUI();
  updateHud();
});

buyHpBtn.addEventListener('click', () => {
  if (stats.pearls < stats.shopHpCost) return showToast('真珠が足りません！', '#ff8fa3');
  stats.pearls -= stats.shopHpCost;
  stats.maxHp += 25;
  stats.hp = stats.maxHp;
  stats.shopHpCost += 15;
  sound.playHeal();
  showToast('💖 最大HP +25 & 全回復！', '#7ef2c9');
  syncShopUI();
  updateHud();
});

buyMpBtn.addEventListener('click', () => {
  if (stats.pearls < stats.shopMpCost) return showToast('真珠が足りません！', '#ff8fa3');
  stats.pearls -= stats.shopMpCost;
  stats.maxMp += 15;
  stats.mp = stats.maxMp;
  stats.shopMpCost += 15;
  sound.playHeal();
  showToast('💧 最大MP +15 & 全回復！', '#8ecaff');
  syncShopUI();
  updateHud();
});

btnStart.addEventListener('click', () => {
  sound.init();
  sound.playCrystal();
  document.body.classList.add('in-game');
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  btnHelp.classList.remove('hidden');
  btnStoryLog.classList.remove('hidden');
  updateHud();
  story.play('prologue', () => {
    showToast('🌿 まずは北東「チナンパの水草運河」でミオに会おう！', '#7ef2ff');
  });
});

btnContinue.addEventListener('click', () => {
  endingScreen.classList.add('hidden');
  gameState = 'playing';
});

btnRestart.addEventListener('click', () => {
  window.location.reload();
});

// スキルボタンのクリック
document.getElementById('skill-attack').addEventListener('click', doBubbleAttack);
document.getElementById('skill-dash').addEventListener('click', doSpiralDash);
document.getElementById('skill-heal').addEventListener('click', doLuminaHeal);
document.getElementById('skill-nova').addEventListener('click', doTidalNova);

// キーボード
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (gameState === 'story') {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
      e.preventDefault();
      story.advance();
    }
    return;
  }
  if (e.code === 'Escape') closeModals();
  if (gameState !== 'playing' && gameState !== 'modal') return;

  if (e.code === 'KeyF' || e.code === 'Enter') {
    handleInteract();
  } else if (gameState === 'playing') {
    if (e.code === 'KeyJ') doBubbleAttack();
    if (e.code === 'Digit1' || e.code === 'KeyK') doSpiralDash();
    if (e.code === 'Digit2' || e.code === 'KeyL') doLuminaHeal();
    if (e.code === 'Digit3' || e.code === 'KeyU') doTidalNova();
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// マウス操作（ドラッグでカメラ回転、クリックでバブル弾、右クリックでダッシュ）
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  sound.init();
  if (e.button === 2) {
    doSpiralDash();
    return;
  }
  isDragging = true;
  dragMoved = false;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!isDragging || gameState !== 'playing') return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
  camYaw -= dx * 0.0055;
  camPitch = Math.max(-0.15, Math.min(0.75, camPitch + dy * 0.004));
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('pointerup', (e) => {
  if (!isDragging) return;
  isDragging = false;
  if (!dragMoved && e.button === 0 && gameState === 'playing') {
    doBubbleAttack();
  }
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// === メインゲームループ ===
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  world.update(dt);
  story.update(dt);

  if (gameState === 'title') {
    // タイトル画面：順光でウーパーと癒やしの泉が美しく見える穏やかなカメラワーク
    const t = world.time;
    player.pos.set(
      Math.sin(t * 0.45) * 2.0,
      3.4 + Math.sin(t * 1.3) * 0.35,
      7.2 + Math.cos(t * 0.45) * 1.1
    );
    playerModel.group.position.copy(player.pos);
    playerModel.group.rotation.y = Math.PI * 0.18 + Math.sin(t * 0.45) * 0.28;
    playerModel.group.rotation.x = Math.cos(t * 1.3) * 0.06;
    playerModel.update(dt, 4.2);

    const camAngle = Math.sin(t * 0.22) * 0.42;
    camera.position.set(
      player.pos.x + Math.sin(camAngle) * 9.2,
      player.pos.y + 2.4 + Math.sin(t * 0.5) * 0.3,
      player.pos.z + Math.cos(camAngle) * 9.2
    );
    camera.lookAt(player.pos.x, player.pos.y + 0.15, player.pos.z - 1.2);
    // 斜め前上方から柔らかく当てて顔と外鰓を綺麗に照らす
    playerLight.position.set(player.pos.x + 2.5, player.pos.y + 3.2, player.pos.z + 3.8);
    renderer.render(scene, camera);
    return;
  }

  if (gameState === 'playing') {
    playTime += dt;

    // クールダウン・自然MP回復
    if (player.attackCd > 0) player.attackCd = Math.max(0, player.attackCd - dt);
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.healCd > 0) player.healCd = Math.max(0, player.healCd - dt);
    if (player.novaCd > 0) player.novaCd = Math.max(0, player.novaCd - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    stats.mp = Math.min(stats.maxMp, stats.mp + dt * 3.8);

    // Q / E カメラ回転
    if (keys['KeyQ']) camYaw += dt * 1.9;
    if (keys['KeyE']) camYaw -= dt * 1.9;

    // プレイヤー3D水中移動
    const moveForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const moveRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    const moveUp = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyC'] ? 1 : 0);

    const camFwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const camRight = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));

    const moveVec = new THREE.Vector3();
    moveVec.addScaledVector(camFwd, moveForward);
    moveVec.addScaledVector(camRight, moveRight);
    moveVec.y = moveUp * 0.85;

    if (player.dashTimer <= 0) {
      if (moveVec.lengthSq() > 0.001) {
        moveVec.normalize();
        const swimSpeed = 13.5;
        player.vel.lerp(moveVec.multiplyScalar(swimSpeed), Math.min(1, dt * 7.5));
        const targetYaw = Math.atan2(-moveVec.x, -moveVec.z);
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 10);
      } else {
        player.vel.multiplyScalar(Math.pow(0.08, dt));
      }
    }

    player.pos.addScaledVector(player.vel, dt);

    // ワールド境界＆海底・水面クランプ
    const dist2D = Math.hypot(player.pos.x, player.pos.z);
    if (dist2D > WORLD_RADIUS - 3) {
      const f = (WORLD_RADIUS - 3) / dist2D;
      player.pos.x *= f;
      player.pos.z *= f;
    }
    const minY = getTerrainHeight(player.pos.x, player.pos.z) + 1.25;
    if (player.pos.y < minY) player.pos.y = minY;
    if (player.pos.y > WATER_SURFACE_Y - 1.6) player.pos.y = WATER_SURFACE_Y - 1.6;

    // 癒やしの泉での自動回復
    if (player.pos.distanceTo(world.fountainPos) < 6.5) {
      if (stats.hp < stats.maxHp || stats.mp < stats.maxMp) {
        stats.hp = Math.min(stats.maxHp, stats.hp + dt * 24);
        stats.mp = Math.min(stats.maxMp, stats.mp + dt * 20);
      }
    }

    // 碧の水晶の取得チェック（取得時に記憶の回想シーンを再生！）
    for (const c of world.crystals) {
      if (c.collected) continue;
      if (player.pos.distanceTo(c.pos) < 3.6) {
        c.collected = true;
        c.group.visible = false;
        crystalsCollected += 1;
        sound.playCrystal();
        spawnRingEffect(c.pos, 0x7ef2ff, 12, 0.85);
        spawnBurst(c.pos, 0x7ef2ff, 20);
        updateHud();

        const isThird = crystalsCollected === 3;
        story.play(`crystal_${c.id}`, () => {
          showToast(`💎 「${c.name}」の力を取り戻した！ (${crystalsCollected}/3)`, '#7ef2ff');
          if (isThird) {
            world.unlockBossBarrier();
            story.play('seal_broken', () => {
              showToast('⚡ 南西「ヘドロの澱み」の汚染バリアが解かれた！', '#ff9ebb');
            });
          }
        });
        break;
      }
    }

    // 封印解除後、深淵の祭壇に近づいたらボス戦前イベントを再生
    if (crystalsCollected >= 3 && !bossIntroSeen && bossEnemy && bossEnemy.alive) {
      if (player.pos.distanceTo(bossEnemy.pos) < 28) {
        bossIntroSeen = true;
        story.play('boss_intro');
      }
    }

    // インタラクト対象チェック（長老・仲間NPC・宝箱）
    nearestInteract = null;
    if (player.pos.distanceTo(world.npcPos) < 6.0) {
      nearestInteract = { type: 'npc', label: '[F / Enter] 長老ルミナスと話す・強化ショップ' };
    } else {
      for (const npc of world.storyNpcs) {
        if (player.pos.distanceTo(npc.pos) < 5.2) {
          nearestInteract = { type: 'storyNpc', target: npc, label: `[F / Enter] ${npc.name} と話す` };
          break;
        }
      }
      if (!nearestInteract) {
        for (const ch of world.chests) {
          if (!ch.opened && player.pos.distanceTo(ch.pos) < 4.5) {
            nearestInteract = { type: 'chest', target: ch, label: '[F / Enter] 宝箱を開ける' };
            break;
          }
        }
      }
    }
    if (nearestInteract) {
      interactPrompt.textContent = nearestInteract.label;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }

    // エリア名更新
    areaBanner.textContent = getAreaName(player.pos.x, player.pos.z);

    // 敵の更新＆接触ダメージ
    const bossUnlocked = crystalsCollected >= 3;
    for (const e of enemies) {
      e.update(dt, player.pos, bossUnlocked, (origin, target) => {
        // ボスのエネルギー弾
        const dir = new THREE.Vector3().subVectors(target, origin).normalize();
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xff5c8a })
        );
        orb.position.copy(origin);
        scene.add(orb);
        projectiles.push({
          fromPlayer: false,
          mesh: orb,
          vel: dir.multiplyScalar(17.5),
          damage: e.atk,
          radius: 0.75,
          life: 3.0
        });
      });

      if (e.alive && (!e.isBoss || bossUnlocked)) {
        const d = e.pos.distanceTo(player.pos);
        if (d < e.radius + 1.15 && e.attackCd <= 0) {
          e.attackCd = 1.2;
          damagePlayer(e.atk);
        }
      }
    }

    // 弾の更新＆当たり判定
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      let hit = false;
      if (p.fromPlayer) {
        for (const e of enemies) {
          if (!e.alive || (e.isBoss && !bossUnlocked)) continue;
          if (p.mesh.position.distanceTo(e.pos) < e.radius + p.radius) {
            damageEnemy(e, p.damage);
            hit = true;
            break;
          }
        }
      } else {
        if (p.mesh.position.distanceTo(player.pos) < 1.2 + p.radius) {
          damagePlayer(p.damage);
          hit = true;
        }
      }

      if (hit || p.life <= 0) {
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // 3Dエフェクト更新
    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i];
      ef.age += dt;
      const t = ef.age / ef.duration;
      if (t >= 1) {
        scene.remove(ef.mesh);
        effects.splice(i, 1);
        continue;
      }
      if (ef.type === 'ring') {
        ef.mesh.scale.setScalar(1 + t * ef.maxScale);
        ef.mesh.material.opacity = (1 - t) * 0.85;
      } else {
        ef.mesh.position.addScaledVector(ef.vel, dt);
        ef.vel.multiplyScalar(0.94);
        ef.mesh.material.opacity = 1 - t;
      }
    }

    updateHud();
    drawMinimap();
  }

  // プレイヤーモデルの姿勢反映
  playerModel.group.position.copy(player.pos);
  playerModel.group.rotation.y = player.yaw;
  playerModel.group.rotation.x = THREE.MathUtils.clamp(player.vel.y * 0.035, -0.45, 0.45);
  playerModel.update(dt, player.vel.length());
  playerLight.position.copy(player.pos).add(new THREE.Vector3(0, 2.2, 0));

  // 三人称カメラ追従
  const camDist = 11.2;
  const desiredCam = new THREE.Vector3(
    player.pos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    player.pos.y + Math.sin(camPitch) * camDist + 2.2,
    player.pos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  const camFloor = getTerrainHeight(desiredCam.x, desiredCam.z) + 1.1;
  if (desiredCam.y < camFloor) desiredCam.y = camFloor;

  camera.position.lerp(desiredCam, Math.min(1, dt * 8.5));
  camera.lookAt(player.pos.x, player.pos.y + 0.65, player.pos.z);

  renderer.render(scene, camera);
}

animate();
