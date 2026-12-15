// ═══════════════════════════════════════════════════════════════════════
//  STACKCLASS — Gamificación Centralizada (XP, Ligas, Medallas, Gremios)
//  Librería única que gestiona la adquisición de XP y medallas.
//  Los datos de medallas, gremios, ligas y configuración de juegos se
//  cargan dinámicamente desde la base de datos Supabase (sin hardcodeo).
// ═══════════════════════════════════════════════════════════════════════

import { supabase } from './supabase-config.js';
import { getUserProfile, updateUserProfile, getMedals, getGuilds, getLeagues, getGameXPConfigs } from './db.js';
import { showToast, triggerConfetti } from './ui.js';

// ──────────────────────────────────────────────────────────────────────
//  ESTADO Y CATÁLOGOS EN MEMORIA (CARGADOS DINÁMICAMENTE DESDE LA BBDD)
// ──────────────────────────────────────────────────────────────────────
export const DEFAULT_TIC2_GUILDS = [
  { id: 'turing', subject_id: 'tic2', name: 'La Hermandad de Turing', icon: '🗝️', color: '#8e44ad', image: 'img/turing.png', desc: 'Herederos del mismísimo Alan Turing. Maestros de la lógica y la criptografía. Su objetivo es descifrar los secretos mejor guardados del ciberespacio.' },
  { id: 'lovelace', subject_id: 'tic2', name: 'Los Hijos de Lovelace', icon: '⚙️', color: '#2980b9', image: 'img/lovelace.png', desc: 'Bajo el manto de Ada Lovelace, la primera programadora de la historia. Son los arquitectos del código, estructurados, analíticos y elegantes.' },
  { id: 'hopper', subject_id: 'tic2', name: 'El Escuadrón de Hopper', icon: '🐛', color: '#16a085', image: 'img/hopper.png', desc: 'Inspirados en Grace Hopper. Compiladores natos, depuradores incansables y siempre listos para encontrar y aplastar cualquier "bug" en el código.' },
  { id: 'stallman', subject_id: 'tic2', name: 'La Resistencia de Stallman', icon: '🐃', color: '#e67e22', image: 'img/stallman.png', desc: 'Devotos del Software Libre y herederos de la filosofía GNU de Richard Stallman. Luchan por la libertad del código y el conocimiento sin cadenas.' }
];

export const DEFAULT_CYR_GUILDS = [
  { id: 'r2d2', subject_id: 'cyr', name: 'La Brigada R2-D2', icon: '🔵', color: '#00bcd4', image: 'img/gremios/r2d2.png', desc: 'Fieles, valientes y siempre listos para la misión. Inspirados en el famoso astromecánico de Star Wars.' },
  { id: 'walle', subject_id: 'cyr', name: 'El Colectivo WALL·E', icon: '🟠', color: '#ff9800', image: 'img/gremios/walle.png', desc: 'Curiosos, creativos y con un enorme corazón. Como el robot de Pixar, valoran la creatividad.' },
  { id: 'baymax', subject_id: 'cyr', name: 'La Unidad Baymax', icon: '🤍', color: '#e53935', image: 'img/gremios/baymax.png', desc: 'Pacíficos, empáticos y siempre dispuestos a ayudar. Destacan por su compañerismo.' },
  { id: 'terminator', subject_id: 'cyr', name: 'La Orden Terminator', icon: '💀', color: '#607d8b', image: 'img/gremios/terminator.png', desc: 'Imparables, determinados y forjados en acero. Como el T-800, no conocen el abandono.' }
];

export const DEFAULT_FYQ3_GUILDS = [
  { id: 'curie', subject_id: 'fyq3', name: 'El Laboratorio de Curie', icon: '⚛️', color: '#10b981', image: 'img/gremios/fyq3/curie.svg', desc: 'Inspirados en Marie Curie, doble Premio Nobel. Rigurosos, incansables y pioneros en desvelar los secretos del átomo.' },
  { id: 'mendeleev', subject_id: 'fyq3', name: 'La Tabla de Mendeléyev', icon: '🧪', color: '#0ea5e9', image: 'img/gremios/fyq3/mendeleev.svg', desc: 'Seguidores de Dmitri Mendeléyev. Ven patrones donde otros solo ven caos y dominan cada casilla de la tabla periódica.' },
  { id: 'lavoisier', subject_id: 'fyq3', name: 'La Fragua de Lavoisier', icon: '⚗️', color: '#8b5cf6', image: 'img/gremios/fyq3/lavoisier.svg', desc: 'Herederos de Antoine y Marie-Anne Lavoisier. Nada se crea ni se destruye, todo se transforma y se formula con precisión.' },
  { id: 'newton', subject_id: 'fyq3', name: 'La Orden de Newton', icon: '🔺', color: '#f59e0b', image: 'img/gremios/fyq3/newton.svg', desc: 'Discípulos de Isaac Newton. Observadores de las fuerzas, la luz y las leyes que gobiernan el universo.' }
];

export const DEFAULT_FYQ3_MEDALS = [
  { id: 'primer_experimento', subject_id: 'fyq3', name: 'Primer Experimento', desc: 'Completa tu primera partida a cualquier juego de Física y Química.', description: 'Completa tu primera partida a cualquier juego de Física y Química.', icon: '🧪', xp_value: 50, public: true },
  { id: 'novato', subject_id: 'fyq3', name: 'Aprendiz de Alquimista', desc: 'Alcanza los 500 Puntos de Experiencia.', description: 'Alcanza los 500 Puntos de Experiencia.', icon: '🌱', xp_value: 100, public: true },
  { id: 'aprendiz', subject_id: 'fyq3', name: 'Técnico de Laboratorio', desc: 'Alcanza los 2.000 Puntos de Experiencia.', description: 'Alcanza los 2.000 Puntos de Experiencia.', icon: '🔬', xp_value: 200, public: true },
  { id: 'veterano', subject_id: 'fyq3', name: 'Químico Veterano', desc: 'Alcanza los 5.000 Puntos de Experiencia.', description: 'Alcanza los 5.000 Puntos de Experiencia.', icon: '⚗️', xp_value: 500, public: true },
  { id: 'maestro_xp', subject_id: 'fyq3', name: 'Maestro de la Tabla', desc: 'Alcanza los 15.000 Puntos de Experiencia.', description: 'Alcanza los 15.000 Puntos de Experiencia.', icon: '⚛️', xp_value: 1000, public: true },
  { id: 'leyenda', subject_id: 'fyq3', name: 'Premio Nobel', desc: 'Alcanza los 30.000 Puntos de Experiencia.', description: 'Alcanza los 30.000 Puntos de Experiencia.', icon: '👑', xp_value: 1500, public: true },
  { id: 'perfeccionista', subject_id: 'fyq3', name: 'Fórmula Exacta', desc: 'Termina un minijuego sin fallos o saca un 10 en un test.', description: 'Termina un minijuego sin fallos o saca un 10 en un test.', icon: '✨', xp_value: 150, public: true },
  { id: 'madrugador', subject_id: 'fyq3', name: 'El Madrugador', desc: 'Completa una actividad entre las 7:00 y las 8:59 AM.', description: 'Completa una actividad entre las 7:00 y las 8:59 AM.', icon: '🌅', xp_value: 50, public: true },
  { id: 'repaso_nocturno', subject_id: 'fyq3', name: 'Repaso Vespertino', desc: 'Completa una actividad entre las 20:00 y las 22:00 h.', description: 'Completa una actividad entre las 20:00 y las 22:00 h.', icon: '🌆', xp_value: 50, public: true },
  { id: 'finde', subject_id: 'fyq3', name: 'Sin Descanso', desc: 'Realiza una actividad durante el fin de semana.', description: 'Realiza una actividad durante el fin de semana.', icon: '🏖️', xp_value: 50, public: true },
  // Medallas Element Invaders
  { id: 'ei_recluta', subject_id: 'fyq3', name: 'Recluta Periódico', desc: 'Completa tu primera partida de Element Invaders.', description: 'Completa tu primera partida de Element Invaders.', icon: '👾', xp_value: 50, public: true },
  { id: 'ei_francotirador', subject_id: 'fyq3', name: 'Francotirador Químico', desc: 'Consigue una racha de 10 aciertos seguidos en Element Invaders.', description: 'Consigue una racha de 10 aciertos seguidos en Element Invaders.', icon: '🎯', xp_value: 120, public: true },
  { id: 'ei_oleada_4', subject_id: 'fyq3', name: 'Cazador de Valencias', desc: 'Alcanza la Oleada 4 (Estados de Oxidación) en Element Invaders.', description: 'Alcanza la Oleada 4 (Estados de Oxidación) en Element Invaders.', icon: '🚀', xp_value: 150, public: true },
  { id: 'ei_maestro_simbolos', subject_id: 'fyq3', name: 'Maestro de Símbolos', desc: 'Supera los 500 puntos en Element Invaders.', description: 'Supera los 500 puntos en Element Invaders.', icon: '⚛️', xp_value: 250, public: true },
  // Medallas ValenClash
  { id: 'vc_chispazo', subject_id: 'fyq3', name: 'Primer Chispazo', desc: 'Sintetiza tu primer compuesto neutro en ValenClash.', description: 'Sintetiza tu primer compuesto neutro en ValenClash.', icon: '⚡', xp_value: 50, public: true },
  { id: 'vc_simplificador', subject_id: 'fyq3', name: 'Simplificador Experto', desc: 'Sintetiza al menos 4 compuestos simplificados (ej. CaO, PbO₂) en una partida de ValenClash.', description: 'Sintetiza al menos 4 compuestos simplificados (ej. CaO, PbO₂) en una partida de ValenClash.', icon: '➗', xp_value: 150, public: true },
  { id: 'vc_multivalencia', subject_id: 'fyq3', name: 'Domador de Transición', desc: 'Usa dos estados de oxidación distintos de un mismo metal multivalente en ValenClash.', description: 'Usa dos estados de oxidación distintos de un mismo metal multivalente en ValenClash.', icon: '🧲', xp_value: 150, public: true },
  { id: 'vc_maestro_cargas', subject_id: 'fyq3', name: 'Maestro de Cargas', desc: 'Supera los 500 puntos en ValenClash.', description: 'Supera los 500 puntos en ValenClash.', icon: '🏆', xp_value: 250, public: true },
  // Medallas ChemDetector
  { id: 'cd_inspector', subject_id: 'fyq3', name: 'Inspector Junior', desc: 'Completa tu primer turno de inspección en ChemDetector.', description: 'Completa tu primer turno de inspección en ChemDetector.', icon: '🕵️', xp_value: 50, public: true },
  { id: 'cd_ojo_clinico', subject_id: 'fyq3', name: 'Ojo Clínico IUPAC', desc: 'Encadena 8 inspecciones perfectas seguidas en ChemDetector.', description: 'Encadena 8 inspecciones perfectas seguidas en ChemDetector.', icon: '🔍', xp_value: 150, public: true },
  { id: 'cd_cero_fugas', subject_id: 'fyq3', name: 'Cero Fugas', desc: 'Completa un turno de 15 frascos en ChemDetector sin ningún fallo.', description: 'Completa un turno de 15 frascos en ChemDetector sin ningún fallo.', icon: '🛡️', xp_value: 250, public: true },
  { id: 'cd_jefe_seguridad', subject_id: 'fyq3', name: 'Jefe de Seguridad Química', desc: 'Supera los 500 puntos en ChemDetector.', description: 'Supera los 500 puntos en ChemDetector.', icon: '🚨', xp_value: 250, public: true }
];

export const DEFAULT_POKEBLOCKLY_MEDALS = [
  { id: 'pokeblockly_roca',     subject_id: 'cyr', name: 'Medalla Roca',     desc: 'Completa la Zona 1: Secuencias básicas en PokéCode (Niveles 1–5).',     description: 'Completa la Zona 1: Secuencias básicas en PokéCode (Niveles 1–5).',     icon: '🪨', xp_value: 50,  public: true },
  { id: 'pokeblockly_cascada',  subject_id: 'cyr', name: 'Medalla Cascada',  desc: 'Completa la Zona 2: Bucles Repetir en PokéCode (Niveles 6–10).',        description: 'Completa la Zona 2: Bucles Repetir en PokéCode (Niveles 6–10).',        icon: '💧', xp_value: 75,  public: true },
  { id: 'pokeblockly_trueno',   subject_id: 'cyr', name: 'Medalla Trueno',   desc: 'Completa la Zona 3: Condicionales Si / Si-No (Niveles 11–15).',         description: 'Completa la Zona 3: Condicionales Si / Si-No (Niveles 11–15).',         icon: '⚡', xp_value: 100, public: true },
  { id: 'pokeblockly_arcoiris', subject_id: 'cyr', name: 'Medalla Arcoíris', desc: 'Completa la Zona 4: Sensores del entorno (Niveles 16–20).',             description: 'Completa la Zona 4: Sensores del entorno (Niveles 16–20).',             icon: '🌈', xp_value: 125, public: true },
  { id: 'pokeblockly_alma',     subject_id: 'cyr', name: 'Medalla Alma',     desc: 'Completa la Zona 5: Bucles Mientras en PokéCode (Niveles 21–25).',      description: 'Completa la Zona 5: Bucles Mientras en PokéCode (Niveles 21–25).',      icon: '💖', xp_value: 150, public: true },
  { id: 'pokeblockly_pantano',  subject_id: 'cyr', name: 'Medalla Pantano',  desc: 'Completa la Zona 6: Laberintos dinámicos (Niveles 26–30).',             description: 'Completa la Zona 6: Laberintos dinámicos (Niveles 26–30).',             icon: '🔮', xp_value: 175, public: true },
  { id: 'pokeblockly_volcan',   subject_id: 'cyr', name: 'Medalla Volcán',   desc: 'Completa la Zona 7: Funciones reutilizables (Niveles 31–35).',          description: 'Completa la Zona 7: Funciones reutilizables (Niveles 31–35).',          icon: '🌋', xp_value: 200, public: true },
  { id: 'pokeblockly_tierra',   subject_id: 'cyr', name: 'Medalla Tierra',   desc: 'Completa la Zona 8: Doble rutina y lógica combinada (Niveles 36–40).',  description: 'Completa la Zona 8: Doble rutina y lógica combinada (Niveles 36–40).',  icon: '🌍', xp_value: 225, public: true },
  { id: 'pokeblockly_elite',    subject_id: 'cyr', name: 'Medalla Élite',    desc: 'Completa la Zona 9: Aves Legendarias y Calle Victoria (Niveles 41–45).',description: 'Completa la Zona 9: Aves Legendarias y Calle Victoria (Niveles 41–45).',icon: '⭐', xp_value: 250, public: true },
  { id: 'pokeblockly_maestro',  subject_id: 'cyr', name: 'Maestro PokéCode', desc: 'Conquista la Liga PokéCode y completa los 50 niveles (Mewtwo y Mew).',  description: 'Conquista la Liga PokéCode y completa los 50 niveles (Mewtwo y Mew).',  icon: '🏆', xp_value: 400, public: true }
];

export const DEFAULT_CRAFTBLOCKLY_MEDALS = [
  { id: 'craftblockly_madera',   subject_id: 'cyr', name: 'Primer Pico',              desc: 'Supera la Zona 1: Aldea y Bosque · Minado básico (Niveles 1–5).',             description: 'Supera la Zona 1: Aldea y Bosque · Minado básico (Niveles 1–5).',             icon: '🪵', xp_value: 60,  public: true },
  { id: 'craftblockly_hierro',   subject_id: 'cyr', name: 'Minero de Hierro',         desc: 'Supera la Zona 2: Minas Abandonadas · Puentes sobre lava (Niveles 6–10).',    description: 'Supera la Zona 2: Minas Abandonadas · Puentes sobre lava (Niveles 6–10).',    icon: '⛏️', xp_value: 85,  public: true },
  { id: 'craftblockly_redstone', subject_id: 'cyr', name: 'Ingeniero Redstone',       desc: 'Supera la Zona 3: Cavernas de Redstone · Mientras + sensores (Niveles 11–15).',description: 'Supera la Zona 3: Cavernas de Redstone · Mientras + sensores (Niveles 11–15).',icon: '🔴', xp_value: 110, public: true },
  { id: 'craftblockly_jungla',   subject_id: 'cyr', name: 'Explorador de la Jungla',  desc: 'Supera la Zona 4: Templo de la Jungla · Laberintos interactivos (Niveles 16–20).',description: 'Supera la Zona 4: Templo de la Jungla · Laberintos interactivos (Niveles 16–20).',icon: '🌿', xp_value: 135, public: true },
  { id: 'craftblockly_diamante', subject_id: 'cyr', name: 'Buscador de Diamantes',    desc: 'Supera la Zona 5: Monumento Oceánico · Recolección total (Niveles 21–25).',   description: 'Supera la Zona 5: Monumento Oceánico · Recolección total (Niveles 21–25).',   icon: '💎', xp_value: 160, public: true },
  { id: 'craftblockly_nether',   subject_id: 'cyr', name: 'Caminante del Nether',     desc: 'Supera la Zona 6: Fortaleza del Nether · Rutinas modulares (Niveles 26–30).', description: 'Supera la Zona 6: Fortaleza del Nether · Rutinas modulares (Niveles 26–30).', icon: '🔥', xp_value: 185, public: true },
  { id: 'craftblockly_bastion',  subject_id: 'cyr', name: 'Conquistador Piglin',      desc: 'Supera la Zona 7: Bastión Piglin · Doble rutina simétrica (Niveles 31–35).',  description: 'Supera la Zona 7: Bastión Piglin · Doble rutina simétrica (Niveles 31–35).',  icon: '🪙', xp_value: 210, public: true },
  { id: 'craftblockly_warden',   subject_id: 'cyr', name: 'Superviviente del Warden', desc: 'Supera la Zona 8: Ciudad Antigua · Deep Dark avanzado (Niveles 36–40).',      description: 'Supera la Zona 8: Ciudad Antigua · Deep Dark avanzado (Niveles 36–40).',      icon: '🌌', xp_value: 240, public: true },
  { id: 'craftblockly_end',      subject_id: 'cyr', name: 'Ojo de Ender',             desc: 'Supera la Zona 9: Fortaleza del End · Mientras [sensor] (Niveles 41–45).',    description: 'Supera la Zona 9: Fortaleza del End · Mientras [sensor] (Niveles 41–45).',    icon: '👁️', xp_value: 280, public: true },
  { id: 'craftblockly_dragon',   subject_id: 'cyr', name: 'Leyenda de CraftCode',     desc: 'Derrota al Dragón del End y completa los 50 niveles de CraftCode.',           description: 'Derrota al Dragón del End y completa los 50 niveles de CraftCode.',           icon: '🐉', xp_value: 450, public: true }
];

export const DEFAULT_ROBLOXBLOCKLY_MEDALS = [
  { id: 'robloxblockly_obby',      subject_id: 'cyr', name: 'Corredor de Obby',     desc: 'Supera la Zona 1: Obby Clásico · Parkour y saltos (Niveles 1–5).',            description: 'Supera la Zona 1: Obby Clásico · Parkour y saltos (Niveles 1–5).',            icon: '🏃', xp_value: 80,  public: true },
  { id: 'robloxblockly_tower',     subject_id: 'cyr', name: 'Escalador de Torre',   desc: 'Supera la Zona 2: Torre del Infierno · Llaves y láseres (Niveles 6–10).',     description: 'Supera la Zona 2: Torre del Infierno · Llaves y láseres (Niveles 6–10).',     icon: '🗼', xp_value: 100, public: true },
  { id: 'robloxblockly_teleport',  subject_id: 'cyr', name: 'Viajero Cuántico',     desc: 'Supera la Zona 3: Lab Tele-Port · Portales y lógica Y/O/NO (Niveles 11–15).', description: 'Supera la Zona 3: Lab Tele-Port · Portales y lógica Y/O/NO (Niveles 11–15).', icon: '🌀', xp_value: 125, public: true },
  { id: 'robloxblockly_tycoon',    subject_id: 'cyr', name: 'Magnate Tycoon',       desc: 'Supera la Zona 4: Fábrica Tycoon · Variables y contadores (Niveles 16–20).',  description: 'Supera la Zona 4: Fábrica Tycoon · Variables y contadores (Niveles 16–20).',  icon: '💰', xp_value: 150, public: true },
  { id: 'robloxblockly_jailbreak', subject_id: 'cyr', name: 'Hacker de Jailbreak',  desc: 'Supera la Zona 5: Jailbreak · Seguridad y terminales (Niveles 21–25).',       description: 'Supera la Zona 5: Jailbreak · Seguridad y terminales (Niveles 21–25).',       icon: '🚨', xp_value: 175, public: true },
  { id: 'robloxblockly_doors',     subject_id: 'cyr', name: 'Superviviente Doors',  desc: 'Supera la Zona 6: Doors Hotel · Laberintos avanzados (Niveles 26–30).',       description: 'Supera la Zona 6: Doors Hotel · Laberintos avanzados (Niveles 26–30).',       icon: '🚪', xp_value: 200, public: true },
  { id: 'robloxblockly_fruits',    subject_id: 'cyr', name: 'Maestro Blox Fruits',  desc: 'Supera la Zona 7: Blox Fruits · Funciones con parámetro n (Niveles 31–35).',  description: 'Supera la Zona 7: Blox Fruits · Funciones con parámetro n (Niveles 31–35).',  icon: '🍎', xp_value: 230, public: true },
  { id: 'robloxblockly_bedwars',   subject_id: 'cyr', name: 'Estratega BedWars',    desc: 'Supera la Zona 8: BedWars Sky · Estrategia modular (Niveles 36–40).',         description: 'Supera la Zona 8: BedWars Sky · Estrategia modular (Niveles 36–40).',         icon: '🛏️', xp_value: 260, public: true },
  { id: 'robloxblockly_cyber',     subject_id: 'cyr', name: 'Arquitecto Recursivo', desc: 'Supera la Zona 9: Brookhaven Cyber · Recursión y doble variable (41–45).',    description: 'Supera la Zona 9: Brookhaven Cyber · Recursión y doble variable (41–45).',    icon: '🧬', xp_value: 300, public: true },
  { id: 'robloxblockly_studio',    subject_id: 'cyr', name: 'Leyenda Builderman',   desc: 'Supera los 50 niveles expertos de BloxCode en Roblox Studio HQ.',             description: 'Supera los 50 niveles expertos de BloxCode en Roblox Studio HQ.',             icon: '👑', xp_value: 500, public: true }
];

export const DEFAULT_JS_MODE_MEDALS = [
  { id: 'pokeblockly_js_inicio',    subject_id: 'cyr', name: 'Entrenador JS',        desc: 'Supera tu primer nivel de PokéCode programando en JavaScript real (sin bloques).',   description: 'Supera tu primer nivel de PokéCode programando en JavaScript real (sin bloques).',   icon: '💻', xp_value: 100, public: true },
  { id: 'pokeblockly_js_mitad',     subject_id: 'cyr', name: 'Desarrollador Kanto',  desc: 'Supera 25 niveles de PokéCode en Modo JavaScript.',                                  description: 'Supera 25 niveles de PokéCode en Modo JavaScript.',                                  icon: '⌨️', xp_value: 250, public: true },
  { id: 'pokeblockly_js_maestro',   subject_id: 'cyr', name: 'Maestro PokéCode JS',  desc: 'Completa los 50 niveles de PokéCode programando en JavaScript real.',                description: 'Completa los 50 niveles de PokéCode programando en JavaScript real.',                icon: '⚡', xp_value: 600, public: true },
  { id: 'craftblockly_js_inicio',   subject_id: 'cyr', name: 'Script de Redstone',   desc: 'Supera tu primer nivel de CraftCode programando en JavaScript real (sin bloques).',  description: 'Supera tu primer nivel de CraftCode programando en JavaScript real (sin bloques).',  icon: '💻', xp_value: 120, public: true },
  { id: 'craftblockly_js_mitad',    subject_id: 'cyr', name: 'Arquitecto Voxel JS',  desc: 'Supera 25 niveles de CraftCode en Modo JavaScript.',                                 description: 'Supera 25 niveles de CraftCode en Modo JavaScript.',                                 icon: '⌨️', xp_value: 300, public: true },
  { id: 'craftblockly_js_maestro',  subject_id: 'cyr', name: 'Leyenda CraftCode JS', desc: 'Completa los 50 niveles de CraftCode programando en JavaScript real.',               description: 'Completa los 50 niveles de CraftCode programando en JavaScript real.',               icon: '🔥', xp_value: 700, public: true },
  { id: 'robloxblockly_js_inicio',  subject_id: 'cyr', name: 'Scripter Novato JS',   desc: 'Supera tu primer nivel experto de BloxCode en JavaScript real (sin bloques).',       description: 'Supera tu primer nivel experto de BloxCode en JavaScript real (sin bloques).',       icon: '💻', xp_value: 150, public: true },
  { id: 'robloxblockly_js_mitad',   subject_id: 'cyr', name: 'Ingeniero Studio JS',  desc: 'Supera 25 niveles expertos de BloxCode en Modo JavaScript.',                         description: 'Supera 25 niveles expertos de BloxCode en Modo JavaScript.',                         icon: '⌨️', xp_value: 350, public: true },
  { id: 'robloxblockly_js_maestro', subject_id: 'cyr', name: 'Gran Maestro JS',      desc: 'Completa los 50 niveles expertos de BloxCode programando en JavaScript real.',       description: 'Completa los 50 niveles expertos de BloxCode programando en JavaScript real.',       icon: '💎', xp_value: 850, public: true }
];

const DEFAULT_BLOCKLY_MEDALS = [...DEFAULT_POKEBLOCKLY_MEDALS, ...DEFAULT_CRAFTBLOCKLY_MEDALS, ...DEFAULT_ROBLOXBLOCKLY_MEDALS, ...DEFAULT_JS_MODE_MEDALS];

export const LEAGUES = [];
export const GAME_XP_CONFIG = {};
export const MEDALS_CATALOG = [...DEFAULT_BLOCKLY_MEDALS, ...DEFAULT_FYQ3_MEDALS];
export const TIC2_MEDALS_CATALOG = [];
export const CYR_MEDALS_CATALOG = [...DEFAULT_BLOCKLY_MEDALS];
export const FYQ3_MEDALS_CATALOG = [...DEFAULT_FYQ3_MEDALS];
export const MEDAL_XP = Object.fromEntries([...DEFAULT_BLOCKLY_MEDALS, ...DEFAULT_FYQ3_MEDALS].map(m => [m.id, m.xp_value]));
export const GUILDS_CATALOG = [...DEFAULT_TIC2_GUILDS, ...DEFAULT_CYR_GUILDS, ...DEFAULT_FYQ3_GUILDS];
export const TIC2_GUILDS_CATALOG = [...DEFAULT_TIC2_GUILDS];
export const CYR_GUILDS_CATALOG = [...DEFAULT_CYR_GUILDS];
export const FYQ3_GUILDS_CATALOG = [...DEFAULT_FYQ3_GUILDS];

let _initPromise = null;

// ──────────────────────────────────────────────────────────────────────
//  CARGADORES DINÁMICOS DESDE SUPABASE
// ──────────────────────────────────────────────────────────────────────

export async function loadLeagues() {
  try {
    const list = await getLeagues();
    if (list && list.length > 0) {
      LEAGUES.length = 0;
      list.forEach(l => {
        LEAGUES.push({
          id: l.id,
          name: l.name,
          min_xp: Number(l.min_xp) || 0,
          pts: Number(l.min_xp) || 0,
          icon: l.icon || '🥉',
          color: l.color || '#888',
          sort_order: l.sort_order || 0
        });
      });
      // Ordenar de mayor a menor para getLeague
      LEAGUES.sort((a, b) => b.min_xp - a.min_xp);
      return LEAGUES;
    }
  } catch (err) {
    console.error('Error cargando ligas desde la BBDD:', err);
  }
  return LEAGUES;
}

export async function loadGameXPConfigs() {
  try {
    const configs = await getGameXPConfigs();
    if (configs && configs.length > 0) {
      for (const k of Object.keys(GAME_XP_CONFIG)) delete GAME_XP_CONFIG[k];
      configs.forEach(c => {
        GAME_XP_CONFIG[c.game_id] = {
          maxRef: Number(c.max_ref) || 100,
          base: Number(c.base) || 70
        };
      });
    }
  } catch (err) {
    console.error('Error cargando configs de XP por juego desde la BBDD:', err);
  }
  if (!GAME_XP_CONFIG['pokeblockly']) {
    GAME_XP_CONFIG['pokeblockly'] = { maxRef: 1000, base: 100 };
  }
  if (!GAME_XP_CONFIG['craftblockly']) {
    GAME_XP_CONFIG['craftblockly'] = { maxRef: 1000, base: 100 };
  }
  if (!GAME_XP_CONFIG['robloxblockly']) {
    GAME_XP_CONFIG['robloxblockly'] = { maxRef: 1000, base: 120 };
  }
  if (!GAME_XP_CONFIG['element_invaders']) {
    GAME_XP_CONFIG['element_invaders'] = { maxRef: 500, base: 90 };
  }
  if (!GAME_XP_CONFIG['valenclash']) {
    GAME_XP_CONFIG['valenclash'] = { maxRef: 500, base: 95 };
  }
  if (!GAME_XP_CONFIG['chemdetector']) {
    GAME_XP_CONFIG['chemdetector'] = { maxRef: 500, base: 95 };
  }
  if (!GAME_XP_CONFIG['default']) {
    GAME_XP_CONFIG['default'] = { maxRef: 100, base: 70 };
  }
  return GAME_XP_CONFIG;
}

export async function loadMedals(subjectId = null) {
  try {
    const list = await getMedals(subjectId);
    if (list && list.length > 0) {
      if (!subjectId) {
        MEDALS_CATALOG.length = 0;
        TIC2_MEDALS_CATALOG.length = 0;
        CYR_MEDALS_CATALOG.length = 0;
        FYQ3_MEDALS_CATALOG.length = 0;
        for (const k of Object.keys(MEDAL_XP)) delete MEDAL_XP[k];

        list.forEach(m => {
          const item = {
            id: m.id,
            subject_id: m.subject_id,
            name: m.name,
            desc: m.description,
            description: m.description,
            icon: m.icon,
            xp_value: Number(m.xp_value) || 0,
            public: m.public !== false
          };
          MEDALS_CATALOG.push(item);
          if (m.subject_id === 'tic2') TIC2_MEDALS_CATALOG.push(item);
          if (m.subject_id === 'cyr') CYR_MEDALS_CATALOG.push(item);
          if (m.subject_id === 'fyq3') FYQ3_MEDALS_CATALOG.push(item);
          if (m.xp_value !== undefined && m.xp_value !== null) {
            MEDAL_XP[m.id] = Number(m.xp_value) || 0;
          }
        });

        // Asegurar medallas de PokéCode y CraftCode si aún no se ha ejecutado el seed SQL en Supabase
        DEFAULT_BLOCKLY_MEDALS.forEach(pm => {
          if (!MEDALS_CATALOG.some(m => m.id === pm.id && m.subject_id === pm.subject_id)) {
            MEDALS_CATALOG.push(pm);
            CYR_MEDALS_CATALOG.push(pm);
            MEDAL_XP[pm.id] = pm.xp_value;
          }
        });

        // Asegurar medallas base de FyQ3 si aún no se ha ejecutado el seed SQL en Supabase
        DEFAULT_FYQ3_MEDALS.forEach(fm => {
          if (!MEDALS_CATALOG.some(m => m.id === fm.id && m.subject_id === fm.subject_id)) {
            MEDALS_CATALOG.push(fm);
            FYQ3_MEDALS_CATALOG.push(fm);
            if (MEDAL_XP[fm.id] === undefined) MEDAL_XP[fm.id] = fm.xp_value;
          }
        });

        return MEDALS_CATALOG;
      } else {
        return list.map(m => ({
          id: m.id,
          subject_id: m.subject_id,
          name: m.name,
          desc: m.description,
          description: m.description,
          icon: m.icon,
          xp_value: Number(m.xp_value) || 0,
          public: m.public !== false
        }));
      }
    }
  } catch (err) {
    console.error('Error cargando medallas desde la BBDD:', err);
  }
  return subjectId ? getMedalsForSubject(subjectId) : MEDALS_CATALOG;
}

export async function loadGuilds(subjectId = null) {
  try {
    const list = await getGuilds(subjectId);
    if (list && list.length > 0) {
      if (!subjectId) {
        GUILDS_CATALOG.length = 0;
        TIC2_GUILDS_CATALOG.length = 0;
        CYR_GUILDS_CATALOG.length = 0;
        FYQ3_GUILDS_CATALOG.length = 0;
        list.forEach(g => {
          const defaultImg = g.subject_id === 'tic2'
            ? `img/${g.id}.png`
            : g.subject_id === 'fyq3'
              ? `img/gremios/fyq3/${g.id}.svg`
              : `img/gremios/${g.id}.png`;
          const item = {
            id: g.id,
            subject_id: g.subject_id,
            name: g.name,
            icon: g.icon,
            image: g.image_url || g.image || defaultImg,
            color: g.color,
            desc: g.description,
            description: g.description
          };
          GUILDS_CATALOG.push(item);
          if (g.subject_id === 'tic2') TIC2_GUILDS_CATALOG.push(item);
          if (g.subject_id === 'cyr') CYR_GUILDS_CATALOG.push(item);
          if (g.subject_id === 'fyq3') FYQ3_GUILDS_CATALOG.push(item);
        });
        // Fallback local de gremios FyQ3 si aún no se ha ejecutado el seed SQL
        if (FYQ3_GUILDS_CATALOG.length === 0) {
          DEFAULT_FYQ3_GUILDS.forEach(fg => {
            FYQ3_GUILDS_CATALOG.push(fg);
            GUILDS_CATALOG.push(fg);
          });
        }
        return GUILDS_CATALOG;
      } else {
        const mapped = list.map(g => {
          const defaultImg = g.subject_id === 'tic2'
            ? `img/${g.id}.png`
            : g.subject_id === 'fyq3'
              ? `img/gremios/fyq3/${g.id}.svg`
              : `img/gremios/${g.id}.png`;
          return {
            id: g.id,
            subject_id: g.subject_id,
            name: g.name,
            icon: g.icon,
            image: g.image_url || g.image || defaultImg,
            color: g.color,
            desc: g.description,
            description: g.description
          };
        });
        if (String(subjectId).toLowerCase().includes('tic')) {
          TIC2_GUILDS_CATALOG.length = 0;
          TIC2_GUILDS_CATALOG.push(...mapped);
        } else if (String(subjectId).toLowerCase().includes('fyq')) {
          FYQ3_GUILDS_CATALOG.length = 0;
          FYQ3_GUILDS_CATALOG.push(...mapped);
        } else {
          CYR_GUILDS_CATALOG.length = 0;
          CYR_GUILDS_CATALOG.push(...mapped);
        }
        return mapped;
      }
    }
  } catch (err) {
    console.error('Error cargando gremios desde la BBDD:', err);
  }
  return subjectId ? getGuildsForSubject(subjectId) : GUILDS_CATALOG;
}

export async function initGamification() {
  if (!_initPromise) {
    _initPromise = Promise.all([
      loadLeagues(),
      loadGameXPConfigs(),
      loadMedals(),
      loadGuilds()
    ]).catch(err => {
      console.warn('Advertencia durante la precarga de gamificación:', err);
    });
  }
  return _initPromise;
}

// Iniciar precarga inmediata al importar el módulo
initGamification();

// ──────────────────────────────────────────────────────────────────────
//  LIGAS UNIFICADAS
// ──────────────────────────────────────────────────────────────────────

export function getLeague(xp) {
  const points = Number(xp) || 0;
  for (const league of LEAGUES) {
    const min = league.pts !== undefined ? league.pts : (league.min_xp || 0);
    if (points >= min) return league;
  }
  return LEAGUES[LEAGUES.length - 1] || { id: 'bronce', name: 'Liga Bronce', pts: 0, min_xp: 0, icon: '🥉', color: '#cd6133' };
}

export function renderLeagueCard(points) {
  const liga = getLeague(points);
  return `
    <div class="gamification-card" style="border: 2px solid ${liga.color}; border-radius: 8px; padding: 15px; text-align: center;">
      <div style="font-size: 2.5rem;">${liga.icon}</div>
      <h4 style="color: ${liga.color}; margin: 10px 0 5px 0;">${liga.name}</h4>
      <p style="margin: 0; font-size: 1.1rem; font-weight: bold;">${points} XP</p>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────────────
//  CONFIGURACIÓN XP POR JUEGO
// ──────────────────────────────────────────────────────────────────────

/**
 * Calcula XP ganado en base a la puntuación del juego.
 * Tolera argumentos tanto (gameId, score) como (score, gameId).
 */
export function computeGameXP(arg1, arg2, nPartidas = 1, previousMaxScore = 0) {
  let gameId = 'default';
  let score = 0;

  if (typeof arg1 === 'number' && typeof arg2 === 'string') {
    score = arg1; gameId = arg2;
  } else {
    gameId = String(arg1 || 'default'); score = Number(arg2) || 0;
  }

  if (score <= 0) return 5; // Mínimo 5 XP por participar

  const cfg = GAME_XP_CONFIG[gameId] || GAME_XP_CONFIG['default'] || { maxRef: 100, base: 70 };
  const basePlay = 5;

  const getScoreXP = (s) => {
    const ratio = Math.min(2.0, s / Math.max(1, cfg.maxRef));
    const scoreFactor = Math.pow(ratio, 0.65);
    return cfg.base * scoreFactor;
  };

  if (nPartidas <= 1) {
    return Math.max(5, Math.round(basePlay + getScoreXP(score)));
  } else {
    if (score > previousMaxScore) {
      const delta = getScoreXP(score) - getScoreXP(previousMaxScore);
      return Math.max(5, Math.round(basePlay + Math.max(0, delta)));
    } else {
      return basePlay;
    }
  }
}

// ──────────────────────────────────────────────────────────────────────
//  GREMIOS POR ASIGNATURA
// ──────────────────────────────────────────────────────────────────────
export function getGuildsForSubject(subjectId) {
  const sub = String(subjectId || '').toLowerCase();
  if (sub.includes('tic')) {
    return TIC2_GUILDS_CATALOG.length > 0 ? TIC2_GUILDS_CATALOG : GUILDS_CATALOG.filter(g => g.subject_id === 'tic2');
  }
  if (sub.includes('fyq')) {
    return FYQ3_GUILDS_CATALOG.length > 0 ? FYQ3_GUILDS_CATALOG : DEFAULT_FYQ3_GUILDS;
  }
  return CYR_GUILDS_CATALOG.length > 0 ? CYR_GUILDS_CATALOG : GUILDS_CATALOG.filter(g => g.subject_id === 'cyr');
}

// ──────────────────────────────────────────────────────────────────────
//  MEDALLAS POR ASIGNATURA
// ──────────────────────────────────────────────────────────────────────
export function getMedalsForSubject(subjectId) {
  const sub = String(subjectId || '').toLowerCase();
  if (sub.includes('tic')) {
    return TIC2_MEDALS_CATALOG.length > 0 ? TIC2_MEDALS_CATALOG : MEDALS_CATALOG.filter(m => m.subject_id === 'tic2');
  }
  if (sub.includes('fyq')) {
    return FYQ3_MEDALS_CATALOG.length > 0 ? FYQ3_MEDALS_CATALOG : DEFAULT_FYQ3_MEDALS;
  }
  return CYR_MEDALS_CATALOG.length > 0 ? CYR_MEDALS_CATALOG : MEDALS_CATALOG.filter(m => m.subject_id === 'cyr');
}

export function getMedalById(medalId, subjectId = null) {
  if (subjectId) {
    const list = getMedalsForSubject(subjectId);
    const found = list.find(m => m.id === medalId);
    if (found) return found;
  }
  return MEDALS_CATALOG.find(m => m.id === medalId) || null;
}

// ──────────────────────────────────────────────────────────────────────
//  RANKING DE GREMIOS POR CLASE (ESTRICTAMENTE AISLADO)
// ──────────────────────────────────────────────────────────────────────
export async function getGuildRanking(classId, subjectId) {
  if (!classId) return [];

  const guilds = await loadGuilds(subjectId);
  const { data, error } = await supabase
    .from('class_members')
    .select('student_id, users(id, xp, guild_id, display_name, display_name_anon, avatar)')
    .eq('class_id', classId);

  if (error || !data) return guilds.map(g => ({ ...g, points: 0, members: 0, totalXP: 0 }));

  const counts = {};
  const points = {};
  const membersByGuild = {};

  guilds.forEach(g => {
    counts[g.name] = 0;
    points[g.name] = 0;
    membersByGuild[g.name] = [];
  });

  data.forEach(row => {
    const u = row.users;
    if (!u) return;
    const gName = guilds.find(g => g.id === u.guild_id || g.name === u.guild_id)?.name;
    if (gName && counts[gName] !== undefined) {
      counts[gName]++;
      points[gName] += (u.xp || 0);
      membersByGuild[gName].push({
        uid: u.id,
        displayName: u.display_name,
        displayNameAnonymized: u.display_name_anon,
        photoURL: u.avatar,
        puntosTotal: u.xp || 0
      });
    }
  });

  return guilds.map(g => {
    const gMembers = (membersByGuild[g.name] || []).sort((a,b) => b.puntosTotal - a.puntosTotal);
    return {
      ...g,
      points: points[g.name] || 0,
      totalXP: points[g.name] || 0,
      members: counts[g.name] || 0,
      mvp: gMembers[0] || null,
      memberList: gMembers
    };
  }).sort((a, b) => b.points - a.points);
}

// ──────────────────────────────────────────────────────────────────────
//  XP Y MEDALLAS — ADQUISICIÓN UNIFICADA
// ──────────────────────────────────────────────────────────────────────
export async function addXP(userId, xp, subjectId = null, eventType = null) {
  if (!userId || xp <= 0) return { success: false };

  // Asegurar que las ligas y medallas estén cargadas
  await initGamification();

  const profile = await getUserProfile(userId);
  if (!profile) return { success: false };

  const prevXP     = profile.xp || profile.puntosTotal || 0;
  const newXP      = prevXP + xp;
  const prevLeague = getLeague(prevXP);
  const newLeague  = getLeague(newXP);

  await updateUserProfile(userId, { xp: newXP, puntosTotal: newXP });

  // Evaluar medallas automáticas si aún no las otorgó el trigger SQL
  const sub = subjectId || profile.subject_id;
  const nuevasMedallas = await _evaluarMedallasAutomaticas(userId, newXP, profile.logros || [], sub, eventType);

  const leagueUp = newLeague.id !== prevLeague.id && newXP > prevXP;
  return { success: true, newXP, prevXP, leagueUp, newLeague, prevLeague, nuevasMedallas };
}

export const addXPAndCheckLogros = addXP;
export const addPointsAndCheckLogros = addXP;

export async function awardMedal(userId, medalId, subjectId = null) {
  await initGamification();

  const profile = await getUserProfile(userId);
  if (!profile) return { success: false };

  const logros = profile.logros || [];
  const hasMedal = logros.some(m => (typeof m === 'string' ? m : m.id) === medalId);
  if (hasMedal) return { success: false, alreadyHad: true };

  const medal = getMedalById(medalId, subjectId || profile.subject_id);
  // users.logros en PostgreSQL es TEXT[] (array de IDs de medalla)
  const normalizedLogros = logros.map(m => (typeof m === 'string' ? m : (m?.id || String(m))));
  const newLogros = [...normalizedLogros, medalId];
  const medalXP = (medal && medal.xp_value) ? medal.xp_value : (MEDAL_XP[medalId] || 0);

  const updates = { logros: newLogros };
  if (medalXP > 0) {
    const curXP = profile.xp || profile.puntosTotal || 0;
    updates.xp = curXP + medalXP;
    updates.puntosTotal = curXP + medalXP;
  }

  await updateUserProfile(userId, updates);
  return { success: true, medal: medal || { id: medalId }, xpAwarded: medalXP };
}

async function _evaluarMedallasAutomaticas(userId, newXP, currentLogros, subjectId, eventType = null) {
  const logrosSet = new Set(currentLogros.map(l => typeof l === 'string' ? l : l.id));
  const nuevas = [];

  const isTic2 = String(subjectId || '').toLowerCase().includes('tic');
  const xpThresholds = isTic2 ? [
    { id: 'novato',     pts: 3500 },
    { id: 'aprendiz',   pts: 12000 },
    { id: 'veterano',   pts: 35000 },
    { id: 'leyenda',    pts: 100000 }
  ] : [
    { id: 'novato',     pts: 500 },
    { id: 'aprendiz',   pts: 2000 },
    { id: 'veterano',   pts: 5000 },
    { id: 'maestro_xp', pts: 15000 },
    { id: 'cibernauta', pts: 30000 },
    { id: 'leyenda',    pts: 100000 }
  ];

  for (const t of xpThresholds) {
    if (newXP >= t.pts && !logrosSet.has(t.id)) {
      const res = await awardMedal(userId, t.id, subjectId);
      if (res.success) nuevas.push(res.medal);
    }
  }

  // Medallas temporales (Horario peninsular de Madrid)
  // ÚNICAMENTE para actividades interactivas directas del alumno (juegos y tests).
  // Las tareas offline, exámenes o correcciones del docente NUNCA deben otorgar medallas de horario.
  if (eventType === 'game' || eventType === 'topic_test') {
    const h = parseInt(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: 'numeric', hour12: false }).format(new Date()), 10);
    const d = new Date().getDay();
    if (h >= 7 && h <= 8 && !logrosSet.has('madrugador')) {
      const r = await awardMedal(userId, 'madrugador', subjectId); if (r.success) nuevas.push(r.medal);
    }
    if (h >= 20 && h < 22 && !logrosSet.has('repaso_nocturno')) {
      const r = await awardMedal(userId, 'repaso_nocturno', subjectId); if (r.success) nuevas.push(r.medal);
    }
    if ((d === 0 || d === 6) && !logrosSet.has('finde')) {
      const r = await awardMedal(userId, 'finde', subjectId); if (r.success) nuevas.push(r.medal);
    }
  }

  return nuevas;
}

// ──────────────────────────────────────────────────────────────────────
//  SUSCRIPCIÓN EN TIEMPO REAL A GAMIFICACIÓN (Supabase Realtime)
// ──────────────────────────────────────────────────────────────────────
let _gamificationChannel = null;

export function initGamificationRealtime(userId, onUpdate = null) {
  if (!userId || _gamificationChannel) return;

  _gamificationChannel = supabase
    .channel(`gamification-user-${userId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'users',
      filter: `id=eq.${userId}`
    }, payload => {
      const oldXP = payload.old?.xp || 0;
      const newXP = payload.new?.xp || 0;
      const oldLogros = payload.old?.logros || [];
      const newLogros = payload.new?.logros || [];

      // Detectar subida de liga
      const prevLeague = getLeague(oldXP);
      const newLeague  = getLeague(newXP);
      if (newLeague.id !== prevLeague.id && newXP > oldXP) {
        triggerConfetti();
        showToast('¡Ascenso de Liga! 🏆', `¡Has ascendido a ${newLeague.name}! ${newLeague.icon}`, 'success');
      }

      // Detectar nuevas medallas
      const oldSet = new Set(oldLogros.map(m => typeof m === 'string' ? m : m.id));
      const unlocked = newLogros.filter(m => !oldSet.has(typeof m === 'string' ? m : m.id));
      unlocked.forEach(m => {
        const medalId = typeof m === 'string' ? m : m.id;
        const medalObj = getMedalById(medalId);
        triggerConfetti();
        showToast('¡Medalla Desbloqueada! 🎖️', `¡Has conseguido: ${medalObj?.name || medalId}! ${medalObj?.icon || '⭐'}`, 'success');
      });

      if (typeof onUpdate === 'function') {
        onUpdate({
          user: payload.new,
          xpGained: Math.max(0, newXP - oldXP),
          unlockedMedals: unlocked,
          newLeague
        });
      }
    })
    .subscribe();
}
