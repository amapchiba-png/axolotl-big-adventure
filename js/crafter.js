import * as THREE from 'three';
import { SoundManager } from './sound.js';
import { Axolotl3D } from './axolotl3d.js';
import {
  CrafterWorld3D,
  LAKE_RADIUS,
  WATER_TOP_Y,
  getFloorY,
  RESOURCE_DEFS,
  BUILDINGS,
  createBuildingMesh
} from './crafter-world.js';

const SAVE_KEY = 'axolotl_crafter_save_v1';

const STAGES = [
  {
    idx: 0,
    minLti: 0,
    name: 'STAGE 0: 濁った汚染湖',
    nextName: '澄み始める運河',
    nextLti: 150,
    commTitle: '📡 長老ルミナスより（任務開始）',
    commBody: 'ようこそソチミルコ湖再生計画へ！まずは周囲の「♻️プラ欠片」や「🪨鉱石」を採取し、「🫧エアレーター」や「💧プラ浄化機」を建ててLTI（湖再生指数）を上げよう。電力が足りなくなったら「🌀水流タービン」を建てるのじゃ！'
  },
  {
    idx: 1,
    minLti: 150,
    name: 'STAGE 1: 澄み始める運河',
    nextName: '水草の芽吹き',
    nextLti: 500,
    commTitle: '📡 水草守ミオより（水質改善！）',
    commBody: '見て！湖の濁りが少しずつ晴れて、水面から光が差し込み始めたよ！次は「🌱水草の種」を集めて伝統浮島「🌿チナンパ浮島」を作ってみて。生態系（Biomass）が一気に伸びるよ！'
  },
  {
    idx: 2,
    minLti: 500,
    name: 'STAGE 2: 水草の芽吹き',
    nextName: 'チナンパの復活',
    nextLti: 1200,
    commTitle: '📡 泉守ソラより（水草が復活！）',
    commBody: 'すごいよ！湖底から緑の水草が次々と芽吹いて揺れている！遠方の深場にある「💎清流クリスタル」や「🔋希少コア」を集めて、「❄️湧き水クーラー」や「☀️ソーラーブイ」を建てて水温を下げよう！'
  },
  {
    idx: 3,
    minLti: 1200,
    name: 'STAGE 3: チナンパの復活',
    nextName: '碧の楽園（完了）',
    nextLti: 2600,
    commTitle: '📡 記録官ノクスより（野生の仲間が帰還！）',
    commBody: 'サンゴが咲き始め、野生のウーパールーパーたちが湖に戻ってきたぞ！いよいよ最終段階だ。「🏡ウーパー保護ドーム」を建てて生態系を広げ、ソチミルコ湖を完全な「碧の楽園」へ導いてくれ！'
  },
  {
    idx: 4,
    minLti: 2600,
    name: 'STAGE 4: 碧の楽園 ✨',
    nextName: 'テラフォーミング完了！',
    nextLti: 2600,
    commTitle: '📡 湖のみんなより（再生完了！）',
    commBody: 'ありがとう！ソチミルコ湖は透き通るエメラルドブルーの楽園に生まれ変わったよ！これからも自由に施設を建てて、あなただけの理想のアクアリウム湖を作り続けてね。'
  }
];

// === DOM ===
const container = document.getElementById('canvas-container');
const titleScreen = document.getElementById('title-screen');
const hud = document.getElementById('hud');
const commsModal = document.getElementById('comms-modal');
const helpModal = document.getElementById('help-modal');
const victoryModal = document.getElementById('victory-modal');

const btnSound = document.getElementById('btn-sound');
const btnComms = document.getElementById('btn-comms');
const btnHelp = document.getElementById('btn-help');
const btnStart = document.getElementById('btn-start');
const btnCloseComms = document.getElementById('btn-close-comms');
const btnCloseHelp = document.getElementById('btn-close-help');
const btnResetSave = document.getElementById('btn-reset-save');
const btnKeepBuilding = document.getElementById('btn-keep-building');

const o2Fill = document.getElementById('o2-fill');
const o2Text = document.getElementById('o2-text');
const powerText = document.getElementById('power-text');
const powerBadge = document.getElementById('power-badge');

const invEls = {
  plastic: document.getElementById('inv-plastic'),
  mineral: document.getElementById('inv-mineral'),
  seed: document.getElementById('inv-seed'),
  crystal: document.getElementById('inv-crystal'),
  core: document.getElementById('inv-core')
};

const ltiStageEl = document.getElementById('lti-stage');
const ltiValueEl = document.getElementById('lti-value');
const ltiRateEl = document.getElementById('lti-rate');
const ltiProgressFill = document.getElementById('lti-progress-fill');
const ltiNextEl = document.getElementById('lti-next');
const mPurifyEl = document.getElementById('m-purify');
const mOxygenEl = document.getElementById('m-oxygen');
const mCoolingEl = document.getElementById('m-cooling');
const mBiomassEl = document.getElementById('m-biomass');
const nextUnlockEl = document.getElementById('next-unlock');

const centerPrompt = document.getElementById('center-prompt');
const buildModeBanner = document.getElementById('build-mode-banner');
const buildSelectedName = document.getElementById('build-selected-name');
const toastStack = document.getElementById('toast-stack');
const buildBar = document.getElementById('build-bar');
const commsList = document.getElementById('comms-list');

// === Three.js セットアップ ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x283022);
scene.fog = new THREE.FogExp2(0x283022, 0.029);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb8f4ff, 0x16282e, 1.3));
const sunLight = new THREE.DirectionalLight(0xd8fbff, 1.35);
sunLight.position.set(24, 52, 16);
scene.add(sunLight);

const playerLight = new THREE.PointLight(0x88f4ff, 2.0, 18);
scene.add(playerLight);

// === ゲームオブジェクト ===
const sound = new SoundManager();
const world = new CrafterWorld3D(scene);
const playerModel = new Axolotl3D('leucistic', { scale: 1.0 });
scene.add(playerModel.group);

// === ゲーム状態 ===
let gameState = 'title'; // 'title' | 'playing' | 'modal'
const state = {
  morph: 'leucistic',
  o2: 100,
  inv: { plastic: 3, mineral: 2, seed: 1, crystal: 0, core: 0 },
  metrics: { purify: 0, oxygen: 0, cooling: 0, biomass: 0 },
  stageIdx: 0,
  victoryShown: false,
  unlockedIds: ['turbine', 'aerator', 'filter'],
  comms: []
};

const player = {
  pos: new THREE.Vector3(0, 3.2, 7.5),
  vel: new THREE.Vector3(),
  yaw: 0
};

let camYaw = 0;
let camPitch = 0.3;
let isRightDrag = false;
let lastMouseX = 0;
let lastMouseY = 0;
const keys = {};

let nearestResource = null;
let selectedBuildId = null;
let ghostMesh = null;
let ghostPos = new THREE.Vector3();
let saveTimer = 0;
const effects = [];

// === ヘルパー ===
function getLti() {
  const m = state.metrics;
  return m.purify + m.oxygen + m.cooling + m.biomass;
}

function getPowerStats() {
  let prod = 10; // 中央拠点の基礎電力
  let cons = 0;
  for (const b of world.placedBuildings) {
    if (b.def.power >= 0) prod += b.def.power;
    else cons += -b.def.power;
  }
  const efficiency = cons <= prod ? 1.0 : 0.5;
  return { prod, cons, efficiency };
}

function getTotalRates() {
  const { efficiency } = getPowerStats();
  const r = { purify: 0, oxygen: 0, cooling: 0, biomass: 0 };
  for (const b of world.placedBuildings) {
    const mult = b.def.power < 0 ? efficiency : 1.0;
    r.purify += b.def.rates.purify * mult;
    r.oxygen += b.def.rates.oxygen * mult;
    r.cooling += b.def.rates.cooling * mult;
    r.biomass += b.def.rates.biomass * mult;
  }
  return r;
}

function showToast(text, color = '#aef9ff') {
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.style.color = color;
  el.textContent = text;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.35s ease';
    setTimeout(() => el.remove(), 360);
  }, 2800);
}

function pushComm(title, body, notify = true) {
  if (state.comms.some((c) => c.title === title)) return;
  state.comms.unshift({ title, body });
  renderComms();
  if (notify) {
    btnComms.classList.add('unread');
    showToast(`📡 新しい通信を受信: ${title}`, '#ffd166');
  }
}

function renderComms() {
  commsList.innerHTML = state.comms
    .map(
      (c) => `
      <div class="comm-entry">
        <div class="comm-head">${c.title}</div>
        <div class="comm-body">${c.body}</div>
      </div>`
    )
    .join('');
}

function spawnSpark(pos, color = 0x7ef2ff, count = 10) {
  const geo = new THREE.SphereGeometry(0.16, 6, 6);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    const vel = new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 6 + 1, (Math.random() - 0.5) * 7);
    scene.add(m);
    effects.push({ mesh: m, vel, age: 0, dur: 0.55 });
  }
}

// === ビルドバー構築＆更新 ===
function formatCost(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${RESOURCE_DEFS[k].icon}${v}`)
    .join(' ');
}

function canAfford(cost) {
  return Object.entries(cost).every(([k, v]) => (state.inv[k] || 0) >= v);
}

function spendCost(cost) {
  for (const [k, v] of Object.entries(cost)) {
    state.inv[k] -= v;
  }
}

function renderBuildBar() {
  const lti = getLti();
  buildBar.innerHTML = '';
  for (const b of BUILDINGS) {
    const unlocked = lti >= b.unlockLti || state.unlockedIds.includes(b.id);
    const btn = document.createElement('button');
    btn.className = 'build-slot';
    if (!unlocked) btn.classList.add('locked');
    if (selectedBuildId === b.id) btn.classList.add('selected');

    btn.innerHTML = `
      <span class="build-key">[${b.key}]</span>
      <span class="build-icon">${b.icon}</span>
      <span class="build-name">${b.name}</span>
      <span class="build-cost">${unlocked ? formatCost(b.cost) : `🔒 ${b.unlockLti} LTI`}</span>
    `;
    btn.title = `${b.name}: ${b.desc}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!unlocked) return showToast(`🔒 LTI ${b.unlockLti} で解放されます`, '#ffd166');
      selectBuild(selectedBuildId === b.id ? null : b.id);
    });
    buildBar.appendChild(btn);
  }
}

function selectBuild(id) {
  if (ghostMesh) {
    scene.remove(ghostMesh);
    ghostMesh = null;
  }
  selectedBuildId = id;
  if (id) {
    const def = BUILDINGS.find((b) => b.id === id);
    ghostMesh = createBuildingMesh(id, true);
    scene.add(ghostMesh);
    buildSelectedName.textContent = `${def.icon} ${def.name} (${def.desc})`;
    buildModeBanner.classList.remove('hidden');
  } else {
    buildModeBanner.classList.add('hidden');
  }
  renderBuildBar();
}

function tryPlaceSelectedBuilding() {
  if (!selectedBuildId || !ghostMesh) return;
  const def = BUILDINGS.find((b) => b.id === selectedBuildId);
  if (!def) return;
  if (!canAfford(def.cost)) {
    sound.playPlayerHurt();
    showToast(`資源が足りません！（必要: ${formatCost(def.cost)}）`, '#ff9ebb');
    return;
  }

  spendCost(def.cost);
  world.addPlacedBuilding(def.id, ghostPos.x, ghostPos.y, ghostPos.z);
  sound.playChest();
  spawnSpark(ghostPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x7ef2c9, 14);
  showToast(`🛠️ ${def.icon} ${def.name} を建設した！`, '#7ef2c9');
  if (def.spawnsFriend) {
    showToast('🫧 保護ドームに野生の仲間ウーパーがやってきた！', '#ffd166');
  }
  saveGame();
  renderBuildBar();
  updateHud();
}

function tryCollectNearest() {
  if (!nearestResource || nearestResource.collected) return;
  const rn = nearestResource;
  rn.collected = true;
  rn.mesh.visible = false;
  rn.respawnTimer = 28 + Math.random() * 16;

  state.inv[rn.type] = (state.inv[rn.type] || 0) + 1;
  sound.playPickup();
  spawnSpark(rn.pos, RESOURCE_DEFS[rn.type].color, 8);
  showToast(`${RESOURCE_DEFS[rn.type].icon} ${RESOURCE_DEFS[rn.type].name} +1`, '#aef9ff');
  updateHud();
}

// === セーブ＆ロード ===
function saveGame() {
  try {
    const payload = {
      morph: state.morph,
      inv: state.inv,
      metrics: state.metrics,
      stageIdx: state.stageIdx,
      victoryShown: state.victoryShown,
      unlockedIds: state.unlockedIds,
      buildings: world.placedBuildings.map((b) => ({
        id: b.typeId,
        x: b.pos.x,
        y: b.pos.y,
        z: b.pos.z
      }))
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.morph) {
      state.morph = data.morph;
      playerModel.setMorph(data.morph);
    }
    if (data.inv) Object.assign(state.inv, data.inv);
    if (data.metrics) Object.assign(state.metrics, data.metrics);
    if (typeof data.stageIdx === 'number') state.stageIdx = data.stageIdx;
    if (data.victoryShown) state.victoryShown = true;
    if (Array.isArray(data.unlockedIds)) state.unlockedIds = data.unlockedIds;
    if (Array.isArray(data.buildings)) {
      for (const b of data.buildings) {
        world.addPlacedBuilding(b.id, b.x, b.y, b.z);
      }
    }
    for (let i = 0; i <= state.stageIdx; i++) {
      pushComm(STAGES[i].commTitle, STAGES[i].commBody, false);
    }
    return true;
  } catch {
    return false;
  }
}

// === HUD 更新 ===
function updateHud() {
  o2Fill.style.width = `${state.o2}%`;
  o2Fill.classList.toggle('low', state.o2 < 28);
  o2Text.textContent = `${Math.ceil(state.o2)}%`;

  const pwr = getPowerStats();
  powerText.textContent = `${pwr.cons} / ${pwr.prod} kW`;
  powerBadge.textContent = pwr.efficiency < 1 ? '電力不足' : '正常';
  powerBadge.className = `power-badge ${pwr.efficiency < 1 ? 'low' : 'ok'}`;

  for (const k of Object.keys(invEls)) {
    invEls[k].textContent = String(state.inv[k] || 0);
  }

  const lti = getLti();
  const rates = getTotalRates();
  const totalRate = rates.purify + rates.oxygen + rates.cooling + rates.biomass;

  const st = STAGES[state.stageIdx];
  ltiStageEl.textContent = st.name;
  ltiValueEl.textContent = lti.toFixed(1);
  ltiRateEl.textContent = `+${totalRate.toFixed(1)} /秒`;

  if (state.stageIdx < STAGES.length - 1) {
    const span = st.nextLti - st.minLti;
    const pct = Math.max(0, Math.min(100, ((lti - st.minLti) / span) * 100));
    ltiProgressFill.style.width = `${pct}%`;
    ltiNextEl.textContent = `次の変化: ${st.nextName} (${st.nextLti} LTI)`;
  } else {
    ltiProgressFill.style.width = '100%';
    ltiNextEl.textContent = '✨ ソチミルコ湖テラフォーミング完了！';
  }

  mPurifyEl.textContent = state.metrics.purify.toFixed(1);
  mOxygenEl.textContent = state.metrics.oxygen.toFixed(1);
  mCoolingEl.textContent = state.metrics.cooling.toFixed(1);
  mBiomassEl.textContent = state.metrics.biomass.toFixed(1);

  const nextLocked = BUILDINGS.find((b) => !state.unlockedIds.includes(b.id) && lti < b.unlockLti);
  nextUnlockEl.textContent = nextLocked
    ? `🔓 次解放: ${nextLocked.icon} ${nextLocked.name} (${nextLocked.unlockLti} LTI)`
    : '🎉 全ブループリント解放済み！';
}

// === イベント ===
document.querySelectorAll('.morph-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.init();
    sound.playPickup();
    document.querySelectorAll('.morph-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.morph = btn.dataset.morph;
    playerModel.setMorph(state.morph);
  });
});

btnSound.addEventListener('click', () => {
  sound.init();
  btnSound.textContent = sound.toggleMute() ? '🔇' : '🔊';
});

btnComms.addEventListener('click', () => {
  if (gameState !== 'playing') return;
  gameState = 'modal';
  btnComms.classList.remove('unread');
  commsModal.classList.remove('hidden');
});
btnCloseComms.addEventListener('click', () => {
  commsModal.classList.add('hidden');
  gameState = 'playing';
});

btnHelp.addEventListener('click', () => {
  if (gameState !== 'playing') return;
  gameState = 'modal';
  helpModal.classList.remove('hidden');
});
btnCloseHelp.addEventListener('click', () => {
  helpModal.classList.add('hidden');
  gameState = 'playing';
});

btnResetSave.addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  window.location.reload();
});

btnKeepBuilding.addEventListener('click', () => {
  victoryModal.classList.add('hidden');
  gameState = 'playing';
});

btnStart.addEventListener('click', () => {
  sound.init();
  sound.playCrystal();
  const loaded = loadGame();
  if (!loaded) {
    pushComm(STAGES[0].commTitle, STAGES[0].commBody, true);
  }
  gameState = 'playing';
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  btnComms.classList.remove('hidden');
  btnHelp.classList.remove('hidden');
  renderBuildBar();
  updateHud();
});

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (gameState !== 'playing') return;
  if (e.code === 'Escape') selectBuild(null);
  if (e.code === 'KeyF' || e.code === 'Enter') {
    if (selectedBuildId) tryPlaceSelectedBuilding();
    else tryCollectNearest();
  }
  // 1〜7 で建築選択
  const match = /^Digit([1-7])$/.exec(e.code);
  if (match) {
    const idx = Number(match[1]) - 1;
    const b = BUILDINGS[idx];
    if (b && (getLti() >= b.unlockLti || state.unlockedIds.includes(b.id))) {
      selectBuild(selectedBuildId === b.id ? null : b.id);
    }
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  sound.init();
  if (e.button === 2) {
    if (selectedBuildId) {
      selectBuild(null);
      return;
    }
    isRightDrag = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    return;
  }
  if (e.button === 0) {
    if (selectedBuildId) tryPlaceSelectedBuilding();
    else tryCollectNearest();
  }
});

window.addEventListener('pointermove', (e) => {
  if (!isRightDrag || gameState !== 'playing') return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  camYaw -= dx * 0.0055;
  camPitch = Math.max(-0.15, Math.min(0.75, camPitch + dy * 0.004));
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('pointerup', () => {
  isRightDrag = false;
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// === メインループ ===
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  const lti = getLti();
  const progress = Math.min(1, lti / 2600);
  world.update(dt, progress);

  if (gameState === 'title') {
    const t = world.time;
    player.pos.set(Math.sin(t * 0.5) * 2.2, 3.6 + Math.sin(t * 1.3) * 0.35, 7.5);
    playerModel.group.position.copy(player.pos);
    playerModel.group.rotation.y = Math.cos(t * 0.5) * 0.35;
    playerModel.update(dt, 4.0);
    camera.position.set(Math.sin(t * 0.25) * 9, 6.2, 7.5 + Math.cos(t * 0.25) * 9);
    camera.lookAt(player.pos);
    playerLight.position.copy(player.pos).add(new THREE.Vector3(0, 2, 0));
    renderer.render(scene, camera);
    return;
  }

  if (gameState === 'playing') {
    // 1. テラフォーミング数値の自動増加
    const rates = getTotalRates();
    state.metrics.purify += rates.purify * dt;
    state.metrics.oxygen += rates.oxygen * dt;
    state.metrics.cooling += rates.cooling * dt;
    state.metrics.biomass += rates.biomass * dt;

    const newLti = getLti();

    // ブループリント解放チェック
    let unlockedChanged = false;
    for (const b of BUILDINGS) {
      if (!state.unlockedIds.includes(b.id) && newLti >= b.unlockLti) {
        state.unlockedIds.push(b.id);
        unlockedChanged = true;
        sound.playLevelUp();
        showToast(`🔓 新レシピ解放: ${b.icon} ${b.name}！`, '#ffd166');
      }
    }
    if (unlockedChanged) renderBuildBar();

    // ステージ昇格チェック
    while (state.stageIdx < STAGES.length - 1 && newLti >= STAGES[state.stageIdx + 1].minLti) {
      state.stageIdx += 1;
      const st = STAGES[state.stageIdx];
      sound.playCrystal();
      pushComm(st.commTitle, st.commBody, true);
      showToast(`✨ ${st.name} に到達！湖が変化しています！`, '#7ef2c9');
      saveGame();

      if (state.stageIdx === STAGES.length - 1 && !state.victoryShown) {
        state.victoryShown = true;
        sound.playVictory();
        victoryModal.classList.remove('hidden');
        gameState = 'modal';
      }
    }

    // 2. カメラ回転＆3D水中移動
    if (keys['KeyQ']) camYaw += dt * 1.9;
    if (keys['KeyE']) camYaw -= dt * 1.9;

    const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const right = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    const up = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyC'] ? 1 : 0);

    const camFwd = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
    const camRight = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
    const move = new THREE.Vector3();
    move.addScaledVector(camFwd, fwd);
    move.addScaledVector(camRight, right);
    move.y = up * 0.85;

    if (move.lengthSq() > 0.001) {
      move.normalize();
      player.vel.lerp(move.multiplyScalar(14.0), Math.min(1, dt * 7.5));
      const targetYaw = Math.atan2(-move.x, -move.z);
      let diff = targetYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 10);
    } else {
      player.vel.multiplyScalar(Math.pow(0.08, dt));
    }

    player.pos.addScaledVector(player.vel, dt);
    const d2 = Math.hypot(player.pos.x, player.pos.z);
    if (d2 > LAKE_RADIUS - 3) {
      const f = (LAKE_RADIUS - 3) / d2;
      player.pos.x *= f;
      player.pos.z *= f;
    }
    const minY = getFloorY(player.pos.x, player.pos.z) + 1.25;
    if (player.pos.y < minY) player.pos.y = minY;
    if (player.pos.y > WATER_TOP_Y - 1.4) player.pos.y = WATER_TOP_Y - 1.4;

    // 3. 酸素（O2）サバイバル
    let nearO2 = player.pos.y > WATER_TOP_Y - 4.0 || player.pos.distanceTo(world.basePos) < 7.5;
    if (!nearO2) {
      for (const b of world.placedBuildings) {
        if (b.def.o2Refill && player.pos.distanceTo(b.pos) < 8.5) {
          nearO2 = true;
          break;
        }
      }
    }
    if (nearO2) {
      state.o2 = Math.min(100, state.o2 + dt * 32);
    } else {
      const drain = Math.max(1.1, 2.6 - progress * 1.4); // 湖がきれいになると呼吸が楽になる！
      state.o2 = Math.max(0, state.o2 - dt * drain);
      if (state.o2 <= 0) {
        state.o2 = 100;
        player.pos.set(0, 3.2, 7.5);
        player.vel.set(0, 0, 0);
        showToast('🫧 酸素が少なくなり、中央の保護拠点へ帰還した！', '#7ef2ff');
      }
    }

    // 4. 最寄り資源の探索
    nearestResource = null;
    let bestD = 5.4;
    for (const rn of world.resourceNodes) {
      if (rn.collected) continue;
      const d = player.pos.distanceTo(rn.pos);
      if (d < bestD) {
        bestD = d;
        nearestResource = rn;
      }
    }
    if (!selectedBuildId && nearestResource) {
      const def = RESOURCE_DEFS[nearestResource.type];
      centerPrompt.textContent = `[左クリック / F] ${def.icon} ${def.name} を採取`;
      centerPrompt.classList.remove('hidden');
    } else {
      centerPrompt.classList.add('hidden');
    }

    // 5. 建築ゴースト位置更新（プレイヤー前方の湖底にスナップ）
    if (ghostMesh) {
      const fwdDir = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      const gx = player.pos.x + fwdDir.x * 5.2;
      const gz = player.pos.z + fwdDir.z * 5.2;
      const gy = getFloorY(gx, gz);
      ghostPos.set(gx, gy, gz);
      ghostMesh.position.copy(ghostPos);
    }

    // 6. エフェクト更新＆オートセーブ
    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i];
      ef.age += dt;
      if (ef.age >= ef.dur) {
        scene.remove(ef.mesh);
        effects.splice(i, 1);
        continue;
      }
      ef.mesh.position.addScaledVector(ef.vel, dt);
      ef.vel.multiplyScalar(0.93);
      ef.mesh.material.opacity = 1 - ef.age / ef.dur;
    }

    saveTimer += dt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      saveGame();
    }

    updateHud();
  }

  // プレイヤーモデル＆三人称カメラ
  playerModel.group.position.copy(player.pos);
  playerModel.group.rotation.y = player.yaw;
  playerModel.group.rotation.x = THREE.MathUtils.clamp(player.vel.y * 0.035, -0.45, 0.45);
  playerModel.update(dt, player.vel.length());
  playerLight.position.copy(player.pos).add(new THREE.Vector3(0, 2.2, 0));

  const camDist = 11.2;
  const desiredCam = new THREE.Vector3(
    player.pos.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    player.pos.y + Math.sin(camPitch) * camDist + 2.2,
    player.pos.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  const camFloor = getFloorY(desiredCam.x, desiredCam.z) + 1.0;
  if (desiredCam.y < camFloor) desiredCam.y = camFloor;

  camera.position.lerp(desiredCam, Math.min(1, dt * 8.5));
  camera.lookAt(player.pos.x, player.pos.y + 0.65, player.pos.z);

  renderer.render(scene, camera);
}

animate();
