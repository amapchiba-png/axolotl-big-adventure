import * as THREE from 'three';
import { SoundManager } from './sound.js';
import { PhysicsWorld } from './physics.js';
import {
  PlanetWorld3D,
  PLANET_RADIUS,
  GRID_SIZE,
  getTerrainY,
  getBiomeName,
  RESOURCE_DEFS,
  BUILDINGS,
  createBuildingMesh,
  createRealisticResourceMesh,
  buildRealisticEnvironment
} from './planet-world.js';
import { OnlineManager } from './online.js';

const SAVE_KEY = 'axolotl_planet_crafter_v2';

const STAGES = [
  {
    idx: 0,
    minTi: 0,
    name: 'STAGE 0: 荒涼とした赤い惑星',
    nextName: '青い空の誕生',
    nextTi: 160,
    commTitle: '📡 地球脱出船より（惑星アクア・ノヴァ着陸）',
    commBody: '地球から無事脱出し、新天地「アクア・ノヴァ」に着陸したぞ！ここはまだ水も酸素もない乾いた星だ。まずは「⚙️チタン」「❄️氷塊」「🫧酸素鉱」を集め、「🌀風力タービン」「🔥氷融解ヒーター」「🫧大気酸素機」を建てて星を温めよう！'
  },
  {
    idx: 1,
    minTi: 160,
    name: 'STAGE 1: 青い空の誕生',
    nextName: '恵みの雨と湖の誕生',
    nextTi: 520,
    commTitle: '📡 開拓本部より（大気と青い空！）',
    commBody: '空が赤茶色から青く変わり始めた！次は「💧大気凝縮機」を建てて水量を増やそう。もうすぐ雨が降り出し、低いクレーター盆地に本物の「湖」が誕生するぞ！'
  },
  {
    idx: 2,
    minTi: 520,
    name: 'STAGE 2: 恵みの雨と湖の誕生',
    nextName: '苔と水草の芽吹き',
    nextTi: 1250,
    commTitle: '📡 水草班より（湖が誕生した！）',
    commBody: '雨が降り、クレーターに透き通る湖が生まれたよ！水の中へ潜れば3Dで自由に泳げるんだ。「🌱胞子カプセル」を集めて「🌿水草ドーム」を建て、陸にも水底にも緑を増やそう！'
  },
  {
    idx: 3,
    minTi: 1250,
    name: 'STAGE 3: 苔と水草の芽吹き',
    nextName: 'ウーパーの楽園惑星（完了）',
    nextTi: 2600,
    commTitle: '📡 移住船団より（緑の大地と仲間たち！）',
    commBody: '陸に木々が育ち、湖底に水草が揺れている！遠くにある「💎イリジウム熱核」を集めて「🏡ウーパー移住基地」を建てよう。地球から仲間ウーパーたちが続々と移住してくるぞ！'
  },
  {
    idx: 4,
    minTi: 2600,
    name: 'STAGE 4: ウーパーの楽園惑星 ✨',
    nextName: '惑星テラフォーミング完了！',
    nextTi: 2600,
    commTitle: '📡 新天地アクア・ノヴァ宣言',
    commBody: 'おめでとう！乾いた赤い星は、青い空・豊かな湖・緑の陸地を持つウーパーたちの楽園へ生まれ変わった！これからもオンラインの仲間と一緒に自由な開拓を楽しもう！'
  }
];

// === DOM ===
const container = document.getElementById('canvas-container');
const underwaterTint = document.getElementById('underwater-tint');
const crosshair = document.getElementById('crosshair');
const titleScreen = document.getElementById('title-screen');
const hud = document.getElementById('hud');
const onlineModal = document.getElementById('online-modal');
const commsModal = document.getElementById('comms-modal');
const helpModal = document.getElementById('help-modal');
const victoryModal = document.getElementById('victory-modal');

const btnRefresh = document.getElementById('btn-refresh');
const btnTitleRefresh = document.getElementById('btn-title-refresh');
const btnOnline = document.getElementById('btn-online');
const btnComms = document.getElementById('btn-comms');
const btnHelp = document.getElementById('btn-help');
const btnSound = document.getElementById('btn-sound');
const btnStart = document.getElementById('btn-start');
const btnCloseOnline = document.getElementById('btn-close-online');
const btnCloseComms = document.getElementById('btn-close-comms');
const btnCloseHelp = document.getElementById('btn-close-help');
const btnResetSave = document.getElementById('btn-reset-save');
const btnKeepBuilding = document.getElementById('btn-keep-building');

const envBadge = document.getElementById('env-badge');
const onlinePill = document.getElementById('online-pill');
const onlineCountEl = document.getElementById('online-count');
const o2Fill = document.getElementById('o2-fill');
const o2Text = document.getElementById('o2-text');
const powerText = document.getElementById('power-text');
const powerBadge = document.getElementById('power-badge');

const invEls = {
  ice: document.getElementById('inv-ice'),
  titanium: document.getElementById('inv-titanium'),
  cobalt: document.getElementById('inv-cobalt'),
  silicon: document.getElementById('inv-silicon'),
  seed: document.getElementById('inv-seed'),
  iridium: document.getElementById('inv-iridium')
};

const ltiStageEl = document.getElementById('lti-stage');
const ltiValueEl = document.getElementById('lti-value');
const ltiRateEl = document.getElementById('lti-rate');
const ltiProgressFill = document.getElementById('lti-progress-fill');
const ltiNextEl = document.getElementById('lti-next');
const mHeatEl = document.getElementById('m-heat');
const mOxygenEl = document.getElementById('m-oxygen');
const mWaterEl = document.getElementById('m-water');
const mBiomassEl = document.getElementById('m-biomass');
const nextUnlockEl = document.getElementById('next-unlock');

const compassDir = document.getElementById('compass-dir');
const compassBiome = document.getElementById('compass-biome');
const compassCoords = document.getElementById('compass-coords');
const lockHint = document.getElementById('lock-hint');
const centerPrompt = document.getElementById('center-prompt');
const buildModeBanner = document.getElementById('build-mode-banner');
const buildSelectedName = document.getElementById('build-selected-name');
const toastStack = document.getElementById('toast-stack');
const buildBar = document.getElementById('build-bar');
const commsList = document.getElementById('comms-list');
const chatFeed = document.getElementById('chat-feed');

// オンラインモーダル要素
const playerNameInput = document.getElementById('player-name-input');
const btnHostRoom = document.getElementById('btn-host-room');
const roomCodeBox = document.getElementById('room-code-box');
const myRoomCodeEl = document.getElementById('my-room-code');
const btnCopyCode = document.getElementById('btn-copy-code');
const joinCodeInput = document.getElementById('join-code-input');
const btnJoinRoom = document.getElementById('btn-join-room');
const onlineStatusEl = document.getElementById('online-status');
const onlineChatRow = document.getElementById('online-chat-row');
const chatInput = document.getElementById('chat-input');
const btnSendChat = document.getElementById('btn-send-chat');

// === Three.js シーン ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7c412d);
scene.fog = new THREE.FogExp2(0x7c412d, 0.011);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.12, 680);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffe9d6, 0x242126, 1.25));
const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.7);
sunLight.position.set(55, 85, 38);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 220;
const d = 90;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// === 一人称の手元マルチツール（カメラ右下に追従するウーパーの手＆ツール） ===
const handGroup = new THREE.Group();
handGroup.position.set(0.36, -0.32, -0.58);

const paw = new THREE.Mesh(
  new THREE.SphereGeometry(0.085, 12, 10),
  new THREE.MeshStandardMaterial({ color: 0xfac8d6, roughness: 0.45 })
);
paw.scale.set(1.0, 0.78, 1.25);
paw.position.set(0.03, -0.05, 0.08);
handGroup.add(paw);

const toolBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.045, 0.06, 0.34, 10),
  new THREE.MeshStandardMaterial({ color: 0xdce8f0, metalness: 0.4, roughness: 0.3 })
);
toolBody.rotation.x = Math.PI / 2;
handGroup.add(toolBody);

const toolTip = new THREE.Mesh(
  new THREE.SphereGeometry(0.048, 10, 10),
  new THREE.MeshBasicMaterial({ color: 0x5ce1e6 })
);
toolTip.position.set(0, 0, -0.18);
handGroup.add(toolTip);

camera.add(handGroup);
handGroup.visible = false;

let toolRecoil = 0;

// === 物理ベース環境反射マップ（現実の空と太陽を反射） ===
buildRealisticEnvironment(renderer, scene);

// === ゲームオブジェクト ===
const sound = new SoundManager();
const physics = new PhysicsWorld(getTerrainY);
const world = new PlanetWorld3D(scene, physics);

// 蹴って転がせる＆水に浮く物理氷塊・小石を初期配置
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const r = 7 + Math.random() * 18;
  const px = Math.cos(a) * r;
  const pz = Math.sin(a) * r;
  const py = getTerrainY(px, pz) + 1.5;
  const type = i % 2 === 0 ? 'ice' : 'titanium';
  world.spawnResource(type, new THREE.Vector3(px, py, pz), new THREE.Vector3(0, 0.5, 0));
}

// === ゲーム状態 ===
let gameState = 'title'; // 'title' | 'playing' | 'modal'
const state = {
  morph: 'leucistic',
  o2: 100,
  inv: { ice: 2, titanium: 4, cobalt: 2, silicon: 1, seed: 1, iridium: 0 },
  metrics: { heat: 0, oxygen: 0, water: 0, biomass: 0 },
  stageIdx: 0,
  victoryShown: false,
  unlockedIds: ['foundation', 'stairs', 'habitat', 'wind', 'heater', 'vegetube'],
  comms: []
};

const player = {
  pos: new THREE.Vector3(0, getTerrainY(0, 4) + 0.1, 4),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: -0.08,
  onGround: true,
  inWater: false
};

const keys = {};
let isPointerLocked = false;
let isRightDrag = false;
let lastMouseX = 0;
let lastMouseY = 0;

let aimedResource = null;
let selectedBuildId = null;
let ghostMesh = null;
let ghostPos = new THREE.Vector3();
let buildYaw = 0;
let gridSnapEnabled = true;
let saveTimer = 0;
const effects = [];
const raycaster = new THREE.Raycaster();

// === オンラインマルチプレイ ===
const online = new OnlineManager(scene, {
  onBuild: (b) => {
    world.addPlacedBuilding(b.id, b.x, b.y, b.z, b.yaw || 0);
    sound.playChest();
    showToast(`🌐 仲間が設備を建設しました！`, '#7ef2c9');
    updateHud();
  },
  onSyncState: (remoteState) => {
    if (!remoteState) return;
    if (remoteState.metrics) {
      state.metrics.heat = Math.max(state.metrics.heat, remoteState.metrics.heat || 0);
      state.metrics.oxygen = Math.max(state.metrics.oxygen, remoteState.metrics.oxygen || 0);
      state.metrics.water = Math.max(state.metrics.water, remoteState.metrics.water || 0);
      state.metrics.biomass = Math.max(state.metrics.biomass, remoteState.metrics.biomass || 0);
    }
    if (Array.isArray(remoteState.buildings)) {
      for (const b of remoteState.buildings) {
        const exists = world.placedBuildings.some(
          (pb) => pb.typeId === b.id && pb.pos.distanceTo(new THREE.Vector3(b.x, b.y, b.z)) < 0.8
        );
        if (!exists) world.addPlacedBuilding(b.id, b.x, b.y, b.z, b.yaw || 0);
      }
    }
    renderBuildBar();
    updateHud();
    showToast('🌐 ホストの惑星データを同期しました！', '#7ef2ff');
  },
  onChat: (sender, text) => {
    chatFeed.classList.remove('hidden');
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.textContent = `${sender}: ${text}`;
    chatFeed.appendChild(div);
    while (chatFeed.children.length > 5) chatFeed.firstChild.remove();
  },
  onStatus: (text, code) => {
    onlineStatusEl.textContent = text;
    if (code) {
      myRoomCodeEl.textContent = code;
      roomCodeBox.classList.remove('hidden');
      onlineChatRow.classList.remove('hidden');
    }
    const cnt = online.getPlayerCount();
    onlineCountEl.textContent = String(cnt);
    onlinePill.classList.toggle('hidden', !code && cnt <= 1);
  },
  getFullState: () => ({
    metrics: state.metrics,
    buildings: world.placedBuildings.map((b) => ({
      id: b.typeId,
      x: b.pos.x,
      y: b.pos.y,
      z: b.pos.z,
      yaw: b.yaw || 0
    }))
  })
});

// === 更新ボタン（キャッシュ回避リロード） ===
function forceRefreshGame() {
  saveGame();
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.href = url.toString();
}
btnRefresh.addEventListener('click', forceRefreshGame);
btnTitleRefresh.addEventListener('click', forceRefreshGame);

// === ヘルパー ===
function getTi() {
  const m = state.metrics;
  return m.heat + m.oxygen + m.water + m.biomass;
}

function getPowerStats() {
  let prod = 12; // 宇宙ポッドの基礎電力
  let cons = 0;
  for (const b of world.placedBuildings) {
    if (b.def.power >= 0) prod += b.def.power;
    else cons += -b.def.power;
  }
  return { prod, cons, efficiency: cons <= prod ? 1.0 : 0.5 };
}

function getTotalRates() {
  const { efficiency } = getPowerStats();
  const r = { heat: 0, oxygen: 0, water: 0, biomass: 0 };
  for (const b of world.placedBuildings) {
    const mult = b.def.power < 0 ? efficiency : 1.0;
    r.heat += b.def.rates.heat * mult;
    r.oxygen += b.def.rates.oxygen * mult;
    r.water += b.def.rates.water * mult;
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
  }, 2600);
}

function pushComm(title, body, notify = true) {
  if (state.comms.some((c) => c.title === title)) return;
  state.comms.unshift({ title, body });
  commsList.innerHTML = state.comms
    .map((c) => `<div class="comm-entry"><div class="comm-head">${c.title}</div><div class="comm-body">${c.body}</div></div>`)
    .join('');
  if (notify) {
    btnComms.classList.add('unread');
    showToast(`📡 通信受信: ${title}`, '#ffd166');
  }
}

function spawnSpark(pos, color = 0x7ef2ff, count = 10) {
  const geo = new THREE.SphereGeometry(0.15, 6, 6);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    const vel = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5 + 1, (Math.random() - 0.5) * 6);
    scene.add(m);
    effects.push({ mesh: m, vel, age: 0, dur: 0.5 });
  }
}

// === ビルドバー ===
function formatCost(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `${RESOURCE_DEFS[k].icon}${v}`)
    .join(' ');
}

function canAfford(cost) {
  return Object.entries(cost).every(([k, v]) => (state.inv[k] || 0) >= v);
}

function spendCost(cost) {
  for (const [k, v] of Object.entries(cost)) state.inv[k] -= v;
}

function renderBuildBar() {
  const ti = getTi();
  buildBar.innerHTML = '';
  for (const b of BUILDINGS) {
    const unlocked = ti >= b.unlockTi || state.unlockedIds.includes(b.id);
    const btn = document.createElement('button');
    btn.className = 'build-slot';
    if (!unlocked) btn.classList.add('locked');
    if (selectedBuildId === b.id) btn.classList.add('selected');

    btn.innerHTML = `
      <span class="build-key">[${b.key}]</span>
      <span class="build-icon">${b.icon}</span>
      <span class="build-name">${b.name}</span>
      <span class="build-cost">${unlocked ? formatCost(b.cost) : `🔒 ${b.unlockTi} Ti`}</span>
    `;
    btn.title = `${b.name}: ${b.desc}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!unlocked) return showToast(`🔒 ${b.unlockTi} Ti で解放されます`, '#ffd166');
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
    showToast(`資源不足！（必要: ${formatCost(def.cost)}）`, '#ff9ebb');
    return;
  }
  spendCost(def.cost);
  world.addPlacedBuilding(def.id, ghostPos.x, ghostPos.y, ghostPos.z, buildYaw);
  online.broadcastBuild({ id: def.id, x: ghostPos.x, y: ghostPos.y, z: ghostPos.z, yaw: buildYaw });
  toolRecoil = 0.22;
  sound.playChest();
  spawnSpark(ghostPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x7ef2c9, 14);
  showToast(`🛠️ ${def.icon} ${def.name} を建設した！`, '#7ef2c9');
  saveGame();
  renderBuildBar();
  updateHud();
}

function tryCollectAimed() {
  if (!aimedResource || aimedResource.collected) return;
  const rn = aimedResource;
  rn.collected = true;
  rn.mesh.visible = false;
  if (rn.body) {
    physics.removeDynamicBody(rn.body);
    rn.body = null;
  }
  rn.respawnTimer = 26 + Math.random() * 14;
  state.inv[rn.type] = (state.inv[rn.type] || 0) + 1;
  toolRecoil = 0.2;
  sound.playPickup();
  spawnSpark(rn.pos, RESOURCE_DEFS[rn.type].color, 8);
  showToast(`${RESOURCE_DEFS[rn.type].icon} ${RESOURCE_DEFS[rn.type].name} +1`, '#aef9ff');
  updateHud();
}

// [G] 物理投擲：氷塊や鉱石を放物線投擲（地面でバウンド・坂道を転がり・湖に浮く！）
function throwPhysicsItem() {
  if (gameState !== 'playing') return;
  sound.init();
  sound.playBubbleShot();
  toolRecoil = 0.24;

  const look = new THREE.Vector3();
  camera.getWorldDirection(look);
  const startPos = camera.position.clone().addScaledVector(look, 1.5);
  const throwVel = look.multiplyScalar(17.5).add(new THREE.Vector3(0, 4.5, 0));

  const type = state.inv.ice > 0 ? 'ice' : 'titanium';
  const node = world.spawnResource(type, startPos, throwVel);
  if (node && node.body) {
    node.body.onSplash = (p) => {
      sound.playPickup();
      spawnSpark(p, 0x9ef7ff, 12);
    };
  }
  showToast('❄️ 物理アイテムを投げた！（水に浮いて転がります）', '#9ef7ff');
}

// [M] リアル隕石落下イベント（放物線落下→着弾爆発→物理資源が飛び散る！）
function triggerMeteorEvent() {
  if (gameState !== 'playing') return;
  sound.init();
  sound.playNova();
  showToast('☄️ 隕石接近！上空から資源隕石が落下中！', '#ffd166');

  const ang = Math.random() * Math.PI * 2;
  const dist = 14 + Math.random() * 22;
  const tx = player.pos.x + Math.cos(ang) * dist;
  const tz = player.pos.z + Math.sin(ang) * dist;
  const startPos = new THREE.Vector3(tx - 24, 48, tz - 18);

  const meteorMesh = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.35, 1),
    new THREE.MeshStandardMaterial({
      color: 0x3b2a26,
      emissive: 0xff5511,
      emissiveIntensity: 1.2,
      roughness: 0.7
    })
  );
  meteorMesh.castShadow = true;
  scene.add(meteorMesh);

  const meteorBody = physics.addDynamicBody({
    mesh: meteorMesh,
    pos: startPos,
    vel: new THREE.Vector3(11, -14, 8),
    angVel: new THREE.Vector3(3.5, 2.8, -4.0),
    radius: 1.35,
    restitution: 0.2,
    density: 2.8,
    onHitGround: (hitPos) => {
      sound.playChest();
      spawnSpark(hitPos, 0xff7b3a, 24);
      spawnSpark(hitPos, 0xffd166, 16);
      scene.remove(meteorMesh);
      physics.removeDynamicBody(meteorBody);

      // 隕石が砕けて物理資源が周囲に飛び散る！
      const loot = ['iridium', 'ice', 'titanium', 'cobalt', 'silicon'];
      for (const t of loot) {
        const vel = new THREE.Vector3((Math.random() - 0.5) * 11, 7 + Math.random() * 5, (Math.random() - 0.5) * 11);
        world.spawnResource(t, hitPos.clone().add(new THREE.Vector3(0, 1.0, 0)), vel);
      }
      showToast('💥 隕石が着弾！希少な資源が飛び散った！', '#ffd166');
    }
  });
}

// === セーブ＆ロード ===
function saveGame() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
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
          z: b.pos.z,
          yaw: b.yaw || 0
        }))
      })
    );
  } catch {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.morph) state.morph = data.morph;
    if (data.inv) Object.assign(state.inv, data.inv);
    if (data.metrics) Object.assign(state.metrics, data.metrics);
    if (typeof data.stageIdx === 'number') state.stageIdx = data.stageIdx;
    if (data.victoryShown) state.victoryShown = true;
    if (Array.isArray(data.unlockedIds)) state.unlockedIds = data.unlockedIds;
    if (Array.isArray(data.buildings)) {
      for (const b of data.buildings) world.addPlacedBuilding(b.id, b.x, b.y, b.z, b.yaw || 0);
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
  envBadge.textContent = player.inWater ? '🌊 水中（3D遊泳）' : '🏜️ 陸地（歩行）';
  envBadge.classList.toggle('in-water', player.inWater);

  o2Fill.style.width = `${state.o2}%`;
  o2Fill.classList.toggle('low', state.o2 < 28);
  o2Text.textContent = `${Math.ceil(state.o2)}%`;

  const pwr = getPowerStats();
  powerText.textContent = `${pwr.cons} / ${pwr.prod} kW`;
  powerBadge.textContent = pwr.efficiency < 1 ? '電力不足' : '正常';
  powerBadge.className = `power-badge ${pwr.efficiency < 1 ? 'low' : 'ok'}`;

  for (const k of Object.keys(invEls)) invEls[k].textContent = String(state.inv[k] || 0);

  const ti = getTi();
  const rates = getTotalRates();
  const totalRate = rates.heat + rates.oxygen + rates.water + rates.biomass;

  const st = STAGES[state.stageIdx];
  ltiStageEl.textContent = st.name;
  ltiValueEl.textContent = ti.toFixed(1);
  ltiRateEl.textContent = `+${totalRate.toFixed(1)} /秒`;

  if (state.stageIdx < STAGES.length - 1) {
    const pct = Math.max(0, Math.min(100, ((ti - st.minTi) / (st.nextTi - st.minTi)) * 100));
    ltiProgressFill.style.width = `${pct}%`;
    ltiNextEl.textContent = `次の変化: ${st.nextName} (${st.nextTi} Ti)`;
  } else {
    ltiProgressFill.style.width = '100%';
    ltiNextEl.textContent = '✨ 惑星テラフォーミング完了！';
  }

  mHeatEl.textContent = state.metrics.heat.toFixed(1);
  mOxygenEl.textContent = state.metrics.oxygen.toFixed(1);
  mWaterEl.textContent = state.metrics.water.toFixed(1);
  mBiomassEl.textContent = state.metrics.biomass.toFixed(1);

  const nextLocked = BUILDINGS.find((b) => !state.unlockedIds.includes(b.id) && ti < b.unlockTi);
  nextUnlockEl.textContent = nextLocked
    ? `🔓 次解放: ${nextLocked.icon} ${nextLocked.name} (${nextLocked.unlockTi} Ti)`
    : '🎉 全ブループリント解放済み！';
}

// === Pointer Lock（一人称視点） ===
function requestLock() {
  if (gameState !== 'playing') return;
  try {
    renderer.domElement.requestPointerLock();
  } catch {}
}

document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === renderer.domElement;
  lockHint.classList.toggle('hidden', isPointerLocked || gameState !== 'playing');
});

function exitPointerLockIfNeeded() {
  if (document.pointerLockElement) {
    try { document.exitPointerLock(); } catch {}
  }
}

// === UI イベント ===
document.querySelectorAll('.morph-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.init();
    sound.playPickup();
    document.querySelectorAll('.morph-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.morph = btn.dataset.morph;
    online.setProfile(playerNameInput.value, state.morph);
  });
});

btnSound.addEventListener('click', () => {
  sound.init();
  btnSound.textContent = sound.toggleMute() ? '🔇' : '🔊';
});

btnOnline.addEventListener('click', () => {
  if (gameState !== 'playing') return;
  exitPointerLockIfNeeded();
  gameState = 'modal';
  online.setProfile(playerNameInput.value, state.morph);
  onlineModal.classList.remove('hidden');
});
btnCloseOnline.addEventListener('click', () => {
  onlineModal.classList.add('hidden');
  gameState = 'playing';
});

btnHostRoom.addEventListener('click', () => {
  online.setProfile(playerNameInput.value, state.morph);
  online.hostRoom();
});
btnJoinRoom.addEventListener('click', () => {
  online.setProfile(playerNameInput.value, state.morph);
  online.joinRoom(joinCodeInput.value);
});
btnCopyCode.addEventListener('click', () => {
  navigator.clipboard?.writeText(myRoomCodeEl.textContent);
  showToast('📋 ルームコードをコピーしました！', '#ffd166');
});
btnSendChat.addEventListener('click', () => {
  online.sendChat(chatInput.value);
  chatInput.value = '';
});
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    online.sendChat(chatInput.value);
    chatInput.value = '';
  }
});

btnComms.addEventListener('click', () => {
  if (gameState !== 'playing') return;
  exitPointerLockIfNeeded();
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
  exitPointerLockIfNeeded();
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
  if (!loaded) pushComm(STAGES[0].commTitle, STAGES[0].commBody, true);
  online.setProfile(playerNameInput.value, state.morph);

  gameState = 'playing';
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  handGroup.visible = true;
  btnOnline.classList.remove('hidden');
  btnComms.classList.remove('hidden');
  btnHelp.classList.remove('hidden');
  renderBuildBar();
  updateHud();
  requestLock();
});

window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (gameState !== 'playing') return;
  if (e.code === 'Escape') selectBuild(null);
  if (e.code === 'KeyR' && selectedBuildId) {
    buildYaw = (buildYaw + Math.PI / 2) % (Math.PI * 2);
    sound.playPickup();
    showToast(`🔄 建築向きを 90° 回転`, '#aef9ff');
  }
  if (e.code === 'KeyT') {
    gridSnapEnabled = !gridSnapEnabled;
    showToast(`📐 グリッドスナップ: ${gridSnapEnabled ? 'ON (4m吸着)' : 'OFF (自由配置)'}`, '#ffd166');
  }
  if (e.code === 'KeyG') throwPhysicsItem();
  if (e.code === 'KeyM') triggerMeteorEvent();
  if (e.code === 'KeyF' || e.code === 'Enter') {
    if (selectedBuildId) tryPlaceSelectedBuilding();
    else tryCollectAimed();
  }
  const keyMap = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight'];
  const idx = keyMap.indexOf(e.code);
  if (idx !== -1) {
    const b = BUILDINGS[idx];
    if (b && (getTi() >= b.unlockTi || state.unlockedIds.includes(b.id))) {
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
    if (!isPointerLocked) {
      isRightDrag = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
    return;
  }

  if (e.button === 0) {
    if (!isPointerLocked) {
      requestLock();
    }
    if (selectedBuildId) tryPlaceSelectedBuilding();
    else tryCollectAimed();
  }
});

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing') return;
  if (isPointerLocked) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - e.movementY * 0.0024));
  } else if (isRightDrag) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    player.yaw -= dx * 0.005;
    player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * 0.004));
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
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

  const ti = getTi();
  const progress = Math.min(1, ti / 2600);
  const eyeY = player.pos.y + 1.45;
  const isEyeUnderwater = gameState === 'playing' && eyeY < world.waterLevel;

  world.update(dt, progress, state.metrics.water, isEyeUnderwater);

  if (gameState === 'title') {
    const t = world.time;
    camera.position.set(Math.sin(t * 0.2) * 18, getTerrainY(0, 0) + 7.5, Math.cos(t * 0.2) * 18);
    camera.lookAt(0, getTerrainY(0, 0) + 2, -2);
    renderer.render(scene, camera);
    return;
  }

  if (gameState === 'playing') {
    // 1. テラフォーミング数値の自動増加
    const rates = getTotalRates();
    state.metrics.heat += rates.heat * dt;
    state.metrics.oxygen += rates.oxygen * dt;
    state.metrics.water += rates.water * dt;
    state.metrics.biomass += rates.biomass * dt;

    const newTi = getTi();

    let unlockedChanged = false;
    for (const b of BUILDINGS) {
      if (!state.unlockedIds.includes(b.id) && newTi >= b.unlockTi) {
        state.unlockedIds.push(b.id);
        unlockedChanged = true;
        sound.playLevelUp();
        showToast(`🔓 新レシピ解放: ${b.icon} ${b.name}！`, '#ffd166');
      }
    }
    if (unlockedChanged) renderBuildBar();

    while (state.stageIdx < STAGES.length - 1 && newTi >= STAGES[state.stageIdx + 1].minTi) {
      state.stageIdx += 1;
      const st = STAGES[state.stageIdx];
      sound.playCrystal();
      pushComm(st.commTitle, st.commBody, true);
      showToast(`✨ ${st.name} に到達！惑星が変化しています！`, '#7ef2c9');
      saveGame();
      if (state.stageIdx === STAGES.length - 1 && !state.victoryShown) {
        state.victoryShown = true;
        sound.playVictory();
        exitPointerLockIfNeeded();
        victoryModal.classList.remove('hidden');
        gameState = 'modal';
      }
    }

    // 2. キーボード回転フォールバック (Q / E)
    if (keys['KeyQ']) player.yaw += dt * 2.0;
    if (keys['KeyE']) player.yaw -= dt * 2.0;

    // 3. 陸地（重力＋ジャンプ）↔ 水中（3D遊泳）の自動切替
    player.inWater = player.pos.y + 0.9 < world.waterLevel;
    underwaterTint.classList.toggle('hidden', !isEyeUnderwater);

    const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const right = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

    const fwdDir = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const rightDir = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const moveDir = new THREE.Vector3().addScaledVector(fwdDir, fwd).addScaledVector(rightDir, right);
    if (moveDir.lengthSq() > 0.001) moveDir.normalize();

    if (player.inWater) {
      // 水中：3D自由遊泳
      const up = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyC'] ? 1 : 0);
      const targetVel = new THREE.Vector3(moveDir.x * 13.5, up * 9.0, moveDir.z * 13.5);
      player.vel.lerp(targetVel, Math.min(1, dt * 6.5));
      player.onGround = false;
    } else {
      // 陸地：歩行＋Shiftスプリント＋ジャンプ＋Space長押しジェットパック飛行！
      const sprint = keys['ShiftLeft'] || keys['ShiftRight'];
      const walkSpeed = sprint ? 22.0 : 12.5;
      player.vel.x += (moveDir.x * walkSpeed - player.vel.x) * Math.min(1, dt * 11);
      player.vel.z += (moveDir.z * walkSpeed - player.vel.z) * Math.min(1, dt * 11);

      if (keys['Space'] && player.onGround) {
        player.vel.y = 10.2;
        player.onGround = false;
      } else if (keys['Space'] && !player.onGround) {
        // ジェットパックホバー＆上昇（広大ワールドを飛び回れる！）
        player.vel.y = Math.min(11.5, player.vel.y + 34.0 * dt);
      } else {
        player.vel.y -= 24.0 * dt;
      }
    }

    player.pos.addScaledVector(player.vel, dt);

    // 物理演算ステップ（剛体の重力・バウンド・転がり・水中浮力・剛体同士衝突）
    physics.step(dt, world.waterLevel, PLANET_RADIUS);
    physics.interactPlayerWithBodies(player.pos, player.vel);

    // 境界＆地形＋静的コライダー（岩・ポッド・建築物の屋根に乗れる！）
    const d2 = Math.hypot(player.pos.x, player.pos.z);
    if (d2 > PLANET_RADIUS - 4) {
      const f = (PLANET_RADIUS - 4) / d2;
      player.pos.x *= f;
      player.pos.z *= f;
    }
    const stoodOnBuilding = physics.resolvePlayerCollisions(player.pos, player.vel);
    const groundY = getTerrainY(player.pos.x, player.pos.z);
    if (player.pos.y <= groundY) {
      player.pos.y = groundY;
      if (player.vel.y < 0) player.vel.y = 0;
      player.onGround = true;
    } else {
      player.onGround = stoodOnBuilding;
    }

    // 一人称カメラ更新
    camera.position.set(player.pos.x, player.pos.y + 1.45, player.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // 手元マルチツールの歩行ゆれ＆リコイル
    const spd2d = Math.hypot(player.vel.x, player.vel.z);
    const bob = spd2d > 0.5 ? Math.sin(world.time * 9.5) * 0.015 : 0;
    if (toolRecoil > 0) toolRecoil = Math.max(0, toolRecoil - dt * 1.4);
    handGroup.position.set(0.36, -0.32 + bob, -0.58 + toolRecoil * 0.14);
    toolTip.material.color.setHex(selectedBuildId ? 0x7ef2c9 : 0x5ce1e6);

    // 4. 酸素（O2）サバイバル（大気が育つと陸上でも呼吸が楽になる！）
    let nearO2 =
      player.pos.distanceTo(world.podPos) < 9.0 ||
      (!player.inWater && state.metrics.oxygen >= 320);
    if (!nearO2) {
      for (const b of world.placedBuildings) {
        if (b.def.o2Refill && player.pos.distanceTo(b.pos) < 9.5) {
          nearO2 = true;
          break;
        }
      }
    }
    if (nearO2) {
      state.o2 = Math.min(100, state.o2 + dt * 34);
    } else {
      const drain = Math.max(0.8, 2.5 - progress * 1.4);
      state.o2 = Math.max(0, state.o2 - dt * drain);
      if (state.o2 <= 0) {
        state.o2 = 100;
        player.pos.set(0, getTerrainY(0, 4) + 0.1, 4);
        player.vel.set(0, 0, 0);
        showToast('🫧 酸素が少なくなり、宇宙ポッドへ緊急帰還した！', '#7ef2ff');
      }
    }

    // 5. 一人称クロスヘアのレイキャスト（資源採取＆建築ゴースト）
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

    if (selectedBuildId && ghostMesh) {
      const def = BUILDINGS.find((b) => b.id === selectedBuildId);
      // 地形だけでなく、設置済みの金属足場や居住モジュールの屋根の上にも建設可能！
      const hits = raycaster.intersectObjects(world.buildableSurfaces, true);
      if (hits.length > 0 && hits[0].distance < 26) {
        ghostPos.copy(hits[0].point);
      } else {
        const look = new THREE.Vector3();
        camera.getWorldDirection(look);
        const gx = player.pos.x + look.x * 8.0;
        const gz = player.pos.z + look.z * 8.0;
        ghostPos.set(gx, getTerrainY(gx, gz), gz);
      }
      // 4mグリッドスナップ（足場・階段・居住モジュール同士がピタッと綺麗に接続！）
      if (gridSnapEnabled && def && def.snapGrid) {
        ghostPos.x = Math.round(ghostPos.x / GRID_SIZE) * GRID_SIZE;
        ghostPos.z = Math.round(ghostPos.z / GRID_SIZE) * GRID_SIZE;
        let snappedY = null;
        for (const pb of world.placedBuildings) {
          if (!pb.def.isSurface) continue;
          const distXZ = Math.hypot(pb.pos.x - ghostPos.x, pb.pos.z - ghostPos.z);
          if (distXZ <= GRID_SIZE * 1.15 && distXZ > 0.5) {
            snappedY = pb.pos.y;
            break;
          }
        }
        if (snappedY !== null && def.id === 'foundation') {
          ghostPos.y = snappedY;
        } else if (hits.length === 0 || hits[0].object === world.terrainMesh) {
          ghostPos.y = Math.max(getTerrainY(ghostPos.x, ghostPos.z), world.waterLevel + 0.4);
        }
      }
      ghostMesh.position.copy(ghostPos);
      ghostMesh.rotation.y = buildYaw;
      aimedResource = null;
      centerPrompt.classList.add('hidden');
      crosshair.classList.add('targeting');
    } else {
      aimedResource = null;
      let bestScore = 8.5;
      const lookDir = new THREE.Vector3();
      camera.getWorldDirection(lookDir);
      for (const rn of world.resourceNodes) {
        if (rn.collected) continue;
        const toR = new THREE.Vector3().subVectors(rn.pos, camera.position);
        const dist = toR.length();
        if (dist > 8.5) continue;
        const dot = toR.normalize().dot(lookDir);
        if (dot > 0.88 && dist < bestScore) {
          bestScore = dist;
          aimedResource = rn;
        }
      }
      if (aimedResource) {
        const def = RESOURCE_DEFS[aimedResource.type];
        centerPrompt.textContent = `[左クリック / F] ${def.icon} ${def.name} を採取`;
        centerPrompt.classList.remove('hidden');
        crosshair.classList.add('targeting');
      } else {
        centerPrompt.classList.add('hidden');
        crosshair.classList.remove('targeting');
      }
    }

    // 6. エフェクト・オンライン同期・オートセーブ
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

    online.update(dt, player.pos, player.yaw);

    saveTimer += dt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      saveGame();
    }

    // コンパス・現在バイオーム・座標更新
    const dirs = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'];
    const normYaw = ((player.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    compassDir.textContent = dirs[Math.round(normYaw / (Math.PI / 4)) % 8];
    compassBiome.textContent = getBiomeName(player.pos.x, player.pos.z);
    compassCoords.textContent = `X:${Math.round(player.pos.x)} Y:${Math.round(player.pos.y)} Z:${Math.round(player.pos.z)}`;

    updateHud();
  }

  renderer.render(scene, camera);
}

animate();
