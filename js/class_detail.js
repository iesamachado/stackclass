import { requireAuth, currentUser, currentProfile, classroomToken, refreshClassroomToken, isAdmin } from './common/auth.js';
import { CLASSROOM_TASKS, CLASSROOM_TASKS_BY_SUBJECT, TIC2_CLASSROOM_TASKS, CYR_CLASSROOM_TASKS, OFFLINE_RUBRIC, isGameTask } from './common/tasks.js';
import {
  getClass, updateClass, getClassMembers, getClassAssignments,
  toggleGameInClass, toggleTopicInClass, createAssignment, updateAssignment, deleteAssignment,
  getClassRanking, getClassGameProgress, addStudentsToClass, removeStudentFromClass, getStudentResultsInClass,
  getStudentBestScore, getUserProfile, getLegacyStudentIds,
  listenToExamsByClass, updateExam, deleteExam,
  getClassroomTasks, getOfflineTasksConfig, upsertOfflineTaskConfig, getClassOfflineGrades,
  saveOfflineGradeRubric, getStudentOfflineGrade, deleteStudentTopicResults,
  updateUserProfile
} from './common/db.js';
import { getActiveRubric, parseClassroomRubricCSV, calculateRubricGrade } from './common/rubric.js';
import { createClassroomAssignment, syncClassroomGrades } from './common/classroom.js';
import { renderHeader, showToast, showLoading, hideLoading, renderPodium, renderRankingTable } from './common/ui.js';
import { GAMES, TOPICS, COURSES, $, $$, escapeHtml, formatDate, timeAgo, getUrlParams, copyToClipboard } from './common/utils.js';
import { getGuildsForSubject, getMedalsForSubject, loadGuilds, initGamification, MEDAL_XP, getLeague } from './common/gamification.js';
import {
  getCurriculumCriteria,
  getCurriculumActivities,
  getEffectiveCriteriaMapping,
  hasCustomMapping,
  exportCurriculumMatrixCSV,
  GENERIC_CRITERIA_MAPPING
} from './common/curriculum-matrix.js';
import { supabase } from './common/supabase-config.js';
import {
  calculateGradebook,
  exportGradebookCSV,
  getQualitativeGrade,
  getCriteriaForTask,
  getCriteriaForTest,
  getGameIdForTask,
  getSubjectReviewTests,
  normalizeGameId,
  getStudentNameParts
} from './common/gradebook-calc.js';

let classData = null;
let members   = [];
let activeTab = 'games';
let activeGameFilter = '';
let studentsSortOrder = 'alpha';
let rankingInterval = null;

export function resolveClassSubject(cls) {
  if (!cls) return 'cyr';
  const nameLower = String(cls.name || '').toLowerCase();
  const levelStr = String(cls.level || '').toLowerCase();

  // 1. Si tiene explícitamente Física y Química (o su nombre lo indica)
  if (
    cls.subject_id === 'fyq3' || cls.subjectId === 'fyq3' ||
    nameLower.includes('física') || nameLower.includes('fisica') ||
    nameLower.includes('química') || nameLower.includes('quimica') ||
    /\bfyq\b/i.test(nameLower)
  ) {
    return 'fyq3';
  }

  // 2. Si el nombre o nivel indican claramente ESO (1º ESO, 2º ESO, etc.), es CyR
  if (levelStr.includes('eso') || levelStr === '1' || levelStr === '3' || nameLower.includes('eso') || nameLower.includes('computación') || nameLower.includes('computacion') || nameLower.includes('robótica') || nameLower.includes('robotica')) {
    if (!levelStr.includes('bach') && !nameLower.includes('bach')) {
      return 'cyr';
    }
  }

  // 3. Si el nombre o nivel indican Bachillerato, es TIC2
  if (levelStr.includes('bach') || nameLower.includes('bach') || nameLower.includes('bachillerato') || /\b(tic2|ticii|tic-2)\b/i.test(nameLower)) {
    return 'tic2';
  }

  // 4. Si tiene subject_id o subjectId explícito válido
  if (cls.subject_id === 'tic2' || cls.subjectId === 'tic2') return 'tic2';
  if (cls.subject_id === 'cyr' || cls.subjectId === 'cyr') return 'cyr';

  return 'cyr';
}

// ── Guard ───────────────────────────────────────────────────────
requireAuth({
  allowedRoles: ['teacher'],
  onAuthorized: async (user, profile) => {
    renderHeader(user, profile);
    const { classId } = getUrlParams();
    if (!classId) { window.location.href = 'dashboard_teacher.html'; return; }

    try {
      classData = await getClass(classId);
      const uid = user.id || user.uid;
      const isOwner = classData && ((classData.teacherId || classData.teacher_id) === uid);
      const userIsAdmin = isAdmin(user, profile);

      if (!classData || (!isOwner && !userIsAdmin)) {
        showToast('Acceso denegado', 'No tienes acceso a esta clase.', 'error');
        setTimeout(() => window.location.href = 'dashboard_teacher.html', 2000);
        return;
      }

      initPage(user, profile);
      initGamification().catch(e => console.warn('Gamification init error:', e));
      await loadGamesTab();
      await loadTopicsTab();
    } catch (err) {
      console.error(err);
      showToast('Error', 'No se pudo cargar la clase.', 'error');
    }
  }
});

// ── Inicialización ──────────────────────────────────────────────
function initPage(user, profile) {
  // Cabecera
  $('class-name').textContent = classData.name;
  const pinBtn = $('class-pin');
  if (pinBtn) {
    pinBtn.textContent = `📋 ${classData.pin}`;
    pinBtn.addEventListener('click', async () => {
      await copyToClipboard(classData.pin);
      showToast('PIN copiado', classData.pin, 'success', 2000);
    });
  }
  if (classData.classroomCourseId) {
    $('classroom-link-meta')?.style && ($('classroom-link-meta').style.display = 'flex');
  }

  const classSubj = resolveClassSubject(classData);
  // Auto-saneado: si la clase tenía subject_id erróneo en la base de datos (por ejemplo, 'tic2' en 1º ESO), corregirlo
  if (classData.subject_id !== classSubj) {
    console.info(`[StackClass] Saneando subject_id de clase ${classData.id}: '${classData.subject_id}' -> '${classSubj}'`);
    classData.subject_id = classSubj;
    updateClass(classData.id, { subject_id: classSubj }).catch(err => console.warn('Error auto-saneando clase:', err));
  }

  const course = COURSES[classSubj];
  const subjectBadge = $('class-subject-badge');
  const btnChangeSubject = $('btn-change-subject');
  if (subjectBadge && course) {
    const levelText = classData.level ? (classSubj === 'tic2' && String(classData.level) === '2' ? '2º Bach' : `${classData.level}º ESO`) : course.level;
    subjectBadge.textContent = `${course.icon} ${course.shortName} (${levelText})`;
    subjectBadge.style.background = `${course.color}20`;
    subjectBadge.style.color = course.colorDark || course.color;
    subjectBadge.style.display = 'inline-flex';
    if (btnChangeSubject) btnChangeSubject.style.display = 'inline-flex';
  }

  initChangeSubjectModal();

  const evalBtn = $('btn-eval-class');
  if (evalBtn && classSubj) {
    evalBtn.href = `evaluation.html?subject=${encodeURIComponent(classSubj)}`;
  }

  // Tabs
  $$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      $$('.tab-btn').forEach(b => b.classList.remove('tab-btn--active'));
      btn.classList.add('tab-btn--active');
      $$('.tab-content').forEach(s => s.style.display = 'none');
      const tab = btn.dataset.tab;
      $(`tab-${tab}`).style.display = 'block';
      activeTab = tab;
      localStorage.setItem('classDetailTab', tab);
      
      if (rankingInterval) {
          clearInterval(rankingInterval);
          rankingInterval = null;
      }

      if (tab === 'students')    await loadStudentsTab();
      if (tab === 'assignments') await loadAssignmentsTab();
      if (tab === 'guilds')      await loadGuildsTab();
      if (tab === 'exams')       await loadExamsTab();
      if (tab === 'offline_tasks') await loadOfflineTasksTab();
      if (tab === 'gradebook') await loadGradebookTab();
      if (tab === 'curriculum_matrix') await loadCurriculumMatrixTab();
      if (tab === 'results') {
          await loadResultsTab();
          rankingInterval = setInterval(() => {
              if (activeTab === 'results') renderResults(false);
          }, 10000);
      }
    });
  });

  // Restore active tab (prefer URL param ?tab=... over localStorage)
  const urlParams = getUrlParams();
  const storedTab = urlParams.tab || localStorage.getItem('classDetailTab') || 'games';
  setTimeout(() => {
      const initialBtn = document.querySelector(`.tab-btn[data-tab="${storedTab}"]`);
      if (initialBtn) initialBtn.click();
  }, 100);

  setupModals(user);
}

function initChangeSubjectModal() {
  const modal = $('modal-change-subject');
  const openBtn = $('btn-change-subject');
  const badge = $('class-subject-badge');
  const closeBtn = $('btn-close-change-subject');
  const cancelBtn = $('btn-cancel-change-subject');
  const saveBtn = $('btn-save-change-subject');
  const select = $('select-change-subject');
  if (!modal || !saveBtn || !select) return;

  const openModal = () => {
    const classSubj = resolveClassSubject(classData);
    const level = classData.level || (classSubj === 'tic2' ? '2' : (classSubj === 'fyq3' ? '3' : '1'));
    const combinedVal = `${classSubj}_${level}`;
    if (select.querySelector(`option[value="${combinedVal}"]`)) {
      select.value = combinedVal;
    } else {
      select.value = classSubj === 'tic2' ? 'tic2_2' : (classSubj === 'fyq3' ? 'fyq3_3' : 'cyr_1');
    }
    modal.classList.add('modal-backdrop--visible');
    modal.setAttribute('aria-hidden', 'false');
  };

  const closeModal = () => {
    modal.classList.remove('modal-backdrop--visible');
    modal.setAttribute('aria-hidden', 'true');
  };

  openBtn?.addEventListener('click', openModal);
  badge?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  cancelBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  saveBtn.addEventListener('click', async () => {
    const val = select.value;
    const [newSubj, newLevel] = val.split('_');
    try {
      showLoading('Actualizando materia y curso...');
      await updateClass(classData.id, { subject_id: newSubj, level: newLevel });
      classData.subject_id = newSubj;
      classData.level = newLevel;
      const subjLabel = newSubj === 'tic2'
        ? 'TIC II (2º Bach)'
        : newSubj === 'fyq3'
          ? 'Física y Química (3º ESO)'
          : `Computación y Robótica (${newLevel}º ESO)`;
      showToast('Actualizado', `Clase configurada como ${subjLabel}`, 'success');
      closeModal();
      setTimeout(() => window.location.reload(), 600);
    } catch (err) {
      showToast('Error', err.message, 'error');
    } finally {
      hideLoading();
    }
  });
}

// ══════════════════════════════════════════════════════════════
//  TAB: JUEGOS
// ══════════════════════════════════════════════════════════════

async function loadGamesTab() {
  const list = $('games-toggle-list');
  if (!list) return;

  const enabled = classData.enabledGames || [];
  const classSubject = resolveClassSubject(classData);
  const allGames = Object.values(GAMES);

  const subjectGames = classSubject ? allGames.filter(g => g.subjectId === classSubject) : allGames;
  const otherGames = classSubject ? allGames.filter(g => g.subjectId !== classSubject) : [];

  function renderGameRow(g, badge = null) {
    const isChecked = enabled.includes(g.id);
    return `
      <div class="game-toggle-row" id="game-row-${g.id}">
        <div class="game-toggle-info">
          <span class="game-toggle-icon">${g.icon}</span>
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <strong>${escapeHtml(g.name)}</strong>
              ${badge ? `<span class="badge badge--ghost" style="font-size:0.7rem; padding:2px 6px;">${escapeHtml(badge)}</span>` : ''}
            </div>
            <small>${escapeHtml(g.description || '')}</small>
          </div>
        </div>
        <div class="game-toggle-actions">
          <a class="btn btn-ghost btn--sm" href="${g.gamePath}?classId=${classData.id}" target="_blank">🎮 Probar</a>
          <label class="toggle-switch" title="${isChecked ? 'Desactivar' : 'Activar'}">
            <input type="checkbox" 
                   id="toggle-${g.id}"
                   data-game-id="${g.id}"
                   ${isChecked ? 'checked' : ''}>
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>`;
  }

  let html = subjectGames.length > 0
    ? subjectGames.map(g => renderGameRow(g)).join('')
    : `<p class="empty-state" style="padding:var(--space-4); text-align:center;">Todavía no hay juegos específicos implementados para esta asignatura. Consulta el <a href="roadmap.html?subject=${encodeURIComponent(classSubject)}">Roadmap</a> o habilita juegos de otras asignaturas abajo.</p>`;

  if (otherGames.length > 0) {
    const activeOtherCount = otherGames.filter(g => enabled.includes(g.id)).length;
    html += `
      <details class="more-games-details" style="margin-top:var(--space-4); border:1px solid var(--border); border-radius:var(--radius-md); background:var(--bg-surface); overflow:hidden;">
        <summary style="cursor:pointer; font-weight:600; padding:var(--space-3) var(--space-4); background:var(--bg-body); display:flex; align-items:center; justify-content:space-between; user-select:none;">
          <span style="display:flex; align-items:center; gap:8px;">
            🎮 Más juegos (Otras asignaturas)
            <span class="badge badge--ghost" style="font-size:0.75rem;">${otherGames.length}</span>
          </span>
          <span id="other-games-count-label" style="font-size:var(--text-xs); color:var(--text-muted); font-weight:normal;">
            ${activeOtherCount > 0 ? `(${activeOtherCount} activado${activeOtherCount > 1 ? 's' : ''})` : 'Plegado'} ▾
          </span>
        </summary>
        <div style="padding:var(--space-3); display:flex; flex-direction:column; gap:var(--space-1);">
          <p class="form-hint" style="margin-bottom:var(--space-2); font-size:var(--text-xs);">
            Juegos de otras asignaturas que puedes habilitar para esta clase bajo tu criterio:
          </p>
          ${otherGames.map(g => {
            const course = COURSES?.[g.subjectId];
            const badgeText = course ? course.shortName : (g.subjectId || '').toUpperCase();
            return renderGameRow(g, badgeText);
          }).join('')}
        </div>
      </details>
    `;
  }

  list.innerHTML = html;

  // Eventos toggle
  $$('[data-game-id]').forEach(input => {
    input.addEventListener('change', async () => {
      const gameId = input.dataset.gameId;
      const active = input.checked;
      try {
        await toggleGameInClass(classData.id, gameId, active);
        if (active) {
          classData.enabledGames = [...(classData.enabledGames || []), gameId];
        } else {
          classData.enabledGames = (classData.enabledGames || []).filter(g => g !== gameId);
        }

        // Actualizar contador visual si el juego pertenece a 'otherGames'
        const countLabel = $('other-games-count-label');
        if (countLabel && otherGames.length > 0) {
          const currentActiveOther = otherGames.filter(g => classData.enabledGames.includes(g.id)).length;
          countLabel.textContent = currentActiveOther > 0 ? `(${currentActiveOther} activado${currentActiveOther > 1 ? 's' : ''}) ▾` : 'Plegado ▾';
        }

        showToast(
          active ? `${GAMES[gameId].icon} ${GAMES[gameId].name} activado` : `${GAMES[gameId].name} desactivado`,
          '',
          active ? 'success' : 'info',
          2000
        );
      } catch (err) {
        input.checked = !active; // Revertir
        showToast('Error', err.message, 'error');
      }
    });
  });
}

// ══════════════════════════════════════════════════════════════
//  TAB: TEMARIO Y JUEGOS (sección temas)
// ══════════════════════════════════════════════════════════════

async function loadTopicsTab() {
  const list = $('topics-toggle-list');
  if (!list) return;

  const enabled = classData.enabledTopics || [];
  const classSubject = resolveClassSubject(classData);
  const filteredTopics = Object.values(TOPICS).filter(t => !classSubject || t.subjectId === classSubject);

  if (filteredTopics.length === 0) {
    list.innerHTML = `<p class="empty-state" style="padding:var(--space-4); text-align:center;">No hay bloques temáticos configurados para esta asignatura.</p>`;
    return;
  }

  list.innerHTML = filteredTopics.map(t => `
    <div class="game-toggle-row" id="topic-row-${t.id}">
      <div class="game-toggle-info">
        <span class="game-toggle-icon">${t.icon}</span>
        <div>
          <strong>${escapeHtml(t.name)}</strong>
          <small>${escapeHtml(t.description || '')}</small>
        </div>
      </div>
      <div class="game-toggle-actions" style="display:flex; align-items:center; gap: 15px;">
        <a href="${t.htmlPath}" target="_blank" class="btn btn-ghost btn--sm" style="text-decoration:none; display:flex; align-items:center; gap:5px;" title="Ver contenido del bloque">
          👁️ Ver
        </a>
        <label class="toggle-switch" title="${enabled.includes(t.id) ? 'Ocultar a alumnos' : 'Mostrar a alumnos'}">
          <input type="checkbox" 
                 id="toggle-topic-${t.id}"
                 data-topic-id="${t.id}"
                 ${enabled.includes(t.id) ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
    </div>`).join('');

  // Eventos toggle para temas
  $$('[data-topic-id]').forEach(input => {
    input.addEventListener('change', async () => {
      const topicId = input.dataset.topicId;
      const active = input.checked;
      try {
        await toggleTopicInClass(classData.id, topicId, active);
        if (active) {
          classData.enabledTopics = [...(classData.enabledTopics || []), topicId];
        } else {
          classData.enabledTopics = (classData.enabledTopics || []).filter(t => t !== topicId);
        }
        showToast(
          active ? `${TOPICS[topicId].icon} ${TOPICS[topicId].name} activado` : `${TOPICS[topicId].name} desactivado`,
          '',
          active ? 'success' : 'info',
          2000
        );
      } catch (err) {
        input.checked = !active; // Revertir
        showToast('Error', err.message, 'error');
      }
    });
  });
}

// ══════════════════════════════════════════════════════════════
//  TAB: ALUMNOS
// ══════════════════════════════════════════════════════════════

function getStudentGroupsMapping(classId) {
  let groups = {};
  const mapping = classData?.criteriaMapping || classData?.criteria_mapping;
  if (mapping && typeof mapping === 'object' && mapping.__student_groups && typeof mapping.__student_groups === 'object') {
    groups = { ...mapping.__student_groups };
  }
  try {
    const raw = localStorage.getItem(`stackclass_student_groups_${classId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        groups = { ...parsed, ...groups };
      }
    }
  } catch (_) {}
  return groups;
}

function getStudentNameOverridesMapping(classId) {
  let overrides = {};
  const mapping = classData?.criteriaMapping || classData?.criteria_mapping;
  if (mapping && typeof mapping === 'object' && mapping.__student_name_overrides && typeof mapping.__student_name_overrides === 'object') {
    overrides = { ...mapping.__student_name_overrides };
  }
  try {
    const raw = localStorage.getItem(`stackclass_student_names_${classId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        overrides = { ...parsed, ...overrides };
      }
    }
  } catch (_) {}
  return overrides;
}

function decorateMembersWithClassData(membersList, classId) {
  if (!Array.isArray(membersList) || !classId) return membersList;
  const groups = getStudentGroupsMapping(classId);
  const nameOverrides = getStudentNameOverridesMapping(classId);

  membersList.forEach(m => {
    const sid = m.uid || m.id || m.student_id;
    if (sid) {
      if (groups[sid]) {
        m.group = groups[sid];
        m.studentGroup = groups[sid];
      }
      if (nameOverrides[sid]) {
        const { firstName, lastName } = nameOverrides[sid];
        if (firstName) m.firstName = firstName;
        if (lastName) m.lastName = lastName;
        if (firstName && lastName) {
          const fullName = `${lastName}, ${firstName}`;
          m.displayName = fullName;
          m.display_name = fullName;
          m.displayNameAnonymized = fullName;
        }
      }
    }
  });
  return membersList;
}

async function loadStudentsTab() {
  const list = $('students-list');
  const noMsg = $('no-students');
  if (!list) return;

  try {
    members = await getClassMembers(classData.id);
    decorateMembersWithClassData(members, classData.id);

    if (members.length === 0) {
      list.innerHTML = '';
      noMsg.style.display = 'block';
      return;
    }

    noMsg.style.display = 'none';
    
    if (studentsSortOrder === 'xp') {
      members.sort((a, b) => (b.puntosTotal || 0) - (a.puntosTotal || 0));
    } else {
      members.sort((a, b) => {
        const partsA = getStudentNameParts(a);
        const partsB = getStudentNameParts(b);
        const ln = (partsA.lastName || '').localeCompare(partsB.lastName || '', 'es', { numeric: true, sensitivity: 'base' });
        if (ln !== 0) return ln;
        return (partsA.firstName || '').localeCompare(partsB.firstName || '', 'es', { numeric: true, sensitivity: 'base' });
      });
    }

    list.innerHTML = `
      <div class="students-list-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-3);">
        <span style="font-weight:bold;">${members.length} alumno${members.length !== 1 ? 's' : ''}</span>
        <div>
          <label style="font-size:0.85rem; color:var(--text-muted); margin-right:8px;" for="students-sort-select">Ordenar por:</label>
          <select id="students-sort-select" class="form-control form-control--sm" style="display:inline-block; width:auto;">
            <option value="alpha" ${studentsSortOrder === 'alpha' ? 'selected' : ''}>Alfabético</option>
            <option value="xp" ${studentsSortOrder === 'xp' ? 'selected' : ''}>XP Total</option>
          </select>
        </div>
      </div>
      <div class="students-list-body">
        ${members.map(m => renderStudentRow(m)).join('')}
      </div>`;
      
    document.getElementById('students-sort-select').addEventListener('change', async (e) => {
        studentsSortOrder = e.target.value;
        await loadStudentsTab();
    });

    if (typeof renderGamificationPodium === 'function') {
      renderGamificationPodium();
    }

    // Eventos de eliminación
    list.querySelectorAll('[data-action="remove-student"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const studentId = btn.dataset.studentId;
        const studentName = btn.dataset.studentName || 'este alumno';
        if (!confirm(`¿Eliminar a ${studentName} de la clase?`)) return;

        try {
          showLoading('Eliminando alumno...');
          await removeStudentFromClass(classData.id, studentId);
          showToast('Alumno eliminado', `${studentName} ya no pertenece a la clase.`, 'info');
          await loadStudentsTab();
        } catch (err) {
          showToast('Error', err.message, 'error');
        } finally {
          hideLoading();
        }
      });
    });

    // Eventos de edición de nombre
    list.querySelectorAll('[data-action="edit-student-name"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const studentId = btn.dataset.studentId;
        const currentName = btn.dataset.studentName || '';
        openEditStudentModal(studentId, currentName);
      });
    });

    // Eventos de historial
    list.querySelectorAll('[data-action="view-history"]').forEach(btn => {
      btn.addEventListener('click', () => {
        showStudentHistory(btn.dataset.studentId, btn.dataset.studentName || 'Alumno');
      });
    });
  } catch (err) {
    showToast('Error', err.message, 'error');
  }
}

function renderStudentRow(m) {
  const sid = m.uid || m.id || m.student_id;
  const displayName = m.displayNameAnonymized || m.displayName || m.display_name_anon || m.display_name || m.name || (m.email ? m.email.split('@')[0] : 'Alumno');
  const identifier = sid || m.email;

  if (m.pending) {
    return `<div class="student-row student-row--pending" style="display:flex; align-items:center; justify-content:space-between; gap:var(--space-3); padding:var(--space-3); border-bottom:1px solid var(--border);">
      <div style="display:flex; align-items:center; gap:var(--space-3);">
        <div class="student-row-avatar student-row-avatar--pending">⏳</div>
        <div class="student-row-info">
          <strong>${escapeHtml(m.name || m.email)}</strong>
          <small style="display:block; color:var(--text-muted);">${escapeHtml(m.email)} — <em>Pendiente de registro</em></small>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:var(--space-2);">
        <span class="badge badge--warning">Pendiente</span>
        <button class="btn btn-ghost btn--sm" data-action="remove-student" data-student-id="${escapeHtml(identifier)}" data-student-name="${escapeHtml(m.email)}" title="Eliminar de la clase" style="color:var(--error); padding:4px 8px;">
          🗑️
        </button>
      </div>
    </div>`;
  }

  const pts = m.puntosTotal ?? m.xp ?? 0;
  const gremioVal = m.gremio || m.guild_id;
  const classGuilds = getGuildsForSubject(classData?.subject_id);
  const foundGuild = gremioVal ? classGuilds.find(g => g.id === gremioVal || g.name === gremioVal) : null;
  const guildName = foundGuild ? `${foundGuild.icon || '🛡️'} ${foundGuild.name}` : (gremioVal ? `🛡️ ${gremioVal}` : '');
  const gremioInfo = guildName ? `<span class="badge" style="background:${foundGuild?.color ? foundGuild.color + '1a' : '#eee'}; color:${foundGuild?.color || '#333'}; border:1px solid ${foundGuild?.color ? foundGuild.color + '40' : '#ccc'}; font-weight:600;">${escapeHtml(guildName)}</span>` : '';
  const xpBadge = `<span class="badge badge--warning">⭐ ${pts} XP</span>`;
  const photo = m.photoURL || m.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${sid}`;

  return `<div class="student-row" style="display:flex; align-items:center; justify-content:space-between; gap:var(--space-3); padding:var(--space-3); border-bottom:1px solid var(--border);">
    <div style="display:flex; align-items:center; gap:var(--space-3);">
      <img class="student-row-avatar"
           src="${escapeHtml(photo)}"
           alt="${escapeHtml(displayName)}"
           onerror="this.src='https://api.dicebear.com/7.x/bottts/svg?seed=${sid}'">
      <div class="student-row-info">
        <strong>${escapeHtml(displayName)}</strong>
        <small style="display:block; color:var(--text-muted);">${escapeHtml(m.email || '')}</small>
        <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; align-items:center;">
          ${m.group ? `<span class="badge badge--muted" style="font-weight:700; background:rgba(99,102,241,0.1); color:var(--primary); font-size:0.75rem; padding:2px 6px;">Grupo ${escapeHtml(m.group)}</span>` : ''}
          ${gremioInfo}${xpBadge}
        </div>
      </div>
    </div>
    <div style="display:flex; align-items:center; gap:var(--space-2);">
      <span class="badge ${m.source === 'classroom' ? 'badge--accent' : 'badge--muted'}">
        ${m.source === 'classroom' ? 'Classroom' : 'Directo / PIN'}
      </span>
      <button class="btn btn-ghost btn--sm" data-action="edit-student-name" data-student-id="${escapeHtml(sid)}" data-student-name="${escapeHtml(displayName)}" title="Editar datos del alumno (nombre, apellidos y grupo)" style="padding:4px 8px;">
        ✏️
      </button>
      <button class="btn btn-ghost btn--sm" onclick="window._showMedallas('${escapeHtml(sid)}')" title="Ver medallas" style="padding:4px 8px;">
        🏅
      </button>
      <button class="btn btn-ghost btn--sm" data-action="view-history" data-student-id="${escapeHtml(sid)}" data-student-name="${escapeHtml(displayName)}" title="Ver historial de partidas" style="padding:4px 8px;">
        📊
      </button>
      <button class="btn btn-ghost btn--sm" data-action="remove-student" data-student-id="${escapeHtml(identifier)}" data-student-name="${escapeHtml(displayName)}" title="Eliminar de la clase" style="color:var(--error); padding:4px 8px;">
        🗑️
      </button>
    </div>
  </div>`;
}

let editStudentListenersAttached = false;
function openEditStudentModal(studentId, currentName) {
  if (!studentId) return;
  const modal = $('modal-edit-student');
  if (!modal) return;

  const mem = (members || []).find(m => (m.uid || m.id || m.student_id) === studentId);
  const parts = mem ? getStudentNameParts(mem) : getStudentNameParts({ displayName: currentName });
  const groupsMapping = getStudentGroupsMapping(classData?.id);
  const studentGroup = mem?.group || mem?.studentGroup || groupsMapping[studentId] || '';

  $('edit-student-id').value = studentId;
  const firstNameInput = $('edit-student-first-name');
  const lastNameInput = $('edit-student-last-name');
  const groupInput = $('edit-student-group');

  if (firstNameInput) firstNameInput.value = parts.firstName || '';
  if (lastNameInput) lastNameInput.value = parts.lastName || '';
  if (groupInput) groupInput.value = (studentGroup || '').toUpperCase();

  modal.classList.add('modal-backdrop--visible');
  if (firstNameInput) {
    firstNameInput.focus();
    firstNameInput.select();
  }

  if (!editStudentListenersAttached) {
    editStudentListenersAttached = true;
    const closeModal = () => modal.classList.remove('modal-backdrop--visible');
    $('btn-close-edit-student')?.addEventListener('click', closeModal);
    $('btn-cancel-edit-student')?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    $('form-edit-student')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sid = $('edit-student-id')?.value;
      const firstName = $('edit-student-first-name')?.value?.trim();
      const lastName = $('edit-student-last-name')?.value?.trim();
      const rawGroup = $('edit-student-group')?.value?.trim() || '';
      const group = rawGroup.toUpperCase();

      if (!sid || !firstName || !lastName) {
        showToast('Error', 'El nombre y los apellidos son obligatorios.', 'error');
        return;
      }

      const fullName = `${lastName}, ${firstName}`;

      try {
        showLoading('Actualizando datos del alumno...');
        await updateUserProfile(sid, { display_name: fullName, display_name_anon: fullName });

        // Actualizar mapeo en memoria de la clase
        if (!classData.criteriaMapping || typeof classData.criteriaMapping !== 'object') {
          classData.criteriaMapping = {};
        }
        if (!classData.criteriaMapping.__student_groups) {
          classData.criteriaMapping.__student_groups = {};
        }
        if (!classData.criteriaMapping.__student_name_overrides) {
          classData.criteriaMapping.__student_name_overrides = {};
        }

        if (group) {
          classData.criteriaMapping.__student_groups[sid] = group;
        } else {
          delete classData.criteriaMapping.__student_groups[sid];
        }

        classData.criteriaMapping.__student_name_overrides[sid] = { firstName, lastName };

        // Persistir en Supabase via updateClass
        await updateClass(classData.id, { criteriaMapping: classData.criteriaMapping });

        // Persistir en localStorage como backup/cache
        try {
          localStorage.setItem(`stackclass_student_groups_${classData.id}`, JSON.stringify(classData.criteriaMapping.__student_groups));
          localStorage.setItem(`stackclass_student_names_${classData.id}`, JSON.stringify(classData.criteriaMapping.__student_name_overrides));
        } catch (_) {}

        // Actualizar en el array members local
        const mem = members.find(m => (m.uid || m.id || m.student_id) === sid);
        if (mem) {
          mem.firstName = firstName;
          mem.lastName = lastName;
          mem.group = group || null;
          mem.studentGroup = group || null;
          mem.displayName = fullName;
          mem.display_name = fullName;
          mem.displayNameAnonymized = fullName;
        }

        // Actualizar en gradebookData si está cargado
        if (gradebookData?.studentRows) {
          const sr = gradebookData.studentRows.find(s => s.studentId === sid);
          if (sr) {
            sr.displayName = fullName;
            sr.group = group || null;
            sr.nameParts = { firstName, lastName, fullName };
          }
        }

        closeModal();
        showToast('Alumno actualizado', `Datos guardados: "${fullName}"${group ? ` (Grupo ${group})` : ''}.`, 'success');
        await loadStudentsTab();
        if (activeTab === 'gradebook') {
          renderGradebookTable();
        }
      } catch (err) {
        showToast('Error', err.message || 'No se pudieron actualizar los datos del alumno.', 'error');
      } finally {
        hideLoading();
      }
    });
  }
}

async function showStudentHistory(studentId, studentName) {
  if (!studentId || studentId === 'undefined') {
    showToast('Error', 'ID de alumno no disponible.', 'error');
    return;
  }
  const GAME_NAMES = Object.fromEntries(Object.values(GAMES).map(g => [g.id, `${g.icon} ${g.name}`]));

  let modal = document.getElementById('modal-student-history');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-student-history';
    modal.className = 'modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="modal-box" style="max-width:850px; width:95%;">
        <div class="modal-header">
          <h3 id="history-modal-title"></h3>
          <button class="modal-close" id="close-history-modal" aria-label="Cerrar">✕</button>
        </div>
        <div class="modal-body" style="padding:0; max-height: 70vh; overflow-y: auto;">
          <div id="history-modal-body" style="overflow-x:auto;"></div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById('close-history-modal').addEventListener('click', () => modal.classList.remove('modal-backdrop--visible'));
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('modal-backdrop--visible'); });
  }

  document.getElementById('history-modal-title').textContent = `📊 Actividad de ${studentName}`;
  document.getElementById('history-modal-body').innerHTML = '<div style="padding:32px; text-align:center;"><div class="spinner"></div> Calculando XP y cargando historial...</div>';
  modal.classList.add('modal-backdrop--visible');

  let timeline = [];
  let currentProfileXP = 0;
  try {
    const { computeGameXP } = await import('./common/gamification.js');
    
    let studentIds = [studentId];
    try {
      const leg = await getLegacyStudentIds(studentId);
      if (leg && leg.length > 0) studentIds.push(...leg);
    } catch (_) {}

    // 1. Juegos (globales para calcular XP correcta, pero luego marcamos si es de la clase)
    const { data: gamesData } = await supabase.from('game_results').select('*')
      .in('student_id', studentIds).eq('forced_fail', false).order('created_at', { ascending: true });
    const games = (gamesData || []).map(r => ({
      id: r.id,
      ...r,
      studentId: r.student_id,
      gameId: r.game_id,
      classId: r.class_id,
      createdAt: r.created_at
    }));
    
    const userGamesCount = {};
    const userMaxScores = {};
    const userTotalXP = {};
    games.forEach(r => {
      const gid = r.gameId;
      if (!userGamesCount[gid]) {
        userGamesCount[gid] = 0;
        userMaxScores[gid] = 0;
        userTotalXP[gid] = 0;
      }
      userGamesCount[gid]++;
      const nPartidas = userGamesCount[gid];
      
      const previousMaxScore = nPartidas > 1 ? userMaxScores[gid] : 0;
      
      let xp = computeGameXP(gid, r.score, nPartidas, previousMaxScore);
      
      if (userTotalXP[gid] + xp > 750) {
         xp = Math.max(0, 750 - userTotalXP[gid]);
      }
      userTotalXP[gid] += xp;
      
      if (r.score > userMaxScores[gid]) {
        userMaxScores[gid] = r.score;
      }
      
      timeline.push({
        type: 'game',
        gameId: gid,
        classId: r.classId,
        title: GAME_NAMES[gid] || gid,
        scoreInfo: `Puntos: ${r.score}`,
        metadata: r.metadata,
        xp: xp,
        timestamp: r.createdAt ? new Date(r.createdAt) : new Date(0)
      });
    });

    // 2. Tests de Repaso
    const { data: testsData } = await supabase.from('topic_test_results').select('*')
      .in('student_id', studentIds).order('created_at', { ascending: true });
    const tests = (testsData || []).map(r => ({
      ...r,
      uid: r.student_id,
      topicId: r.topic_id,
      createdAt: r.created_at
    }));
    
    const userTestsState = {};
    tests.forEach(r => {
      const topicId = r.topicId;
      const score = r.score;
      if (!userTestsState[topicId]) userTestsState[topicId] = { passed: false, outstanding: false, count: 0 };
      const state = userTestsState[topicId];
      let xp = 0;
      if (score < 3) {
         xp = 0;
      } else {
        if (state.count === 0) {
           xp = 5;
           if (score >= 5) xp += 5;
           if (score > 9) xp += 5;
        } else {
           xp = 2;
           if (score >= 5) xp += state.passed ? 1 : 5;
           if (score > 9) xp += state.outstanding ? 1 : 5;
        }
      }
      if (score >= 5) state.passed = true;
      if (score > 9) state.outstanding = true;
      state.count++;
      
      timeline.push({
        type: 'test',
        classId: null, // Global
        title: `📝 Test Repaso (${topicId})`,
        scoreInfo: `Nota: ${score}/10`,
        metadata: null,
        xp: xp,
        timestamp: r.createdAt ? new Date(r.createdAt) : new Date(0)
      });
    });
    
    // 3. Exámenes
    const { data: examsData } = await supabase.from('exam_results').select('*')
      .in('student_id', studentIds).order('created_at', { ascending: true });
    (examsData || []).forEach(r => {
      const nota = r.score;
      if (nota === null || nota === undefined) return;
      let xp = 5 + (nota >= 5 ? 5 : 0) + (nota > 9 ? 5 : 0);
      
      timeline.push({
        type: 'exam',
        classId: r.class_id || null,
        title: `📄 Examen`,
        scoreInfo: `Nota: ${Number(nota).toFixed(2)}/10`,
        metadata: null,
        xp: xp,
        timestamp: r.created_at ? new Date(r.created_at) : new Date(0)
      });
    });
    
    // 4. Tareas Offline
    const { data: offlineData } = await supabase.from('offline_grades').select('*')
      .in('student_id', studentIds).order('updated_at', { ascending: true });
    const classSubject = resolveClassSubject(classData);
    const subjectCatalog = CLASSROOM_TASKS_BY_SUBJECT[classSubject] || [];
    (offlineData || []).forEach(r => {
      if (r.score === null || r.score === undefined) return;
      const taskObj = (currentClassroomTasks || []).find(t => String(t.id || t.taskId) === String(r.task_id)) || subjectCatalog.find(t => String(t.id || t.taskId) === String(r.task_id)) || CLASSROOM_TASKS.find(t => String(t.id || t.taskId) === String(r.task_id));
      if (taskObj && isGameTask(taskObj)) return;
      const taskName = taskObj ? taskObj.title : (r.task_id ? `Tarea ${r.task_id}` : 'Tarea');
      const xp = Math.round(Number(r.score) * 15);
      
      timeline.push({
        type: 'offline',
        classId: r.class_id,
        title: `📁 Tarea: ${taskName}`,
        scoreInfo: `Nota: ${r.score}/10`,
        metadata: null,
        xp: xp,
        timestamp: r.updated_at ? new Date(r.updated_at) : (r.created_at ? new Date(r.created_at) : new Date(0))
      });
    });

    // 5. Medallas Obtenidas
    const { data: userData } = await supabase.from('users').select('*').eq('id', studentId).maybeSingle();
    const userLogros = userData?.logros || userData?.medals || [];
    const subjectMedals = getMedalsForSubject(classData?.subject_id) || [];
    
    userLogros.forEach(medal => {
        const medalId = typeof medal === 'string' ? medal : (medal.id || medal.medal_id);
        const meta = (typeof medal === 'object' && medal.name) ? medal : subjectMedals.find(m => m.id === medalId);
        if (!meta && subjectMedals.length > 0) return; // Omitir medallas de otras asignaturas
        const extraXP = medal.xp_value || MEDAL_XP[medalId] || meta?.xp_value || meta?.xp || 0;
        timeline.push({
            type: 'medal',
            title: `🏅 Medalla: ${meta?.icon || '🏅'} ${meta?.name || medalId}`,
            scoreInfo: meta?.desc || medal.desc || '',
            metadata: null,
            xp: extraXP,
            timestamp: medal.fecha ? new Date(medal.fecha) : new Date(0)
        });
    });

    // 6. Saldo base histórico (si el usuario tenía puntos consolidados de Firebase previos)
    currentProfileXP = Number(userData?.xp ?? userData?.puntosTotal ?? 0);
    const activitiesSum = timeline.reduce((acc, r) => acc + (r.xp || 0), 0);
    const baseDiff = currentProfileXP - activitiesSum;
    if (baseDiff > 0) {
      timeline.push({
        type: 'base',
        classId: classData.id,
        title: '📥 Saldo Inicial (Histórico Firebase / Evaluación previa)',
        scoreInfo: 'Puntos consolidados de evaluaciones anteriores',
        metadata: null,
        xp: baseDiff,
        timestamp: userData?.created_at ? new Date(userData.created_at) : new Date(1725148800000)
      });
    }

    timeline.sort((a, b) => b.timestamp - a.timestamp);

  } catch(e) {
    console.error('Error cargando historial:', e);
    document.getElementById('history-modal-body').innerHTML = `<div style="padding:24px; text-align:center; color:var(--error);">⚠️ Error al cargar: ${escapeHtml(e.message)}</div>`;
    return;
  }

  const totalCalculatedXP = timeline.reduce((acc, r) => acc + (r.xp || 0), 0);

  const rows = timeline.length === 0
    ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:16px;">Sin actividad registrada.</td></tr>'
    : timeline.map(r => {
        let dateStr = '—';
        if (r.timestamp.getTime() > 0) {
          dateStr = r.timestamp.toLocaleDateString('es-ES', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
        } else if (r.type === 'medal') {
          dateStr = '<span style="font-size:0.75rem; color:var(--text-muted); background:var(--surface-3); padding:2px 6px; border-radius:4px;">Logro obtenido</span>';
        }
        
        let detail = r.scoreInfo;
        if (r.type === 'game' && r.metadata) {
          const wpm = r.metadata.wpm ?? '—';
          const acc = r.metadata.accuracy != null ? r.metadata.accuracy + '%' : '—';
          if (wpm !== '—') {
            detail += ` <small style="color:var(--text-muted)">(${wpm} PPM / ${acc})</small>`;
          } else if (r.metadata.levelsCompleted !== undefined) {
            const lvlNum = r.metadata.highestLevel || r.metadata.currentLevel || r.metadata.levelsCompleted;
            const dexNum = r.metadata.pokedexCount ?? r.metadata.levelsCompleted;
            const unitLabel = r.gameId === 'craftblockly'
              ? 'ítems'
              : r.gameId === 'robloxblockly'
                ? 'objetos'
                : 'Pokémon';
            detail += ` <small style="color:var(--text-muted)">(Nivel ${lvlNum}/50 · ${dexNum} ${unitLabel})</small>`;
          }
        }

        let xpBadge = '';
        if (r.type === 'medal') {
          xpBadge = `<span style="display:inline-block; padding:2px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold; background:var(--warning-light); color:var(--warning); border: 1px solid var(--warning);">+${r.xp} XP</span>`;
        } else if (r.type === 'base') {
          xpBadge = `<span style="display:inline-block; padding:2px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold; background:rgba(2,132,199,0.15); color:#0284c7; border: 1px solid #0284c7;">+${r.xp} XP</span>`;
        } else {
          xpBadge = `<span style="display:inline-block; padding:2px 8px; border-radius:12px; font-size:0.8rem; font-weight:bold; background:var(--primary-light); color:var(--primary);">+${r.xp} XP</span>`;
        }
        if (r.xp === 0) xpBadge = `<span style="color:var(--text-muted); font-size:0.85rem;">0 XP</span>`;

        // Si es de otra clase, lo ponemos un poco transparente
        const isCurrentClass = (r.type === 'test' || r.type === 'base' || r.type === 'medal' || r.classId === classData.id);
        const opacity = isCurrentClass ? '1' : '0.6';
        const classNote = !isCurrentClass ? `<br><small style="color:var(--text-muted); font-size:0.7rem;">Otra clase</small>` : '';

        return `<tr style="border-bottom:1px solid var(--border); opacity:${opacity};">
          <td style="padding:10px 12px; font-weight:500;">${escapeHtml(r.title)}${classNote}</td>
          <td style="padding:10px 12px;">${detail}</td>
          <td style="padding:10px 12px; text-align:center;">${xpBadge}</td>
          <td style="padding:10px 12px; color:var(--text-muted); font-size:0.85rem;">${dateStr}</td>
        </tr>`;
      }).join('');

  document.getElementById('history-modal-body').innerHTML = `
    <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
      <thead>
        <tr style="border-bottom:2px solid var(--border); background:var(--surface-2); position:sticky; top:0; z-index:10;">
          <th style="padding:10px 12px; text-align:left;">Actividad</th>
          <th style="padding:10px 12px; text-align:left;">Resultado</th>
          <th style="padding:10px 12px; text-align:center;">XP Ganada</th>
          <th style="padding:10px 12px; text-align:left;">Fecha</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr style="border-top:2px solid var(--border); background:var(--surface-2); font-weight:bold;">
          <td colspan="2" style="padding:12px; text-align:left;">🏆 Total Puntos Acumulados</td>
          <td style="padding:12px; text-align:center; color:var(--primary); font-size:1.05rem;">+${totalCalculatedXP} XP</td>
          <td style="padding:12px; font-size:0.8rem; color:var(--text-muted);">${totalCalculatedXP === currentProfileXP ? '(Coincide con el ranking)' : `(Ranking actual: ${currentProfileXP} XP)`}</td>
        </tr>
      </tfoot>
    </table>`;
}
// ══════════════════════════════════════════════════════════════
//  TAB: TAREAS
// ══════════════════════════════════════════════════════════════

async function loadAssignmentsTab() {
  const list = $('assignments-list');
  if (!list) return;

  try {
    const assignments = await getClassAssignments(classData.id);
    const noMsg = $('no-assignments');

    if (assignments.length === 0) {
      noMsg && (noMsg.style.display = 'block');
      return;
    }
    noMsg && (noMsg.style.display = 'none');

    list.innerHTML = assignments.map(a => {
      const g = GAMES[a.gameId] || { icon: '🎮', name: a.gameId };
      const canPublish = classData.classroomCourseId && !a.classroomCourseWorkId;
      return `<div class="assignment-row">
        <div class="assignment-info">
          <span class="assignment-game-icon">${g.icon}</span>
          <div>
            <strong>${escapeHtml(a.title)}</strong>
            <small>${escapeHtml(g.name)} · Objetivo: ${a.targetScore} pts${a.dueDate ? ` · ${formatDate({ toDate: () => new Date(a.dueDate) })}` : ''}</small>
          </div>
        </div>
        <div class="assignment-actions">
          <button class="btn btn-ghost btn--sm" data-assignment-id="${a.id}"
                  data-game-id="${a.gameId}" data-target="${a.targetScore}"
                  data-title="${escapeHtml(a.title)}" onclick="window._viewProgress(this)">
            👥 Ver progreso
          </button>
          ${a.classroomCourseWorkId ? `
            <button class="btn btn-ghost btn--sm" data-assignment-id="${a.id}"
                    data-game-id="${a.gameId}" data-target="${a.targetScore}"
                    data-coursework="${a.classroomCourseWorkId}" onclick="window._syncGrade(this)">
              📤 Sincronizar notas
            </button>` : ''}
          ${canPublish ? `
            <button class="btn btn-ghost btn--sm" data-assignment-id="${a.id}"
                    data-game-id="${a.gameId}" data-target="${a.targetScore}"
                    data-title="${escapeHtml(a.title)}" data-due="${a.dueDate || ''}"
                    onclick="window._publishToClassroom(this)">
              🔗 Publicar en Classroom
            </button>` : ''}
          <span class="badge ${a.classroomCourseWorkId ? 'badge--accent' : 'badge--muted'}">
            ${a.classroomCourseWorkId ? '🔗 Classroom' : 'Solo ClassHub'}
          </span>
        </div>
      </div>`;
    }).join('');

    // Handler de ver progreso de la tarea
    window._viewProgress = async (btn) => {
      const { gameId, target, title } = btn.dataset;
      const targetScore = parseInt(target);

      // Crear o reutilizar el modal de progreso
      let modal = document.getElementById('modal-assignment-progress');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-assignment-progress';
        modal.className = 'modal-backdrop';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
          <div class="modal-box" style="max-width:700px; width:95%;">
            <div class="modal-header">
              <h3 id="progress-modal-title"></h3>
              <button class="modal-close" id="close-progress-modal" aria-label="Cerrar">✕</button>
            </div>
            <div class="modal-body" style="padding:0;">
              <div id="progress-modal-body" style="overflow-x:auto;"></div>
            </div>
          </div>`;
        document.body.appendChild(modal);
        document.getElementById('close-progress-modal').addEventListener('click', () => modal.classList.remove('modal-backdrop--visible'));
        modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('modal-backdrop--visible'); });
      }

      document.getElementById('progress-modal-title').textContent = `👥 Progreso: ${title}`;
      document.getElementById('progress-modal-body').innerHTML = '<div style="padding:32px; text-align:center;">⏳ Cargando...</div>';
      modal.classList.add('modal-backdrop--visible');

      try {
        // Cargar miembros y sus puntuaciones en paralelo
        const currentMembers = members.length > 0 ? members : await getClassMembers(classData.id);
        const activeMembers = currentMembers.filter(m => !m.pending);

        const rows = await Promise.all(activeMembers.map(async m => {
          const score = await getStudentBestScore(m.uid, gameId, classData.id);
          const grade = Math.min(10, Math.round((score / targetScore) * 10 * 10) / 10);
          const pct   = Math.min(100, Math.round((score / targetScore) * 100));
          const done  = score >= targetScore;
          const name  = m.displayNameAnonymized || m.displayName || m.email || 'Alumno';

          let statusBadge;
          if (done)        statusBadge = '<span class="badge badge--success">✅ Superada</span>';
          else if (score > 0) statusBadge = '<span class="badge badge--warning">⏳ En progreso</span>';
          else             statusBadge = '<span class="badge badge--muted">❌ Sin jugar</span>';

          return { name, score, grade, pct, done, statusBadge };
        }));

        // Ordenar: completadas abajo, sin jugar arriba
        rows.sort((a, b) => {
          if (a.done !== b.done) return b.done ? -1 : 1;
          return b.score - a.score;
        });

        if (activeMembers.length === 0) {
          document.getElementById('progress-modal-body').innerHTML =
            '<p class="empty-state" style="padding:24px">No hay alumnos registrados en esta clase.</p>';
          return;
        }

        // Estadísticas resumen
        const nDone   = rows.filter(r => r.done).length;
        const nPlayed = rows.filter(r => r.score > 0 && !r.done).length;
        const nNone   = rows.filter(r => r.score === 0).length;

        document.getElementById('progress-modal-body').innerHTML = `
          <div style="display:flex; gap:var(--space-4); padding:var(--space-4); border-bottom:1px solid var(--border); flex-wrap:wrap;">
            <div style="text-align:center; flex:1">
              <div style="font-size:1.5rem; font-weight:700; color:var(--success)">${nDone}</div>
              <div style="font-size:var(--text-xs); color:var(--text-muted)">Superada</div>
            </div>
            <div style="text-align:center; flex:1">
              <div style="font-size:1.5rem; font-weight:700; color:var(--warning)">${nPlayed}</div>
              <div style="font-size:var(--text-xs); color:var(--text-muted)">En progreso</div>
            </div>
            <div style="text-align:center; flex:1">
              <div style="font-size:1.5rem; font-weight:700; color:var(--text-muted)">${nNone}</div>
              <div style="font-size:var(--text-xs); color:var(--text-muted)">Sin jugar</div>
            </div>
          </div>
          <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
            <thead>
              <tr style="border-bottom:2px solid var(--border); background:var(--surface-2);">
                <th style="padding:10px 12px; text-align:left;">Alumno</th>
                <th style="padding:10px 12px; text-align:center;">Puntuación</th>
                <th style="padding:10px 12px; text-align:center;">Nota</th>
                <th style="padding:10px 12px; text-align:center;">Progreso</th>
                <th style="padding:10px 12px; text-align:center;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr style="border-bottom:1px solid var(--border);">
                  <td style="padding:8px 12px;">${escapeHtml(r.name)}</td>
                  <td style="padding:8px 12px; text-align:center;">${r.score}</td>
                  <td style="padding:8px 12px; text-align:center; font-weight:700; color:${r.done ? 'var(--success)' : r.score > 0 ? (r.grade >= 5 ? 'var(--warning)' : 'var(--error)') : 'var(--text-muted)'}">
                    ${r.score > 0 ? r.grade + '/10' : '—'}
                  </td>
                  <td style="padding:8px 12px; min-width:120px;">
                    <div style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:99px; height:8px; overflow:hidden;">
                      <div style="background:${r.done ? 'var(--success)' : 'var(--warning)'}; width:${r.pct}%; height:100%; border-radius:99px;"></div>
                    </div>
                  </td>
                  <td style="padding:8px 12px; text-align:center;">${r.statusBadge}</td>
                </tr>`).join('')}
            </tbody>
          </table>`;
      } catch (err) {
        document.getElementById('progress-modal-body').innerHTML =
          `<div style="padding:24px; text-align:center; color:var(--error);">⚠️ Error: ${escapeHtml(err.message)}</div>`;
      }
    };

    // Handler de sincronizar
    window._syncGrade = async (btn) => {
      const { assignmentId, gameId, target, coursework } = btn.dataset;
      if (!classroomToken) {
        showToast('Token expirado', 'Vuelve a iniciar sesión como docente para sincronizar.', 'warning');
        return;
      }
      try {
        showLoading('Sincronizando notas...');
        const count = await syncClassroomGrades(
          classroomToken,
          classData.classroomCourseId,
          classData.id,
          coursework,
          { targetScore: parseInt(target), gameId }
        );
        showToast('Notas sincronizadas', `${count} alumno${count !== 1 ? 's' : ''} actualizado${count !== 1 ? 's' : ''} en Classroom.`, 'success');
      } catch (err) {
        showToast('Error', err.message, 'error');
      } finally {
        hideLoading();
      }
    };

    // Handler de publicar tarea existente en Classroom
    window._publishToClassroom = async (btn) => {
      let token = classroomToken;
      if (!token) {
        try { token = await refreshClassroomToken(); } catch { return; }
      }
      const { assignmentId, gameId, target, title, due } = btn.dataset;
      try {
        showLoading('Publicando en Classroom...');
        const settings = await import('./common/db.js').then(m => m.getSiteSettings());
        const result = await createClassroomAssignment(token, classData.classroomCourseId, classData.id, {
          gameId, title, targetScore: parseInt(target),
          dueDate: due || null,
          siteUrl: settings.siteUrl,
          skipDb: true
        });
        // Actualizar la tarea existente en la base de datos con el ID de Classroom
        await updateAssignment(classData.id, assignmentId, {
          classroomCourseId: classData.classroomCourseId,
          classroomCourseWorkId: result.id
        });
        showToast('Tarea publicada en Classroom', title, 'success');
        await loadAssignmentsTab();
      } catch (err) {
        showToast('Error', err.message, 'error');
      } finally {
        hideLoading();
      }
    };

  } catch (err) {
    showToast('Error', err.message, 'error');
  }
}


// ══════════════════════════════════════════════════════════════
//  TAB: RESULTADOS
// ══════════════════════════════════════════════════════════════

async function loadResultsTab() {
  // Filter pills
  const pillsContainer = $('game-filter-pills');
  if (pillsContainer && pillsContainer.children.length === 1) {
    Object.values(GAMES).forEach(g => {
      const btn = document.createElement('button');
      btn.className = 'filter-pill';
      btn.dataset.game = g.id;
      btn.textContent = `${g.icon} ${g.name}`;
      btn.addEventListener('click', () => setGameFilter(g.id));
      pillsContainer.appendChild(btn);
    });
    pillsContainer.querySelector('[data-game=""]')?.addEventListener('click', () => setGameFilter(''));
  }

  await renderResults();
}

async function setGameFilter(gameId) {
  activeGameFilter = gameId;
  $$('.filter-pill').forEach(p => {
    p.classList.toggle('filter-pill--active', p.dataset.game === gameId);
  });
  await renderResults();
}

async function renderResults(showLoader = true) {
  try {
    if (showLoader) showLoading('Cargando resultados...');
    if (members.length === 0) {
      members = await getClassMembers(classData.id);
    }
    const ranking = await getClassRanking(classData.id, activeGameFilter || null);

    // Enriquecer con perfiles (filtrando a los que no son alumnos de la clase, como el profe)
    const filteredRanking = ranking.filter(r => {
      const sid = r.studentId || r.student_id;
      return members.some(m => (m.uid || m.id) === sid);
    });
    
    const enriched = filteredRanking.map(r => {
      const sid = r.studentId || r.student_id;
      const member = members.find(m => (m.uid || m.id) === sid);
      const displayName = member?.displayNameAnonymized || member?.displayName || member?.display_name_anon || member?.display_name || r.displayName || 'Alumno';
      const photoURL = member?.photoURL || member?.avatar || r.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${sid}`;
      const scoreVal = r.score ?? r.total_game_score ?? 0;
      
      return {
        ...r,
        studentId: sid,
        score: scoreVal,
        total_game_score: scoreVal,
        displayNameAnonymized: displayName,
        displayName: displayName,
        photoURL: photoURL
      };
    });

    renderPodium(enriched, 'results-podium');
    renderRankingTable(enriched, 'results-ranking');

    // Panel detallado de niveles por alumno cuando se filtra por PokéCode o CraftCode
    const pokeBox = $('pokecode-class-progress');
    if (pokeBox) {
      if (activeGameFilter === 'pokeblockly' || activeGameFilter === 'craftblockly' || activeGameFilter === 'robloxblockly') {
        pokeBox.style.display = 'block';
        await renderBlocklyClassProgress(classData.id, activeGameFilter, pokeBox);
      } else {
        pokeBox.style.display = 'none';
        pokeBox.innerHTML = '';
      }
    }
  } catch (err) {
    console.error(err);
    const podium = document.getElementById('results-podium');
    if (podium) {
        podium.innerHTML = `<div class="empty-state" style="color:var(--error); padding: 20px; text-align: center;">
            ⚠️ No se pudieron cargar los resultados del juego.<br>
            <small style="color:var(--text-muted)">Detalle técnico: ${err.message}</small>
        </div>`;
    }
    const ranking = document.getElementById('results-ranking');
    if (ranking) ranking.innerHTML = '';
  } finally {
    hideLoading();
  }
}

async function renderBlocklyClassProgress(classId, gameId, container) {
  const CONFIGS = {
    pokeblockly: {
      title: '🔴 Progreso por Niveles en PokéCode (50 Niveles)',
      subtitle: 'Seguimiento automático del nivel actual, niveles superados, Pokédex y medallas de cada alumno.',
      openLabel: '🚀 Abrir PokéCode',
      openPath: 'games/cyr/pokeblockly/index.html',
      collectionLabel: 'Pokédex',
      collectionTotalLabel: 'Pokémon capturados',
      collectionIcon: '🐾',
      barColor: '#2e9e45',
      zones: [
        { max: 5,  icon: '🪨', name: 'Secuencias' },
        { max: 10, icon: '💧', name: 'Bucles Repetir' },
        { max: 15, icon: '⚡', name: 'Condicionales' },
        { max: 20, icon: '🌈', name: 'Sensores' },
        { max: 25, icon: '💖', name: 'Bucle Mientras' },
        { max: 30, icon: '🔮', name: 'Laberintos' },
        { max: 35, icon: '🌋', name: 'Rutinas' },
        { max: 40, icon: '🌍', name: 'Doble Rutina' },
        { max: 45, icon: '⭐', name: 'Legendarias' },
        { max: 50, icon: '🏆', name: 'Liga PokéCode' }
      ],
      medals: {
        pokeblockly_roca: '🪨', pokeblockly_cascada: '💧', pokeblockly_trueno: '⚡',
        pokeblockly_arcoiris: '🌈', pokeblockly_alma: '💖', pokeblockly_pantano: '🔮',
        pokeblockly_volcan: '🌋', pokeblockly_tierra: '🌍', pokeblockly_elite: '⭐',
        pokeblockly_maestro: '🏆',
        pokeblockly_js_inicio: '💻', pokeblockly_js_mitad: '⌨️', pokeblockly_js_maestro: '⚡'
      }
    },
    craftblockly: {
      title: '⛏️ Progreso por Niveles en CraftCode (50 Niveles)',
      subtitle: 'Seguimiento automático del nivel actual, niveles superados, Cofre de ítems y logros de cada alumno.',
      openLabel: '⛏️ Abrir CraftCode',
      openPath: 'games/cyr/craftblockly/index.html',
      collectionLabel: 'Cofre',
      collectionTotalLabel: 'Objetos en cofre',
      collectionIcon: '🧰',
      barColor: '#5d9c3e',
      zones: [
        { max: 5,  icon: '🪵', name: 'Aldea y Bosque' },
        { max: 10, icon: '⛏️', name: 'Minas Abandonadas' },
        { max: 15, icon: '🔴', name: 'Redstone' },
        { max: 20, icon: '🌿', name: 'Templo Jungla' },
        { max: 25, icon: '💎', name: 'Monumento Oceánico' },
        { max: 30, icon: '🔥', name: 'Fortaleza Nether' },
        { max: 35, icon: '🪙', name: 'Bastión Piglin' },
        { max: 40, icon: '🌌', name: 'Ciudad Antigua' },
        { max: 45, icon: '👁️', name: 'Fortaleza End' },
        { max: 50, icon: '🐉', name: 'Dragón del End' }
      ],
      medals: {
        craftblockly_madera: '🪵', craftblockly_hierro: '⛏️', craftblockly_redstone: '🔴',
        craftblockly_jungla: '🌿', craftblockly_diamante: '💎', craftblockly_nether: '🔥',
        craftblockly_bastion: '🪙', craftblockly_warden: '🌌', craftblockly_end: '👁️',
        craftblockly_dragon: '🐉',
        craftblockly_js_inicio: '💻', craftblockly_js_mitad: '⌨️', craftblockly_js_maestro: '🔥'
      }
    },
    robloxblockly: {
      title: '🟦 Progreso por Niveles en BloxCode (50 Niveles Expertos)',
      subtitle: 'Seguimiento automático del nivel actual, niveles superados, Inventario Avatar e insignias de cada alumno.',
      openLabel: '🟦 Abrir BloxCode',
      openPath: 'games/cyr/robloxblockly/index.html',
      collectionLabel: 'Inventario',
      collectionTotalLabel: 'Objetos desbloqueados',
      collectionIcon: '🎒',
      barColor: '#00a2ff',
      zones: [
        { max: 5,  icon: '🏃', name: 'Obby Clásico' },
        { max: 10, icon: '🗼', name: 'Torre Infierno' },
        { max: 15, icon: '🌀', name: 'Lab Tele-Port' },
        { max: 20, icon: '💰', name: 'Fábrica Tycoon' },
        { max: 25, icon: '🚨', name: 'Jailbreak' },
        { max: 30, icon: '🚪', name: 'Doors Hotel' },
        { max: 35, icon: '🍎', name: 'Blox Fruits' },
        { max: 40, icon: '🛏️', name: 'BedWars Sky' },
        { max: 45, icon: '🧬', name: 'Brookhaven Cyber' },
        { max: 50, icon: '👑', name: 'Roblox Studio HQ' }
      ],
      medals: {
        robloxblockly_obby: '🏃', robloxblockly_tower: '🗼', robloxblockly_teleport: '🌀',
        robloxblockly_tycoon: '💰', robloxblockly_jailbreak: '🚨', robloxblockly_doors: '🚪',
        robloxblockly_fruits: '🍎', robloxblockly_bedwars: '🛏️', robloxblockly_cyber: '🧬',
        robloxblockly_studio: '👑',
        robloxblockly_js_inicio: '💻', robloxblockly_js_mitad: '⌨️', robloxblockly_js_maestro: '💎'
      }
    }
  };

  const cfg = CONFIGS[gameId] || CONFIGS.pokeblockly;

  container.innerHTML = `<div class="card"><p style="text-align:center; padding:16px;">Cargando progreso por niveles...</p></div>`;

  try {
    const rows = await getClassGameProgress(classId, gameId);
    if (rows.length === 0) {
      container.innerHTML = `<div class="card"><p class="empty-state">No hay alumnos en esta clase todavía.</p></div>`;
      return;
    }

    const activeCount = rows.filter(r => r.levelsCompleted > 0 || r.currentLevel > 0).length;
    const maxLevel = Math.max(...rows.map(r => r.highestLevel || 0));
    const avgCompleted = (rows.reduce((s, r) => s + r.levelsCompleted, 0) / rows.length).toFixed(1);
    const totalCaught = rows.reduce((s, r) => s + r.pokedexCount, 0);

    container.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div>
            <h3 class="card-title" style="margin:0;">${cfg.title}</h3>
            <small style="color:var(--text-muted);">${cfg.subtitle}</small>
          </div>
          <a href="${cfg.openPath}?classId=${encodeURIComponent(classId)}" class="btn btn-secondary btn--sm" style="text-decoration:none;">
            ${cfg.openLabel}
          </a>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:16px;">
          <div style="border:2px solid var(--border); border-radius:8px; padding:10px; text-align:center; background:var(--bg-root);">
            <div style="font-size:1.3rem; font-weight:900;">${activeCount} / ${rows.length}</div>
            <small style="color:var(--text-muted);">Alumnos activos</small>
          </div>
          <div style="border:2px solid var(--border); border-radius:8px; padding:10px; text-align:center; background:var(--bg-root);">
            <div style="font-size:1.3rem; font-weight:900;">Nivel ${maxLevel} / 50</div>
            <small style="color:var(--text-muted);">Máximo alcanzado</small>
          </div>
          <div style="border:2px solid var(--border); border-radius:8px; padding:10px; text-align:center; background:var(--bg-root);">
            <div style="font-size:1.3rem; font-weight:900;">${avgCompleted}</div>
            <small style="color:var(--text-muted);">Media niveles superados</small>
          </div>
          <div style="border:2px solid var(--border); border-radius:8px; padding:10px; text-align:center; background:var(--bg-root);">
            <div style="font-size:1.3rem; font-weight:900;">${totalCaught} ${cfg.collectionIcon}</div>
            <small style="color:var(--text-muted);">${cfg.collectionTotalLabel}</small>
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table class="ranking-table" style="width:100%;">
            <thead>
              <tr>
                <th>#</th>
                <th>Alumno</th>
                <th>Nivel actual</th>
                <th>Superados</th>
                <th>${cfg.collectionLabel}</th>
                <th>Óptimos</th>
                <th>Logros</th>
                <th>Puntos</th>
                <th>Última actividad</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, idx) => {
                const lvlNum = r.currentLevel || r.highestLevel || 0;
                const zone = cfg.zones.find(z => lvlNum <= z.max) || cfg.zones[0];
                const pct = Math.min(100, Math.round((r.levelsCompleted / 50) * 100));
                const isEmoji = r.photoURL && !r.photoURL.startsWith('http') && !r.photoURL.startsWith('/') && !r.photoURL.startsWith('data:');
                const avHtml = isEmoji
                  ? `<span class="ranking-avatar" style="display:inline-flex;align-items:center;justify-content:center;font-size:1rem;">${escapeHtml(r.photoURL)}</span>`
                  : `<img class="ranking-avatar" src="${escapeHtml(r.photoURL)}" alt="">`;
                const medalsHtml = (r.medals || []).map(id => cfg.medals[id] || '🎖️').join(' ') || '—';
                const currentLabel = lvlNum === 0
                  ? `<span style="color:var(--text-muted);">Sin empezar</span>`
                  : `<strong>Nivel ${lvlNum}</strong> <small style="color:var(--text-muted);">(${zone.icon} ${zone.name})</small>`;

                return `
                  <tr>
                    <td class="ranking-pos">${idx + 1}</td>
                    <td class="ranking-name">${avHtml} ${escapeHtml(r.displayName)}</td>
                    <td>${currentLabel}</td>
                    <td>
                      <div style="font-weight:800; font-size:0.85rem;">${r.levelsCompleted} / 50 (${pct}%)</div>
                      <div style="width:110px; height:8px; background:#e2e8f0; border:1.5px solid #000; border-radius:99px; overflow:hidden; margin-top:3px;">
                        <div style="width:${pct}%; height:100%; background:${cfg.barColor};"></div>
                      </div>
                    </td>
                    <td><strong>${r.pokedexCount}</strong> / 50</td>
                    <td>${r.optimalLevels > 0 ? `🌟 ${r.optimalLevels}` : '—'}</td>
                    <td style="font-size:1.05rem;">${medalsHtml}</td>
                    <td class="ranking-score">${r.score}</td>
                    <td style="font-size:0.78rem; color:var(--text-muted);">${r.updatedAt ? timeAgo(r.updatedAt) : '—'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    console.error(`Error mostrando progreso de ${gameId}:`, err);
    container.innerHTML = `<div class="card"><p style="color:var(--error);">Error al cargar el progreso: ${escapeHtml(err.message)}</p></div>`;
  }
}

// ══════════════════════════════════════════════════════════════
//  MODALES
// ══════════════════════════════════════════════════════════════

async function loadGuildsTab() {
  if (!members || members.length === 0) {
    showLoading('Cargando gremios...');
    try {
      members = await getClassMembers(classData.id);
    } catch(e) {
      console.error(e);
      showToast('Error', 'No se pudieron cargar los alumnos', 'error');
    } finally {
      hideLoading();
    }
  }

  let guilds = await loadGuilds(classData?.subject_id);
  if (!guilds || guilds.length === 0) {
    guilds = getGuildsForSubject(classData?.subject_id);
  }

  const counts = {};
  const points = {};
  guilds.forEach(g => { counts[g.id] = 0; points[g.id] = 0; });

  (members || []).forEach(m => {
    const rawGuild = m.gremio || m.guild_id;
    if (!rawGuild) return;
    const g = guilds.find(x => x.id === rawGuild || x.name === rawGuild);
    if (g) {
      counts[g.id] = (counts[g.id] || 0) + 1;
      points[g.id] = (points[g.id] || 0) + (m.puntosTotal ?? m.xp ?? 0);
    }
  });

  const ranking = guilds.map(g => ({
    id: g.id,
    name: g.name,
    icon: g.icon,
    image: g.image || g.image_url || '',
    color: g.color || '#3498db',
    points: points[g.id] || 0,
    members: counts[g.id] || 0
  })).sort((a,b) => b.points - a.points);

  const rankingHtml = ranking.map((g, idx) => {
    const isFirst = idx === 0;
    const isSecond = idx === 1;
    const isThird = idx === 2;
    let badge = '';
    let scale = '1';
    let border = g.color;
    let bg = 'var(--bg-card)';

    // Buscar a todos los miembros de este gremio
    const guildMembers = (members || []).filter(m => {
      const raw = m.gremio || m.guild_id;
      return raw && (raw === g.id || raw === g.name);
    }).sort((a,b) => ((b.puntosTotal ?? b.xp ?? 0) - (a.puntosTotal ?? a.xp ?? 0)));

    const mvp = guildMembers.length > 0 ? guildMembers[0] : null;
    const mvpPts = mvp ? (mvp.puntosTotal ?? mvp.xp ?? 0) : 0;
    let mvpHtml = '';
    if (mvp && mvpPts > 0) {
      mvpHtml = `<div style="margin-top:12px; background:rgba(0,0,0,0.05); border-radius:8px; padding:6px 12px; display:inline-block; border-left:3px solid ${g.color};">
        <span style="font-size:0.85rem; text-transform:uppercase; color:var(--text-muted); font-weight:bold;">👑 MVP:</span> 
        <span style="font-weight:bold; color:var(--text-primary); margin-left:5px;">${escapeHtml(mvp.displayNameAnonymized || mvp.displayName || mvp.name || mvp.email?.split('@')[0])}</span> 
        <span style="color:var(--warning); font-weight:bold; font-size:0.9rem;">(⭐ ${mvpPts})</span>
      </div>`;
    }

    // Chips de los miembros del gremio
    let membersListHtml = '';
    if (guildMembers.length > 0) {
      membersListHtml = `
        <div style="margin-top:10px; display:flex; flex-wrap:wrap; gap:6px;">
          ${guildMembers.map(m => {
            const mPts = m.puntosTotal ?? m.xp ?? 0;
            const mName = escapeHtml(m.displayNameAnonymized || m.displayName || m.name || m.email?.split('@')[0]);
            return `<span class="badge" style="background:rgba(0,0,0,0.05); border:1px solid rgba(0,0,0,0.1); color:var(--text-primary); font-size:0.8rem; padding:3px 8px; border-radius:12px;">
              ${mName} <strong style="color:var(--warning); margin-left:3px;">⭐ ${mPts}</strong>
            </span>`;
          }).join('')}
        </div>
      `;
    } else {
      membersListHtml = `
        <div style="margin-top:8px; font-size:0.85rem; color:var(--text-muted); font-style:italic;">
          Sin miembros asignados en esta clase
        </div>
      `;
    }

    // Calcular distancia con el anterior
    let distanceHtml = '';
    if (idx > 0 && ranking[idx-1].points > 0) {
      const diff = ranking[idx-1].points - g.points;
      if (diff > 0) {
        distanceHtml = `<div style="color:var(--error); font-size:0.85rem; font-weight:bold; margin-top:5px; text-transform:uppercase; background:#ffeaa7; padding:4px 8px; border-radius:4px; border:1px solid #fdcb6e; display:inline-block;">
          🔥 ¡A solo ${diff} XP de subir de puesto!
        </div>`;
      }
    }

    if (isFirst) { badge = '🥇 LÍDERES ABSOLUTOS'; scale = '1.02'; border = '#f1c40f'; bg = '#fffdf5'; }
    else if (isSecond) { badge = '🥈 SEGUNDO PUESTO'; scale = '1.0'; border = '#bdc3c7'; bg = '#f8f9fa'; }
    else if (isThird) { badge = '🥉 TERCER PUESTO'; scale = '0.98'; border = '#cd6133'; bg = '#fdfbf7'; }
    else { badge = `${idx+1}º Puesto`; scale = '0.95'; border = 'var(--border)'; bg = 'var(--bg-card)'; }

    return `
      <div class="card animate-fade-up delay-${idx+1}" style="display:flex; align-items:center; gap:var(--space-4); padding:var(--space-4); background:${bg}; border:4px solid ${border}; transform:scale(${scale}); transform-origin:center; position:relative; overflow:hidden; box-shadow:6px 6px 0px rgba(0,0,0,${isFirst ? '0.2' : '0.1'}); margin-bottom:12px;">
        ${isFirst ? `<div style="position:absolute; top:-10px; right:-10px; font-size:7rem; opacity:0.1; transform:rotate(-15deg); pointer-events:none;">${g.icon}</div>` : ''}
        
        <div style="width:80px; height:80px; border-radius:50%; background-color:${g.color}; display:flex; align-items:center; justify-content:center; border:4px solid var(--text-primary); box-shadow:4px 4px 0px rgba(0,0,0,1); flex-shrink:0;">
          <img src="${g.image}" alt="" style="width:100%; height:100%; object-fit:contain; mix-blend-mode:multiply;" onerror="this.onerror=null; this.style.display='none'; this.parentNode.innerHTML='<span style=\\'font-size:2.5rem;\\'>${g.icon}</span>';">
        </div>
        
        <div style="flex:1;">
          <div style="font-size:0.8rem; font-weight:bold; color:${isFirst ? '#d35400' : 'var(--text-muted)'}; margin-bottom:2px; text-transform:uppercase; letter-spacing:2px;">${badge}</div>
          <h3 style="margin:0; font-size:1.8rem; color:${g.color}; text-shadow:1px 1px 0px var(--text-primary); -webkit-text-stroke: 1px var(--text-primary); line-height: 1.1;">${escapeHtml(g.name)}</h3>
          <div style="margin-top:5px; font-size:0.95rem; color:var(--text-primary); font-weight:bold;">
            👥 ${g.members} valientes aportando experiencia
          </div>
          ${mvpHtml}
          ${membersListHtml}
        </div>
        
        <div style="text-align:right; z-index:2; background:rgba(255,255,255,0.85); padding:8px 15px; border-radius:10px; border:2px solid var(--text-primary); box-shadow:3px 3px 0px rgba(0,0,0,1); display:flex; flex-direction:column; align-items:flex-end;">
          <div style="font-size:0.8rem; font-weight:bold; color:var(--text-primary); text-transform:uppercase; letter-spacing:1px; margin-bottom:2px;">Puntos Totales</div>
          <div style="font-size:2.5rem; font-weight:900; color:var(--warning); text-shadow:1px 1px 0px var(--text-primary), -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000; line-height:1;">
            ⭐ ${g.points.toLocaleString()}
          </div>
          ${distanceHtml}
        </div>
      </div>
    `;
  }).join('');

  // Identificar alumnos sin gremio en la clase
  const unassigned = (members || []).filter(m => !m.gremio && !m.guild_id);
  let unassignedHtml = '';
  if (unassigned.length > 0) {
    unassignedHtml = `
      <div class="card" style="margin-top:20px; border-left:4px solid var(--text-muted); background:var(--bg-card); padding:var(--space-3) var(--space-4);">
        <h4 style="margin:0 0 8px 0; color:var(--text-muted); font-size:0.95rem;">
          ⚪ Alumnos sin gremio asignado (${unassigned.length}):
        </h4>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${unassigned.map(m => `<span class="badge badge--muted" style="font-size:0.8rem;">${escapeHtml(m.displayName || m.displayNameAnonymized || m.email?.split('@')[0])}</span>`).join('')}
        </div>
      </div>
    `;
  }

  $('guilds-ranking-list').innerHTML = rankingHtml + unassignedHtml;
}

let unsubscribeExams = null;

async function loadExamsTab() {
  if (!members || members.length === 0) {
    members = await getClassMembers(classData.id);
  }

  if (unsubscribeExams) unsubscribeExams();
  unsubscribeExams = listenToExamsByClass(classData.id, (exams) => {
    const list = $('examenes-test-list');
    if (!list) return;
    if (!exams || !exams.length) {
      list.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay exámenes generados.</td></tr>';
    } else {
      list.innerHTML = exams.map(ex => {
        const title = ex.title || ex.titulo || 'Examen';
        const numQ = ex.question_ids ? ex.question_ids.length : (ex.questions ? ex.questions.length : (ex.numPreguntas || 0));
        const duration = ex.duration_mins || ex.tiempoMinutos || 45;
        const isActive = ex.active ?? ex.activo ?? false;
        const dateStr = ex.created_at ? new Date(ex.created_at).toLocaleDateString() : '';
        return `
        <tr>
          <td><a href="examen_resultados.html?id=${ex.id}" style="color:var(--text-primary); font-weight:bold; text-decoration:none;" title="Ver entregas y notas">${escapeHtml(title)}</a></td>
          <td>${numQ} preg.</td>
          <td>${duration} min</td>
          <td>
            <span class="badge ${isActive ? 'badge--success' : 'badge--muted'}">
              ${isActive ? 'Activo' : 'Cerrado'}
            </span>
          </td>
          <td>${dateStr}</td>
          <td>
            <a href="examen_resultados.html?id=${ex.id}" class="btn btn-ghost btn--sm" title="Ver entregas y corregir">📊</a>
            ${isActive 
              ? `<button class="btn btn-ghost btn--sm" onclick="window._cerrarExamenTest('${ex.id}')" title="Cerrar examen">🔒</button>`
              : `<button class="btn btn-ghost btn--sm" onclick="window._activarExamenTest('${ex.id}')" title="Abrir examen">🔓</button>`}
            <button class="btn btn-ghost btn--sm" onclick="window._deleteExamenTest('${ex.id}')" title="Eliminar" style="color:var(--error)">🗑️</button>
          </td>
        </tr>
      `;
      }).join('');
    }
  });

  // Cargar resultados de los Tests de Teoría (Control de Lectura)
  const teoriaList = $('teoria-test-list');
  if (teoriaList) {
    const studentIds = members.map(m => m.uid || m.id || m.student_id);
    if (studentIds.length === 0) {
      teoriaList.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay alumnos en esta clase.</td></tr>';
      return;
    }
    
    try {
      const { data: rawTests } = await supabase.from('topic_test_results')
        .select('*').in('student_id', studentIds).order('created_at', { ascending: false });
      
      const results = (rawTests || []).map(r => ({
        ...r,
        id: r.id,
        uid: r.student_id,
        topicId: r.topic_id,
        topicName: r.topic_name,
        score: r.score,
        fecha: r.created_at ? { toDate: () => new Date(r.created_at), toMillis: () => new Date(r.created_at).getTime() } : null,
        created_at: r.created_at
      }));

      // Filtrar para quedarse solo con el último intento de cada alumno en cada bloque
      let latestResults = {};
      results.forEach(r => {
        const key = `${r.uid}_${r.topicId}`;
        const t = r.fecha?.toMillis ? r.fecha.toMillis() : 0;
        if (!latestResults[key] || t > latestResults[key].t) {
          latestResults[key] = { ...r, t };
        }
      });
      
      let finalResults = Object.values(latestResults);
      finalResults.sort((a,b) => b.t - a.t);
      
      if (finalResults.length === 0) {
        teoriaList.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Aún no hay resultados de teoría.</td></tr>';
      } else {
        teoriaList.innerHTML = finalResults.map(r => {
          const mMatch = members.find(m => (m.uid || m.id || m.student_id) === r.uid);
          const studentName = r.alumnoNombre || (mMatch ? (mMatch.displayNameAnonymized || mMatch.displayName || mMatch.name) : 'Alumno');
          return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                <img src="https://api.dicebear.com/7.x/bottts/svg?seed=${r.uid}" style="width:30px; border-radius:50%; background:#eee;">
                <strong>${escapeHtml(studentName)}</strong>
              </div>
            </td>
            <td>${escapeHtml(r.topicName || r.topicId)}</td>
            <td>
              <span class="badge ${r.score >= 5 ? 'badge--success' : 'badge--error'}" style="font-size:1.1rem;">
                ${Number(r.score).toFixed(1)} / 10
              </span>
            </td>
            <td class="text-muted">${r.fecha?.toDate ? r.fecha.toDate().toLocaleString('es-ES') : 'Reciente'}</td>
            <td>
              <button class="btn btn-ghost btn--sm" onclick="window._deleteStudentTests('${r.uid}', '${r.topicId}', '${escapeHtml(studentName)}')" title="Borrar todos los intentos de este tema" style="color:var(--error)">🗑️</button>
            </td>
          </tr>`;
        }).join('');
      }
    } catch(e) {
      console.error(e);
      teoriaList.innerHTML = '<tr><td colspan="5" class="text-center text-error">Error al cargar resultados.</td></tr>';
    }
  }
}

window._activarExamenTest = async (id) => {
  await updateExam(id, { active: true, activated_at: new Date().toISOString() });
};
window._cerrarExamenTest = async (id) => {
  await updateExam(id, { active: false });
};
window._deleteExamenTest = async (id) => {
  if (confirm('¿Seguro que deseas eliminar este examen?')) {
    await deleteExam(id);
  }
};

function renderGamificationPodium() {
  const container = $('gamification-podium');
  if (!container) return;
  const sorted = [...members].filter(m => !m.pending && (m.puntosTotal ?? m.xp ?? 0) > 0).sort((a,b) => (b.puntosTotal ?? b.xp ?? 0) - (a.puntosTotal ?? a.xp ?? 0));
  if (sorted.length === 0) {
    container.innerHTML = '';
    return;
  }
  
  const top3 = sorted.slice(0, 3);
  let html = `<div style="display:flex; justify-content:center; gap:16px; margin-bottom:16px; align-items:flex-end;">`;
  
  const renderPos = (m, pos, height, color, emoji) => {
    if (!m) return '';
    const sid = m.uid || m.id || m.student_id;
    const name = m.displayNameAnonymized || m.displayName || m.display_name_anon || m.display_name || m.name || (m.email ? m.email.split('@')[0] : 'Alumno');
    const photo = m.photoURL || m.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${sid}`;
    const pts = m.puntosTotal ?? m.xp ?? 0;
    return `
      <div style="display:flex; flex-direction:column; align-items:center; width:100px;">
        <div style="font-size:1.5rem; margin-bottom:4px;">${emoji}</div>
        <img src="${escapeHtml(photo)}" style="width:40px; height:40px; border-radius:50%; margin-bottom:8px; border:2px solid ${color};">
        <div style="font-size:0.8rem; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; width:100%;">${escapeHtml(name)}</div>
        <div style="font-weight:bold; color:${color}; font-size:0.9rem;">${pts} XP</div>
        <div style="width:100%; background:${color}; height:${height}px; border-radius:8px 8px 0 0; margin-top:8px; opacity:0.8; display:flex; justify-content:center; align-items:center; color:white; font-weight:bold; font-size:1.2rem;">${pos}</div>
      </div>
    `;
  };
  
  html += renderPos(top3[1], 2, 60, '#C0C0C0', '🥈');
  html += renderPos(top3[0], 1, 80, '#FFD700', '🥇');
  html += renderPos(top3[2], 3, 40, '#CD7F32', '🥉');
  
  html += `</div>`;
  container.innerHTML = html;
}

function setupModals(user) {
  // Modal Medallas
  window._showMedallas = (uid) => {
    const student = members.find(m => (m.uid || m.id || m.student_id) === uid);
    if (!student) return;
    const name = student.displayNameAnonymized || student.displayName || student.display_name_anon || student.display_name || student.name || (student.email ? student.email.split('@')[0] : 'Alumno');
    $('medallas-alumno-nombre').textContent = `Medallero de ${name}`;
    
    const logrosObtenidos = student.logros || student.medals || [];
    
    const conseguidas = [];
    const noConseguidas = [];
    
    const subjectMedals = getMedalsForSubject(classData?.subject_id);
    subjectMedals.forEach(m => {
      if (logrosObtenidos.some(l => (typeof l === 'string' ? l === m.id : (l.id || l.medal_id) === m.id))) {
        conseguidas.push(m);
      } else {
        noConseguidas.push(m);
      }
    });
    
    const renderMedal = (m, tiene) => {
      const filter = tiene ? 'none' : 'grayscale(100%) opacity(0.6)';
      const bg = tiene ? 'var(--warning-light, rgba(243,156,18,0.1))' : 'var(--bg-card)';
      const border = tiene ? 'var(--warning)' : 'var(--border)';
      const boxShadow = tiene ? '4px 4px 0px var(--warning)' : '4px 4px 0px rgba(0,0,0,0.1)';
      return `
        <div style="border:2px solid ${border}; padding:15px; border-radius:8px; background:${bg}; filter:${filter}; display:flex; flex-direction:column; align-items:center; text-align:center; box-shadow: ${boxShadow};">
          <div style="font-size:2.5rem; margin-bottom:8px; line-height: 1;">${m.icon}</div>
          <strong style="display:block; margin-bottom:5px; font-size:0.95rem; color:var(--text-primary);">${m.name}</strong>\n          ${MEDAL_XP[m.id] ? `<div style="font-weight:bold; color:var(--warning); margin:4px 0; font-size:0.85rem; background:rgba(243,156,18,0.1); border-radius:4px; padding:2px 4px; display:inline-block;">+${MEDAL_XP[m.id]} XP</div>` : ``}
          <small style="color:var(--text-secondary); font-size:0.75rem; line-height:1.2;">${m.desc}</small>
        </div>
      `;
    };

    const listEl = $('medallas-alumno-list');
    listEl.style.gridTemplateColumns = '1fr 1fr';
    listEl.style.gap = '15px';
    listEl.style.padding = '10px 5px';
    listEl.style.maxHeight = '60vh';
    listEl.style.overflowY = 'auto';
    
    const allHTML = [
      ...conseguidas.map(m => renderMedal(m, true)),
      ...noConseguidas.map(m => renderMedal(m, false))
    ].join('');
    
    listEl.innerHTML = allHTML || '<p>No hay medallas disponibles.</p>';
    
    $('modal-medallas').classList.add('modal-backdrop--visible');
  };
  $('btn-close-medallas')?.addEventListener('click', () => $('modal-medallas').classList.remove('modal-backdrop--visible'));

  // Modal Nuevo Examen
  $('btn-new-exam')?.addEventListener('click', () => {
    $('modal-new-exam').classList.add('modal-backdrop--visible');
  });
  $('btn-close-new-exam')?.addEventListener('click', () => $('modal-new-exam').classList.remove('modal-backdrop--visible'));
  $('btn-cancel-new-exam')?.addEventListener('click', () => $('modal-new-exam').classList.remove('modal-backdrop--visible'));
  
  $('btn-save-examen')?.addEventListener('click', async () => {
    const titulo = $('gen-titulo').value.trim();
    const tiempo = parseInt($('gen-tiempo').value);
    const num = parseInt($('gen-num').value);
    const topic = $('gen-topic').value;
    
    if (!titulo || !tiempo || !num) {
      showToast('Error', 'Completa los campos', 'error');
      return;
    }
    
    try {
      showLoading('Generando...');
      let q = supabase.from('topic_questions').select('*').eq('active', true);
      if (topic) {
        q = q.eq('topic_id', topic);
      } else if (classData?.subject_id) {
        q = q.eq('subject_id', classData.subject_id);
      }

      const { data: qData, error: qErr } = await q;
      if (qErr) throw qErr;

      let available = qData || [];
      if (available.length === 0) {
        const { data: allQ } = await supabase.from('topic_questions').select('*').eq('active', true);
        available = allQ || [];
      }

      if (available.length === 0) {
        throw new Error('No hay preguntas disponibles en el banco de preguntas.');
      }

      // Mezclar aleatoriamente y seleccionar hasta `num` preguntas
      const shuffled = [...available].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, Math.min(num, shuffled.length));

      const newExam = {
        class_id: classData.id,
        created_by: currentUser()?.uid || currentUser()?.id || currentProfile?.id,
        title: titulo,
        duration_mins: tiempo,
        question_ids: selected.map(q => q.id),
        questions: selected,
        active: false,
        created_at: new Date().toISOString()
      };

      const { error: insErr } = await supabase.from('exams').insert(newExam);
      if (insErr) throw insErr;

      $('modal-new-exam').classList.remove('modal-backdrop--visible');
      showToast('Examen generado', 'Ya puedes activarlo', 'success');
      $('gen-titulo').value = '';
    } catch (e) {
      showToast('Error', e.message, 'error');
    } finally {
      hideLoading();
    }
  });  // Modal nueva tarea
  const modalAssignment = $('modal-new-assignment');
  const formAssignment  = $('form-new-assignment');
  const btnNew          = $('btn-new-assignment');
  const closeBtn        = $('close-new-assignment');
  const cancelBtn       = $('cancel-new-assignment');

  // Rellenar select de juegos
  const gameSelect = $('assignment-game');
  if (gameSelect) {
    Object.values(GAMES).forEach(g => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = `${g.icon} ${g.name}`;
      gameSelect.appendChild(opt);
    });

    gameSelect.addEventListener('change', async () => {
      const criteriaContainer = $('assignment-criteria-suggestion');
      if (!criteriaContainer) return;
      const gameId = gameSelect.value;
      
      try {
        const { GAMES_CRITERIA_MAPPING } = await import('./common/utils.js');
        const mapping = GAMES_CRITERIA_MAPPING[gameId];
        
        if (mapping && Object.keys(mapping).length > 0) {
          const listItems = Object.entries(mapping)
            .map(([lvl, crit]) => `<li><strong>${escapeHtml(lvl)}:</strong> ${escapeHtml(crit)}</li>`)
            .join('');
          criteriaContainer.innerHTML = `
            <strong>💡 Sugerencia de Criterios (Andalucía)</strong><br>
            <ul style="margin:4px 0 0 16px; padding:0;">
              ${listItems}
            </ul>
          `;
          criteriaContainer.style.display = 'block';
        } else {
          criteriaContainer.style.display = 'none';
        }
      } catch (e) {
        console.warn('No se pudo cargar el mapeo de criterios', e);
      }
    });
  }

  // Mostrar nota si no hay Classroom vinculado
  if (!classData.classroomCourseId) {
    $('assignment-classroom-note').style.display = 'block';
  }

  const openModal  = () => { 
    formAssignment?.reset(); 
    if ($('assignment-criteria-suggestion')) $('assignment-criteria-suggestion').style.display = 'none';
    $('assignment-error').textContent = ''; 
    modalAssignment.classList.add('modal-backdrop--visible'); 
    modalAssignment.setAttribute('aria-hidden', 'false'); 
  };
  const closeModal = () => { modalAssignment.classList.remove('modal-backdrop--visible'); modalAssignment.setAttribute('aria-hidden', 'true'); };

  btnNew?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  cancelBtn?.addEventListener('click', closeModal);
  modalAssignment?.addEventListener('click', e => { if (e.target === modalAssignment) closeModal(); });

  formAssignment?.addEventListener('submit', async e => {
    e.preventDefault();
    const gameId = $('assignment-game').value;
    const title  = $('assignment-title').value.trim();
    const target = parseInt($('assignment-target').value);
    const due    = $('assignment-due').value;

    if (!gameId || !title || !target) {
      $('assignment-error').textContent = 'Completa todos los campos obligatorios.';
      return;
    }

    try {
      showLoading('Creando tarea...');
      $('assignment-error').textContent = '';

      let classroomCourseWorkId = null;

      // Si tiene Classroom y hay token, publicar la tarea
      if (classData.classroomCourseId && classroomToken) {
        const settings = await import('./common/db.js').then(m => m.getSiteSettings());
        const result = await createClassroomAssignment(classroomToken, classData.classroomCourseId, classData.id, {
          gameId, title, targetScore: target,
          dueDate: due || null,
          siteUrl: settings.siteUrl
        });
        classroomCourseWorkId = result.id;
        showToast('Tarea publicada en Classroom', title, 'success');
      } else {
        // Solo guardar en la base de datos
        await createAssignment(classData.id, {
          gameId, title, targetScore: target,
          dueDate: due || null,
          classroomCourseId: classData.classroomCourseId || null
        });
        showToast('Tarea online creada', 'Guardada en StackClass.', 'success');
      }

      closeModal();
      await loadAssignmentsTab();
    } catch (err) {
      $('assignment-error').textContent = err.message;
    } finally {
      hideLoading();
    }
  });

  // Sincronizar alumnos desde Classroom
  $('btn-sync-students')?.addEventListener('click', async () => {
    if (!classData.classroomCourseId) {
      showToast('Sin Classroom', 'Esta clase no está vinculada a un curso de Classroom.', 'warning');
      return;
    }
    let token = classroomToken;
    if (!token) {
      try { token = await refreshClassroomToken(); } catch { return; }
    }
    try {
      showLoading('Sincronizando alumnos...');
      const { importClassroomStudents } = await import('./common/classroom.js');
      const { matched, pending } = await importClassroomStudents(token, classData.classroomCourseId, classData.id);
      showToast('Alumnos sincronizados', `${matched} vinculados, ${pending} pendientes de registro.`, 'success');
      await loadStudentsTab();
    } catch (err) {
      showToast('Error', err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  // Modal añadir alumnos manualmente
  const modalAddStudents  = $('modal-add-students');
  const formAddStudents   = $('form-add-students');
  const btnAddStudents    = $('btn-add-students');
  const closeAddStudents  = $('close-add-students');
  const cancelAddStudents = $('cancel-add-students');

  const openAddStudents = () => {
    formAddStudents?.reset();
    modalAddStudents?.classList.add('modal-backdrop--visible');
    modalAddStudents?.setAttribute('aria-hidden', 'false');
  };
  const closeAddModal = () => {
    modalAddStudents?.classList.remove('modal-backdrop--visible');
    modalAddStudents?.setAttribute('aria-hidden', 'true');
  };

  btnAddStudents?.addEventListener('click', openAddStudents);
  closeAddStudents?.addEventListener('click', closeAddModal);
  cancelAddStudents?.addEventListener('click', closeAddModal);
  modalAddStudents?.addEventListener('click', e => { if (e.target === modalAddStudents) closeAddModal(); });

  formAddStudents?.addEventListener('submit', async e => {
    e.preventDefault();
    const rawEmails = $('manual-students-input')?.value || '';
    if (!rawEmails.trim()) {
      showToast('Atención', 'Introduce al menos un correo electrónico.', 'warning');
      return;
    }

    try {
      showLoading('Añadiendo alumnos...');
      const result = await addStudentsToClass(classData.id, rawEmails);
      closeAddModal();

      let msg = `${result.added} alumno(s) añadido(s).`;
      if (result.alreadyInClass > 0) msg += ` (${result.alreadyInClass} ya estaban en la clase).`;
      if (result.invalidEmails > 0) msg += ` (${result.invalidEmails} correos con formato inválido).`;

      showToast('Alumnos procesados', msg, 'success', 5000);
      await loadStudentsTab();
    } catch (err) {
      showToast('Error', err.message, 'error');
    } finally {
      hideLoading();
    }
  });
}


// ── Evaluación por Criterios ────────────────────────────────────
$('btn-view-criteria')?.addEventListener('click', async () => {
  $('modal-criteria').classList.add('modal-backdrop--visible');
  const container = $('criteria-table-container');
  container.innerHTML = '<div style="text-align:center; padding:40px;"><div class="spinner"></div> Calculando notas...</div>';
  
  try {
    const studentIds = members.map(m => m.uid || m.id || m.student_id);
    const { data: rawTests } = await supabase.from('topic_test_results')
      .select('*').in('student_id', studentIds).order('created_at', { ascending: true });
    
    const allTests = (rawTests || []).map(r => ({
      ...r,
      uid: r.student_id,
      topicId: r.topic_id,
      fecha: r.created_at ? { toMillis: () => new Date(r.created_at).getTime() } : null
    }));

    // Quedarse SÓLO con el ÚLTIMO test de cada bloque para cada alumno
    const validTestsMap = {};
    allTests.forEach(test => {
      if (test.uid && test.topicId) {
        validTestsMap[test.uid + '_' + test.topicId] = test;
      }
    });
    const validTests = Object.values(validTestsMap);
    
    // Diccionario: studentUid -> { criterioStr -> { aciertos: 0, fallos: 0, blancos: 0, total: 0 } }
    const studentGrades = {};
    const allCriterios = new Set();
    
    // Inicializar alumnos de esta clase
    members.forEach(m => {
      const sid = m.uid || m.id || m.student_id;
      studentGrades[sid] = {};
    });
    
    validTests.forEach(test => {
      // Filtrar solo alumnos de la clase
      const testUid = test.uid || test.student_id;
      if (!studentGrades[testUid]) return;
      
      const stats = studentGrades[testUid];
      
      // Analizar cada pregunta
      if (test.respuestas && Array.isArray(test.respuestas)) {
        test.respuestas.forEach(r => {
          if (!r.criterio) return; // Exámenes antiguos que no guardaron criterio
          
          allCriterios.add(r.criterio);
          if (!stats[r.criterio]) {
            stats[r.criterio] = { aciertos: 0, fallos: 0, blancos: 0, total: 0 };
          }
          
          stats[r.criterio].total++;
          if (r.isBlanco) {
            stats[r.criterio].blancos++;
          } else if (r.isCorrect) {
            stats[r.criterio].aciertos++;
          } else {
            stats[r.criterio].fallos++;
          }
        });
      }
    });
    
    const critList = Array.from(allCriterios).sort((a,b) => a.localeCompare(b, undefined, {numeric: true}));
    
    if (critList.length === 0) {
      container.innerHTML = '<div class="empty-state">No hay datos suficientes con criterios LOMLOE.<br>Los exámenes antiguos no guardaban esta información, espera a que los alumnos realicen tests nuevos.</div>';
      return;
    }
    
    let html = `
      <table class="ranking-table" style="font-size:0.85rem;">
        <thead>
          <tr>
            <th style="position:sticky; left:0; background:var(--surface-1); z-index:2; min-width:180px;">Alumno</th>
    `;
    
    critList.forEach(c => {
      html += `<th>Crit. ${c}</th>`;
    });
    
    html += `</tr></thead><tbody>`;
    
    members.sort((a, b) => {
      const na = a.displayNameAnonymized || a.displayName || a.name || '';
      const nb = b.displayNameAnonymized || b.displayName || b.name || '';
      return na.localeCompare(nb);
    }).forEach(m => {
      const sid = m.uid || m.id || m.student_id;
      const name = m.displayNameAnonymized || m.displayName || m.name || m.email;
      html += `
        <tr>
          <td style="position:sticky; left:0; background:var(--bg-card); font-weight:bold;">${escapeHtml(name)}</td>
      `;
      
      critList.forEach(c => {
        const d = studentGrades[sid] ? studentGrades[sid][c] : null;
        if (!d) {
          html += `<td style="color:var(--text-muted); opacity:0.5;">—</td>`;
        } else {
          let score = d.aciertos - (d.fallos * 0.33);
          let grade = (score / d.total) * 10;
          if (grade < 0) grade = 0;
          
          const gradeStr = grade.toFixed(2);
          const color = grade >= 5 ? 'var(--success)' : 'var(--error)';
          
          html += `
            <td style="color:${color}; font-weight:900;" title="Aciertos: ${d.aciertos}, Fallos: ${d.fallos}, Blancos: ${d.blancos}">
              ${gradeStr}
            </td>
          `;
        }
      });
      
      html += `</tr>`;
    });
    
    html += `</tbody></table>`;
    container.innerHTML = html;
    
  } catch (err) {
    console.error('Error calculando criterios:', err);
    container.innerHTML = '<div class="alert alert-error">Error al calcular las notas por criterios.</div>';
  }
});

$('btn-close-criteria')?.addEventListener('click', () => {
  $('modal-criteria').classList.remove('modal-backdrop--visible');
});

window._deleteStudentTests = async (uid, topicId, studentName) => {
  if (confirm(`¿Seguro que deseas eliminar TODOS los intentos del test "${topicId}" para el alumno ${studentName}?`)) {
    try {
      showLoading('Eliminando exámenes...');
      await deleteStudentTopicResults(uid, topicId);
      showToast('Eliminados', `Se han borrado los intentos de teoría.`, 'success');
      loadExamsTab();
    } catch (e) {
      console.error(e);
      showToast('Error', e.message, 'error');
    } finally {
      hideLoading();
    }
  }
};

// ══════════════════════════════════════════════════════════════
//  TAB: TAREAS OFFLINE Y RÚBRICAS
// ══════════════════════════════════════════════════════════════

let offlineTasksConfig = {};
let currentClassroomTasks = [];
let editingTaskRubric = null;
let editingTaskOriginalRubric = null;

function renderModalRubricPreview(rubric, isCustomized) {
  const preview = $('edit-task-rubric-preview');
  const badge = $('edit-task-rubric-badge');
  const source = $('edit-task-rubric-source');
  const jsonText = $('edit-task-rubric-json');
  if (!preview) return;

  if (!Array.isArray(rubric) || rubric.length === 0) {
    preview.innerHTML = '<span style="color:var(--text-muted);">Sin rúbrica definida.</span>';
    if (badge) badge.textContent = '0 criterios';
    if (source) source.textContent = '';
    return;
  }

  const maxPoints = rubric.reduce((acc, crit) => acc + Math.max(...(crit.levels || []).map(l => l.points || 0), 0), 0);
  if (badge) badge.textContent = `${rubric.length} criterios | Max: ${maxPoints} pts`;
  if (source) {
    source.textContent = isCustomized ? '⚙️ Rúbrica personalizada para esta clase' : '🏛️ Rúbrica estándar de la base de datos';
  }
  if (jsonText) {
    jsonText.value = JSON.stringify(rubric, null, 2);
  }

  let html = '<div style="display:flex; flex-direction:column; gap:8px;">';
  rubric.forEach((crit, i) => {
    const critMax = Math.max(...(crit.levels || []).map(l => l.points || 0), 0);
    html += `
      <div style="background:#fff; border:1px solid #e2e8f0; border-radius:4px; padding:6px 10px;">
        <div style="font-weight:bold; color:var(--text-primary); display:flex; justify-content:space-between;">
          <span>${i + 1}. ${escapeHtml(crit.title)}</span>
          <span style="font-weight:normal; color:var(--primary); font-size:0.75rem;">${critMax} pts</span>
        </div>
        ${crit.desc ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(crit.desc)}</div>` : ''}
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
          ${(crit.levels || []).map(l => `
            <span style="background:#f1f5f9; padding:2px 6px; border-radius:3px; font-size:0.7rem; color:#475569;">
              <strong>${l.points}p</strong>: ${escapeHtml(l.desc || '')}
            </span>
          `).join('')}
        </div>
      </div>
    `;
  });
  html += '</div>';
  preview.innerHTML = html;
}

async function loadOfflineTasksTab() {
  const container = $('offline-tasks-container');
  if (!container) return;
  
  if (members.length === 0) {
     members = await getClassMembers(classData.id);
  }

  // Cargar configuración de tareas
  const configList = await getOfflineTasksConfig(classData.id);
  offlineTasksConfig = {};
  configList.forEach(data => {
    offlineTasksConfig[data.taskId] = data;
  });

  // Cargar notas offline
  const gradesList = await getClassOfflineGrades(classData.id);
  const offlineGrades = {};
  gradesList.forEach(data => {
    if (!offlineGrades[data.taskId]) offlineGrades[data.taskId] = {};
    offlineGrades[data.taskId][data.studentId] = data;
  });

  const getStudentName = (m) => (m.displayNameAnonymized || m.displayName || m.display_name_anon || m.display_name || m.name || (m.email ? m.email.split('@')[0] : 'Alumno')).trim();
  const sortedMembers = [...members].sort((a, b) => {
    return getStudentName(a).localeCompare(getStudentName(b), 'es', { sensitivity: 'base' });
  });

  const classSubject = resolveClassSubject(classData);
  currentClassroomTasks = await getClassroomTasks(classSubject);
  const tasksToDisplay = currentClassroomTasks.filter(t => (!t.subjectId || t.subjectId === classSubject) && !isGameTask(t));

  let html = `<div class="accordion-list">`;
  tasksToDisplay.forEach((task, index) => {
    const config = offlineTasksConfig[task.id] || { isActive: false, rubricPublished: false, gradesPublished: false, dueDate: '' };
    const taskRubric = getActiveRubric(task, config, OFFLINE_RUBRIC);
    const rubricCount = taskRubric.length;
    
    const displayTitle = config.customTitle || task.title;
    const displayDesc = config.customDescription || task.description;
    
    html += `
      <div class="task-accordion-item" style="border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 10px; background: var(--bg-surface); overflow:hidden;">
        <!-- Cabecera Tarea -->
        <div class="task-accordion-header" style="display:flex; justify-content:space-between; align-items:center; padding: 15px; cursor:pointer; background:#f8fafc;" data-task="${task.id}">
          <div style="flex:1;">
            <h3 style="margin:0; color:var(--primary); font-size:1.1rem; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <span class="task-expand-icon">▶️</span>
              ${index + 1}. ${escapeHtml(displayTitle)}
              <button class="btn-ghost btn-edit-task" data-task="${task.id}" style="font-size:0.9rem; padding:4px; margin-left:5px;" title="Personalizar tarea y rúbrica" onclick="event.stopPropagation()">✏️</button>
              <span class="badge" style="background:#e2e8f0; color:#475569; font-size:0.75rem;">Bloque ${task.block} | Crit ${task.crit}</span>
              <span class="badge" style="background:#e0e7ff; color:var(--primary); font-size:0.75rem;" title="${rubricCount} criterios de evaluación">📊 ${rubricCount} crit</span>
            </h3>
          </div>
          <!-- Toggle Activo -->
          <div style="display:flex; align-items:center; gap:10px;" onclick="event.stopPropagation()">
            <span style="font-size:0.9rem; color:var(--text-muted);">Visible Alumnos</span>
            <label class="toggle-switch">
              <input type="checkbox" class="offline-config-toggle" data-task="${task.id}" data-field="isActive" ${config.isActive ? 'checked' : ''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <!-- Contenido Tarea -->
        <div class="task-accordion-content" id="task-content-${task.id}" style="display:none; padding:15px; border-top:1px solid var(--border);">
          <p style="font-size:0.9rem; color:var(--text-secondary); margin-bottom:15px; white-space:pre-wrap; max-height: 80px; overflow-y:auto; border:1px solid #e2e8f0; padding:10px; border-radius:4px; background:#fff;">${escapeHtml(displayDesc)}</p>

          
          <div style="display:flex; gap:20px; margin-bottom:20px; padding:10px; background:#f1f5f9; border-radius:8px; flex-wrap:wrap; align-items:center;">
            <div style="display:flex; align-items:center; gap:10px; font-size:0.9rem;">
              <span>📅 Fecha Entrega:</span>
              <input type="date" class="form-input offline-config-date" data-task="${task.id}" value="${config.dueDate || ''}" style="padding:4px 8px; font-size:0.9rem; width:130px;">
            </div>
            <div style="display:flex; align-items:center; gap:10px; font-size:0.9rem;">
              <span>📋 Publicar Rúbrica:</span>
              <label class="toggle-switch">
                <input type="checkbox" class="offline-config-toggle" data-task="${task.id}" data-field="rubricPublished" ${config.rubricPublished ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>
            <div style="display:flex; align-items:center; gap:10px; font-size:0.9rem;">
              <span>📊 Publicar Nota:</span>
              <label class="toggle-switch">
                <input type="checkbox" class="offline-config-toggle" data-task="${task.id}" data-field="gradesPublished" ${config.gradesPublished ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>
          </div>

          <h4 style="font-size:1rem; margin-bottom:10px; color:var(--text-primary);">Alumnos</h4>
          <div style="display:flex; flex-direction:column; gap:5px;">
    `;
    
    sortedMembers.forEach(member => {
      const mUid = member.uid || member.id || member.student_id;
      const grade = offlineGrades[task.id] && (offlineGrades[task.id][mUid] || offlineGrades[task.id][member.uid] || offlineGrades[task.id][member.id]);
      const hasGrade = grade && typeof grade.finalGrade === 'number';
      const gradeColor = !hasGrade ? 'var(--text-muted)' : (grade.finalGrade >= 5 ? 'var(--success)' : 'var(--danger)');
      const mName = getStudentName(member);
      
      html += `
            <div style="border:1px solid #e2e8f0; border-radius:6px; overflow:hidden;">
              <div class="student-accordion-header" style="padding:10px 15px; background:${hasGrade ? '#f0fdf4' : '#fff'}; display:flex; justify-content:space-between; align-items:center; cursor:pointer;" data-task="${task.id}" data-uid="${mUid}">
                <div style="display:flex; align-items:center; gap:10px;">
                  <span class="student-expand-icon" style="font-size:0.8rem; color:#94a3b8;">▶️</span>
                  <span style="font-weight:bold;">${escapeHtml(mName)}</span>
                </div>
                <span style="font-weight:bold; color:${gradeColor};">
                  ${hasGrade ? grade.finalGrade.toFixed(2) : 'Sin evaluar'}
                </span>
              </div>
              <div class="student-accordion-content" id="student-rubric-${task.id}-${mUid}" style="display:none; padding:15px; border-top:1px solid #e2e8f0; background:#f8fafc;">
                <div style="text-align:center;"><div class="spinner"></div></div>
              </div>
            </div>
      `;
    });
    
    html += `
          </div>
        </div>
      </div>
    `;
  });
  html += `</div>`;
  
  container.innerHTML = html;

  // Eventos de Toggles de Configuración
  $$('.offline-config-toggle').forEach(el => {
    el.addEventListener('change', async (e) => {
      const taskId = e.target.dataset.task;
      const field = e.target.dataset.field;
      const value = e.target.checked;
      
      try {
        const task = (currentClassroomTasks || []).find(t => t.id === taskId);
        const title = offlineTasksConfig[taskId]?.customTitle || offlineTasksConfig[taskId]?.title || task?.title || `Tarea ${taskId}`;
        const description = offlineTasksConfig[taskId]?.customDescription || offlineTasksConfig[taskId]?.description || task?.description || '';
        const res = await upsertOfflineTaskConfig(classData.id, taskId, { [field]: value, title, description });
        offlineTasksConfig[taskId] = { ...(offlineTasksConfig[taskId] || {}), ...res, [field]: value };
        showToast('Guardado', 'Configuración actualizada', 'success', 1500);
      } catch(err) {
        e.target.checked = !value;
        showToast('Error', err.message, 'error');
      }
    });
  });

  // Evento para Fecha de Entrega
  $$('.offline-config-date').forEach(el => {
    el.addEventListener('change', async (e) => {
      const taskId = e.target.dataset.task;
      const value = e.target.value;
      
      try {
        const task = (currentClassroomTasks || []).find(t => t.id === taskId);
        const title = offlineTasksConfig[taskId]?.customTitle || offlineTasksConfig[taskId]?.title || task?.title || `Tarea ${taskId}`;
        const description = offlineTasksConfig[taskId]?.customDescription || offlineTasksConfig[taskId]?.description || task?.description || '';
        const res = await upsertOfflineTaskConfig(classData.id, taskId, { dueDate: value, title, description });
        offlineTasksConfig[taskId] = { ...(offlineTasksConfig[taskId] || {}), ...res, dueDate: value };
        showToast('Guardado', 'Fecha de entrega actualizada', 'success', 1500);
      } catch(err) {
        showToast('Error', err.message, 'error');
      }
    });
  });

  // Eventos para expandir tareas
  $$('.task-accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const taskId = header.dataset.task;
      const content = $(`task-content-${taskId}`);
      const icon = header.querySelector('.task-expand-icon');
      if (content.style.display === 'none') {
        content.style.display = 'block';
        icon.textContent = '🔽';
      } else {
        content.style.display = 'none';
        icon.textContent = '▶️';
      }
    });
  });

  // Evento Editar Tarea
  $$('.btn-edit-task').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const taskId = btn.dataset.task;
      const classSubject = resolveClassSubject(classData);
      const subjectCatalog = CLASSROOM_TASKS_BY_SUBJECT[classSubject] || [];
      const task = currentClassroomTasks.find(t => t.id === taskId) || subjectCatalog.find(t => t.id === taskId) || CLASSROOM_TASKS.find(t => t.id === taskId);
      const config = offlineTasksConfig[taskId] || {};
      
      $('edit-task-id').value = taskId;
      $('edit-task-title').value = config.customTitle || task.title;
      $('edit-task-desc').value = config.customDescription || task.description;

      const activeRubric = getActiveRubric(task, config, OFFLINE_RUBRIC);
      editingTaskRubric = JSON.parse(JSON.stringify(activeRubric));
      editingTaskOriginalRubric = JSON.parse(JSON.stringify(task.rubric || task.customRubric || OFFLINE_RUBRIC));
      const isCustom = !!(config.rubric && Array.isArray(config.rubric) && config.rubric.length > 0);
      renderModalRubricPreview(editingTaskRubric, isCustom);

      $('modal-edit-task').setAttribute('aria-hidden', 'false');
    });
  });

  // Eventos para expandir alumnos
  $$('.student-accordion-header').forEach(header => {
    header.addEventListener('click', async () => {
      const taskId = header.dataset.task;
      const uid = header.dataset.uid;
      const content = $(`student-rubric-${taskId}-${uid}`);
      const icon = header.querySelector('.student-expand-icon');
      
      if (content.style.display === 'none') {
        content.style.display = 'block';
        icon.textContent = '🔽';
        if (content.querySelector('.spinner')) {
          await renderInlineRubric(taskId, uid, content);
        }
      } else {
        content.style.display = 'none';
        icon.textContent = '▶️';
      }
    });
  });

  // Botón Exportar Séneca
  const exportBtn = $('btn-export-seneca');
  if (exportBtn) {
    exportBtn.onclick = () => exportToSeneca(offlineGrades);
  }
}

async function renderInlineRubric(taskId, uid, container) {
  const classSubject = resolveClassSubject(classData);
  const taskList = currentClassroomTasks.length > 0 ? currentClassroomTasks : await getClassroomTasks(classSubject);
  const subjectCatalog = CLASSROOM_TASKS_BY_SUBJECT[classSubject] || [];
  const task = taskList.find(t => t.id === taskId) || subjectCatalog.find(t => t.id === taskId) || CLASSROOM_TASKS.find(t => t.id === taskId);
  
  let gradeData = null;
  try {
    gradeData = await getStudentOfflineGrade(classData.id, taskId, uid);
  } catch(e) {
    console.error(e);
  }

  const scores = gradeData ? (gradeData.rubricScores || {}) : {};
  const feedback = gradeData ? (gradeData.teacherFeedback || '') : '';
  
  let html = `<div class="inline-rubric-form" data-task="${taskId}" data-uid="${uid}" data-gradeid="${gradeData ? gradeData.id : ''}">`;
  
  const activeRubric = getActiveRubric(task, offlineTasksConfig[taskId], OFFLINE_RUBRIC);
  const maxRubricScore = activeRubric.reduce((acc, crit) => acc + Math.max(...crit.levels.map(l => l.points || 0), 0), 0);
  
  activeRubric.forEach(crit => {
    html += `
      <div style="margin-bottom:10px; border:1px solid #e2e8f0; border-radius:6px; overflow:hidden; background:#fff;">
        <div style="background:#f1f5f9; padding:5px 10px; font-size:0.9rem; font-weight:bold; border-bottom:1px solid #e2e8f0;">
          ${crit.title} <span style="font-weight:normal; font-size:0.8rem; color:var(--text-muted); margin-left:5px;">${crit.desc}</span>
        </div>
        <div style="display:flex;">
    `;
    crit.levels.forEach(lvl => {
      const selected = scores[crit.id] === lvl.points;
      html += `
          <label style="flex:1; display:flex; flex-direction:column; align-items:center; padding:5px; border-right:1px solid #f1f5f9; cursor:pointer; background:${selected ? '#e0e7ff' : 'transparent'};">
            <input type="radio" name="rubric_${taskId}_${uid}_${crit.id}" value="${lvl.points}" ${selected ? 'checked' : ''} style="margin-bottom:5px;">
            <span style="font-size:0.8rem; text-align:center;">${lvl.desc}</span>
            <span style="font-size:0.75rem; font-weight:bold; color:var(--primary);">${lvl.points} pts</span>
          </label>
      `;
    });
    html += `</div></div>`;
  });
  
  html += `
    <div style="margin-top:15px;">
      <label class="form-label" style="font-size:0.9rem;">Comentarios / Feedback:</label>
      <textarea class="form-input rubric-feedback-input" rows="2" style="width:100%; resize:vertical;">${escapeHtml(feedback)}</textarea>
    </div>
    <div style="margin-top:15px; display:flex; justify-content:flex-end; align-items:center; gap:15px;">
      <span style="font-weight:bold; font-size:1.1rem;">Nota: <span class="rubric-live-grade">0.00</span></span>
      <button class="btn btn-primary btn--sm btn-save-inline-rubric">Guardar Calificación</button>
    </div>
  </div>`;
  
  container.innerHTML = html;
  
  // Logic
  const form = container.querySelector('.inline-rubric-form');
  const gradeSpan = form.querySelector('.rubric-live-grade');
  
  const updateInlineGrade = () => {
    let sum = 0;
    activeRubric.forEach(crit => {
      const checked = form.querySelector(`input[name="rubric_${taskId}_${uid}_${crit.id}"]:checked`);
      if (checked) {
        sum += parseFloat(checked.value);
      }
    });
    const finalGrade = maxRubricScore > 0 ? (sum / maxRubricScore) * 10 : sum;
    if (maxRubricScore !== 10 && maxRubricScore > 0) {
      gradeSpan.textContent = `${finalGrade.toFixed(2)} (${sum.toFixed(2)}/${maxRubricScore} pts)`;
    } else {
      gradeSpan.textContent = finalGrade.toFixed(2);
    }
    
    // Highlight
    form.querySelectorAll('label').forEach(lbl => {
      const radio = lbl.querySelector('input');
      if (radio && radio.checked) lbl.style.background = '#e0e7ff';
      else lbl.style.background = 'transparent';
    });
  };
  
  form.querySelectorAll('input[type="radio"]').forEach(r => r.addEventListener('change', updateInlineGrade));
  updateInlineGrade();
  
  form.querySelector('.btn-save-inline-rubric').onclick = async (e) => {
    const btn = e.target;
    btn.disabled = true;
    btn.textContent = 'Guardando...';
    
    let sum = 0, count = 0;
    const newScores = {};
    activeRubric.forEach(crit => {
      const checked = form.querySelector(`input[name="rubric_${taskId}_${uid}_${crit.id}"]:checked`);
      if (checked) {
        const val = parseFloat(checked.value);
        newScores[crit.id] = val;
        sum += val;
        count++;
      }
    });
    
    if (count !== activeRubric.length) {
      showToast('Aviso', 'Faltan criterios por evaluar', 'warning');
      btn.disabled = false;
      btn.textContent = 'Guardar Calificación';
      return;
    }
    
    const finalGrade = maxRubricScore > 0 ? Number(((sum / maxRubricScore) * 10).toFixed(2)) : sum;
    const fb = form.querySelector('.rubric-feedback-input').value.trim();
    
    try {
      const savedId = await saveOfflineGradeRubric(classData.id, taskId, uid, newScores, finalGrade, fb);
      form.dataset.gradeid = savedId;
      showToast('Guardado', 'Calificación guardada', 'success');
      
      // Update header UI
      const header = document.querySelector(`.student-accordion-header[data-task="${taskId}"][data-uid="${uid}"]`);
      if (header) {
        header.style.background = '#f0fdf4';
        header.children[1].textContent = finalGrade.toFixed(2);
        header.children[1].style.color = finalGrade >= 5 ? 'var(--success)' : 'var(--danger)';
      }
      
    } catch(err) {
      showToast('Error', err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar Calificación';
    }
  };
}

function exportToSeneca(offlineGrades) {
  const classSubject = resolveClassSubject(classData);
  const candidateTasks = (currentClassroomTasks.length > 0 ? currentClassroomTasks : (CLASSROOM_TASKS_BY_SUBJECT[classSubject] || []))
    .filter(t => !isGameTask(t));
  const activeTasks = candidateTasks.filter(t => offlineTasksConfig[t.id]?.isActive === true || offlineTasksConfig[t.id]?.is_active === true);
  const taskList = activeTasks.length > 0 ? activeTasks : candidateTasks;
  let csv = "Apellidos y Nombre;";
  taskList.forEach(t => {
    csv += `"${t.title.replace(/"/g, '""')}";`;
  });
  csv += "\n";
  
  const sortedMembers = [...members].sort((a, b) => {
    const na = (a.displayName || a.displayNameAnonymized || a.name || a.email || '').trim();
    const nb = (b.displayName || b.displayNameAnonymized || b.name || b.email || '').trim();
    return na.localeCompare(nb, 'es', { sensitivity: 'base' });
  });

  sortedMembers.forEach(m => {
    let nameToPrint = m.displayName || m.displayNameAnonymized || m.name || m.email;
    csv += `"${nameToPrint}";`;
    
    taskList.forEach(t => {
      const sid = m.uid || m.id || m.student_id;
      const grade = offlineGrades[t.id] && (offlineGrades[t.id][sid] || offlineGrades[t.id][m.uid] || offlineGrades[t.id][m.id]);
      if (grade && typeof grade.finalGrade === 'number') {
        csv += `"${grade.finalGrade.toFixed(2).replace('.', ',')}";`;
      } else {
        csv += `\"\";`;
      }
    });
    csv += "\n";
  });
  
  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.setAttribute("href", url);
  a.setAttribute("download", `Clase_${classData.name}_Seneca.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Edit Task Modal Events
if ($('btn-close-edit-task')) {
  $('btn-close-edit-task').addEventListener('click', () => $('modal-edit-task').setAttribute('aria-hidden', 'true'));
  $('btn-cancel-edit-task').addEventListener('click', () => $('modal-edit-task').setAttribute('aria-hidden', 'true'));
  $('modal-edit-task').addEventListener('click', e => {
    if (e.target === $('modal-edit-task')) $('modal-edit-task').setAttribute('aria-hidden', 'true');
  });

  // Botón Importar Rúbrica CSV
  if ($('btn-import-rubric-csv')) {
    $('btn-import-rubric-csv').addEventListener('click', () => {
      $('input-rubric-csv-file').click();
    });
    $('input-rubric-csv-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = parseClassroomRubricCSV(text);
        if (parsed && parsed.length > 0) {
          editingTaskRubric = parsed;
          renderModalRubricPreview(editingTaskRubric, true);
          showToast('Rúbrica importada', `Se han cargado ${parsed.length} criterios del CSV`, 'success');
        }
      } catch (err) {
        showToast('Error CSV', err.message, 'error');
      }
      e.target.value = '';
    });
  }

  // Botón Toggle JSON
  if ($('btn-toggle-rubric-json')) {
    $('btn-toggle-rubric-json').addEventListener('click', () => {
      const wrap = $('edit-task-rubric-json-wrap');
      if (wrap) {
        const isHidden = wrap.style.display === 'none';
        wrap.style.display = isHidden ? 'block' : 'none';
        if (isHidden && editingTaskRubric) {
          $('edit-task-rubric-json').value = JSON.stringify(editingTaskRubric, null, 2);
        }
      }
    });
  }

  // Botón Aplicar JSON
  if ($('btn-apply-rubric-json')) {
    $('btn-apply-rubric-json').addEventListener('click', () => {
      try {
        const raw = $('edit-task-rubric-json').value.trim();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          editingTaskRubric = parsed;
          renderModalRubricPreview(editingTaskRubric, true);
          showToast('JSON Aplicado', `${parsed.length} criterios actualizados`, 'success');
        } else {
          showToast('Error', 'El JSON debe ser un array de criterios válido', 'error');
        }
      } catch (err) {
        showToast('Error JSON', err.message, 'error');
      }
    });
  }

  // Botón Restaurar Rúbrica
  if ($('btn-reset-rubric')) {
    $('btn-reset-rubric').addEventListener('click', () => {
      if (editingTaskOriginalRubric) {
        editingTaskRubric = JSON.parse(JSON.stringify(editingTaskOriginalRubric));
        renderModalRubricPreview(editingTaskRubric, false);
        showToast('Restaurado', 'Rúbrica restablecida a los valores por defecto', 'info');
      }
    });
  }

  $('form-edit-task').addEventListener('submit', async (e) => {
    e.preventDefault();
    const taskId = $('edit-task-id').value;
    const customTitle = $('edit-task-title').value.trim();
    const customDescription = $('edit-task-desc').value.trim();
    
    if (!taskId) return;
    
    try {
      const updates = {
        customTitle,
        customDescription,
        title: customTitle,
        description: customDescription
      };
      if (editingTaskRubric) {
        updates.rubric = editingTaskRubric;
      }
      const res = await upsertOfflineTaskConfig(classData.id, taskId, updates);
      offlineTasksConfig[taskId] = {
        ...(offlineTasksConfig[taskId] || {}),
        ...res,
        customTitle,
        customDescription,
        rubric: editingTaskRubric,
        customRubric: editingTaskRubric
      };
      $('modal-edit-task').setAttribute('aria-hidden', 'true');
      showToast('Guardado', 'Tarea y rúbrica actualizadas en la base de datos', 'success', 1500);
      
      // Actualizar el DOM sin recargar la página (al menos el título y badges)
      const headerTitle = document.querySelector(`.task-accordion-header[data-task="${taskId}"] h3`);
      if (headerTitle) {
        const classSubject = resolveClassSubject(classData);
        const subjectCatalog = CLASSROOM_TASKS_BY_SUBJECT[classSubject] || [];
        const task = currentClassroomTasks.find(t => t.id === taskId) || subjectCatalog.find(t => t.id === taskId) || CLASSROOM_TASKS.find(t => t.id === taskId);
        const index = currentClassroomTasks.findIndex(t => t.id === taskId);
        const rubricCount = (editingTaskRubric || []).length;
        headerTitle.innerHTML = `
          <span class="task-expand-icon">▶️</span>
          ${(index >= 0 ? index : 0) + 1}. ${escapeHtml(customTitle)}
          <button class="btn-ghost btn-edit-task" data-task="${taskId}" style="font-size:0.9rem; padding:4px; margin-left:5px;" title="Personalizar tarea y rúbrica" onclick="event.stopPropagation()">✏️</button>
          <span class="badge" style="background:#e2e8f0; color:#475569; font-size:0.75rem;">Bloque ${task ? task.block : ''} | Crit ${task ? task.crit : ''}</span>
          <span class="badge" style="background:#e0e7ff; color:var(--primary); font-size:0.75rem;" title="${rubricCount} criterios de evaluación">📊 ${rubricCount} crit</span>
        `;
        
        // Update edit button listener again since we replaced HTML
        const newEditBtn = headerTitle.querySelector('.btn-edit-task');
        if (newEditBtn) {
          newEditBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            $('edit-task-id').value = taskId;
            $('edit-task-title').value = offlineTasksConfig[taskId].customTitle || (task ? task.title : '');
            $('edit-task-desc').value = offlineTasksConfig[taskId].customDescription || (task ? task.description : '');
            const activeRubric = getActiveRubric(task, offlineTasksConfig[taskId], OFFLINE_RUBRIC);
            editingTaskRubric = JSON.parse(JSON.stringify(activeRubric));
            editingTaskOriginalRubric = JSON.parse(JSON.stringify(task ? (task.rubric || task.customRubric || OFFLINE_RUBRIC) : OFFLINE_RUBRIC));
            const isCustom = !!(offlineTasksConfig[taskId]?.rubric && Array.isArray(offlineTasksConfig[taskId]?.rubric) && offlineTasksConfig[taskId]?.rubric.length > 0);
            renderModalRubricPreview(editingTaskRubric, isCustom);
            $('modal-edit-task').setAttribute('aria-hidden', 'false');
          });
        }
      }
      
      const contentDesc = document.querySelector(`#task-content-${taskId} p`);
      if (contentDesc) {
        contentDesc.innerHTML = escapeHtml(customDescription);
      }
      
    } catch(err) {
      showToast('Error', err.message, 'error');
    }
  });
}

// ══════════════════════════════════════════════════════════════
//  TAB: MATRIZ DE CRITERIOS (PROGRAMACIÓN DIDÁCTICA)
// ══════════════════════════════════════════════════════════════

let matrixWorkingMapping = null;
let matrixAutoSaveTimeout = null;

async function loadCurriculumMatrixTab() {
  const container = $('curriculum-matrix-table-container');
  if (!container || !classData) return;

  const classSubject = resolveClassSubject(classData);
  const classLevel = classSubject === 'tic2'
    ? '2'
    : classSubject === 'fyq3'
      ? '3'
      : ((classData.level && classData.level.includes('2')) ? '2' : (classData.level && classData.level.includes('3')) ? '3' : '1');

  // Inicializar mapping de trabajo a partir de la clase (o vacío para usar genérico)
  if (!matrixWorkingMapping) {
    const rawMapping = classData.criteriaMapping || classData.criteria_mapping || {};
    matrixWorkingMapping = JSON.parse(JSON.stringify(rawMapping));
  }

  const allCriteria = getCurriculumCriteria(classSubject, classLevel);
  const allActivities = getCurriculumActivities(classSubject, classLevel);

  // Poblar selector de bloques si está vacío
  const blockSelect = $('matrix-filter-block');
  if (blockSelect && blockSelect.options.length <= 1) {
    const blocks = Array.from(new Set(allCriteria.map(c => c.block).filter(Boolean))).sort();
    blocks.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      blockSelect.appendChild(opt);
    });
  }

  updateMatrixStatusBadge();

  function updateMatrixStatusBadge() {
    const badge = $('matrix-status-badge');
    if (!badge) return;
    const isCustom = hasCustomMapping({ criteriaMapping: matrixWorkingMapping });
    if (isCustom) {
      badge.textContent = '🟡 Programación Personalizada (Aula)';
      badge.style.background = '#fef3c7';
      badge.style.color = '#92400e';
    } else {
      badge.textContent = '🟢 Programación Genérica (LOMLOE)';
      badge.style.background = '#d1fae5';
      badge.style.color = '#065f46';
    }
  }

  function renderMatrix() {
    const typeFilter = $('matrix-filter-type')?.value || 'all';
    const blockFilter = $('matrix-filter-block')?.value || 'all';
    const searchQuery = ($('matrix-search')?.value || '').trim().toLowerCase();

    const effective = getEffectiveCriteriaMapping(classSubject, classLevel, matrixWorkingMapping);

    // Filtrar actividades
    let activities = allActivities.filter(a => {
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (searchQuery) {
        const matchesAct = a.name.toLowerCase().includes(searchQuery) || a.typeLabel.toLowerCase().includes(searchQuery);
        const matchesCrit = allCriteria.some(c =>
          (c.crit.toLowerCase().includes(searchQuery) || c.text.toLowerCase().includes(searchQuery)) &&
          (effective[a.key] || []).includes(c.crit)
        );
        if (!matchesAct && !matchesCrit) return false;
      }
      return true;
    });

    // Filtrar criterios
    let criteria = allCriteria.filter(c => {
      if (blockFilter !== 'all' && c.block !== blockFilter) return false;
      if (searchQuery) {
        const matchesCrit = (c.crit || '').toLowerCase().includes(searchQuery) ||
                            (c.text || '').toLowerCase().includes(searchQuery) ||
                            (c.block || '').toLowerCase().includes(searchQuery);
        const matchesLinkedAct = activities.some(a =>
          a.name.toLowerCase().includes(searchQuery) && (effective[a.key] || []).includes(c.crit)
        );
        if (!matchesCrit && !matchesLinkedAct) return false;
      }
      return true;
    });

    if (criteria.length === 0 || activities.length === 0) {
      container.innerHTML = `
        <div style="padding:40px; text-align:center; color:var(--text-muted);">
          <span style="font-size:2rem; display:block; margin-bottom:10px;">🔍</span>
          No se encontraron criterios o actividades que coincidan con los filtros seleccionados.
        </div>
      `;
      return;
    }

    // Recuentos
    const actCounts = {};
    activities.forEach(a => {
      actCounts[a.key] = (effective[a.key] || []).length;
    });

    const critCounts = {};
    criteria.forEach(c => {
      critCounts[c.crit] = 0;
      activities.forEach(a => {
        if ((effective[a.key] || []).includes(c.crit)) {
          critCounts[c.crit]++;
        }
      });
    });

    let html = `
      <table class="matrix-table">
        <thead>
          <tr>
            <th class="matrix-corner-th" style="text-align:left;">
              <div style="font-weight:700; color:var(--text-primary); font-size:0.9rem;">Criterio LOMLOE</div>
              <div style="font-size:0.75rem; color:var(--text-muted); font-weight:normal;">${criteria.length} criterios · ${activities.length} actividades</div>
            </th>
            ${activities.map(a => {
              const pillClass = a.type === 'game' ? 'pill-game' : a.type === 'test' ? 'pill-test' : 'pill-task';
              return `
                <th class="matrix-th-activity" title="${escapeHtml(a.name)}">
                  <div class="activity-card-header">
                    <span class="activity-type-pill ${pillClass}">${a.typeLabel}</span>
                    <span style="font-size:1.3rem;">${a.icon}</span>
                    <span style="font-weight:600; font-size:0.8rem; line-height:1.2; word-break:break-word; max-width:130px;">
                      ${escapeHtml(a.name.length > 25 ? a.name.substring(0, 23) + '…' : a.name)}
                    </span>
                  </div>
                </th>
              `;
            }).join('')}
            <th class="matrix-corner-right-th">Total Act.</th>
          </tr>
        </thead>
        <tbody>
    `;

    criteria.forEach(c => {
      const critTotal = critCounts[c.crit] || 0;
      html += `
        <tr data-crit-row="${c.crit}">
          <th class="matrix-col-crit" title="${escapeHtml(c.text)}">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
              <strong style="color:var(--primary); font-size:0.95rem;">CE ${c.crit}</strong>
              <span class="badge" style="font-size:0.7rem; padding:2px 6px; background:#f1f5f9; color:#475569;">${escapeHtml(c.block)}</span>
            </div>
            <div style="font-size:0.78rem; color:var(--text-secondary); line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
              ${escapeHtml(c.text)}
            </div>
          </th>
          ${activities.map(a => {
            const assigned = (effective[a.key] || []).includes(c.crit);
            return `
              <td class="matrix-cell ${assigned ? 'cell-active' : ''}" data-act-key="${a.key}" data-crit="${c.crit}" title="Asignar CE ${c.crit} a ${escapeHtml(a.name)}">
                <input type="checkbox" class="matrix-checkbox" data-act-key="${a.key}" data-crit="${c.crit}" ${assigned ? 'checked' : ''}>
              </td>
            `;
          }).join('')}
          <td class="matrix-col-total">
            <span class="badge-count ${critTotal > 0 ? 'badge-count-1' : 'badge-count-0'}" id="row-count-${c.crit.replace(/\./g, '_')}">${critTotal}</span>
          </td>
        </tr>
      `;
    });

    html += `
        </tbody>
        <tfoot>
          <tr class="matrix-footer-tr">
            <th class="matrix-footer-corner-left" style="text-align:left; padding:10px 12px;">
              <div style="font-weight:700;">Criterios asignados</div>
              <div style="font-size:0.75rem; color:var(--text-muted); font-weight:normal;">1 óptimo · >1 excepción</div>
            </th>
            ${activities.map(a => {
              const count = actCounts[a.key] || 0;
              const badgeClass = count === 1 ? 'badge-count-1' : count > 1 ? 'badge-count-multi' : 'badge-count-0';
              const cleanId = a.key.replace(/[:.]/g, '_');
              return `
                <td style="padding:10px 8px;">
                  <span class="badge-count ${badgeClass}" id="col-count-${cleanId}">${count}</span>
                </td>
              `;
            }).join('')}
            <td class="matrix-footer-corner-right" id="matrix-grand-total">
              ${Object.values(critCounts).reduce((acc, cur) => acc + cur, 0)}
            </td>
          </tr>
        </tfoot>
      </table>
    `;

    container.innerHTML = html;
    bindMatrixCellEvents(activities, criteria);
  }

  function bindMatrixCellEvents(activities, criteria) {
    const cells = container.querySelectorAll('.matrix-cell');
    cells.forEach(td => {
      td.addEventListener('click', (e) => {
        const checkbox = td.querySelector('input.matrix-checkbox');
        if (e.target !== checkbox) {
          checkbox.checked = !checkbox.checked;
        }
        handleToggle(checkbox.dataset.actKey, checkbox.dataset.crit, checkbox.checked, td, activities, criteria);
      });
    });
  }

  function handleToggle(actKey, critCode, isChecked, td, activities, criteria) {
    if (td) {
      if (isChecked) td.classList.add('cell-active');
      else td.classList.remove('cell-active');
    }

    // Inicializar si aún no tiene sobreescritura
    if (!matrixWorkingMapping[actKey]) {
      const generic = getEffectiveCriteriaMapping(classSubject, classLevel, null);
      matrixWorkingMapping[actKey] = [...(generic[actKey] || [])];
    }

    let list = matrixWorkingMapping[actKey] || [];
    if (isChecked) {
      if (!list.includes(critCode)) list.push(critCode);
    } else {
      list = list.filter(c => c !== critCode);
    }
    matrixWorkingMapping[actKey] = list;

    // Actualizar recuento de columna
    const colCountEl = $(`col-count-${actKey.replace(/[:.]/g, '_')}`);
    if (colCountEl) {
      const newCount = list.length;
      colCountEl.textContent = newCount;
      colCountEl.className = `badge-count ${newCount === 1 ? 'badge-count-1' : newCount > 1 ? 'badge-count-multi' : 'badge-count-0'}`;
    }

    // Actualizar recuento de fila
    const effective = getEffectiveCriteriaMapping(classSubject, classLevel, matrixWorkingMapping);
    const rowCountEl = $(`row-count-${critCode.replace(/\./g, '_')}`);
    if (rowCountEl) {
      let rCount = 0;
      activities.forEach(a => {
        if ((effective[a.key] || []).includes(critCode)) rCount++;
      });
      rowCountEl.textContent = rCount;
      rowCountEl.className = `badge-count ${rCount > 0 ? 'badge-count-1' : 'badge-count-0'}`;
    }

    // Actualizar gran total
    const grandTotalEl = $('matrix-grand-total');
    if (grandTotalEl) {
      let total = 0;
      activities.forEach(a => {
        total += (effective[a.key] || []).length;
      });
      grandTotalEl.textContent = total;
    }

    updateMatrixStatusBadge();

    // Debounced auto-save
    if (matrixAutoSaveTimeout) clearTimeout(matrixAutoSaveTimeout);
    matrixAutoSaveTimeout = setTimeout(() => {
      saveMatrixChanges(true);
    }, 2500);
  }

  // Filtros
  const filterType = $('matrix-filter-type');
  if (filterType) filterType.onchange = () => renderMatrix();

  const filterBlock = $('matrix-filter-block');
  if (filterBlock) filterBlock.onchange = () => renderMatrix();

  const searchInput = $('matrix-search');
  if (searchInput) searchInput.oninput = () => renderMatrix();

  // Guardar manual
  const saveBtn = $('btn-save-matrix');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      await saveMatrixChanges(false);
    };
  }

  // Reset a genérica
  const resetBtn = $('btn-reset-matrix');
  if (resetBtn) {
    resetBtn.onclick = async () => {
      if (!confirm('¿Restablecer la programación de esta clase a los valores genéricos de la normativa? Se descartarán las modificaciones personalizadas de este aula.')) {
        return;
      }
      try {
        showLoading();
        const preservedGroups = classData.criteriaMapping?.__student_groups;
        const preservedNames = classData.criteriaMapping?.__student_name_overrides;
        matrixWorkingMapping = {};
        const newMapping = {};
        if (preservedGroups) newMapping.__student_groups = preservedGroups;
        if (preservedNames) newMapping.__student_name_overrides = preservedNames;
        await updateClass(classData.id, { criteriaMapping: newMapping });
        classData.criteriaMapping = newMapping;
        hideLoading();
        showToast('Restablecido', 'Programación restablecida a la genérica LOMLOE', 'success');
        updateMatrixStatusBadge();
        renderMatrix();
      } catch (err) {
        hideLoading();
        showToast('Error', err.message, 'error');
      }
    };
  }

  // Exportar CSV
  const exportBtn = $('btn-export-matrix-csv');
  if (exportBtn) {
    exportBtn.onclick = () => {
      const effective = getEffectiveCriteriaMapping(classSubject, classLevel, matrixWorkingMapping);
      const csv = exportCurriculumMatrixCSV(classSubject, classLevel, effective);
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `matriz_criterios_${classSubject}_${classData.name.replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  }

  async function saveMatrixChanges(isAutoSave = false) {
    try {
      if (matrixAutoSaveTimeout) clearTimeout(matrixAutoSaveTimeout);
      if (!isAutoSave) showLoading();
      const preservedGroups = classData.criteriaMapping?.__student_groups;
      const preservedNames = classData.criteriaMapping?.__student_name_overrides;
      const mappingToSave = { ...matrixWorkingMapping };
      if (preservedGroups) mappingToSave.__student_groups = preservedGroups;
      if (preservedNames) mappingToSave.__student_name_overrides = preservedNames;
      await updateClass(classData.id, { criteriaMapping: mappingToSave });
      classData.criteriaMapping = mappingToSave;
      if (!isAutoSave) {
        hideLoading();
        showToast('Guardado', 'Matriz de criterios guardada correctamente', 'success');
      } else {
        showToast('Auto-guardado', 'Cambios guardados en la nube', 'info');
      }
      updateMatrixStatusBadge();
    } catch (err) {
      if (!isAutoSave) hideLoading();
      showToast('Error', err.message, 'error');
    }
  }

  renderMatrix();
}

// ══════════════════════════════════════════════════════════════
//  TAB: CUADERNO DOCENTE (EVALUACIÓN CONTINUA LOMLOE)
// ══════════════════════════════════════════════════════════════

let gradebookData = null;
let gradebookView = 'competencies'; // 'competencies' | 'criteria' | 'tasks'
let gradebookSearchQuery = '';
let gradebookStatusFilter = 'all'; // 'all' | 'passed' | 'failed' | 'pending'
let gradebookGroupFilter = 'all'; // 'all' | <group letter> | '_none_'
let gradebookTaskTypeFilter = 'all'; // 'all' | 'offline' | 'games'
let gradebookSortBy = 'apellido-asc'; // 'apellido-asc' | 'apellido-desc' | 'nombre-asc' | 'nombre-desc' | 'nota-desc' | 'nota-asc'
let gradebookControlsAttached = false;

async function loadGradebookTab() {
  const container = $('gradebook-table-container');
  if (!container || !classData) return;

  container.innerHTML = `
    <div style="text-align:center; padding:50px;">
      <div class="spinner"></div>
      <p style="margin-top:10px; color:var(--text-muted);">Calculando calificaciones y ponderación curricular...</p>
    </div>`;

  try {
    if (!members || members.length === 0) {
      members = await getClassMembers(classData.id);
    }
    decorateMembersWithClassData(members, classData.id);

    const classSubject = resolveClassSubject(classData);
    const classLevel = classSubject === 'tic2'
      ? '2'
      : classSubject === 'fyq3'
        ? '3'
        : ((classData.level && String(classData.level).includes('2')) ? '2' : (classData.level && String(classData.level).includes('3')) ? '3' : '1');

    // Recopilar IDs y alias de todos los alumnos de la clase (incluyendo legacy UIDs)
    const studentIds = members.map(m => m.id || m.uid).filter(Boolean);
    const studentIdAliases = {};
    members.forEach(m => {
      const sid = m.id || m.uid;
      if (sid) {
        studentIdAliases[sid] = [m.id, m.uid].filter(Boolean);
      }
    });

    try {
      const { getLegacyStudentIds } = await import('./common/db.js');
      await Promise.all(members.map(async m => {
        const sid = m.id || m.uid;
        if (!sid) return;
        const leg = await getLegacyStudentIds(sid);
        if (leg && leg.length > 0) {
          leg.forEach(lid => {
            if (!studentIds.includes(lid)) studentIds.push(lid);
            if (!studentIdAliases[sid].includes(lid)) studentIdAliases[sid].push(lid);
          });
        }
      }));
    } catch (_) {}

    // Cargar en paralelo: calificaciones offline, tests de repaso, partidas de juegos, assignments y config offline
    const [offlineGradesList, topicTestsRes, gamesRes, assignments, offlineTasksConfigList] = await Promise.all([
      getClassOfflineGrades(classData.id).catch(() => []),
      supabase.from('topic_test_results').select('*').in('student_id', studentIds).order('created_at', { ascending: false }),
      supabase.from('game_results').select('*').in('student_id', studentIds).order('created_at', { ascending: false }),
      getClassAssignments(classData.id).catch(() => []),
      getOfflineTasksConfig(classData.id).catch(() => [])
    ]);

    // Actualizar cache local de configuraciones de tareas offline
    offlineTasksConfig = {};
    (offlineTasksConfigList || []).forEach(data => {
      offlineTasksConfig[data.taskId] = data;
    });

    // En el cuaderno docente de una clase, deben aparecer tanto las tareas offline activas
    // como las tareas de juegos activas (habilitadas en el aula, con retos asignados o activadas)
    const catalogTasks = (currentClassroomTasks && currentClassroomTasks.length > 0)
      ? currentClassroomTasks
      : await getClassroomTasks(classSubject);

    // Identificar juegos activos de la clase
    const enabledGames = new Set((classData.enabledGames || []).map(normalizeGameId));
    const assignedGameIds = new Set((assignments || []).map(a => normalizeGameId(a.gameId || a.game_id)).filter(Boolean));
    const activeGameIds = new Set([...enabledGames, ...assignedGameIds]);

    const tasks = [];
    const addedGameIds = new Set();

    // 1. Tareas del catálogo oficial (offline activas y juegos activos)
    catalogTasks
      .filter(t => !t.subjectId || t.subjectId === classSubject)
      .forEach(t => {
        const isGame = isGameTask(t) || Boolean(getGameIdForTask(t));
        const cfg = offlineTasksConfig[t.id];
        const isOfflineConfigActive = cfg?.isActive === true || cfg?.is_active === true;

        if (!isGame) {
          // Tarea offline: debe estar activa en la configuración del aula
          if (isOfflineConfigActive) {
            tasks.push({
              ...t,
              title: cfg?.customTitle || t.title,
              description: cfg?.customDescription || t.description,
              rubric: cfg?.rubric || t.rubric || t.customRubric || OFFLINE_RUBRIC,
              customRubric: cfg?.rubric || t.customRubric || OFFLINE_RUBRIC,
              isGame: false
            });
          }
        } else {
          // Tarea de juego: activa si el juego está habilitado en clase, tiene reto asignado o está activo en config
          const gameId = getGameIdForTask(t);
          const isGameActive = isOfflineConfigActive || (gameId && activeGameIds.has(gameId));
          if (isGameActive) {
            const asg = (assignments || []).find(a => normalizeGameId(a.gameId || a.game_id) === gameId);
            tasks.push({
              ...t,
              title: cfg?.customTitle || asg?.title || t.title,
              description: cfg?.customDescription || asg?.description || t.description,
              rubric: cfg?.rubric || t.rubric || t.customRubric || OFFLINE_RUBRIC,
              customRubric: cfg?.rubric || t.customRubric || OFFLINE_RUBRIC,
              isGame: true,
              gameId: gameId || t.gameId
            });
            if (gameId) addedGameIds.add(gameId);
          }
        }
      });

    // 2. Incluir minijuegos activos de la clase que no tengan tarea predefinida en catalogTasks (ej. kanban_hero en TIC2)
    activeGameIds.forEach(gid => {
      if (!addedGameIds.has(gid)) {
        const asg = (assignments || []).find(a => normalizeGameId(a.gameId || a.game_id) === gid);
        const gameDef = GAMES[gid] || { name: gid, icon: '🎮' };
        const mappingCrits = (GENERIC_CRITERIA_MAPPING[classSubject]?.[classLevel]?.[`game:${gid}`] || []).join(', ');
        tasks.push({
          id: asg ? `asg_${asg.id}` : `game_${gid}`,
          taskId: asg ? `asg_${asg.id}` : `game_${gid}`,
          subjectId: classSubject,
          title: asg?.title || (gameDef.name ? `Juego: ${gameDef.name}` : `Juego ${gid}`),
          description: asg?.description || gameDef.description || 'Juego educativo online de la plataforma',
          block: '🎮',
          crit: mappingCrits,
          isGame: true,
          gameId: gid
        });
        addedGameIds.add(gid);
      }
    });

    const offlineGrades = {};
    (offlineGradesList || []).forEach(data => {
      const tid = data.taskId || data.task_id;
      const sid = data.studentId || data.student_id;
      if (tid && sid) {
        if (!offlineGrades[tid]) offlineGrades[tid] = {};
        offlineGrades[tid][sid] = data;
      }
    });

    const topicTestResults = topicTestsRes.data || [];
    const gameResults = gamesRes.data || [];
    const reviewTests = getSubjectReviewTests(classSubject);

    // Matriz de criterios efectiva y catálogo normativo
    const rawMapping = classData.criteriaMapping || classData.criteria_mapping || null;
    const criteriaMapping = getEffectiveCriteriaMapping(classSubject, classLevel, rawMapping);
    const criteriaList = getCurriculumCriteria(classSubject, classLevel);

    // Calcular el cuaderno docente
    gradebookData = calculateGradebook({
      members,
      tasks,
      reviewTests,
      offlineGrades,
      topicTestResults,
      gameResults,
      assignments: assignments || [],
      criteriaMapping,
      criteriaList,
      subjectId: classSubject,
      level: classLevel,
      studentIdAliases
    });

    // Actualizar Tarjetas KPI de Aula
    updateGradebookKPIs(gradebookData);

    // Adjuntar escuchadores de interfaz (búsqueda, filtros, vistas, exportación)
    attachGradebookControls();

    // Renderizar la tabla con la vista activa
    renderGradebookTable();

  } catch (err) {
    console.error('Error cargando cuaderno docente:', err);
    container.innerHTML = `
      <div class="empty-state" style="color:var(--error); padding: 30px; text-align: center;">
        ⚠️ Error al calcular el cuaderno docente.<br>
        <small style="color:var(--text-muted);">${escapeHtml(err.message)}</small>
      </div>`;
  }
}

function updateGradebookKPIs(data) {
  if (!data || !data.stats) return;
  const { stats, tasks } = data;

  // 1. Nota media del aula
  const avgEl = $('gb-stat-class-avg');
  const qualBadgeEl = $('gb-stat-qualitative-badge');
  if (avgEl && qualBadgeEl) {
    if (stats.classAverage !== null) {
      const avgRounded = stats.classAverageRounded ?? Math.round(stats.classAverage);
      avgEl.innerHTML = `${stats.classAverage.toFixed(2)} <span style="font-size:0.85rem; font-weight:700; color:var(--text-secondary); opacity:0.85;" title="Media redondeada sin decimales">(${avgRounded})</span>`;
      const q = getQualitativeGrade(stats.classAverage);
      qualBadgeEl.textContent = `${q.label} (${q.code})`;
      qualBadgeEl.className = `badge ${q.badgeClass}`;
      qualBadgeEl.style.display = 'inline-block';
    } else {
      avgEl.textContent = '—';
      qualBadgeEl.style.display = 'none';
    }
  }

  // 2. Tasa de aprobados
  const passEl = $('gb-stat-pass-rate');
  const countEl = $('gb-stat-pass-count');
  if (passEl && countEl) {
    if (stats.studentsWithGrade > 0) {
      passEl.textContent = `${stats.passRate}%`;
      const passedCount = Math.round((stats.passRate / 100) * stats.studentsWithGrade);
      countEl.textContent = `(${passedCount}/${stats.studentsWithGrade} evaluados)`;
      passEl.style.color = stats.passRate >= 75 ? 'var(--success)' : stats.passRate >= 50 ? 'var(--warning)' : 'var(--error)';
    } else {
      passEl.textContent = '—';
      countEl.textContent = '(0 evaluados)';
      passEl.style.color = 'var(--text-muted)';
    }
  }

  // 3. Criterio a reforzar
  const reinfEl = $('gb-stat-reinforce');
  if (reinfEl) {
    if (stats.criteriaToReinforce && stats.criteriaToReinforce.length > 0) {
      const topIssue = stats.criteriaToReinforce[0];
      reinfEl.textContent = `Crit. ${topIssue.crit} (${topIssue.average.toFixed(2)})`;
      reinfEl.style.color = '#b45309';
      reinfEl.title = `Criterio ${topIssue.crit}: ${topIssue.text} - Media de aula: ${topIssue.average.toFixed(2)}`;
    } else if (stats.studentsWithGrade > 0) {
      reinfEl.textContent = 'Todos superados (≥ 5.0)';
      reinfEl.style.color = 'var(--success)';
      reinfEl.title = 'Todos los criterios evaluados tienen una nota media superior a 5.0';
    } else {
      reinfEl.textContent = 'Sin datos suficientes';
      reinfEl.style.color = 'var(--text-muted)';
      reinfEl.title = '';
    }
  }

  // 4. Total actividades evaluables
  const tasksEl = $('gb-stat-tasks-count');
  if (tasksEl) {
    const gameCount = tasks.filter(t => Boolean(getGameIdForTask(t))).length;
    const normalCount = tasks.length - gameCount;
    const testsCount = data.reviewTests ? data.reviewTests.length : 0;
    tasksEl.textContent = `${data.stats.totalActivitiesCount}`;
    tasksEl.title = `${normalCount} tareas de aula, ${gameCount} juegos evaluables y ${testsCount} tests de repaso de temario`;
  }
}

function getGradeBadgeClass(grade) {
  if (grade === null || grade === undefined || isNaN(grade)) return 'gb-badge--empty';
  const n = Number(grade);
  if (n >= 9.0) return 'gb-badge--sb';
  if (n >= 7.0) return 'gb-badge--nt';
  if (n >= 6.0) return 'gb-badge--bi';
  if (n >= 5.0) return 'gb-badge--su';
  return 'gb-badge--in';
}

function renderGradeCell(grade, tooltip = '', extraClass = '', extraAttrs = '') {
  const isClickable = extraClass.includes('gb-cell-interactive');
  const badgeCls = isClickable ? 'gb-badge-clickable' : '';
  const cls = getGradeBadgeClass(grade);
  const formattedGrade = (grade !== null && grade !== undefined && !isNaN(grade)) ? Number(grade).toFixed(1) : '—';
  return `
    <td class="${extraClass}" ${extraAttrs} style="text-align:center;" title="${escapeHtml(tooltip)}">
      <span class="gb-badge-grade ${cls} ${badgeCls}">
        ${formattedGrade}
      </span>
    </td>`;
}

function renderGradebookTable() {
  const container = $('gradebook-table-container');
  if (!container || !gradebookData) return;

  const { studentRows, competencies, criteriaList, tasks } = gradebookData;

  // Sincronizar y rellenar dinámicamente selector de grupos/subclases
  const groupSelect = $('gradebook-filter-group');
  if (groupSelect && studentRows) {
    const availableGroups = Array.from(
      new Set(
        studentRows
          .map(sr => (sr.group || '').trim().toUpperCase())
          .filter(Boolean)
      )
    ).sort();

    const hasUngrouped = studentRows.some(sr => !sr.group || !sr.group.trim());

    const currentVal = gradebookGroupFilter;
    let optionsHtml = '<option value="all">Todos los grupos</option>';
    availableGroups.forEach(grp => {
      optionsHtml += `<option value="${escapeHtml(grp)}" ${currentVal === grp ? 'selected' : ''}>Grupo ${escapeHtml(grp)}</option>`;
    });
    if (availableGroups.length > 0 && hasUngrouped) {
      optionsHtml += `<option value="_none_" ${currentVal === '_none_' ? 'selected' : ''}>Sin grupo asignado</option>`;
    }

    groupSelect.innerHTML = optionsHtml;
    if (currentVal !== 'all' && currentVal !== '_none_' && !availableGroups.includes(currentVal)) {
      gradebookGroupFilter = 'all';
      groupSelect.value = 'all';
    } else {
      groupSelect.value = gradebookGroupFilter;
    }
  }

  // Filtrado de alumnos
  let filtered = studentRows.filter(sr => {
    if (gradebookSearchQuery) {
      const q = gradebookSearchQuery.toLowerCase();
      const matchName = sr.displayName.toLowerCase().includes(q);
      const matchEmail = (sr.email || '').toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }
    if (gradebookStatusFilter === 'passed') {
      if (sr.globalGrade === null || sr.globalGrade < 5.0) return false;
    }
    if (gradebookStatusFilter === 'failed') {
      if (sr.globalGrade === null || sr.globalGrade >= 5.0) return false;
    }
    if (gradebookStatusFilter === 'pending') {
      if (sr.globalGrade !== null) return false;
    }
    if (gradebookGroupFilter !== 'all') {
      if (gradebookGroupFilter === '_none_') {
        if (sr.group && sr.group.trim()) return false;
      } else {
        if ((sr.group || '').trim().toUpperCase() !== gradebookGroupFilter.toUpperCase()) {
          return false;
        }
      }
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:40px; color:var(--text-muted);">
        <p style="font-size:1.1rem; margin-bottom:8px;">🔍 No se encontraron alumnos con los filtros seleccionados.</p>
        <button type="button" class="btn btn-ghost btn--sm" id="btn-gb-clear-filters">Limpiar filtros</button>
      </div>`;
    $('btn-gb-clear-filters')?.addEventListener('click', () => {
      gradebookSearchQuery = '';
      gradebookStatusFilter = 'all';
      gradebookGroupFilter = 'all';
      gradebookTaskTypeFilter = 'all';
      gradebookSortBy = 'apellido-asc';
      if ($('gradebook-search')) $('gradebook-search').value = '';
      if ($('gradebook-filter-status')) $('gradebook-filter-status').value = 'all';
      if ($('gradebook-filter-group')) $('gradebook-filter-group').value = 'all';
      if ($('gradebook-filter-task-type')) $('gradebook-filter-task-type').value = 'all';
      if ($('gradebook-sort-by')) $('gradebook-sort-by').value = 'apellido-asc';
      renderGradebookTable();
    });
    return;
  }

  // Sincronizar selector de ordenación en barra de filtros
  if ($('gradebook-sort-by')) {
    $('gradebook-sort-by').value = gradebookSortBy;
  }

  // Ordenación de alumnos
  filtered.sort((a, b) => {
    const partsA = a.nameParts || getStudentNameParts(a);
    const partsB = b.nameParts || getStudentNameParts(b);

    const compareStrings = (s1, s2) => {
      const v1 = (s1 || '').trim();
      const v2 = (s2 || '').trim();
      const res = v1.localeCompare(v2, 'es', { numeric: true, sensitivity: 'base' });
      return res !== 0 ? res : v1.localeCompare(v2, 'es', { numeric: true });
    };

    if (gradebookSortBy === 'nombre-asc') {
      const res = compareStrings(partsA.firstName, partsB.firstName);
      return res !== 0 ? res : compareStrings(partsA.lastName, partsB.lastName);
    }
    if (gradebookSortBy === 'nombre-desc') {
      const res = compareStrings(partsB.firstName, partsA.firstName);
      return res !== 0 ? res : compareStrings(partsB.lastName, partsA.lastName);
    }
    if (gradebookSortBy === 'apellido-desc') {
      const res = compareStrings(partsB.lastName, partsA.lastName);
      return res !== 0 ? res : compareStrings(partsB.firstName, partsA.firstName);
    }
    if (gradebookSortBy === 'nota-desc') {
      if (a.globalGrade === null && b.globalGrade === null) {
        return compareStrings(partsA.lastName, partsB.lastName);
      }
      if (a.globalGrade === null) return 1;
      if (b.globalGrade === null) return -1;
      if (b.globalGrade !== a.globalGrade) {
        return b.globalGrade - a.globalGrade;
      }
      return compareStrings(partsA.lastName, partsB.lastName);
    }
    if (gradebookSortBy === 'nota-asc') {
      if (a.globalGrade === null && b.globalGrade === null) {
        return compareStrings(partsA.lastName, partsB.lastName);
      }
      if (a.globalGrade === null) return 1;
      if (b.globalGrade === null) return -1;
      if (a.globalGrade !== b.globalGrade) {
        return a.globalGrade - b.globalGrade;
      }
      return compareStrings(partsA.lastName, partsB.lastName);
    }
    // Default: 'apellido-asc'
    const res = compareStrings(partsA.lastName, partsB.lastName);
    return res !== 0 ? res : compareStrings(partsA.firstName, partsB.firstName);
  });

  const taskTypeWrap = $('gradebook-task-type-filter-wrap');
  if (taskTypeWrap) {
    taskTypeWrap.style.display = (gradebookView === 'tasks') ? 'flex' : 'none';
  }

  const isCompetencies = gradebookView === 'competencies';
  if (isCompetencies) {
    container.classList.add('is-competencies');
  } else {
    container.classList.remove('is-competencies');
  }

  let html = `<table class="gradebook-table ${isCompetencies ? 'gradebook-table--competencies' : ''}"><thead><tr>`;

  // Columna 1 fija: Alumno (con indicador interactivo de orden)
  const studentSortBadge = gradebookSortBy.startsWith('apellido')
    ? (gradebookSortBy === 'apellido-asc' ? 'Apellidos ▲' : 'Apellidos ▼')
    : (gradebookSortBy.startsWith('nombre')
      ? (gradebookSortBy === 'nombre-asc' ? 'Nombre ▲' : 'Nombre ▼')
      : '⇅');

  html += `
    <th class="gb-col-student" id="th-sort-student" style="cursor:pointer; user-select:none;" title="Haz clic para alternar ordenación por Apellidos / Nombre">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
        <span>Alumno (${filtered.length})</span>
        <span style="font-size:0.75rem; font-weight:700; color:var(--primary); background:rgba(99,102,241,0.08); padding:2px 6px; border-radius:4px;">${escapeHtml(studentSortBadge)}</span>
      </div>
    </th>`;

  // Variables para resolución de criterios en cabecera
  const classSubject = resolveClassSubject(classData);
  const classLevel = classSubject === 'tic2'
    ? '2'
    : classSubject === 'fyq3'
      ? '3'
      : ((classData.level && String(classData.level).includes('2')) ? '2' : (classData.level && String(classData.level).includes('3')) ? '3' : '1');
  const rawMapping = classData.criteriaMapping || classData.criteria_mapping || null;
  const criteriaMapping = getEffectiveCriteriaMapping(classSubject, classLevel, rawMapping);

  const displayedTasks = tasks.filter(t => {
    const isGame = isGameTask(t) || Boolean(getGameIdForTask(t));
    if (gradebookTaskTypeFilter === 'offline') return !isGame;
    if (gradebookTaskTypeFilter === 'games') return isGame;
    return true;
  });

  const displayedTests = (gradebookTaskTypeFilter === 'offline' || gradebookTaskTypeFilter === 'games')
    ? []
    : (gradebookData.reviewTests || []);

  if (gradebookView === 'competencies') {
    // Columnas de Competencias Específicas
    competencies.forEach(comp => {
      html += `
        <th class="gb-col-comp" title="${escapeHtml(comp.code + ': ' + comp.name)}">
          <div class="gb-comp-th">
            <span class="gb-comp-th__code">${escapeHtml(comp.code)}</span>
            <span class="gb-comp-th__icon">${comp.icon || '📌'}</span>
            <span class="gb-comp-th__short">${escapeHtml(comp.short || comp.name)}</span>
          </div>
        </th>`;
    });
  } else if (gradebookView === 'criteria') {
    // Columnas de Criterios
    criteriaList.forEach(c => {
      html += `
        <th title="Criterio ${escapeHtml(c.crit)}: ${escapeHtml(c.text || '')}">
          <div style="font-size:0.72rem; color:var(--primary); font-weight:700;">Crit. ${escapeHtml(c.crit)}</div>
          <div style="font-size:0.68rem; color:var(--text-muted); max-width:90px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${escapeHtml(c.block || '')}
          </div>
        </th>`;
    });
  } else {
    // Columnas de Tareas (Offline y Juegos)
    displayedTasks.forEach(t => {
      const isGame = isGameTask(t) || Boolean(getGameIdForTask(t));
      const crits = getCriteriaForTask(t, criteriaMapping);
      const critText = crits.length > 0 ? crits.join(', ') : (t.crit || '');
      const critBadge = critText ? `Crit. ${critText}` : '';
      html += `
        <th title="${escapeHtml((t.title || `Tarea ${t.id}`) + (critBadge ? ` (${critBadge})` : ''))}">
          <div style="font-size:0.68rem; text-transform:uppercase; font-weight:700; color:${isGame ? '#e11d48' : '#059669'};">
            ${isGame ? '🕹️ Juego' : '📝 Tarea Offline'}
          </div>
          <div style="font-size:0.8rem; font-weight:600; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${escapeHtml(t.title || `Tarea ${t.id}`)}
          </div>
          ${critBadge ? `
            <div style="font-size:0.7rem; color:var(--primary); font-weight:700; margin-top:2px; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(critBadge)}">
              ${escapeHtml(critBadge)}
            </div>` : ''}
        </th>`;
    });
    // Columnas de Tests de Repaso
    displayedTests.forEach(top => {
      const crits = getCriteriaForTest(top.id, criteriaMapping);
      const critText = crits.length > 0 ? crits.join(', ') : '';
      const critBadge = critText ? `Crit. ${critText}` : '';
      html += `
        <th title="Test de Repaso: ${escapeHtml(top.title || top.name)}${critBadge ? ` (${critBadge})` : ''} (Se evalúa SIEMPRE el último intento)">
          <div style="font-size:0.68rem; text-transform:uppercase; font-weight:700; color:#2563eb;">
            📖 Test Repaso
          </div>
          <div style="font-size:0.8rem; font-weight:600; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${escapeHtml(top.title || top.name)}
          </div>
          ${critBadge ? `
            <div style="font-size:0.7rem; color:#2563eb; font-weight:700; margin-top:2px; max-width:130px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(critBadge)}">
              ${escapeHtml(critBadge)}
            </div>` : ''}
        </th>`;
    });
    html += `<th style="text-align:center;">% Completadas</th>`;
  }

  const gradeSortBadge = gradebookSortBy.startsWith('nota')
    ? (gradebookSortBy === 'nota-desc' ? '▼' : '▲')
    : '⇅';

  // Columnas finales fijas: Nota Global LOMLOE y Calificación
  html += `
    <th class="gb-col-global" id="th-sort-global-grade" style="cursor:pointer; user-select:none;" title="Haz clic para alternar ordenación por Nota Global">
      <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
        <span>Nota Global</span>
        <span style="font-size:0.75rem; font-weight:700; color:var(--primary); background:rgba(99,102,241,0.08); padding:1px 5px; border-radius:4px;">${gradeSortBadge}</span>
      </div>
      <div style="font-size:0.7rem; font-weight:600; opacity:0.8;">(Dec. / Red.)</div>
    </th>
    <th class="gb-col-global">Calificación</th>
  </tr></thead><tbody>`;

  // Filas de alumnos
  filtered.forEach(sr => {
    html += `<tr data-student-id="${escapeHtml(sr.studentId)}" class="gb-student-row">`;

    // Celda alumno (clickeable)
    html += `
      <td class="gb-col-student" style="cursor:pointer;" title="Haz clic para ver la ficha completa de evolución del alumno">
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${escapeHtml(sr.photoURL)}" alt="" style="width:32px; height:32px; border-radius:50%; background:#eee;">
          <div>
            <div style="color:var(--text-primary); font-weight:bold; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span>${escapeHtml(sr.displayName)}</span>
              ${sr.group ? `<span class="badge badge--muted" style="font-size:0.7rem; font-weight:700; background:rgba(99,102,241,0.1); color:var(--primary); padding:1px 5px; border-radius:3px;" title="Grupo / Subclase ${escapeHtml(sr.group)}">Grupo ${escapeHtml(sr.group)}</span>` : ''}
              <span style="font-size:0.75rem; color:var(--text-muted); opacity:0.8;">👁️</span>
            </div>
            <small style="color:var(--text-muted); font-size:0.75rem; display:block; max-width:180px; overflow:hidden; text-overflow:ellipsis;">
              ${escapeHtml(sr.email)}
            </small>
          </div>
        </div>
      </td>`;

    if (gradebookView === 'competencies') {
      competencies.forEach(comp => {
        const cg = sr.compGrades[comp.key];
        const val = cg?.grade;
        const tip = `Clic para ver desglose de ${comp.code}: ${cg?.evaluatedCriteriaCount || 0}/${cg?.totalCriteriaCount || 0} criterios evaluados`;
        html += renderGradeCell(
          val,
          tip,
          'gb-col-comp gb-cell-interactive gb-cell-comp',
          `data-student-id="${escapeHtml(sr.studentId)}" data-comp-key="${escapeHtml(comp.key)}"`
        );
      });
    } else if (gradebookView === 'criteria') {
      criteriaList.forEach(c => {
        const crg = sr.criteriaGrades[c.crit];
        const val = crg?.grade;
        const tip = `Clic para ver tareas, juegos y tests de Crit. ${c.crit}: ${crg?.evaluatedActivitiesCount || 0}/${crg?.totalLinkedActivitiesCount || 0} actividades evaluadas`;
        html += renderGradeCell(
          val,
          tip,
          'gb-cell-interactive gb-cell-crit',
          `data-student-id="${escapeHtml(sr.studentId)}" data-crit="${escapeHtml(c.crit)}"`
        );
      });
    } else {
      displayedTasks.forEach(t => {
        const tg = sr.taskGrades[t.id];
        const val = tg?.grade;
        let tooltip = tg?.feedback || (val !== null ? 'Calificada' : 'Sin entregar');
        if (tg?.isGame) {
          if (tg?.gameScoreInfo) {
            tooltip = `${tg.feedback || 'Partida de juego'} (${tg.gameScoreInfo})`;
          } else if (val === null) {
            tooltip = 'Sin partidas registradas';
          }
        }
        html += renderGradeCell(val, tooltip);
      });
      displayedTests.forEach(top => {
        const tstg = sr.testGrades[top.id];
        const val = tstg?.grade;
        let tooltip = 'Sin realizar';
        if (val !== null && val !== undefined) {
          const dateStr = tstg.attemptDate ? formatDate({ toDate: () => new Date(tstg.attemptDate) }) : 'Fecha guardada';
          tooltip = `Último intento: ${dateStr}\nNota: ${val.toFixed(2)}/10 (${tstg.attemptsCount} intento${tstg.attemptsCount > 1 ? 's' : ''})`;
        }
        html += renderGradeCell(val, tooltip);
      });
      html += `
        <td style="text-align:center; font-weight:600;">
          <span style="font-size:0.85rem; color:${sr.progressPct >= 75 ? 'var(--success)' : sr.progressPct >= 50 ? 'var(--warning)' : 'var(--text-muted)'};">
            ${sr.progressPct}%
          </span>
          <div style="font-size:0.7rem; color:var(--text-muted);">(${sr.gradedActivitiesCount}/${sr.totalActivitiesCount})</div>
        </td>`;
    }

    // Nota Global y Badge
    if (sr.globalGrade !== null) {
      const q = sr.qualitative;
      const rounded = sr.globalGradeRounded ?? Math.round(sr.globalGrade);
      html += `
        <td class="gb-col-global" style="font-size:1.05rem; white-space:nowrap;">
          <span class="gb-badge-grade ${getGradeBadgeClass(sr.globalGrade)}" title="Nota decimal media: ${sr.globalGrade.toFixed(2)} | Nota redondeada sin decimales: ${rounded}">
            ${sr.globalGrade.toFixed(2)} <span style="font-size:0.85em; font-weight:800; opacity:0.85; margin-left:3px;">(${rounded})</span>
          </span>
        </td>
        <td class="gb-col-global">
          <span class="badge ${q.badgeClass}" style="font-size:0.78rem;">
            ${q.code} · ${q.label}
          </span>
        </td>`;
    } else {
      html += `
        <td class="gb-col-global"><span class="gb-badge-grade gb-badge--empty">—</span></td>
        <td class="gb-col-global"><span class="badge badge--muted" style="font-size:0.75rem;">Sin calificar</span></td>`;
    }

    html += `</tr>`;
  });

  html += `</tbody></table>`;

  let emptyTasksNotice = '';
  if (gradebookView === 'tasks' && tasks.length === 0) {
    emptyTasksNotice = `
      <div style="background:#f8fafc; border:1px solid #e2e8f0; color:#475569; padding:10px 16px; border-radius:6px; margin-bottom:14px; font-size:0.88rem; display:flex; align-items:center; gap:8px;">
        <span>ℹ️</span>
        <span>Actualmente no hay tareas offline visibles para los alumnos en esta clase. Puedes activar las tareas que desees evaluar en la pestaña <strong>📝 Tareas Offline</strong> con el selector <em>Visible Alumnos</em>.</span>
      </div>`;
  }

  container.innerHTML = emptyTasksNotice + html;

  // Eventos de clic en celdas de Competencias (Competencia -> Criterios)
  container.querySelectorAll('.gb-cell-comp').forEach(td => {
    td.addEventListener('click', (e) => {
      e.stopPropagation();
      const sid = td.dataset.studentId;
      const compKey = td.dataset.compKey;
      openCompetencyBreakdownModal(sid, compKey);
    });
  });

  // Eventos de clic en celdas de Criterios (Criterio -> Actividades)
  container.querySelectorAll('.gb-cell-crit').forEach(td => {
    td.addEventListener('click', (e) => {
      e.stopPropagation();
      const sid = td.dataset.studentId;
      const crit = td.dataset.crit;
      openCriterionBreakdownModal(sid, crit);
    });
  });

  // Eventos de clic en celdas de Alumno para abrir Ficha de Evolución completa
  container.querySelectorAll('tbody td.gb-col-student').forEach(td => {
    td.addEventListener('click', (e) => {
      e.stopPropagation();
      const row = td.closest('.gb-student-row');
      const sid = row?.dataset?.studentId;
      if (sid) openStudentEvolutionModal(sid);
    });
  });

  // Evento de clic en cabecera de Alumno para alternar ordenación
  container.querySelector('#th-sort-student')?.addEventListener('click', () => {
    if (gradebookSortBy === 'apellido-asc') {
      gradebookSortBy = 'apellido-desc';
    } else if (gradebookSortBy === 'apellido-desc') {
      gradebookSortBy = 'nombre-asc';
    } else if (gradebookSortBy === 'nombre-asc') {
      gradebookSortBy = 'nombre-desc';
    } else {
      gradebookSortBy = 'apellido-asc';
    }
    if ($('gradebook-sort-by')) $('gradebook-sort-by').value = gradebookSortBy;
    renderGradebookTable();
  });

  // Evento de clic en cabecera de Nota Global para alternar ordenación por nota
  container.querySelector('#th-sort-global-grade')?.addEventListener('click', () => {
    gradebookSortBy = (gradebookSortBy === 'nota-desc') ? 'nota-asc' : 'nota-desc';
    if ($('gradebook-sort-by')) $('gradebook-sort-by').value = gradebookSortBy;
    renderGradebookTable();
  });
}

function openStudentEvolutionModal(studentId) {
  if (!gradebookData || !studentId) return;
  const sr = gradebookData.studentRows.find(s => s.studentId === studentId);
  if (!sr) return;

  const modal = $('modal-student-evolution');
  if (!modal) return;

  // Header info
  $('m-evo-avatar').src = sr.photoURL;
  $('m-evo-name').innerHTML = `${escapeHtml(sr.displayName)}${sr.group ? ` <span class="badge badge--muted" style="font-size:0.75rem; font-weight:700; background:rgba(99,102,241,0.1); color:var(--primary); padding:2px 6px;">Grupo ${escapeHtml(sr.group)}</span>` : ''}`;
  $('m-evo-email').textContent = sr.email || 'Alumno de la clase';

  const q = sr.qualitative;
  const rounded = sr.globalGradeRounded ?? Math.round(sr.globalGrade);
  $('m-evo-global-grade').innerHTML = sr.globalGrade !== null
    ? `${sr.globalGrade.toFixed(2)} <span style="font-size:0.95rem; font-weight:700; color:var(--text-secondary); opacity:0.85;" title="Nota redondeada sin decimales">(${rounded})</span>`
    : '—';
  $('m-evo-qualitative-badge').textContent = `${q.label} (${q.code})`;
  $('m-evo-qualitative-badge').className = `badge ${q.badgeClass}`;

  // Progreso
  $('m-evo-progress-text').textContent = `${sr.gradedActivitiesCount} / ${sr.totalActivitiesCount} actividades (${sr.progressPct}%)`;
  $('m-evo-progress-bar').style.width = `${sr.progressPct}%`;
  $('m-evo-progress-bar').style.background = sr.progressPct >= 75 ? 'var(--success)' : sr.progressPct >= 50 ? 'var(--warning)' : 'var(--primary)';

  // Competencias Específicas
  const compListContainer = $('m-evo-competencies-list');
  compListContainer.innerHTML = gradebookData.competencies.map(comp => {
    const cg = sr.compGrades[comp.key];
    const val = cg?.grade;
    const hasGrade = val !== null && val !== undefined;
    const pct = hasGrade ? Math.round(val * 10) : 0;
    const color = hasGrade ? (val >= 7 ? 'var(--success)' : val >= 5 ? 'var(--warning)' : 'var(--error)') : '#94a3b8';
    const qCe = getQualitativeGrade(val);

    return `
      <div class="comp-bar-item">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span>${comp.icon || '📌'}</span>
            <strong>${escapeHtml(comp.code)}: ${escapeHtml(comp.name)}</strong>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:0.8rem; color:var(--text-muted);">${cg?.evaluatedCriteriaCount || 0}/${cg?.totalCriteriaCount || 0} criterios</span>
            <span style="font-size:1.05rem; font-weight:800; color:${color};">${hasGrade ? val.toFixed(2) : '—'}</span>
            <span class="badge ${qCe.badgeClass}" style="font-size:0.7rem;">${qCe.code}</span>
          </div>
        </div>
        <div style="width:100%; height:6px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
          <div style="height:100%; width:${pct}%; background:${color}; transition: width 0.3s ease;"></div>
        </div>
      </div>`;
  }).join('');

  // Criterios de Evaluación
  const passedCount = sr.criteriaPassed;
  const failedCount = sr.criteriaFailed;
  const totalCriteria = gradebookData.criteriaList.length;
  const pendingCount = totalCriteria - (passedCount + failedCount);

  $('m-evo-crit-passed-badge').textContent = `✅ ${passedCount} Adquiridos`;
  $('m-evo-crit-failed-badge').textContent = `⚠️ ${failedCount} En desarrollo`;
  $('m-evo-crit-pending-badge').textContent = `⏳ ${pendingCount} Sin evaluar`;

  const chipsContainer = $('m-evo-criteria-chips');
  chipsContainer.innerHTML = gradebookData.criteriaList.map(c => {
    const crg = sr.criteriaGrades[c.crit];
    const val = crg?.grade;
    let chipClass = 'crit-chip--pending';
    let icon = '⏳';
    let gradeText = 'Sin nota';

    if (val !== null && val !== undefined) {
      if (val >= 5.0) {
        chipClass = 'crit-chip--passed';
        icon = '✅';
        gradeText = val.toFixed(1);
      } else {
        chipClass = 'crit-chip--failed';
        icon = '⚠️';
        gradeText = val.toFixed(1);
      }
    }

    return `
      <div class="crit-chip ${chipClass}" title="Crit. ${escapeHtml(c.crit)}: ${escapeHtml(c.text || '')} (Bloque: ${escapeHtml(c.block || '')})">
        <span>${icon}</span>
        <strong>Crit. ${escapeHtml(c.crit)}</strong>
        <span>(${gradeText})</span>
      </div>`;
  }).join('');

  // Desglose de Actividades (Tareas de aula, juegos y tests de repaso)
  const tasksTbody = $('m-evo-tasks-tbody');
  const classSubject = resolveClassSubject(classData);
  const classLevel = classSubject === 'tic2'
    ? '2'
    : classSubject === 'fyq3'
      ? '3'
      : ((classData.level && String(classData.level).includes('2')) ? '2' : (classData.level && String(classData.level).includes('3')) ? '3' : '1');
  const rawMapping = classData.criteriaMapping || classData.criteria_mapping || null;
  const criteriaMapping = getEffectiveCriteriaMapping(classSubject, classLevel, rawMapping);

  const taskRowsHtml = gradebookData.tasks.length === 0
    ? `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:16px;">No hay tareas offline ni tareas de juegos activas en esta clase</td></tr>`
    : gradebookData.tasks.map(t => {
    const tg = sr.taskGrades[t.id];
    const val = tg?.grade;
    const hasGrade = val !== null && val !== undefined;
    const crits = getCriteriaForTask(t, criteriaMapping);
    const isGame = isGameTask(t) || Boolean(getGameIdForTask(t));

    let sourceNote = '';
    if (tg?.source === 'teacher_rubric') {
      sourceNote = '<span class="badge badge--ghost" style="font-size:0.65rem; color:#6366f1; margin-left:6px;">Rúbrica docente</span>';
    } else if (tg?.source === 'game_result') {
      sourceNote = '<span class="badge badge--ghost" style="font-size:0.65rem; color:#e11d48; margin-left:6px;">Partida juego</span>';
    }

    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <span>${isGame ? '🕹️' : '📝'}</span>
            <div>
              <strong>${escapeHtml(t.title || `Tarea ${t.id}`)}</strong>
              ${sourceNote}
            </div>
          </div>
        </td>
        <td style="text-align:center;">
          ${crits.length > 0 
            ? crits.map(cr => `<span class="badge badge--ghost" style="font-size:0.7rem; margin:1px;">${escapeHtml(cr)}</span>`).join('') 
            : '<span style="color:var(--text-muted); font-size:0.75rem;">—</span>'}
        </td>
        <td style="text-align:center;">
          ${hasGrade 
            ? `<span class="gb-badge-grade ${getGradeBadgeClass(val)}">${val.toFixed(2)}</span>` 
            : '<span class="gb-badge-grade gb-badge--empty">Sin calificar</span>'}
        </td>
        <td style="color:var(--text-secondary); font-size:0.8rem;">
          ${tg?.feedback ? escapeHtml(tg.feedback) : '<span style="color:var(--text-muted); font-style:italic;">Sin comentarios</span>'}
        </td>
      </tr>`;
  }).join('');

  const testRowsHtml = (gradebookData.reviewTests || []).map(top => {
    const tstg = sr.testGrades[top.id];
    const val = tstg?.grade;
    const hasGrade = val !== null && val !== undefined;
    const crits = getCriteriaForTest(top.id, criteriaMapping);
    const dateStr = tstg?.attemptDate ? formatDate({ toDate: () => new Date(tstg.attemptDate) }) : '';

    return `
      <tr style="background:rgba(59, 130, 246, 0.03);">
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <span>📖</span>
            <div>
              <strong>Test: ${escapeHtml(top.title || top.name)}</strong>
              <span class="badge badge--ghost" style="font-size:0.65rem; color:#2563eb; margin-left:6px;">Test Repaso</span>
            </div>
          </div>
        </td>
        <td style="text-align:center;">
          ${crits.length > 0 
            ? crits.map(cr => `<span class="badge badge--ghost" style="font-size:0.7rem; margin:1px;">${escapeHtml(cr)}</span>`).join('') 
            : '<span style="color:var(--text-muted); font-size:0.75rem;">—</span>'}
        </td>
        <td style="text-align:center;">
          ${hasGrade 
            ? `<span class="gb-badge-grade ${getGradeBadgeClass(val)}">${val.toFixed(2)}</span>` 
            : '<span class="gb-badge-grade gb-badge--empty">Sin realizar</span>'}
        </td>
        <td style="color:var(--text-secondary); font-size:0.8rem;">
          ${hasGrade 
            ? `Último intento: ${escapeHtml(dateStr)} (${tstg.attemptsCount} intento${tstg.attemptsCount > 1 ? 's' : ''})${val < 5 ? ' · <span style="color:#b45309; font-weight:600;">No computa en criterios (&lt; 5)</span>' : ''}` 
            : '<span style="color:var(--text-muted); font-style:italic;">Sin intentos registrados</span>'}
        </td>
      </tr>`;
  }).join('');

  tasksTbody.innerHTML = taskRowsHtml + testRowsHtml;

  modal.classList.add('modal-backdrop--visible');
}

function attachGradebookControls() {
  if (gradebookControlsAttached) return;
  gradebookControlsAttached = true;

  // View Switcher Buttons
  const viewBtns = document.querySelectorAll('.gradebook-view-btn');
  viewBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      viewBtns.forEach(b => b.classList.remove('gradebook-view-btn--active'));
      btn.classList.add('gradebook-view-btn--active');
      gradebookView = btn.dataset.view;
      renderGradebookTable();
    });
  });

  // Búsqueda
  $('gradebook-search')?.addEventListener('input', (e) => {
    gradebookSearchQuery = e.target.value.trim();
    renderGradebookTable();
  });

  // Filtro estado
  $('gradebook-filter-status')?.addEventListener('change', (e) => {
    gradebookStatusFilter = e.target.value;
    renderGradebookTable();
  });

  // Filtro de grupo / clase
  $('gradebook-filter-group')?.addEventListener('change', (e) => {
    gradebookGroupFilter = e.target.value;
    renderGradebookTable();
  });

  // Filtro tipo de actividad (offline vs juegos)
  $('gradebook-filter-task-type')?.addEventListener('change', (e) => {
    gradebookTaskTypeFilter = e.target.value;
    renderGradebookTable();
  });

  // Selector de ordenación de alumnos
  $('gradebook-sort-by')?.addEventListener('change', (e) => {
    gradebookSortBy = e.target.value;
    renderGradebookTable();
  });

  // Exportar CSV
  $('btn-gradebook-export-csv')?.addEventListener('click', () => {
    if (!gradebookData) return;
    const classSubject = resolveClassSubject(classData);
    const csv = exportGradebookCSV(gradebookData, gradebookView);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `cuaderno_${classSubject}_${gradebookView}_${classData.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // Imprimir
  $('btn-gradebook-print')?.addEventListener('click', () => {
    window.print();
  });

  // Cerrar Modal Ficha
  const modal = $('modal-student-evolution');
  $('btn-close-evolution-modal')?.addEventListener('click', () => {
    modal.classList.remove('modal-backdrop--visible');
  });
  $('btn-close-evolution-modal-footer')?.addEventListener('click', () => {
    modal.classList.remove('modal-backdrop--visible');
  });
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('modal-backdrop--visible');
  });

  // Cerrar Modal Desglose Drill-Down
  const bdModal = $('modal-gradebook-breakdown');
  const closeBdModal = () => bdModal?.classList.remove('modal-backdrop--visible');
  $('btn-close-bd-modal')?.addEventListener('click', closeBdModal);
  $('btn-close-bd-modal-footer')?.addEventListener('click', closeBdModal);
  bdModal?.addEventListener('click', (e) => {
    if (e.target === bdModal) closeBdModal();
  });
}

function openCompetencyBreakdownModal(studentId, compKey) {
  if (!gradebookData || !studentId || !compKey) return;
  const sr = gradebookData.studentRows.find(s => s.studentId === studentId);
  if (!sr) return;
  const comp = (gradebookData.competencies || []).find(c => String(c.key) === String(compKey));
  if (!comp) return;

  const modal = $('modal-gradebook-breakdown');
  if (!modal) return;

  const cg = sr.compGrades[comp.key] || { grade: null, evaluatedCriteriaCount: 0, totalCriteriaCount: comp.criteria.length };
  const hasGrade = cg.grade !== null && cg.grade !== undefined;

  $('m-bd-avatar').src = sr.photoURL;
  $('m-bd-title').textContent = `${comp.code}: ${comp.name}`;
  $('m-bd-student-name').textContent = sr.displayName;
  $('m-bd-badge').textContent = hasGrade ? `${cg.grade.toFixed(2)} (${getQualitativeGrade(cg.grade).label})` : 'Sin calificar';
  $('m-bd-badge').className = `badge ${hasGrade ? getGradeBadgeClass(cg.grade) : 'badge--muted'}`;

  // Botón volver oculto en nivel competencia
  const backBtn = $('btn-bd-back');
  if (backBtn) backBtn.style.display = 'none';

  $('m-bd-footer-note').textContent = `ℹ️ La nota de ${comp.code} se calcula como la media de sus criterios evaluados (${cg.evaluatedCriteriaCount || 0} de ${comp.criteria.length}).`;

  let criteriaCardsHtml = '';
  (comp.criteria || []).forEach(c => {
    const crg = sr.criteriaGrades[c.crit] || { grade: null, evaluatedActivitiesCount: 0, totalLinkedActivitiesCount: 0 };
    const critHasGrade = crg.grade !== null && crg.grade !== undefined;
    const gradeClass = critHasGrade ? getGradeBadgeClass(crg.grade) : 'gb-badge--empty';
    const gradeText = critHasGrade ? crg.grade.toFixed(2) : '—';

    criteriaCardsHtml += `
      <div class="gb-breakdown-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:8px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="badge badge--primary" style="font-weight:700;">Crit. ${escapeHtml(c.crit)}</span>
              <span class="badge" style="background:#f1f5f9; color:#475569; font-size:0.75rem;">${escapeHtml(c.block || '')}</span>
            </div>
            <p style="margin:8px 0 0 0; font-size:0.88rem; color:var(--text-secondary); line-height:1.4;">
              ${escapeHtml(c.text || '')}
            </p>
          </div>
          <div style="text-align:right; flex-shrink:0;">
            <div style="font-size:0.7rem; color:var(--text-muted); text-transform:uppercase; font-weight:bold; margin-bottom:2px;">Nota Criterio</div>
            <span class="gb-badge-grade ${gradeClass}" style="font-size:1rem; padding:4px 10px;">${gradeText}</span>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #f1f5f9; padding-top:8px; margin-top:8px; font-size:0.8rem;">
          <span style="color:var(--text-muted);">
            📊 ${crg.evaluatedActivitiesCount || 0} de ${crg.totalLinkedActivitiesCount || 0} actividades evaluadas
            (${crg.evaluatedTasksCount || 0} tareas, ${crg.evaluatedTestsCount || 0} tests, ${crg.evaluatedGamesCount || 0} juegos)
          </span>
          <button type="button" class="btn btn-outline btn--sm btn-drill-crit" data-student-id="${escapeHtml(sr.studentId)}" data-crit="${escapeHtml(c.crit)}" data-comp-key="${escapeHtml(comp.key)}">
            🔍 Ver tareas de este criterio →
          </button>
        </div>
      </div>
    `;
  });

  const body = $('m-bd-body');
  body.innerHTML = `
    <div style="margin-bottom:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px; font-size:0.88rem; color:#475569;">
      <strong>Competencia Específica:</strong> ${escapeHtml(comp.name)}
      <div style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">
        Haz clic en <strong>Ver tareas de este criterio</strong> para inspeccionar los tests, minijuegos y tareas offline que determinan la nota.
      </div>
    </div>
    <div class="gb-criteria-cards-list">
      ${criteriaCardsHtml}
    </div>
  `;

  // Attach drill-down buttons to open criterion modal
  body.querySelectorAll('.btn-drill-crit').forEach(btn => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.studentId;
      const crit = btn.dataset.crit;
      const cKey = btn.dataset.compKey;
      openCriterionBreakdownModal(sid, crit, cKey);
    });
  });

  modal.classList.add('modal-backdrop--visible');
}

function openCriterionBreakdownModal(studentId, crit, fromCompKey = null) {
  if (!gradebookData || !studentId || !crit) return;
  const sr = gradebookData.studentRows.find(s => s.studentId === studentId);
  if (!sr) return;
  const c = (gradebookData.criteriaList || []).find(cr => String(cr.crit) === String(crit));
  if (!c) return;

  const modal = $('modal-gradebook-breakdown');
  if (!modal) return;

  const crg = sr.criteriaGrades[c.crit] || { grade: null, evaluatedActivitiesCount: 0, totalLinkedActivitiesCount: 0, allLinkedActivities: [] };
  const hasGrade = crg.grade !== null && crg.grade !== undefined;

  $('m-bd-avatar').src = sr.photoURL;
  $('m-bd-title').textContent = `Crit. ${c.crit}: ${c.block || 'Criterio de Evaluación'}`;
  $('m-bd-student-name').textContent = sr.displayName;
  $('m-bd-badge').textContent = hasGrade ? `${crg.grade.toFixed(2)} (${getQualitativeGrade(crg.grade).label})` : 'Sin calificar';
  $('m-bd-badge').className = `badge ${hasGrade ? getGradeBadgeClass(crg.grade) : 'badge--muted'}`;

  // Botón volver
  const backBtn = $('btn-bd-back');
  if (backBtn) {
    if (fromCompKey) {
      backBtn.style.display = 'inline-flex';
      backBtn.onclick = () => openCompetencyBreakdownModal(studentId, fromCompKey);
    } else {
      backBtn.style.display = 'none';
    }
  }

  $('m-bd-footer-note').textContent = `ℹ️ La nota del criterio se calcula como la media de las actividades evaluadas (${crg.evaluatedActivitiesCount || 0} de ${crg.totalLinkedActivitiesCount || 0}). Los tests de repaso con nota menor que 5 no computan en la media.`;

  const activities = crg.allLinkedActivities || [];
  let activitiesHtml = '';

  if (activities.length === 0) {
    activitiesHtml = `
      <div style="text-align:center; padding:32px; color:var(--text-muted); background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0;">
        <span style="font-size:1.5rem; display:block; margin-bottom:8px;">ℹ️</span>
        No hay actividades (tests, minijuegos ni tareas offline) vinculadas a este criterio en la programación didáctica.
      </div>
    `;
  } else {
    activitiesHtml = activities.map(act => {
      const actHasGrade = act.grade !== null && act.grade !== undefined;
      const isExcluded = Boolean(act.excludedFromAverage);
      const gradeClass = actHasGrade 
        ? (isExcluded ? 'gb-badge--empty' : getGradeBadgeClass(act.grade)) 
        : 'gb-badge--empty';
      const gradeText = actHasGrade ? act.grade.toFixed(2) : '—';
      let typeBadge = '';
      if (act.type === 'test') {
        typeBadge = '<span class="badge" style="background:#dbeafe; color:#1d4ed8; font-size:0.7rem;">📖 Test Repaso</span>';
        if (isExcluded) {
          typeBadge += ' <span class="badge" style="background:#fef3c7; color:#92400e; font-size:0.65rem; border:1px solid #fde68a;">No computa (&lt; 5)</span>';
        }
      } else if (act.type === 'game') {
        typeBadge = '<span class="badge" style="background:#fce7f3; color:#be185d; font-size:0.7rem;">🎮 Minijuego Online</span>';
      } else {
        typeBadge = '<span class="badge" style="background:#d1fae5; color:#065f46; font-size:0.7rem;">📝 Tarea Offline</span>';
      }

      return `
        <div class="gb-activity-item" ${isExcluded ? 'style="opacity:0.65; background:#fffbeb;"' : ''}>
          <div class="gb-activity-left">
            <span class="gb-activity-icon">${act.icon || '📌'}</span>
            <div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="gb-activity-title">${escapeHtml(act.title || '')}</span>
                ${typeBadge}
              </div>
              <div class="gb-activity-sub">${escapeHtml(act.details || '')}</div>
            </div>
          </div>
          <div style="text-align:right; flex-shrink:0;">
            <span class="gb-badge-grade ${gradeClass}" style="font-size:0.95rem; padding:4px 8px;">${gradeText}</span>
            <div style="font-size:0.68rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(act.scoreInfo || '')}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  const body = $('m-bd-body');
  body.innerHTML = `
    <div style="margin-bottom:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px 16px;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
        <span class="badge badge--primary" style="font-weight:700;">Criterio ${escapeHtml(c.crit)}</span>
        <span class="badge" style="background:#e2e8f0; color:#334155;">${escapeHtml(c.block || '')}</span>
      </div>
      <p style="margin:0; font-size:0.9rem; color:var(--text-primary); line-height:1.4;">
        ${escapeHtml(c.text || '')}
      </p>
    </div>
    <div style="margin-bottom:10px; font-weight:700; font-size:0.92rem; color:var(--text-secondary); display:flex; justify-content:space-between; align-items:center;">
      <span>🎯 Actividades vinculadas (${activities.length})</span>
      <span style="font-size:0.8rem; font-weight:normal; color:var(--text-muted);">
        ${crg.evaluatedActivitiesCount || 0} calificada${crg.evaluatedActivitiesCount !== 1 ? 's' : ''}
      </span>
    </div>
    <div class="gb-activities-list">
      ${activitiesHtml}
    </div>
  `;

  modal.classList.add('modal-backdrop--visible');
}


