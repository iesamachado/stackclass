// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — game.js
//  Controlador principal: Google Blockly + Canvas Pokémon + Pokédex +
//  Mapa de Región + Integración completa con StackClass (XP, Medallas, DB)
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
  POKEDEX_CATALOG,
  POKE_BADGES,
  TYPE_STYLES,
  getPokemonByLevel,
  getPokemonSpriteUrl,
  getUnlockedBadges
} from './pokedex.js';
import {
  SENSOR_LABELS,
  registerPokeBlocks,
  createPokeTheme,
  buildToolboxForLevel,
  resetWorkspaceToStarter,
  countUsedBlocks,
  compileWorkspaceToAST,
  serializeWorkspace,
  deserializeWorkspace
} from './blocks.js';
import { PokeSimulation, PokeCanvasRenderer, retroAudio } from './engine.js';

// ── Estado Global de Sesión ─────────────────────────────────────────────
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
let speedMs = 280; // Normal
let lastSavedDbScore = 0;
let activeDexFilter = 'all';
let activeDexZone = 'all';
let selectedMapZoneId = 'roca';

// ── Progreso Persistido (localStorage por usuario) ──────────────────────
const DEFAULT_PROGRESS = () => ({
  completedLevels: {},   // { [levelId]: { bestBlocks, optimal, score, xpAwarded, capturedAt } }
  jsCompletedLevels: {}, // { [levelId]: { bestLines, completedAt } }
  pokedex: [],           // [dexId, ...]
  medalsUnlocked: [],    // [medalId, ...]
  savedWorkspaces: {},   // { [levelId]: jsonString }
  savedJsCode: {},       // { [levelId]: jsSourceString }
  homeDaily: null,       // { date: 'YYYY-MM-DD', levels: [levelId, ...] }
  lastLevelId: 1
});

let progress = DEFAULT_PROGRESS();

function getStorageKey() {
  const uid = currentUser?.id || currentUser?.uid || 'guest';
  return `stackclass_pokeblockly_v1_${uid}`;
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
        pokedex: Array.isArray(parsed.pokedex) ? parsed.pokedex : [],
        medalsUnlocked: Array.isArray(parsed.medalsUnlocked) ? parsed.medalsUnlocked : [],
        savedWorkspaces: parsed.savedWorkspaces || {},
        savedJsCode: parsed.savedJsCode || {},
        homeDaily: normalizeHomeDaily(parsed.homeDaily)
      };
      return;
    }
  } catch (err) {
    console.warn('Error leyendo progreso local de PokéCode:', err);
  }
  progress = DEFAULT_PROGRESS();
}

function saveProgress() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(progress));
  } catch (err) {
    console.warn('No se pudo guardar progreso local de PokéCode:', err);
  }
}

function computeTotalScore() {
  return Object.values(progress.completedLevels).reduce((sum, entry) => sum + (entry.score || 0), 0);
}

function buildCloudProgressPayload() {
  const completedIds = Object.keys(progress.completedLevels).map(Number).filter(n => !isNaN(n));
  const highestLevel = completedIds.length > 0 ? Math.max(...completedIds) : 0;
  const optimalLevels = Object.values(progress.completedLevels).filter(l => l.optimal).length;

  return {
    completedLevels: progress.completedLevels,
    jsCompletedLevels: progress.jsCompletedLevels || {},
    jsLevelsCompleted: Object.keys(progress.jsCompletedLevels || {}).length,
    pokedex: progress.pokedex,
    medalsUnlocked: progress.medalsUnlocked,
    lastLevelId: currentLevel?.id || progress.lastLevelId || 1,
    currentLevel: currentLevel?.id || progress.lastLevelId || 1,
    highestLevel,
    levelsCompleted: completedIds.length,
    optimalLevels,
    pokedexCount: progress.pokedex.length,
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
  if (Array.isArray(cloud.pokedex)) {
    const mergedDex = new Set([...progress.pokedex, ...cloud.pokedex]);
    progress.pokedex = Array.from(mergedDex);
  }
  if (Array.isArray(cloud.medalsUnlocked)) {
    const mergedMedals = new Set([...progress.medalsUnlocked, ...cloud.medalsUnlocked]);
    progress.medalsUnlocked = Array.from(mergedMedals);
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

let _cloudSyncTimer = null;
function scheduleCloudSync(immediate = false) {
  const uid = currentUser?.id || currentUser?.uid;
  if (!uid) return;
  const doSync = () => {
    saveUserGameProgress(uid, 'pokeblockly', buildCloudProgressPayload()).catch(() => {});
  };
  if (immediate) {
    clearTimeout(_cloudSyncTimer);
    doSync();
    return;
  }
  clearTimeout(_cloudSyncTimer);
  _cloudSyncTimer = setTimeout(doSync, 800);
}

function getHighestUnlockedLevelId() {
  if (isTeacherMode) return LEVELS.length;
  const completedIds = Object.keys(progress.completedLevels).map(Number);
  if (completedIds.length === 0) return 1;
  return Math.min(LEVELS.length, Math.max(...completedIds) + 1);
}

// ── Guard de Acceso StackClass ──────────────────────────────────────────
requireGameAccess('pokeblockly', {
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

    initGame();
  }
});

// ── Inicialización del Juego ────────────────────────────────────────────
let initialized = false;

async function initGame() {
  if (initialized) return;
  initialized = true;

  loadProgress();

  // Sincronizar y combinar progreso guardado en la nube (permite continuar desde otro ordenador)
  const uid = currentUser?.id || currentUser?.uid;
  if (uid) {
    const cloud = await getUserGameProgress(uid, 'pokeblockly');
    if (cloud) mergeCloudProgress(cloud);
  }

  // Mostrar botón de panel docente si es profesor/admin
  if (isTeacherMode && $('btn-teacher-progress')) {
    $('btn-teacher-progress').style.display = 'inline-flex';
  }

  // Inicializar renderer 2D con el avatar del usuario
  const canvas = $('poke-canvas');
  renderer = new PokeCanvasRenderer(canvas);
  const rawAvatar =
    currentProfile?.avatar ||
    currentProfile?.photoURL ||
    currentUser?.user_metadata?.avatar_url ||
    currentUser?.user_metadata?.picture ||
    '';
  const fallbackAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentUser?.id || currentProfile?.id || 'entrenador')}`;
  renderer.setTrainerAvatar(rawAvatar, fallbackAvatar);
  renderer.startLoop();

  // Inicializar Google Blockly
  initBlocklyWorkspace();

  // Vincular controles UI
  bindUIEvents();

  // Inicializar Modo JavaScript (se desbloquea al superar los 50 niveles o para docentes)
  jsMode = createJsModeController({
    gameId: 'pokeblockly',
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
        ? '💻 Modo JavaScript activo: escribe código JS real usando la guía Bloques → JS.'
        : '🧩 Modo Bloques activo.');
    },
    onShowToast: showToast
  });
  jsMode.init();

  // Cargar nivel inicial (el último visitado o el mayor desbloqueado)
  const startId = Math.min(progress.lastLevelId || 1, getHighestUnlockedLevelId());
  loadLevel(startId);
  updateGlobalCounters();

  // Bienestar Digital: sin límite en clase (L–V 08:00–14:30), máx. 5 ejercicios/día en casa
  wellbeing = createBlocklyWellbeingController({
    gameId: 'pokeblockly',
    gameName: 'PokéCode',
    hudContainerSelector: '.poke-hud-actions',
    isTeacherMode,
    getProgress: () => progress,
    onSaveAndSync: () => {
      saveProgress();
      scheduleCloudSync(true);
    },
    onOpenCollection: () => openPokedexModal('all'),
    onShowToast: showToast
  });
  wellbeing.start();

  // Redimensionar Blockly suavemente al cambiar tamaño de ventana
  window.addEventListener('resize', () => {
    if (workspace && window.Blockly) {
      window.Blockly.svgResize(workspace);
    }
  });
}

function initBlocklyWorkspace() {
  const Blockly = window.Blockly;
  if (!Blockly) {
    setFeedback('error', 'No se pudo cargar Google Blockly desde la red. Comprueba tu conexión e inténtalo de nuevo.');
    return;
  }

  registerPokeBlocks(Blockly);
  const theme = createPokeTheme(Blockly);

  workspace = Blockly.inject('blockly-div', {
    toolbox: buildToolboxForLevel(LEVELS[0]),
    media: 'https://cdn.jsdelivr.net/npm/blockly@10.4.3/media/',
    theme,
    grid: {
      spacing: 24,
      length: 3,
      colour: '#E5E0D5',
      snap: true
    },
    zoom: {
      controls: true,
      wheel: false,
      startScale: 0.96,
      maxScale: 1.4,
      minScale: 0.65,
      scaleSpeed: 1.1
    },
    trashcan: true,
    move: {
      scrollbars: true,
      drag: true,
      wheel: true
    },
    renderer: 'zelos'
  });

  workspace.addChangeListener((event) => {
    if (event.isUiEvent) return;
    updateBlockCounter();
    // Auto-guardar bloques del nivel actual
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

  const pokemon = getPokemonByLevel(currentLevel.id);
  const zone = ZONES.find(z => z.id === currentLevel.zoneId) || ZONES[0];

  sim = new PokeSimulation(currentLevel);
  renderer.setSimulation(sim);

  // Actualizar cabecera del nivel y botones ◀ / ▶
  $('level-badge-num').textContent = `Nivel ${currentLevel.id} / ${LEVELS.length}`;
  $('level-zone-tag').textContent = `${zone.icon} ${zone.name}`;
  $('level-zone-tag').style.background = zone.color;
  $('level-title').textContent = currentLevel.title;
  $('level-subtitle').textContent = currentLevel.subtitle;

  const maxUnlocked = getHighestUnlockedLevelId();
  if ($('btn-prev-level')) $('btn-prev-level').disabled = currentLevel.id <= 1;
  if ($('btn-next-level')) $('btn-next-level').disabled = currentLevel.id >= maxUnlocked;

  // Target Pokémon pill
  const targetSprite = $('target-pokemon-sprite');
  targetSprite.src = getPokemonSpriteUrl(pokemon.dexId);
  targetSprite.alt = pokemon.name;
  $('target-pokemon-name').textContent = `#${String(pokemon.dexId).padStart(3, '0')} ${pokemon.name}`;

  const isCaught = progress.pokedex.includes(pokemon.dexId);
  $('target-caught-tag').textContent = isCaught ? '✅ Capturado' : '🎯 Salvaje';
  $('target-caught-tag').className = `target-status ${isCaught ? 'is-caught' : 'is-wild'}`;

  // Actualizar toolbox y cargar bloques guardados (o plantilla inicial)
  if (workspace && window.Blockly) {
    workspace.updateToolbox(buildToolboxForLevel(currentLevel));
    const saved = progress.savedWorkspaces[currentLevel.id];
    deserializeWorkspace(window.Blockly, workspace, saved, currentLevel);
    workspace.highlightBlock(null);
    window.Blockly.svgResize(workspace);
  }

  if (jsMode) jsMode.loadLevel(currentLevel);

  updateBlockCounter();
  renderCapturedBelt();
  setFeedback('info', `🎯 Misión: Programa al entrenador para alcanzar y capturar a ${pokemon.name}.`);
  updateControlsState();
}

function updateBlockCounter() {
  const pill = $('block-counter-pill');
  const countEl = $('blocks-used-text');
  if (jsMode && jsMode.isJsMode()) {
    const lines = jsMode.getCodeLines();
    countEl.textContent = `💻 ${lines} líneas JS`;
    pill.classList.remove('status-ok', 'status-warn', 'status-over');
    if (lines > 0) pill.classList.add('status-ok');
    return;
  }

  const used = countUsedBlocks(workspace);
  const opt = currentLevel.optimalBlocks;
  const max = currentLevel.maxBlocks;

  countEl.textContent = `${used} / ${opt} óptimos (máx. ${max})`;

  pill.classList.remove('status-ok', 'status-warn', 'status-over');
  if (used === 0) {
    // neutral
  } else if (used <= opt) {
    pill.classList.add('status-ok');
  } else if (used <= max) {
    pill.classList.add('status-warn');
  } else {
    pill.classList.add('status-over');
  }
}

function updateGlobalCounters() {
  const caughtCount = progress.pokedex.length;
  const allBadges = [...POKE_BADGES, ...getJsBadgesForGame('pokeblockly')];
  const badges = [
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges('pokeblockly', progress.jsCompletedLevels)
  ];
  const totalScore = computeTotalScore();

  $('pokedex-count-badge').textContent = `${caughtCount}/${POKEDEX_CATALOG.length}`;
  $('badges-count-badge').textContent = `${badges.length}/${allBadges.length}`;
  $('hud-score-val').textContent = `${totalScore} pts`;
  if ($('belt-caught-count')) {
    $('belt-caught-count').textContent = `${caughtCount} / ${POKEDEX_CATALOG.length}`;
  }
  renderCapturedBelt();
}

function renderCapturedBelt() {
  const belt = $('captured-belt');
  if (!belt) return;
  const caughtSet = new Set(progress.pokedex);
  const maxUnlocked = getHighestUnlockedLevelId();
  const zone = ZONES.find(z => z.id === currentLevel?.zoneId) || ZONES[0];
  const zoneLevels = getLevelsByZone(zone.id);

  if ($('belt-zone-label')) {
    $('belt-zone-label').textContent = `${zone.icon} ${zone.name}`;
  }

  belt.innerHTML = zoneLevels.map(lvl => {
    const p = getPokemonByLevel(lvl.id);
    const caught = caughtSet.has(p.dexId);
    const unlocked = lvl.id <= maxUnlocked;
    const isCurrent = currentLevel && currentLevel.id === lvl.id;
    const title = caught
      ? `Nivel ${lvl.id}: ${p.name} (Capturado) — Clic para jugar`
      : unlocked
        ? `Nivel ${lvl.id}: ${lvl.title} — Clic para jugar`
        : `Nivel ${lvl.id}: Bloqueado (supera el nivel ${lvl.id - 1})`;

    return `
      <button type="button"
              class="belt-slot ${caught ? 'is-caught' : ''} ${isCurrent ? 'is-current' : ''}"
              data-belt-level="${lvl.id}"
              ${unlocked ? '' : 'disabled'}
              title="${escapeHtml(title)}">
        <span class="belt-slot-num">${lvl.id}</span>
        <img src="${getPokemonSpriteUrl(p.dexId)}"
             alt="${caught ? escapeHtml(p.name) : 'Sin capturar'}"
             class="${caught ? '' : 'is-silhouette'}">
      </button>
    `;
  }).join('');

  belt.querySelectorAll('.belt-slot[data-belt-level]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = Number(btn.dataset.beltLevel);
      if (targetId && targetId !== currentLevel.id) {
        loadLevel(targetId);
      } else {
        openPokedexModal(progress.pokedex.length > 0 ? 'caught' : 'all');
      }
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
  const btnReset = $('btn-reset');

  if (isRunning) {
    btnRun.textContent = '⏹ Detener';
    btnRun.classList.add('is-stop');
    btnStep.disabled = true;
    btnReset.disabled = false;
  } else {
    btnRun.textContent = '▶ Ejecutar';
    btnRun.classList.remove('is-stop');
    btnStep.disabled = false;
    btnReset.disabled = false;
  }
  if (!isRunning && wellbeing) wellbeing.refreshUI();
}

// ── Ejecución de Algoritmos (Completa y Paso a Paso) ────────────────────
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
  renderer.syncTrainerImmediate();
  const pokemon = getPokemonByLevel(currentLevel.id);
  setFeedback('info', `🔄 Entrenador en la casilla de salida. ¡Listo para capturar a ${pokemon.name}!`);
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
    setFeedback('warn', '🧩 Arrastra bloques desde el menú de la izquierda y conéctalos debajo de "Al iniciar aventura".');
    return null;
  }

  const ast = compileWorkspaceToAST(workspace);
  if (ast.hasUnconnectedBlocks || ast.main.length === 0) {
    setFeedback('warn', '🔗 ¡Tienes bloques sueltos! Conéctalos debajo del bloque rojo "🔴 Al iniciar aventura" para que se ejecuten.');
    return null;
  }

  if (used > currentLevel.maxBlocks) {
    setFeedback('warn', `⚠️ Has usado ${used} bloques y el límite del nivel es ${currentLevel.maxBlocks}. ¡Optimiza usando bucles o rutinas!`);
    return null;
  }

  return ast;
}

async function runProgram() {
  if (isRunning) {
    stopExecution();
    setFeedback('info', '⏹ Ejecución detenida. Pulsa "Reiniciar" o "Ejecutar" para volver a intentarlo.');
    return;
  }
  if (wellbeing && !wellbeing.guardExecution()) return;

  const ast = validateBeforeRun();
  if (!ast) return;

  sim.reset();
  renderer.syncTrainerImmediate();
  stepGenerator = sim.createStepper(ast);
  isRunning = true;
  stopRequested = false;
  updateControlsState();
  setFeedback('info', '⚡ Ejecutando tu algoritmo Pokémon...');

  while (isRunning && !stopRequested) {
    const next = stepGenerator.next();
    if (next.done) break;
    const ev = next.value;
    const finished = await handleStepEvent(ev);
    if (finished || stopRequested) break;
    await sleep(ev.action === 'sensor' || ev.action === 'callFn' ? Math.max(90, speedMs * 0.55) : speedMs);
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
    renderer.syncTrainerImmediate();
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

  if (ev.action === 'move') {
    if (ev.ok) {
      retroAudio.step();
      if (ev.won) {
        await handleLevelVictory();
        return true;
      }
      setFeedback('info', `👣 Paso ${sim.steps}: Avanzando hacia (${sim.x}, ${sim.y})...`);
    } else {
      retroAudio.bump();
      renderer.triggerBump(sim.dir);
      setFeedback('error', ev.failReason);
      return true;
    }
  } else if (ev.action === 'turnLeft') {
    retroAudio.turn();
    setFeedback('info', `↺ Giro a la izquierda.`);
  } else if (ev.action === 'turnRight') {
    retroAudio.turn();
    setFeedback('info', `↻ Giro a la derecha.`);
  } else if (ev.action === 'sensor') {
    const label = SENSOR_LABELS[ev.sensor] || ev.sensor;
    setFeedback('info', `🔍 Sensor "${label}" → ${ev.sensorResult ? 'SÍ ✅' : 'NO ❌'}`);
  } else if (ev.action === 'callFn') {
    setFeedback('info', `⚡ Ejecutando rutina "${ev.fnName}"...`);
  } else if (ev.action === 'error') {
    retroAudio.bump();
    setFeedback('error', ev.failReason);
    return true;
  } else if (ev.action === 'done') {
    if (ev.won) {
      await handleLevelVictory();
    } else if (ev.failReason) {
      retroAudio.bump();
      setFeedback('warn', ev.failReason);
    }
    return true;
  }

  return false;
}

// ── Victoria, Captura Pokémon, XP y Medallas ────────────────────────────
async function handleLevelVictory() {
  const pokemon = getPokemonByLevel(currentLevel.id);
  const inJsMode = Boolean(jsMode && jsMode.isJsMode());
  const usedBlocks = inJsMode ? jsMode.getCodeLines() : countUsedBlocks(workspace);
  const isOptimal = inJsMode ? true : (usedBlocks <= currentLevel.optimalBlocks);
  const levelScore = isOptimal ? 100 : 75;
  const hadAll50Before = Object.keys(progress.completedLevels).length >= LEVELS.length;

  setFeedback('success', `🎉 ¡Llegaste hasta ${pokemon.name}! Lanzando Pokéball...`);
  await renderer.playCaptureAnimation();

  // Calcular XP nueva (evitando farming repetido: solo otorga XP no ganado aún)
  const prevEntry = progress.completedLevels[currentLevel.id];
  let xpToAward = 0;
  let jsVictory = null;
  // Actualizar registro del nivel y Pokédex
  const prevBadges = new Set([
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges('pokeblockly', progress.jsCompletedLevels)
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

  const isNewCapture = !progress.pokedex.includes(pokemon.dexId);
  if (isNewCapture) {
    progress.pokedex.push(pokemon.dexId);
  }

  // Comprobar nuevas medallas de gimnasio y Modo JS desbloqueadas
  const currentBadges = [
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges('pokeblockly', progress.jsCompletedLevels)
  ];
  const newlyUnlockedBadges = currentBadges.filter(b => !prevBadges.has(b.id));
  newlyUnlockedBadges.forEach(b => {
    if (!progress.medalsUnlocked.includes(b.id)) {
      progress.medalsUnlocked.push(b.id);
    }
  });

  // Registrar ejercicio en Bienestar Digital (solo descuenta fuera de L–V 08:00–14:30)
  const wbResult = wellbeing ? wellbeing.onLevelWon(currentLevel.id) : null;

  saveProgress();
  scheduleCloudSync(true);
  updateGlobalCounters();

  // Integración en vivo con StackClass (XP, Medallas y game_results)
  const uid = currentUser?.id || currentUser?.uid;
  let totalMedalXP = 0;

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
          totalMedalXP += (mRes.xpAwarded || badge.xp || 0);
          showToast('¡Medalla Desbloqueada! 🎖️', `${badge.icon} ${badge.name} (+${badge.xp} XP)`, 'success', 4000);
        }
      }

      // Al completar el Gimnasio Final (Nivel 10) o completar toda la Pokédex, registrar puntuación oficial en clase
      const totalScore = computeTotalScore();
      if (currentLevel.id === LEVELS.length && totalScore > lastSavedDbScore) {
        await syncScoreToClassDB(true);
      }
    } catch (err) {
      console.warn('Aviso al sincronizar recompensas con StackClass:', err);
    }
  }

  // Actualizar etiqueta de captura en HUD
  $('target-caught-tag').textContent = '✅ Capturado';
  $('target-caught-tag').className = 'target-status is-caught';

  triggerConfetti();
  openVictoryModal({
    pokemon,
    usedBlocks,
    isOptimal,
    isNewCapture,
    xpToAward,
    totalMedalXP,
    newlyUnlockedBadges,
    wbResult,
    inJsMode,
    jsVictory,
    justCompletedAll50
  });
}

async function syncScoreToClassDB(silent = false) {
  const uid = currentUser?.id || currentUser?.uid;
  const totalScore = computeTotalScore();
  if (!uid) return;
  if (totalScore <= 0) {
    if (!silent) showToast('Sin puntuación aún', 'Supera al menos el Nivel 1 antes de registrar tu puntuación.', 'warning');
    return;
  }

  try {
    const completedIds = Object.keys(progress.completedLevels).map(Number).filter(n => !isNaN(n));
    const levelsCompleted = completedIds.length;
    const highestLevel = completedIds.length > 0 ? Math.max(...completedIds) : 0;
    const optimalLevels = Object.values(progress.completedLevels).filter(l => l.optimal).length;

    await saveGameResult('pokeblockly', uid, currentClassId || null, totalScore, {
      levelsCompleted,
      highestLevel,
      currentLevel: currentLevel?.id || highestLevel,
      optimalLevels,
      pokedexCount: progress.pokedex.length,
      medals: progress.medalsUnlocked
    });
    scheduleCloudSync(true);
    lastSavedDbScore = totalScore;
    if (!silent) {
      showToast('Progreso guardado en clase 💾', `Puntuación registrada: ${totalScore} pts (${levelsCompleted}/${LEVELS.length} niveles).`, 'success', 3500);
    }
  } catch (err) {
    console.warn('Error guardando game_results de PokéCode:', err);
    if (!silent) {
      showToast('Aviso de guardado', err.message || 'No se pudo registrar en el servidor ahora mismo.', 'warning', 4000);
    }
  }
}

// ── Modales: Victoria, Mapa de Región y Pokédex ─────────────────────────
function openVictoryModal({ pokemon, usedBlocks, isOptimal, isNewCapture, xpToAward, newlyUnlockedBadges, wbResult, inJsMode, jsVictory, justCompletedAll50 }) {
  const modal = $('modal-victory');
  $('vic-title').textContent = isNewCapture
    ? `¡Has capturado a ${pokemon.name}!`
    : `¡Nivel ${currentLevel.id} superado!`;

  const img = $('vic-sprite');
  img.src = getPokemonSpriteUrl(pokemon.dexId);
  img.alt = pokemon.name;

  $('vic-dex-label').textContent = `#${String(pokemon.dexId).padStart(3, '0')} · ${pokemon.name} (${pokemon.types.join(' / ')})`;

  const starsHtml = inJsMode
    ? `<span class="vic-pill vic-pill--gold">💻 ¡Resuelto en JavaScript! (${jsVictory?.lines ?? usedBlocks} líneas)</span>`
    : isOptimal
      ? `<span class="vic-pill vic-pill--gold">🌟 ¡Algoritmo Óptimo! (${usedBlocks}/${currentLevel.optimalBlocks} bloques)</span>`
      : `<span class="vic-pill vic-pill--blue">⭐ Resuelto (${usedBlocks} bloques · Óptimo: ${currentLevel.optimalBlocks})</span>`;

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
        <div>
          <strong>¡Nueva Medalla: ${escapeHtml(b.name)}!</strong>
          <small>${escapeHtml(b.desc)} (+${b.xp} XP)</small>
        </div>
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
      ? `¡Excelente eficiencia! ${pokemon.name} ha sido registrado en tu Pokédex.`
      : `Consejo: Si consigues resolverlo en ${currentLevel.optimalBlocks} bloques o menos ganarás +${currentLevel.xpOptimalBonus} XP extra y la estrella dorada.`;
  $('vic-tip').innerHTML = `${escapeHtml(tipBase)}${wbNotice}${jsBanner}`;
  $('btn-launch-js-mode')?.addEventListener('click', () => {
    closeModal('modal-victory');
    if (jsMode) {
      jsMode.setMode('js');
      loadLevel(1);
    }
  });

  const btnNext = $('btn-vic-next');
  if (wbResult?.status?.blocked) {
    btnNext.style.display = 'inline-flex';
    btnNext.textContent = '🌿 Ver Aviso Bienestar Digital';
  } else if (currentLevel.id < LEVELS.length) {
    btnNext.style.display = 'inline-flex';
    btnNext.textContent = `Siguiente Nivel (${currentLevel.id + 1}) →`;
  } else {
    btnNext.style.display = 'inline-flex';
    btnNext.textContent = '📖 Ver Pokédex Completa';
  }

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal(id) {
  const m = $(id);
  if (!m) return;
  m.classList.remove('is-open');
  m.setAttribute('aria-hidden', 'true');
}

function openMapModal(zoneId = null) {
  const modal = $('modal-map');
  selectedMapZoneId = zoneId || currentLevel?.zoneId || ZONES[0].id;
  renderKantoMap();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function renderKantoMap() {
  const maxUnlocked = getHighestUnlockedLevelId();
  const container = $('region-map-nodes');
  const svgLines = $('region-map-lines');
  const completedCount = Object.keys(progress.completedLevels).length;

  if ($('map-summary-text')) {
    $('map-summary-text').textContent =
      `Has superado ${completedCount} de ${LEVELS.length} niveles y capturado ${progress.pokedex.length} de ${POKEDEX_CATALOG.length} Pokémon. Elige una zona de Kanto para ver sus 5 niveles.`;
  }

  // Dibujar rutas SVG conectando las 10 Zonas de Kanto
  let pathHtml = '';
  for (let i = 0; i < ZONES.length - 1; i++) {
    const a = ZONES[i];
    const b = ZONES[i + 1];
    const aLevels = getLevelsByZone(a.id);
    const aAllDone = aLevels.every(l => Boolean(progress.completedLevels[l.id]));
    pathHtml += `
      <line x1="${a.mapPos.x}%" y1="${a.mapPos.y}%" x2="${b.mapPos.x}%" y2="${b.mapPos.y}%"
            stroke="#000000"
            stroke-width="10"
            stroke-linecap="round"
            opacity="0.35" />
      <line x1="${a.mapPos.x}%" y1="${a.mapPos.y}%" x2="${b.mapPos.x}%" y2="${b.mapPos.y}%"
            stroke="${aAllDone ? '#FFCB05' : '#FFFFFF'}"
            stroke-width="6"
            stroke-dasharray="${aAllDone ? 'none' : '8 8'}"
            stroke-linecap="round" />
    `;
  }
  svgLines.innerHTML = pathHtml;

  // 10 nodos de zonas de Kanto
  container.innerHTML = ZONES.map((z, idx) => {
    const zLevels = getLevelsByZone(z.id);
    const doneInZone = zLevels.filter(l => Boolean(progress.completedLevels[l.id])).length;
    const allOptimal = zLevels.every(l => progress.completedLevels[l.id]?.optimal);
    const anyUnlocked = zLevels.some(l => l.id <= maxUnlocked);
    const isCurrentZone = currentLevel && currentLevel.zoneId === z.id;
    const isSelected = selectedMapZoneId === z.id;

    const stateClass = allOptimal
      ? 'node--optimal'
      : doneInZone === zLevels.length
        ? 'node--done'
        : anyUnlocked
          ? 'node--unlocked'
          : 'node--locked';

    return `
      <button type="button"
              class="map-node ${stateClass} ${isSelected ? 'node--current' : ''}"
              style="left:${z.mapPos.x}%; top:${z.mapPos.y}%; --zone-color:${z.color};"
              data-zone-id="${z.id}"
              title="${escapeHtml(z.name)} (${escapeHtml(z.city)}) — ${doneInZone}/${zLevels.length} niveles">
        ${isCurrentZone ? `<span class="map-node-here">📍 Aquí</span>` : ''}
        <span class="map-node-num">${idx + 1}</span>
        <span class="map-node-lock" style="font-size:1.45rem;">${anyUnlocked ? z.icon : '🔒'}</span>
        <span class="map-node-label">${escapeHtml(z.city)} (${doneInZone}/${zLevels.length})</span>
        ${doneInZone === zLevels.length ? `<span class="map-node-star">${allOptimal ? '🌟' : '⭐'}</span>` : ''}
      </button>
    `;
  }).join('');

  container.querySelectorAll('.map-node[data-zone-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedMapZoneId = btn.dataset.zoneId;
      renderKantoMap();
    });
  });

  renderZoneLevelsPanel();
}

function renderZoneLevelsPanel() {
  const zone = ZONES.find(z => z.id === selectedMapZoneId) || ZONES[0];
  const zLevels = getLevelsByZone(zone.id);
  const badge = POKE_BADGES.find(b => b.id === zone.badgeId);
  const unlockedBadges = new Set(getUnlockedBadges(progress.completedLevels).map(b => b.id));
  const hasBadge = badge && unlockedBadges.has(badge.id);
  const maxUnlocked = getHighestUnlockedLevelId();
  const caughtSet = new Set(progress.pokedex);

  const header = $('zone-levels-header');
  if (header) {
    header.innerHTML = `
      <h4>
        <span>${zone.icon}</span>
        <span>${escapeHtml(zone.name)} — ${escapeHtml(zone.city)}</span>
      </h4>
      <span class="poke-hud-pill ${hasBadge ? 'poke-hud-pill--xp' : ''}">
        ${badge ? `${badge.icon} ${escapeHtml(badge.name)} ${hasBadge ? '✅' : '🔒'}` : ''}
      </span>
    `;
  }

  const grid = $('zone-levels-grid');
  if (!grid) return;

  grid.innerHTML = zLevels.map(lvl => {
    const entry = progress.completedLevels[lvl.id];
    const unlocked = lvl.id <= maxUnlocked;
    const isCurrent = currentLevel && currentLevel.id === lvl.id;
    const pokemon = getPokemonByLevel(lvl.id);
    const caught = caughtSet.has(pokemon.dexId);

    const stateClass = entry?.optimal
      ? 'is-optimal'
      : entry
        ? 'is-done'
        : '';

    return `
      <button type="button"
              class="zone-level-card ${stateClass} ${isCurrent ? 'is-current' : ''}"
              data-level-id="${lvl.id}"
              ${unlocked ? '' : 'disabled'}>
        <div class="zone-level-top">
          <span>Niv. ${lvl.id}</span>
          <span>${entry ? (entry.optimal ? '🌟' : '⭐') : (unlocked ? '▶' : '🔒')}</span>
        </div>
        <img class="zone-level-sprite ${caught ? '' : 'is-silhouette'}"
             src="${getPokemonSpriteUrl(pokemon.dexId)}"
             alt="${caught ? escapeHtml(pokemon.name) : 'Pokémon salvaje'}">
        <strong>${escapeHtml(lvl.title)}</strong>
        <small>${caught ? `#${String(pokemon.dexId).padStart(3, '0')} ${escapeHtml(pokemon.name)}` : (unlocked ? '🎯 ¡Disponible!' : '🔒 Bloqueado')}</small>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('.zone-level-card[data-level-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.levelId);
      closeModal('modal-map');
      loadLevel(id);
    });
  });
}

function populatePokedexZoneSelect() {
  const select = $('pokedex-zone-select');
  if (!select || select.options.length > 1) return;
  ZONES.forEach(z => {
    const opt = document.createElement('option');
    opt.value = z.id;
    opt.textContent = `${z.icon} ${z.name} (${z.levels[0]}–${z.levels[1]})`;
    select.appendChild(opt);
  });
}

function renderPokedexGrid() {
  const caughtSet = new Set(progress.pokedex);
  const missingCount = POKEDEX_CATALOG.length - caughtSet.size;

  // Actualizar etiquetas de botones de filtro
  const filtersEl = $('pokedex-filters');
  if (filtersEl) {
    filtersEl.querySelectorAll('[data-dex-filter]').forEach(btn => {
      const f = btn.dataset.dexFilter;
      btn.classList.toggle('is-active', f === activeDexFilter);
      if (f === 'all')     btn.textContent = `Todos (${POKEDEX_CATALOG.length})`;
      if (f === 'caught')  btn.textContent = `✅ Mis Capturados (${caughtSet.size})`;
      if (f === 'missing') btn.textContent = `❓ Por Capturar (${missingCount})`;
    });
  }

  const filtered = POKEDEX_CATALOG.filter(p => {
    const caught = caughtSet.has(p.dexId);
    if (activeDexZone !== 'all' && p.zoneId !== activeDexZone) return false;
    if (activeDexFilter === 'caught') return caught;
    if (activeDexFilter === 'missing') return !caught;
    return true;
  });

  if (filtered.length === 0) {
    $('pokedex-grid').innerHTML = activeDexFilter === 'caught'
      ? `<div class="pokedex-empty-state">🐾 Todavía no has capturado ningún Pokémon en este filtro.<br>¡Resuelve los niveles de Kanto para llenar tu Pokédex!</div>`
      : `<div class="pokedex-empty-state">🏆 ¡Enhorabuena, Maestro PokéCode! Ya has capturado todos los Pokémon de esta selección.</div>`;
    return;
  }

  $('pokedex-grid').innerHTML = filtered.map(p => {
    const caught = caughtSet.has(p.dexId);
    const lvlEntry = progress.completedLevels[p.levelId];
    const typePills = p.types.map(t => {
      const st = TYPE_STYLES[t] || { bg: '#CBD5E1', text: '#000', emoji: '✨' };
      return `<span class="poke-type-pill" style="background:${st.bg}; color:${st.text};">${st.emoji} ${escapeHtml(t)}</span>`;
    }).join('');

    return `
      <article class="pokedex-card ${caught ? 'is-caught' : 'is-unknown'}">
        <div class="pokedex-card-top">
          <span class="pokedex-num">#${String(p.dexId).padStart(3, '0')}</span>
          <span class="pokedex-lvl-tag">Niv. ${p.levelId} · ${escapeHtml(p.zone)}</span>
        </div>
        <div class="pokedex-sprite-wrap">
          <img src="${getPokemonSpriteUrl(p.dexId)}"
               alt="${caught ? escapeHtml(p.name) : 'Pokémon desconocido'}"
               class="pokedex-sprite ${caught ? '' : 'is-silhouette'}"
               loading="lazy">
        </div>
        <h4 class="pokedex-name">${caught ? escapeHtml(p.name) : '???'}</h4>
        <div class="pokedex-types">${caught ? typePills : `<span class="poke-type-pill is-mystery">❓ Sin registrar</span>`}</div>
        <p class="pokedex-desc">
          ${caught
            ? escapeHtml(p.desc)
            : `Completa el Nivel ${p.levelId} (${escapeHtml(p.zone)}) para descubrir y capturar a este Pokémon.`
          }
        </p>
        <div class="pokedex-meta">
          <span>🧩 ${escapeHtml(p.concept)}</span>
          ${caught ? `<span>📏 ${escapeHtml(p.height)} · ⚖️ ${escapeHtml(p.weight)}</span>` : ''}
          ${lvlEntry ? `<span>${lvlEntry.optimal ? '🌟' : '⭐'} ${lvlEntry.bestBlocks} blq</span>` : ''}
        </div>
      </article>
    `;
  }).join('');
}

function openPokedexModal(initialFilter = null) {
  const modal = $('modal-pokedex');
  const caughtSet = new Set(progress.pokedex);
  const allBadges = [...POKE_BADGES, ...getJsBadgesForGame('pokeblockly')];
  const unlockedBadges = new Set([
    ...getUnlockedBadges(progress.completedLevels),
    ...getUnlockedJsBadges('pokeblockly', progress.jsCompletedLevels)
  ].map(b => b.id));

  populatePokedexZoneSelect();
  if (initialFilter) {
    activeDexFilter = initialFilter;
  }

  $('pokedex-progress-text').textContent = `${caughtSet.size} / ${POKEDEX_CATALOG.length} capturados`;

  // Estuche de Medallas (10 de Gimnasio + 3 de Modo JavaScript)
  $('pokedex-badges-case').innerHTML = allBadges.map(b => {
    const earned = unlockedBadges.has(b.id);
    const reqText = b.requiredJsCount
      ? `Modo JS: ${b.requiredJsCount} ${b.requiredJsCount === 1 ? 'nivel' : 'niveles'}`
      : `Niveles ${b.requiredLevels[0]}–${b.requiredLevels[b.requiredLevels.length - 1]}`;
    return `
      <div class="gym-badge-card ${earned ? 'is-earned' : 'is-locked'}" title="${escapeHtml(b.desc)}">
        <div class="gym-badge-icon">${b.icon}</div>
        <div class="gym-badge-info">
          <strong>${escapeHtml(b.name)}</strong>
          <small>${earned ? `Desbloqueada (+${b.xp} XP)` : reqText}</small>
        </div>
      </div>
    `;
  }).join('');

  renderPokedexGrid();

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

// ── Vinculación de Eventos UI ───────────────────────────────────────────
function bindUIEvents() {
  $('btn-run')?.addEventListener('click', runProgram);
  $('btn-step')?.addEventListener('click', runSingleStep);
  $('btn-reset')?.addEventListener('click', resetStage);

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
    setFeedback('hint', `💡 Pista del Prof. Oak: ${currentLevel.hint}`);
  });

  $('speed-select')?.addEventListener('change', (e) => {
    speedMs = Number(e.target.value) || 280;
  });

  $('btn-mute')?.addEventListener('click', () => {
    retroAudio.muted = !retroAudio.muted;
    $('btn-mute').textContent = retroAudio.muted ? '🔇' : '🔊';
    $('btn-mute').title = retroAudio.muted ? 'Activar sonido' : 'Silenciar sonido';
  });

  $('btn-prev-level')?.addEventListener('click', () => {
    if (currentLevel.id > 1) loadLevel(currentLevel.id - 1);
  });
  $('btn-next-level')?.addEventListener('click', () => {
    const maxUnlocked = getHighestUnlockedLevelId();
    if (currentLevel.id < maxUnlocked) loadLevel(currentLevel.id + 1);
  });

  $('btn-open-map')?.addEventListener('click', () => openMapModal());
  $('btn-open-pokedex')?.addEventListener('click', () => openPokedexModal('all'));
  $('btn-inline-map')?.addEventListener('click', () => openMapModal());
  $('btn-inline-pokedex')?.addEventListener('click', () => openPokedexModal('all'));
  $('btn-map-to-pokedex')?.addEventListener('click', () => {
    closeModal('modal-map');
    openPokedexModal('all');
  });
  $('btn-pokedex-to-map')?.addEventListener('click', () => {
    closeModal('modal-pokedex');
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

  // Filtros de la Pokédex (Todos / Mis Capturados / Por Capturar + Zona)
  $('pokedex-filters')?.querySelectorAll('[data-dex-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeDexFilter = btn.dataset.dexFilter || 'all';
      renderPokedexGrid();
    });
  });
  $('pokedex-zone-select')?.addEventListener('change', (e) => {
    activeDexZone = e.target.value || 'all';
    renderPokedexGrid();
  });

  // Cerrar modales con botón, fondo o tecla Escape
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.poke-modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['modal-map', 'modal-pokedex', 'modal-victory', 'modal-teacher-progress'].forEach(closeModal);
    }
  });

  // Botones del modal de victoria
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
    if (currentLevel.id < LEVELS.length) {
      loadLevel(currentLevel.id + 1);
    } else {
      openPokedexModal();
    }
  });
}

// ── Panel Docente dentro de PokéCode ────────────────────────────────────
async function openTeacherProgressModal() {
  const modal = $('modal-teacher-progress');
  const select = $('teacher-class-select');
  const wrap = $('teacher-prog-table-wrap');
  const kpis = $('teacher-prog-kpis');
  if (!modal || !select) return;

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  kpis.innerHTML = '';
  wrap.innerHTML = '<p style="text-align:center; padding:24px; font-weight:700;">Cargando clases y progreso de alumnos...</p>';

  try {
    const uid = currentUser?.id || currentUser?.uid;
    const classes = await getTeacherClasses(uid);
    if (!classes || classes.length === 0) {
      select.innerHTML = '<option value="">Sin clases creadas</option>';
      wrap.innerHTML = '<p style="text-align:center; padding:24px; color:var(--text-muted);">No tienes clases activas todavía.</p>';
      return;
    }

    select.innerHTML = classes.map(c =>
      `<option value="${escapeHtml(c.id)}" ${c.id === currentClassId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
    ).join('');

    const targetClassId = select.value || classes[0].id;
    await loadTeacherProgressTable(targetClassId);
  } catch (err) {
    console.error('Error abriendo panel docente PokéCode:', err);
    wrap.innerHTML = `<p style="text-align:center; padding:20px; color:var(--error);">Error al cargar clases: ${escapeHtml(err.message)}</p>`;
  }
}

async function loadTeacherProgressTable(classId) {
  const wrap = $('teacher-prog-table-wrap');
  const kpis = $('teacher-prog-kpis');
  wrap.innerHTML = '<p style="text-align:center; padding:24px; font-weight:700;">Cargando niveles de los alumnos...</p>';

  try {
    const rows = await getClassGameProgress(classId, 'pokeblockly');
    if (rows.length === 0) {
      kpis.innerHTML = '';
      wrap.innerHTML = '<p style="text-align:center; padding:24px; color:var(--text-muted);">No hay alumnos matriculados en esta clase.</p>';
      return;
    }

    const activeCount = rows.filter(r => r.levelsCompleted > 0 || r.currentLevel > 0).length;
    const maxLevel = Math.max(...rows.map(r => r.highestLevel || 0));
    const avgCompleted = (rows.reduce((s, r) => s + r.levelsCompleted, 0) / rows.length).toFixed(1);
    const totalCaught = rows.reduce((s, r) => s + r.pokedexCount, 0);

    kpis.innerHTML = `
      <div class="teacher-kpi"><strong>${activeCount} / ${rows.length}</strong><small>Alumnos activos</small></div>
      <div class="teacher-kpi"><strong>Nivel ${maxLevel} / ${LEVELS.length}</strong><small>Nivel máximo alcanzado</small></div>
      <div class="teacher-kpi"><strong>${avgCompleted}</strong><small>Niveles medios superados</small></div>
      <div class="teacher-kpi"><strong>${totalCaught} 🐾</strong><small>Pokémon capturados</small></div>
    `;

    const badgeIconMap = Object.fromEntries(
      [...POKE_BADGES, ...getJsBadgesForGame('pokeblockly')].map(b => [b.id, b.icon])
    );

    wrap.innerHTML = `
      <table class="teacher-prog-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Alumno</th>
            <th>Nivel actual / Superados</th>
            <th>Pokédex</th>
            <th>Óptimos</th>
            <th>Medallas</th>
            <th>Puntos</th>
            <th>Última actividad</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r, i) => {
            const pct = Math.min(100, Math.round((r.levelsCompleted / LEVELS.length) * 100));
            const lvlObj = getLevelById(Math.max(1, r.currentLevel || r.highestLevel || 1));
            const zoneObj = ZONES.find(z => z.id === lvlObj.zoneId);
            const isEmojiAv = r.photoURL && !r.photoURL.startsWith('http') && !r.photoURL.startsWith('/') && !r.photoURL.startsWith('data:');
            const avHtml = isEmojiAv
              ? `<span class="teacher-prog-avatar">${escapeHtml(r.photoURL)}</span>`
              : `<img class="teacher-prog-avatar" src="${escapeHtml(r.photoURL)}" alt="">`;
            const medalsHtml = (r.medals || []).map(id => badgeIconMap[id] || '🎖️').join(' ') || '<span style="color:#94A3B8;">—</span>';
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
                <td><strong>${r.pokedexCount}</strong> / ${POKEDEX_CATALOG.length}</td>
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
    console.error('Error cargando tabla de progreso docente:', err);
    wrap.innerHTML = `<p style="text-align:center; padding:20px; color:var(--error);">Error: ${escapeHtml(err.message)}</p>`;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
