import * as THREE from 'three';
import { SoundManager } from './sound.js?v=500';
import { PhysicsWorld } from './physics.js?v=500';
import {
  GAME_VERSION,
  WORLD_CATEGORIES,
  WORLD_PRESETS,
  RESOURCE_DEFS,
  ORE_KEYS,
  CONSUMABLE_KEYS,
  CRAFT_RECIPES,
  GEAR_STATS,
  BUILDINGS,
  ROCKET_TYPES,
  STAGES,
  isBuildingUnlocked,
  formatUnlockRequirement,
  formatTi,
  formatHeat,
  formatPressure,
  formatOxygen,
  formatBiomass
} from './game-data.js?v=500';
import {
  PlanetWorld3D,
  PLANET_RADIUS,
  GRID_SIZE,
  getTerrainY,
  getBiomeName,
  setWorldType,
  getWorldType,
  createBuildingMesh,
  buildRealisticEnvironment
} from './planet-world.js?v=500';
import { OnlineManager } from './online.js?v=500';

const LEGACY_SAVE_KEY = 'axolotl_planet_crafter_v3';
const SAVE_INDEX_KEY = 'axolotl_planet_worlds_v1';
const ACTIVE_SLOT_KEY = 'axolotl_planet_active_slot_v1';
const SLOT_PREFIX = 'axolotl_planet_slot_';

// ワールド生成前に選択中セーブの惑星タイプを反映
(() => {
  try {
    const idxRaw = localStorage.getItem(SAVE_INDEX_KEY);
    const active = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (idxRaw) {
      const arr = JSON.parse(idxRaw);
      const found = Array.isArray(arr) ? arr.find((w) => w.id === active) || arr[0] : null;
      if (found && found.worldType) setWorldType(found.worldType);
    }
  } catch {}
})();

// === DOM ===
const container = document.getElementById('canvas-container');
const underwaterTint = document.getElementById('underwater-tint');
const crosshair = document.getElementById('crosshair');
const titleScreen = document.getElementById('title-screen');
const worldSelectScreen = document.getElementById('world-select-screen');
const worldCreateScreen = document.getElementById('world-create-screen');
const hud = document.getElementById('hud');
const pauseModal = document.getElementById('pause-modal');
const onlineModal = document.getElementById('online-modal');
const commsModal = document.getElementById('comms-modal');
const blueprintModal = document.getElementById('blueprint-modal');
const crafterModal = document.getElementById('crafter-modal');
const inventoryModal = document.getElementById('inventory-modal');
const lockerModal = document.getElementById('locker-modal');
const screenTiModal = document.getElementById('screen-ti-modal');
const saveModal = document.getElementById('save-modal');
const rocketModal = document.getElementById('rocket-modal');
const helpModal = document.getElementById('help-modal');
const victoryModal = document.getElementById('victory-modal');

const btnMenu = document.getElementById('btn-menu');
const btnRefresh = document.getElementById('btn-refresh');
const versionPill = document.getElementById('version-pill');
const titleVersionEl = document.getElementById('title-version');
if (versionPill) versionPill.textContent = GAME_VERSION;
if (titleVersionEl) titleVersionEl.textContent = `BUILD ${GAME_VERSION} — 全50世界×全150バイオーム・超広大2.4km惑星`;
const btnTitleRefresh = document.getElementById('btn-title-refresh');
const btnPlayMenu = document.getElementById('btn-play-menu');
const btnGotoCreate = document.getElementById('btn-goto-create');
const btnBackTitle = document.getElementById('btn-back-title');
const createWorldNameInput = document.getElementById('create-world-name');
const worldSearchInput = document.getElementById('world-search-input');
const worldCatBar = document.getElementById('world-cat-bar');
const worldCountLabel = document.getElementById('world-count-label');
const worldPresetGrid = document.getElementById('world-preset-grid');
const btnBackSelect = document.getElementById('btn-back-select');
const btnConfirmCreatePlay = document.getElementById('btn-confirm-create-play');

const btnPauseSaves = document.getElementById('btn-pause-saves');
const btnPauseOnline = document.getElementById('btn-pause-online');
const btnPauseComms = document.getElementById('btn-pause-comms');
const btnPauseHelp = document.getElementById('btn-pause-help');
const btnPauseLight = document.getElementById('btn-pause-light');
const btnPauseSound = document.getElementById('btn-pause-sound');
const btnPauseResume = document.getElementById('btn-pause-resume');
const btnExitWorld = document.getElementById('btn-exit-world');

const btnCloseOnline = document.getElementById('btn-close-online');
const btnCloseComms = document.getElementById('btn-close-comms');
const btnCloseBlueprint = document.getElementById('btn-close-blueprint');
const btnCloseCrafter = document.getElementById('btn-close-crafter');
const btnCloseInventory = document.getElementById('btn-close-inventory');
const btnCloseLocker = document.getElementById('btn-close-locker');
const btnCloseScreenTi = document.getElementById('btn-close-screen-ti');
const btnCloseRocket = document.getElementById('btn-close-rocket');
const btnCloseSave = document.getElementById('btn-close-save');
const btnManualSave = document.getElementById('btn-manual-save');
const newWorldNameInput = document.getElementById('new-world-name');
const btnCreateWorld = document.getElementById('btn-create-world');
const saveListEl = document.getElementById('save-list');
const btnExportSave = document.getElementById('btn-export-save');
const importSaveInput = document.getElementById('import-save-input');
const btnImportSave = document.getElementById('btn-import-save');
const titleSaveListEl = document.getElementById('title-save-list');
const rocketGrid = document.getElementById('rocket-grid');
const rocketModalMult = document.getElementById('rocket-modal-mult');
const btnCraftO2 = document.getElementById('btn-craft-o2');
const btnDepositOres = document.getElementById('btn-deposit-ores');
const btnCloseHelp = document.getElementById('btn-close-help');
const btnResetSave = document.getElementById('btn-reset-save');
const btnKeepBuilding = document.getElementById('btn-keep-building');

const bpGrid = document.getElementById('bp-grid');
const crafterGrid = document.getElementById('crafter-grid');
const crafterBagCap = document.getElementById('crafter-bag-cap');
const gearStrip = document.getElementById('gear-strip');
const invModalGrid = document.getElementById('inv-modal-grid');
const invModalCap = document.getElementById('inv-modal-cap');
const lockerBagCap = document.getElementById('locker-bag-cap');
const lockerBagList = document.getElementById('locker-bag-list');
const lockerStoreList = document.getElementById('locker-store-list');
const screenTiMult = document.getElementById('screen-ti-mult');
const screenTiBody = document.getElementById('screen-ti-body');

const envBadge = document.getElementById('env-badge');
const onlinePill = document.getElementById('online-pill');
const onlineCountEl = document.getElementById('online-count');
const hpFill = document.getElementById('hp-fill');
const hpText = document.getElementById('hp-text');
const o2Fill = document.getElementById('o2-fill');
const o2Text = document.getElementById('o2-text');
const waterFill = document.getElementById('water-fill');
const waterText = document.getElementById('water-text');
const foodFill = document.getElementById('food-fill');
const foodText = document.getElementById('food-text');
const powerText = document.getElementById('power-text');
const powerBadge = document.getElementById('power-badge');
const bagCapEl = document.getElementById('bag-cap');
const qcO2El = document.getElementById('qc-o2');
const qcWaterEl = document.getElementById('qc-water');
const qcFoodEl = document.getElementById('qc-food');
const invGridEl = document.getElementById('inv-grid');

const ltiStageEl = document.getElementById('lti-stage');
const rocketMultEl = document.getElementById('rocket-mult');
const ltiValueEl = document.getElementById('lti-value');
const ltiRateEl = document.getElementById('lti-rate');
const ltiProgressFill = document.getElementById('lti-progress-fill');
const ltiNextEl = document.getElementById('lti-next');
const mHeatEl = document.getElementById('m-heat');
const mPressureEl = document.getElementById('m-pressure');
const mOxygenEl = document.getElementById('m-oxygen');
const mBiomassEl = document.getElementById('m-biomass');
const nextUnlockEl = document.getElementById('next-unlock');

const compassDir = document.getElementById('compass-dir');
const compassBiome = document.getElementById('compass-biome');
const compassCoords = document.getElementById('compass-coords');
const compassWp = document.getElementById('compass-wp');
const gpsRadar = document.getElementById('gps-radar');
const gpsCanvas = document.getElementById('gps-canvas');
const gpsCtx = gpsCanvas ? gpsCanvas.getContext('2d') : null;
const lockHint = document.getElementById('lock-hint');
const centerPrompt = document.getElementById('center-prompt');
const buildModeBanner = document.getElementById('build-mode-banner');
const deconstructBanner = document.getElementById('deconstruct-banner');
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
const btnLeaveRoom = document.getElementById('btn-leave-room');
const chatInput = document.getElementById('chat-input');
const btnSendChat = document.getElementById('btn-send-chat');

// === Three.js シーン ===
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7c412d);
scene.fog = new THREE.FogExp2(0x7c412d, 0.011);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.12, 1850);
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

// === 一人称の手元マルチツール（ウーパーの手＋原作風SFマルチツール） ===
const handGroup = new THREE.Group();
handGroup.position.set(0.36, -0.32, -0.58);

const paw = new THREE.Mesh(
  new THREE.SphereGeometry(0.085, 12, 10),
  new THREE.MeshStandardMaterial({ color: 0xfac8d6, roughness: 0.45 })
);
paw.scale.set(1.0, 0.78, 1.25);
paw.position.set(0.03, -0.05, 0.08);
handGroup.add(paw);

const toolChassis = new THREE.Mesh(
  new THREE.BoxGeometry(0.095, 0.11, 0.34),
  new THREE.MeshStandardMaterial({ color: 0x263240, metalness: 0.65, roughness: 0.32 })
);
handGroup.add(toolChassis);

const toolAccent = new THREE.Mesh(
  new THREE.BoxGeometry(0.102, 0.028, 0.22),
  new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.4 })
);
toolAccent.position.set(0, 0.045, -0.02);
handGroup.add(toolAccent);

const toolTip = new THREE.Mesh(
  new THREE.SphereGeometry(0.042, 10, 10),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
toolTip.position.set(0, 0, -0.2);
handGroup.add(toolTip);

// 3本の精密エミッター爪（原作のマルチツール先端）
const prongMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
for (let i = 0; i < 3; i++) {
  const a = (i / 3) * Math.PI * 2;
  const prong = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.11), prongMat);
  prong.position.set(Math.cos(a) * 0.052, Math.sin(a) * 0.052, -0.21);
  handGroup.add(prong);
}

camera.add(handGroup);
handGroup.visible = false;

// フラッシュライト（LキーでON/OFF）
const flashlight = new THREE.SpotLight(0xfff8e8, 0, 48, Math.PI / 4.6, 0.42, 1.1);
flashlight.position.set(0, 0, 0);
flashlight.target.position.set(0, 0, -10);
camera.add(flashlight);
camera.add(flashlight.target);
let flashlightOn = false;

// ターゲット強調3Dリング
const aimRing = new THREE.Mesh(
  new THREE.RingGeometry(0.52, 0.7, 24),
  new THREE.MeshBasicMaterial({ color: 0x7ef2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
);
aimRing.rotation.x = -Math.PI / 2;
aimRing.visible = false;
scene.add(aimRing);

// マルチツールレーザービーム
const laserMat = new THREE.MeshBasicMaterial({ color: 0x5ce1e6, transparent: true, opacity: 0 });
const laserMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), laserMat);
laserMesh.visible = false;
scene.add(laserMesh);
let laserTimer = 0;
let toolRecoil = 0;

// === 環境反射＆ワールド ===
buildRealisticEnvironment(renderer, scene);
const sound = new SoundManager();
const physics = new PhysicsWorld(getTerrainY);
const world = new PlanetWorld3D(scene, physics);

// 蹴って転がせる＆水に浮く物理資源を初期配置
const physStarterTypes = ['ice', 'iron', 'titanium', 'cobalt', 'magnesium', 'silicon'];
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const r = 8 + Math.random() * 14;
  const px = Math.cos(a) * r;
  const pz = Math.sin(a) * r;
  const py = getTerrainY(px, pz) + 1.4;
  world.spawnResource(physStarterTypes[i % physStarterTypes.length], new THREE.Vector3(px, py, pz), new THREE.Vector3(0, 0.5, 0));
}

// === ゲーム状態 ===
let gameState = 'title'; // 'title' | 'playing' | 'modal'
const state = {
  morph: 'leucistic',
  hp: 100,
  o2: 100,
  water: 100,
  food: 100,
  gear: { backpack: 0, o2tank: 0, boots: 0, jetpack: 0, waterFilter: 0 },
  inv: {
    iron: 3, titanium: 3, silicon: 2, magnesium: 2, cobalt: 2, ice: 2,
    aluminum: 0, iridium: 0, uranium: 0, superAlloy: 0, seed: 1,
    waterBottle: 1, o2Capsule: 1, spaceFood: 1, microchip: 0
  },
  locker: {},
  openedCrates: [],
  rocketCount: 0,
  rocketBonuses: { heat: 1.0, pressure: 1.0, oxygen: 1.0, biomass: 1.0 },
  gpsUnlocked: false,
  metrics: { heat: 0, pressure: 0, oxygen: 0, biomass: 0 },
  stageIdx: 0,
  victoryShown: false,
  unlockedIds: ['foundation', 'stairs', 'habitat', 'crafter', 'locker', 'wind', 'drill', 'heater', 'vegetube'],
  shared: {}, // 将来追加される新要素も自動共有するための汎用共有ステート
  comms: []
};

const player = {
  pos: new THREE.Vector3(0, getTerrainY(0, 3.5) + 0.1, 3.5),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: -0.08,
  onGround: true,
  inWater: false,
  indoors: false,
  indoorName: '',
  isJetpacking: false,
  isFlying: false,
  isSprinting: false,
  isCrouching: false
};

const keys = {};
let lastWTapTime = 0;
let lastSpaceTapTime = 0;
let lastCollectedType = null;
let isPointerLocked = false;
let isRightDrag = false;
let isHoldingLeftMouse = false;
let gatherCooldown = 0;
let meteorAutoTimer = 150;
let lastMouseX = 0;
let lastMouseY = 0;

let aimedResource = null;
let aimedBuilding = null;
let aimedInteract = null; // { kind, target, label }
let deconstructMode = false;
let selectedBuildId = null;
let ghostMesh = null;
let ghostPos = new THREE.Vector3();
let buildYaw = 0;
let gridSnapEnabled = true;
let saveTimer = 0;
const effects = [];
const raycaster = new THREE.Raycaster();

// === オンラインマルチプレイ（全要素リアルタイム共有＆将来拡張自動同期！） ===
const online = new OnlineManager(scene, {
  onBuild: (b) => {
    const exists = world.placedBuildings.some(
      (pb) => pb.typeId === b.id && pb.pos.distanceTo(new THREE.Vector3(b.x, b.y, b.z)) < 0.8
    );
    if (!exists) world.addPlacedBuilding(b.id, b.x, b.y, b.z, b.yaw || 0);
    sound.playChest();
    showToast('🌐 仲間が設備を建設しました！', '#7ef2c9');
    updateHud();
  },
  onWorldEvent: (eventType, payload, sender) => {
    if (eventType === 'deconstruct' && payload) {
      const target = world.placedBuildings.find(
        (pb) => pb.typeId === payload.id && pb.pos.distanceTo(new THREE.Vector3(payload.x, payload.y, payload.z)) < 0.9
      );
      if (target) {
        world.removePlacedBuilding(target);
        showToast(`🌐 ${sender}が設備を解体しました`, '#ffd166');
        updateHud();
      }
    } else if (eventType === 'crate_open' && payload && payload.crateId) {
      const cr = world.supplyCrates.find((c) => c.id === payload.crateId);
      if (cr) world.markCrateOpened(cr);
      if (!state.openedCrates.includes(payload.crateId)) state.openedCrates.push(payload.crateId);
      showToast(`🌐 ${sender}が補給クレートを開封しました！`, '#7ef2ff');
    } else if (eventType === 'locker_sync' && payload && payload.locker) {
      state.locker = { ...payload.locker };
      refreshOpenModals();
    } else if (eventType === 'rocket_launch' && payload) {
      state.rocketCount = Math.max(state.rocketCount, payload.rocketCount || state.rocketCount + 1);
      if (payload.rocketBonuses) {
        for (const k of ['heat', 'pressure', 'oxygen', 'biomass']) {
          state.rocketBonuses[k] = Math.max(state.rocketBonuses[k], payload.rocketBonuses[k] || 1);
        }
      }
      if (payload.gpsUnlocked) {
        state.gpsUnlocked = true;
        gpsRadar.classList.remove('hidden');
      }
      const pad = world.placedBuildings.find(
        (pb) => pb.typeId === 'rocket' && (!payload.padPos || pb.pos.distanceTo(new THREE.Vector3(payload.padPos.x, payload.padPos.y, payload.padPos.z)) < 2.5)
      );
      if (pad) world.launchRocketFromPad(pad);
      sound.playNova();
      showToast(`🌐 🚀 ${sender}が「${payload.rocketName || 'ロケット'}」を打ち上げました！`, '#ffd166');
      refreshOpenModals();
      updateHud();
    } else if (eventType === 'meteor' && payload) {
      triggerMeteorEvent(payload.count || 2, payload.forcedType || null, true, payload.centerX, payload.centerZ);
    } else if (eventType === 'drop_item' && payload && payload.type) {
      world.spawnResource(
        payload.type,
        new THREE.Vector3(payload.x, payload.y, payload.z),
        new THREE.Vector3(payload.vx || 0, payload.vy || 2, payload.vz || 0)
      );
      showToast(`🌐 ${sender}が ${RESOURCE_DEFS[payload.type]?.icon || ''}${RESOURCE_DEFS[payload.type]?.name || payload.type} を地面に置きました`, '#aef9ff');
    } else if (eventType === 'shared_patch' && payload && typeof payload === 'object') {
      Object.assign(state.shared, payload);
      refreshOpenModals();
      updateHud();
    }
  },
  onSyncState: (remoteState, silent = false) => {
    if (!remoteState) return;
    if (remoteState.metrics) {
      state.metrics.heat = Math.max(state.metrics.heat, remoteState.metrics.heat || 0);
      state.metrics.pressure = Math.max(state.metrics.pressure, remoteState.metrics.pressure || 0);
      state.metrics.oxygen = Math.max(state.metrics.oxygen, remoteState.metrics.oxygen || 0);
      state.metrics.biomass = Math.max(state.metrics.biomass, remoteState.metrics.biomass || 0);
    }
    if (typeof remoteState.rocketCount === 'number') {
      state.rocketCount = Math.max(state.rocketCount, remoteState.rocketCount);
    }
    if (remoteState.rocketBonuses) {
      for (const k of ['heat', 'pressure', 'oxygen', 'biomass']) {
        state.rocketBonuses[k] = Math.max(state.rocketBonuses[k], remoteState.rocketBonuses[k] || 1);
      }
    }
    if (remoteState.gpsUnlocked) {
      state.gpsUnlocked = true;
      gpsRadar.classList.remove('hidden');
    }
    if (Array.isArray(remoteState.unlockedIds)) {
      for (const uid of remoteState.unlockedIds) {
        if (!state.unlockedIds.includes(uid)) state.unlockedIds.push(uid);
      }
    }
    if (Array.isArray(remoteState.openedCrates)) {
      for (const cid of remoteState.openedCrates) {
        if (!state.openedCrates.includes(cid)) state.openedCrates.push(cid);
        const cr = world.supplyCrates.find((c) => c.id === cid);
        if (cr) world.markCrateOpened(cr);
      }
    }
    if (remoteState.locker && typeof remoteState.locker === 'object') {
      state.locker = { ...remoteState.locker };
    }
    if (remoteState.shared && typeof remoteState.shared === 'object') {
      Object.assign(state.shared, remoteState.shared);
    }
    if (typeof remoteState.worldTime === 'number' && Math.abs(world.time - remoteState.worldTime) > 2.5) {
      world.time = remoteState.worldTime;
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
    refreshOpenModals();
    updateHud();
    if (!silent) showToast('🌐 ホストの惑星データ（設備・ロッカー・倍率・進行度）を完全同期しました！', '#7ef2ff');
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
      btnLeaveRoom.classList.remove('hidden');
    } else {
      roomCodeBox.classList.add('hidden');
      onlineChatRow.classList.add('hidden');
      btnLeaveRoom.classList.add('hidden');
    }
    const cnt = online.getPlayerCount();
    onlineCountEl.textContent = String(cnt);
    onlinePill.classList.toggle('hidden', !code && cnt <= 1);
  },
  getFullState: () => ({
    metrics: state.metrics,
    rocketCount: state.rocketCount,
    rocketBonuses: state.rocketBonuses,
    gpsUnlocked: state.gpsUnlocked,
    unlockedIds: state.unlockedIds,
    openedCrates: state.openedCrates,
    locker: state.locker,
    stageIdx: state.stageIdx,
    shared: state.shared,
    worldTime: world.time,
    buildings: world.placedBuildings.map((b) => ({
      id: b.typeId, x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw || 0
    }))
  })
});

// === 更新ボタン（オンライン部屋を維持したまま最新版へリロード！） ===
function forceRefreshGame() {
  saveGame();
  online.prepareForReload();
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  setTimeout(() => {
    window.location.href = url.toString();
  }, 120);
}
let isExitingWorld = false;
window.addEventListener('beforeunload', () => {
  if (gameState !== 'title') saveGame();
  if (!isExitingWorld) online.prepareForReload();
});
btnRefresh.addEventListener('click', forceRefreshGame);
btnTitleRefresh.addEventListener('click', forceRefreshGame);

// === 計算ヘルパー ===
function getBagUsed() {
  return Object.values(state.inv).reduce((acc, v) => acc + (v || 0), 0);
}
function getBagMax() {
  return GEAR_STATS.backpack[state.gear.backpack] || 16;
}
function getMaxO2() {
  return GEAR_STATS.o2tank[state.gear.o2tank] || 100;
}
function getRocketMult() {
  const rb = state.rocketBonuses;
  return (rb.heat + rb.pressure + rb.oxygen + rb.biomass) / 4;
}
function getTi() {
  const m = state.metrics;
  return m.heat + m.pressure + m.oxygen + m.biomass;
}

function getPowerStats() {
  let prod = 12; // 脱出ポッドの基礎電力
  let cons = 0;
  for (const b of world.placedBuildings) {
    if (b.def.power >= 0) prod += b.def.power;
    else cons += -b.def.power;
  }
  return { prod, cons, efficiency: cons <= prod ? 1.0 : 0.45 };
}

function getTotalRates() {
  const { efficiency } = getPowerStats();
  const rb = state.rocketBonuses;
  const r = { heat: 0, pressure: 0, oxygen: 0, biomass: 0 };
  for (const b of world.placedBuildings) {
    const mult = b.def.power < 0 ? efficiency : 1.0;
    r.heat += (b.def.rates.heat || 0) * mult * rb.heat;
    r.pressure += (b.def.rates.pressure || 0) * mult * rb.pressure;
    r.oxygen += (b.def.rates.oxygen || 0) * mult * rb.oxygen;
    r.biomass += (b.def.rates.biomass || 0) * mult * rb.biomass;
  }
  return r;
}

function addItemToBag(key, count = 1, allowOverflowToLocker = false) {
  let added = 0;
  for (let i = 0; i < count; i++) {
    if (getBagUsed() < getBagMax()) {
      state.inv[key] = (state.inv[key] || 0) + 1;
      added++;
    } else if (allowOverflowToLocker) {
      state.locker[key] = (state.locker[key] || 0) + 1;
    }
  }
  return added;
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

function fireLaser(targetPos, colorHex = 0x5ce1e6) {
  const start = new THREE.Vector3();
  toolTip.getWorldPosition(start);
  const diff = new THREE.Vector3().subVectors(targetPos, start);
  const len = Math.max(0.2, diff.length());
  laserMesh.position.copy(start).addScaledVector(diff, 0.5);
  laserMesh.scale.set(1, len, 1);
  laserMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  laserMat.color.setHex(colorHex);
  laserMat.opacity = 0.88;
  laserMesh.visible = true;
  laserTimer = 0.14;
}

function toggleFlashlight() {
  flashlightOn = !flashlightOn;
  flashlight.intensity = flashlightOn ? 4.4 : 0;
  sound.playPickup();
  showToast(`🔦 フラッシュライト: ${flashlightOn ? 'ON' : 'OFF'}`, '#ffd166');
}

// === 消耗品使用（酸素カプセル / 水ボトル / 宇宙食 / 設計図チップ） ===
function useOxygenCapsule() {
  const maxO2 = getMaxO2();
  if (state.o2 >= maxO2 - 1) return showToast('🫧 酸素はすでに満タンです！', '#aef9ff');
  if ((state.inv.o2Capsule || 0) > 0) {
    state.inv.o2Capsule -= 1;
  } else if ((state.inv.cobalt || 0) > 0) {
    state.inv.cobalt -= 1;
  } else {
    sound.playPlayerHurt();
    return showToast('🫧 酸素カプセル（またはコバルト×1）が必要です！', '#ff9ebb');
  }
  state.o2 = maxO2;
  sound.playPickup();
  showToast('🫧 酸素カプセルを使用！O2が全回復した！', '#7ef2ff');
  refreshOpenModals();
  updateHud();
}

function useWaterBottle() {
  if (state.water >= 99) return showToast('💧 水分はすでに満タンです！', '#aef9ff');
  if ((state.inv.waterBottle || 0) > 0) {
    state.inv.waterBottle -= 1;
  } else {
    sound.playPlayerHurt();
    return showToast('💧 水ボトルがありません！（クラフト台で❄️氷×1から作成）', '#ff9ebb');
  }
  state.water = Math.min(100, state.water + 55);
  sound.playPickup();
  showToast('💧 水ボトルを飲んだ！（水分 +55%）', '#5ce1e6');
  refreshOpenModals();
  updateHud();
}

function useSpaceFood() {
  if (state.food >= 99 && state.hp >= 99) return showToast('🍱 空腹・体力ともに満タンです！', '#aef9ff');
  if ((state.inv.spaceFood || 0) <= 0) {
    sound.playPlayerHurt();
    return showToast('🍱 宇宙食がありません！（クレート探索や食料栽培機で入手）', '#ff9ebb');
  }
  state.inv.spaceFood -= 1;
  state.food = Math.min(100, state.food + 50);
  state.hp = Math.min(100, state.hp + 25);
  sound.playPickup();
  showToast('🍱 宇宙食を食べた！（空腹 +50% / HP +25%）', '#ffd166');
  refreshOpenModals();
  updateHud();
}

function useMicrochip() {
  if ((state.inv.microchip || 0) <= 0) return;
  state.inv.microchip -= 1;
  const ti = getTi();
  const nextLocked = BUILDINGS.find((b) => !state.unlockedIds.includes(b.id) && ti < b.unlockTi);
  sound.playLevelUp();
  if (nextLocked) {
    state.unlockedIds.push(nextLocked.id);
    showToast(`💾 設計図チップ解読！「${nextLocked.icon} ${nextLocked.name}」を先行解放した！`, '#c084fc');
  } else {
    state.metrics.heat += 35;
    state.metrics.pressure += 35;
    showToast('💾 設計図チップ解析！ボーナスデータ +70 kTi 獲得！', '#c084fc');
  }
  renderBuildBar();
  refreshOpenModals();
  updateHud();
  online.broadcastFullState(true);
  saveGame();
}

function setDeconstructMode(active) {
  deconstructMode = active;
  if (active && selectedBuildId) selectBuild(null);
  deconstructBanner.classList.toggle('hidden', !active);
  crosshair.classList.toggle('deconstruct', active);
  if (active) showToast('🔨 解体モード ON（設備を狙って左クリックで資源100%返却）', '#ff9a76');
}

// === コスト＆リソース操作 ===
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
function refundCost(cost) {
  for (const [k, v] of Object.entries(cost)) addItemToBag(k, v, true);
}

// === モーダル管理 ===
function closeAllModals() {
  pauseModal.classList.add('hidden');
  onlineModal.classList.add('hidden');
  commsModal.classList.add('hidden');
  blueprintModal.classList.add('hidden');
  crafterModal.classList.add('hidden');
  inventoryModal.classList.add('hidden');
  lockerModal.classList.add('hidden');
  screenTiModal.classList.add('hidden');
  saveModal.classList.add('hidden');
  rocketModal.classList.add('hidden');
  helpModal.classList.add('hidden');
  victoryModal.classList.add('hidden');
  gameState = 'playing';
}

function openModal(modalEl, renderFn = null) {
  exitPointerLockIfNeeded();
  closeAllModals();
  gameState = 'modal';
  if (renderFn) renderFn();
  modalEl.classList.remove('hidden');
}

function refreshOpenModals() {
  if (!blueprintModal.classList.contains('hidden')) renderBlueprintModal();
  if (!crafterModal.classList.contains('hidden')) renderCrafterModal();
  if (!inventoryModal.classList.contains('hidden')) renderInventoryModal();
  if (!lockerModal.classList.contains('hidden')) renderLockerModal();
  if (!screenTiModal.classList.contains('hidden')) renderScreenTiModal();
}

// === 設計図モーダル (B / Tab) ===
function renderBlueprintModal() {
  bpGrid.innerHTML = '';
  for (const b of BUILDINGS) {
    const unlocked = isBuildingUnlocked(b, state.metrics, state.unlockedIds);
    const affordable = canAfford(b.cost);
    const btn = document.createElement('button');
    btn.className = 'bp-item';
    if (!unlocked) btn.classList.add('locked');
    if (selectedBuildId === b.id) btn.classList.add('selected');

    const costHtml = unlocked
      ? Object.entries(b.cost)
          .map(([k, v]) => {
            const have = state.inv[k] || 0;
            return `<span class="bp-cost-chip ${have >= v ? 'ok' : 'short'}">${RESOURCE_DEFS[k].icon} ${have}/${v}</span>`;
          })
          .join('')
      : `<span class="bp-cost-chip short">🔒 ${formatUnlockRequirement(b)} で解放</span>`;

    const pwrLabel = b.power > 0 ? `⚡+${b.power}kW` : b.power < 0 ? `⚡${b.power}kW` : '⚡0';
    const keyTag = b.key ? `[${b.key}] ` : '';

    btn.innerHTML = `
      <div class="bp-item-top">
        <span class="bp-item-title">${b.icon} ${b.name}</span>
        <span class="bp-item-key">${keyTag}${pwrLabel}</span>
      </div>
      <div class="bp-item-desc">${b.desc}</div>
      <div class="bp-costs">${costHtml}</div>
    `;
    btn.addEventListener('click', () => {
      if (!unlocked) return showToast(`🔒 ${formatUnlockRequirement(b)} で解放されます`, '#ffd166');
      setDeconstructMode(false);
      selectBuild(b.id);
      closeAllModals();
      requestLock();
      if (!affordable) showToast('💡 設計図を選択（設置には資源が必要です）', '#ffd166');
    });
    bpGrid.appendChild(btn);
  }
}

// === 軌道ロケット発射コンソール ([E] at ロケット発射台) ===
let activeRocketPad = null;
function renderRocketModal(padRec = activeRocketPad) {
  activeRocketPad = padRec;
  const rb = state.rocketBonuses;
  rocketModalMult.textContent = `倍率: 🔥×${rb.heat.toFixed(1)} 💨×${rb.pressure.toFixed(1)} 🫧×${rb.oxygen.toFixed(1)} 🌿×${rb.biomass.toFixed(1)}`;
  rocketGrid.innerHTML = '';
  for (const r of ROCKET_TYPES) {
    const affordable = canAfford(r.cost);
    const btn = document.createElement('button');
    btn.className = 'bp-item';
    if (r.unlocksGps && state.gpsUnlocked) btn.classList.add('selected');

    const costHtml = Object.entries(r.cost)
      .map(([k, v]) => {
        const have = state.inv[k] || 0;
        return `<span class="bp-cost-chip ${have >= v ? 'ok' : 'short'}">${RESOURCE_DEFS[k].icon} ${have}/${v}</span>`;
      })
      .join('');

    btn.innerHTML = `
      <div class="bp-item-top">
        <span class="bp-item-title">${r.icon} ${r.name}</span>
        <span class="bp-item-key">${r.unlocksGps && state.gpsUnlocked ? '稼働中' : '発射可能'}</span>
      </div>
      <div class="bp-item-desc">${r.desc}</div>
      <div class="bp-costs">${costHtml}</div>
    `;
    btn.addEventListener('click', () => {
      if (!affordable) {
        sound.playPlayerHurt();
        return showToast(`資源不足！（必要: ${formatCost(r.cost)}）`, '#ff9ebb');
      }
      spendCost(r.cost);
      state.rocketCount += 1;
      state.rocketBonuses.heat += r.bonus.heat;
      state.rocketBonuses.pressure += r.bonus.pressure;
      state.rocketBonuses.oxygen += r.bonus.oxygen;
      state.rocketBonuses.biomass += r.bonus.biomass;
      if (r.unlocksGps) {
        state.gpsUnlocked = true;
        gpsRadar.classList.remove('hidden');
      }
      if (activeRocketPad) {
        world.launchRocketFromPad(activeRocketPad);
        spawnSpark(activeRocketPad.pos.clone().add(new THREE.Vector3(0, 2, 0)), 0xffb703, 28);
      }
      sound.playNova();
      closeAllModals();
      requestLock();
      showToast(`🚀 ${r.name} を軌道へ打ち上げた！`, '#ffd166');
      online.broadcastEvent('rocket_launch', {
        rocketName: r.name,
        rocketCount: state.rocketCount,
        rocketBonuses: state.rocketBonuses,
        gpsUnlocked: state.gpsUnlocked,
        padPos: activeRocketPad ? { x: activeRocketPad.pos.x, y: activeRocketPad.pos.y, z: activeRocketPad.pos.z } : null
      });
      if (r.meteorType) {
        setTimeout(() => triggerMeteorEvent(3, r.meteorType), 2200);
      }
      saveGame();
      renderBuildBar();
      updateHud();
    });
    rocketGrid.appendChild(btn);
  }
}

// === クラフトステーションモーダル (C / [E] at クラフト台) ===
function renderCrafterModal() {
  crafterBagCap.textContent = `バックパック: ${getBagUsed()} / ${getBagMax()}`;
  crafterGrid.innerHTML = '';
  for (const r of CRAFT_RECIPES) {
    const owned = r.category === 'gear' && (state.gear[r.slot] || 0) >= r.tier;
    const prevMissing = r.category === 'gear' && r.tier > 1 && (state.gear[r.slot] || 0) < r.tier - 1;
    const affordable = canAfford(r.cost);

    const btn = document.createElement('button');
    btn.className = 'bp-item';
    if (owned) btn.classList.add('selected');
    if (prevMissing) btn.classList.add('locked');

    const costHtml = owned
      ? '<span class="bp-cost-chip ok">✅ 装備済み</span>'
      : prevMissing
      ? `<span class="bp-cost-chip short">🔒 T${r.tier - 1} を先に作成</span>`
      : Object.entries(r.cost)
          .map(([k, v]) => {
            const have = state.inv[k] || 0;
            return `<span class="bp-cost-chip ${have >= v ? 'ok' : 'short'}">${RESOURCE_DEFS[k].icon} ${have}/${v}</span>`;
          })
          .join('');

    btn.innerHTML = `
      <div class="bp-item-top">
        <span class="bp-item-title">${r.icon} ${r.name}</span>
        <span class="bp-item-key">${r.category === 'gear' ? '装備' : '消耗品'}</span>
      </div>
      <div class="bp-item-desc">${r.desc}</div>
      <div class="bp-costs">${costHtml}</div>
    `;
    btn.addEventListener('click', () => {
      if (owned || prevMissing) return;
      if (!affordable) {
        sound.playPlayerHurt();
        return showToast(`資源不足！（必要: ${formatCost(r.cost)}）`, '#ff9ebb');
      }
      spendCost(r.cost);
      if (r.category === 'gear') {
        state.gear[r.slot] = r.tier;
        if (r.slot === 'o2tank') state.o2 = getMaxO2();
        sound.playLevelUp();
        showToast(`✨ ${r.icon} ${r.name} を装備した！`, '#7ef2c9');
      } else {
        addItemToBag(r.output, 1, true);
        sound.playPickup();
        showToast(`⚒️ ${r.icon} ${r.name} をクラフトした！`, '#aef9ff');
      }
      saveGame();
      renderBuildBar();
      renderCrafterModal();
      updateHud();
    });
    crafterGrid.appendChild(btn);
  }
}

function dropItemFromBag(key) {
  if ((state.inv[key] || 0) <= 0) return;
  state.inv[key] -= 1;
  const look = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).normalize();
  const spawnPos = new THREE.Vector3(player.pos.x + look.x * 1.8, player.pos.y + 1.2, player.pos.z + look.z * 1.8);
  const vel = new THREE.Vector3(look.x * 4.5, 3.2, look.z * 4.5);
  world.spawnResource(key, spawnPos, vel);
  online.broadcastEvent('drop_item', {
    type: key,
    x: spawnPos.x, y: spawnPos.y, z: spawnPos.z,
    vx: vel.x, vy: vel.y, vz: vel.z
  });
  sound.playPickup();
  const def = RESOURCE_DEFS[key];
  showToast(`🗑️ ${def.icon} ${def.name} を地面に捨てた（拾い直し＆仲間への受け渡し可）`, '#fecdd3');
  renderInventoryModal();
  renderBuildBar();
  updateHud();
  saveGame();
}

// === バックパック＆装備モーダル (I) ===
function renderInventoryModal() {
  invModalCap.textContent = `所持数: ${getBagUsed()} / ${getBagMax()}`;
  gearStrip.innerHTML = `
    <span class="gear-badge">🎒 バックパック T${state.gear.backpack} (上限${getBagMax()})</span>
    <span class="gear-badge">🫧 酸素タンク T${state.gear.o2tank} (最大${getMaxO2()})</span>
    <span class="gear-badge">🥾 ブーツ T${state.gear.boots} (${Math.round(GEAR_STATS.boots[state.gear.boots] * 100)}%)</span>
    <span class="gear-badge">🚀 ジェットパック T${state.gear.jetpack}</span>
    <span class="gear-badge">💧 浄水フィルター: ${state.gear.waterFilter ? '装備済' : '未装備'}</span>
  `;
  invModalGrid.innerHTML = '';
  const allKeys = [...CONSUMABLE_KEYS, ...ORE_KEYS];
  let any = false;
  for (const k of allKeys) {
    const cnt = state.inv[k] || 0;
    if (cnt <= 0) continue;
    any = true;
    const def = RESOURCE_DEFS[k];
    const isConsumable = CONSUMABLE_KEYS.includes(k);
    const card = document.createElement('div');
    card.className = 'bp-item';
    card.innerHTML = `
      <div class="bp-item-top">
        <span class="bp-item-title">${def.icon} ${def.name}</span>
        <span class="bp-item-key">×${cnt}</span>
      </div>
      <div class="bp-item-desc">${def.desc || '建築・クラフト用資源'}</div>
      <div class="inv-card-actions">
        ${isConsumable ? '<button type="button" class="inv-act-btn use-btn">✨ 使う</button>' : ''}
        <button type="button" class="inv-act-btn drop-btn">🗑️ 地面に捨てる</button>
      </div>
    `;
    const useBtn = card.querySelector('.use-btn');
    if (useBtn) {
      useBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (k === 'o2Capsule') useOxygenCapsule();
        else if (k === 'waterBottle') useWaterBottle();
        else if (k === 'spaceFood') useSpaceFood();
        else if (k === 'microchip') useMicrochip();
      });
    }
    const dropBtn = card.querySelector('.drop-btn');
    dropBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropItemFromBag(k);
    });
    invModalGrid.appendChild(card);
  }
  if (!any) {
    invModalGrid.innerHTML = '<div style="color:#a8d4de;font-size:13px;">バックパックは空です。外に出て鉱石やクレートを集めよう！</div>';
  }
}

// === ストレージロッカーモーダル ([E] at ロッカー) ===
function renderLockerModal() {
  lockerBagCap.textContent = `${getBagUsed()}/${getBagMax()}`;
  lockerBagList.innerHTML = '';
  lockerStoreList.innerHTML = '';

  const allKeys = [...ORE_KEYS, ...CONSUMABLE_KEYS];
  for (const k of allKeys) {
    const def = RESOURCE_DEFS[k];
    const bCnt = state.inv[k] || 0;
    if (bCnt > 0) {
      const row = document.createElement('button');
      row.className = 'locker-row';
      row.innerHTML = `<span>${def.icon} ${def.name}</span><span>×${bCnt} →</span>`;
      row.addEventListener('click', () => {
        state.inv[k] -= 1;
        state.locker[k] = (state.locker[k] || 0) + 1;
        sound.playPickup();
        online.broadcastEvent('locker_sync', { locker: state.locker });
        renderLockerModal();
        renderBuildBar();
        updateHud();
        saveGame();
      });
      lockerBagList.appendChild(row);
    }
    const lCnt = state.locker[k] || 0;
    if (lCnt > 0) {
      const row = document.createElement('button');
      row.className = 'locker-row';
      row.innerHTML = `<span>← ${def.icon} ${def.name}</span><span>×${lCnt}</span>`;
      row.addEventListener('click', () => {
        if (getBagUsed() >= getBagMax()) {
          sound.playPlayerHurt();
          return showToast('🎒 バックパックがいっぱいです！', '#ff9ebb');
        }
        state.locker[k] -= 1;
        state.inv[k] = (state.inv[k] || 0) + 1;
        sound.playPickup();
        online.broadcastEvent('locker_sync', { locker: state.locker });
        renderLockerModal();
        renderBuildBar();
        updateHud();
        saveGame();
      });
      lockerStoreList.appendChild(row);
    }
  }
  if (!lockerBagList.children.length) lockerBagList.innerHTML = '<div style="color:#a8d4de;font-size:12px;">空です</div>';
  if (!lockerStoreList.children.length) lockerStoreList.innerHTML = '<div style="color:#a8d4de;font-size:12px;">まだ何も保管されていません</div>';
}

// === テラフォーミング詳細画面 ([E] at 進捗モニター) ===
function renderScreenTiModal() {
  const ti = getTi();
  const rates = getTotalRates();
  const pwr = getPowerStats();
  screenTiMult.textContent = `ロケット倍率: ×${getRocketMult().toFixed(1)} (${state.rocketCount}基発射済)`;
  screenTiBody.innerHTML = `
    <div class="ti-detail-grid">
      <div class="ti-detail-card"><span>🌍 総合 Ti</span><strong>${formatTi(ti)} (+${(rates.heat + rates.pressure + rates.oxygen + rates.biomass).toFixed(1)}/s)</strong></div>
      <div class="ti-detail-card"><span>⚡ 電力グリッド</span><strong>${pwr.cons} / ${pwr.prod} kW (${pwr.efficiency < 1 ? '電力不足' : '正常'})</strong></div>
      <div class="ti-detail-card"><span>🔥 熱量 (Heat)</span><strong>${formatHeat(state.metrics.heat)} (+${rates.heat.toFixed(1)}/s)</strong></div>
      <div class="ti-detail-card"><span>💨 気圧 (Pressure)</span><strong>${formatPressure(state.metrics.pressure)} (+${rates.pressure.toFixed(1)}/s)</strong></div>
      <div class="ti-detail-card"><span>🫧 酸素 (Oxygen)</span><strong>${formatOxygen(state.metrics.oxygen)} (+${rates.oxygen.toFixed(1)}/s)</strong></div>
      <div class="ti-detail-card"><span>🌿 生物 (Biomass)</span><strong>${formatBiomass(state.metrics.biomass)} (+${rates.biomass.toFixed(1)}/s)</strong></div>
    </div>
    <div class="stage-checklist">
      ${STAGES.map((s) => `<div class="stage-chip ${ti >= s.minTi ? 'done' : ''}">${ti >= s.minTi ? '✅' : '⬜'} ${s.name.replace(/^STAGE \d+: /, '')} (${formatTi(s.minTi)})</div>`).join('')}
    </div>
  `;
}

// === 下部クイックビルドバー ===
function renderBuildBar() {
  buildBar.innerHTML = '';
  for (const b of BUILDINGS) {
    const unlocked = isBuildingUnlocked(b, state.metrics, state.unlockedIds);
    const affordable = unlocked && canAfford(b.cost);
    const btn = document.createElement('button');
    btn.className = 'build-slot';
    if (!unlocked) btn.classList.add('locked');
    else btn.classList.add(affordable ? 'affordable' : 'unaffordable');
    if (selectedBuildId === b.id) btn.classList.add('selected');

    btn.innerHTML = `
      <span class="build-key">${b.key ? `[${b.key}]` : '[B]'}</span>
      <span class="build-icon">${b.icon}</span>
      <span class="build-name">${b.name}</span>
      <span class="build-cost">${unlocked ? formatCost(b.cost) : `🔒 ${formatUnlockRequirement(b)}`}</span>
    `;
    btn.title = `${b.name}: ${b.desc}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!unlocked) return showToast(`🔒 ${formatUnlockRequirement(b)} で解放されます`, '#ffd166');
      setDeconstructMode(false);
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
  if (id && deconstructMode) {
    deconstructMode = false;
    deconstructBanner.classList.add('hidden');
    crosshair.classList.remove('deconstruct');
  }
  selectedBuildId = id;
  if (id) {
    const def = BUILDINGS.find((b) => b.id === id);
    // 居住モジュール・ガラス居住区・バイオドーム選択時は、入口が自動でプレイヤー側を向く！
    if (def && def.enterable) {
      buildYaw = Math.round(player.yaw / (Math.PI / 2)) * (Math.PI / 2);
    }
    ghostMesh = createBuildingMesh(id, true);
    scene.add(ghostMesh);
    buildSelectedName.textContent = `${def.icon} ${def.name} (${def.desc})`;
    buildModeBanner.classList.remove('hidden');
  } else {
    buildModeBanner.classList.add('hidden');
  }
  renderBuildBar();
}

function tintGhostMesh(affordable) {
  if (!ghostMesh) return;
  const targetHex = affordable ? 0x5ce1e6 : 0xff4d6d;
  ghostMesh.traverse((o) => {
    if (o.isMesh && o.material && o.material.emissive) {
      o.material.emissive.setHex(targetHex);
      o.material.emissiveIntensity = affordable ? 0.28 : 0.65;
    }
  });
}

// === インタラクト実行（クレート・クラフト台・ロッカー・進捗画面・食料栽培機・水回収機・ロケット発射！） ===
function tryInteractAimed() {
  if (!aimedInteract) return false;
  const { kind, target } = aimedInteract;

  if (kind === 'crate') {
    if (target.opened) return true;
    world.markCrateOpened(target);
    if (!state.openedCrates.includes(target.id)) state.openedCrates.push(target.id);
    const parts = [];
    let overflow = 0;
    for (const [k, v] of Object.entries(target.loot)) {
      const added = addItemToBag(k, v, true);
      if (added < v) overflow += v - added;
      parts.push(`${RESOURCE_DEFS[k].icon}${v}`);
    }
    fireLaser(target.pos, 0x38bdf8);
    sound.playChest();
    spawnSpark(target.pos, 0x38bdf8, 16);
    showToast(`📦 補給クレート開封！ ${parts.join(' ')}${overflow > 0 ? ' (超過分はロッカーへ転送)' : ''}`, '#ffd166');
    online.broadcastEvent('crate_open', { crateId: target.id });
    if (overflow > 0) online.broadcastEvent('locker_sync', { locker: state.locker });
    renderBuildBar();
    updateHud();
    saveGame();
    return true;
  }

  if (kind === 'pod_crafter' || kind === 'crafter') {
    openModal(crafterModal, renderCrafterModal);
    return true;
  }
  if (kind === 'locker') {
    openModal(lockerModal, renderLockerModal);
    return true;
  }
  if (kind === 'screen_ti') {
    openModal(screenTiModal, renderScreenTiModal);
    return true;
  }
  if (kind === 'food_grower') {
    if (!target.readyProduct) {
      showToast(`🌱 栽培中... あと ${Math.ceil(target.readyTimer)} 秒`, '#aef9ff');
      return true;
    }
    target.readyProduct = false;
    target.readyTimer = 28;
    addItemToBag('spaceFood', 1, true);
    sound.playPickup();
    spawnSpark(target.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x45e688, 10);
    showToast('🌱 食料栽培機から 🍱宇宙食 +1 を収穫した！', '#7ef2c9');
    updateHud();
    return true;
  }
  if (kind === 'condenser') {
    if (!target.readyProduct) {
      showToast(`💧 大気水回収中... あと ${Math.ceil(target.readyTimer)} 秒`, '#aef9ff');
      return true;
    }
    target.readyProduct = false;
    target.readyTimer = 18;
    addItemToBag('waterBottle', 1, true);
    sound.playPickup();
    spawnSpark(target.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x5ce1e6, 10);
    showToast('💧 大気水回収機から 💧水ボトル +1 を回収した！', '#5ce1e6');
    updateHud();
    return true;
  }
  if (kind === 'ore_extractor') {
    if (!target.readyProduct) {
      showToast(`🏭 鉱石抽出中... あと ${Math.ceil(target.readyTimer)} 秒`, '#aef9ff');
      return true;
    }
    target.readyProduct = false;
    target.readyTimer = 20;
    const pool = ['iron', 'titanium', 'aluminum', 'iridium', 'uranium', 'superAlloy'];
    const picked = [pool[Math.floor(Math.random() * 4)], pool[Math.floor(Math.random() * pool.length)]];
    for (const k of picked) addItemToBag(k, 1, true);
    sound.playPickup();
    spawnSpark(target.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xf97316, 12);
    showToast(`🏭 鉱石抽出機から ${picked.map((k) => RESOURCE_DEFS[k].icon + RESOURCE_DEFS[k].name).join('・')} を回収！`, '#ffd166');
    renderBuildBar();
    updateHud();
    return true;
  }
  if (kind === 'rocket') {
    openModal(rocketModal, () => renderRocketModal(target));
    return true;
  }
  return false;
}

function tryDeconstructAimed() {
  if (!deconstructMode || !aimedBuilding) return;
  const rec = aimedBuilding;
  const pos = rec.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
  world.removePlacedBuilding(rec);
  online.broadcastEvent('deconstruct', { id: rec.typeId, x: rec.pos.x, y: rec.pos.y, z: rec.pos.z });
  refundCost(rec.def.cost);
  fireLaser(pos, 0xff7b54);
  toolRecoil = 0.22;
  sound.playPickup();
  spawnSpark(pos, 0xff9a76, 16);
  showToast(`🔨 ${rec.def.icon} ${rec.def.name} を解体（資源100%返却！）`, '#ffd166');
  aimedBuilding = null;
  saveGame();
  renderBuildBar();
  updateHud();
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
  fireLaser(ghostPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x7ef2c9);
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
  if (getBagUsed() >= getBagMax()) {
    sound.playPlayerHurt();
    showToast('🎒 バックパックがいっぱいです！ロッカーへ預けるか装備を強化しよう！', '#ff9ebb');
    return;
  }
  const rn = aimedResource;
  rn.collected = true;
  rn.mesh.visible = false;
  if (rn.body) {
    physics.removeDynamicBody(rn.body);
    rn.body = null;
  }
  rn.respawnTimer = 26 + Math.random() * 14;
  state.inv[rn.type] = (state.inv[rn.type] || 0) + 1;
  lastCollectedType = rn.type;
  fireLaser(rn.pos, RESOURCE_DEFS[rn.type].color);
  toolRecoil = 0.2;
  sound.playPickup();
  spawnSpark(rn.pos, RESOURCE_DEFS[rn.type].color, 8);
  showToast(`${RESOURCE_DEFS[rn.type].icon} ${RESOURCE_DEFS[rn.type].name} +1 (${getBagUsed()}/${getBagMax()})`, '#aef9ff');
  renderBuildBar();
  updateHud();
}

// [G] 物理投擲
function throwPhysicsItem() {
  if (gameState !== 'playing') return;
  sound.init();
  sound.playBubbleShot();
  toolRecoil = 0.24;
  const look = new THREE.Vector3();
  camera.getWorldDirection(look);
  const startPos = camera.position.clone().addScaledVector(look, 1.5);
  const throwVel = look.multiplyScalar(17.5).add(new THREE.Vector3(0, 4.5, 0));
  const type = state.inv.ice > 0 ? 'ice' : 'iron';
  const node = world.spawnResource(type, startPos, throwVel);
  if (node && node.body) {
    node.body.onSplash = (p) => {
      sound.playPickup();
      spawnSpark(p, 0x9ef7ff, 12);
    };
  }
  showToast('❄️ 物理アイテムを投げた！（水に浮いて転がります）', '#9ef7ff');
}

// [M] 隕石シャワーイベント（オンライン全員に同じ隕石シャワーを同期落下！）
function triggerMeteorEvent(count = 2, forcedType = null, fromRemote = false, centerX = null, centerZ = null) {
  if (gameState !== 'playing') return;
  sound.init();
  sound.playNova();
  const cx = centerX !== null ? centerX : player.pos.x;
  const cz = centerZ !== null ? centerZ : player.pos.z;
  if (!fromRemote) {
    online.broadcastEvent('meteor', { count, forcedType, centerX: cx, centerZ: cz });
  }
  const label = forcedType ? `${RESOURCE_DEFS[forcedType].icon}${RESOURCE_DEFS[forcedType].name}小惑星` : '希少鉱石隕石';
  showToast(`☄️ 隕石シャワー接近！上空から${label}が落下中！`, '#ffd166');

  for (let m = 0; m < count; m++) {
    setTimeout(() => {
      if (gameState === 'title') return;
      const ang = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 26;
      const tx = cx + Math.cos(ang) * dist;
      const tz = cz + Math.sin(ang) * dist;
      const startPos = new THREE.Vector3(tx - 24, 50, tz - 18);

      const meteorMesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.35, 1),
        new THREE.MeshStandardMaterial({
          color: 0x3b2a26,
          emissive: forcedType === 'uranium' ? 0x22c55e : 0xff5511,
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
          spawnSpark(hitPos, forcedType === 'uranium' ? 0x52ff6e : 0xff7b3a, 24);
          spawnSpark(hitPos, 0xffd166, 16);
          scene.remove(meteorMesh);
          physics.removeDynamicBody(meteorBody);

          const loot = forcedType
            ? [forcedType, forcedType, forcedType, 'superAlloy', 'aluminum']
            : ['iridium', 'uranium', 'aluminum', 'iron', 'titanium', 'cobalt'];
          for (const t of loot) {
            const vel = new THREE.Vector3((Math.random() - 0.5) * 11, 7 + Math.random() * 5, (Math.random() - 0.5) * 11);
            world.spawnResource(t, hitPos.clone().add(new THREE.Vector3(0, 1.0, 0)), vel);
          }
          showToast(`💥 隕石着弾！${label}の希少資源が飛び散った！`, '#ffd166');
        }
      });
    }, m * 750);
  }
}

// === 複数セーブデータ（ワールド）管理 ===
let saveWorlds = [];
let activeSlotId = 'world_1';

function readSaveIndex() {
  try {
    const raw = localStorage.getItem(SAVE_INDEX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return null;
}

function writeSaveIndex() {
  try {
    localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(saveWorlds));
    localStorage.setItem(ACTIVE_SLOT_KEY, activeSlotId);
  } catch {}
}

function initSaveSlots() {
  let list = readSaveIndex();
  if (!list) {
    // 既存の旧セーブがあれば自動で「メインワールド」へ引き継ぎ！
    const legacy = localStorage.getItem(LEGACY_SAVE_KEY);
    const id = 'world_1';
    let ti = 0, stageIdx = 0, bCount = 0;
    if (legacy) {
      localStorage.setItem(SLOT_PREFIX + id, legacy);
      try {
        const d = JSON.parse(legacy);
        if (d.metrics) ti = (d.metrics.heat || 0) + (d.metrics.pressure || 0) + (d.metrics.oxygen || 0) + (d.metrics.biomass || 0);
        stageIdx = d.stageIdx || 0;
        bCount = Array.isArray(d.buildings) ? d.buildings.length : 0;
      } catch {}
    }
    list = [{ id, name: '惑星プライム #1', ti, stageIdx, bCount, updatedAt: Date.now() }];
  }
  saveWorlds = list;
  const savedActive = localStorage.getItem(ACTIVE_SLOT_KEY);
  activeSlotId = saveWorlds.some((w) => w.id === savedActive) ? savedActive : saveWorlds[0].id;
  writeSaveIndex();
}

function buildSavePayload() {
  return {
    morph: state.morph,
    hp: state.hp,
    o2: state.o2,
    water: state.water,
    food: state.food,
    gear: state.gear,
    inv: state.inv,
    locker: state.locker,
    openedCrates: state.openedCrates,
    rocketCount: state.rocketCount,
    rocketBonuses: state.rocketBonuses,
    gpsUnlocked: state.gpsUnlocked,
    metrics: state.metrics,
    stageIdx: state.stageIdx,
    victoryShown: state.victoryShown,
    unlockedIds: state.unlockedIds,
    shared: state.shared,
    buildings: world.placedBuildings.map((b) => ({
      id: b.typeId, x: b.pos.x, y: b.pos.y, z: b.pos.z, yaw: b.yaw || 0
    }))
  };
}

function saveGame() {
  try {
    const payload = buildSavePayload();
    localStorage.setItem(SLOT_PREFIX + activeSlotId, JSON.stringify(payload));
    const meta = saveWorlds.find((w) => w.id === activeSlotId);
    if (meta) {
      meta.ti = getTi();
      meta.stageIdx = state.stageIdx;
      meta.bCount = world.placedBuildings.length;
      meta.updatedAt = Date.now();
    }
    writeSaveIndex();
  } catch {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SLOT_PREFIX + activeSlotId);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.morph) state.morph = data.morph;
    if (typeof data.hp === 'number') state.hp = data.hp;
    if (typeof data.o2 === 'number') state.o2 = data.o2;
    if (typeof data.water === 'number') state.water = data.water;
    if (typeof data.food === 'number') state.food = data.food;
    if (data.gear) Object.assign(state.gear, data.gear);
    if (data.inv) Object.assign(state.inv, data.inv);
    if (data.locker) state.locker = data.locker;
    if (typeof data.rocketCount === 'number') state.rocketCount = data.rocketCount;
    if (data.rocketBonuses) Object.assign(state.rocketBonuses, data.rocketBonuses);
    if (data.gpsUnlocked) {
      state.gpsUnlocked = true;
      gpsRadar.classList.remove('hidden');
    }
    if (data.metrics) Object.assign(state.metrics, data.metrics);
    if (typeof data.stageIdx === 'number') state.stageIdx = data.stageIdx;
    if (data.victoryShown) state.victoryShown = true;
    if (Array.isArray(data.unlockedIds)) state.unlockedIds = data.unlockedIds;
    if (data.shared && typeof data.shared === 'object') Object.assign(state.shared, data.shared);
    if (Array.isArray(data.openedCrates)) {
      state.openedCrates = data.openedCrates;
      for (const cid of data.openedCrates) {
        const cr = world.supplyCrates.find((c) => c.id === cid);
        if (cr) world.markCrateOpened(cr);
      }
    }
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

let selectedNewWorldType = 'prime';
let selectedWorldCategory = 'all';

function renderWorldCategoryBar() {
  if (!worldCatBar) return;
  worldCatBar.innerHTML = '';
  for (const cat of WORLD_CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `world-cat-btn${selectedWorldCategory === cat.id ? ' active' : ''}`;
    btn.textContent = cat.label;
    btn.addEventListener('click', () => {
      selectedWorldCategory = cat.id;
      renderWorldCategoryBar();
      renderWorldPresetGrid();
    });
    worldCatBar.appendChild(btn);
  }
}

function renderWorldPresetGrid() {
  if (!worldPresetGrid) return;
  const q = (worldSearchInput?.value || '').trim().toLowerCase();
  const filtered = WORLD_PRESETS.filter((wp) => {
    if (selectedWorldCategory !== 'all' && wp.category !== selectedWorldCategory) return false;
    if (!q) return true;
    if (wp.name.toLowerCase().includes(q) || wp.desc.toLowerCase().includes(q)) return true;
    return wp.regions.some((r) => r.biome.name.toLowerCase().includes(q));
  });

  if (worldCountLabel) worldCountLabel.textContent = `${filtered.length} / ${WORLD_PRESETS.length} 世界`;
  worldPresetGrid.innerHTML = '';
  for (const wp of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bp-item${selectedNewWorldType === wp.id ? ' selected' : ''}`;
    const previewTags = wp.regions
      .slice(0, 4)
      .map((r) => `<span class="world-biome-tag">${r.biome.icon} ${r.biome.name}</span>`)
      .join('') + `<span class="world-biome-tag">+他${wp.regions.length - 4}種</span>`;
    btn.innerHTML = `
      <div class="bp-item-top">
        <span class="bp-item-title">${wp.icon} #${wp.index + 1} ${wp.name}</span>
      </div>
      <div class="bp-item-desc">${wp.desc}</div>
      <div class="world-biome-tags">${previewTags}</div>
    `;
    btn.addEventListener('click', () => {
      selectedNewWorldType = wp.id;
      renderWorldPresetGrid();
    });
    worldPresetGrid.appendChild(btn);
  }
  if (filtered.length === 0) {
    worldPresetGrid.innerHTML = '<div style="color:#a8d4de;font-size:13px;padding:12px;">条件に一致する世界が見つかりませんでした</div>';
  }
}
if (worldSearchInput) {
  worldSearchInput.addEventListener('input', renderWorldPresetGrid);
}

function playWorldSlot(id, skipLock = false) {
  const meta = saveWorlds.find((w) => w.id === id) || saveWorlds[0];
  if (!meta) return;
  if (gameState === 'playing' || gameState === 'modal') saveGame();
  activeSlotId = meta.id;
  writeSaveIndex();
  const targetType = meta.worldType || 'prime';
  // 惑星タイプが異なる、またはプレイ中からのワールド切替時はリロードして地形を完全再構築し即開始！
  if (targetType !== getWorldType() || gameState !== 'title') {
    try { sessionStorage.setItem('axolotl_autostart_slot', meta.id); } catch {}
    window.location.reload();
    return;
  }
  worldSelectScreen.classList.add('hidden');
  worldCreateScreen.classList.add('hidden');
  startGameSession(skipLock);
  try { online.resumeSavedSession(); } catch {}
}

function createNewSaveWorld(rawName, worldType = 'prime', autoPlay = false) {
  const name = (rawName || '').trim() || `惑星プライム #${saveWorlds.length + 1}`;
  const id = `world_${Date.now()}`;
  saveWorlds.unshift({ id, name, worldType, ti: 0, stageIdx: 0, bCount: 0, updatedAt: Date.now() });
  activeSlotId = id;
  writeSaveIndex();
  if (autoPlay || gameState === 'playing' || gameState === 'modal') {
    try { sessionStorage.setItem('axolotl_autostart_slot', id); } catch {}
    window.location.reload();
  } else {
    renderSaveLists();
  }
}

function switchToSaveWorld(id) {
  playWorldSlot(id, true);
}

function deleteSaveWorld(id) {
  if (saveWorlds.length <= 1) {
    showToast('⚠️ 最後の1つのワールドは削除できません（新規作成後に削除可）', '#ffd166');
    return;
  }
  localStorage.removeItem(SLOT_PREFIX + id);
  saveWorlds = saveWorlds.filter((w) => w.id !== id);
  const deletedActive = activeSlotId === id;
  if (deletedActive) activeSlotId = saveWorlds[0].id;
  writeSaveIndex();
  if (deletedActive && gameState !== 'title') {
    window.location.reload();
  } else {
    renderSaveLists();
    showToast('🗑️ セーブデータを削除しました', '#fecdd3');
  }
}

function renderSaveLists() {
  const renderInto = (el, inGame) => {
    if (!el) return;
    el.innerHTML = '';
    for (const w of saveWorlds) {
      const isAct = w.id === activeSlotId;
      const preset = WORLD_PRESETS.find((p) => p.id === (w.worldType || 'prime')) || WORLD_PRESETS[0];
      const row = document.createElement('div');
      row.className = `save-slot-row${isAct ? ' active' : ''}`;
      const dtStr = w.updatedAt ? new Date(w.updatedAt).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      row.innerHTML = `
        <div class="save-slot-info">
          <span class="save-slot-name">${preset.icon} ${w.name}</span>
          <span class="save-slot-meta">${preset.name.split('（')[0]} / STAGE ${w.stageIdx || 0} / ${formatTi(w.ti || 0)} / 設備${w.bCount || 0}個${dtStr ? ` (${dtStr})` : ''}</span>
        </div>
        <div class="save-slot-btns">
          ${!inGame ? '<button type="button" class="mini-btn play-slot-btn" style="border-color:rgba(249,115,22,0.7);background:rgba(249,115,22,0.28);">▶ プレイ</button>' : (!isAct ? '<button type="button" class="mini-btn switch-btn">切替</button>' : '')}
          ${saveWorlds.length > 1 ? '<button type="button" class="mini-btn del-btn" style="border-color:rgba(251,113,133,0.5);color:#fecdd3;">削除</button>' : ''}
        </div>
      `;
      const playBtn = row.querySelector('.play-slot-btn');
      if (playBtn) {
        playBtn.addEventListener('click', () => {
          try { sound.init(); sound.playCrystal(); } catch {}
          playWorldSlot(w.id, false);
        });
      }
      const sw = row.querySelector('.switch-btn');
      if (sw) sw.addEventListener('click', () => switchToSaveWorld(w.id));
      const del = row.querySelector('.del-btn');
      if (del) del.addEventListener('click', () => deleteSaveWorld(w.id));
      el.appendChild(row);
    }
  };
  renderInto(titleSaveListEl, false);
  renderInto(saveListEl, true);
}

initSaveSlots();
renderSaveLists();
renderWorldPresetGrid();

// === HUD 更新 ===
function updateHud() {
  if (player.indoors) {
    envBadge.textContent = `🏠 屋内（${player.indoorName}）`;
    envBadge.className = 'env-badge indoors';
  } else if (player.inWater) {
    envBadge.textContent = '🌊 水中（3D遊泳）';
    envBadge.className = 'env-badge in-water';
  } else if (player.isJetpacking) {
    envBadge.textContent = '🚀 ジェットパック飛行';
    envBadge.className = 'env-badge jetpack';
  } else {
    envBadge.textContent = '🏜️ 陸地（歩行）';
    envBadge.className = 'env-badge';
  }

  const maxO2 = getMaxO2();
  hpFill.style.width = `${state.hp}%`;
  hpFill.classList.toggle('low', state.hp < 28);
  hpText.textContent = `${Math.ceil(state.hp)}`;

  o2Fill.style.width = `${Math.min(100, (state.o2 / maxO2) * 100)}%`;
  o2Fill.classList.toggle('low', state.o2 < maxO2 * 0.25);
  o2Text.textContent = `${Math.ceil(state.o2)}/${maxO2}`;

  waterFill.style.width = `${state.water}%`;
  waterFill.classList.toggle('low', state.water < 25);
  waterText.textContent = `${Math.ceil(state.water)}%`;

  foodFill.style.width = `${state.food}%`;
  foodFill.classList.toggle('low', state.food < 25);
  foodText.textContent = `${Math.ceil(state.food)}%`;

  const pwr = getPowerStats();
  powerText.textContent = `${pwr.cons} / ${pwr.prod} kW`;
  powerBadge.textContent = pwr.efficiency < 1 ? '電力不足' : '正常';
  powerBadge.className = `power-badge ${pwr.efficiency < 1 ? 'low' : 'ok'}`;

  const used = getBagUsed();
  const maxBag = getBagMax();
  bagCapEl.textContent = `${used} / ${maxBag}`;
  bagCapEl.classList.toggle('full', used >= maxBag);

  qcO2El.textContent = String(state.inv.o2Capsule || 0);
  qcWaterEl.textContent = String(state.inv.waterBottle || 0);
  qcFoodEl.textContent = String(state.inv.spaceFood || 0);

  // 左上インベントリ（所持している鉱石を中心にコンパクト表示）
  invGridEl.innerHTML = ORE_KEYS.filter((k) => (state.inv[k] || 0) > 0 || ['iron', 'titanium', 'silicon', 'magnesium', 'cobalt', 'ice'].includes(k))
    .slice(0, 8)
    .map((k) => `<div class="inv-item"><span>${RESOURCE_DEFS[k].icon} ${RESOURCE_DEFS[k].name}</span><strong>${state.inv[k] || 0}</strong></div>`)
    .join('');

  const ti = getTi();
  const rates = getTotalRates();
  const totalRate = rates.heat + rates.pressure + rates.oxygen + rates.biomass;

  const st = STAGES[state.stageIdx];
  ltiStageEl.textContent = st.name;
  rocketMultEl.textContent = `🚀 ×${getRocketMult().toFixed(1)}`;
  ltiValueEl.textContent = formatTi(ti);
  ltiRateEl.textContent = `+${totalRate.toFixed(1)} kTi/s`;

  if (state.stageIdx < STAGES.length - 1) {
    const pct = Math.max(0, Math.min(100, ((ti - st.minTi) / (st.nextTi - st.minTi)) * 100));
    ltiProgressFill.style.width = `${pct}%`;
    ltiNextEl.textContent = `次の変化: ${st.nextName} (${formatTi(st.nextTi)})`;
  } else {
    ltiProgressFill.style.width = '100%';
    ltiNextEl.textContent = '✨ 惑星テラフォーミング完了！';
  }

  mHeatEl.textContent = formatHeat(state.metrics.heat);
  mPressureEl.textContent = formatPressure(state.metrics.pressure);
  mOxygenEl.textContent = formatOxygen(state.metrics.oxygen);
  mBiomassEl.textContent = formatBiomass(state.metrics.biomass);

  const nextLocked = BUILDINGS.find((b) => !isBuildingUnlocked(b, state.metrics, state.unlockedIds));
  nextUnlockEl.textContent = nextLocked
    ? `🔓 次解放: ${nextLocked.icon} ${nextLocked.name} (${formatUnlockRequirement(nextLocked)})`
    : '🎉 全ブループリント解放済み！';
}

function drawGpsRadar() {
  if (!state.gpsUnlocked || !gpsCtx) return;
  const w = gpsCanvas.width;
  const h = gpsCanvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const scale = 0.14; // 超広大ワールド向け 460m 半径をレーダーに投影

  gpsCtx.clearRect(0, 0, w, h);
  gpsCtx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
  gpsCtx.lineWidth = 1;
  for (const r of [22, 44, 64]) {
    gpsCtx.beginPath();
    gpsCtx.arc(cx, cy, r, 0, Math.PI * 2);
    gpsCtx.stroke();
  }

  const plot = (wx, wz, col, sz) => {
    const dx = (wx - player.pos.x) * scale;
    const dz = (wz - player.pos.z) * scale;
    // プレイヤー向き基準で回転
    const cos = Math.cos(player.yaw);
    const sin = Math.sin(player.yaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    if (Math.hypot(rx, rz) > 63) return;
    gpsCtx.fillStyle = col;
    gpsCtx.beginPath();
    gpsCtx.arc(cx + rx, cy + rz, sz, 0, Math.PI * 2);
    gpsCtx.fill();
  };

  // 着陸ポッド・全7大ランドマーク・建築物・未開封クレート
  plot(world.podPos.x, world.podPos.z, '#34d399', 4);
  for (const lm of world.landmarks || []) {
    plot(lm.x, lm.z, lm.color, 4.2);
  }
  for (const b of world.placedBuildings) plot(b.pos.x, b.pos.z, '#38bdf8', 2.4);
  for (const c of world.supplyCrates) {
    if (!c.opened) plot(c.pos.x, c.pos.z, c.golden ? '#fbbf24' : '#60a5fa', c.golden ? 3.5 : 2.2);
  }

  // プレイヤー中央三角マーカー
  gpsCtx.fillStyle = '#ffffff';
  gpsCtx.beginPath();
  gpsCtx.moveTo(cx, cy - 5);
  gpsCtx.lineTo(cx - 3.8, cy + 4);
  gpsCtx.lineTo(cx + 3.8, cy + 4);
  gpsCtx.closePath();
  gpsCtx.fill();
}

// === Pointer Lock ===
function requestLock() {
  if (gameState !== 'playing') return;
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && typeof p.catch === 'function') p.catch(() => {});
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

// === タイトル → プレイ → セーブ選択 → 新規作成（世界選択）→ プレイ ===
btnPlayMenu.addEventListener('click', () => {
  try { sound.init(); sound.playPickup(); } catch {}
  renderSaveLists();
  titleScreen.classList.add('hidden');
  worldSelectScreen.classList.remove('hidden');
});
btnBackTitle.addEventListener('click', () => {
  worldSelectScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
});
btnGotoCreate.addEventListener('click', () => {
  try { sound.init(); sound.playPickup(); } catch {}
  createWorldNameInput.value = `惑星プライム #${saveWorlds.length + 1}`;
  if (worldSearchInput) worldSearchInput.value = '';
  selectedWorldCategory = 'all';
  renderWorldCategoryBar();
  renderWorldPresetGrid();
  worldSelectScreen.classList.add('hidden');
  worldCreateScreen.classList.remove('hidden');
});
btnBackSelect.addEventListener('click', () => {
  worldCreateScreen.classList.add('hidden');
  worldSelectScreen.classList.remove('hidden');
});
btnConfirmCreatePlay.addEventListener('click', () => {
  try { sound.init(); sound.playCrystal(); } catch {}
  createNewSaveWorld(createWorldNameInput.value, selectedNewWorldType, true);
});

// === プレイ中ミニマルメニュー（☰）＆ワールド退出 ===
btnMenu.addEventListener('click', () => {
  if (gameState === 'title') return;
  sound.init();
  if (!pauseModal.classList.contains('hidden')) { closeAllModals(); requestLock(); }
  else openModal(pauseModal);
});
btnPauseResume.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnPauseSaves.addEventListener('click', () => { openModal(saveModal, renderSaveLists); });
btnPauseOnline.addEventListener('click', () => {
  online.setProfile(playerNameInput.value, state.morph);
  openModal(onlineModal);
});
btnPauseComms.addEventListener('click', () => { openModal(commsModal); });
btnPauseHelp.addEventListener('click', () => { openModal(helpModal); });
btnPauseLight.addEventListener('click', () => { toggleFlashlight(); });
btnPauseSound.addEventListener('click', () => {
  sound.init();
  const muted = sound.toggleMute();
  btnPauseSound.textContent = muted ? '🔇 サウンド: OFF' : '🔊 サウンド: ON';
});
btnExitWorld.addEventListener('click', () => {
  isExitingWorld = true;
  saveGame();
  try {
    online.leaveRoom();
    sessionStorage.removeItem('axolotl_autostart_slot');
    sessionStorage.setItem('axolotl_open_select', '1');
  } catch {}
  window.location.reload();
});

btnCloseSave.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnManualSave.addEventListener('click', () => {
  saveGame();
  renderSaveLists();
  sound.playPickup();
  showToast('💾 現在のワールドを手動セーブしました！', '#7ef2c9');
});
btnCreateWorld.addEventListener('click', () => {
  saveGame();
  createNewSaveWorld(newWorldNameInput.value, 'prime', true);
});
btnExportSave.addEventListener('click', () => {
  saveGame();
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(buildSavePayload()))));
  navigator.clipboard?.writeText(code);
  showToast('📤 バックアップコードをクリップボードへコピーしました！', '#ffd166');
});
btnImportSave.addEventListener('click', () => {
  const raw = (importSaveInput.value || '').trim();
  if (!raw) return showToast('⚠️ バックアップコードを貼り付けてください', '#ff9ebb');
  try {
    const json = decodeURIComponent(escape(atob(raw)));
    JSON.parse(json);
    localStorage.setItem(SLOT_PREFIX + activeSlotId, json);
    showToast('📥 セーブデータを復元しました！再読み込みします...', '#7ef2c9');
    setTimeout(() => window.location.reload(), 600);
  } catch {
    showToast('❌ 無効なバックアップコードです', '#ff9ebb');
  }
});
btnCraftO2.addEventListener('click', () => { sound.init(); useOxygenCapsule(); });
btnDepositOres.addEventListener('click', () => {
  let moved = 0;
  for (const k of ORE_KEYS) {
    const cnt = state.inv[k] || 0;
    if (cnt > 0) {
      state.locker[k] = (state.locker[k] || 0) + cnt;
      state.inv[k] = 0;
      moved += cnt;
    }
  }
  if (moved > 0) {
    sound.playPickup();
    online.broadcastEvent('locker_sync', { locker: state.locker });
    showToast(`🗄️ 鉱石 ${moved} 個をロッカーへ預けました！`, '#7ef2c9');
    renderLockerModal();
    renderBuildBar();
    updateHud();
    saveGame();
  }
});

btnCloseBlueprint.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseCrafter.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseInventory.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseLocker.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseScreenTi.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseRocket.addEventListener('click', () => { closeAllModals(); requestLock(); });
btnCloseOnline.addEventListener('click', () => { closeAllModals(); });
btnCloseComms.addEventListener('click', () => { closeAllModals(); });
btnCloseHelp.addEventListener('click', () => { closeAllModals(); });
btnKeepBuilding.addEventListener('click', () => { closeAllModals(); });

btnHostRoom.addEventListener('click', () => {
  online.setProfile(playerNameInput.value, state.morph);
  online.hostRoom();
});
btnJoinRoom.addEventListener('click', () => {
  online.setProfile(playerNameInput.value, state.morph);
  online.joinRoom(joinCodeInput.value);
});
btnLeaveRoom.addEventListener('click', () => {
  online.leaveRoom();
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
  if (e.key === 'Enter') { online.sendChat(chatInput.value); chatInput.value = ''; }
});
btnResetSave.addEventListener('click', () => {
  localStorage.removeItem(SLOT_PREFIX + activeSlotId);
  window.location.reload();
});

function startGameSession(skipLock = false) {
  const loaded = loadGame();
  if (!loaded) pushComm(STAGES[0].commTitle, STAGES[0].commBody, true);
  online.setProfile(playerNameInput.value, state.morph);

  gameState = 'playing';
  titleScreen.classList.add('hidden');
  worldSelectScreen.classList.add('hidden');
  worldCreateScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  handGroup.visible = true;
  btnMenu.classList.remove('hidden');
  renderBuildBar();
  updateHud();
  if (!skipLock) requestLock();
}

// 起動時の自動遷移（退出後のセーブ選択画面を最優先 → 新規作成/切替直後 → オンライン自動復帰）
const autoStartSlot = sessionStorage.getItem('axolotl_autostart_slot');
const openSelectAfterExit = sessionStorage.getItem('axolotl_open_select');
const savedOnlineSession = OnlineManager.getSavedSession();
if (openSelectAfterExit) {
  sessionStorage.removeItem('axolotl_open_select');
  renderSaveLists();
  titleScreen.classList.add('hidden');
  worldSelectScreen.classList.remove('hidden');
} else if (autoStartSlot) {
  sessionStorage.removeItem('axolotl_autostart_slot');
  activeSlotId = autoStartSlot;
  writeSaveIndex();
  startGameSession(true);
} else if (savedOnlineSession) {
  playerNameInput.value = savedOnlineSession.name || '開拓隊員';
  state.morph = savedOnlineSession.morph || state.morph;
  startGameSession(true);
  online.resumeSavedSession();
  showToast(`🌐 ルーム ${savedOnlineSession.roomCode} を維持して自動復帰しました！`, '#7ef2c9');
}

// === キーボード＆マウス入力（マイクラ準拠操作！） ===
window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (gameState === 'title') return;

  // E / I：インベントリ（マイクラ標準の E キー！）
  if (e.code === 'KeyE' || e.code === 'KeyI') {
    if (!inventoryModal.classList.contains('hidden')) { closeAllModals(); requestLock(); }
    else if (gameState === 'playing') openModal(inventoryModal, renderInventoryModal);
    return;
  }
  if (e.code === 'Tab') {
    e.preventDefault();
    if (!blueprintModal.classList.contains('hidden')) { closeAllModals(); requestLock(); }
    else openModal(blueprintModal, renderBlueprintModal);
    return;
  }
  if (e.code === 'KeyB') {
    if (!blueprintModal.classList.contains('hidden')) { closeAllModals(); requestLock(); }
    else openModal(blueprintModal, renderBlueprintModal);
    return;
  }
  if (e.code === 'KeyC') {
    if (!crafterModal.classList.contains('hidden')) { closeAllModals(); requestLock(); }
    else openModal(crafterModal, renderCrafterModal);
    return;
  }
  if (e.code === 'Escape' && gameState === 'modal') {
    closeAllModals();
    return;
  }

  const wasDown = !!keys[e.code];
  keys[e.code] = true;
  if (gameState !== 'playing') return;

  // W ダブルタップでダッシュ開始（マイクラ標準！）
  if (e.code === 'KeyW' && !wasDown) {
    const now = performance.now();
    if (now - lastWTapTime < 280) player.isSprinting = true;
    lastWTapTime = now;
  }

  // Space ダブルタップでクリエイティブ式ジェットパック飛行 ON/OFF（マイクラ標準！）
  if (e.code === 'Space' && !wasDown && !player.inWater) {
    const now = performance.now();
    if (now - lastSpaceTapTime < 300) {
      player.isFlying = !player.isFlying;
      player.isJetpacking = player.isFlying;
      if (player.isFlying) {
        player.vel.y = Math.max(player.vel.y, 4.5);
        showToast('🚀 ジェットパック飛行 ON（Space上昇 / Shift下降 / Space2回で解除）', '#ffd166');
      } else {
        showToast('🛬 ジェットパック飛行 OFF', '#aef9ff');
      }
    }
    lastSpaceTapTime = now;
  }

  // Q キー：アイテムを1個地面に捨てる（マイクラ標準！）
  if (e.code === 'KeyQ' && !wasDown) {
    const dropKey =
      (lastCollectedType && (state.inv[lastCollectedType] || 0) > 0 && lastCollectedType) ||
      [...ORE_KEYS, ...CONSUMABLE_KEYS].find((k) => (state.inv[k] || 0) > 0);
    if (dropKey) dropItemFromBag(dropKey);
    else showToast('🎒 捨てるアイテムがありません', '#a8d4de');
    return;
  }

  if (e.code === 'Escape') {
    selectBuild(null);
    if (deconstructMode) setDeconstructMode(false);
  }
  if (e.code === 'KeyX') setDeconstructMode(!deconstructMode);
  if (e.code === 'KeyL') toggleFlashlight();
  if (e.code === 'KeyV') useOxygenCapsule();
  if (e.code === 'KeyH') useWaterBottle();
  if (e.code === 'KeyJ') useSpaceFood();
  if (e.code === 'KeyR' && selectedBuildId) {
    buildYaw = (buildYaw + Math.PI / 2) % (Math.PI * 2);
    sound.playPickup();
    showToast('🔄 建築向きを 90° 回転', '#aef9ff');
  }
  if (e.code === 'KeyT') {
    gridSnapEnabled = !gridSnapEnabled;
    showToast(`📐 グリッドスナップ: ${gridSnapEnabled ? 'ON (4m吸着)' : 'OFF (自由配置)'}`, '#ffd166');
  }
  if (e.code === 'KeyG') throwPhysicsItem();
  if (e.code === 'KeyM') triggerMeteorEvent(2);
  if (e.code === 'KeyF' || e.code === 'Enter') {
    if (deconstructMode) tryDeconstructAimed();
    else if (selectedBuildId) tryPlaceSelectedBuilding();
    else if (aimedInteract) tryInteractAimed();
    else {
      tryCollectAimed();
      gatherCooldown = 0.2;
    }
  }

  const keyMap = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'BracketLeft', 'BracketRight'];
  const idx = keyMap.indexOf(e.code);
  if (idx !== -1) {
    const b = BUILDINGS[idx];
    if (b && isBuildingUnlocked(b, state.metrics, state.unlockedIds)) {
      selectBuild(selectedBuildId === b.id ? null : b.id);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyW') player.isSprinting = false;
});

window.addEventListener('wheel', (e) => {
  if (gameState !== 'playing') return;
  const unlocked = BUILDINGS.filter((b) => isBuildingUnlocked(b, state.metrics, state.unlockedIds));
  if (!unlocked.length) return;
  const curIdx = unlocked.findIndex((b) => b.id === selectedBuildId);
  const dir = e.deltaY > 0 ? 1 : -1;
  const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + unlocked.length) % unlocked.length;
  selectBuild(unlocked[nextIdx].id);
}, { passive: true });

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  sound.init();
  // 中クリック：建築／解体モード解除（素手に戻す）
  if (e.button === 1) {
    e.preventDefault();
    if (deconstructMode) setDeconstructMode(false);
    if (selectedBuildId) selectBuild(null);
    return;
  }
  // 右クリック（マイクラ標準：ブロック設置・チェスト/ロッカー/クラフト台を開く！）
  if (e.button === 2) {
    if (selectedBuildId) {
      tryPlaceSelectedBuilding();
      return;
    }
    if (aimedInteract) {
      tryInteractAimed();
      return;
    }
    if (deconstructMode) {
      setDeconstructMode(false);
      return;
    }
    if (!isPointerLocked) {
      isRightDrag = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
    return;
  }
  // 左クリック（マイクラ標準：採掘・解体！素手で設備を狙っているときは開くことも可）
  if (e.button === 0) {
    isHoldingLeftMouse = true;
    if (!isPointerLocked) requestLock();
    if (deconstructMode) tryDeconstructAimed();
    else if (selectedBuildId) tryPlaceSelectedBuilding();
    else if (aimedResource) {
      tryCollectAimed();
      gatherCooldown = 0.2;
    } else if (aimedInteract) {
      tryInteractAimed();
    }
  }
});

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'playing') return;
  if (isPointerLocked) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch - e.movementY * 0.0024));
  } else if (isRightDrag) {
    player.yaw -= (e.clientX - lastMouseX) * 0.005;
    player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - (e.clientY - lastMouseY) * 0.004));
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
});

window.addEventListener('pointerup', () => { isRightDrag = false; isHoldingLeftMouse = false; });
window.addEventListener('blur', () => { isRightDrag = false; isHoldingLeftMouse = false; });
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
  const progress = Math.min(1, ti / 80000);
  const eyeY = player.pos.y + 1.45;
  const isEyeUnderwater = gameState !== 'title' && eyeY < world.waterLevel;

  world.update(dt, ti, isEyeUnderwater);
  if (typeof world.dayFactor === 'number') {
    sunLight.intensity = 1.75 * world.dayFactor;
  }

  if (gameState === 'title') {
    const t = world.time;
    camera.position.set(Math.sin(t * 0.2) * 18, getTerrainY(0, 0) + 7.5, Math.cos(t * 0.2) * 18);
    camera.lookAt(0, getTerrainY(0, 0) + 2, -2);
    renderer.render(scene, camera);
    return;
  }

  // ロッカー・インベントリ・クラフト等の画面を開いている間も、後ろの世界・物理・オンライン・テラフォーミングはリアルタイムで動き続ける！
  if (gameState === 'playing' || gameState === 'modal') {
    const canControl = gameState === 'playing';
    // 1. テラフォーミング数値の自動増加
    const rates = getTotalRates();
    state.metrics.heat += rates.heat * dt;
    state.metrics.pressure += rates.pressure * dt;
    state.metrics.oxygen += rates.oxygen * dt;
    state.metrics.biomass += rates.biomass * dt;

    const newTi = getTi();

    let unlockedChanged = false;
    for (const b of BUILDINGS) {
      if (!state.unlockedIds.includes(b.id) && isBuildingUnlocked(b, state.metrics, state.unlockedIds)) {
        state.unlockedIds.push(b.id);
        unlockedChanged = true;
        sound.playLevelUp();
        showToast(`🔓 新ブループリント解放: ${b.icon} ${b.name}！`, '#ffd166');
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
        openModal(victoryModal);
      }
    }

    // 定期的な自然隕石シャワー
    meteorAutoTimer -= dt;
    if (meteorAutoTimer <= 0) {
      meteorAutoTimer = 155 + Math.random() * 55;
      triggerMeteorEvent(2);
    }

    // 2. マイクラ式移動（モーダル表示中は操作入力のみ停止し、物理と世界は動き続ける）
    player.inWater = player.pos.y + 0.9 < world.waterLevel;
    underwaterTint.classList.toggle('hidden', !isEyeUnderwater);

    const fwd = canControl ? (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) : 0;
    const right = canControl ? (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) : 0;

    const fwdDir = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const rightDir = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const moveDir = new THREE.Vector3().addScaledVector(fwdDir, fwd).addScaledVector(rightDir, right);
    if (moveDir.lengthSq() > 0.001) moveDir.normalize();

    const bootMult = GEAR_STATS.boots[state.gear.boots] || 1.0;
    const jetMult = GEAR_STATS.jetpack[state.gear.jetpack] || 0.65;
    const shiftHeld = canControl && (keys['ShiftLeft'] || keys['ShiftRight']);
    const ctrlHeld = canControl && (keys['ControlLeft'] || keys['ControlRight']);
    const spaceHeld = canControl && keys['Space'];
    const sprint = (ctrlHeld || player.isSprinting) && fwd > 0 && !shiftHeld;

    if (player.inWater) {
      player.isFlying = false;
      player.isJetpacking = false;
      player.isCrouching = false;
      const up = (spaceHeld ? 1 : 0) - (shiftHeld ? 1 : 0);
      const targetVel = new THREE.Vector3(moveDir.x * (sprint ? 16.5 : 13.0) * bootMult, up * 9.0, moveDir.z * (sprint ? 16.5 : 13.0) * bootMult);
      player.vel.lerp(targetVel, Math.min(1, dt * 6.5));
      player.onGround = false;
    } else if (player.isFlying) {
      // マイクラ・クリエイティブ式飛行（超広大2.4km惑星を快適探索できる高速飛行！）
      player.isJetpacking = true;
      player.isCrouching = false;
      const flySpd = (sprint ? 36.0 : 21.0) * bootMult * Math.max(0.95, jetMult);
      const up = (spaceHeld ? 1 : 0) - (shiftHeld ? 1 : 0);
      player.vel.x += (moveDir.x * flySpd - player.vel.x) * Math.min(1, dt * 9);
      player.vel.z += (moveDir.z * flySpd - player.vel.z) * Math.min(1, dt * 9);
      player.vel.y += (up * 11.5 * Math.max(0.9, jetMult) - player.vel.y) * Math.min(1, dt * 9);
    } else {
      player.isJetpacking = false;
      player.isCrouching = shiftHeld && player.onGround;
      const baseSpeed = player.isCrouching ? 5.2 : sprint ? 19.5 : 11.5;
      const walkSpeed = baseSpeed * bootMult;
      player.vel.x += (moveDir.x * walkSpeed - player.vel.x) * Math.min(1, dt * 11);
      player.vel.z += (moveDir.z * walkSpeed - player.vel.z) * Math.min(1, dt * 11);

      if (spaceHeld && player.onGround) {
        player.vel.y = 10.2;
        player.onGround = false;
      } else {
        player.vel.y -= 24.0 * dt;
      }
    }

    player.pos.addScaledVector(player.vel, dt);
    physics.step(dt, world.waterLevel, PLANET_RADIUS);
    physics.interactPlayerWithBodies(player.pos, player.vel);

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
      if (player.isFlying && shiftHeld) player.isFlying = false;
    } else {
      player.onGround = stoodOnBuilding;
      if (stoodOnBuilding && player.isFlying && shiftHeld) player.isFlying = false;
    }

    // 自動スライドドア開閉＆屋内判定
    world.updateDoors(dt, player.pos);
    const indoorState = world.isPlayerIndoors(player.pos);
    player.indoors = indoorState.indoors;
    player.indoorName = indoorState.name;

    const camEyeH = player.isCrouching ? 1.15 : 1.45;
    camera.position.set(player.pos.x, player.pos.y + camEyeH, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');

    // 手元マルチツール演出
    const spd2d = Math.hypot(player.vel.x, player.vel.z);
    const bob = spd2d > 0.5 ? Math.sin(world.time * 9.5) * 0.015 : 0;
    if (toolRecoil > 0) toolRecoil = Math.max(0, toolRecoil - dt * 1.4);
    handGroup.position.set(0.36, -0.32 + bob, -0.58 + toolRecoil * 0.14);
    toolTip.material.color.setHex(deconstructMode ? 0xff7b54 : selectedBuildId ? 0x7ef2c9 : 0x5ce1e6);
    if (laserTimer > 0) {
      laserTimer -= dt;
      laserMat.opacity = Math.max(0, (laserTimer / 0.14) * 0.88);
      if (laserTimer <= 0) laserMesh.visible = false;
    }

    // 4. サバイバル3大ゲージ（STAGE 10 Breathable Atmosphere 16.5 MTi 到達で陸上は酸素消費ゼロ！）
    const maxO2 = getMaxO2();
    let nearO2 =
      player.indoors ||
      player.pos.distanceTo(world.podPos) < 8.5 ||
      (!player.inWater && newTi >= 16500);
    if (!nearO2) {
      for (const b of world.placedBuildings) {
        if (b.def.o2Refill && player.pos.distanceTo(b.pos) < 9.0) { nearO2 = true; break; }
      }
    }
    if (nearO2) {
      state.o2 = Math.min(maxO2, state.o2 + dt * (player.indoors ? 75 : 42));
    } else {
      const drain = Math.max(0.9, 2.3 - progress * 1.1);
      state.o2 = Math.max(0, state.o2 - dt * drain);
    }

    // 水分（浄水フィルター装備時に湖へ入ると自動回復！）
    if (player.inWater && state.gear.waterFilter > 0) {
      state.water = Math.min(100, state.water + dt * 28);
    } else {
      state.water = Math.max(0, state.water - dt * 0.22);
    }
    // 空腹
    state.food = Math.max(0, state.food - dt * 0.14);

    // HP（水分・空腹・酸素切れで減少、正常時は自然回復）
    if (state.o2 <= 0 || state.water <= 0 || state.food <= 0) {
      state.hp = Math.max(0, state.hp - dt * (state.o2 <= 0 ? 18 : 3.2));
    } else if (state.water > 30 && state.food > 30) {
      state.hp = Math.min(100, state.hp + dt * 1.5);
    }

    if (state.hp <= 0) {
      state.hp = 100;
      state.o2 = maxO2;
      state.water = Math.max(state.water, 50);
      state.food = Math.max(state.food, 50);
      player.pos.set(0, getTerrainY(0, -5.5) + 0.3, -5.5);
      player.vel.set(0, 0, 0);
      showToast('🚑 バイタル低下のため脱出ポッドへ緊急帰還した！', '#ff9ebb');
    }

    // 5. クロスヘアレイキャスト（解体・建築ゴースト・インタラクト・資源採取）
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    if (gatherCooldown > 0) gatherCooldown -= dt;

    if (deconstructMode) {
      aimedResource = null;
      aimedInteract = null;
      aimRing.visible = false;
      aimedBuilding = null;
      const hits = raycaster.intersectObjects(world.placedBuildings.map((b) => b.mesh), true);
      if (hits.length > 0 && hits[0].distance < 22) {
        aimedBuilding = hits[0].object.userData.buildingRec || null;
      }
      if (aimedBuilding) {
        centerPrompt.textContent = `[左クリック / F] 🔨 ${aimedBuilding.def.icon} ${aimedBuilding.def.name} を解体（資源100%返却）`;
        centerPrompt.classList.remove('hidden');
      } else {
        centerPrompt.classList.add('hidden');
      }
    } else if (selectedBuildId && ghostMesh) {
      aimedBuilding = null;
      aimedInteract = null;
      aimedResource = null;
      aimRing.visible = false;
      const def = BUILDINGS.find((b) => b.id === selectedBuildId);
      const hits = raycaster.intersectObjects(world.buildableSurfaces, true);
      const isMidairAim = hits.length === 0 || hits[0].distance >= 26;
      if (!isMidairAim) {
        ghostPos.copy(hits[0].point);
      } else {
        // 空中建築対応！空や水平方向を狙えば、空中そのままの位置（カメラ前方7.5m）に足場や建物を設置できる！
        const look = new THREE.Vector3();
        camera.getWorldDirection(look);
        ghostPos.copy(camera.position).addScaledVector(look, 7.5);
        if (gridSnapEnabled) {
          ghostPos.y = Math.round(ghostPos.y);
        }
        // 地面に埋まらないように下限だけ地形に合わせる
        const minGround = getTerrainY(ghostPos.x, ghostPos.z);
        if (ghostPos.y < minGround) ghostPos.y = minGround;
      }
      if (gridSnapEnabled && def && def.snapGrid) {
        ghostPos.x = Math.round(ghostPos.x / GRID_SIZE) * GRID_SIZE;
        ghostPos.z = Math.round(ghostPos.z / GRID_SIZE) * GRID_SIZE;
        const isHab = def.id === 'habitat' || def.id === 'glass_habitat';
        let snappedY = null;
        for (const pb of world.placedBuildings) {
          if (!pb.def.isSurface) continue;
          const distXZ = Math.hypot(pb.pos.x - ghostPos.x, pb.pos.z - ghostPos.z);
          if (distXZ <= GRID_SIZE * 1.15 && distXZ > 0.5 && Math.abs(pb.pos.y - ghostPos.y) < 3.5) {
            const pbIsHab = pb.typeId === 'habitat' || pb.typeId === 'glass_habitat';
            if (isHab && pbIsHab) { snappedY = pb.pos.y; break; }
            if (def.id === 'foundation' && pb.typeId === 'foundation') { snappedY = pb.pos.y; break; }
            if (snappedY === null) snappedY = pb.pos.y;
          }
        }
        if (snappedY !== null && (def.id === 'foundation' || isHab)) {
          const belowSameXZ = world.placedBuildings.find(
            (pb) => pb.def.isSurface && Math.hypot(pb.pos.x - ghostPos.x, pb.pos.z - ghostPos.z) < 0.5
          );
          if (!belowSameXZ) ghostPos.y = snappedY;
        } else if (!isMidairAim && hits[0].object === world.terrainMesh) {
          ghostPos.y = Math.max(getTerrainY(ghostPos.x, ghostPos.z), world.waterLevel + 0.35);
        }
      }
      ghostMesh.position.copy(ghostPos);
      ghostMesh.rotation.y = buildYaw;
      tintGhostMesh(canAfford(def.cost));
      centerPrompt.classList.add('hidden');
      crosshair.classList.add('targeting');
    } else {
      aimedBuilding = null;
      aimedInteract = null;
      aimedResource = null;

      // インタラクト対象チェック（補給クレート・ポッドクラフト台・設置済み設備）
      const interactTargets = [
        ...(world.podCrafterMeshes || []),
        ...world.supplyCrates.filter((c) => !c.opened).map((c) => c.mesh),
        ...world.placedBuildings.filter((b) => b.def.interactive).map((b) => b.mesh)
      ];
      const iHits = raycaster.intersectObjects(interactTargets, true);
      if (iHits.length > 0 && iHits[0].distance < 7.5) {
        const obj = iHits[0].object;
        if (obj.userData.crateRec && !obj.userData.crateRec.opened) {
          const isGold = obj.userData.crateRec.golden;
          aimedInteract = { kind: 'crate', target: obj.userData.crateRec, label: isGold ? '[右クリック] ✨ 黄金のクレートを開ける！' : '[右クリック] 📦 青い補給クレートを開ける' };
        } else if (obj.userData.podCrafter) {
          aimedInteract = { kind: 'pod_crafter', target: obj, label: '[右クリック] ⚒️ クラフトステーション T1 を使う' };
        } else if (obj.userData.buildingRec && obj.userData.buildingRec.def.interactive) {
          const rec = obj.userData.buildingRec;
          const kind = rec.def.interactive;
          const labels = {
            crafter: '[右クリック] ⚒️ クラフトステーションを使う',
            locker: '[右クリック] 🗄️ ストレージロッカーを開く',
            screen_ti: '[右クリック] 🖥️ テラフォーミング詳細画面を見る',
            food_grower: rec.readyProduct ? '[右クリック] 🌱 宇宙食を収穫する！' : `🌱 栽培中 (あと${Math.ceil(rec.readyTimer)}秒)`,
            condenser: rec.readyProduct ? '[右クリック] 💧 水ボトルを回収する！' : `💧 水分回収中 (あと${Math.ceil(rec.readyTimer)}秒)`,
            ore_extractor: rec.readyProduct ? '[右クリック] 🏭 自動抽出した鉱石を回収する！' : `🏭 鉱石抽出中 (あと${Math.ceil(rec.readyTimer)}秒)`,
            rocket: '[右クリック] 🚀 軌道ロケット発射コンソールを開く'
          };
          aimedInteract = { kind, target: rec, label: labels[kind] || '[E] 操作' };
        }
      }

      if (aimedInteract) {
        centerPrompt.textContent = aimedInteract.label;
        centerPrompt.classList.remove('hidden');
        crosshair.classList.add('targeting');
        aimRing.visible = false;
      } else {
        let bestScore = 9.5;
        const lookDir = new THREE.Vector3();
        camera.getWorldDirection(lookDir);
        for (const rn of world.resourceNodes) {
          if (rn.collected) continue;
          const toR = new THREE.Vector3().subVectors(rn.pos, camera.position);
          const dist = toR.length();
          if (dist > 9.5) continue;
          const dot = toR.normalize().dot(lookDir);
          if (dot > 0.85 && dist < bestScore) {
            bestScore = dist;
            aimedResource = rn;
          }
        }
        if (aimedResource) {
          const def = RESOURCE_DEFS[aimedResource.type];
          centerPrompt.textContent = `[左クリック / F 長押し] ${def.icon} ${def.name} を採取`;
          centerPrompt.classList.remove('hidden');
          crosshair.classList.add('targeting');
          aimRing.visible = true;
          aimRing.position.set(aimedResource.pos.x, aimedResource.pos.y - 0.25, aimedResource.pos.z);
          const pulse = 1 + Math.sin(world.time * 8) * 0.12;
          aimRing.scale.set(pulse, pulse, 1);

          if (canControl && (isHoldingLeftMouse || keys['KeyF']) && gatherCooldown <= 0) {
            tryCollectAimed();
            gatherCooldown = 0.18;
          }
        } else {
          centerPrompt.classList.add('hidden');
          crosshair.classList.remove('targeting');
          aimRing.visible = false;
        }
      }
    }

    // 6. エフェクト・オンライン同期・オートセーブ
    for (let i = effects.length - 1; i >= 0; i--) {
      const ef = effects[i];
      ef.age += dt;
      if (ef.age >= ef.dur) { scene.remove(ef.mesh); effects.splice(i, 1); continue; }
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

    const dirs = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'];
    const normYaw = ((player.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    compassDir.textContent = dirs[Math.round(normYaw / (Math.PI / 4)) % 8];
    compassBiome.textContent = getBiomeName(player.pos.x, player.pos.z);
    compassCoords.textContent = `X:${Math.round(player.pos.x)} Y:${Math.round(player.pos.y)} Z:${Math.round(player.pos.z)}`;
    const podDist = Math.round(Math.hypot(player.pos.x - world.podPos.x, player.pos.z - world.podPos.z));
    let nearestLm = null;
    let nearestD = Infinity;
    for (const lm of world.landmarks || []) {
      const ld = Math.hypot(player.pos.x - lm.x, player.pos.z - lm.z);
      if (ld < nearestD) { nearestD = ld; nearestLm = lm; }
    }
    compassWp.textContent = nearestLm
      ? `🏠 ${podDist}m | ${nearestLm.icon}${nearestLm.name} ${Math.round(nearestD)}m`
      : `🏠 ${podDist}m`;

    drawGpsRadar();
    updateHud();
  }

  renderer.render(scene, camera);
}

animate();
