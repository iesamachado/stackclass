// ═══════════════════════════════════════════════════════════════════════
//  VALENCLASH — Duelo de Cargas y Simplificación de Subíndices (FyQ 3º ESO)
// ═══════════════════════════════════════════════════════════════════════

import { requireAuth, incrementDigitalWellbeing } from '../../../../js/common/auth.js';
import { saveGameResult } from '../../../../js/common/db.js';
import { awardMedal } from '../../../../js/common/gamification.js';
import { showToast } from '../../../../js/common/ui.js';
import { gcd, toRoman, formatFormulaHtml, formatIonHtml, buildBinaryCompound } from '../../common/chem_data.js';
import { sfx } from '../../common/sfx.js';

const GAME_ID = 'valenclash';
const urlParams = new URLSearchParams(window.location.search);
const classId = urlParams.get('classId') || null;

let currentUser = null;
let isGameAllowed = true;

// ── Mazo de Cationes y Aniones (curriculo 3º ESO) ────────────────────
const CATION_POOL = [
  // Nivel 1: valencias fijas +1 y +2
  { id: 'Na1', symbol: 'Na', name: 'Sodio',     charge: 1, multiValence: false, tier: 1 },
  { id: 'K1',  symbol: 'K',  name: 'Potasio',   charge: 1, multiValence: false, tier: 1 },
  { id: 'Li1', symbol: 'Li', name: 'Litio',     charge: 1, multiValence: false, tier: 1 },
  { id: 'Ag1', symbol: 'Ag', name: 'Plata',     charge: 1, multiValence: false, tier: 1 },
  { id: 'Ca2', symbol: 'Ca', name: 'Calcio',    charge: 2, multiValence: false, tier: 1 },
  { id: 'Mg2', symbol: 'Mg', name: 'Magnesio',  charge: 2, multiValence: false, tier: 1 },
  { id: 'Ba2', symbol: 'Ba', name: 'Bario',     charge: 2, multiValence: false, tier: 1 },
  { id: 'Zn2', symbol: 'Zn', name: 'Cinc',      charge: 2, multiValence: false, tier: 1 },
  // Nivel 2: +3 y metales multivalentes habituales
  { id: 'Al3', symbol: 'Al', name: 'Aluminio',  charge: 3, multiValence: false, tier: 2 },
  { id: 'Fe2', symbol: 'Fe', name: 'Hierro',    charge: 2, multiValence: true,  tier: 2 },
  { id: 'Fe3', symbol: 'Fe', name: 'Hierro',    charge: 3, multiValence: true,  tier: 2 },
  { id: 'Cu1', symbol: 'Cu', name: 'Cobre',     charge: 1, multiValence: true,  tier: 2 },
  { id: 'Cu2', symbol: 'Cu', name: 'Cobre',     charge: 2, multiValence: true,  tier: 2 },
  { id: 'Au1', symbol: 'Au', name: 'Oro',       charge: 1, multiValence: true,  tier: 2 },
  { id: 'Au3', symbol: 'Au', name: 'Oro',       charge: 3, multiValence: true,  tier: 2 },
  // Nivel 3: +4 (ideales para simplificación 2:4 → 1:2)
  { id: 'Pb2', symbol: 'Pb', name: 'Plomo',     charge: 2, multiValence: true,  tier: 3 },
  { id: 'Pb4', symbol: 'Pb', name: 'Plomo',     charge: 4, multiValence: true,  tier: 3 },
  { id: 'Sn2', symbol: 'Sn', name: 'Estaño',    charge: 2, multiValence: true,  tier: 3 },
  { id: 'Sn4', symbol: 'Sn', name: 'Estaño',    charge: 4, multiValence: true,  tier: 3 },
  { id: 'Pt4', symbol: 'Pt', name: 'Platino',   charge: 4, multiValence: true,  tier: 3 }
];

const ANION_POOL = [
  { id: 'O2',  symbol: 'O',  name: 'Óxido',    charge: -2, tier: 1 },
  { id: 'Cl1', symbol: 'Cl', name: 'Cloruro',  charge: -1, tier: 1 },
  { id: 'F1',  symbol: 'F',  name: 'Fluoruro', charge: -1, tier: 1 },
  { id: 'Br1', symbol: 'Br', name: 'Bromuro',  charge: -1, tier: 1 },
  { id: 'I1',  symbol: 'I',  name: 'Yoduro',   charge: -1, tier: 1 },
  { id: 'S2',  symbol: 'S',  name: 'Sulfuro',  charge: -2, tier: 1 },
  { id: 'H1',  symbol: 'H',  name: 'Hidruro',  charge: -1, tier: 2 },
  { id: 'N3',  symbol: 'N',  name: 'Nitruro',  charge: -3, tier: 2 },
  { id: 'Se2', symbol: 'Se', name: 'Seleniuro',charge: -2, tier: 3 }
];

const TARGET_SYNTHESIS_STANDARD = 12;

// Estado de partida
let mode = 'standard';
let isPlaying = false;
let score = 0;
let shields = 3;
let streak = 0;
let maxStreak = 0;
let synthCount = 0;
let simplifiedCount = 0;
let unsimplifiedWarnOnce = false;

let cationsHand = [];
let anionsHand = [];
let selectedCatIdx = null;
let selectedAnIdx = null;
let subCat = 1;
let subAn = 1;

let currentMission = null;
let synthesizedLog = []; // [{ formula, prefixName, stockName, simplified, catSymbol, catCharge }]
let multiValenceUsed = {}; // { Fe: Set([2, 3]) }

const $ = (id) => document.getElementById(id);

// ── Auth ─────────────────────────────────────────────────────────────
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

// ── Setup UI ─────────────────────────────────────────────────────────
function initUI() {
  document.querySelectorAll('.vc-mode-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.vc-mode-card').forEach(c => c.classList.remove('is-selected'));
      card.classList.add('is-selected');
      const r = card.querySelector('input');
      if (r) { r.checked = true; mode = r.value; }
    });
  });

  const btnMute = $('btn-mute');
  btnMute.textContent = sfx.muted ? '🔇' : '🔊';
  btnMute.addEventListener('click', () => {
    btnMute.textContent = sfx.toggleMute() ? '🔇' : '🔊';
  });

  const modal = $('help-modal');
  $('btn-help')?.addEventListener('click', () => modal.classList.remove('hidden'));
  $('btn-close-help')?.addEventListener('click', () => modal.classList.add('hidden'));
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

  $('btn-start')?.addEventListener('click', startGame);
  $('btn-restart')?.addEventListener('click', () => {
    $('result-screen').classList.add('hidden');
    $('start-screen').classList.remove('hidden');
  });

  $('cat-minus')?.addEventListener('click', () => { if (subCat > 1) { subCat--; updateChamber(); } });
  $('cat-plus')?.addEventListener('click', () => { if (subCat < 6) { subCat++; updateChamber(); } });
  $('an-minus')?.addEventListener('click', () => { if (subAn > 1) { subAn--; updateChamber(); } });
  $('an-plus')?.addEventListener('click', () => { if (subAn < 6) { subAn++; updateChamber(); } });

  $('btn-synthesize')?.addEventListener('click', attemptSynthesize);
  $('btn-redraw')?.addEventListener('click', () => {
    if (!isPlaying) return;
    dealFullHand();
    showFeedback('🔄 Nuevas cartas repartidas en la mesa.', 'warn');
  });
}

function getCurrentTier() {
  if (synthCount < 3) return 1;
  if (synthCount < 7) return 2;
  return 3;
}

function pickUnique(pool, count, excludeIds = new Set()) {
  const candidates = pool.filter(x => !excludeIds.has(x.id)).sort(() => Math.random() - 0.5);
  return candidates.slice(0, count);
}

function dealFullHand() {
  const tier = getCurrentTier();
  const catPool = CATION_POOL.filter(c => c.tier <= tier);
  const anPool = ANION_POOL.filter(a => a.tier <= tier);

  cationsHand = pickUnique(catPool, 4);
  anionsHand = pickUnique(anPool, 4);

  // Garantizar al menos 1 anión con carga -2 en mano para facilitar simplificaciones
  if (!anionsHand.some(a => a.charge === -2)) {
    const o2 = ANION_POOL.find(a => a.id === 'O2');
    if (o2) anionsHand[0] = o2;
  }

  selectedCatIdx = null;
  selectedAnIdx = null;
  subCat = 1;
  subAn = 1;
  unsimplifiedWarnOnce = false;

  pickMissionFromHand();
  renderHands();
  updateChamber();
}

function pickMissionFromHand() {
  const missions = [];

  // Comprobar si alguna pareja en mano exige simplificación
  const hasSimplifiable = cationsHand.some(c => anionsHand.some(a => gcd(c.charge, a.charge) > 1));
  if (hasSimplifiable) {
    missions.push({
      text: 'Sintetiza un compuesto que exija SIMPLIFICAR subíndices (ej. carga +2 con −2 o +4 con −2).',
      check: (cat, an, comp) => comp.needsSimplification
    });
  }

  // Comprobar si hay algún catión multivalente en mano
  const multiCat = cationsHand.find(c => c.multiValence);
  if (multiCat) {
    missions.push({
      text: `Sintetiza un compuesto usando ${multiCat.name}(${toRoman(multiCat.charge)}) (${multiCat.symbol}${multiCat.charge}+).`,
      check: (cat) => cat.id === multiCat.id
    });
  }

  // Misión por anión específico en mano
  const targetAn = anionsHand[Math.floor(Math.random() * anionsHand.length)];
  if (targetAn) {
    missions.push({
      text: `Forma un ${targetAn.name.toLowerCase()} neutro usando el anión ${targetAn.symbol}.`,
      check: (_cat, an) => an.id === targetAn.id
    });
  }

  // Misión por intercambio no-1:1 (subíndices distintos de 1)
  const hasAsymmetric = cationsHand.some(c => anionsHand.some(a => Math.abs(c.charge) !== Math.abs(a.charge)));
  if (hasAsymmetric) {
    missions.push({
      text: 'Combina dos iones con cargas de distinto valor absoluto (ej. +2 con −1, o +3 con −2).',
      check: (cat, an) => Math.abs(cat.charge) !== Math.abs(an.charge)
    });
  }

  currentMission = missions[Math.floor(Math.random() * missions.length)] || null;
  $('mission-text').textContent = currentMission ? currentMission.text : 'Equilibra cualquier pareja de iones.';
}

function startGame() {
  if (!isGameAllowed) return;
  score = 0;
  shields = 3;
  streak = 0;
  maxStreak = 0;
  synthCount = 0;
  simplifiedCount = 0;
  synthesizedLog = [];
  multiValenceUsed = {};
  isPlaying = true;

  $('start-screen').classList.add('hidden');
  $('result-screen').classList.add('hidden');
  $('game-screen').classList.remove('hidden');
  $('chamber-feedback').classList.add('hidden');

  renderLog();
  dealFullHand();
  updateHUD();
}

function renderHands() {
  const catContainer = $('cations-hand');
  const anContainer = $('anions-hand');

  catContainer.innerHTML = cationsHand.map((c, idx) => `
    <button type="button" class="ion-card ion-card--cat ${selectedCatIdx === idx ? 'is-selected' : ''}" data-cat-idx="${idx}">
      <span class="ion-card-badge">+${c.charge}</span>
      <span class="ion-card-sym">${formatIonHtml(c.symbol, c.charge)}</span>
      <span class="ion-card-name">${c.name}${c.multiValence ? ` (${toRoman(c.charge)})` : ''}</span>
      <span class="ion-card-tag">${c.multiValence ? 'Multivalente' : 'Valencia fija'}</span>
    </button>
  `).join('');

  anContainer.innerHTML = anionsHand.map((a, idx) => `
    <button type="button" class="ion-card ion-card--an ${selectedAnIdx === idx ? 'is-selected' : ''}" data-an-idx="${idx}">
      <span class="ion-card-badge">${a.charge}</span>
      <span class="ion-card-sym">${formatIonHtml(a.symbol, a.charge)}</span>
      <span class="ion-card-name">${a.name}</span>
      <span class="ion-card-tag">Anión</span>
    </button>
  `).join('');

  catContainer.querySelectorAll('[data-cat-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedCatIdx = parseInt(btn.dataset.catIdx, 10);
      subCat = 1;
      unsimplifiedWarnOnce = false;
      renderHands();
      updateChamber();
    });
  });

  anContainer.querySelectorAll('[data-an-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedAnIdx = parseInt(btn.dataset.anIdx, 10);
      subAn = 1;
      unsimplifiedWarnOnce = false;
      renderHands();
      updateChamber();
    });
  });
}

function updateChamber() {
  const cat = selectedCatIdx !== null ? cationsHand[selectedCatIdx] : null;
  const an = selectedAnIdx !== null ? anionsHand[selectedAnIdx] : null;

  $('chosen-cat-ion').innerHTML = cat ? formatIonHtml(cat.symbol, cat.charge) : '?';
  $('chosen-an-ion').innerHTML = an ? formatIonHtml(an.symbol, an.charge) : '?';
  $('cat-sub').textContent = subCat;
  $('an-sub').textContent = subAn;

  const posTotal = cat ? cat.charge * subCat : 0;
  const negTotal = an ? an.charge * subAn : 0;
  $('cat-calc').textContent = cat ? `${subCat} × (+${cat.charge}) = +${posTotal}` : '—';
  $('an-calc').textContent = an ? `${subAn} × (${an.charge}) = ${negTotal}` : '—';

  const meter = $('charge-meter');
  const synthBtn = $('btn-synthesize');

  if (!cat || !an) {
    $('formula-preview').innerHTML = '—';
    meter.className = 'charge-meter';
    meter.textContent = 'Selecciona un catión y un anión';
    synthBtn.disabled = true;
    return;
  }

  const rawFormula = `${cat.symbol}${subCat > 1 ? subCat : ''}${an.symbol}${subAn > 1 ? subAn : ''}`;
  $('formula-preview').innerHTML = formatFormulaHtml(rawFormula);
  synthBtn.disabled = false;

  const net = posTotal + negTotal;
  const divisor = gcd(subCat, subAn);

  if (net === 0 && divisor === 1) {
    meter.className = 'charge-meter is-neutral';
    meter.textContent = `Carga neta: 0 ⚡ ¡LISTO PARA SINTETIZAR!`;
  } else if (net === 0 && divisor > 1) {
    meter.className = 'charge-meter is-unsimplified';
    meter.textContent = `Carga neta: 0 · ⚠️ ¡Ojo! Revisa si los subíndices se pueden simplificar`;
  } else {
    meter.className = 'charge-meter is-unbalanced';
    meter.textContent = `Carga neta: ${net > 0 ? '+' : ''}${net} (debe ser 0)`;
  }
}

function attemptSynthesize() {
  if (!isPlaying || selectedCatIdx === null || selectedAnIdx === null) return;
  const cat = cationsHand[selectedCatIdx];
  const an = anionsHand[selectedAnIdx];

  const posTotal = cat.charge * subCat;
  const negTotal = an.charge * subAn;
  const net = posTotal + negTotal;
  const divisor = gcd(subCat, subAn);

  // Caso 1: Carga desequilibrada
  if (net !== 0) {
    shields--;
    streak = 0;
    sfx.error();
    showFeedback(
      `❌ Carga desequilibrada: ${subCat}×(+${cat.charge}) + ${subAn}×(${an.charge}) = ${net > 0 ? '+' : ''}${net}. Debe sumar 0 (−1 escudo).`,
      'err'
    );
    updateHUD();
    if (shields <= 0) {
      setTimeout(() => endGame(), 950);
    }
    return;
  }

  // Caso 2: Carga 0 pero SIN SIMPLIFICAR (¡error típico de 3º ESO!)
  if (divisor > 1) {
    const rawF = `${cat.symbol}${subCat > 1 ? subCat : ''}${an.symbol}${subAn > 1 ? subAn : ''}`;
    const comp = buildBinaryCompound(cat, an);
    streak = 0;

    if (!unsimplifiedWarnOnce) {
      unsimplifiedWarnOnce = true;
      sfx.warn();
      showFeedback(
        `⚠️ ¡Carga neutra, pero SIN SIMPLIFICAR! ${rawF} tiene divisor común ${divisor}. Divide los subíndices entre ${divisor} → ${comp.formula} y pulsa Sintetizar.`,
        'warn'
      );
    } else {
      shields--;
      sfx.error();
      showFeedback(
        `❌ Sigue sin simplificar (${rawF} → ${comp.formula}). Pierdes 1 escudo. ¡Reduce los subíndices con el botón "−"!`,
        'err'
      );
      if (shields <= 0) {
        updateHUD();
        setTimeout(() => endGame(), 950);
        return;
      }
    }
    updateHUD();
    return;
  }

  // Caso 3: ¡ÉXITO! Compuesto neutro y simplificado
  const comp = buildBinaryCompound(cat, an);
  synthCount++;
  streak++;
  if (streak > maxStreak) maxStreak = streak;
  if (comp.needsSimplification) simplifiedCount++;

  if (cat.multiValence) {
    if (!multiValenceUsed[cat.symbol]) multiValenceUsed[cat.symbol] = new Set();
    multiValenceUsed[cat.symbol].add(cat.charge);
  }

  const missionDone = currentMission ? currentMission.check(cat, an, comp) : false;
  let pts = 30;
  if (comp.needsSimplification) pts += 15;
  if (cat.multiValence) pts += 10;
  if (streak >= 3) pts += Math.min(20, streak * 3);
  if (missionDone) pts *= 2;
  score += pts;

  synthesizedLog.unshift({
    formula: comp.formula,
    prefixName: comp.prefixName,
    stockName: comp.stockName,
    simplified: comp.needsSimplification,
    pts
  });

  if (missionDone) sfx.combo();
  else sfx.success();

  const extras = [];
  if (comp.needsSimplification) extras.push('➗ Simplificado');
  if (missionDone) extras.push('🎯 Misión x2');

  showFeedback(
    `✅ ¡Sintetizado ${comp.formula}! → ${comp.stockName} / ${comp.prefixName} (+${pts} pts${extras.length ? ' · ' + extras.join(' · ') : ''})`,
    'ok'
  );

  renderLog();
  updateHUD();

  if (mode === 'standard' && synthCount >= TARGET_SYNTHESIS_STANDARD) {
    setTimeout(() => endGame(), 750);
    return;
  }

  // Reponer solo las 2 cartas usadas para mantener flujo dinámico
  const tier = getCurrentTier();
  const usedCatIds = new Set(cationsHand.map(c => c.id));
  const usedAnIds = new Set(anionsHand.map(a => a.id));
  const nextCat = pickUnique(CATION_POOL.filter(c => c.tier <= tier), 1, usedCatIds)[0]
    || CATION_POOL[Math.floor(Math.random() * CATION_POOL.length)];
  const nextAn = pickUnique(ANION_POOL.filter(a => a.tier <= tier), 1, usedAnIds)[0]
    || ANION_POOL[Math.floor(Math.random() * ANION_POOL.length)];

  cationsHand[selectedCatIdx] = nextCat;
  anionsHand[selectedAnIdx] = nextAn;

  selectedCatIdx = null;
  selectedAnIdx = null;
  subCat = 1;
  subAn = 1;
  unsimplifiedWarnOnce = false;

  if (missionDone || synthCount % 3 === 0) {
    pickMissionFromHand();
  }
  renderHands();
  updateChamber();
}

function showFeedback(text, kind) {
  const el = $('chamber-feedback');
  if (!el) return;
  el.textContent = text;
  el.className = `chamber-feedback is-${kind}`;
}

function renderLog() {
  $('log-count').textContent = synthesizedLog.length;
  const grid = $('compound-log');
  if (!grid) return;
  if (synthesizedLog.length === 0) {
    grid.innerHTML = `<p class="vc-log-empty">Todavía no has sintetizado ningún compuesto en esta partida.</p>`;
    return;
  }
  grid.innerHTML = synthesizedLog.map(item => `
    <div class="log-pill">
      <strong>${formatFormulaHtml(item.formula)}</strong>
      ${item.simplified ? ' <span title="Simplificado">➗</span>' : ''}<br>
      <span>${item.stockName}</span><br>
      <small style="color:#475569;">${item.prefixName}</small>
    </div>
  `).join('');
}

function updateHUD() {
  $('hud-score').textContent = score;
  $('hud-progress').textContent = mode === 'standard' ? `${synthCount} / ${TARGET_SYNTHESIS_STANDARD}` : `${synthCount}`;
  $('hud-streak').textContent = `${streak} 🔥`;
  $('hud-shields').textContent = shields > 0 ? '🛡️'.repeat(shields) : '💥';
}

async function endGame() {
  isPlaying = false;
  $('game-screen').classList.add('hidden');
  $('result-screen').classList.remove('hidden');

  const completedStandard = mode === 'standard' && synthCount >= TARGET_SYNTHESIS_STANDARD;
  if (completedStandard && shields === 3) {
    score += 100; // Bonus sin perder escudos
  }

  $('res-title').textContent = completedStandard
    ? (shields === 3 ? '🏆 ¡Equilibrio Perfecto! (+100 bonus)' : '⚡ ¡Duelo de Cargas Completado!')
    : '💥 Reactor Sobrecargado — ¡Buen intento!';

  $('res-score').textContent = score;
  $('res-count').textContent = synthCount;
  $('res-simplified').textContent = simplifiedCount;
  $('res-streak').textContent = maxStreak;

  if (score >= 400) sfx.victory();

  $('res-compounds-summary').innerHTML = synthesizedLog.slice(0, 12).map(item => `
    <div class="log-pill">
      <strong>${formatFormulaHtml(item.formula)}</strong> (+${item.pts} pts)<br>
      <span>${item.stockName}</span>
    </div>
  `).join('');

  const hasMultiPair = Object.values(multiValenceUsed).some(set => set.size >= 2);
  const statusEl = $('res-save-status');

  if (currentUser) {
    const uid = currentUser.id || currentUser.uid;
    try {
      await saveGameResult(GAME_ID, uid, classId, score, {
        subject_id: 'fyq3',
        metadata: { synthCount, simplifiedCount, maxStreak, shieldsLeft: shields, mode }
      });

      const unlocked = [];
      const tryMedal = async (id) => {
        const r = await awardMedal(uid, id, 'fyq3');
        if (r?.success && r.medal) unlocked.push(`${r.medal.icon || '🏅'} ${r.medal.name}`);
      };

      await tryMedal('primer_experimento');
      if (synthCount >= 1) await tryMedal('vc_chispazo');
      if (simplifiedCount >= 4) await tryMedal('vc_simplificador');
      if (hasMultiPair) await tryMedal('vc_multivalencia');
      if (score >= 500) await tryMedal('vc_maestro_cargas');
      if (completedStandard && shields === 3) await tryMedal('perfeccionista');

      if (unlocked.length > 0) {
        statusEl.textContent = `✅ Puntuación guardada · Medallas desbloqueadas: ${unlocked.join(', ')}`;
        showToast('¡Medalla conseguida!', unlocked.join(' · '), 'success', 4500);
      } else {
        statusEl.textContent = '✅ Puntuación y XP guardados correctamente en StackClass.';
      }
    } catch (err) {
      console.error('Error guardando resultado ValenClash:', err);
      statusEl.textContent = '⚠️ No se pudo guardar en la nube (comprueba tu conexión).';
    }
  } else {
    statusEl.textContent = 'ℹ️ Partida en modo prueba (sin sesión iniciada).';
  }
}

initUI();
