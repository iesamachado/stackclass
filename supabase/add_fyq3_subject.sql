-- =======================================================================
--  STACKCLASS — Migracion: Anadir asignatura Fisica y Quimica (3 ESO)
--  Ejecutar COMPLETO (sin texto seleccionado) en: Supabase -> SQL Editor
-- =======================================================================

DO $$
BEGIN
  -- 1. ASIGNATURA
  INSERT INTO public.subjects (id, name, icon, color, description, active) VALUES
    ('fyq3', 'Física y Química', '🧪', '#10b981', '3º ESO — La materia, tabla periódica, formulación inorgánica IUPAC, reacciones químicas, fuerzas y energía', true)
  ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon,
    color = EXCLUDED.color,
    description = EXCLUDED.description,
    active = true;

  -- Comprobacion de seguridad antes de insertar gremios y medallas
  IF NOT EXISTS (SELECT 1 FROM public.subjects WHERE id = 'fyq3') THEN
    RAISE EXCEPTION 'No se pudo insertar la asignatura fyq3 en public.subjects. Comprueba que ejecutas el SQL con el rol postgres en Supabase SQL Editor.';
  END IF;

  -- 2. GREMIOS Fisica y Quimica (3 ESO)
  INSERT INTO public.guilds (id, subject_id, name, icon, color, image_url, description) VALUES
    ('curie', 'fyq3', 'El Laboratorio de Curie', '⚛️', '#10b981', 'img/gremios/fyq3/curie.svg', 'Inspirados en Marie Curie, doble Premio Nobel. Rigurosos, incansables y pioneros en desvelar los secretos del átomo.'),
    ('mendeleev', 'fyq3', 'La Tabla de Mendeléyev', '🧪', '#0ea5e9', 'img/gremios/fyq3/mendeleev.svg', 'Seguidores de Dmitri Mendeléyev. Ven patrones donde otros solo ven caos y dominan cada casilla de la tabla periódica.'),
    ('lavoisier', 'fyq3', 'La Fragua de Lavoisier', '⚗️', '#8b5cf6', 'img/gremios/fyq3/lavoisier.svg', 'Herederos de Antoine y Marie-Anne Lavoisier. Nada se crea ni se destruye, todo se transforma y se formula con precisión.'),
    ('newton', 'fyq3', 'La Orden de Newton', '🔺', '#f59e0b', 'img/gremios/fyq3/newton.svg', 'Discípulos de Isaac Newton. Observadores de las fuerzas, la luz y las leyes que gobiernan el universo.')
  ON CONFLICT (id, subject_id) DO UPDATE SET
    name = EXCLUDED.name,
    icon = EXCLUDED.icon,
    color = EXCLUDED.color,
    image_url = EXCLUDED.image_url,
    description = EXCLUDED.description;

  -- 3. MEDALLAS BASE + JUEGOS Fisica y Quimica (3 ESO)
  INSERT INTO public.medals (id, subject_id, name, description, icon, xp_value, public) VALUES
    ('primer_experimento', 'fyq3', 'Primer Experimento', 'Completa tu primera partida a cualquier juego de Física y Química.', '🧪', 50, true),
    ('novato', 'fyq3', 'Aprendiz de Alquimista', 'Alcanza los 500 Puntos de Experiencia.', '🌱', 100, true),
    ('aprendiz', 'fyq3', 'Técnico de Laboratorio', 'Alcanza los 2.000 Puntos de Experiencia.', '🔬', 200, true),
    ('veterano', 'fyq3', 'Químico Veterano', 'Alcanza los 5.000 Puntos de Experiencia.', '⚗️', 500, true),
    ('maestro_xp', 'fyq3', 'Maestro de la Tabla', 'Alcanza los 15.000 Puntos de Experiencia.', '⚛️', 1000, true),
    ('leyenda', 'fyq3', 'Premio Nobel', 'Alcanza los 30.000 Puntos de Experiencia.', '👑', 1500, true),
    ('perfeccionista', 'fyq3', 'Fórmula Exacta', 'Termina un minijuego sin fallos o saca un 10 en un test.', '✨', 150, true),
    ('madrugador', 'fyq3', 'El Madrugador', 'Completa una actividad entre las 7:00 y las 8:59 AM.', '🌅', 50, true),
    ('repaso_nocturno', 'fyq3', 'Repaso Vespertino', 'Completa una actividad entre las 20:00 y las 22:00 h.', '🌆', 50, true),
    ('finde', 'fyq3', 'Sin Descanso', 'Realiza una actividad durante el fin de semana.', '🏖️', 50, true),
    -- Element Invaders
    ('ei_recluta', 'fyq3', 'Recluta Periódico', 'Completa tu primera partida de Element Invaders.', '👾', 50, true),
    ('ei_francotirador', 'fyq3', 'Francotirador Químico', 'Consigue una racha de 10 aciertos seguidos en Element Invaders.', '🎯', 120, true),
    ('ei_oleada_4', 'fyq3', 'Cazador de Valencias', 'Alcanza la Oleada 4 (Estados de Oxidación) en Element Invaders.', '🚀', 150, true),
    ('ei_maestro_simbolos', 'fyq3', 'Maestro de Símbolos', 'Supera los 500 puntos en Element Invaders.', '⚛️', 250, true),
    -- ValenClash
    ('vc_chispazo', 'fyq3', 'Primer Chispazo', 'Sintetiza tu primer compuesto neutro en ValenClash.', '⚡', 50, true),
    ('vc_simplificador', 'fyq3', 'Simplificador Experto', 'Sintetiza al menos 4 compuestos simplificados en ValenClash.', '➗', 150, true),
    ('vc_multivalencia', 'fyq3', 'Domador de Transición', 'Usa dos estados de oxidación distintos de un mismo metal multivalente en ValenClash.', '🧲', 150, true),
    ('vc_maestro_cargas', 'fyq3', 'Maestro de Cargas', 'Supera los 500 puntos en ValenClash.', '🏆', 250, true),
    -- ChemDetector
    ('cd_inspector', 'fyq3', 'Inspector Junior', 'Completa tu primer turno de inspección en ChemDetector.', '🕵️', 50, true),
    ('cd_ojo_clinico', 'fyq3', 'Ojo Clínico IUPAC', 'Encadena 8 inspecciones perfectas seguidas en ChemDetector.', '🔍', 150, true),
    ('cd_cero_fugas', 'fyq3', 'Cero Fugas', 'Completa un turno de 15 frascos en ChemDetector sin ningún fallo.', '🛡️', 250, true),
    ('cd_jefe_seguridad', 'fyq3', 'Jefe de Seguridad Química', 'Supera los 500 puntos en ChemDetector.', '🚨', 250, true)
  ON CONFLICT (id, subject_id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    xp_value = EXCLUDED.xp_value,
    public = EXCLUDED.public;

  -- 4. CONFIGURACION XP JUEGOS FyQ 3 ESO
  INSERT INTO public.game_xp_configs (game_id, base, max_ref) VALUES
    ('element_invaders', 90, 500),
    ('valenclash', 95, 500),
    ('chemdetector', 95, 500)
  ON CONFLICT (game_id) DO UPDATE SET
    base = EXCLUDED.base,
    max_ref = EXCLUDED.max_ref;
END $$;

-- Verificacion final
SELECT id, name, icon FROM public.subjects WHERE id = 'fyq3';
