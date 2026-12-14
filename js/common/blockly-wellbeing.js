// ═══════════════════════════════════════════════════════════════════════
//  STACKCLASS — blockly-wellbeing.js
//  Bienestar Digital específico para los juegos de programación por bloques
//  (PokéCode, CraftCode y BloxCode):
//   - Horario escolar (Lunes a Viernes, 08:00 a 14:30, hora Europe/Madrid):
//     uso ilimitado sin consumir cupo diario de casa.
//   - Horario fuera de clase (L-V antes de 08:00 o desde las 14:30, y fines
//     de semana): máximo 5 ejercicios (niveles) completados al día por juego.
//   - Descanso nocturno (23:00 a 07:00): bloqueo completo (coherente con auth.js).
//   - Docentes / superadmins: sin restricciones.
//   - Persistencia sincronizada: localStorage + Supabase (users.game_progress).
// ═══════════════════════════════════════════════════════════════════════

import { getAppUrl, escapeHtml } from './utils.js';

export const SCHOOL_START_MIN = 8 * 60;          // 08:00
export const SCHOOL_END_MIN   = 14 * 60 + 30;    // 14:30
export const HOME_DAILY_LIMIT = 5;               // Máximo 5 ejercicios/día en casa por juego
export const BLOCKLY_WELLBEING_GAMES = new Set(['pokeblockly', 'craftblockly', 'robloxblockly']);

const WEEKDAY_MAP = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6
};

/**
 * Devuelve la fecha y hora local actual en Europe/Madrid de forma determinista.
 */
export function getMadridTimeInfo(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Madrid',
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }

  const hour = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10) || 0;
  const weekday = WEEKDAY_MAP[map.weekday] ?? 0;
  const dateKey = `${map.year}-${map.month}-${map.day}`;

  return {
    dateKey,
    weekday,
    hour,
    minute,
    minutesOfDay: hour * 60 + minute,
    timeLabel: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  };
}

/**
 * ¿Estamos en horario escolar (Lunes a Viernes, de 08:00 a 14:30)?
 */
export function isSchoolSchedule(date = new Date()) {
  const info = getMadridTimeInfo(date);
  const isWeekday = info.weekday >= 1 && info.weekday <= 5;
  return isWeekday && info.minutesOfDay >= SCHOOL_START_MIN && info.minutesOfDay < SCHOOL_END_MIN;
}

/**
 * ¿Estamos en horario de descanso nocturno (23:00 a 07:00)?
 */
export function isNightRestSchedule(date = new Date()) {
  const info = getMadridTimeInfo(date);
  return info.hour >= 23 || info.hour < 7;
}

/**
 * Normaliza el registro diario de ejercicios completados en casa para hoy.
 */
export function normalizeHomeDaily(raw, dateKey = getMadridTimeInfo().dateKey) {
  if (!raw || typeof raw !== 'object' || raw.date !== dateKey) {
    return { date: dateKey, levels: [] };
  }
  const cleanLevels = Array.isArray(raw.levels)
    ? Array.from(new Set(raw.levels.map(Number).filter(n => Number.isFinite(n) && n > 0))).sort((a, b) => a - b)
    : [];
  return { date: dateKey, levels: cleanLevels };
}

/**
 * Combina el contador diario local con el guardado en la nube (unión de niveles de hoy)
 * para evitar reiniciar el límite cambiando de dispositivo o borrando caché local.
 */
export function mergeHomeDaily(localRaw, cloudRaw, dateKey = getMadridTimeInfo().dateKey) {
  const loc = normalizeHomeDaily(localRaw, dateKey);
  const cld = normalizeHomeDaily(cloudRaw, dateKey);
  const merged = Array.from(new Set([...loc.levels, ...cld.levels])).sort((a, b) => a - b);
  return { date: dateKey, levels: merged };
}

/**
 * Evalúa el estado completo de bienestar digital en el instante dado.
 */
export function evaluateWellbeingStatus(homeDailyRaw, { isTeacherMode = false, now = new Date() } = {}) {
  const time = getMadridTimeInfo(now);
  const daily = normalizeHomeDaily(homeDailyRaw, time.dateKey);
  const used = daily.levels.length;
  const remaining = Math.max(0, HOME_DAILY_LIMIT - used);

  if (isTeacherMode) {
    return {
      mode: 'teacher',
      blocked: false,
      reason: null,
      used,
      limit: HOME_DAILY_LIMIT,
      remaining: HOME_DAILY_LIMIT,
      daily,
      time
    };
  }

  if (isNightRestSchedule(now)) {
    return {
      mode: 'night',
      blocked: true,
      reason: 'night_rest',
      used,
      limit: HOME_DAILY_LIMIT,
      remaining: 0,
      daily,
      time
    };
  }

  if (isSchoolSchedule(now)) {
    return {
      mode: 'school',
      blocked: false,
      reason: null,
      used,
      limit: HOME_DAILY_LIMIT,
      remaining: Infinity,
      daily,
      time
    };
  }

  const blocked = used >= HOME_DAILY_LIMIT;
  return {
    mode: 'home',
    blocked,
    reason: blocked ? 'home_limit' : null,
    used,
    limit: HOME_DAILY_LIMIT,
    remaining,
    daily,
    time
  };
}

/**
 * Registra un ejercicio completado. Solo descuenta del cupo diario si el alumno
 * está jugando fuera del horario escolar (en casa).
 */
export function recordExerciseCompletion(progressObj, levelId, { isTeacherMode = false, now = new Date() } = {}) {
  const time = getMadridTimeInfo(now);
  const daily = normalizeHomeDaily(progressObj?.homeDaily, time.dateKey);
  if (progressObj) progressObj.homeDaily = daily;

  const beforeStatus = evaluateWellbeingStatus(daily, { isTeacherMode, now });
  if (isTeacherMode || beforeStatus.mode === 'school') {
    return { counted: false, justReachedLimit: false, status: beforeStatus };
  }

  const numericId = Number(levelId);
  const alreadyCounted = daily.levels.includes(numericId);
  if (!alreadyCounted && Number.isFinite(numericId) && numericId > 0) {
    daily.levels.push(numericId);
    daily.levels.sort((a, b) => a - b);
  }

  const afterStatus = evaluateWellbeingStatus(daily, { isTeacherMode, now });
  const justReachedLimit = !beforeStatus.blocked && afterStatus.blocked;

  return {
    counted: !alreadyCounted,
    justReachedLimit,
    status: afterStatus
  };
}

// ── Estilos autocontenidos para HUD, Overlay y Modal de Bienestar ───────
function injectWellbeingStyles() {
  if (typeof document === 'undefined' || document.getElementById('blockly-wellbeing-styles')) return;
  const style = document.createElement('style');
  style.id = 'blockly-wellbeing-styles';
  style.textContent = `
    .wb-hud-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      border: 2px solid #000;
      font-weight: 800;
      font-size: 0.78rem;
      box-shadow: 2px 2px 0 #000;
      white-space: nowrap;
      cursor: help;
      transition: transform 0.12s ease, background 0.15s ease;
    }
    .wb-hud-pill--school  { background: #DCFCE7; color: #14532D; }
    .wb-hud-pill--home    { background: #FEF3C7; color: #92400E; }
    .wb-hud-pill--warn    { background: #FFEDD5; color: #9A3412; }
    .wb-hud-pill--locked  { background: #FEE2E2; color: #991B1B; cursor: pointer; }
    .wb-hud-pill--night   { background: #E0E7FF; color: #1E1B4B; cursor: pointer; }
    .wb-hud-pill--teacher { background: #F3E8FF; color: #581C87; }

    .wb-lock-overlay {
      position: absolute;
      inset: 0;
      z-index: 60;
      background: rgba(15, 23, 42, 0.86);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      text-align: center;
    }
    .wb-lock-overlay.is-visible { display: flex; }

    .wb-lock-card {
      background: #FFFDF7;
      color: #0F172A;
      border: 3px solid #000;
      border-radius: 16px;
      box-shadow: 6px 6px 0 #000;
      max-width: 440px;
      width: 100%;
      padding: 24px 22px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .wb-lock-emoji { font-size: 3rem; line-height: 1; }
    .wb-lock-card h3 { margin: 0; font-size: 1.18rem; font-weight: 900; }
    .wb-lock-card p { margin: 0; font-size: 0.9rem; line-height: 1.48; color: #334155; }
    .wb-lock-schedule {
      background: #ECFDF5;
      border: 2px solid #059669;
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 0.82rem;
      font-weight: 800;
      color: #065F46;
      width: 100%;
    }
    .wb-lock-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      margin-top: 8px;
      width: 100%;
    }
    .wb-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 9px 15px;
      border-radius: 10px;
      border: 2.5px solid #000;
      font-weight: 800;
      font-size: 0.86rem;
      box-shadow: 3px 3px 0 #000;
      cursor: pointer;
      text-decoration: none;
      color: #0F172A;
      background: #FFFFFF;
      transition: transform 0.1s ease;
    }
    .wb-btn:hover { transform: translate(-1px, -1px); }
    .wb-btn--primary { background: #22C55E; color: #FFFFFF; }
    .wb-btn--secondary { background: #FACC15; color: #111827; }

    .wb-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9500;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }
    .wb-modal-backdrop.is-open { display: flex; }

    .wb-vic-notice {
      width: 100%;
      background: #FEF3C7;
      border: 2px solid #D97706;
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 0.82rem;
      font-weight: 800;
      color: #92400E;
      text-align: center;
      margin-top: 4px;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Controlador UI de Bienestar Digital listo para enchufar en PokéCode, CraftCode y BloxCode.
 */
export function createBlocklyWellbeingController({
  gameId,
  gameName,
  hudContainerSelector,
  editorContainerId = 'blockly-div',
  runBtnId = 'btn-run',
  stepBtnId = 'btn-step',
  isTeacherMode = false,
  getProgress,
  onSaveAndSync,
  onOpenCollection,
  onShowToast
}) {
  injectWellbeingStyles();

  let pillEl = null;
  let overlayEl = null;
  let modalEl = null;
  let lastMode = null;
  let pollInterval = null;

  function ensureUI() {
    if (typeof document === 'undefined') return;

    // 1. Píldora HUD en la barra superior del juego
    if (!pillEl) {
      const hud = document.querySelector(hudContainerSelector);
      if (hud) {
        pillEl = document.createElement('span');
        pillEl.id = 'hud-wellbeing-pill';
        pillEl.className = 'wb-hud-pill';
        pillEl.addEventListener('click', () => {
          const st = getStatus();
          if (st.blocked) openModal(st);
        });
        hud.insertBefore(pillEl, hud.firstChild);
      }
    }

    // 2. Overlay sobre el editor Blockly cuando está bloqueado
    if (!overlayEl) {
      const editor = document.getElementById(editorContainerId);
      if (editor && editor.parentElement) {
        const parent = editor.parentElement;
        if (getComputedStyle(parent).position === 'static') {
          parent.style.position = 'relative';
        }
        overlayEl = document.createElement('div');
        overlayEl.className = 'wb-lock-overlay';
        overlayEl.id = 'wellbeing-editor-overlay';
        parent.appendChild(overlayEl);
      }
    }

    // 3. Modal de aviso de Bienestar Digital
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.className = 'wb-modal-backdrop';
      modalEl.id = 'modal-wellbeing-lock';
      modalEl.setAttribute('role', 'dialog');
      modalEl.setAttribute('aria-modal', 'true');
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) closeModal();
      });
      document.body.appendChild(modalEl);
    }
  }

  function getStatus(now = new Date()) {
    const prog = typeof getProgress === 'function' ? getProgress() : null;
    const status = evaluateWellbeingStatus(prog?.homeDaily, { isTeacherMode, now });
    if (prog) prog.homeDaily = status.daily;
    return status;
  }

  function buildLockContentHtml(st, isModal = false) {
    const isNight = st.reason === 'night_rest';
    const dashUrl = getAppUrl('dashboard_student.html');

    const emoji = isNight ? '🌙🛌' : '🌿🧘';
    const title = isNight
      ? 'Horario de descanso nocturno (23:00 – 07:00)'
      : `Límite diario en casa alcanzado (${st.used}/${st.limit})`;

    const message = isNight
      ? `Por bienestar digital y salud escolar, <strong>${escapeHtml(gameName)}</strong> permanece en pausa durante la noche.`
      : `Ya has completado tus <strong>${st.limit} ejercicios diarios en casa</strong> en <strong>${escapeHtml(gameName)}</strong>. ¡Excelente trabajo por hoy!`;

    const scheduleBox = isNight
      ? '🏫 Horario de clase sin límite: Lunes a Viernes de 08:00 a 14:30 · 🏠 En casa: hasta 5 ejercicios/día por tanda (07:00–23:00).'
      : '🏫 En clase (Lunes a Viernes, 08:00 a 14:30): tiempo ilimitado · 🏠 En casa: máximo 5 ejercicios al día en cada tanda.';

    return `
      <div class="wb-lock-card">
        <div class="wb-lock-emoji">${emoji}</div>
        <h3>${title}</h3>
        <p>${message}</p>
        <div class="wb-lock-schedule">${scheduleBox}</div>
        <p style="font-size:0.82rem; color:#64748B;">
          Tu progreso está guardado automáticamente. Descansa la vista y vuelve mañana o en tu próxima sesión de clase.
        </p>
        <div class="wb-lock-actions">
          <a href="${escapeHtml(dashUrl)}" class="wb-btn wb-btn--primary">🏠 Volver a Mis Clases</a>
          ${typeof onOpenCollection === 'function' ? `<button type="button" class="wb-btn wb-btn--secondary" data-wb-action="collection">🎒 Ver Colección</button>` : ''}
          ${isModal ? `<button type="button" class="wb-btn" data-wb-action="close">Cerrar aviso</button>` : ''}
        </div>
      </div>
    `;
  }

  function bindCardActions(root) {
    if (!root) return;
    root.querySelector('[data-wb-action="close"]')?.addEventListener('click', closeModal);
    root.querySelector('[data-wb-action="collection"]')?.addEventListener('click', () => {
      closeModal();
      if (typeof onOpenCollection === 'function') onOpenCollection();
    });
  }

  function openModal(st = getStatus()) {
    ensureUI();
    if (!modalEl) return;
    modalEl.innerHTML = buildLockContentHtml(st, true);
    bindCardActions(modalEl);
    modalEl.classList.add('is-open');
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
  }

  function refreshUI({ notifyTransition = false } = {}) {
    ensureUI();
    const st = getStatus();

    // Notificar si el reloj cruzó las 14:30 mientras jugaba en clase
    if (notifyTransition && lastMode === 'school' && st.mode === 'home' && typeof onShowToast === 'function') {
      onShowToast(
        'Modo Bienestar Digital 🏠',
        `Son las ${st.time.timeLabel}: fuera del horario escolar (8:00–14:30) dispones de ${st.remaining} ejercicios hoy en ${gameName}.`,
        'info',
        5500
      );
    } else if (notifyTransition && lastMode === 'home' && st.mode === 'school' && typeof onShowToast === 'function') {
      onShowToast(
        'Horario de Clase activo 🏫',
        'Ya estás en horario escolar (L–V 08:00–14:30). Puedes avanzar sin límite.',
        'success',
        4500
      );
    }
    lastMode = st.mode;

    // Actualizar píldora HUD
    if (pillEl) {
      pillEl.className = 'wb-hud-pill';
      if (st.mode === 'teacher') {
        pillEl.classList.add('wb-hud-pill--teacher');
        pillEl.textContent = '👨‍🏫 Docente · Sin límite';
        pillEl.title = 'Los docentes no tienen restricciones de bienestar digital.';
      } else if (st.mode === 'school') {
        pillEl.classList.add('wb-hud-pill--school');
        pillEl.textContent = '🏫 En clase · Sin límite';
        pillEl.title = 'Horario escolar (L–V 08:00–14:30): ejercicios ilimitados. Fuera de este horario: 5 ejercicios/día.';
      } else if (st.mode === 'night') {
        pillEl.classList.add('wb-hud-pill--night');
        pillEl.textContent = '🌙 Descanso · 23:00–07:00';
        pillEl.title = 'Horario de descanso escolar nocturno.';
      } else if (st.blocked) {
        pillEl.classList.add('wb-hud-pill--locked');
        pillEl.textContent = `🔒 Casa · ${st.used}/${st.limit} hoy`;
        pillEl.title = `Has alcanzado el límite de ${st.limit} ejercicios diarios en casa. Pulsa para ver detalles.`;
      } else {
        pillEl.classList.add(st.remaining <= 1 ? 'wb-hud-pill--warn' : 'wb-hud-pill--home');
        pillEl.textContent = `🏠 Casa · ${st.used}/${st.limit} hoy`;
        pillEl.title = `Modo Casa (fuera de L–V 08:00–14:30): te quedan ${st.remaining} de ${st.limit} ejercicios hoy en ${gameName}.`;
      }
    }

    // Bloquear o habilitar botones de ejecución y overlay
    const runBtn = document.getElementById(runBtnId);
    const stepBtn = document.getElementById(stepBtnId);
    if (st.blocked) {
      if (runBtn) {
        runBtn.disabled = true;
        runBtn.title = 'Bloqueado por Bienestar Digital';
      }
      if (stepBtn) {
        stepBtn.disabled = true;
        stepBtn.title = 'Bloqueado por Bienestar Digital';
      }
      if (overlayEl) {
        overlayEl.innerHTML = buildLockContentHtml(st, false);
        bindCardActions(overlayEl);
        overlayEl.classList.add('is-visible');
      }
    } else {
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.title = '';
      }
      if (stepBtn) {
        stepBtn.disabled = false;
      }
      if (overlayEl) {
        overlayEl.classList.remove('is-visible');
        overlayEl.innerHTML = '';
      }
    }

    return st;
  }

  function start() {
    const st = refreshUI({ notifyTransition: false });
    if (st.blocked) {
      openModal(st);
    }
    if (!pollInterval) {
      pollInterval = setInterval(() => {
        const cur = refreshUI({ notifyTransition: true });
        if (cur.blocked && modalEl && !modalEl.classList.contains('is-open')) {
          openModal(cur);
        }
      }, 30000);
    }
    return st;
  }

  function guardExecution() {
    const st = refreshUI({ notifyTransition: false });
    if (st.blocked) {
      openModal(st);
      return false;
    }
    return true;
  }

  function onLevelWon(levelId) {
    const prog = typeof getProgress === 'function' ? getProgress() : null;
    const res = recordExerciseCompletion(prog, levelId, { isTeacherMode });
    if (typeof onSaveAndSync === 'function') {
      onSaveAndSync();
    }
    refreshUI({ notifyTransition: false });
    return res;
  }

  function getVictoryNoticeHtml(status = getStatus()) {
    if (isTeacherMode || status.mode === 'school') return '';
    if (status.blocked) {
      return `<div class="wb-vic-notice">🌿 ¡Has completado tus ${status.limit} ejercicios diarios en casa en ${escapeHtml(gameName)}! Podrás continuar mañana o en clase (L–V 08:00–14:30).</div>`;
    }
    return `<div class="wb-vic-notice">🏠 Modo Casa (Bienestar Digital): ${status.used}/${status.limit} ejercicios completados hoy · Te quedan ${status.remaining}.</div>`;
  }

  return {
    gameId,
    start,
    refreshUI,
    getStatus,
    guardExecution,
    onLevelWon,
    openModal,
    closeModal,
    getVictoryNoticeHtml
  };
}
