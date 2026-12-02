// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — levels.js
//  10 niveles progresivos de la Región Kanto-Code (estilo Blockly Games)
//
//  Leyenda de casillas del mapa:
//    '#' = Árbol / Muro sólido (impasable)
//    'R' = Roca (impasable)
//    'W' = Agua (impasable, detectable por sensor 'water_ahead')
//    '.' = Camino de tierra (transitable)
//    'G' = Hierba alta (transitable, detectable por sensor 'tall_grass_ahead')
//    'S' = Posición inicial del entrenador (transitable)
//    'P' = Pokémon salvaje objetivo (meta!)
//
//  Direcciones iniciales:
//    0 = Norte (arriba), 1 = Este (derecha), 2 = Sur (abajo), 3 = Oeste (izquierda)
// ═══════════════════════════════════════════════════════════════════════

export const ZONES = [
  { id: 'secuencias',    name: 'Ruta 1 · Secuencias',   badgeId: 'pokeblockly_roca',     color: '#A8A29E', icon: '🪨' },
  { id: 'bucles',        name: 'Ruta 2 · Bucles',       badgeId: 'pokeblockly_cascada',  color: '#38BDF8', icon: '💧' },
  { id: 'condicionales', name: 'Ruta 3 · Decisiones',   badgeId: 'pokeblockly_trueno',   color: '#FFCB05', icon: '⚡' },
  { id: 'mientras',      name: 'Ruta 4 · Laberintos',   badgeId: 'pokeblockly_arcoiris', color: '#EC4899', icon: '🌈' },
  { id: 'funciones',     name: 'Liga PokéCode',         badgeId: 'pokeblockly_maestro',  color: '#F59E0B', icon: '🏆' }
];

export const LEVELS = [
  // ── ZONA 1: SECUENCIAS BÁSICAS ────────────────────────────────────────
  {
    id: 1,
    zoneId: 'secuencias',
    title: 'Pueblo Paleta',
    subtitle: 'Primeros pasos con secuencias',
    pokemonId: 25, // Pikachu
    biome: 'meadow',
    startDir: 1, // Este
    optimalBlocks: 5,
    maxBlocks: 8,
    xpBase: 40,
    xpOptimalBonus: 20,
    hint: 'Conecta bloques "avanzar" y "girar a la derecha" debajo de "Al iniciar aventura" para llegar hasta Pikachu.',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right'],
    mapPos: { x: 12, y: 74 },
    grid: [
      '######',
      '#S..##',
      '###.##',
      '###P##',
      '######'
    ]
  },
  {
    id: 2,
    zoneId: 'secuencias',
    title: 'Bosque Verde',
    subtitle: 'Esquivando rocas con giros',
    pokemonId: 1, // Bulbasaur
    biome: 'forest',
    startDir: 1, // Este
    optimalBlocks: 9,
    maxBlocks: 12,
    xpBase: 45,
    xpOptimalBonus: 20,
    hint: 'Alterna giros a la derecha y a la izquierda para sortear las rocas del bosque sin chocar.',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right'],
    mapPos: { x: 24, y: 54 },
    grid: [
      '######',
      '#S.R##',
      '##..##',
      '###.P#',
      '######'
    ]
  },

  // ── ZONA 2: BUCLES REPETIR ────────────────────────────────────────────
  {
    id: 3,
    zoneId: 'bucles',
    title: 'Ciudad Celeste',
    subtitle: 'El poder del bucle Repetir',
    pokemonId: 7, // Squirtle
    biome: 'coast',
    startDir: 1, // Este
    optimalBlocks: 5,
    maxBlocks: 7,
    xpBase: 55,
    xpOptimalBonus: 25,
    hint: 'El muelle es demasiado largo para poner tantos "avanzar". Usa el bloque "repetir N veces" para ahorrar bloques.',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right', 'poke_repeat'],
    mapPos: { x: 38, y: 34 },
    grid: [
      'WWWWWWWW',
      'WS....WW',
      'WWWWW.WW',
      'WWWWW.WW',
      'WWWWW.WW',
      'WWWWWPWW',
      'WWWWWWWW'
    ]
  },
  {
    id: 4,
    zoneId: 'bucles',
    title: 'Monte Moon',
    subtitle: 'Patrones en escalera',
    pokemonId: 4, // Charmander
    biome: 'cave',
    startDir: 1, // Este
    optimalBlocks: 5,
    maxBlocks: 7,
    xpBase: 60,
    xpOptimalBonus: 25,
    hint: 'Observa el escalón: avanzar, girar derecha, avanzar, girar izquierda... ¡Repite ese mismo patrón 4 veces!',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right', 'poke_repeat'],
    mapPos: { x: 48, y: 60 },
    grid: [
      'RRRRRRR',
      'RS.RRRR',
      'RR..RRR',
      'RRR..RR',
      'RRRR..R',
      'RRRRRPR',
      'RRRRRRR'
    ]
  },

  // ── ZONA 3: CONDICIONALES SI / SI-NO ──────────────────────────────────
  {
    id: 5,
    zoneId: 'condicionales',
    title: 'Central Eléctrica',
    subtitle: 'Decide con Si / Si-No',
    pokemonId: 81, // Magnemite
    biome: 'powerplant',
    startDir: 1, // Este
    optimalBlocks: 4,
    maxBlocks: 7,
    xpBase: 70,
    xpOptimalBonus: 30,
    hint: 'Dentro de un "repetir 18 veces", comprueba: SI hay camino adelante, avanza; SI NO, gira a la derecha.',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right', 'poke_repeat', 'poke_if', 'poke_if_else'],
    mapPos: { x: 60, y: 30 },
    grid: [
      '########',
      '#S.....#',
      '######.#',
      '##P###.#',
      '##.###.#',
      '##.....#',
      '########'
    ]
  },
  {
    id: 6,
    zoneId: 'condicionales',
    title: 'Pantano Silvestre',
    subtitle: 'Sensores de agua y hierba alta',
    pokemonId: 54, // Psyduck
    biome: 'marsh',
    startDir: 1, // Este
    optimalBlocks: 6,
    maxBlocks: 9,
    xpBase: 75,
    xpOptimalBonus: 30,
    hint: 'Puedes caminar sobre la hierba alta, ¡pero no sobre el agua! Si hay agua adelante gira a la derecha; si hay roca, a la izquierda.',
    allowedBlocks: ['poke_move_forward', 'poke_turn_left', 'poke_turn_right', 'poke_repeat', 'poke_if', 'poke_if_else'],
    mapPos: { x: 66, y: 66 },
    grid: [
      '########',
      '#S..W###',
      '###.####',
      '###.GGW#',
      '###R#.W#',
      '#####.P#',
      '#####R##'
    ]
  },

  // ── ZONA 4: BUCLES MIENTRAS + CONDICIONALES ───────────────────────────
  {
    id: 7,
    zoneId: 'mientras',
    title: 'Torre Lavanda',
    subtitle: 'Hasta llegar al Pokémon',
    pokemonId: 94, // Gengar
    biome: 'tower',
    startDir: 1, // Este
    optimalBlocks: 6,
    maxBlocks: 9,
    xpBase: 85,
    xpOptimalBonus: 35,
    hint: 'Usa "mientras NO llegue al Pokémon". Si hay camino adelante avanza; si no, comprueba si hay camino a la derecha o gira a la izquierda.',
    allowedBlocks: [
      'poke_move_forward', 'poke_turn_left', 'poke_turn_right',
      'poke_repeat', 'poke_while_not_goal', 'poke_if', 'poke_if_else'
    ],
    mapPos: { x: 76, y: 38 },
    grid: [
      '#########',
      '#S......#',
      '#######.#',
      '#.....#.#',
      '#.###.#.#',
      '#.P.#...#',
      '#########'
    ]
  },
  {
    id: 8,
    zoneId: 'mientras',
    title: 'Zona Safari',
    subtitle: 'Navegando un laberinto con bifurcaciones',
    pokemonId: 133, // Eevee
    biome: 'safari',
    startDir: 1, // Este
    optimalBlocks: 7,
    maxBlocks: 11,
    xpBase: 90,
    xpOptimalBonus: 35,
    hint: '¡Regla de la mano derecha! Mientras no llegues a Eevee: si hay camino a la derecha, gira derecha y avanza; si no, si hay camino adelante avanza; si no, gira izquierda.',
    allowedBlocks: [
      'poke_move_forward', 'poke_turn_left', 'poke_turn_right',
      'poke_repeat', 'poke_while_not_goal', 'poke_if', 'poke_if_else'
    ],
    mapPos: { x: 82, y: 72 },
    grid: [
      '#########',
      '#S..G...#',
      '#W###.#.#',
      '#.....#.#',
      '###.###.#',
      '#P..G.#.#',
      '#########'
    ]
  },

  // ── ZONA 5: FUNCIONES Y GIMNASIO FINAL ────────────────────────────────
  {
    id: 9,
    zoneId: 'funciones',
    title: 'Calle Victoria',
    subtitle: 'Crea tu propia rutina reutilizable',
    pokemonId: 149, // Dragonite
    biome: 'victory',
    startDir: 1, // Este
    optimalBlocks: 13,
    maxBlocks: 16,
    xpBase: 100,
    xpOptimalBonus: 40,
    hint: 'Define la rutina "esquivar" para rodear una roca por arriba (izq, avanzar, der, avanzar, avanzar, der, avanzar, izq) y llámala cada vez que el camino esté bloqueado.',
    starterRoutine: 'esquivar',
    allowedBlocks: [
      'poke_move_forward', 'poke_turn_left', 'poke_turn_right',
      'poke_repeat', 'poke_while_not_goal', 'poke_if', 'poke_if_else',
      'poke_define_fn', 'poke_call_fn'
    ],
    mapPos: { x: 90, y: 46 },
    grid: [
      '#############',
      '#...#...#...#',
      '#SR...R...RP#',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 10,
    zoneId: 'funciones',
    title: 'Meseta Añil · Liga Final',
    subtitle: 'El desafío maestro de Mewtwo',
    pokemonId: 150, // Mewtwo
    biome: 'league',
    startDir: 1, // Este
    optimalBlocks: 15,
    maxBlocks: 19,
    xpBase: 120,
    xpOptimalBonus: 50,
    hint: '¡Tu rutina "esquivar" funciona en cualquier dirección! Mientras no llegues a Mewtwo: si hay camino adelante avanza; si no, si hay agua adelante gira derecha; si no, ejecuta "esquivar".',
    starterRoutine: 'esquivar',
    allowedBlocks: [
      'poke_move_forward', 'poke_turn_left', 'poke_turn_right',
      'poke_repeat', 'poke_while_not_goal', 'poke_if', 'poke_if_else',
      'poke_define_fn', 'poke_call_fn'
    ],
    mapPos: { x: 92, y: 18 },
    grid: [
      '###########',
      '#...#...###',
      '#SR...R..W#',
      '########..#',
      '########R.#',
      '########..#',
      '#P...R...##',
      '####...#W##',
      '###########'
    ]
  }
];

export function getLevelById(id) {
  return LEVELS.find(l => l.id === Number(id)) || LEVELS[0];
}

export function findTile(grid, char) {
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === char) return { x, y };
    }
  }
  return { x: 1, y: 1 };
}
