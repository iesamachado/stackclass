// ═══════════════════════════════════════════════════════════════════════
//  ELEMENT INVADERS — Arcade de Tabla Periódica y Valencias (FyQ 3º ESO)
// ═══════════════════════════════════════════════════════════════════════

import { requireAuth, incrementDigitalWellbeing } from '../../../../js/common/auth.js';
import { saveGameResult } from '../../../../js/common/db.js';
import { awardMedal } from '../../../../js/common/gamification.js';
import { showToast } from '../../../../js/common/ui.js';
import { ELEMENTS, ELEMENTS_BY_SYMBOL, CATEGORY_COLORS } from '../../common/chem_data.js';
import { sfx } from '../../common/sfx.js';

const GAME_ID = 'element_invaders';
const urlParams = new URLSearchParams(window.location.search);
const classId = urlParams.get('classId') || null;

let currentUser = null;
let isGameAllowed = true;

// Distractores inteligentes para símbolos que los alumnos suelen confundir
const CONFUSABLE_SYMBOLS = {
  Na: ['S', 'N', 'Ni', 'K', 'Si'],
  K:  ['P', 'Pt', 'Kr', 'Ca', 'Na'],
  P:  ['F', 'Pb', 'Pt', 'K', 'S'],
  F:  ['Fe', 'P', 'Fr', 'Cl', 'Fl'],
  Fe: ['F', 'Pb', 'Cu', 'Ag', 'Zn'],
  Ag: ['Au', 'Ar', 'Al', 'As', 'Hg'],
  Au: ['Ag', 'Al', 'Ar', 'Cu', 'Hg'],
  Hg: ['H', 'He', 'Ag', 'Mg', 'Pb'],
  Pb: ['P', 'Pt', 'Pd', 'Sn', 'Sb'],
  Sn: ['S', 'Sb', 'Si', 'Se', 'Sr'],
  Sb: ['S', 'Sn', 'Se', 'Si', 'Sr'],
  Cu: ['Co', 'Ca', 'C', 'Cr', 'Cs'],
  Mg: ['Mn', 'Hg', 'Ag', 'Ca', 'Al'],
  Mn: ['Mg', 'Hg', 'Zn', 'Cr', 'Ni'],
  S:  ['Si', 'Sn', 'Sb', 'Se', 'Na'],
  Si: ['S', 'Se', 'Sn', 'Sr', 'Sb'],
  Cl: ['C', 'Ca', 'Cr', 'Cu', 'Co'],
  I:  ['In', 'Fe', 'Ir', 'Br', 'F'],
  O:  ['Au', 'Os', 'S', 'N', 'F'],
  N:  ['Na', 'Ne', 'Ni', 'P', 'C']
};

// Preguntas específicas de Oleada 4 (Estados de oxidación clave de 3º ESO)
const VALENCE_CHALLENGES = [
  { symbol: 'F',  prompt: 'Halógeno que SOLO actúa con valencia −1', sub: 'El elemento más electronegativo de la tabla' },
  { symbol: 'O',  prompt: 'Anfígeno que actúa con −2 en todos los óxidos', sub: 'Grupo 16, periodo 2' },
  { symbol: 'Al', prompt: 'Metal del Grupo 13 con única valencia +3', sub: 'Periodo 3 · forma Al₂O₃' },
  { symbol: 'Zn', prompt: 'Metal de transición con valencia fija +2', sub: 'Grupo 12, periodo 4' },
  { symbol: 'Ag', prompt: 'Metal precioso con única valencia +1', sub: 'Grupo 11, periodo 5 (Argentum)' },
  { symbol: 'Fe', prompt: 'Metal de transición famoso por actuar con +2 y +3', sub: 'Forma FeO y Fe₂O₃' },
  { symbol: 'Cu', prompt: 'Metal rojizo con estados de oxidación +1 y +2', sub: 'Forma Cu₂O y CuO' },
  { symbol: 'Au', prompt: 'Metal precioso con valencias +1 y +3', sub: 'Grupo 11, periodo 6 (Aurum)' },
  { symbol: 'Pb', prompt: 'Metal del Grupo 14 con valencias +2 y +4', sub: 'Periodo 6 · forma PbO y PbO₂' },
  { symbol: 'Sn', prompt: 'Metal del Grupo 14 (periodo 5) con valencias +2 y +4', sub: 'Del latín Stannum' },
  { symbol: 'Na', prompt: 'Metal alcalino del periodo 3 (valencia fija +1)', sub: 'Presente en la sal común (NaCl)' },
  { symbol: 'Ca', prompt: 'Alcalinotérreo del periodo 4 (valencia fija +2)', sub: 'Forma CaO y CaCl₂' },
  { symbol: 'Mg', prompt: 'Alcalinotérreo del periodo 3 (valencia fija +2)', sub: 'Forma MgO y MgH₂' },
  { symbol: 'K',  prompt: 'Alcalino del periodo 4 con valencia fija +1', sub: 'Del latín Kalium' },
  { symbol: 'Cl', prompt: 'Halógeno del periodo 3 (valencia −1 en cloruros)', sub: 'También actúa con +1, +3, +5, +7' },
  { symbol: 'S',  prompt: 'Anfígeno del periodo 3 (valencia −2 en sulfuros)', sub: 'También actúa con +2, +4, +6' },
  { symbol: 'N',  prompt: 'Nitrogenoideo del periodo 2 (valencia −3 en NH₃)', sub: 'Grupo 15 · gas mayoritario del aire' },
  { symbol: 'H',  prompt: 'Actúa con +1 frente a no metales y −1 en hidruros metálicos', sub: 'Z = 1' },
  { symbol: 'He', prompt: 'Gas noble más ligero (valencia 0)', sub: 'Grupo 18, periodo 1' },
  { symbol: 'Hg', prompt: 'Único metal líquido a 25 °C · valencias +1 y +2', sub: 'Grupo 12, periodo 6' }
];

// Estado de partida
let selectedMode = 'progressive';
let isPlaying = false;
let isPaused = false;
let score = 0;
let lives = 3;
let roundNum = 0;
let streak = 0;
let maxStreak = 0;
let hits = 0;
let shots = 0;
let currentWave = 1;
let maxWaveReached = 1;
let currentTarget = null; // { element, prompt, sub, typeLabel, wave }
let activeAliens = [];    // [{ el, element, xPct, yPx, speed, keyNum }]
let mistakes = [];        // [{ element, prompt }]
let rafId = null;
let lastFrameTime = 0;
let roundLock = false;
let recentSymbols = [];

// Referencias DOM
const $ = (id) => document.getElementById(id);
const ui = {
  startScreen: $('start-screen'),
  gameScreen: $('game-screen'),
  resultScreen: $('result-screen'),
  hudScore: $('hud-score'),
  hudWave: $('hud-wave'),
  hudCombo: $('hud-combo'),
  hudLives: $('hud-lives'),
  radarType: $('radar-type'),
  radarRound: $('radar-round'),
  radarPrompt: $('radar-prompt'),
  radarSub: $('radar-sub'),
  battlefield: $('battlefield'),
  aliensLayer: $('aliens-layer'),
  laserLayer: $('laser-layer'),
  feedbackBanner: $('feedback-banner'),
  turret: $('turret'),
  symbolForm: $('symbol-fire-form'),
  symbolInput: $('symbol-input'),
  refModal: $('ref-modal'),
  refTableGrid: $('ref-table-grid'),
  btnMute: $('btn-mute')
};

// ── Inicialización de Autenticación ──────────────────────────────────
requireAuth({
  allowedRoles: ['student', 'teacher'],
  onAuthorized: async (user, profile) => {
    currentUser = user;
    if (profile.role === 'student') {
      const allowed = await incrementDigitalWellbeing(user.id || user.uid, 'game', GAME_ID);
      if (!allowed) {
        isGameAllowed = false;
        const btn = $('btn-start');
        if (btn) { btn.disabled = true; btn.style.opacity = '0.4'; btn.textContent = '⛔ Límite diario alcanzado'; }
        return;
      }
    }
    isGameAllowed = true;
    const warn = $('auth-warning');
    if (warn) warn.style.display = 'none';
  }
});

// ── UI Setup ─────────────────────────────────────────────────────────
function initUI() {
  // Selector de modo
  document.querySelectorAll('.ei-mode-option').forEach(label => {
    label.addEventListener('click', () => {
      document.querySelectorAll('.ei-mode-option').forEach(l => l.classList.remove('is-selected'));
      label.classList.add('is-selected');
      const radio = label.querySelector('input');
      if (radio) {
        radio.checked = true;
        selectedMode = radio.value;
      }
    });
  });

  // Botón sonido
  ui.btnMute.textContent = sfx.muted ? '🔇' : '🔊';
  ui.btnMute.addEventListener('click', () => {
    const muted = sfx.toggleMute();
    ui.btnMute.textContent = muted ? '🔇' : '🔊';
  });

  // Modal tabla rápida
  renderRefTable();
  const openRef = () => {
    if (isPlaying) isPaused = true;
    ui.refModal.classList.remove('hidden');
  };
  const closeRef = () => {
    ui.refModal.classList.add('hidden');
    if (isPlaying) {
      isPaused = false;
      lastFrameTime = performance.now();
    }
  };
  $('btn-ref-table')?.addEventListener('click', openRef);
  $('btn-open-ref-start')?.addEventListener('click', openRef);
  $('btn-close-ref')?.addEventListener('click', closeRef);
  ui.refModal?.addEventListener('click', (e) => { if (e.target === ui.refModal) closeRef(); });

  // Botones start/restart
  $('btn-start')?.addEventListener('click', startGame);
  $('btn-restart')?.addEventListener('click', () => {
    ui.resultScreen.classList.add('hidden');
    ui.startScreen.classList.remove('hidden');
  });

  // Disparo por texto (escribir símbolo)
  ui.symbolForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!isPlaying || isPaused || roundLock) return;
    const raw = (ui.symbolInput.value || '').trim().toLowerCase();
    ui.symbolInput.value = '';
    if (!raw) return;
    const match = activeAliens.find(a => a.element.symbol.toLowerCase() === raw);
    if (match) {
      shootAlien(match);
    } else {
      // Símbolo que ni siquiera está en pantalla → aviso suave
      sfx.warn();
      showFeedback(`"${raw.toUpperCase()}" no está en esta oleada.`, false);
    }
  });

  // Atajos 1–5 cuando no está escribiendo letras
  window.addEventListener('keydown', (e) => {
    if (!isPlaying || isPaused || roundLock) return;
    if (e.key >= '1' && e.key <= '5') {
      const idx = parseInt(e.key, 10) - 1;
      if (activeAliens[idx]) {
        e.preventDefault();
        shootAlien(activeAliens[idx]);
      }
    }
  });
}

function renderRefTable() {
  if (!ui.refTableGrid) return;
  ui.refTableGrid.innerHTML = ELEMENTS.map(el => {
    const c = CATEGORY_COLORS[el.category] || CATEGORY_COLORS.nonmetal;
    return `
      <div class="ref-el-card" style="background:${c.bg};">
        <div class="ref-el-top">
          <span class="ref-el-sym">${el.symbol}</span>
          <span class="ref-el-z">Z=${el.z}</span>
        </div>
        <div class="ref-el-name">${el.name}</div>
        <div class="ref-el-meta">G${el.group} · P${el.period} · <strong>${el.mainValence}</strong></div>
      </div>`;
  }).join('');
}

// ── Lógica de Partida ────────────────────────────────────────────────
function startGame() {
  if (!isGameAllowed) return;
  score = 0;
  lives = 3;
  roundNum = 0;
  streak = 0;
  maxStreak = 0;
  hits = 0;
  shots = 0;
  mistakes = [];
  recentSymbols = [];
  isPlaying = true;
  isPaused = false;
  roundLock = false;

  currentWave = selectedMode === 'wave2' ? 2 : (selectedMode === 'wave3' ? 3 : 1);
  maxWaveReached = currentWave;

  ui.startScreen.classList.add('hidden');
  ui.resultScreen.classList.add('hidden');
  ui.gameScreen.classList.remove('hidden');

  updateHUD();
  nextRound();
  lastFrameTime = performance.now();
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(gameLoop);
}

function computeWaveForRound() {
  if (selectedMode === 'wave1') return 1;
  if (selectedMode === 'wave2') return 2;
  if (selectedMode === 'wave3') return roundNum % 2 === 0 ? 4 : 3;
  // Modo progresivo: sube cada 6 aciertos
  if (hits < 6) return 1;
  if (hits < 12) return 2;
  if (hits < 18) return 3;
  return 4;
}

const WAVE_NAMES = {
  1: '1 · Principales',
  2: '2 · Transición',
  3: '3 · Geografía',
  4: '4 · Valencias'
};

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateChallenge(wave) {
  let pool;
  if (wave === 1) {
    pool = ELEMENTS.filter(e => e.tier === 1 && !recentSymbols.includes(e.symbol));
    if (pool.length === 0) pool = ELEMENTS.filter(e => e.tier === 1);
    const element = pickRandom(pool);
    return {
      element,
      wave,
      typeLabel: 'OLEADA 1 · NOMBRE → SÍMBOLO',
      prompt: element.name,
      sub: `${element.family} (Grupo ${element.group})`
    };
  }

  if (wave === 2) {
    pool = ELEMENTS.filter(e => e.tier === 2 && !recentSymbols.includes(e.symbol));
    if (pool.length === 0) pool = ELEMENTS.filter(e => e.tier === 2);
    const element = pickRandom(pool);
    return {
      element,
      wave,
      typeLabel: 'OLEADA 2 · SÍMBOLOS CLAVE Y TRANSICIÓN',
      prompt: element.name,
      sub: `¡Cuidado con los símbolos que vienen del latín!`
    };
  }

  if (wave === 3) {
    const geoCandidates = ELEMENTS.filter(e =>
      ['alkali', 'alkaline', 'halogen', 'noble', 'nonmetal'].includes(e.category) &&
      !recentSymbols.includes(e.symbol)
    );
    const element = pickRandom(geoCandidates.length ? geoCandidates : ELEMENTS);
    const variants = [
      { prompt: `${element.family} del periodo ${element.period}`, sub: `Grupo ${element.group} · ¿Qué elemento ocupa esa casilla?` },
      { prompt: `Elemento con número atómico Z = ${element.z}`, sub: `${element.family} · Periodo ${element.period}` }
    ];
    const v = pickRandom(variants);
    return {
      element,
      wave,
      typeLabel: 'OLEADA 3 · GEOGRAFÍA PERIÓDICA',
      prompt: v.prompt,
      sub: v.sub
    };
  }

  // Oleada 4: Valencias y estados de oxidación
  const avail = VALENCE_CHALLENGES.filter(v => !recentSymbols.includes(v.symbol));
  const chosen = pickRandom(avail.length ? avail : VALENCE_CHALLENGES);
  const element = ELEMENTS_BY_SYMBOL[chosen.symbol];
  return {
    element,
    wave: 4,
    typeLabel: 'OLEADA 4 · ESTADOS DE OXIDACIÓN',
    prompt: chosen.prompt,
    sub: chosen.sub
  };
}

function pickDistractors(targetEl, count) {
  const chosen = [];
  const used = new Set([targetEl.symbol]);

  // 1. Intentar añadir 1–2 distractores "trampa" si existen
  const conf = (CONFUSABLE_SYMBOLS[targetEl.symbol] || [])
    .map(sym => ELEMENTS_BY_SYMBOL[sym])
    .filter(Boolean);
  for (const c of conf.sort(() => Math.random() - 0.5)) {
    if (chosen.length >= Math.min(2, count)) break;
    if (!used.has(c.symbol)) {
      used.add(c.symbol);
      chosen.push(c);
    }
  }

  // 2. Completar con elementos del mismo grupo o cercanos en la tabla
  const rest = ELEMENTS
    .filter(e => !used.has(e.symbol))
    .sort(() => Math.random() - 0.5);

  for (const el of rest) {
    if (chosen.length >= count) break;
    used.add(el.symbol);
    chosen.push(el);
  }
  return chosen;
}

function nextRound() {
  roundNum++;
  roundLock = false;
  const newWave = computeWaveForRound();
  if (newWave > currentWave) {
    showFeedback(`🚀 ¡OLEADA ${newWave} DESBLOQUEADA!`, true);
    sfx.combo();
  }
  currentWave = newWave;
  if (currentWave > maxWaveReached) maxWaveReached = currentWave;

  currentTarget = generateChallenge(currentWave);
  recentSymbols.push(currentTarget.element.symbol);
  if (recentSymbols.length > 8) recentSymbols.shift();

  ui.radarType.textContent = currentTarget.typeLabel;
  ui.radarRound.textContent = `Objetivo #${roundNum}`;
  ui.radarPrompt.textContent = currentTarget.prompt;
  ui.radarSub.textContent = currentTarget.sub;

  // Crear 4 naves en oleadas 1-2 y 5 naves en oleadas 3-4
  const shipCount = currentWave >= 3 ? 5 : 4;
  const distractors = pickDistractors(currentTarget.element, shipCount - 1);
  const options = [currentTarget.element, ...distractors].sort(() => Math.random() - 0.5);

  ui.aliensLayer.innerHTML = '';
  activeAliens = [];

  // Velocidad base suave que escala con los aciertos (px por segundo)
  const baseSpeed = Math.min(58, 22 + hits * 1.15 + (currentWave - 1) * 4);

  options.forEach((elData, idx) => {
    const xPct = ((idx + 0.5) / shipCount) * 100;
    const startY = 8 + (idx % 2) * 18;
    const cat = CATEGORY_COLORS[elData.category] || CATEGORY_COLORS.nonmetal;

    const ship = document.createElement('div');
    ship.className = 'alien-ship';
    ship.style.left = `${xPct}%`;
    ship.style.top = `${startY}px`;
    ship.innerHTML = `
      <div class="alien-top-antenna">🛸</div>
      <div class="alien-capsule" style="background:${cat.bg};">
        <span class="alien-key">${idx + 1}</span>
        <span class="alien-symbol">${elData.symbol}</span>
        ${currentWave === 1 ? `<span class="alien-z">Z=${elData.z}</span>` : ''}
      </div>
    `;

    const alienObj = {
      el: ship,
      element: elData,
      xPct,
      yPx: startY,
      speed: baseSpeed + (Math.random() * 4 - 2),
      keyNum: idx + 1
    };

    ship.addEventListener('click', () => {
      if (!isPlaying || isPaused || roundLock) return;
      shootAlien(alienObj);
    });

    ui.aliensLayer.appendChild(ship);
    activeAliens.push(alienObj);
  });

  updateHUD();
  if (window.innerWidth > 768) {
    ui.symbolInput?.focus();
  }
}

function drawLaserTo(alienEl, isCorrect) {
  const fieldRect = ui.battlefield.getBoundingClientRect();
  const turretRect = ui.turret.getBoundingClientRect();
  const targetRect = alienEl.getBoundingClientRect();

  const x1 = turretRect.left + turretRect.width / 2 - fieldRect.left;
  const y1 = turretRect.top + turretRect.height / 2 - fieldRect.top;
  const x2 = targetRect.left + targetRect.width / 2 - fieldRect.left;
  const y2 = targetRect.top + targetRect.height / 2 - fieldRect.top;

  const dist = Math.hypot(x2 - x1, y2 - y1);
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  const beam = document.createElement('div');
  beam.className = 'laser-beam';
  beam.style.left = `${x1}px`;
  beam.style.top = `${y1}px`;
  beam.style.width = `${dist}px`;
  beam.style.transform = `rotate(${angle}deg)`;
  beam.style.background = isCorrect ? '#10b981' : '#ef4444';
  beam.style.color = isCorrect ? '#10b981' : '#ef4444';

  ui.laserLayer.appendChild(beam);
  setTimeout(() => beam.remove(), 240);
}

function getMultiplier() {
  if (streak >= 12) return 4;
  if (streak >= 7) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function shootAlien(alienObj) {
  shots++;
  const isCorrect = alienObj.element.symbol === currentTarget.element.symbol;
  sfx.laser();
  drawLaserTo(alienObj.el, isCorrect);

  if (isCorrect) {
    roundLock = true;
    hits++;
    streak++;
    if (streak > maxStreak) maxStreak = streak;

    const mult = getMultiplier();
    const waveBonus = currentWave * 5;
    const pts = (15 + waveBonus) * mult;
    score += pts;

    alienObj.el.classList.add('exploding');
    ui.battlefield.classList.add('flash-hit');
    setTimeout(() => ui.battlefield.classList.remove('flash-hit'), 200);

    if (streak > 0 && streak % 5 === 0) sfx.combo();
    else sfx.success();

    showFeedback(`✅ ¡${alienObj.element.symbol} = ${alienObj.element.name}! +${pts} pts (x${mult})`, true);
    updateHUD();
    setTimeout(() => { if (isPlaying) nextRound(); }, 420);
  } else {
    streak = 0;
    alienObj.el.classList.add('hit-wrong');
    setTimeout(() => alienObj.el.classList.remove('hit-wrong'), 260);
    ui.battlefield.classList.add('flash-miss');
    setTimeout(() => ui.battlefield.classList.remove('flash-miss'), 260);
    sfx.error();

    recordMistake(currentTarget.element, currentTarget.prompt);
    showFeedback(`❌ ¡Cuidado! ${alienObj.element.symbol} es ${alienObj.element.name} (buscabas ${currentTarget.element.name}).`, false);
    // Acelerar ligeramente tras disparo fallido para dar tensión sin quitar vida de golpe
    activeAliens.forEach(a => { a.yPx += 16; });
    updateHUD();
  }
}

function handleInvasion() {
  roundLock = true;
  lives--;
  streak = 0;
  sfx.error();
  recordMistake(currentTarget.element, currentTarget.prompt);

  ui.battlefield.classList.add('flash-miss');
  setTimeout(() => ui.battlefield.classList.remove('flash-miss'), 300);

  showFeedback(
    `💥 ¡Impacto! La respuesta era ${currentTarget.element.symbol} (${currentTarget.element.name}, ${currentTarget.element.mainValence}).`,
    false
  );
  updateHUD();

  if (lives <= 0) {
    setTimeout(() => endGame(), 950);
  } else {
    setTimeout(() => { if (isPlaying) nextRound(); }, 1100);
  }
}

function recordMistake(element, prompt) {
  if (!mistakes.some(m => m.element.symbol === element.symbol)) {
    mistakes.push({ element, prompt });
  }
}

let feedbackTimer = null;
function showFeedback(text, isOk) {
  if (!ui.feedbackBanner) return;
  ui.feedbackBanner.textContent = text;
  ui.feedbackBanner.className = `feedback-banner ${isOk ? 'is-ok' : 'is-bad'}`;
  if (feedbackTimer) clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    ui.feedbackBanner.classList.add('hidden');
  }, 1900);
}

function gameLoop(now) {
  if (!isPlaying) return;
  const dt = Math.min(0.08, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (!isPaused && !roundLock) {
    const maxY = (ui.aliensLayer?.clientHeight || 380) - 92;
    let breached = false;

    for (const a of activeAliens) {
      a.yPx += a.speed * dt;
      a.el.style.top = `${a.yPx}px`;
      if (a.yPx >= maxY) breached = true;
    }

    if (breached) {
      handleInvasion();
    }
  }

  rafId = requestAnimationFrame(gameLoop);
}

function updateHUD() {
  ui.hudScore.textContent = score;
  ui.hudWave.textContent = WAVE_NAMES[currentWave] || `Oleada ${currentWave}`;
  ui.hudCombo.textContent = `${streak} (x${getMultiplier()})`;
  ui.hudLives.textContent = lives > 0 ? '❤️'.repeat(lives) : '💀';
}

async function endGame() {
  isPlaying = false;
  if (rafId) cancelAnimationFrame(rafId);

  ui.gameScreen.classList.add('hidden');
  ui.resultScreen.classList.remove('hidden');

  const acc = shots > 0 ? Math.round((hits / shots) * 100) : 0;
  $('res-score').textContent = score;
  $('res-hits').textContent = hits;
  $('res-acc').textContent = `${acc}%`;
  $('res-streak').textContent = maxStreak;

  $('result-title').textContent = score >= 500
    ? '🏆 ¡Defensa Química Legendaria!'
    : score >= 250
      ? '⚡ ¡Gran dominio de la Tabla Periódica!'
      : '🧪 ¡Sigue entrenando los símbolos!';

  if (score >= 300) sfx.victory();

  // Mostrar repaso de fallos
  const mBox = $('mistakes-box');
  const mList = $('mistakes-list');
  if (mistakes.length > 0 && mBox && mList) {
    mBox.classList.remove('hidden');
    mList.innerHTML = mistakes.map(({ element }) => `
      <div class="mistake-chip">
        <strong>${element.symbol} — ${element.name}</strong> (Z=${element.z})<br>
        <span>${element.family} · G${element.group} P${element.period} · Val: <b>${element.mainValence}</b></span>
      </div>
    `).join('');
  } else if (mBox) {
    mBox.classList.add('hidden');
  }

  // Guardar en StackClass + Medallas
  const statusEl = $('res-save-status');
  if (currentUser) {
    const uid = currentUser.id || currentUser.uid;
    try {
      await saveGameResult(GAME_ID, uid, classId, score, {
        subject_id: 'fyq3',
        metadata: { hits, shots, accuracy: acc, maxStreak, maxWaveReached, mode: selectedMode }
      });

      const unlocked = [];
      const tryMedal = async (id) => {
        const r = await awardMedal(uid, id, 'fyq3');
        if (r?.success && r.medal) unlocked.push(`${r.medal.icon || '🏅'} ${r.medal.name}`);
      };

      await tryMedal('primer_experimento');
      await tryMedal('ei_recluta');
      if (maxStreak >= 10) await tryMedal('ei_francotirador');
      if (score >= 500) await tryMedal('ei_maestro_simbolos');
      if (maxWaveReached >= 4) await tryMedal('ei_oleada_4');
      if (hits >= 10 && mistakes.length === 0) await tryMedal('perfeccionista');

      if (unlocked.length > 0) {
        statusEl.textContent = `✅ Puntuación guardada · Medallas desbloqueadas: ${unlocked.join(', ')}`;
        showToast('¡Medalla conseguida!', unlocked.join(' · '), 'success', 4500);
      } else {
        statusEl.textContent = '✅ Puntuación y XP guardados correctamente en StackClass.';
      }
    } catch (err) {
      console.error('Error guardando resultado Element Invaders:', err);
      statusEl.textContent = '⚠️ No se pudo guardar en la nube (comprueba tu conexión).';
    }
  } else {
    statusEl.textContent = 'ℹ️ Partida en modo prueba (sin sesión iniciada).';
  }
}

initUI();
