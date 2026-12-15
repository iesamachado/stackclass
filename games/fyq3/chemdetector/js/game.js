// ═══════════════════════════════════════════════════════════════════════
//  CHEMDETECTOR — Inspector de Laboratorio Químico IUPAC (FyQ 3º ESO)
// ═══════════════════════════════════════════════════════════════════════

import { requireAuth, incrementDigitalWellbeing } from '../../../../js/common/auth.js';
import { saveGameResult } from '../../../../js/common/db.js';
import { awardMedal } from '../../../../js/common/gamification.js';
import { showToast } from '../../../../js/common/ui.js';
import { formatFormulaHtml } from '../../common/chem_data.js';
import { sfx } from '../../common/sfx.js';

const GAME_ID = 'chemdetector';
const urlParams = new URLSearchParams(window.location.search);
const classId = urlParams.get('classId') || null;

let currentUser = null;
let isGameAllowed = true;

const REASON_LABELS = {
  valid:    '✅ Etiqueta correcta',
  order:    '🔄 Orden invertido',
  simplify: '➗ Sin simplificar',
  valence:  '⚖️ Valencia imposible',
  name:     '🏷️ Nombre IUPAC erróneo'
};

// ── Banco verificado de 45 frascos de laboratorio (IUPAC 2005 · 3º ESO) ─
const FLASK_CASES = [
  // ── 14 VÁLIDOS ──────────────────────────────────────────────────────
  { formula: 'NaCl',  name: 'Cloruro de sodio',             family: 'SAL BINARIA', color: '#38bdf8', status: 'valid', correctFormula: 'NaCl',  correctName: 'Cloruro de sodio', explanation: 'Na⁺ y Cl⁻ se equilibran 1:1, el cloro va a la derecha y el sodio tiene valencia única (+1).' },
  { formula: 'Fe2O3', name: 'Óxido de hierro(III)',         family: 'ÓXIDO',       color: '#f97316', status: 'valid', correctFormula: 'Fe2O3', correctName: 'Óxido de hierro(III)', explanation: '2×(+3) + 3×(−2) = 0. Fórmula simplificada y Stock correcto con número romano (III).' },
  { formula: 'Cu2O',  name: 'Óxido de cobre(I)',            family: 'ÓXIDO',       color: '#fb7185', status: 'valid', correctFormula: 'Cu2O',  correctName: 'Óxido de cobre(I)', explanation: 'El oxígeno es −2, así que cada uno de los 2 cobres actúa con +1: Óxido de cobre(I).' },
  { formula: 'Al2O3', name: 'Trióxido de dialuminio',       family: 'ÓXIDO',       color: '#a78bfa', status: 'valid', correctFormula: 'Al2O3', correctName: 'Trióxido de dialuminio', explanation: 'Al³⁺ y O²⁻ forman Al₂O₃; los prefijos multiplicadores coinciden exactamente.' },
  { formula: 'CaO',   name: 'Óxido de calcio',              family: 'ÓXIDO',       color: '#10b981', status: 'valid', correctFormula: 'CaO',   correctName: 'Óxido de calcio', explanation: 'Ca²⁺ y O²⁻ se simplifican de 2:2 a 1:1 (CaO). El calcio tiene valencia fija (+2).' },
  { formula: 'MgCl2', name: 'Dicloruro de magnesio',        family: 'SAL BINARIA', color: '#14b8a6', status: 'valid', correctFormula: 'MgCl2', correctName: 'Dicloruro de magnesio', explanation: 'Mg²⁺ necesita 2 Cl⁻ → MgCl₂ (dicloruro de magnesio).' },
  { formula: 'SO3',   name: 'Trióxido de azufre',           family: 'ÓXIDO',       color: '#eab308', status: 'valid', correctFormula: 'SO3',   correctName: 'Trióxido de azufre', explanation: 'S actúa con +6 y 3 O con −2 (simplificado 2:6 → 1:3). Nombre sistemático exacto.' },
  { formula: 'CO2',   name: 'Dióxido de carbono',           family: 'ÓXIDO',       color: '#60a5fa', status: 'valid', correctFormula: 'CO2',   correctName: 'Dióxido de carbono', explanation: 'C (+4) y O (−2) simplificado a CO₂. Nombre IUPAC correcto.' },
  { formula: 'NH3',   name: 'Amoniaco',                     family: 'HIDRURO',     color: '#818cf8', status: 'valid', correctFormula: 'NH3',   correctName: 'Amoniaco (trihidruro de nitrógeno)', explanation: 'Amoniaco es el nombre común admitido por la IUPAC para NH₃ (N actúa con −3).' },
  { formula: 'H2S',   name: 'Sulfuro de hidrógeno',         family: 'HIDRÁCIDO',   color: '#facc15', status: 'valid', correctFormula: 'H2S',   correctName: 'Sulfuro de hidrógeno', explanation: 'En hidrácidos del Grupo 16, el H (+1) va a la izquierda y el S (−2) a la derecha.' },
  { formula: 'HCl',   name: 'Cloruro de hidrógeno',         family: 'HIDRÁCIDO',   color: '#34d399', status: 'valid', correctFormula: 'HCl',   correctName: 'Cloruro de hidrógeno', explanation: 'H (+1) y Cl (−1) en orden correcto (Cl es más electronegativo).' },
  { formula: 'CaH2',  name: 'Dihidruro de calcio',          family: 'HIDRURO',     color: '#38bdf8', status: 'valid', correctFormula: 'CaH2',  correctName: 'Dihidruro de calcio', explanation: 'En hidruros metálicos el H actúa con −1 y se coloca a la derecha del metal.' },
  { formula: 'PbO2',  name: 'Óxido de plomo(IV)',           family: 'ÓXIDO',       color: '#94a3b8', status: 'valid', correctFormula: 'PbO2',  correctName: 'Óxido de plomo(IV)', explanation: 'Pb⁴⁺ con dos O²⁻ suma 0 y ya está simplificada (PbO₂, no Pb₂O₄).' },
  { formula: 'FeS',   name: 'Sulfuro de hierro(II)',        family: 'SAL BINARIA', color: '#f59e0b', status: 'valid', correctFormula: 'FeS',   correctName: 'Sulfuro de hierro(II)', explanation: 'Fe²⁺ y S²⁻ se simplifican a FeS. El nombre de Stock indica hierro(II) correctamente.' },

  // ── 8 ORDEN INVERTIDO ───────────────────────────────────────────────
  { formula: 'ClNa',  name: 'Cloruro de sodio',             family: 'SAL BINARIA', color: '#38bdf8', status: 'order', correctFormula: 'NaCl',  correctName: 'Cloruro de sodio', explanation: 'El metal (Na) debe ir a la izquierda y el halógeno más electronegativo (Cl) a la derecha → NaCl.' },
  { formula: 'OMg',   name: 'Óxido de magnesio',            family: 'ÓXIDO',       color: '#10b981', status: 'order', correctFormula: 'MgO',   correctName: 'Óxido de magnesio', explanation: 'En los óxidos el oxígeno siempre se escribe a la derecha → MgO.' },
  { formula: 'O2C',   name: 'Dióxido de carbono',           family: 'ÓXIDO',       color: '#60a5fa', status: 'order', correctFormula: 'CO2',   correctName: 'Dióxido de carbono', explanation: 'El oxígeno es más electronegativo que el carbono y va a la derecha → CO₂.' },
  { formula: 'O3Fe2', name: 'Trióxido de dihierro',         family: 'ÓXIDO',       color: '#f97316', status: 'order', correctFormula: 'Fe2O3', correctName: 'Trióxido de dihierro', explanation: 'El metal (Fe) va primero y el oxígeno a la derecha → Fe₂O₃.' },
  { formula: 'SCa',   name: 'Sulfuro de calcio',            family: 'SAL BINARIA', color: '#eab308', status: 'order', correctFormula: 'CaS',   correctName: 'Sulfuro de calcio', explanation: 'En sales binarias el metal va a la izquierda y el no metal (S) a la derecha → CaS.' },
  { formula: 'BrK',   name: 'Bromuro de potasio',           family: 'SAL BINARIA', color: '#f472b6', status: 'order', correctFormula: 'KBr',   correctName: 'Bromuro de potasio', explanation: 'El potasio (metal alcalino) precede al bromo (halógeno) → KBr.' },
  { formula: 'F2Ca',  name: 'Difluoruro de calcio',         family: 'SAL BINARIA', color: '#22d3ee', status: 'order', correctFormula: 'CaF2',  correctName: 'Difluoruro de calcio', explanation: 'El flúor es el elemento más electronegativo y siempre se coloca a la derecha → CaF₂.' },
  { formula: 'H2Mg',  name: 'Dihidruro de magnesio',        family: 'HIDRURO',     color: '#a3e635', status: 'order', correctFormula: 'MgH2',  correctName: 'Dihidruro de magnesio', explanation: 'En los hidruros metálicos el hidrógeno actúa con −1 y se escribe a la derecha → MgH₂.' },

  // ── 7 SIN SIMPLIFICAR ───────────────────────────────────────────────
  { formula: 'Ca2O2', name: 'Óxido de calcio',              family: 'ÓXIDO',       color: '#10b981', status: 'simplify', correctFormula: 'CaO',  correctName: 'Óxido de calcio', explanation: 'Los subíndices 2 y 2 se dividen entre 2. La fórmula correcta simplificada es CaO.' },
  { formula: 'Fe2S2', name: 'Sulfuro de hierro(II)',        family: 'SAL BINARIA', color: '#f59e0b', status: 'simplify', correctFormula: 'FeS',  correctName: 'Sulfuro de hierro(II)', explanation: 'Fe²⁺ y S²⁻ dan proporción 2:2, que debe simplificarse dividiendo entre 2 → FeS.' },
  { formula: 'Pb2O4', name: 'Óxido de plomo(IV)',           family: 'ÓXIDO',       color: '#94a3b8', status: 'simplify', correctFormula: 'PbO2', correctName: 'Óxido de plomo(IV)', explanation: 'El MCD de 2 y 4 es 2. Al dividir ambos subíndices entre 2 queda PbO₂.' },
  { formula: 'Mg2O2', name: 'Óxido de magnesio',            family: 'ÓXIDO',       color: '#34d399', status: 'simplify', correctFormula: 'MgO',  correctName: 'Óxido de magnesio', explanation: 'Mg²⁺ y O²⁻ siempre se simplifican a 1:1 → MgO.' },
  { formula: 'Cu2O2', name: 'Óxido de cobre(II)',           family: 'ÓXIDO',       color: '#fb7185', status: 'simplify', correctFormula: 'CuO',  correctName: 'Óxido de cobre(II)', explanation: 'Cu²⁺ y O²⁻ se simplifican dividiendo entre 2 → CuO.' },
  { formula: 'Sn2S4', name: 'Disulfuro de estaño',          family: 'SAL BINARIA', color: '#c084fc', status: 'simplify', correctFormula: 'SnS2', correctName: 'Disulfuro de estaño / Sulfuro de estaño(IV)', explanation: 'Sn⁴⁺ y S²⁻ simplifican 2:4 dividiendo entre 2 → SnS₂.' },
  { formula: 'C2O4',  name: 'Dióxido de carbono',           family: 'ÓXIDO',       color: '#60a5fa', status: 'simplify', correctFormula: 'CO2',  correctName: 'Dióxido de carbono', explanation: 'C (+4) y O (−2) se simplifican dividiendo entre 2 → CO₂.' },

  // ── 8 VALENCIA IMPOSIBLE ────────────────────────────────────────────
  { formula: 'NaO',   name: 'Óxido de sodio',               family: 'ÓXIDO',       color: '#ef4444', status: 'valence', correctFormula: 'Na2O',  correctName: 'Óxido de sodio', explanation: 'El sodio es +1 y el oxígeno −2: NaO tendría carga −1. Hacen falta 2 sodios → Na₂O.' },
  { formula: 'CaCl',  name: 'Cloruro de calcio',            family: 'SAL BINARIA', color: '#38bdf8', status: 'valence', correctFormula: 'CaCl2', correctName: 'Cloruro de calcio', explanation: 'El calcio actúa con +2 y el cloro con −1. CaCl no es neutro (+1): debe ser CaCl₂.' },
  { formula: 'AlO',   name: 'Óxido de aluminio',            family: 'ÓXIDO',       color: '#a78bfa', status: 'valence', correctFormula: 'Al2O3', correctName: 'Óxido de aluminio', explanation: 'El aluminio es +3 y el oxígeno −2: AlO suma +1 ≠ 0. La fórmula correcta es Al₂O₃.' },
  { formula: 'MgBr',  name: 'Bromuro de magnesio',          family: 'SAL BINARIA', color: '#fb923c', status: 'valence', correctFormula: 'MgBr2', correctName: 'Bromuro de magnesio', explanation: 'Mg²⁺ requiere 2 iones Br⁻ para neutralizar la carga → MgBr₂.' },
  { formula: 'KCl2',  name: 'Cloruro de potasio',           family: 'SAL BINARIA', color: '#f472b6', status: 'valence', correctFormula: 'KCl',   correctName: 'Cloruro de potasio', explanation: 'El potasio es alcalino y solo tiene valencia +1 (nunca +2). La fórmula correcta es KCl.' },
  { formula: 'AlCl2', name: 'Cloruro de aluminio',          family: 'SAL BINARIA', color: '#818cf8', status: 'valence', correctFormula: 'AlCl3', correctName: 'Cloruro de aluminio', explanation: 'El aluminio tiene valencia fija +3, por lo que necesita 3 cloros (−1) → AlCl₃.' },
  { formula: 'LiO',   name: 'Óxido de litio',               family: 'ÓXIDO',       color: '#f43f5e', status: 'valence', correctFormula: 'Li2O',  correctName: 'Óxido de litio', explanation: 'El litio actúa con +1 y el oxígeno con −2: se necesitan 2 átomos de litio → Li₂O.' },
  { formula: 'ZnF',   name: 'Fluoruro de cinc',             family: 'SAL BINARIA', color: '#2dd4bf', status: 'valence', correctFormula: 'ZnF2',  correctName: 'Fluoruro de cinc', explanation: 'El cinc tiene valencia fija +2 y el flúor −1 → debe ser ZnF₂.' },

  // ── 8 NOMBRE IUPAC ERRÓNEO ──────────────────────────────────────────
  { formula: 'Fe2O3', name: 'Óxido de hierro(II)',          family: 'ÓXIDO',       color: '#f97316', status: 'name', correctFormula: 'Fe2O3', correctName: 'Óxido de hierro(III)', explanation: 'La fórmula Fe₂O₃ es válida, pero el hierro actúa con +3 (no +2): es Óxido de hierro(III).' },
  { formula: 'Cu2O',  name: 'Óxido de cobre(II)',           family: 'ÓXIDO',       color: '#fb7185', status: 'name', correctFormula: 'Cu2O',  correctName: 'Óxido de cobre(I)', explanation: 'En Cu₂O hay 2 cobres para un O²⁻, así que el cobre actúa con +1: Óxido de cobre(I).' },
  { formula: 'SO3',   name: 'Dióxido de azufre',            family: 'ÓXIDO',       color: '#eab308', status: 'name', correctFormula: 'SO3',   correctName: 'Trióxido de azufre', explanation: 'SO₃ lleva 3 oxígenos (tri-), no 2 (di-). El dióxido de azufre sería SO₂.' },
  { formula: 'PbO2',  name: 'Óxido de plomo(II)',           family: 'ÓXIDO',       color: '#94a3b8', status: 'name', correctFormula: 'PbO2',  correctName: 'Óxido de plomo(IV)', explanation: 'Dos oxígenos aportan carga −4, por lo que el plomo actúa con +4: Óxido de plomo(IV).' },
  { formula: 'FeCl3', name: 'Dicloruro de hierro',          family: 'SAL BINARIA', color: '#fbbf24', status: 'name', correctFormula: 'FeCl3', correctName: 'Tricloruro de hierro / Cloruro de hierro(III)', explanation: 'Tiene 3 átomos de cloro, así que el prefijo es tri- (tricloruro de hierro).' },
  { formula: 'Na2O',  name: 'Óxido de sodio(II)',           family: 'ÓXIDO',       color: '#38bdf8', status: 'name', correctFormula: 'Na2O',  correctName: 'Óxido de sodio', explanation: 'El sodio tiene valencia única +1: el 2 es el subíndice, NO su valencia, y no lleva número romano.' },
  { formula: 'CuS',   name: 'Sulfuro de cobre(I)',          family: 'SAL BINARIA', color: '#a855f7', status: 'name', correctFormula: 'CuS',   correctName: 'Sulfuro de cobre(II)', explanation: 'El azufre actúa con −2 en sulfuros, por tanto el cobre en CuS actúa con +2: Sulfuro de cobre(II).' },
  { formula: 'NH3',   name: 'Hidruro de sodio',             family: 'HIDRURO',     color: '#818cf8', status: 'name', correctFormula: 'NH3',   correctName: 'Amoniaco (trihidruro de nitrógeno)', explanation: 'El símbolo N es nitrógeno, no sodio (Na). NH₃ es amoniaco.' }
];

const SHIFT_LENGTH = 15;

// Estado de partida
let mode = 'shift';
let isPlaying = false;
let queue = [];
let currentIdx = 0;
let currentFlask = null;
let score = 0;
let lives = 3;
let streak = 0;
let maxStreak = 0;
let correctCount = 0;
let totalInspected = 0;
let mistakes = [];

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
  document.querySelectorAll('.cd-mode-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.cd-mode-card').forEach(c => c.classList.remove('is-selected'));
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

  const modal = $('manual-modal');
  const openManual = () => modal.classList.remove('hidden');
  const closeManual = () => modal.classList.add('hidden');
  $('btn-manual')?.addEventListener('click', openManual);
  $('btn-manual-start')?.addEventListener('click', openManual);
  $('btn-close-manual')?.addEventListener('click', closeManual);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeManual(); });

  $('btn-start')?.addEventListener('click', startGame);
  $('btn-restart')?.addEventListener('click', () => {
    $('result-screen').classList.add('hidden');
    $('start-screen').classList.remove('hidden');
  });

  $('btn-approve')?.addEventListener('click', () => evaluateDecision('valid'));
  $('btn-quarantine')?.addEventListener('click', () => {
    $('step-verdict').classList.add('hidden');
    $('step-diagnose').classList.remove('hidden');
  });
  $('btn-back-verdict')?.addEventListener('click', () => {
    $('step-diagnose').classList.add('hidden');
    $('step-verdict').classList.remove('hidden');
  });

  document.querySelectorAll('.diag-btn').forEach(btn => {
    btn.addEventListener('click', () => evaluateDecision(btn.dataset.reason));
  });

  $('btn-next-flask')?.addEventListener('click', advanceFlask);
}

function buildBalancedQueue() {
  // Asegurar mezcla equilibrada entre frascos válidos (~35%) y los 4 tipos de defecto (~65%)
  const valids = FLASK_CASES.filter(f => f.status === 'valid').sort(() => Math.random() - 0.5);
  const invalids = FLASK_CASES.filter(f => f.status !== 'valid').sort(() => Math.random() - 0.5);

  if (mode === 'shift') {
    const picked = [...valids.slice(0, 5), ...invalids.slice(0, 10)];
    return picked.sort(() => Math.random() - 0.5);
  }
  return [...FLASK_CASES].sort(() => Math.random() - 0.5);
}

function startGame() {
  if (!isGameAllowed) return;
  score = 0;
  lives = 3;
  streak = 0;
  maxStreak = 0;
  correctCount = 0;
  totalInspected = 0;
  mistakes = [];
  currentIdx = 0;
  isPlaying = true;

  queue = buildBalancedQueue();

  $('start-screen').classList.add('hidden');
  $('result-screen').classList.add('hidden');
  $('game-screen').classList.remove('hidden');

  loadFlask();
}

function loadFlask() {
  if (currentIdx >= queue.length) {
    if (mode === 'shift') {
      endGame();
      return;
    }
    queue = [...FLASK_CASES].sort(() => Math.random() - 0.5);
    currentIdx = 0;
  }

  currentFlask = queue[currentIdx];

  // Re-disparar animación de entrada del frasco
  const bottle = $('reagent-bottle');
  bottle.style.animation = 'none';
  void bottle.offsetWidth;
  bottle.style.animation = '';

  $('bottle-liquid').style.background = currentFlask.color;
  $('flask-lot').textContent = `LOTE #${String(totalInspected + 1).padStart(2, '0')}`;
  $('flask-family').textContent = currentFlask.family;
  $('flask-formula').innerHTML = formatFormulaHtml(currentFlask.formula);
  $('flask-name').textContent = currentFlask.name;

  const stamp = $('stamp-overlay');
  stamp.className = 'stamp-overlay hidden';

  $('step-verdict').classList.remove('hidden');
  $('step-diagnose').classList.add('hidden');
  $('step-feedback').classList.add('hidden');

  updateHUD();
}

function evaluateDecision(chosenStatus) {
  if (!isPlaying || !currentFlask) return;
  sfx.stamp();
  totalInspected++;

  const isExactRight = chosenStatus === currentFlask.status;
  const isPartialQuarantine = chosenStatus !== 'valid' && currentFlask.status !== 'valid' && !isExactRight;

  // Sello visual sobre el frasco
  const stamp = $('stamp-overlay');
  if (chosenStatus === 'valid') {
    stamp.textContent = 'APROBADO';
    stamp.className = 'stamp-overlay stamp-ok';
  } else {
    stamp.textContent = 'CUARENTENA';
    stamp.className = 'stamp-overlay stamp-bad';
  }

  $('step-verdict').classList.add('hidden');
  $('step-diagnose').classList.add('hidden');

  const fbPanel = $('step-feedback');
  const fbTitle = $('fb-title');
  const fbCorr = $('fb-correction');
  const fbExp = $('fb-explain');
  fbPanel.classList.remove('hidden');

  if (isExactRight) {
    correctCount++;
    streak++;
    if (streak > maxStreak) maxStreak = streak;
    const bonus = Math.min(20, Math.floor(streak / 2) * 5);
    const pts = (currentFlask.status === 'valid' ? 25 : 35) + bonus;
    score += pts;

    fbPanel.className = 'cd-feedback-panel is-ok';
    fbTitle.textContent = `✅ ¡Inspección perfecta! (+${pts} pts)`;
    if (streak >= 4) sfx.combo();
    else sfx.success();
  } else {
    streak = 0;
    lives--;
    sfx.error();
    fbPanel.className = 'cd-feedback-panel is-err';

    if (isPartialQuarantine) {
      fbTitle.textContent = `⚠️ Bien en mandar a cuarentena, pero el fallo real era: ${REASON_LABELS[currentFlask.status]}`;
    } else if (chosenStatus === 'valid') {
      fbTitle.textContent = `❌ ¡Fuga detectada! Este frasco tenía defecto: ${REASON_LABELS[currentFlask.status]}`;
    } else {
      fbTitle.textContent = `❌ ¡Falsa alarma! Esta etiqueta era 100% correcta.`;
    }

    mistakes.push({
      flask: currentFlask,
      chosen: chosenStatus
    });
  }

  if (currentFlask.status === 'valid') {
    fbCorr.innerHTML = `✅ Etiqueta válida: <strong>${formatFormulaHtml(currentFlask.correctFormula)}</strong> — ${currentFlask.correctName}`;
  } else {
    fbCorr.innerHTML = `❌ Etiqueta: <s>${formatFormulaHtml(currentFlask.formula)} (${currentFlask.name})</s><br>✅ Correcta: <strong>${formatFormulaHtml(currentFlask.correctFormula)}</strong> — ${currentFlask.correctName}`;
  }

  fbExp.textContent = currentFlask.explanation;

  const isFinished = lives <= 0 || (mode === 'shift' && totalInspected >= SHIFT_LENGTH);
  $('btn-next-flask').textContent = isFinished ? 'Ver Informe Final →' : 'Siguiente frasco →';

  updateHUD();
}

function advanceFlask() {
  if (lives <= 0 || (mode === 'shift' && totalInspected >= SHIFT_LENGTH)) {
    endGame();
    return;
  }
  currentIdx++;
  loadFlask();
}

function updateHUD() {
  $('hud-score').textContent = score;
  $('hud-progress').textContent = mode === 'shift'
    ? `${Math.min(SHIFT_LENGTH, currentIdx + 1)} / ${SHIFT_LENGTH}`
    : `#${totalInspected + 1}`;
  $('hud-streak').textContent = `${streak} 🔥`;
  $('hud-lives').textContent = lives > 0 ? '🛡️'.repeat(lives) : '🚨';
}

async function endGame() {
  isPlaying = false;
  $('game-screen').classList.add('hidden');
  $('result-screen').classList.remove('hidden');

  const perfectShift = mode === 'shift' && totalInspected >= SHIFT_LENGTH && mistakes.length === 0;
  if (perfectShift) {
    score += 100; // Bonus cero fugas
  }

  const acc = totalInspected > 0 ? Math.round((correctCount / totalInspected) * 100) : 0;

  $('res-title').textContent = perfectShift
    ? '🏆 ¡Cero Fugas! Inspección Impecable (+100 bonus)'
    : lives <= 0
      ? '🚨 Turno interrumpido por incidencias'
      : '🕵️ ¡Turno de Inspección Completado!';

  $('res-score').textContent = score;
  $('res-correct').textContent = `${correctCount} / ${totalInspected}`;
  $('res-acc').textContent = `${acc}%`;
  $('res-streak').textContent = maxStreak;

  if (score >= 400 || perfectShift) sfx.victory();

  const mBox = $('res-mistakes');
  const mList = $('res-mistakes-list');
  if (mistakes.length > 0 && mBox && mList) {
    mBox.classList.remove('hidden');
    mList.innerHTML = mistakes.map(({ flask }) => `
      <div class="mistake-row">
        <strong>${formatFormulaHtml(flask.formula)}</strong> (${flask.name}) → <b>${REASON_LABELS[flask.status]}</b><br>
        <span>Correcta: <strong>${formatFormulaHtml(flask.correctFormula)}</strong> (${flask.correctName}). ${flask.explanation}</span>
      </div>
    `).join('');
  } else if (mBox) {
    mBox.classList.add('hidden');
  }

  const statusEl = $('res-save-status');
  if (currentUser) {
    const uid = currentUser.id || currentUser.uid;
    try {
      await saveGameResult(GAME_ID, uid, classId, score, {
        subject_id: 'fyq3',
        metadata: { correctCount, totalInspected, accuracy: acc, maxStreak, perfectShift, mode }
      });

      const unlocked = [];
      const tryMedal = async (id) => {
        const r = await awardMedal(uid, id, 'fyq3');
        if (r?.success && r.medal) unlocked.push(`${r.medal.icon || '🏅'} ${r.medal.name}`);
      };

      await tryMedal('primer_experimento');
      await tryMedal('cd_inspector');
      if (maxStreak >= 8) await tryMedal('cd_ojo_clinico');
      if (perfectShift) {
        await tryMedal('cd_cero_fugas');
        await tryMedal('perfeccionista');
      }
      if (score >= 500) await tryMedal('cd_jefe_seguridad');

      if (unlocked.length > 0) {
        statusEl.textContent = `✅ Puntuación guardada · Medallas desbloqueadas: ${unlocked.join(', ')}`;
        showToast('¡Medalla conseguida!', unlocked.join(' · '), 'success', 4500);
      } else {
        statusEl.textContent = '✅ Puntuación y XP guardados correctamente en StackClass.';
      }
    } catch (err) {
      console.error('Error guardando resultado ChemDetector:', err);
      statusEl.textContent = '⚠️ No se pudo guardar en la nube (comprueba tu conexión).';
    }
  } else {
    statusEl.textContent = 'ℹ️ Partida en modo prueba (sin sesión iniciada).';
  }
}

initUI();
