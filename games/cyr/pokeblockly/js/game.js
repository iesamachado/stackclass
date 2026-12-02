// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — game.js
//  Controlador principal: Google Blockly + Canvas Pokémon + Pokédex +
//  Mapa de Región + Integración completa con StackClass (XP, Medallas, DB)
// ═══════════════════════════════════════════════════════════════════════

import { requireGameAccess } from '../../../../js/common/auth.js';
import { saveGameResult } from '../../../../js/common/db.js';
import {
  initGamification,
  initGamificationRealtime,
  addXP,
  awardMedal
} from '../../../../js/common/gamification.js';
import { renderHeader, showToast, triggerConfetti } from '../../../../js/common/ui.js';
import { $, escapeHtml, getUrlParams } from '../../../../js/common/utils.js';

import { LEVELS, ZONES, getLevelById } from './levels.js';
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

let isRunning = false;
let stopRequested = false;
let stepGenerator = null;
let speedMs = 280; // Normal
let lastSavedDbScore = 0;

// ── Progreso Persistido (localStorage por usuario) ──────────────────────
const DEFAULT_PROGRESS = () => ({
  completedLevels: {},   // { [levelId]: { bestBlocks, optimal, score, xpAwarded, capturedAt } }
  pokedex: [],           // [dexId, ...]
  medalsUnlocked: [],    // [medalId, ...]
  savedWorkspaces: {},   // { [levelId]: jsonString }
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
        pokedex: Array.isArray(parsed.pokedex) ? parsed.pokedex : [],
        medalsUnlocked: Array.isArray(parsed.medalsUnlocked) ? parsed.medalsUnlocked : [],
        savedWorkspaces: parsed.savedWorkspaces || {}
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

function initGame() {
  if (initialized) return;
  initialized = true;

  loadProgress();

  // Inicializar renderer 2D
  const canvas = $('poke-canvas');
  renderer = new PokeCanvasRenderer(canvas);
  renderer.startLoop();

  // Inicializar Google Blockly
  initBlocklyWorkspace();

  // Vincular controles UI
  bindUIEvents();

  // Cargar nivel inicial (el último visitado o el mayor desbloqueado)
  const startId = Math.min(progress.lastLevelId || 1, getHighestUnlockedLevelId());
  loadLevel(startId);
  updateGlobalCounters();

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

  const pokemon = getPokemonByLevel(currentLevel.id);
  const zone = ZONES.find(z => z.id === currentLevel.zoneId) || ZONES[0];

  sim = new PokeSimulation(currentLevel);
  renderer.setSimulation(sim);

  // Actualizar cabecera del nivel
  $('level-badge-num').textContent = `Nivel ${currentLevel.id} / ${LEVELS.length}`;
  $('level-zone-tag').textContent = `${zone.icon} ${zone.name}`;
  $('level-zone-tag').style.background = zone.color;
  $('level-title').textContent = currentLevel.title;
  $('level-subtitle').textContent = currentLevel.subtitle;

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

  updateBlockCounter();
  setFeedback('info', `🎯 Misión: Programa al entrenador para alcanzar y capturar a ${pokemon.name}.`);
  updateControlsState();
}

function updateBlockCounter() {
  const used = countUsedBlocks(workspace);
  const opt = currentLevel.optimalBlocks;
  const max = currentLevel.maxBlocks;

  const pill = $('block-counter-pill');
  const countEl = $('blocks-used-text');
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
  const badges = getUnlockedBadges(progress.completedLevels);
  const totalScore = computeTotalScore();

  $('pokedex-count-badge').textContent = `${caughtCount}/${POKEDEX_CATALOG.length}`;
  $('badges-count-badge').textContent = `${badges.length}/${POKE_BADGES.length}`;
  $('hud-score-val').textContent = `${totalScore} pts`;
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
}

// ── Ejecución de Algoritmos (Completa y Paso a Paso) ────────────────────
function stopExecution() {
  stopRequested = true;
  isRunning = false;
  stepGenerator = null;
  if (workspace) workspace.highlightBlock(null);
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
  if (workspace && ev.blockId) {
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
  const usedBlocks = countUsedBlocks(workspace);
  const isOptimal = usedBlocks <= currentLevel.optimalBlocks;
  const levelScore = isOptimal ? 100 : 75;

  setFeedback('success', `🎉 ¡Llegaste hasta ${pokemon.name}! Lanzando Pokéball...`);
  await renderer.playCaptureAnimation();

  // Calcular XP nueva (evitando farming repetido: solo otorga XP no ganado aún)
  const prevEntry = progress.completedLevels[currentLevel.id];
  let xpToAward = 0;
  if (!prevEntry) {
    xpToAward = currentLevel.xpBase + (isOptimal ? currentLevel.xpOptimalBonus : 0);
  } else if (!prevEntry.optimal && isOptimal) {
    xpToAward = currentLevel.xpOptimalBonus;
  }

  // Actualizar registro del nivel y Pokédex
  const prevBadges = new Set(getUnlockedBadges(progress.completedLevels).map(b => b.id));

  progress.completedLevels[currentLevel.id] = {
    bestBlocks: prevEntry ? Math.min(prevEntry.bestBlocks, usedBlocks) : usedBlocks,
    optimal: Boolean(prevEntry?.optimal || isOptimal),
    score: prevEntry ? Math.max(prevEntry.score, levelScore) : levelScore,
    xpAwarded: (prevEntry?.xpAwarded || 0) + xpToAward,
    capturedAt: prevEntry?.capturedAt || new Date().toISOString()
  };

  const isNewCapture = !progress.pokedex.includes(pokemon.dexId);
  if (isNewCapture) {
    progress.pokedex.push(pokemon.dexId);
  }

  // Comprobar nuevas medallas de gimnasio desbloqueadas
  const currentBadges = getUnlockedBadges(progress.completedLevels);
  const newlyUnlockedBadges = currentBadges.filter(b => !prevBadges.has(b.id));
  newlyUnlockedBadges.forEach(b => {
    if (!progress.medalsUnlocked.includes(b.id)) {
      progress.medalsUnlocked.push(b.id);
    }
  });

  saveProgress();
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
    newlyUnlockedBadges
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
    const levelsCompleted = Object.keys(progress.completedLevels).length;
    const optimalLevels = Object.values(progress.completedLevels).filter(l => l.optimal).length;

    await saveGameResult('pokeblockly', uid, currentClassId || null, totalScore, {
      levelsCompleted,
      optimalLevels,
      pokedexCount: progress.pokedex.length,
      medals: progress.medalsUnlocked
    });
    lastSavedDbScore = totalScore;
    if (!silent) {
      showToast('Progreso guardado en clase 💾', `Puntuación registrada: ${totalScore} / 1000 pts (${levelsCompleted}/10 niveles).`, 'success', 3500);
    }
  } catch (err) {
    console.warn('Error guardando game_results de PokéCode:', err);
    if (!silent) {
      showToast('Aviso de guardado', err.message || 'No se pudo registrar en el servidor ahora mismo.', 'warning', 4000);
    }
  }
}

// ── Modales: Victoria, Mapa de Región y Pokédex ─────────────────────────
function openVictoryModal({ pokemon, usedBlocks, isOptimal, isNewCapture, xpToAward, newlyUnlockedBadges }) {
  const modal = $('modal-victory');
  $('vic-title').textContent = isNewCapture
    ? `¡Has capturado a ${pokemon.name}!`
    : `¡Nivel ${currentLevel.id} superado!`;

  const img = $('vic-sprite');
  img.src = getPokemonSpriteUrl(pokemon.dexId);
  img.alt = pokemon.name;

  $('vic-dex-label').textContent = `#${String(pokemon.dexId).padStart(3, '0')} · ${pokemon.name} (${pokemon.types.join(' / ')})`;

  const starsHtml = isOptimal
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

  $('vic-tip').textContent = isOptimal
    ? `¡Excelente eficiencia! ${pokemon.name} ha sido registrado en tu Pokédex.`
    : `Consejo: Si consigues resolverlo en ${currentLevel.optimalBlocks} bloques o menos ganarás +${currentLevel.xpOptimalBonus} XP extra y la estrella dorada.`;

  const btnNext = $('btn-vic-next');
  if (currentLevel.id < LEVELS.length) {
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

function openMapModal() {
  const modal = $('modal-map');
  const maxUnlocked = getHighestUnlockedLevelId();
  const container = $('region-map-nodes');
  const svgLines = $('region-map-lines');

  // Dibujar rutas SVG conectando los 10 nodos
  let pathHtml = '';
  for (let i = 0; i < LEVELS.length - 1; i++) {
    const a = LEVELS[i];
    const b = LEVELS[i + 1];
    const done = Boolean(progress.completedLevels[a.id]);
    pathHtml += `
      <line x1="${a.mapPos.x}%" y1="${a.mapPos.y}%" x2="${b.mapPos.x}%" y2="${b.mapPos.y}%"
            stroke="${done ? '#FFCB05' : '#94A3B8'}"
            stroke-width="6"
            stroke-dasharray="${done ? 'none' : '8 8'}"
            stroke-linecap="round" />
    `;
  }
  svgLines.innerHTML = pathHtml;

  // Nodos clicables
  container.innerHTML = LEVELS.map(lvl => {
    const entry = progress.completedLevels[lvl.id];
    const unlocked = lvl.id <= maxUnlocked;
    const isCurrent = lvl.id === currentLevel.id;
    const pokemon = getPokemonByLevel(lvl.id);
    const zone = ZONES.find(z => z.id === lvl.zoneId);

    const stateClass = entry?.optimal
      ? 'node--optimal'
      : entry
        ? 'node--done'
        : unlocked
          ? 'node--unlocked'
          : 'node--locked';

    return `
      <button type="button"
              class="map-node ${stateClass} ${isCurrent ? 'node--current' : ''}"
              style="left:${lvl.mapPos.x}%; top:${lvl.mapPos.y}%; --zone-color:${zone?.color || '#FFCB05'};"
              data-level-id="${lvl.id}"
              ${unlocked ? '' : 'disabled'}
              title="Nivel ${lvl.id}: ${escapeHtml(lvl.title)} (${escapeHtml(pokemon.name)})">
        <span class="map-node-num">${lvl.id}</span>
        ${entry
          ? `<img class="map-node-sprite" src="${getPokemonSpriteUrl(pokemon.dexId)}" alt="${escapeHtml(pokemon.name)}">`
          : `<span class="map-node-lock">${unlocked ? '🎯' : '🔒'}</span>`
        }
        <span class="map-node-label">${escapeHtml(lvl.title)}</span>
        ${entry ? `<span class="map-node-star">${entry.optimal ? '🌟' : '⭐'}</span>` : ''}
      </button>
    `;
  }).join('');

  container.querySelectorAll('.map-node[data-level-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.levelId);
      closeModal('modal-map');
      loadLevel(id);
    });
  });

  // Leyenda de zonas y medallas
  const legend = $('region-zones-legend');
  const unlockedBadges = new Set(getUnlockedBadges(progress.completedLevels).map(b => b.id));
  legend.innerHTML = ZONES.map(z => {
    const badge = POKE_BADGES.find(b => b.id === z.badgeId);
    const has = badge && unlockedBadges.has(badge.id);
    return `
      <div class="zone-pill ${has ? 'is-earned' : ''}" style="--zone-color:${z.color}">
        <span>${z.icon}</span>
        <div>
          <strong>${escapeHtml(z.name)}</strong>
          <small>${badge ? `${escapeHtml(badge.name)} ${has ? '✅' : '🔒'}` : ''}</small>
        </div>
      </div>
    `;
  }).join('');

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}

function openPokedexModal() {
  const modal = $('modal-pokedex');
  const caughtSet = new Set(progress.pokedex);
  const unlockedBadges = new Set(getUnlockedBadges(progress.completedLevels).map(b => b.id));

  $('pokedex-progress-text').textContent = `${caughtSet.size} / ${POKEDEX_CATALOG.length} capturados`;

  // Estuche de Medallas de Gimnasio
  $('pokedex-badges-case').innerHTML = POKE_BADGES.map(b => {
    const earned = unlockedBadges.has(b.id);
    return `
      <div class="gym-badge-card ${earned ? 'is-earned' : 'is-locked'}" title="${escapeHtml(b.desc)}">
        <div class="gym-badge-icon">${b.icon}</div>
        <div class="gym-badge-info">
          <strong>${escapeHtml(b.name)}</strong>
          <small>${earned ? `Desbloqueada (+${b.xp} XP)` : `Niveles ${b.requiredLevels[0]}-${b.requiredLevels[b.requiredLevels.length - 1]}`}</small>
        </div>
      </div>
    `;
  }).join('');

  // Cuadrícula de los 10 Pokémon
  $('pokedex-grid').innerHTML = POKEDEX_CATALOG.map(p => {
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
          <span class="pokedex-lvl-tag">Niv. ${p.levelId}</span>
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
          ${lvlEntry ? `<span>${lvlEntry.optimal ? '🌟' : '⭐'} ${lvlEntry.bestBlocks} blq</span>` : ''}
        </div>
      </article>
    `;
  }).join('');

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

  $('btn-open-map')?.addEventListener('click', openMapModal);
  $('btn-open-pokedex')?.addEventListener('click', openPokedexModal);
  $('btn-save-class')?.addEventListener('click', () => syncScoreToClassDB(false));

  // Cerrar modales
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.poke-modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  // Botones del modal de victoria
  $('btn-vic-replay')?.addEventListener('click', () => {
    closeModal('modal-victory');
    resetStage();
  });

  $('btn-vic-next')?.addEventListener('click', () => {
    closeModal('modal-victory');
    if (currentLevel.id < LEVELS.length) {
      loadLevel(currentLevel.id + 1);
    } else {
      openPokedexModal();
    }
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
