export const TASK_1_DEFAULT_RUBRIC = [
  {
    id: "crit_1",
    title: "Url Entregada",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Casi Perfecto" },
      { points: 0.5, desc: "Bien" },
      { points: 0.25, desc: "Mal" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_2",
    title: "Uso avanzado del tablero kanban",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_3",
    title: "4 tareas creadas por cada miembro del grupo",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_4",
    title: "Tareas en disdintos estados",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_5",
    title: "Tareas asignadas",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_6",
    title: "Perfil correcto profesor",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_7",
    title: "Documentación entregada",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_8",
    title: "Explicación del porque ese tablero y no otro",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  },
  {
    id: "crit_9",
    title: "Preguntas sobre el tablero correctas",
    desc: "",
    levels: [
      { points: 1.0, desc: "Muy Bien" },
      { points: 0.75, desc: "Bien" },
      { points: 0.5, desc: "Puede mejorar" },
      { points: 0.25, desc: "Regular" },
      { points: 0.0, desc: "No realizado" }
    ]
  }
];

export const TASK_4_WORDPRESS_RUBRIC = [
  {
    id: "diseno",
    title: "1. Diseño personalizado (Tema y traducción)",
    desc: "Tema modificado y adaptado a la temática del podcast. Se han traducido, sustituido o eliminado los textos y widgets demo en inglés.",
    levels: [
      { points: 1.0, desc: "Muy Bien: Tema totalmente personalizado y coherente; sin partes en inglés ni contenido demo." },
      { points: 0.75, desc: "Bien: Tema personalizado y atractivo; algún detalle mínimo en inglés o residual." },
      { points: 0.5, desc: "Puede mejorar: Personalización básica o conserva varios textos en inglés y bloques demo." },
      { points: 0.25, desc: "Regular / Mal: Apenas modificado respecto a la plantilla inicial; abundante contenido en inglés." },
      { points: 0.0, desc: "No realizado: Sin personalización ni trabajo sobre el tema." }
    ]
  },
  {
    id: "logo",
    title: "2. Logo adecuado",
    desc: "Logotipo representativo del podcast/cadena, con buena calidad visual y correctamente integrado en la cabecera.",
    levels: [
      { points: 1.0, desc: "Muy Bien: Logo original, nítido, representativo y perfectamente integrado en la cabecera." },
      { points: 0.75, desc: "Bien: Logo adecuado y visible, con buena calidad gráfica aunque con margen de integración." },
      { points: 0.5, desc: "Puede mejorar: Logo genérico, poco visible o con resolución mejorable." },
      { points: 0.25, desc: "Regular / Mal: Imagen de baja calidad, pixelada o poco apropiada." },
      { points: 0.0, desc: "No realizado: No se incluye logotipo." }
    ]
  },
  {
    id: "cabecera_pie",
    title: "3. Cabecera y pie de página",
    desc: "Cabecera con menú de navegación funcional e intuitivo. Pie de página configurado con información relevante (redes, derechos, enlaces útiles).",
    levels: [
      { points: 1.0, desc: "Muy Bien: Cabecera y pie completos, navegación clara sin enlaces rotos ni contenido demo." },
      { points: 0.75, desc: "Bien: Cabecera y pie operativos con navegación clara; algún pequeño detalle por pulir." },
      { points: 0.5, desc: "Puede mejorar: Menú confuso o pie de página con widgets demo sin configurar." },
      { points: 0.25, desc: "Regular / Mal: Menú roto o incompleto; pie de página descuidado o vacío." },
      { points: 0.0, desc: "No realizado: Sin cabecera ni pie configurados." }
    ]
  },
  {
    id: "posts_miembros",
    title: "4. 2 posts por cada miembro del equipo",
    desc: "Cada miembro del equipo redacta y publica al menos 2 entradas originales sobre la temática del podcast, reflejándose su autoría individual.",
    levels: [
      { points: 1.0, desc: "Muy Bien: Todos los miembros han publicado al menos 2 entradas con su autoría individual identificada." },
      { points: 0.75, desc: "Bien: Casi todos los miembros han publicado 2 entradas (o falta 1 entrada en el total del equipo)." },
      { points: 0.5, desc: "Puede mejorar: Solo parte del equipo ha publicado o faltan varias entradas para el mínimo." },
      { points: 0.25, desc: "Regular / Mal: Muy pocas entradas publicadas o sin autoría identificable de los miembros." },
      { points: 0.0, desc: "No realizado: No se han publicado entradas." }
    ]
  },
  {
    id: "estructura_post",
    title: "5. Estructura de posts (Párrafos, imagen destacada y categoría)",
    desc: "Cada entrada cuenta con párrafos bien estructurados, imagen destacada representativa y asignación a una categoría temática.",
    levels: [
      { points: 1.0, desc: "Muy Bien: Todas las entradas tienen párrafos legibles, imagen destacada cuidada y categorías asignadas." },
      { points: 0.75, desc: "Bien: La mayoría de entradas cumplen con párrafos, imágenes y categorías con algún descuido puntual." },
      { points: 0.5, desc: "Puede mejorar: Faltan imágenes destacadas, categorías sin organizar (ej. 'Uncategorized') o textos en bloque." },
      { points: 0.25, desc: "Regular / Mal: Entradas sin estructura, sin imágenes y sin categorizar." },
      { points: 0.0, desc: "No realizado: Estructura inexistente en las entradas." }
    ]
  },
  {
    id: "paginas_estaticas",
    title: "6. Páginas de contacto, acerca de...",
    desc: "Páginas estáticas esenciales creadas y enlazadas en el menú: 'Acerca de' (presentación del equipo y del podcast) y 'Contacto' (formulario o vías de contacto).",
    levels: [
      { points: 1.0, desc: "Muy Bien: Páginas 'Acerca de' y 'Contacto' completas, redactadas, útiles y enlazadas en el menú." },
      { points: 0.75, desc: "Bien: Ambas páginas creadas y enlazadas, aunque con contenido susceptible de ampliación." },
      { points: 0.5, desc: "Puede mejorar: Solo se ha creado una de las páginas o el contenido es muy escaso/demo." },
      { points: 0.25, desc: "Regular / Mal: Páginas con textos genéricos de plantilla sin personalizar." },
      { points: 0.0, desc: "No realizado: No se han creado páginas estáticas." }
    ]
  },
  {
    id: "permisos",
    title: "7. Permisos correctos en WordPress",
    desc: "Todos los miembros del equipo disponen de cuenta y rol adecuado en WordPress (Editor/Autor) y el profesor ha sido invitado para supervisión.",
    levels: [
      { points: 1.0, desc: "Muy Bien: Todos los miembros y el docente invitados con roles y permisos adecuados." },
      { points: 0.75, desc: "Bien: Miembros añadidos pero algún rol inadecuado o falta la invitación al docente." },
      { points: 0.5, desc: "Puede mejorar: Cuentas compartidas o permisos desconfigurados entre los integrantes." },
      { points: 0.25, desc: "Regular / Mal: Permisos incorrectos que dificultan la supervisión o autoría." },
      { points: 0.0, desc: "No realizado: Sin configuración de usuarios ni permisos." }
    ]
  }
];

/**
 * Resuelve la rúbrica activa según prioridad:
 * 1. Rúbrica personalizada guardada en la clase (config.customRubric)
 * 2. Rúbrica por defecto asignada a la tarea (task.customRubric)
 * 3. Rúbrica general offline (OFFLINE_RUBRIC)
 */
export function getActiveRubric(task, config, fallback = null) {
  if (config) {
    if (Array.isArray(config.rubric) && config.rubric.length > 0) return config.rubric;
    if (Array.isArray(config.customRubric) && config.customRubric.length > 0) return config.customRubric;
  }
  if (task) {
    if (Array.isArray(task.rubric) && task.rubric.length > 0) return task.rubric;
    if (Array.isArray(task.customRubric) && task.customRubric.length > 0) return task.customRubric;
  }
  return fallback;
}

/**
 * Analiza un texto CSV dividiéndolo en filas y columnas respetando comillas.
 */
export function parseCSV(text) {
  const firstFew = text.slice(0, 1000);
  const commas = (firstFew.match(/,/g) || []).length;
  const semicolons = (firstFew.match(/;/g) || []).length;
  const tabs = (firstFew.match(/\t/g) || []).length;
  let delimiter = ',';
  if (semicolons > commas && semicolons > tabs) delimiter = ';';
  else if (tabs > commas && tabs > semicolons) delimiter = '\t';

  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;
  
  const cleanText = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];
    
    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentCell += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentCell.trim());
      currentCell = '';
      rows.push(currentRow);
      currentRow = [];
    } else {
      currentCell += char;
    }
  }
  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }
  return rows;
}

/**
 * Parsea un CSV con el formato de exportación de rúbrica de Google Classroom (v1.0-s).
 */
export function parseClassroomRubricCSV(csvText) {
  if (!csvText || typeof csvText !== 'string' || !csvText.trim()) {
    throw new Error('El archivo CSV está vacío.');
  }

  const rows = parseCSV(csvText);
  if (!rows || rows.length === 0) {
    throw new Error('No se han encontrado filas en el archivo CSV.');
  }

  let startIndex = 0;
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const firstCell = (rows[i][0] || '').toLowerCase();
    if (firstCell.includes('guías de evaluación') || 
        firstCell.includes('guias de evaluacion') ||
        firstCell.includes('rubric') || 
        firstCell.includes('rúbrica') || 
        firstCell.includes('se recomienda no editar') ||
        firstCell.startsWith('v1.0')) {
      startIndex = i + 1;
    }
  }

  const cleanRows = rows.slice(startIndex);

  function isPointsRow(row) {
    const cells = row.slice(1);
    const candidateCells = cells.filter(c => c !== '');
    if (candidateCells.length === 0) {
      const allCandidates = row.filter(c => c !== '');
      if (allCandidates.length >= 2 && allCandidates.every(c => {
        const numStr = c.replace(',', '.');
        return !isNaN(parseFloat(numStr)) && isFinite(numStr);
      })) {
        return { isPoints: true, startCol: 0 };
      }
      return { isPoints: false };
    }
    
    const isNum = candidateCells.every(c => {
      const numStr = c.replace(',', '.');
      return !isNaN(parseFloat(numStr)) && isFinite(numStr);
    });
    
    return { isPoints: isNum && candidateCells.length > 0, startCol: 1 };
  }

  const criteria = [];
  let pendingTitle = '';
  let pendingDesc = '';

  for (let i = 0; i < cleanRows.length; i++) {
    const row = cleanRows[i];
    const nonBlank = row.filter(c => c !== '');
    if (nonBlank.length === 0) continue;

    const pointsCheck = isPointsRow(row);
    if (pointsCheck.isPoints) {
      const startCol = pointsCheck.startCol;
      const pointsVals = row.slice(startCol).map(c => c !== '' ? parseFloat(c.replace(',', '.')) : null);
      
      const levelTitleRow = (i + 1 < cleanRows.length) ? cleanRows[i + 1] : [];
      const levelTitles = levelTitleRow.slice(startCol);
      
      let levelDescRow = [];
      let advance = 1;
      if (i + 2 < cleanRows.length) {
        const nextCheck = isPointsRow(cleanRows[i + 2]);
        const hasCol0 = cleanRows[i + 2][0] !== '';
        if (!nextCheck.isPoints && !hasCol0 && cleanRows[i + 2].slice(startCol).some(c => c !== '')) {
          levelDescRow = cleanRows[i + 2].slice(startCol);
          advance = 2;
        }
      }
      i += advance;

      const levels = [];
      for (let k = 0; k < pointsVals.length; k++) {
        if (pointsVals[k] !== null && !isNaN(pointsVals[k])) {
          const pts = pointsVals[k];
          const title = (levelTitles[k] || '').trim();
          const desc = (levelDescRow[k] || '').trim();
          let fullDesc = title;
          if (desc && title && desc !== title) {
            fullDesc = `${title}: ${desc}`;
          } else if (desc && !title) {
            fullDesc = desc;
          }
          levels.push({
            points: pts,
            desc: fullDesc || `${pts} pts`
          });
        }
      }

      const critIndex = criteria.length + 1;
      criteria.push({
        id: `crit_${critIndex}`,
        title: pendingTitle || `Criterio ${critIndex}`,
        desc: pendingDesc || '',
        levels: levels
      });

      pendingTitle = '';
      pendingDesc = '';
    } else {
      const col0 = (row[0] || '').trim();
      if (col0) {
        if (!pendingTitle) {
          pendingTitle = col0;
        } else if (!pendingDesc) {
          pendingDesc = col0;
        } else {
          pendingTitle = `${pendingTitle} - ${pendingDesc}`;
          pendingDesc = col0;
        }
      }
    }
  }

  if (criteria.length === 0) {
    throw new Error('No se detectaron criterios válidos en el archivo CSV. Comprueba que el formato corresponda a Google Classroom (v1.0-s).');
  }

  return criteria;
}

/**
 * Exporta una rúbrica a texto CSV en formato compatible con Google Classroom.
 */
export function exportRubricToClassroomCSV(rubric) {
  let csv = "Se recomienda no editar las guías de evaluación en formato de hoja de cálculo,,,,,\n";
  csv += "v1.0-s,,,,,\n";
  rubric.forEach(crit => {
    csv += `"${(crit.title || '').replace(/"/g, '""')}",,,,,\n`;
    csv += `"${(crit.desc || '').replace(/"/g, '""')}",,,,,\n`;
    const pointsRow = crit.levels.map(l => l.points.toString()).join(',');
    csv += `,${pointsRow}\n`;
    const levelsRow = crit.levels.map(l => `"${(l.desc || '').replace(/"/g, '""')}"`).join(',');
    csv += `,${levelsRow}\n`;
    csv += `,,,,,\n`;
  });
  return csv;
}

/**
 * Calcula la puntuación obtenida, máxima y la nota final (normalizada a base 10).
 */
export function calculateRubricGrade(scores, rubric) {
  let rawScore = 0;
  let count = 0;
  let maxScore = 0;
  
  rubric.forEach(crit => {
    const maxCritPoints = Math.max(...crit.levels.map(l => l.points || 0), 0);
    maxScore += maxCritPoints;
    if (scores[crit.id] !== undefined && scores[crit.id] !== null) {
      rawScore += parseFloat(scores[crit.id]);
      count++;
    }
  });

  const finalGrade = maxScore > 0 ? (rawScore / maxScore) * 10 : rawScore;
  const isComplete = count === rubric.length;

  return {
    rawScore: Number(rawScore.toFixed(2)),
    maxScore: Number(maxScore.toFixed(2)),
    finalGrade: Number(finalGrade.toFixed(2)),
    count,
    isComplete
  };
}
