-- ═══════════════════════════════════════════════════════════════════════
--  STACKCLASS — Migración: Gestión de Juegos y Tareas desde BBDD
--  (Elimina opciones hardcodeadas y añade is_game y game_id a las tablas)
-- ═══════════════════════════════════════════════════════════════════════

-- 1. Añadir columnas is_game y game_id en classroom_tasks
ALTER TABLE classroom_tasks ADD COLUMN IF NOT EXISTS is_game BOOLEAN DEFAULT false;
ALTER TABLE classroom_tasks ADD COLUMN IF NOT EXISTS game_id TEXT DEFAULT NULL;

-- 2. Añadir columnas is_game y game_id en offline_tasks
ALTER TABLE offline_tasks ADD COLUMN IF NOT EXISTS is_game BOOLEAN DEFAULT false;
ALTER TABLE offline_tasks ADD COLUMN IF NOT EXISTS game_id TEXT DEFAULT NULL;

-- 3. Asegurar constraints únicas si no existen
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_tasks_subject_id_task_id_key'
  ) THEN
    ALTER TABLE classroom_tasks ADD CONSTRAINT classroom_tasks_subject_id_task_id_key UNIQUE (subject_id, task_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'offline_tasks_class_id_task_id_key'
  ) THEN
    ALTER TABLE offline_tasks ADD CONSTRAINT offline_tasks_class_id_task_id_key UNIQUE (class_id, task_id);
  END IF;
END $$;

-- 4. Marcar explícitamente los juegos de Computación y Robótica (CyR - 1º ESO) en classroom_tasks
UPDATE classroom_tasks SET is_game = true, game_id = 'mecanoclass' WHERE subject_id = 'cyr' AND task_id = '4';
UPDATE classroom_tasks SET is_game = true, game_id = 'trivial'     WHERE subject_id = 'cyr' AND task_id = '5';
UPDATE classroom_tasks SET is_game = true, game_id = 'moon'        WHERE subject_id = 'cyr' AND task_id = '16';
UPDATE classroom_tasks SET is_game = true, game_id = 'helados'     WHERE subject_id = 'cyr' AND task_id = '17';
UPDATE classroom_tasks SET is_game = true, game_id = 'arenabots'   WHERE subject_id = 'cyr' AND task_id = '24';
UPDATE classroom_tasks SET is_game = true, game_id = 'cybersmith'  WHERE subject_id = 'cyr' AND task_id = '25';
UPDATE classroom_tasks SET is_game = true, game_id = 'appflow'     WHERE subject_id = 'cyr' AND task_id = '27';
UPDATE classroom_tasks SET is_game = true, game_id = 'asimov'      WHERE subject_id = 'cyr' AND task_id = '34';
UPDATE classroom_tasks SET is_game = true, game_id = 'rompecodigos' WHERE subject_id = 'cyr' AND task_id = '38';
UPDATE classroom_tasks SET is_game = true, game_id = 'netdefender'  WHERE subject_id = 'cyr' AND task_id = '39';

-- 5. Marcar explícitamente los juegos de TIC II (TIC2 - 2º Bachillerato) en classroom_tasks
UPDATE classroom_tasks SET is_game = true, game_id = 'cc_trivial'   WHERE subject_id = 'tic2' AND task_id = 'Game_CC';
UPDATE classroom_tasks SET is_game = true, game_id = 'cert_arcade'  WHERE subject_id = 'tic2' AND task_id = 'Game_Cert';
UPDATE classroom_tasks SET is_game = true, game_id = 'hex_invaders' WHERE subject_id = 'tic2' AND task_id = 'Game_Hex';

-- 6. Establecer is_game = false y game_id = NULL para todas las tareas que NO son juegos
UPDATE classroom_tasks
SET is_game = false, game_id = NULL
WHERE is_game IS NULL;

-- En TIC2, las tareas 1 a 15 (incluyendo Tarea 4: Web WordPress y Tarea 5: SEO) son tareas offline normales
UPDATE classroom_tasks
SET is_game = false, game_id = NULL
WHERE subject_id = 'tic2' AND task_id NOT IN ('Game_CC', 'Game_Cert', 'Game_Hex');

-- 7. Sincronizar is_game y game_id hacia offline_tasks de las clases existentes
UPDATE offline_tasks ot
SET is_game = ct.is_game,
    game_id = ct.game_id
FROM classes c
JOIN classroom_tasks ct ON ct.subject_id = c.subject_id
WHERE ot.class_id = c.id AND ot.task_id = ct.task_id;

-- Asegurar explícitamente en la clase de TIC2 ('okYZ5I7NFjkjJONQnMv4') que las tareas 1 a 15 son offline
UPDATE offline_tasks
SET is_game = false, game_id = NULL
WHERE class_id = 'okYZ5I7NFjkjJONQnMv4' AND task_id NOT IN ('Game_CC', 'Game_Cert', 'Game_Hex');

-- 8. Verificación final de las tareas de TIC2
SELECT subject_id, task_id, title, is_game, game_id
FROM classroom_tasks
WHERE subject_id = 'tic2'
ORDER BY sort_order;
