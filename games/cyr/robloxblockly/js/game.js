// ═══════════════════════════════════════════════════════════════════════
//  BLOXCODE — game.js
//  Controlador principal: Google Blockly Experto + Mundo Roblox Obby 2D +
//  Mapa del Metaverso (50 niveles) + Inventario Avatar + Panel Docente +
//  Bienestar Digital (L–V 08:00–14:30 sin límite; en casa máx. 5/día) +
//  Integración completa con StackClass (XP, Medallas, Nube y Cuaderno).
// ═══════════════════════════════════════════════════════════════════════

import { requireGameAccess } from '../../../../js/common/auth.js';
import {
  createBlocklyWellbeingController,
  mergeHomeDaily,
  normalizeHomeDaily
} from '../../../../js/common/blockly-wellbeing.js';
import {
  createJsModeController,
  getJsBadgesForGame,
  getUnlockedJsBadges
} from '../../../../js/common/blockly-js-mode.js';
import {
  saveGameResult,
  getUserGameProgress,
  saveUserGameProgress,
  getClassGameProgress,
  getTeacherClasses
} from '../../../../js/common/db.js';
import {
  initGamification,
  initGamificationRealtime,
  addXP,
  awardMedal
} from '../../../../js/common/gamification.js';
import { renderHeader, showToast, triggerConfetti } from '../../../../js/common/ui.js';
import { $, escapeHtml, getUrlParams, timeAgo } from '../../../../js/common/utils.js';

import { LEVELS, ZONES, getLevelById, getLevelsByZone } from './levels.js';
import {
  BLOX_CATALOG,
  BLOX_BADGES,
  RARITY_STYLES,
  getItemByLevel,
  getUnlockedBadges
} from './catalog.js';
import {
  registerBloxBlocks,
  createBloxTheme,
  buildToolboxForLevel,
  resetWorkspaceToStarter,
  countUsedBlocks,
  compileWorkspaceToAST,
  serializeWorkspace,
  deserializeWorkspace
} from './blocks.js';
import { BloxSimulation, BloxCanvasRenderer, bloxAudio } from './engine.js';

const GAME_ID = 'robloxblockly';

// ── Estado Global ───────────────────────────────────────────────────────
let currentUser = null;
let currentProfile = null;
let currentClassId = null;
let isTeacherMode = false;

let workspace = null;
let currentLevel = LEVELS[0];
let sim = null;
let renderer = null;
let wellbeing = null;
let jsMode = null;

let isRunning = false;
let stopRequested = false;
let stepGenerator = null;
let speedMs = 210;
let lastSavedDbScore = 0;
let activeDexFilter = 'all';
let activeDexZone = 'all';
let selectedMapZoneId = 'obby';

// ── Progreso Persistido (localStorage + Supabase Nube) ──────────────────
const DEFAULT_PROGRESS = () => ({
  completedLevels: {},
  jsCompletedLevels: {},
  unlockedItems: [],
  medalsUnlocked: [],
  savedWorkspaces: {},
  savedJsCode: {},
  homeDaily: null,
  lastLevelId: 1
});

let progress = DEFAULT_PROGRESS();

function getStorageKey() {
  const uid = currentUser?.id || currentUser?.uid || 'guest';
  return `stackclass_robloxblockly_v1_${uid}`;
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      progress = {
        ...DEFAULT_PROGRESS(),
        ...parsed,
        completedLevels: parsed.completedLevels || {},
        jsCompletedLevels: parsed.jsCompletedLevels || {},
        unlockedItems: Array.isArray(parsed.unlockedItems) ? parsed.unlockedItems : [],
        medalsUnlocked: Array.isArray(parsed.medalsUnlocked) ? parsed.medalsUnlocked : [],
        savedWorkspaces: parsed.savedWorkspaces || {},
        savedJsCode: parsed.savedJsCode || {},
        homeDaily: normalizeHomeDaily(parsed.homeDaily)
      };
      return;
    }
  } catch (err) {
    console.warn('Error leyendo progreso local de BloxCode:', err);
  }
  progress = DEFAULT_PROGRESS();
}

function saveProgress() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(progress));
  } catch (err) {
    console.warn('No se pudo guardar progreso local de BloxCode:', err);
  }
}

function computeTotalScore() {
  return Object.values(progress.completedLevels).reduce((sum, entry) => sum + (entry.score || 0), 0);
}

function getHighestUnlockedLevelId() {
  if (isTeacherMode) return LEVELS.length;
  const completedIds = Object.keys(progress.completedLevels).map(Number).filter(n => !isNaN(n));
  if (completedIds.length === 0) return 1;
  return Math.min(LEVELS.length, Math.max(...completedIds) + 1);
}

function buildCloudPayload() {
  const completedIds = Object.keys(progress.completedLevels).map(Number).filter(n => !isNaN(n));
  const highestLevel = completedIds.length > 0 ? Math.max(...completedIds) : 0;
  const optimalLevels = Object.values(progress.completedLevels).filter(l => l.optimal).length;

  return {
    completedLevels: progress.completedLevels,
    jsCompletedLevels: progress.jsCompletedLevels || {},
    jsLevelsCompleted: Object.keys(progress.jsCompletedLevels || {}).length,
    unlockedItems: progress.unlockedItems,
    pokedex: progress.unlockedItems,
    medalsUnlocked: progress.medalsUnlocked,
    lastLevelId: currentLevel?.id || progress.lastLevelId || 1,
    currentLevel: currentLevel?.id || progress.lastLevelId || 1,
    highestLevel,
    levelsCompleted: completedIds.length,
    optimalLevels,
    pokedexCount: progress.unlockedItems.length,
    totalScore: computeTotalScore(),
    homeDaily: normalizeHomeDaily(progress.homeDaily)
  };
}

function mergeCloudProgress(cloud) {
  if (!cloud || typeof cloud !== 'object') return;
  if (cloud.completedLevels && typeof cloud.completedLevels === 'object') {
    for (const [lvlId, cEntry] of Object.entries(cloud.completedLevels)) {
      const local = progress.completedLevels[lvlId];
      if (!local) {
        progress.completedLevels[lvlId] = cEntry;
      } else {
        progress.completedLevels[lvlId] = {
          bestBlocks: Math.min(local.bestBlocks ?? 999, cEntry.bestBlocks ?? 999),
          optimal: Boolean(local.optimal || cEntry.optimal),
          score: Math.max(local.score || 0, cEntry.score || 0),
          xpAwarded: Math.max(local.xpAwarded || 0, cEntry.xpAwarded || 0),
          capturedAt: local.capturedAt || cEntry.capturedAt
        };
      }
    }
  }
  const cloudItems = Array.isArray(cloud.unlockedItems) ? cloud.unlockedItems : (Array.isArray(cloud.pokedex) ? cloud.pokedex : []);
  if (cloudItems.length > 0) {
    progress.unlockedItems = Array.from(new Set([...progress.unlockedItems, ...cloudItems]));
  }
  if (Array.isArray(cloud.medalsUnlocked)) {
    progress.medalsUnlocked = Array.from(new Set([...progress.medalsUnlocked, ...cloud.medalsUnlocked]));
  }
  if (cloud.lastLevelId && Number(cloud.lastLevelId) > (progress.lastLevelId || 1)) {
    progress.lastLevelId = Number(cloud.lastLevelId);
  }
  if (cloud.jsCompletedLevels && typeof cloud.jsCompletedLevels === 'object') {
    progress.jsCompletedLevels = { ...(progress.jsCompletedLevels || {}), ...cloud.jsCompletedLevels };
  }
  progress.homeDaily = mergeHomeDaily(progress.homeDaily, cloud.homeDaily);
  saveProgress();
}

let _cloudTimer = null;
function scheduleCloudSync(immediate = false) {
  const uid = currentUser?.id || currentUser?.uid;
  if (!uid) return;
  const doSync = () => saveUserGameProgress(uid, GAME_ID, buildCloudPayload()).catch(() => {});
  if (immediate) {
    clearTimeout(_cloudTimer);
    doSync();
    return;
  }
  clearTimeout(_cloudTimer);
  _cloudTimer = setTimeout(doSync, 800);
}

// ── Guard de Acceso StackClass ──────────────────────────────────────────
requireGameAccess(GAME_ID, {
  onGranted: async (user, profile, accessClass) => {
    currentUser = user;
    currentProfile = profile;
    const { classId } = getUrlParams();
    currentClassId = accessClass?.id || classId || null;
    isTeacherMode = profile?.role === 'teacher' || profile?.is_superadmin === true;

    renderHeader(user, profile);
    await initGamification();

    const uid = user.id || user.uid;
    initGamificationRealtime(uid, (data) => {
      if (data?.user?.xp !== undefined && $('hud-user-xp')) {
        $('hud-user-xp').textContent = `${data.user.xp} XP`;
      }
    });

    if ($('hud-user-xp')) {
      const xpVal = profile.xp ?? profile.puntosTotal ?? 0;
      $('hud-user-xp').textContent = `${xpVal} XP`;
    }

    await initGame();
  }
});

// ── Inicialización ──────────────────────────────────────────────────────
let initialized = false;

async function initGame() {
  if (initialized) return;
  initialized = true;

  loadProgress();
  const uid = currentUser?.id || currentUser?.uid;
  if (uid) {
    const cloud = await getUserGameProgress(uid, GAME_ID);
    if (cloud) mergeCloudProgress(cloud);
  }

  if (isTeacherMode && $('btn-teacher-progress')) {
    $('btn-teacher-progress').style.display = 'inline-flex';
  }

  const canvas = $('blox-canvas');
  renderer = new BloxCanvasRenderer(canvas);
  const rawAvatar =
    currentProfile?.avatar ||
    currentProfile?.photoURL ||
    currentUser?.user_metadata?.avatar_url ||
    currentUser?.user_metadata?.picture ||
    '';
  const fallbackAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentUser?.id || currentProfile?.id || 'blox')}`;
  renderer.setPlayerAvatar(rawAvatar, fallbackAvatar);
  renderer.startLoop();

  initBlocklyWorkspace();
  bindUIEvents();

  jsMode = createJsModeController({
    gameId: GAME_ID,
    totalLevels: LEVELS.length,
    isTeacherMode,
    getProgress: () => progress,
    getCurrentLevel: () => currentLevel,
    onSaveProgress: () => saveProgress(),
    onModeChanged: (newMode) => {
      stopExecution();
      updateBlockCounter();
      if (newMode === 'blocks' && workspace && window.Blockly) {
        window.Blockly.svgResize(workspace);
      }
      setFeedback('info', newMode === 'js'
        ? '💻 Modo JavaScript PRO activo: escribe código JS real usando la guía Bloques → JS.'
        : '🧩 Modo Bloques activo.');
    },
    onShowToast: showToast
  });
  jsMode.init();

  const startId = Math.min(progress.lastLevelId || 1, getHighestUnlockedLevelId());
  loadLevel(startId);
  updateGlobalCounters();

  // Bienestar Digital: sin límite en clase (L–V 08:00–14:30), máx. 5 ejercicios/día en casa
  wellbeing = createBlocklyWellbeingController({
    gameId: GAME_ID,
    gameName: 'BloxCode',
    hudContainerSelector: '.blox-hud-actions',
    isTeacherMode,
    getProgress: () => progress,
    onSaveAndSync: () => {
      saveProgress();
      scheduleCloudSync(true);
    },
    onOpenCollection: () => openInvModal('all'),
    onShowToast: showToast
  });
  wellbeing.start();

  window.addEventListener('resize', () => {
    if (workspace && window.Blockly) window.Blockly.svgResize(workspace);
  });
}

function initBlocklyWorkspace() {
  const Blockly = window.Blockly;
  if (!Blockly) {
    setFeedback('error', 'No se pudo cargar Google Blockly desde la red. Comprueba tu conexión.');
    return;
  }

  registerBloxBlocks(Blockly);
  const theme = createBloxTheme(Blockly);

  workspace = Blockly.inject('blockly-div', {
    toolbox: buildToolboxForLevel(LEVELS[0]),
    media: 'https://cdn.jsdelivr.net/npm/blockly@10.4.3/media/',
    theme,
    grid: { spacing: 24, length: 3, colour: '#CBD5E1', snap: true },
    zoom: { controls: true, wheel: false, startScale: 0.92, maxScale: 1.4, minScale: 0.6, scaleSpeed: 1.1 },
    trashcan: true,
    move: { scrollbars: true, drag: true, wheel: true },
    renderer: 'zelos'
  });

  workspace.addChangeListener((event) => {
    if (event.isUiEvent) return;
    updateBlockCounter();
    if (!isRunning && currentLevel) {
      const saved = serializeWorkspace(Blockly, workspace);
      if (saved) {
        progress.savedWorkspaces[currentLevel.id] = saved;
        saveProgress();
      }
    }
  });
}

// ── Carga de Nivel ──────────────────────────────────────────────────────
function loadLevel(levelId) {
  stopExecution();
  currentLevel = getLevelById(levelId);
  progress.lastLevelId = currentLevel.id;
  saveProgress();
  scheduleCloudSync(false);

  const item = getItemByLevel(currentLevel.id);
  const zone = ZONES.find(z => z.id === currentLevel.zoneId) || ZONES[0];

  sim = new BloxSimulation(currentLevel);
  renderer.setSimulation(sim);

  $('level-badge-num').textContent = `Nivel ${currentLevel.id} / ${LEVELS.length}`;
  $('level-zone-tag').textContent = `${zone.icon} ${zone.name}`;
  $('level-zone-tag').style.background = zone.color;
  $('level-title').textContent = currentLevel.title;
  $('level-subtitle').textContent = currentLevel.subtitle;

  const maxUnlocked = getHighestUnlockedLevelId();
  if ($('btn-prev-level')) $('btn-prev-level').disabled = currentLevel.id <= 1;
  if ($('btn-next-level')) $('btn-next-level').disabled = currentLevel.id >= maxUnlocked;

  $('target-item-icon').textContent = item.icon;
  $('target-item-name').textContent = `#${String(item.itemId).padStart(2, '0')} ${item.name}`;

  const unlocked = progress.unlockedItems.includes(item.itemId);
  $('target-item-status').textContent = unlocked ? '✅ En Inventario' : '🎯 Por desbloquear';
  $('target-item-status').className = `target-status ${unlocked ? 'is-caught' : 'is-locked'}`;

  updateStageHUD();

  if (workspace && window.Blockly) {
    workspace.updateToolbox(buildToolboxForLevel(currentLevel));
    const saved = progress.savedWorkspaces[currentLevel.id];
    deserializeWorkspace(window.Blockly, workspace, saved, currentLevel);
    workspace.highlightBlock(null);
    window.Blockly.svgResize(workspace);
  }

  if (jsMode) jsMode.loadLevel(currentLevel);

  updateBlockCounter();
  renderHotbar();
  const missionExtra = sim.totalRobux > 0
    ? ` Recoge los ${sim.totalRobux} Robux 💰 para desbloquear la Meta 🏆.`
    : '';
  setFeedback('info', `🟦 Misión: Lleva tu avatar Roblox hasta la Meta 🏆.${missionExtra}`);
  updateControlsState();
}

function updateStageHUD() {
  if (!sim) return;
  const rPill = $('hud-robux-pill');
  const rVal = $('hud-robux-val');
  if (rPill && rVal) {
    if (sim.totalRobux > 0) {
      rPill.style.display = 'inline-flex';
      rVal.textContent = `${sim.collectedRobux}/${sim.totalRobux}`;
    } else {
      rPill.style.display = 'none';
    }
  }

  const kPill = $('hud-keys-pill');
  const kVal = $('hud-keys-val');
  if (kPill && kVal) {
    const hasKeysInLevel = currentLevel.grid.some(r => r.includes('K') || r.includes('G'));
    if (hasKeysInLevel || sim.keys > 0) {
      kPill.style.display = 'inline-flex';
      kVal.textContent = String(sim.keys);
    } else {
      kPill.style.display = 'none';
    }
  }

  const varsBar = $('vars-live-bar');
  if (varsBar) {
    const showVars = (currentLevel.allowedBlocks || []).includes('roblox_set_var') ||
                     (currentLevel.allowedBlocks || []).includes('roblox_define_fn');
    varsBar.style.display = showVars ? 'flex' : 'none';
    if ($('live-var-contador')) $('live-var-contador').textContent = String(sim.vars.contador);
    if ($('live-var-pasos'))    $('live-var-pasos').textContent = String(sim.vars.pasos);
    if ($('live-var-n'))        $('live-var-n').textContent = String(sim.currentParamN);
  }
}

function updateBlockCounter() {
  const pill = $('block-counter-pill');
  if (jsMode && jsMode.isJsMode()) {
    const lines = jsMode.getCodeLines();
    $('blocks-used-text').textContent = `💻 ${lines} líneas JS`;
    pill.classList.remove('status-ok', 'status-warn', 'status-over');
    if (lines > 0) pill.classList.add('status-ok');
    return;
  }

  const used = countUsedBlocks(workspace);
  const opt = currentLevel.optimalBlocks;
  const max = currentLevel.maxBlocks;

  $('blocks-used-text').textContent = `${used} / ${opt} óptimos (máx. ${max})`;

  pill.classList.remove('status-ok', 'status-warn', 'status-over');
  if (used > 0 && used <= opt) pill.classList.add('status-ok');
  else if (used > opt && used <= max) pill.classList.add('status-warn');
  else if (used > max) pill.classList.add('status-over');
}

function updateGlobalCounters() {
  const count = progress.unlockedItems.length;
  const allBadges = [...BLOX_BADGES, ...getJsBadgesForGame(GAME_ID)];
  const badges = [
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges(GAME_ID, progress.jsCompletedLevels)
  ];
  const totalScore = computeTotalScore();

  $('inv-count-badge').textContent = `${count}/${BLOX_CATALOG.length}`;
  $('badges-count-badge').textContent = `${badges.length}/${allBadges.length}`;
  $('hud-score-val').textContent = `${totalScore} pts`;
  if ($('hotbar-caught-count')) {
    $('hotbar-caught-count').textContent = `${count} / ${BLOX_CATALOG.length}`;
  }
  renderHotbar();
}

function renderHotbar() {
  const grid = $('hotbar-grid');
  if (!grid) return;
  const unlockedSet = new Set(progress.unlockedItems);
  const maxUnlocked = getHighestUnlockedLevelId();
  const zone = ZONES.find(z => z.id === currentLevel?.zoneId) || ZONES[0];
  const zoneLevels = getLevelsByZone(zone.id);

  if ($('hotbar-zone-label')) {
    $('hotbar-zone-label').textContent = `${zone.icon} ${zone.name}`;
  }

  grid.innerHTML = zoneLevels.map(lvl => {
    const item = getItemByLevel(lvl.id);
    const has = unlockedSet.has(item.itemId);
    const unlocked = lvl.id <= maxUnlocked;
    const isCurrent = currentLevel && currentLevel.id === lvl.id;
    const title = has
      ? `Nivel ${lvl.id}: ${item.name} (En Inventario)`
      : unlocked
        ? `Nivel ${lvl.id}: ${lvl.title} — Clic para jugar`
        : `Nivel ${lvl.id}: Bloqueado`;

    return `
      <button type="button"
              class="hotbar-slot ${has ? 'is-unlocked' : ''} ${isCurrent ? 'is-current' : ''}"
              data-hotbar-level="${lvl.id}"
              ${unlocked ? '' : 'disabled'}
              title="${escapeHtml(title)}">
        <span class="hotbar-slot-num">${lvl.id}</span>
        <span class="hotbar-slot-icon ${has ? '' : 'is-locked'}">${item.icon}</span>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('.hotbar-slot[data-hotbar-level]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.hotbarLevel);
      if (id && id !== currentLevel.id) loadLevel(id);
      else openInvModal(progress.unlockedItems.length > 0 ? 'caught' : 'all');
    });
  });
}

function setFeedback(type, message) {
  const box = $('feedback-banner');
  if (!box) return;
  box.className = `feedback-banner feedback--${type}`;
  box.textContent = message;
}

function updateControlsState() {
  const btnRun = $('btn-run');
  const btnStep = $('btn-step');
  if (isRunning) {
    btnRun.textContent = '⏹ Detener';
    btnRun.classList.add('is-stop');
    btnStep.disabled = true;
  } else {
    btnRun.textContent = '▶ Ejecutar';
    btnRun.classList.remove('is-stop');
    btnStep.disabled = false;
  }
  if (!isRunning && wellbeing) wellbeing.refreshUI();
}

// ── Ejecución (Completa y Paso a Paso) ──────────────────────────────────
function stopExecution() {
  stopRequested = true;
  isRunning = false;
  stepGenerator = null;
  if (workspace) workspace.highlightBlock(null);
  if (jsMode) jsMode.highlightLine(null);
  updateControlsState();
}

function resetStage() {
  stopExecution();
  sim.reset();
  renderer.syncPlayerImmediate();
  updateStageHUD();
  setFeedback('info', '🔄 Experiencia reiniciada en el Spawn. ¡Listo para ejecutar!');
}

function validateBeforeRun() {
  if (jsMode && jsMode.isJsMode()) {
    const res = jsMode.compileCurrentCode();
    if (!res.ok) {
      setFeedback('error', `⚠️ ${res.error}`);
      return null;
    }
    updateBlockCounter();
    return res.ast;
  }

  const used = countUsedBlocks(workspace);
  if (used === 0) {
    setFeedback('warn', '🧩 Arrastra bloques desde el menú izquierdo y conéctalos debajo de "Al iniciar experiencia Roblox".');
    return null;
  }
  const ast = compileWorkspaceToAST(workspace);
  if (ast.hasUnconnectedBlocks || ast.main.length === 0) {
    setFeedback('warn', '🔗 Conecta tus bloques debajo del bloque azul "🟦 Al iniciar experiencia Roblox".');
    return null;
  }
  if (used > currentLevel.maxBlocks) {
    setFeedback('warn', `⚠️ Has usado ${used} bloques y el máximo del nivel es ${currentLevel.maxBlocks}. ¡Optimiza con bucles, variables o funciones!`);
    return null;
  }
  return ast;
}

async function runProgram() {
  if (isRunning) {
    stopExecution();
    setFeedback('info', '⏹ Ejecución detenida.');
    return;
  }
  if (wellbeing && !wellbeing.guardExecution()) return;
  const ast = validateBeforeRun();
  if (!ast) return;

  sim.reset();
  renderer.syncPlayerImmediate();
  updateStageHUD();
  stepGenerator = sim.createStepper(ast);
  isRunning = true;
  stopRequested = false;
  updateControlsState();
  setFeedback('info', '🟦 Ejecutando script BloxCode...');

  while (isRunning && !stopRequested) {
    const next = stepGenerator.next();
    if (next.done) break;
    const finished = await handleStepEvent(next.value);
    if (finished || stopRequested) break;
    const ev = next.value;
    const quick = ev.action === 'cond' || ev.action === 'var' || ev.action === 'callFn';
    await sleep(quick ? Math.max(45, speedMs * 0.35) : speedMs);
  }

  isRunning = false;
  stepGenerator = null;
  if (workspace) workspace.highlightBlock(null);
  updateControlsState();
}

async function runSingleStep() {
  if (isRunning) return;
  if (wellbeing && !wellbeing.guardExecution()) return;
  if (!stepGenerator) {
    const ast = validateBeforeRun();
    if (!ast) return;
    sim.reset();
    renderer.syncPlayerImmediate();
    updateStageHUD();
    stepGenerator = sim.createStepper(ast);
  }
  const next = stepGenerator.next();
  if (next.done) {
    stepGenerator = null;
    if (workspace) workspace.highlightBlock(null);
    return;
  }
  const finished = await handleStepEvent(next.value);
  if (finished) {
    stepGenerator = null;
    if (workspace) workspace.highlightBlock(null);
  }
}

async function handleStepEvent(ev) {
  if (jsMode && jsMode.isJsMode()) {
    if (ev.blockId) jsMode.highlightLine(ev.blockId);
  } else if (workspace && ev.blockId) {
    workspace.highlightBlock(ev.blockId);
  }
  updateStageHUD();

  if (ev.action === 'move' || ev.action === 'jump') {
    if (ev.ok) {
      if (ev.action === 'jump') {
        bloxAudio.jump();
        renderer.triggerJumpArc();
      } else {
        bloxAudio.step();
      }
      if (ev.gotRobux) {
        bloxAudio.robux();
        renderer.triggerActionBurst(ev.x, ev.y, 'robux');
        setFeedback('success', `💰 ¡Robux recogido! (${sim.collectedRobux}/${sim.totalRobux})`);
      } else if (ev.gotKey) {
        bloxAudio.key();
        renderer.triggerActionBurst(ev.x, ev.y, 'key');
        setFeedback('success', `💳 ¡Tarjeta Llave conseguida! (Llaves: ${sim.keys})`);
      } else if (ev.teleportedTo) {
        bloxAudio.teleport();
        renderer.triggerActionBurst(ev.teleportedTo.fromX, ev.teleportedTo.fromY, 'teleport');
        renderer.triggerActionBurst(ev.teleportedTo.toX, ev.teleportedTo.toY, 'teleport');
        setFeedback('info', `🌀 ¡Teletransporte cuántico a (${ev.x}, ${ev.y})!`);
      } else {
        setFeedback('info', `${ev.action === 'jump' ? '🦘 Salto' : '👣 Paso'} ${sim.steps}: Posición (${sim.x}, ${sim.y})...`);
      }
      updateStageHUD();
      if (ev.won) {
        await handleLevelVictory();
        return true;
      }
    } else {
      bloxAudio.bump();
      renderer.triggerBump(sim.dir);
      setFeedback('error', ev.failReason);
      return true;
    }
  } else if (ev.action === 'placePad') {
    if (ev.ok) {
      bloxAudio.pad();
      renderer.triggerActionBurst(ev.x, ev.y, 'pad');
      setFeedback('info', `🟦 ¡Plataforma energética creada en (${ev.x}, ${ev.y})!`);
    } else {
      bloxAudio.bump();
      renderer.triggerBump(sim.dir);
      setFeedback('error', ev.failReason);
      return true;
    }
  } else if (ev.action === 'activate') {
    if (ev.ok) {
      bloxAudio.hack();
      renderer.triggerActionBurst(ev.x, ev.y, ev.kind === 'door' ? 'door' : 'hack');
      updateStageHUD();
      setFeedback('success', ev.kind === 'door'
        ? `🔓 ¡Puerta blindada abierta! (Llaves restantes: ${sim.keys})`
        : `💻 ¡Terminal hackeado! Barreras láser alternadas (${ev.toggledCount}).`);
    } else {
      bloxAudio.bump();
      renderer.triggerBump(sim.dir);
      setFeedback('error', ev.failReason);
      return true;
    }
  } else if (ev.action === 'turnLeft') {
    bloxAudio.turn();
    setFeedback('info', '↺ Giro a la izquierda.');
  } else if (ev.action === 'turnRight') {
    bloxAudio.turn();
    setFeedback('info', '↻ Giro a la derecha.');
  } else if (ev.action === 'var') {
    updateStageHUD();
    setFeedback('info', `📊 Variable ${ev.name} = ${ev.value}`);
  } else if (ev.action === 'cond') {
    setFeedback('info', `🔍 Condición evaluada → ${ev.result ? 'VERDADERO ✅' : 'FALSO ❌'}`);
  } else if (ev.action === 'callFn') {
    updateStageHUD();
    setFeedback('info', `🧩 Llamando ${ev.fnName}(n = ${ev.argVal})...`);
  } else if (ev.action === 'error') {
    bloxAudio.bump();
    setFeedback('error', ev.failReason);
    return true;
  } else if (ev.action === 'done') {
    if (ev.won) await handleLevelVictory();
    else if (ev.failReason) {
      bloxAudio.bump();
      setFeedback('warn', ev.failReason);
    }
    return true;
  }

  return false;
}

// ── Victoria, XP, Medallas, Bienestar Digital y Sincronización ──────────
async function handleLevelVictory() {
  const item = getItemByLevel(currentLevel.id);
  const inJsMode = Boolean(jsMode && jsMode.isJsMode());
  const usedBlocks = inJsMode ? jsMode.getCodeLines() : countUsedBlocks(workspace);
  const isOptimal = inJsMode ? true : (usedBlocks <= currentLevel.optimalBlocks);
  const levelScore = isOptimal ? 100 : 75;
  const hadAll50Before = Object.keys(progress.completedLevels).length >= LEVELS.length;

  setFeedback('success', `🏆 ¡Meta superada! Desbloqueando ${item.icon} ${item.name}...`);
  await renderer.playVictoryAnimation();

  const prevEntry = progress.completedLevels[currentLevel.id];
  let xpToAward = 0;
  let jsVictory = null;
  const prevBadges = new Set([
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges(GAME_ID, progress.jsCompletedLevels)
  ].map(b => b.id));

  if (inJsMode) {
    jsVictory = jsMode.recordJsVictory(currentLevel.id);
    if (jsVictory.isFirstJsClear) xpToAward = 25;
  } else {
    if (!prevEntry) {
      xpToAward = currentLevel.xpBase + (isOptimal ? currentLevel.xpOptimalBonus : 0);
    } else if (!prevEntry.optimal && isOptimal) {
      xpToAward = currentLevel.xpOptimalBonus;
    }
  }

  if (!inJsMode || !prevEntry) {
    progress.completedLevels[currentLevel.id] = {
      bestBlocks: prevEntry ? Math.min(prevEntry.bestBlocks, usedBlocks) : usedBlocks,
      optimal: Boolean(prevEntry?.optimal || isOptimal),
      score: prevEntry ? Math.max(prevEntry.score, levelScore) : levelScore,
      xpAwarded: (prevEntry?.xpAwarded || 0) + xpToAward,
      capturedAt: prevEntry?.capturedAt || new Date().toISOString()
    };
  }

  const justCompletedAll50 = !inJsMode && !hadAll50Before && Object.keys(progress.completedLevels).length >= LEVELS.length;
  if (jsMode) jsMode.refreshToggleUI();

  const isNewItem = !progress.unlockedItems.includes(item.itemId);
  if (isNewItem) progress.unlockedItems.push(item.itemId);

  const currentBadges = [
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges(GAME_ID, progress.jsCompletedLevels)
  ];
  const newlyUnlockedBadges = currentBadges.filter(b => !prevBadges.has(b.id));
  newlyUnlockedBadges.forEach(b => {
    if (!progress.medalsUnlocked.includes(b.id)) progress.medalsUnlocked.push(b.id);
  });

  // Registrar ejercicio en Bienestar Digital (solo descuenta fuera de L–V 08:00–14:30)
  const wbResult = wellbeing ? wellbeing.onLevelWon(currentLevel.id) : null;

  saveProgress();
  scheduleCloudSync(true);
  updateGlobalCounters();

  const uid = currentUser?.id || currentUser?.uid;
  if (uid) {
    try {
      if (xpToAward > 0) {
        const res = await addXP(uid, xpToAward, 'cyr', 'game');
        if (res?.success && res.newXP !== undefined && $('hud-user-xp')) {
          $('hud-user-xp').textContent = `${res.newXP} XP`;
        }
      }
      for (const badge of newlyUnlockedBadges) {
        const mRes = await awardMedal(uid, badge.id, 'cyr');
        if (mRes?.success) {
          showToast('¡Insignia BloxCode! 🎖️', `${badge.icon} ${badge.name} (+${badge.xp} XP)`, 'success', 4000);
        }
      }
      const totalScore = computeTotalScore();
      if (currentLevel.id === LEVELS.length && totalScore > lastSavedDbScore) {
        await syncScoreToClassDB(true);
      }
    } catch (err) {
      console.warn('Aviso al sincronizar recompensas BloxCode:', err);
    }
  }

  $('target-item-status').textContent = '✅ En Inventario';
  $('target-item-status').className = 'target-status is-caught';

  triggerConfetti();
  openVictoryModal({ item, usedBlocks, isOptimal, isNewItem, xpToAward, newlyUnlockedBadges, wbResult, inJsMode, jsVictory, justCompletedAll50 });
}

async function syncScoreToClassDB(silent = false) {
  const uid = currentUser?.id || currentUser?.uid;
  const totalScore = computeTotalScore();
  if (!uid) return;
  if (totalScore <= 0) {
    if (!silent) showToast('Sin puntuación aún', 'Supera al menos el Nivel 1 antes de guardar en clase.', 'warning');
    return;
  }

  try {
    const completedIds = Object.keys(progress.completedLevels).map(Number).filter(n => !isNaN(n));
    const levelsCompleted = completedIds.length;
    const highestLevel = completedIds.length > 0 ? Math.max(...completedIds) : 0;
    const optimalLevels = Object.values(progress.completedLevels).filter(l => l.optimal).length;

    await saveGameResult(GAME_ID, uid, currentClassId || null, totalScore, {
      levelsCompleted,
      highestLevel,
      currentLevel: currentLevel?.id || highestLevel,
      optimalLevels,
      pokedexCount: progress.unlockedItems.length,
      medals: progress.medalsUnlocked
    });
    scheduleCloudSync(true);
    lastSavedDbScore = totalScore;
    if (!silent) {
      showToast('Progreso guardado en clase 💾', `Puntuación registrada: ${totalScore} pts (${levelsCompleted}/${LEVELS.length} niveles).`, 'success', 3500);
    }
  } catch (err) {
    console.warn('Error guardando game_results de BloxCode:', err);
    if (!silent) showToast('Aviso de guardado', err.message || 'No se pudo registrar ahora.', 'warning', 4000);
  }
}

// ── Modales: Victoria, Mapa del Metaverso, Inventario y Panel Docente ───
function closeModal(id) {
  const m = $(id);
  if (!m) return;
  m.classList.remove('is-open');
  m.setAttribute('aria-hidden', 'true');
}

function openVictoryModal({ item, usedBlocks, isOptimal, isNewItem, xpToAward, newlyUnlockedBadges, wbResult, inJsMode, jsVictory, justCompletedAll50 }) {
  const modal = $('modal-victory');
  $('vic-title').textContent = isNewItem ? `¡Has desbloqueado ${item.name}!` : `¡Nivel ${currentLevel.id} superado!`;
  $('vic-icon').textContent = item.icon;
  $('vic-item-label').textContent = `#${String(item.itemId).padStart(2, '0')} · ${item.name} (${item.rarity})`;

  const starsHtml = inJsMode
    ? `<span class="vic-pill vic-pill--gold">💻 ¡Resuelto en JavaScript! (${jsVictory?.lines ?? usedBlocks} líneas)</span>`
    : isOptimal
      ? `<span class="vic-pill vic-pill--gold">🌟 ¡Algoritmo Experto Óptimo! (${usedBlocks}/${currentLevel.optimalBlocks} bloques)</span>`
      : `<span class="vic-pill vic-pill--blue">⭐ Superado (${usedBlocks} bloques · Óptimo: ${currentLevel.optimalBlocks})</span>`;
  const xpHtml = xpToAward > 0
    ? `<span class="vic-pill vic-pill--xp">+${xpToAward} XP ganados</span>`
    : `<span class="vic-pill vic-pill--muted">Nivel ya completado</span>`;
  $('vic-stats').innerHTML = starsHtml + xpHtml;

  const badgeBox = $('vic-badges');
  if (newlyUnlockedBadges.length > 0) {
    badgeBox.style.display = 'block';
    badgeBox.innerHTML = newlyUnlockedBadges.map(b => `
      <div class="vic-badge-banner">
        <span class="vic-badge-icon">${b.icon}</span>
        <div><strong>¡Nueva Insignia: ${escapeHtml(b.name)}!</strong><small>${escapeHtml(b.desc)} (+${b.xp} XP)</small></div>
      </div>
    `).join('');
  } else {
    badgeBox.style.display = 'none';
    badgeBox.innerHTML = '';
  }

  const wbNotice = wellbeing ? wellbeing.getVictoryNoticeHtml(wbResult?.status) : '';
  const jsBanner = jsMode ? jsMode.getUnlockBannerHtml({ justCompletedAll50 }) : '';
  const tipBase = inJsMode
    ? `¡Código JavaScript impecable! Llevas ${jsMode.getJsCompletedCount()}/${LEVELS.length} niveles superados en Modo JS.`
    : isOptimal
      ? `¡Nivel experto dominado! ${item.name} se ha añadido a tu Inventario Avatar.`
      : `Consejo: Resuélvelo en ${currentLevel.optimalBlocks} bloques o menos para ganar +${currentLevel.xpOptimalBonus} XP extra.`;
  $('vic-tip').innerHTML = `${escapeHtml(tipBase)}${wbNotice}${jsBanner}`;
  $('btn-launch-js-mode')?.addEventListener('click', () => {
    closeModal('modal-victory');
    if (jsMode) {
      jsMode.setMode('js');
      loadLevel(1);
    }
  });

  $('btn-vic-next').textContent = wbResult?.status?.blocked
    ? '🌿 Ver Aviso Bienestar Digital'
    : currentLevel.id < LEVELS.length
      ? `Siguiente Nivel (${currentLevel.id + 1}) →`
      : '🎒 Ver Inventario Completo';

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function openMapModal(zoneId = null) {
  const modal = $('modal-map');
  selectedMapZoneId = zoneId || currentLevel?.zoneId || ZONES[0].id;
  renderWorldMap();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function renderWorldMap() {
  const maxUnlocked = getHighestUnlockedLevelId();
  const container = $('world-map-nodes');
  const svgLines = $('world-map-lines');
  const completedCount = Object.keys(progress.completedLevels).length;

  $('map-summary-text').textContent =
    `Has superado ${completedCount} de ${LEVELS.length} retos expertos y desbloqueado ${progress.unlockedItems.length} de ${BLOX_CATALOG.length} objetos Roblox.`;

  let pathHtml = '';
  for (let i = 0; i < ZONES.length - 1; i++) {
    const a = ZONES[i], b = ZONES[i + 1];
    const done = getLevelsByZone(a.id).every(l => Boolean(progress.completedLevels[l.id]));
    pathHtml += `
      <line x1="${a.mapPos.x}%" y1="${a.mapPos.y}%" x2="${b.mapPos.x}%" y2="${b.mapPos.y}%" stroke="#000" stroke-width="10" stroke-linecap="round" opacity="0.45"/>
      <line x1="${a.mapPos.x}%" y1="${a.mapPos.y}%" x2="${b.mapPos.x}%" y2="${b.mapPos.y}%" stroke="${done ? '#00E5FF' : '#FFF'}" stroke-width="5" stroke-dasharray="${done ? 'none' : '8 8'}" stroke-linecap="round"/>
    `;
  }
  svgLines.innerHTML = pathHtml;

  container.innerHTML = ZONES.map((z, idx) => {
    const zLevels = getLevelsByZone(z.id);
    const doneInZone = zLevels.filter(l => Boolean(progress.completedLevels[l.id])).length;
    const allOpt = zLevels.every(l => progress.completedLevels[l.id]?.optimal);
    const anyUnlocked = zLevels.some(l => l.id <= maxUnlocked);
    const isCurrent = currentLevel && currentLevel.zoneId === z.id;
    const isSelected = selectedMapZoneId === z.id;

    const stateClass = allOpt ? 'node--optimal' : doneInZone === zLevels.length ? 'node--done' : anyUnlocked ? '' : 'node--locked';
    return `
      <button type="button"
              class="map-node ${stateClass} ${isSelected ? 'node--current' : ''}"
              style="left:${z.mapPos.x}%; top:${z.mapPos.y}%;"
              data-zone-id="${z.id}"
              title="${escapeHtml(z.name)} (${doneInZone}/${zLevels.length})">
        ${isCurrent ? `<span class="map-node-here">📍 Aquí</span>` : ''}
        <span class="map-node-num">${idx + 1}</span>
        <span>${anyUnlocked ? z.icon : '🔒'}</span>
        <span class="map-node-label">${escapeHtml(z.city)} (${doneInZone}/${zLevels.length})</span>
        ${doneInZone === zLevels.length ? `<span class="map-node-star">${allOpt ? '🌟' : '⭐'}</span>` : ''}
      </button>
    `;
  }).join('');

  container.querySelectorAll('.map-node[data-zone-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMapZoneId = btn.dataset.zoneId;
      renderWorldMap();
    });
  });

  renderZoneLevelsPanel();
}

function renderZoneLevelsPanel() {
  const zone = ZONES.find(z => z.id === selectedMapZoneId) || ZONES[0];
  const zLevels = getLevelsByZone(zone.id);
  const badge = BLOX_BADGES.find(b => b.id === zone.badgeId);
  const unlockedBadges = new Set(getUnlockedBadges(progress.completedLevels).map(b => b.id));
  const hasBadge = badge && unlockedBadges.has(badge.id);
  const maxUnlocked = getHighestUnlockedLevelId();
  const unlockedItemsSet = new Set(progress.unlockedItems);

  $('zone-levels-header').innerHTML = `
    <h4>${zone.icon} ${escapeHtml(zone.name)} — ${escapeHtml(zone.city)}</h4>
    <span class="blox-hud-pill ${hasBadge ? 'blox-hud-pill--xp' : ''}">
      ${badge ? `${badge.icon} ${escapeHtml(badge.name)} ${hasBadge ? '✅' : '🔒'}` : ''}
    </span>
  `;

  $('zone-levels-grid').innerHTML = zLevels.map(lvl => {
    const entry = progress.completedLevels[lvl.id];
    const unlocked = lvl.id <= maxUnlocked;
    const isCurrent = currentLevel && currentLevel.id === lvl.id;
    const item = getItemByLevel(lvl.id);
    const has = unlockedItemsSet.has(item.itemId);
    const stateClass = entry?.optimal ? 'is-optimal' : entry ? 'is-done' : '';

    return `
      <button type="button"
              class="zone-level-card ${stateClass} ${isCurrent ? 'is-current' : ''}"
              data-level-id="${lvl.id}"
              ${unlocked ? '' : 'disabled'}>
        <div class="zone-level-top">
          <span>Niv. ${lvl.id}</span>
          <span>${entry ? (entry.optimal ? '🌟' : '⭐') : (unlocked ? '▶' : '🔒')}</span>
        </div>
        <span class="zone-level-icon ${has ? '' : 'is-locked'}">${item.icon}</span>
        <strong>${escapeHtml(lvl.title)}</strong>
        <small>${has ? escapeHtml(item.name) : (unlocked ? '🎯 ¡Disponible!' : '🔒 Bloqueado')}</small>
      </button>
    `;
  }).join('');

  $('zone-levels-grid').querySelectorAll('.zone-level-card[data-level-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal('modal-map');
      loadLevel(Number(btn.dataset.levelId));
    });
  });
}

function populateInvZoneSelect() {
  const select = $('inv-zone-select');
  if (!select || select.options.length > 1) return;
  ZONES.forEach(z => {
    const opt = document.createElement('option');
    opt.value = z.id;
    opt.textContent = `${z.icon} ${z.name} (${z.levels[0]}–${z.levels[1]})`;
    select.appendChild(opt);
  });
}

function renderInvGrid() {
  const unlockedSet = new Set(progress.unlockedItems);
  const missing = BLOX_CATALOG.length - unlockedSet.size;

  $('inv-filters')?.querySelectorAll('[data-dex-filter]').forEach(btn => {
    const f = btn.dataset.dexFilter;
    btn.classList.toggle('is-active', f === activeDexFilter);
    if (f === 'all')     btn.textContent = `Todos (${BLOX_CATALOG.length})`;
    if (f === 'caught')  btn.textContent = `✅ Desbloqueados (${unlockedSet.size})`;
    if (f === 'missing') btn.textContent = `❓ Pendientes (${missing})`;
  });

  const filtered = BLOX_CATALOG.filter(item => {
    const has = unlockedSet.has(item.itemId);
    if (activeDexZone !== 'all' && item.zoneId !== activeDexZone) return false;
    if (activeDexFilter === 'caught') return has;
    if (activeDexFilter === 'missing') return !has;
    return true;
  });

  if (filtered.length === 0) {
    $('inv-grid').innerHTML = activeDexFilter === 'caught'
      ? '<div class="dex-empty-state">🎒 Todavía no has desbloqueado accesorios en este filtro. ¡Supera niveles expertos!</div>'
      : '<div class="dex-empty-state">👑 ¡Increíble! Has completado todos los accesorios de esta selección.</div>';
    return;
  }

  $('inv-grid').innerHTML = filtered.map(item => {
    const has = unlockedSet.has(item.itemId);
    const lvlEntry = progress.completedLevels[item.levelId];
    const rStyle = RARITY_STYLES[item.rarity] || RARITY_STYLES.Común;

    return `
      <article class="blox-item-card ${has ? '' : 'is-unknown'}">
        <div class="blox-item-top">
          <span>#${String(item.itemId).padStart(2, '0')}</span>
          <span>Niv. ${item.levelId} · ${escapeHtml(item.zone)}</span>
        </div>
        <div class="blox-icon-stage ${has ? '' : 'is-locked'}"><span>${item.icon}</span></div>
        <h4 class="blox-item-name">${has ? escapeHtml(item.name) : '???'}</h4>
        <span class="blox-rarity-pill" style="background:${has ? rStyle.bg : '#CBD5E1'}; color:${has ? rStyle.text : '#334155'};">
          ${has ? escapeHtml(item.rarity) : '🔒 Sin desbloquear'}
        </span>
        <p class="blox-item-desc">
          ${has ? escapeHtml(item.desc) : `Supera el Nivel ${item.levelId} (${escapeHtml(item.zone)}) para añadirlo a tu Inventario.`}
        </p>
        <div class="blox-item-meta">
          <span>🧩 ${escapeHtml(item.concept)}</span>
          ${lvlEntry ? `<span>${lvlEntry.optimal ? '🌟' : '⭐'} ${lvlEntry.bestBlocks} blq</span>` : ''}
        </div>
      </article>
    `;
  }).join('');
}

function openInvModal(initialFilter = null) {
  const modal = $('modal-inv');
  const unlockedSet = new Set(progress.unlockedItems);
  const allBadges = [...BLOX_BADGES, ...getJsBadgesForGame(GAME_ID)];
  const unlockedBadges = new Set([
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges(GAME_ID, progress.jsCompletedLevels)
  ].map(b => b.id));

  populateInvZoneSelect();
  if (initialFilter) activeDexFilter = initialFilter;

  $('inv-progress-text').textContent = `${unlockedSet.size} / ${BLOX_CATALOG.length} desbloqueados`;

  $('inv-badges-case').innerHTML = allBadges.map(b => {
    const earned = unlockedBadges.has(b.id);
    const reqText = b.requiredJsCount
      ? `Modo JS: ${b.requiredJsCount} ${b.requiredJsCount === 1 ? 'nivel' : 'niveles'}`
      : `Niveles ${b.requiredLevels[0]}–${b.requiredLevels[b.requiredLevels.length - 1]}`;
    return `
      <div class="blox-badge-card ${earned ? 'is-earned' : 'is-locked'}" title="${escapeHtml(b.desc)}">
        <div class="blox-badge-icon">${b.icon}</div>
        <div class="blox-badge-info">
          <strong>${escapeHtml(b.name)}</strong>
          <small>${earned ? `Desbloqueada (+${b.xp} XP)` : reqText}</small>
        </div>
      </div>
    `;
  }).join('');

  renderInvGrid();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

// ── Panel Docente dentro de BloxCode ────────────────────────────────────
async function openTeacherProgressModal() {
  const modal = $('modal-teacher-progress');
  const select = $('teacher-class-select');
  const wrap = $('teacher-prog-table-wrap');
  const kpis = $('teacher-prog-kpis');
  if (!modal || !select) return;

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  kpis.innerHTML = '';
  wrap.innerHTML = '<p style="text-align:center; padding:24px; font-weight:700;">Cargando clases y progreso...</p>';

  try {
    const uid = currentUser?.id || currentUser?.uid;
    const classes = await getTeacherClasses(uid);
    if (!classes || classes.length === 0) {
      select.innerHTML = '<option value="">Sin clases creadas</option>';
      wrap.innerHTML = '<p style="text-align:center; padding:24px; color:var(--text-muted);">No tienes clases activas.</p>';
      return;
    }

    select.innerHTML = classes.map(c =>
      `<option value="${escapeHtml(c.id)}" ${c.id === currentClassId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
    ).join('');

    await loadTeacherProgressTable(select.value || classes[0].id);
  } catch (err) {
    wrap.innerHTML = `<p style="text-align:center; padding:20px; color:var(--error);">Error: ${escapeHtml(err.message)}</p>`;
  }
}

async function loadTeacherProgressTable(classId) {
  const wrap = $('teacher-prog-table-wrap');
  const kpis = $('teacher-prog-kpis');
  wrap.innerHTML = '<p style="text-align:center; padding:24px; font-weight:700;">Cargando niveles de los alumnos...</p>';

  try {
    const rows = await getClassGameProgress(classId, GAME_ID);
    if (rows.length === 0) {
      kpis.innerHTML = '';
      wrap.innerHTML = '<p style="text-align:center; padding:24px; color:var(--text-muted);">No hay alumnos en esta clase.</p>';
      return;
    }

    const activeCount = rows.filter(r => r.levelsCompleted > 0 || r.currentLevel > 0).length;
    const maxLevel = Math.max(...rows.map(r => r.highestLevel || 0));
    const avgCompleted = (rows.reduce((s, r) => s + r.levelsCompleted, 0) / rows.length).toFixed(1);
    const totalItems = rows.reduce((s, r) => s + r.pokedexCount, 0);

    kpis.innerHTML = `
      <div class="teacher-kpi"><strong>${activeCount} / ${rows.length}</strong><small>Alumnos activos</small></div>
      <div class="teacher-kpi"><strong>Nivel ${maxLevel} / ${LEVELS.length}</strong><small>Nivel máximo</small></div>
      <div class="teacher-kpi"><strong>${avgCompleted}</strong><small>Media superados</small></div>
      <div class="teacher-kpi"><strong>${totalItems} 🎒</strong><small>Objetos desbloqueados</small></div>
    `;

    const badgeIconMap = Object.fromEntries(
      [...BLOX_BADGES, ...getJsBadgesForGame(GAME_ID)].map(b => [b.id, b.icon])
    );

    wrap.innerHTML = `
      <table class="teacher-prog-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Alumno</th>
            <th>Nivel actual / Superados</th>
            <th>Inventario</th>
            <th>Óptimos</th>
            <th>Insignias</th>
            <th>Puntos</th>
            <th>Última actividad</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r, i) => {
            const pct = Math.min(100, Math.round((r.levelsCompleted / LEVELS.length) * 100));
            const lvlObj = getLevelById(Math.max(1, r.currentLevel || r.highestLevel || 1));
            const zoneObj = ZONES.find(z => z.id === lvlObj.zoneId);
            const isEmoji = r.photoURL && !r.photoURL.startsWith('http') && !r.photoURL.startsWith('/') && !r.photoURL.startsWith('data:');
            const avHtml = isEmoji
              ? `<span class="teacher-prog-avatar">${escapeHtml(r.photoURL)}</span>`
              : `<img class="teacher-prog-avatar" src="${escapeHtml(r.photoURL)}" alt="">`;
            const medalsHtml = (r.medals || []).map(id => badgeIconMap[id] || '🎖️').join(' ') || '—';
            const levelLabel = r.levelsCompleted === 0 && r.currentLevel === 0
              ? '<span style="color:#94A3B8;">Sin empezar</span>'
              : `<strong>Nivel ${r.currentLevel || r.highestLevel}</strong> <small style="color:#475569;">(${r.levelsCompleted}/${LEVELS.length} · ${zoneObj?.icon || ''})</small>`;

            return `
              <tr>
                <td><strong>${i + 1}</strong></td>
                <td><div class="teacher-prog-student">${avHtml}<span>${escapeHtml(r.displayName)}</span></div></td>
                <td>
                  ${levelLabel}
                  <div class="teacher-level-bar"><div class="teacher-level-bar-fill" style="width:${pct}%"></div></div>
                </td>
                <td><strong>${r.pokedexCount}</strong> / ${BLOX_CATALOG.length}</td>
                <td>${r.optimalLevels > 0 ? `🌟 ${r.optimalLevels}` : '—'}</td>
                <td style="font-size:1.05rem;">${medalsHtml}</td>
                <td style="font-family:var(--font-mono); font-weight:800;">${r.score} pts</td>
                <td style="font-size:0.76rem; color:var(--text-muted);">${r.updatedAt ? timeAgo(r.updatedAt) : '—'}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    wrap.innerHTML = `<p style="text-align:center; padding:20px; color:var(--error);">Error: ${escapeHtml(err.message)}</p>`;
  }
}

// ── Eventos UI ──────────────────────────────────────────────────────────
function bindUIEvents() {
  $('btn-run')?.addEventListener('click', runProgram);
  $('btn-step')?.addEventListener('click', runSingleStep);
  $('btn-reset')?.addEventListener('click', resetStage);

  $('btn-prev-level')?.addEventListener('click', () => {
    if (currentLevel.id > 1) loadLevel(currentLevel.id - 1);
  });
  $('btn-next-level')?.addEventListener('click', () => {
    if (currentLevel.id < getHighestUnlockedLevelId()) loadLevel(currentLevel.id + 1);
  });

  $('btn-clear-blocks')?.addEventListener('click', () => {
    if (isRunning) stopExecution();
    if (jsMode && jsMode.isJsMode()) {
      jsMode.resetCurrentLevelCode();
      updateBlockCounter();
      resetStage();
      setFeedback('info', '🧹 Código JavaScript reiniciado.');
      return;
    }
    if (!workspace) return;
    resetWorkspaceToStarter(workspace, currentLevel);
    delete progress.savedWorkspaces[currentLevel.id];
    saveProgress();
    updateBlockCounter();
    resetStage();
    setFeedback('info', '🧹 Área de trabajo reiniciada.');
  });

  $('btn-hint')?.addEventListener('click', () => {
    setFeedback('hint', `💡 Pista de Builderman: ${currentLevel.hint}`);
  });

  $('speed-select')?.addEventListener('change', (e) => {
    speedMs = Number(e.target.value) || 210;
  });

  $('btn-mute')?.addEventListener('click', () => {
    bloxAudio.muted = !bloxAudio.muted;
    $('btn-mute').textContent = bloxAudio.muted ? '🔇' : '🔊';
  });

  $('btn-open-map')?.addEventListener('click', () => openMapModal());
  $('btn-inline-map')?.addEventListener('click', () => openMapModal());
  $('btn-open-inv')?.addEventListener('click', () => openInvModal('all'));
  $('btn-inline-inv')?.addEventListener('click', () => openInvModal('all'));
  $('btn-map-to-inv')?.addEventListener('click', () => {
    closeModal('modal-map');
    openInvModal('all');
  });
  $('btn-inv-to-map')?.addEventListener('click', () => {
    closeModal('modal-inv');
    openMapModal();
  });

  $('btn-save-class')?.addEventListener('click', () => syncScoreToClassDB(false));
  $('btn-teacher-progress')?.addEventListener('click', openTeacherProgressModal);
  $('btn-refresh-teacher-prog')?.addEventListener('click', () => {
    const cid = $('teacher-class-select')?.value;
    if (cid) loadTeacherProgressTable(cid);
  });
  $('teacher-class-select')?.addEventListener('change', (e) => {
    if (e.target.value) loadTeacherProgressTable(e.target.value);
  });

  $('inv-filters')?.querySelectorAll('[data-dex-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeDexFilter = btn.dataset.dexFilter || 'all';
      renderInvGrid();
    });
  });
  $('inv-zone-select')?.addEventListener('change', (e) => {
    activeDexZone = e.target.value || 'all';
    renderInvGrid();
  });

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.blox-modal-backdrop').forEach(b => {
    b.addEventListener('click', (e) => { if (e.target === b) closeModal(b.id); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') ['modal-map', 'modal-inv', 'modal-victory', 'modal-teacher-progress'].forEach(closeModal);
  });

  $('btn-vic-replay')?.addEventListener('click', () => {
    closeModal('modal-victory');
    resetStage();
  });
  $('btn-vic-next')?.addEventListener('click', () => {
    closeModal('modal-victory');
    if (wellbeing && wellbeing.getStatus().blocked) {
      wellbeing.openModal();
      return;
    }
    if (currentLevel.id < LEVELS.length) loadLevel(currentLevel.id + 1);
    else openInvModal('all');
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
