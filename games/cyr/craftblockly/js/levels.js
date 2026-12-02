// ═══════════════════════════════════════════════════════════════════════
//  CRAFTCODE — levels.js
//  50 niveles avanzados de Minecraft en 10 Biomas (Overworld → Nether → End)
//
//  Leyenda de casillas del mundo voxel:
//    '#' = Bedrock indestructible (impasable)
//    'W' = Agua profunda (impasable, detectable con 'water_ahead')
//    'B' = Bloque minable (madera/piedra/obsidiana blanda -> usar 'picar')
//    'L' = Lava / Vacío (impasable -> usar 'poner puente' para crear '=')
//    'K' = Señal Redstone en suelo (transitable, detectable con 'redstone_ahead')
//    'D' = Diamante / Cristal del End (coleccionable obligatorio antes del Portal)
//    '.' = Suelo transitable
//    'S' = Inicio del jugador
//    'P' = Portal / Objetivo del nivel
//
//  Direcciones iniciales: 0=Norte, 1=Este, 2=Sur, 3=Oeste
// ═══════════════════════════════════════════════════════════════════════

export const ZONES = [
  { id: 'madera',   name: 'Zona 1 · Aldea y Bosque',   city: 'Overworld · Llanura',  badgeId: 'craftblockly_madera',   color: '#65A30D', icon: '🪵', mapPos: { x: 10, y: 74 }, levels: [1, 5] },
  { id: 'hierro',   name: 'Zona 2 · Minas Abandonadas',city: 'Subsuelo · Hierro',    badgeId: 'craftblockly_hierro',   color: '#94A3B8', icon: '⛏️', mapPos: { x: 21, y: 38 }, levels: [6, 10] },
  { id: 'redstone', name: 'Zona 3 · Cavernas Redstone',city: 'Circuitos Redstone',   badgeId: 'craftblockly_redstone', color: '#EF4444', icon: '🔴', mapPos: { x: 33, y: 72 }, levels: [11, 15] },
  { id: 'jungla',   name: 'Zona 4 · Templo Jungla',    city: 'Selva Antigua',        badgeId: 'craftblockly_jungla',   color: '#22C55E', icon: '🌿', mapPos: { x: 44, y: 34 }, levels: [16, 20] },
  { id: 'diamante', name: 'Zona 5 · Monumento Océano', city: 'Sima de Diamantes',    badgeId: 'craftblockly_diamante', color: '#06B6D4', icon: '💎', mapPos: { x: 54, y: 74 }, levels: [21, 25] },
  { id: 'nether',   name: 'Zona 6 · Fortaleza Nether', city: 'Dimensión Nether',     badgeId: 'craftblockly_nether',   color: '#F97316', icon: '🔥', mapPos: { x: 63, y: 36 }, levels: [26, 30] },
  { id: 'bastion',  name: 'Zona 7 · Bastión Piglin',   city: 'Nether · Oro',         badgeId: 'craftblockly_bastion',  color: '#EAB308', icon: '🪙', mapPos: { x: 72, y: 76 }, levels: [31, 35] },
  { id: 'warden',   name: 'Zona 8 · Ciudad Antigua',   city: 'Deep Dark · Warden',   badgeId: 'craftblockly_warden',   color: '#0284C7', icon: '🌌', mapPos: { x: 80, y: 42 }, levels: [36, 40] },
  { id: 'end',      name: 'Zona 9 · Fortaleza End',    city: 'Stronghold · Portal',  badgeId: 'craftblockly_end',      color: '#A855F7', icon: '👁️', mapPos: { x: 88, y: 68 }, levels: [41, 45] },
  { id: 'dragon',   name: 'Zona 10 · El End · Dragón', city: 'Isla del Dragón',      badgeId: 'craftblockly_dragon',   color: '#7E22CE', icon: '🐉', mapPos: { x: 92, y: 20 }, levels: [46, 50] }
];

const B_MINE  = ['craft_move_forward', 'craft_turn_left', 'craft_turn_right', 'craft_mine', 'craft_repeat'];
const B_LAVA  = [...B_MINE, 'craft_place_bridge', 'craft_if', 'craft_if_else'];
const B_WHILE = [...B_LAVA, 'craft_while_not_goal'];
const B_ALL   = [...B_WHILE, 'craft_while_sensor', 'craft_define_fn', 'craft_call_fn'];

export const LEVELS = [
  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 1 (Niveles 1–5) · ALDEA Y BOSQUE — Repaso + Minar ⛏️
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 1, zoneId: 'madera', title: 'Bosque Inicial', subtitle: 'Pica los troncos que bloquean el camino',
    biome: 'overworld', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 45, xpOptimalBonus: 20, allowedBlocks: B_MINE,
    hint: 'Antes de avanzar sobre un bloque rompible (madera/piedra), usa el bloque "⛏️ picar". Repite el patrón o conéctalo en secuencia.',
    grid: [
      '#######',
      '#S.B.P#',
      '#######'
    ]
  },
  {
    id: 2, zoneId: 'madera', title: 'Aldea Llanura', subtitle: 'Repite picar y avanzar en línea',
    biome: 'overworld', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 50, xpOptimalBonus: 20, allowedBlocks: B_MINE,
    hint: 'Hay 5 bloques seguidos de madera: usa "repetir 5 veces { picar, avanzar }" y un último "avanzar" hasta el portal.',
    grid: [
      '#########',
      '#SBBBBBP#',
      '#########'
    ]
  },
  {
    id: 3, zoneId: 'madera', title: 'Cantera Norte', subtitle: 'Túnel en L excavado con bucles',
    biome: 'overworld', startDir: 1, optimalBlocks: 9, maxBlocks: 12,
    xpBase: 55, xpOptimalBonus: 25, allowedBlocks: B_MINE,
    hint: 'Pica y avanza 2 veces, avanza a la esquina, gira a la derecha, pica y avanza 2 veces y entra al portal.',
    grid: [
      '#######',
      '#SBB.##',
      '####B##',
      '####B##',
      '####P##',
      '#######'
    ]
  },
  {
    id: 4, zoneId: 'madera', title: 'Muralla Aldea', subtitle: 'Escalera sellada con adoquín',
    biome: 'overworld', startDir: 1, optimalBlocks: 8, maxBlocks: 11,
    xpBase: 60, xpOptimalBonus: 25, allowedBlocks: B_MINE,
    hint: 'Cada escalón necesita: picar, avanzar, girar derecha, picar, avanzar, girar izquierda. ¡Repítelo 3 veces y avanza al portal!',
    grid: [
      '#######',
      '#SB####',
      '##BB###',
      '###BB##',
      '####BP#',
      '#######'
    ]
  },
  {
    id: 5, zoneId: 'madera', title: 'Forja del Aldeano', subtitle: 'Túnel en U con bucle anidado',
    biome: 'mines', startDir: 1, optimalBlocks: 6, maxBlocks: 10,
    xpBase: 70, xpOptimalBonus: 30, allowedBlocks: B_MINE,
    hint: '3 lados iguales de 3 bloques minables + 1 paso libre girando a la derecha: mete "repetir 3 { picar, avanzar }", "avanzar" y "girar derecha" dentro de "repetir 3".',
    grid: [
      '#######',
      '#SBBB.#',
      '#####B#',
      '#####B#',
      '#####B#',
      '#PBBB.#',
      '#######'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 2 (Niveles 6–10) · MINAS ABANDONADAS — Puentes sobre Lava 🧱
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 6, zoneId: 'hierro', title: 'Río de Lava', subtitle: 'Tiende puentes sobre la lava ardiente',
    biome: 'mines', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 60, xpOptimalBonus: 25, allowedBlocks: B_LAVA,
    hint: 'Usa "🧱 poner puente" antes de cruzar cada casilla de lava. Repite { poner puente, avanzar } 4 veces y avanza al portal.',
    grid: [
      '########',
      '#SLLLLP#',
      '########'
    ]
  },
  {
    id: 7, zoneId: 'hierro', title: 'Galería de Hierro', subtitle: 'Construye puente solo donde hay lava',
    biome: 'mines', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 65, xpOptimalBonus: 25, allowedBlocks: B_LAVA,
    hint: 'El pasillo alterna tierra y lava: dentro de "repetir 7 veces", pon "SI hay lava adelante { poner puente }" seguido de "avanzar".',
    grid: [
      '##########',
      '#S.L..L.P#',
      '##########'
    ]
  },
  {
    id: 8, zoneId: 'hierro', title: 'Grieta Volcánica', subtitle: 'Decide entre picar roca o poner puente',
    biome: 'mines', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 70, xpOptimalBonus: 30, allowedBlocks: B_LAVA,
    hint: 'En cada paso del bucle: si hay bloque minable adelante → picar; si hay lava adelante → poner puente; luego avanzar.',
    grid: [
      '###########',
      '#S.B.L.B.P#',
      '###########'
    ]
  },
  {
    id: 9, zoneId: 'hierro', title: 'Mina Abandonada', subtitle: 'Curvas de bedrock, piedra y fosos de lava',
    biome: 'mines', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: B_LAVA,
    hint: 'Repite 18 veces: si hay bloque minable pica; si hay lava pon puente; si hay camino adelante avanza; si no, gira a la derecha.',
    grid: [
      '########',
      '#S.B.L.#',
      '######B#',
      '##P###L#',
      '##B###.#',
      '##.L.B.#',
      '########'
    ]
  },
  {
    id: 10, zoneId: 'hierro', title: 'Cámara del Minero', subtitle: 'Prueba de Minas: giros a ambos lados',
    biome: 'mines', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: B_LAVA,
    hint: 'Pica si hay roca, pon puente si hay lava, avanza si hay camino; si hay bedrock, comprueba si hay camino a la derecha o gira izquierda.',
    grid: [
      '#########',
      '#S.B.####',
      '####.####',
      '####L####',
      '####.B.##',
      '######.##',
      '##P.L..##',
      '#########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 3 (Niveles 11–15) · CAVERNAS DE REDSTONE — Mientras + Sensores 🔴
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 11, zoneId: 'redstone', title: 'Veta de Redstone', subtitle: 'Las marcas de Redstone guían tus giros',
    biome: 'redstone', startDir: 1, optimalBlocks: 5, maxBlocks: 8,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: B_WHILE,
    hint: 'Mientras no llegues al portal: SI hay redstone adelante { avanzar, girar derecha } SI NO { avanzar }.',
    grid: [
      '########',
      '#S...K##',
      '#####.##',
      '##P##.##',
      '##.##.##',
      '##K..K##',
      '########'
    ]
  },
  {
    id: 12, zoneId: 'redstone', title: 'Circuito Este', subtitle: 'Mientras + minar galerías desconocidas',
    biome: 'redstone', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 80, xpOptimalBonus: 30, allowedBlocks: B_WHILE,
    hint: 'Usa "mientras NO llegue al Portal": si hay bloque minable pica; si hay camino adelante avanza; si no, gira a la derecha.',
    grid: [
      '#########',
      '#S.BB.B.#',
      '#######.#',
      '#B.B..#B#',
      '#.#P#.#.#',
      '#.#B..#.#',
      '#.#####.#',
      '#..B.B..#',
      '#########'
    ]
  },
  {
    id: 13, zoneId: 'redstone', title: 'Túnel de Impulsos', subtitle: 'Redstone para girar izquierda + lava',
    biome: 'redstone', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: B_WHILE,
    hint: 'Mientras no llegues: si hay lava pon puente; si hay redstone avanza y gira izquierda; si hay camino adelante avanza; si no, gira derecha.',
    grid: [
      '#########',
      '####.L.##',
      '####.#.##',
      '#S.LK#.##',
      '######L##',
      '######KP#',
      '#########'
    ]
  },
  {
    id: 14, zoneId: 'redstone', title: 'Cruce Subterráneo', subtitle: 'Distingue agua, lava y roca con Mientras',
    biome: 'redstone', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: B_WHILE,
    hint: 'Pica rocas, tiende puente en lava; si te topas con AGUA gira derecha, y si te topas con BEDROCK gira izquierda.',
    grid: [
      '##########',
      '#S.B.W####',
      '####.#####',
      '####.BLW##',
      '######.###',
      '##P###.###',
      '##.###.###',
      '#W..B..###',
      '######W###'
    ]
  },
  {
    id: 15, zoneId: 'redstone', title: 'Núcleo Redstone', subtitle: 'Serpiente industrial con roca y lava',
    biome: 'redstone', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: B_WHILE,
    hint: 'Un solo algoritmo universal de 10 bloques cruza toda la serpiente de piedra y lava hasta el Núcleo Redstone.',
    grid: [
      '###########',
      '#S.B..L.B.#',
      '#########.#',
      '#.L.B..B..#',
      '#.#########',
      '#..B.L..B.#',
      '#########.#',
      '#P.B..L...#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 4 (Niveles 16–20) · TEMPLO DE LA JUNGLA — Laberintos + Acción 🌿
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 16, zoneId: 'jungla', title: 'Entrada del Templo', subtitle: 'Regla de la mano derecha + picar pasos',
    biome: 'jungle', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: B_WHILE,
    hint: 'Si hay bloque minable adelante pica; luego aplica la regla de la mano derecha (derecha → adelante → izquierda).',
    grid: [
      '#########',
      '#S.B....#',
      '#W###.#.#',
      '#.B...#.#',
      '###.###.#',
      '#P..B.#.#',
      '#########'
    ]
  },
  {
    id: 17, zoneId: 'jungla', title: 'Pasillo Musgoso', subtitle: 'Mano izquierda + puentes sobre lava',
    biome: 'jungle', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 95, xpOptimalBonus: 35, allowedBlocks: B_WHILE,
    hint: 'Si hay lava adelante pon puente; después sigue siempre la pared izquierda (izquierda → adelante → derecha).',
    grid: [
      '#########',
      '#P.L..#.#',
      '###.###.#',
      '#..L..#.#',
      '#W###.#.#',
      '#S..L...#',
      '#########'
    ]
  },
  {
    id: 18, zoneId: 'jungla', title: 'Sala de Trampas', subtitle: 'Callejones sin salida con puertas selladas',
    biome: 'jungle', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: B_WHILE,
    hint: 'Pica cualquier bloque que obstruya el paso y usa la regla de la mano derecha para salir de todos los callejones.',
    grid: [
      '###########',
      '#S.B#..B..#',
      '###.#.###.#',
      '#...#.#P#.#',
      '#.###.#.#.#',
      '#..B..#...#',
      '#.#########',
      '#....B....#',
      '###########'
    ]
  },
  {
    id: 19, zoneId: 'jungla', title: 'Ruinas Profundas', subtitle: 'Laberinto mixto con rocas y fosos de lava',
    biome: 'jungle', startDir: 2, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 105, xpOptimalBonus: 40, allowedBlocks: B_WHILE,
    hint: 'Comprueba primero si hay bloque minable (picar) y si hay lava (poner puente), y luego aplica la regla de la mano izquierda.',
    grid: [
      '###########',
      '#S#.B.W.L.#',
      '#.#.#.W.#.#',
      '#...#...#.#',
      '###W#####.#',
      '#..B.K..#.#',
      '#.#######.#',
      '#.#P.L.B..#',
      '###########'
    ]
  },
  {
    id: 20, zoneId: 'jungla', title: 'Cámara del Tesoro', subtitle: 'Gran Templo de la Esmeralda Ancestral',
    biome: 'jungle', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 115, xpOptimalBonus: 45, allowedBlocks: B_WHILE,
    hint: 'Combina picar + poner puente + regla de la mano derecha para superar todo el Templo de la Jungla.',
    grid: [
      '###########',
      '#S.B..#L..#',
      '#.###.#.#.#',
      '#.#.L.#.#.#',
      '#.#.###.#.#',
      '#..B#P..#.#',
      '###.#####.#',
      '#..L...B..#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 5 (Niveles 21–25) · MONUMENTO OCEÁNICO — Diamantes 💎 + Portal
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 21, zoneId: 'diamante', title: 'Sima de Diamantes', subtitle: 'Recoge todos los diamantes para abrir el Portal',
    biome: 'ocean', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 95, xpOptimalBonus: 35, allowedBlocks: B_WHILE,
    hint: 'El Portal solo se activa tras recoger los 3 diamantes (💎). Sigue el pasillo con "mientras NO llegue al Portal".',
    grid: [
      '#########',
      '#S.D....#',
      '#######.#',
      '#..D..#.#',
      '#.###.#.#',
      '#.P.#.D.#',
      '#########'
    ]
  },
  {
    id: 22, zoneId: 'diamante', title: 'Atrio Oceánico', subtitle: 'Espiral submarina con 3 diamantes',
    biome: 'ocean', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: B_WHILE,
    hint: 'Atraviesa la espiral picando los bloques que protegen los diamantes hasta llegar al centro.',
    grid: [
      '#########',
      '#S.D.B..#',
      '#######.#',
      '#B.D..#.#',
      '#.#P#.#.#',
      '#.#.B.#.#',
      '#.#####.#',
      '#..D....#',
      '#########'
    ]
  },
  {
    id: 23, zoneId: 'diamante', title: 'Bóveda Prismarina', subtitle: 'Diamantes protegidos por lava y piedra',
    biome: 'ocean', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 105, xpOptimalBonus: 40, allowedBlocks: B_WHILE,
    hint: 'Pica bloques, pon puentes sobre la lava y sigue el camino sinuoso recogiendo los 4 diamantes.',
    grid: [
      '###########',
      '#S.D.B..L.#',
      '#########.#',
      '#..L.D.B..#',
      '#.#########',
      '#D..B..L..#',
      '#########.#',
      '#P..B.D...#',
      '###########'
    ]
  },
  {
    id: 24, zoneId: 'diamante', title: 'Laberinto Abisal', subtitle: 'Explora ramas secundarias para cada diamante',
    biome: 'ocean', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: B_WHILE,
    hint: 'La regla de la mano derecha recorre también los callejones donde están escondidos los 3 diamantes antes de llegar al Portal.',
    grid: [
      '###########',
      '#S.D#..B..#',
      '###.#.###.#',
      '#...#.#P#.#',
      '#.###.#.#.#',
      '#..B..#...#',
      '#.#########',
      '#..D...D..#',
      '###########'
    ]
  },
  {
    id: 25, zoneId: 'diamante', title: 'Trono del Guardián', subtitle: 'Recoge 4 diamantes entre lava y piedra',
    biome: 'ocean', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 120, xpOptimalBonus: 50, allowedBlocks: B_WHILE,
    hint: 'Une picar + puente + mano derecha para recoger los 4 diamantes del Monumento Oceánico.',
    grid: [
      '###########',
      '#S....#.LD#',
      '#.###.#.#.#',
      '#D#.L.#.#.#',
      '#.#.###.#.#',
      '#.D.#P..#.#',
      '###.#####.#',
      '#..L.D.B..#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 6 (Niveles 26–30) · FORTALEZA DEL NETHER — Rutinas Modulares 🔥
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 26, zoneId: 'nether', title: 'Portal Carmesí', subtitle: 'Rodea columnas de bedrock con una rutina',
    biome: 'nether', startDir: 1, optimalBlocks: 13, maxBlocks: 17,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Las columnas # son indestructible bedrock. Define la rutina "esquivar" (izq, avanzar, der, avanzar, avanzar, der, avanzar, izq) para rodearlas.',
    grid: [
      '#############',
      '#...#...#...#',
      '#S#...#...#P#',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 27, zoneId: 'nether', title: 'Puente de Basalto', subtitle: 'Rutina de rodeo con minado en el puente',
    biome: 'nether', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 115, xpOptimalBonus: 45, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Si hay bloque minable pica; si hay camino adelante avanza; si hay bedrock ejecuta tu rutina "esquivar".',
    grid: [
      '#############',
      '#...#...#...#',
      '#S#.B.#.B.#P#',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 28, zoneId: 'nether', title: 'Valle de Almas', subtitle: 'Rutina + puentes de lava en 2 rumbos',
    biome: 'nether', startDir: 1, optimalBlocks: 17, maxBlocks: 22,
    xpBase: 120, xpOptimalBonus: 50, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Pon puente ante la lava, gira a la derecha al detectar agua, y usa "esquivar" ante las columnas de bedrock.',
    grid: [
      '##########',
      '#...#...##',
      '#S#.L.#.W#',
      '#######..#',
      '#######L.#',
      '#######..#',
      '#######P##',
      '##########'
    ]
  },
  {
    id: 29, zoneId: 'nether', title: 'Torre de Blazes', subtitle: 'Recoge 3 diamantes rodeando columnas',
    biome: 'nether', startDir: 1, optimalBlocks: 17, maxBlocks: 22,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Coloca los diamantes dentro de tu ruta de rodeo: al ejecutar "esquivar" recogerás automáticamente cada uno.',
    grid: [
      '#############',
      '#.D.#.D.#.D.#',
      '#S#.L.#.B.#P#',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 30, zoneId: 'nether', title: 'Altar de la Fortaleza', subtitle: '3 rumbos con lava, minado y rutina',
    biome: 'nether', startDir: 1, optimalBlocks: 19, maxBlocks: 24,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Combina picar (B), poner puente (L), girar derecha en agua (W) y tu rutina "esquivar" para cruzar los 3 flancos de la fortaleza.',
    grid: [
      '###########',
      '#.D.#...###',
      '#S#.L.#.BW#',
      '########..#',
      '#########.#',
      '########..#',
      '#P.B.#.L.##',
      '####.D.#W##',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 7 (Niveles 31–35) · BASTIÓN PIGLIN — Doble Rutina 🪙
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 31, zoneId: 'bastion', title: 'Puerta del Bastión', subtitle: 'Dos rutinas opuestas: bedrock arriba, agua abajo',
    biome: 'nether', startDir: 1, optimalBlocks: 24, maxBlocks: 29,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Define "maniobra_A" (rodeo por izquierda) para bedrock y "maniobra_B" (rodeo por derecha) para agua.',
    grid: [
      '#############',
      '#...#####...#',
      '#S#...W...#P#',
      '#####...#####',
      '#############'
    ]
  },
  {
    id: 32, zoneId: 'bastion', title: 'Pasarela Dorada', subtitle: 'Doble rutina + minar bloques de oro',
    biome: 'nether', startDir: 1, optimalBlocks: 26, maxBlocks: 31,
    xpBase: 130, xpOptimalBonus: 55, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Si hay bloque minable pica; si hay camino avanza; si hay agua usa "maniobra_B" (derecha); si hay bedrock usa "maniobra_A" (izquierda).',
    grid: [
      '#################',
      '#...#####...#####',
      '#S#.B.W.B.#.B.WP#',
      '#####...#####...#',
      '#################'
    ]
  },
  {
    id: 33, zoneId: 'bastion', title: 'Bóveda de Netherita', subtitle: 'Doble rutina + puentes de lava',
    biome: 'nether', startDir: 1, optimalBlocks: 26, maxBlocks: 31,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Pasa sobre la lava con "poner puente", rodea el agua por abajo (maniobra_B) y la bedrock por arriba (maniobra_A).',
    grid: [
      '#################',
      '#####...#####...#',
      '#SW.L.#.L.W.L.#P#',
      '#...#####...#####',
      '#################'
    ]
  },
  {
    id: 34, zoneId: 'bastion', title: 'Forja Piglin', subtitle: 'Doble rutina + giro de esquina en 2 rumbos',
    biome: 'nether', startDir: 1, optimalBlocks: 26, maxBlocks: 32,
    xpBase: 145, xpOptimalBonus: 60, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Si hay camino adelante avanza; si hay agua usa maniobra_B; si hay camino a la derecha gira derecha; si no, usa maniobra_A.',
    grid: [
      '##############',
      '#...#####...##',
      '#S#...W...#..#',
      '#####...####.#',
      '###########..#',
      '###########.W#',
      '###########..#',
      '###########.P#',
      '##############'
    ]
  },
  {
    id: 35, zoneId: 'bastion', title: 'Tesoro del Bastión', subtitle: 'Recoge 4 diamantes con doble rutina y minado',
    biome: 'nether', startDir: 1, optimalBlocks: 28, maxBlocks: 34,
    xpBase: 155, xpOptimalBonus: 65, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Une picar (B), poner puente (L), maniobra_A (rodeo izquierdo) y maniobra_B (rodeo derecho) para recoger los 4 diamantes.',
    grid: [
      '#################',
      '#.D.#####.D.#####',
      '#S#.L.W.B.#.L.WP#',
      '#####.D.#####.D.#',
      '#################'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 8 (Niveles 36–40) · CIUDAD ANTIGUA · WARDEN — Deep Dark 🌌
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 36, zoneId: 'warden', title: 'Oscuridad Profunda', subtitle: 'Laberinto de 13×9 con bloques y lava',
    biome: 'deepdark', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: B_ALL,
    hint: 'Pica bloques, pon puentes en lava y mantén siempre la pared izquierda (regla de la mano izquierda).',
    grid: [
      '#############',
      '#S.B..#.L...#',
      '#.###.#.###.#',
      '#.#...#...#.#',
      '#.#.#####.#.#',
      '#.#.#P..#B#.#',
      '#..L###.#.#.#',
      '###.....#...#',
      '#############'
    ]
  },
  {
    id: 37, zoneId: 'warden', title: 'Cripta Silenciosa', subtitle: 'Recoge 3 diamantes en la Ciudad Antigua',
    biome: 'deepdark', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 140, xpOptimalBonus: 55, allowedBlocks: B_ALL,
    hint: 'Pica, tiende puentes y aplica la regla de la mano derecha para barrer todas las criptas y recoger los 3 diamantes.',
    grid: [
      '#############',
      '#S.D#..B#..D#',
      '###.#.#.#.#.#',
      '#..L#.#...#.#',
      '#.###.#####.#',
      '#.#..B#...#.#',
      '#.#.###.#.#.#',
      '#..D#P..#L..#',
      '#############'
    ]
  },
  {
    id: 38, zoneId: 'warden', title: 'Puente del Warden', subtitle: 'Salto doble sobre barreras anchas + lava',
    biome: 'deepdark', startDir: 1, optimalBlocks: 19, maxBlocks: 24,
    xpBase: 145, xpOptimalBonus: 60, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Cada barrera mide 2 bloques de ancho (##): usa "repetir 3 { avanzar }" dentro de "esquivar", tiende puente en la lava y gira derecha al ver agua.',
    grid: [
      '##############',
      '#....#....####',
      '#S##.L.##.DW##',
      '##########..##',
      '##########D.##',
      '##########B.##',
      '##########..##',
      '##########P###',
      '##############'
    ]
  },
  {
    id: 39, zoneId: 'warden', title: 'Laberinto Abisal II', subtitle: '13×9 de piedra, lava y 3 diamantes',
    biome: 'deepdark', startDir: 2, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 150, xpOptimalBonus: 60, allowedBlocks: B_ALL,
    hint: 'Empiezas mirando al Sur. Pica, pon puente y sigue la mano derecha para recolectar los 3 diamantes.',
    grid: [
      '#############',
      '#S#.D.B.#...#',
      '#.#.###.#.#.#',
      '#...#D..#.#.#',
      '###.#.###.#.#',
      '#...#.#P#.#.#',
      '#.###.#.#.#.#',
      '#..D..B.#.L.#',
      '#############'
    ]
  },
  {
    id: 40, zoneId: 'warden', title: 'Portal de la Ciudad', subtitle: '4 rumbos del Deep Dark con diamantes',
    biome: 'deepdark', startDir: 1, optimalBlocks: 19, maxBlocks: 24,
    xpBase: 165, xpOptimalBonus: 65, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Pica rocas, pon puente en la lava, gira a la derecha al ver agua y ejecuta "esquivar" ante las columnas de bedrock en los 4 rumbos.',
    grid: [
      '###########',
      '#.D.#.D.###',
      '#S#.L.#.BW#',
      '###P####..#',
      '##..####D.#',
      '##.#L###..#',
      '##..####.##',
      '##WB.#..D##',
      '####...#W##',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 9 (Niveles 41–45) · FORTALEZA DEL END — Mientras [Sensor] 👁️
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 41, zoneId: 'end', title: 'Biblioteca Stronghold', subtitle: 'Usa el bucle "mientras [sensor]"',
    biome: 'end', startDir: 1, optimalBlocks: 12, maxBlocks: 16,
    xpBase: 150, xpOptimalBonus: 60, allowedBlocks: B_ALL,
    hint: 'Usa "🔄 mientras [hay bloque minable adelante] { picar, avanzar }" y "mientras [hay lava adelante] { poner puente, avanzar }" dentro de tu recorrido.',
    grid: [
      '###########',
      '#SBBBB.LL.#',
      '#########.#',
      '#..LL.BB..#',
      '#.#########',
      '#..BB.D.L.#',
      '#########.#',
      '#P..BBBB..#',
      '###########'
    ]
  },
  {
    id: 42, zoneId: 'end', title: 'Pasillo del Portal', subtitle: 'Doble rutina + tramos de minado y lava',
    biome: 'end', startDir: 1, optimalBlocks: 28, maxBlocks: 34,
    xpBase: 155, xpOptimalBonus: 65, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Despeja rocas y lava, rodea bedrock por arriba (maniobra_A) y agua por abajo (maniobra_B) mientras recoges los diamantes.',
    grid: [
      '#################',
      '#.D.#####.D.#####',
      '#S#.B.W.L.#.B.WP#',
      '#####.D.#####.D.#',
      '#################'
    ]
  },
  {
    id: 43, zoneId: 'end', title: 'Ciudad del End', subtitle: 'Laberinto Shulker con 4 diamantes',
    biome: 'end', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 160, xpOptimalBonus: 65, allowedBlocks: B_ALL,
    hint: 'Pica bloques, cruza la lava con puente y usa la regla de la mano izquierda para limpiar toda la Ciudad del End.',
    grid: [
      '#############',
      '#S.D#D.B..D.#',
      '#.#.#.#####.#',
      '#.#...#...#.#',
      '#.#####.#.#.#',
      '#.#...#.#P#.#',
      '#.#.#.#.###.#',
      '#..B#.#.LD..#',
      '#############'
    ]
  },
  {
    id: 44, zoneId: 'end', title: 'Barco del End', subtitle: 'Vuelta completa en 4 rumbos con 4 diamantes',
    biome: 'end', startDir: 1, optimalBlocks: 19, maxBlocks: 24,
    xpBase: 170, xpOptimalBonus: 70, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: 'Tu algoritmo de picar + puente + girar en agua + "esquivar" da la vuelta completa al Barco del End recogiendo los 4 diamantes.',
    grid: [
      '#############',
      '#.D.#.D.#####',
      '#S#.L.#.B..W#',
      '###P######..#',
      '##..######D.#',
      '##.#L#####..#',
      '##..######.##',
      '##W.#.L.#.B##',
      '###.D.#.D.W##',
      '#############'
    ]
  },
  {
    id: 45, zoneId: 'end', title: 'Altar del End', subtitle: 'Prueba final del Stronghold',
    biome: 'end', startDir: 1, optimalBlocks: 30, maxBlocks: 36,
    xpBase: 185, xpOptimalBonus: 75, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Combina picar, poner puente, maniobra_A (rodeo izq.), maniobra_B (rodeo der.) y girar derecha cuando hay camino a la derecha.',
    grid: [
      '##############',
      '#.D.#####.D.##',
      '#S#.L.W.B.#..#',
      '#####.D.####.#',
      '###########..#',
      '###########.W#',
      '########...D.#',
      '#P.B.#.L.W...#',
      '####.D.#######',
      '##############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 10 (Niveles 46–50) · EL END · DRAGÓN DEL END — Maestría Total 🐉
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 46, zoneId: 'dragon', title: 'Torre Obsidiana I', subtitle: 'Doble rutina + 4 cristales del End',
    biome: 'end', startDir: 1, optimalBlocks: 28, maxBlocks: 34,
    xpBase: 180, xpOptimalBonus: 70, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: 'Alterna maniobra_B (agua por abajo) y maniobra_A (bedrock por arriba) picando y poniendo puente por todo el puente de obsidiana.',
    grid: [
      '#################',
      '#####.D.#####.D.#',
      '#SW.B.#.L.W.B.#P#',
      '#.D.#####.D.#####',
      '#################'
    ]
  },
  {
    id: 47, zoneId: 'dragon', title: 'Torre Obsidiana II', subtitle: 'Laberinto Supremo I con 4 cristales',
    biome: 'end', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 190, xpOptimalBonus: 75, allowedBlocks: B_ALL,
    hint: 'Explora la segunda torre con picar + puente + mano derecha para recoger los 4 cristales antes de cruzar el portal.',
    grid: [
      '#############',
      '#S.D#..B#..D#',
      '###.#.#.#.#.#',
      '#D.L#.#...#.#',
      '#.###.#####.#',
      '#.#..L#...#.#',
      '#.#.###.#.#.#',
      '#..D#P..#B..#',
      '#############'
    ]
  },
  {
    id: 48, zoneId: 'dragon', title: 'Anillo de Obsidiana', subtitle: '4 rumbos con 5 desvíos, roca y lava',
    biome: 'end', startDir: 1, optimalBlocks: 19, maxBlocks: 24,
    xpBase: 200, xpOptimalBonus: 80, allowedBlocks: B_ALL, starterRoutine: 'esquivar',
    hint: '5 columnas de bedrock, lava, bloques minables y 5 cristales repartidos por los 4 puntos cardinales.',
    grid: [
      '#############',
      '#.D.#.D.#####',
      '#S#.B.#.L..W#',
      '###P######..#',
      '##..######D.#',
      '##.#B#####..#',
      '##..######L##',
      '##W.#.B.#.D##',
      '###.D.#.D.W##',
      '#############'
    ]
  },
  {
    id: 49, zoneId: 'dragon', title: 'Santuario Final', subtitle: 'Laberinto Supremo II con 5 cristales',
    biome: 'end', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 220, xpOptimalBonus: 90, allowedBlocks: B_ALL,
    hint: 'La penúltima cámara: combina picar, poner puente y la regla de la mano izquierda para recolectar los 5 cristales del End.',
    grid: [
      '#############',
      '#S.D.D#.B...#',
      '#.###.#.###.#',
      '#D#.L.#...#.#',
      '#.#.#####.#.#',
      '#.#.#P..#.#.#',
      '#D.D###.#.#.#',
      '###..L..#...#',
      '#############'
    ]
  },
  {
    id: 50, zoneId: 'dragon', title: 'Nido del Dragón · Nivel 50', subtitle: '¡El desafío definitivo contra el Dragón del End!',
    biome: 'end', startDir: 1, optimalBlocks: 30, maxBlocks: 36,
    xpBase: 300, xpOptimalBonus: 120, allowedBlocks: B_ALL, starterRoutine: 'maniobra_A',
    hint: '¡Nivel 50! Une picar (B), poner puente (L), maniobra_B (rodeo derecho sobre agua), giro a la derecha si hay camino a la derecha, y maniobra_A (rodeo izquierdo sobre bedrock) recogiendo los 5 cristales.',
    grid: [
      '##############',
      '#.D.#####.D.##',
      '#S#.B.W.L.#..#',
      '#####.D.####.#',
      '###########..#',
      '###########DW#',
      '########.....#',
      '#P.L.#.B.W...#',
      '####.D.#######',
      '##############'
    ]
  }
];

export function getLevelById(id) {
  return LEVELS.find(l => l.id === Number(id)) || LEVELS[0];
}

export function getLevelsByZone(zoneId) {
  return LEVELS.filter(l => l.zoneId === zoneId);
}

export function findTile(grid, char) {
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === char) return { x, y };
    }
  }
  return { x: 1, y: 1 };
}

export function countTiles(grid, char) {
  let c = 0;
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === char) c++;
    }
  }
  return c;
}
