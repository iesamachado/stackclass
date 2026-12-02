// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — levels.js
//  50 niveles progresivos repartidos en 10 Zonas de la Región de Kanto
//
//  Leyenda de casillas del mapa:
//    '#' = Árbol / Muro sólido (impasable)
//    'R' = Roca (impasable)
//    'W' = Agua (impasable, detectable por 'water_ahead')
//    '.' = Camino de tierra (transitable)
//    'G' = Hierba alta (transitable, detectable por 'tall_grass_ahead')
//    'S' = Posición inicial del entrenador (transitable)
//    'P' = Pokémon salvaje objetivo (meta!)
//
//  Direcciones iniciales:
//    0 = Norte (arriba), 1 = Este (derecha), 2 = Sur (abajo), 3 = Oeste (izquierda)
// ═══════════════════════════════════════════════════════════════════════

export const ZONES = [
  { id: 'roca',     name: 'Zona 1 · Secuencias',      city: 'Pueblo Paleta / Plateada', badgeId: 'pokeblockly_roca',     color: '#A8A29E', icon: '🪨', mapPos: { x: 11, y: 74 }, levels: [1, 5] },
  { id: 'cascada',  name: 'Zona 2 · Bucles Repetir',  city: 'Monte Moon / Celeste',     badgeId: 'pokeblockly_cascada',  color: '#38BDF8', icon: '💧', mapPos: { x: 24, y: 38 }, levels: [6, 10] },
  { id: 'trueno',   name: 'Zona 3 · Condicionales',   city: 'Carmín / Central',         badgeId: 'pokeblockly_trueno',   color: '#FFCB05', icon: '⚡', mapPos: { x: 37, y: 72 }, levels: [11, 15] },
  { id: 'arcoiris', name: 'Zona 4 · Sensores',        city: 'Pantano / Azulona',        badgeId: 'pokeblockly_arcoiris', color: '#EC4899', icon: '🌈', mapPos: { x: 46, y: 34 }, levels: [16, 20] },
  { id: 'alma',     name: 'Zona 5 · Bucle Mientras',  city: 'Torre Lavanda / Fucsia',   badgeId: 'pokeblockly_alma',     color: '#F43F5E', icon: '💖', mapPos: { x: 56, y: 72 }, levels: [21, 25] },
  { id: 'pantano',  name: 'Zona 6 · Laberintos',      city: 'Zona Safari / Azafrán',    badgeId: 'pokeblockly_pantano',  color: '#8B5CF6', icon: '🔮', mapPos: { x: 64, y: 38 }, levels: [26, 30] },
  { id: 'volcan',   name: 'Zona 7 · Rutinas',         city: 'Isla Canela',              badgeId: 'pokeblockly_volcan',   color: '#F97316', icon: '🌋', mapPos: { x: 72, y: 78 }, levels: [31, 35] },
  { id: 'tierra',   name: 'Zona 8 · Doble Rutina',    city: 'Gimnasio Verde',           badgeId: 'pokeblockly_tierra',   color: '#84CC16', icon: '🌍', mapPos: { x: 79, y: 44 }, levels: [36, 40] },
  { id: 'elite',    name: 'Zona 9 · Legendarias',     city: 'Islas Espuma / Victoria',  badgeId: 'pokeblockly_elite',    color: '#06B6D4', icon: '⭐', mapPos: { x: 87, y: 68 }, levels: [41, 45] },
  { id: 'maestro',  name: 'Zona 10 · Liga PokéCode',  city: 'Meseta Añil',              badgeId: 'pokeblockly_maestro',  color: '#F59E0B', icon: '🏆', mapPos: { x: 91, y: 22 }, levels: [46, 50] }
];

const BLOCKS_SEQ   = ['poke_move_forward', 'poke_turn_left', 'poke_turn_right'];
const BLOCKS_LOOP  = [...BLOCKS_SEQ, 'poke_repeat'];
const BLOCKS_IF    = [...BLOCKS_LOOP, 'poke_if', 'poke_if_else'];
const BLOCKS_WHILE = [...BLOCKS_IF, 'poke_while_not_goal'];
const BLOCKS_ALL   = [...BLOCKS_WHILE, 'poke_define_fn', 'poke_call_fn'];

export const LEVELS = [
  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 1 (Niveles 1–5) · SECUENCIAS BÁSICAS — Medalla Roca 🪨
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 1, zoneId: 'roca', title: 'Pueblo Paleta', subtitle: 'Tu primera secuencia de pasos',
    pokemonId: 25, biome: 'meadow', startDir: 1, optimalBlocks: 5, maxBlocks: 8,
    xpBase: 35, xpOptimalBonus: 15, allowedBlocks: BLOCKS_SEQ,
    hint: 'Conecta "avanzar", "avanzar", "girar a la derecha", "avanzar" y "avanzar" para atrapar a Pikachu.',
    grid: [
      '######',
      '#S..##',
      '###.##',
      '###P##',
      '######'
    ]
  },
  {
    id: 2, zoneId: 'roca', title: 'Bosque Verde', subtitle: 'Alternando giros entre rocas',
    pokemonId: 1, biome: 'forest', startDir: 1, optimalBlocks: 9, maxBlocks: 12,
    xpBase: 40, xpOptimalBonus: 15, allowedBlocks: BLOCKS_SEQ,
    hint: 'Alterna giros a la derecha y a la izquierda para rodear las rocas del bosque.',
    grid: [
      '######',
      '#S.R##',
      '##..##',
      '###.P#',
      '######'
    ]
  },
  {
    id: 3, zoneId: 'roca', title: 'Ruta 1', subtitle: 'Rodeando el estanque en forma de U',
    pokemonId: 16, biome: 'meadow', startDir: 1, optimalBlocks: 9, maxBlocks: 12,
    xpBase: 40, xpOptimalBonus: 15, allowedBlocks: BLOCKS_SEQ,
    hint: 'Avanza hacia el Este, baja rodeando el estanque de agua y vuelve hacia el Oeste hasta Pidgey.',
    grid: [
      '######',
      '#S..##',
      '#WW.##',
      '#P..##',
      '######'
    ]
  },
  {
    id: 4, zoneId: 'roca', title: 'Claro Viridian', subtitle: 'Sendero en S por la hierba alta',
    pokemonId: 10, biome: 'forest', startDir: 2, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 45, xpOptimalBonus: 20, allowedBlocks: BLOCKS_SEQ,
    hint: 'Empiezas mirando al Sur (hacia abajo). Atraviesa la hierba alta con giros a izquierda y derecha.',
    grid: [
      '#######',
      '#S#R###',
      '#.G..##',
      '####.##',
      '####GP#',
      '#######'
    ]
  },
  {
    id: 5, zoneId: 'roca', title: 'Gimnasio Plateada', subtitle: 'Desafío final de Secuencias contra Onix',
    pokemonId: 95, biome: 'cave', startDir: 1, optimalBlocks: 12, maxBlocks: 16,
    xpBase: 55, xpOptimalBonus: 25, allowedBlocks: BLOCKS_SEQ,
    hint: 'Fíjate bien en las rocas: gira izquierda hacia arriba, avanza, gira derecha, baja y gira izquierda hasta Onix.',
    grid: [
      '#######',
      '##...##',
      '#S.R.##',
      '####.##',
      '####.P#',
      '#######'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 2 (Niveles 6–10) · BUCLES REPETIR — Medalla Cascada 💧
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 6, zoneId: 'cascada', title: 'Muelle Celeste', subtitle: 'Ahorra bloques con Repetir',
    pokemonId: 7, biome: 'coast', startDir: 1, optimalBlocks: 5, maxBlocks: 7,
    xpBase: 50, xpOptimalBonus: 20, allowedBlocks: BLOCKS_LOOP,
    hint: 'Usa "repetir 4 veces { avanzar }", gira a la derecha y vuelve a repetir 4 veces.',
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
    id: 7, zoneId: 'cascada', title: 'Monte Moon', subtitle: 'Patrón de escalera en bucle',
    pokemonId: 4, biome: 'cave', startDir: 1, optimalBlocks: 5, maxBlocks: 7,
    xpBase: 55, xpOptimalBonus: 20, allowedBlocks: BLOCKS_LOOP,
    hint: 'Un escalón es: avanzar, girar derecha, avanzar, girar izquierda. ¡Repítelo 4 veces!',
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
  {
    id: 8, zoneId: 'cascada', title: 'Cueva Lunar', subtitle: 'Rodea la sala con un bucle anidado',
    pokemonId: 35, biome: 'cave', startDir: 1, optimalBlocks: 4, maxBlocks: 8,
    xpBase: 60, xpOptimalBonus: 25, allowedBlocks: BLOCKS_LOOP,
    hint: 'Los 3 lados miden 4 casillas. ¡Mete "repetir 4 veces { avanzar }" y "girar derecha" dentro de un "repetir 3 veces"!',
    grid: [
      'RRRRRRR',
      'RS....R',
      'RRRRR.R',
      'RRRRR.R',
      'RRRRR.R',
      'RP....R',
      'RRRRRRR'
    ]
  },
  {
    id: 9, zoneId: 'cascada', title: 'Puente Pepita', subtitle: 'Escalones largos de 2×1',
    pokemonId: 39, biome: 'coast', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 60, xpOptimalBonus: 25, allowedBlocks: BLOCKS_LOOP,
    hint: 'Cada tramo avanza 2 casillas, gira derecha, avanza 1 casilla y gira izquierda. Repite el patrón 3 veces.',
    grid: [
      'WWWWWWWWW',
      'WS..WWWWW',
      'WWW...WWW',
      'WWWWW...W',
      'WWWWWWWPW',
      'WWWWWWWWW'
    ]
  },
  {
    id: 10, zoneId: 'cascada', title: 'Gimnasio Celeste', subtitle: 'Piscina simétrica de Starmie',
    pokemonId: 121, biome: 'coast', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 70, xpOptimalBonus: 30, allowedBlocks: BLOCKS_LOOP,
    hint: '3 pasarelas iguales de 5 pasos girando siempre a la izquierda: usa un bucle repetir dentro de otro.',
    grid: [
      'WWWWWWWW',
      'WP.....W',
      'WWWWWW.W',
      'WWWWWW.W',
      'WWWWWW.W',
      'WWWWWW.W',
      'WS.....W',
      'WWWWWWWW'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 3 (Niveles 11–15) · CONDICIONALES SI / SI-NO — Medalla Trueno ⚡
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 11, zoneId: 'trueno', title: 'Central Eléctrica', subtitle: 'Gira a la derecha si no hay camino',
    pokemonId: 81, biome: 'powerplant', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 65, xpOptimalBonus: 25, allowedBlocks: BLOCKS_IF,
    hint: 'Dentro de "repetir 18 veces": SI hay camino adelante avanza; SI NO, gira a la derecha.',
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
    id: 12, zoneId: 'trueno', title: 'Pasillo Voltio', subtitle: 'Espiral hacia la izquierda',
    pokemonId: 100, biome: 'powerplant', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 65, xpOptimalBonus: 25, allowedBlocks: BLOCKS_IF,
    hint: 'Ahora todas las esquinas doblan hacia la izquierda. Repite 24 veces comprobando si hay camino adelante.',
    grid: [
      '########',
      '#......#',
      '#.####.#',
      '#...P#.#',
      '####.#.#',
      '#S.....#',
      '########'
    ]
  },
  {
    id: 13, zoneId: 'trueno', title: 'Puerto Carmín', subtitle: 'Decide si girar a derecha o izquierda',
    pokemonId: 52, biome: 'coast', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 70, xpOptimalBonus: 30, allowedBlocks: BLOCKS_IF,
    hint: 'Si hay camino adelante avanza; si no, comprueba SI hay camino a la derecha para girar derecha, SI NO gira izquierda.',
    grid: [
      '########',
      '#S...###',
      '####.###',
      '####...#',
      '######.#',
      '##P....#',
      '########'
    ]
  },
  {
    id: 14, zoneId: 'trueno', title: 'Turbina Norte', subtitle: 'Rayo eléctrico con curvas alternas',
    pokemonId: 125, biome: 'powerplant', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: BLOCKS_IF,
    hint: 'Usa "repetir 26 veces" con condicionales anidados para elegir entre avanzar, girar a la derecha o a la izquierda.',
    grid: [
      '#########',
      '#S..#####',
      '###.#####',
      '###...###',
      '#####.###',
      '#####..##',
      '######.P#',
      '#########'
    ]
  },
  {
    id: 15, zoneId: 'trueno', title: 'Gimnasio Carmín', subtitle: 'Circuito de alta tensión de Raichu',
    pokemonId: 26, biome: 'powerplant', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: BLOCKS_IF,
    hint: 'Un solo bucle "repetir 35 veces" con si/si-no resuelve todo el gimnasio de Raichu sin chocar.',
    grid: [
      '#########',
      '#S.....##',
      '######.##',
      '##.....##',
      '##.######',
      '##.....##',
      '######.##',
      '#P.....##',
      '#########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 4 (Niveles 16–20) · SENSORES DEL ENTORNO — Medalla Arcoíris 🌈
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 16, zoneId: 'arcoiris', title: 'Pantano Silvestre', subtitle: 'Agua gira derecha, roca gira izquierda',
    pokemonId: 54, biome: 'marsh', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: BLOCKS_IF,
    hint: 'Si hay camino adelante avanza; si no, SI hay agua adelante gira derecha, SI NO gira izquierda.',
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
  {
    id: 17, zoneId: 'arcoiris', title: 'Jardín Azulona', subtitle: 'La hierba alta marca dónde girar',
    pokemonId: 43, biome: 'meadow', startDir: 1, optimalBlocks: 5, maxBlocks: 8,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: BLOCKS_IF,
    hint: 'Cada vez que haya hierba alta adelante: ¡avanza sobre ella y gira a la derecha! Si no, simplemente avanza.',
    grid: [
      '########',
      '#S...G##',
      '#####.##',
      '##P##.##',
      '##.##.##',
      '##G..G##',
      '########'
    ]
  },
  {
    id: 18, zoneId: 'arcoiris', title: 'Prado Húmedo', subtitle: 'Sensores invertidos: agua a la izquierda',
    pokemonId: 69, biome: 'marsh', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 80, xpOptimalBonus: 30, allowedBlocks: BLOCKS_IF,
    hint: 'Aquí el agua te indica girar a la IZQUIERDA y las rocas a la DERECHA. ¡Comprueba "hay agua adelante"!',
    grid: [
      '########',
      '###R####',
      '###...R#',
      '###.#.##',
      '#S..W.##',
      '#####.P#',
      '#####W##'
    ]
  },
  {
    id: 19, zoneId: 'arcoiris', title: 'Invernadero', subtitle: 'Hierba alta para girar izquierda y muro derecha',
    pokemonId: 2, biome: 'forest', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: BLOCKS_IF,
    hint: 'SI hay hierba alta adelante: avanza y gira izquierda. SI NO, SI hay camino adelante avanza; SI NO gira derecha.',
    grid: [
      '#########',
      '####...##',
      '####.#.##',
      '#S..G#.##',
      '######.##',
      '######GP#',
      '#########'
    ]
  },
  {
    id: 20, zoneId: 'arcoiris', title: 'Gimnasio Azulona', subtitle: 'Jardín botánico de Vileplume',
    pokemonId: 45, biome: 'marsh', startDir: 1, optimalBlocks: 6, maxBlocks: 10,
    xpBase: 95, xpOptimalBonus: 35, allowedBlocks: BLOCKS_IF,
    hint: 'En el gimnasio de Erika: si hay camino adelante avanza; si hay agua adelante gira derecha; si no, gira izquierda.',
    grid: [
      '#########',
      '#S...W###',
      '####.####',
      '####.GGW#',
      '####R#.##',
      '##P###.##',
      '##.###.##',
      '#W.....##',
      '######W##'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 5 (Niveles 21–25) · BUCLE MIENTRAS — Medalla Alma 💖
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 21, zoneId: 'alma', title: 'Torre Lavanda P1', subtitle: 'Avanza sin saber cuántos pasos faltan',
    pokemonId: 92, biome: 'tower', startDir: 1, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 80, xpOptimalBonus: 30, allowedBlocks: BLOCKS_WHILE,
    hint: 'Usa "mientras NO llegue al Pokémon": si hay camino adelante avanza; si no, gira a la derecha.',
    grid: [
      '#########',
      '#S......#',
      '#######.#',
      '#.....#.#',
      '#.#P#.#.#',
      '#.#...#.#',
      '#.#####.#',
      '#.......#',
      '#########'
    ]
  },
  {
    id: 22, zoneId: 'alma', title: 'Torre Lavanda P2', subtitle: 'Espiral fantasma hacia la izquierda',
    pokemonId: 93, biome: 'tower', startDir: 2, optimalBlocks: 4, maxBlocks: 7,
    xpBase: 85, xpOptimalBonus: 30, allowedBlocks: BLOCKS_WHILE,
    hint: 'Empiezas mirando al Sur. Mientras no llegues a Haunter: avanza si puedes, o gira a la izquierda.',
    grid: [
      '#########',
      '#S#.....#',
      '#.#.###.#',
      '#.#.#P#.#',
      '#.#.#.#.#',
      '#.#...#.#',
      '#.#####.#',
      '#.......#',
      '#########'
    ]
  },
  {
    id: 23, zoneId: 'alma', title: 'Cima Torre Lavanda', subtitle: 'Pasillo serpiente de Gengar',
    pokemonId: 94, biome: 'tower', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: BLOCKS_WHILE,
    hint: 'Mientras no llegues a Gengar: si hay camino adelante avanza; si no, comprueba si hay camino a la derecha o gira izquierda.',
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
    id: 24, zoneId: 'alma', title: 'Camino Bicis', subtitle: 'Mientras + señales de agua y roca',
    pokemonId: 104, biome: 'marsh', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: BLOCKS_WHILE,
    hint: 'Mientras no llegues a Cubone: avanza si hay camino; si hay agua adelante gira derecha; si hay roca, gira izquierda.',
    grid: [
      '##########',
      '#S....W###',
      '#####.####',
      '#####.GGW#',
      '#####R#.##',
      '##P####.##',
      '##.####.##',
      '#W......##',
      '#######W##'
    ]
  },
  {
    id: 25, zoneId: 'alma', title: 'Gimnasio Fucsia', subtitle: 'El laberinto ninja de Muk',
    pokemonId: 89, biome: 'tower', startDir: 1, optimalBlocks: 6, maxBlocks: 9,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: BLOCKS_WHILE,
    hint: 'El circuito ninja es larguísimo, ¡pero se resuelve con solo 6 bloques usando "mientras NO llegue al Pokémon"!',
    grid: [
      '###########',
      '#S........#',
      '#########.#',
      '#.........#',
      '#.#########',
      '#.........#',
      '#########.#',
      '#P........#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 6 (Niveles 26–30) · LABERINTOS DINÁMICOS — Medalla Pantano 🔮
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 26, zoneId: 'pantano', title: 'Zona Safari Norte', subtitle: 'Aprende la regla de la mano derecha',
    pokemonId: 133, biome: 'safari', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: BLOCKS_WHILE,
    hint: 'Regla de la mano derecha: si hay camino a la derecha, gira derecha y avanza; si no, si hay camino adelante avanza; si no, gira izquierda.',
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
  {
    id: 27, zoneId: 'pantano', title: 'Zona Safari Sur', subtitle: 'Aplica la regla de la mano izquierda',
    pokemonId: 63, biome: 'safari', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 95, xpOptimalBonus: 35, allowedBlocks: BLOCKS_WHILE,
    hint: 'Regla de la mano izquierda: si hay camino a la izquierda, gira izquierda y avanza; si no, si hay camino adelante avanza; si no, gira derecha.',
    grid: [
      '#########',
      '#P..G.#.#',
      '###.###.#',
      '#.....#.#',
      '#W###.#.#',
      '#S..G...#',
      '#########'
    ]
  },
  {
    id: 28, zoneId: 'pantano', title: 'Pradera Safari', subtitle: 'Esquiva múltiples callejones sin salida',
    pokemonId: 123, biome: 'safari', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 95, xpOptimalBonus: 35, allowedBlocks: BLOCKS_WHILE,
    hint: 'Aunque haya varios callejones sin salida, la regla de la mano derecha dará media vuelta sola hasta encontrar a Scyther.',
    grid: [
      '###########',
      '#S..#.....#',
      '###.#.###.#',
      '#...#.#P#.#',
      '#.###.#.#.#',
      '#.....#...#',
      '#.#########',
      '#.........#',
      '###########'
    ]
  },
  {
    id: 29, zoneId: 'pantano', title: 'Laguna Safari', subtitle: 'Laberinto entre lagos y hierba alta',
    pokemonId: 115, biome: 'marsh', startDir: 2, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: BLOCKS_WHILE,
    hint: 'Sigue siempre la pared izquierda (regla de la mano izquierda) para cruzar la laguna sin perderte.',
    grid: [
      '###########',
      '#S#...W...#',
      '#.#.#.W.#.#',
      '#...#...#.#',
      '###W#####.#',
      '#...G...#.#',
      '#.#######.#',
      '#.#P......#',
      '###########'
    ]
  },
  {
    id: 30, zoneId: 'pantano', title: 'Gimnasio Azafrán', subtitle: 'El laberinto psíquico de Alakazam',
    pokemonId: 65, biome: 'tower', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: BLOCKS_WHILE,
    hint: 'El algoritmo general de la mano derecha atraviesa todo el gimnasio de Sabrina con solo 7 bloques.',
    grid: [
      '###########',
      '#S....#...#',
      '#.###.#.#.#',
      '#.#...#.#.#',
      '#.#.###.#.#',
      '#...#P..#.#',
      '###.#####.#',
      '#.........#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 7 (Niveles 31–35) · FUNCIONES REUTILIZABLES — Medalla Volcán 🌋
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 31, zoneId: 'volcan', title: 'Playa Canela', subtitle: 'Tu primera rutina "esquivar"',
    pokemonId: 37, biome: 'coast', startDir: 1, optimalBlocks: 13, maxBlocks: 17,
    xpBase: 95, xpOptimalBonus: 40, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Define "esquivar" (izq, avanzar, der, avanzar, avanzar, der, avanzar, izq) y llámala cuando no haya camino adelante.',
    grid: [
      '#########',
      '#...#...#',
      '#SR...RP#',
      'WWWWWWWWW'
    ]
  },
  {
    id: 32, zoneId: 'volcan', title: 'Mansión Pokémon', subtitle: 'Tres rocas en el puente del cañón',
    pokemonId: 58, biome: 'victory', startDir: 1, optimalBlocks: 13, maxBlocks: 16,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Usa "mientras NO llegue al Pokémon": si hay camino adelante avanza; si no, ejecuta tu rutina "esquivar".',
    grid: [
      '#############',
      '#...#...#...#',
      '#SR...R...RP#',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 33, zoneId: 'volcan', title: 'Ladera Volcánica', subtitle: 'Rodea barreras dobles de rocas',
    pokemonId: 77, biome: 'victory', startDir: 1, optimalBlocks: 14, maxBlocks: 18,
    xpBase: 105, xpOptimalBonus: 40, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Ahora cada barrera tiene DOS rocas juntas (RR). Dentro de "esquivar", usa "repetir 3 veces { avanzar }" en el tramo superior.',
    grid: [
      '#############',
      '#....#....###',
      '#SRR...RR.P##',
      'WWWWWWWWWWWWW'
    ]
  },
  {
    id: 34, zoneId: 'volcan', title: 'Cráter Canela', subtitle: 'Rutina en dos direcciones (Este y Sur)',
    pokemonId: 126, biome: 'victory', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Como "esquivar" usa giros relativos, funciona mirando al Este y al Sur. Cuando veas agua adelante, gira a la derecha.',
    grid: [
      '##########',
      '#...#...##',
      '#SR...R.W#',
      '#######..#',
      '#######R.#',
      '#######..#',
      '#######P##',
      '##########'
    ]
  },
  {
    id: 35, zoneId: 'volcan', title: 'Gimnasio Canela', subtitle: 'Prueba volcánica de Arcanine (3 rumbos)',
    pokemonId: 59, biome: 'victory', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 120, xpOptimalBonus: 50, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Mientras no llegues a Arcanine: si hay camino adelante avanza; si hay agua gira derecha; si no, ejecuta "esquivar".',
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
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 8 (Niveles 36–40) · DOBLE RUTINA Y SIMETRÍA — Medalla Tierra 🌍
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 36, zoneId: 'tierra', title: 'Cueva Diglett', subtitle: 'Rodea obstáculos por el lado derecho',
    pokemonId: 50, biome: 'cave', startDir: 1, optimalBlocks: 13, maxBlocks: 16,
    xpBase: 105, xpOptimalBonus: 45, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'El techo es sólido, así que tu rutina "maniobra_A" debe rodear por abajo (der, avanzar, izq, avanzar, avanzar, izq, avanzar, der).',
    grid: [
      '#############',
      '#SR...R...RP#',
      '#...#...#...#',
      '#############'
    ]
  },
  {
    id: 37, zoneId: 'tierra', title: 'Sendero Rocoso', subtitle: 'Escaleras modulares con rutina',
    pokemonId: 74, biome: 'cave', startDir: 1, optimalBlocks: 12, maxBlocks: 16,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'Define un escalón (avanzar, girar derecha, avanzar, girar izquierda) en "maniobra_A" y repítelo mientras no llegues a Geodude.',
    grid: [
      'RRRRRRRRR',
      'RS.RRRRRR',
      'RR..RRRRR',
      'RRR..RRRR',
      'RRRR..RRR',
      'RRRRR..RR',
      'RRRRRR.PR',
      'RRRRRRRRR'
    ]
  },
  {
    id: 38, zoneId: 'tierra', title: 'Cañón Verde', subtitle: 'Rodeo derecho + esquinas de agua a la izquierda',
    pokemonId: 111, biome: 'cave', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 115, xpOptimalBonus: 45, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'Define "maniobra_A" para rodear rocas por la derecha, y cuando detectes agua adelante gira a la IZQUIERDA.',
    grid: [
      '##########',
      '#######P##',
      '#######..#',
      '#######R.#',
      '#######..#',
      '#SR...R.W#',
      '#...#...##',
      '##########'
    ]
  },
  {
    id: 39, zoneId: 'tierra', title: 'Fortaleza Verde', subtitle: '¡Dos rutinas! Roca por arriba, agua por abajo',
    pokemonId: 34, biome: 'cave', startDir: 1, optimalBlocks: 24, maxBlocks: 29,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'Define "maniobra_A" (rodear por izquierda) para rocas y "maniobra_B" (rodear por derecha) para agua. ¡Elige según el sensor "hay agua adelante"!',
    grid: [
      '#############',
      '#...#####...#',
      '#SR...W...RP#',
      '#####...#####',
      '#############'
    ]
  },
  {
    id: 40, zoneId: 'tierra', title: 'Gimnasio Verde', subtitle: 'Fortaleza de doble rutina de Rhydon',
    pokemonId: 112, biome: 'cave', startDir: 1, optimalBlocks: 24, maxBlocks: 29,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'Usa "maniobra_A" (rodeo izquierdo) para rocas y "maniobra_B" (rodeo derecho) para los charcos de agua en este corredor largo.',
    grid: [
      '#################',
      '#...#####...#####',
      '#SR...W...R...WP#',
      '#####...#####...#',
      '#################'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 9 (Niveles 41–45) · AVES LEGENDARIAS — Medalla Élite ⭐
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 41, zoneId: 'elite', title: 'Islas Espuma', subtitle: 'Archipiélago helado de Lapras',
    pokemonId: 131, biome: 'coast', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 120, xpOptimalBonus: 45, allowedBlocks: BLOCKS_ALL,
    hint: 'Usa "mientras NO llegue" con la regla de la mano derecha para recorrer los islotes hasta Lapras.',
    grid: [
      '###########',
      '#S..W...W.#',
      '#W#.W.#.W.#',
      '#...G.#...#',
      '#####W###.#',
      '#.#.....#.#',
      '#.#.#####.#',
      '#...#P....#',
      '###########'
    ]
  },
  {
    id: 42, zoneId: 'elite', title: 'Puente de Snorlax', subtitle: 'Rodea 3 barreras dobles y gira en el muelle',
    pokemonId: 143, biome: 'coast', startDir: 1, optimalBlocks: 16, maxBlocks: 20,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Tu rutina "esquivar" debe saltar barreras de 2 rocas (izq, avanzar, der, repetir 3 avanzar, der, avanzar, izq) y girar derecha al ver agua.',
    grid: [
      '##############',
      '#....#....####',
      '#SRR...RR..W##',
      '##########..##',
      '##########R.##',
      '##########R.##',
      '##########..##',
      '##########P###',
      '##############'
    ]
  },
  {
    id: 43, zoneId: 'elite', title: 'Gruta Helada', subtitle: 'Laberinto cristalino de Articuno',
    pokemonId: 144, biome: 'coast', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 135, xpOptimalBonus: 50, allowedBlocks: BLOCKS_ALL,
    hint: 'La Gruta Helada tiene múltiples trampas. ¡La regla de la mano izquierda te guiará directa hacia Articuno!',
    grid: [
      '#############',
      '#S....#.....#',
      '#.###.#.###.#',
      '#.#...#...#.#',
      '#.#.#####.#.#',
      '#.#.#P..#.#.#',
      '#...###.#.#.#',
      '###.....#...#',
      '#############'
    ]
  },
  {
    id: 44, zoneId: 'elite', title: 'Cima Central', subtitle: 'Circuito de 4 rumbos de Zapdos',
    pokemonId: 145, biome: 'powerplant', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 140, xpOptimalBonus: 55, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: '¡Tu rutina "esquivar" se ejecutará mirando al Este, Sur, Oeste y Norte! Gira a la derecha cada vez que detectes agua.',
    grid: [
      '###########',
      '#...#...###',
      '#SR...R..W#',
      '###P####..#',
      '##..####R.#',
      '##.R####..#',
      '##..####.##',
      '##W..R...##',
      '####...#W##',
      '###########'
    ]
  },
  {
    id: 45, zoneId: 'elite', title: 'Calle Victoria', subtitle: 'El crisol de fuego de Moltres',
    pokemonId: 146, biome: 'victory', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 150, xpOptimalBonus: 60, allowedBlocks: BLOCKS_ALL,
    hint: 'Un laberinto volcánico enorme con pasadizos falsos: aplica la regla de la mano derecha sin dudar.',
    grid: [
      '#############',
      '#S..#...#...#',
      '###.#.#.#.#.#',
      '#...#.#...#.#',
      '#.###.#####.#',
      '#.#...#...#.#',
      '#.#.###.#.#.#',
      '#...#P..#...#',
      '#############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 10 (Niveles 46–50) · LIGA POKÉCODE — Maestro PokéCode 🏆
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 46, zoneId: 'maestro', title: 'Sala de Lorelei', subtitle: 'Fosa abisal de Gyarados',
    pokemonId: 130, biome: 'league', startDir: 2, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 145, xpOptimalBonus: 55, allowedBlocks: BLOCKS_ALL,
    hint: 'Empiezas mirando al Sur. La regla de la mano derecha explora todas las cámaras hasta dar con Gyarados.',
    grid: [
      '#############',
      '#S#.....#...#',
      '#.#.###.#.#.#',
      '#...#...#.#.#',
      '###.#.###.#.#',
      '#...#.#P#.#.#',
      '#.###.#.#.#.#',
      '#.......#...#',
      '#############'
    ]
  },
  {
    id: 47, zoneId: 'maestro', title: 'Sala de Bruno', subtitle: 'Cañón ardiente de Charizard (Doble Rutina)',
    pokemonId: 6, biome: 'victory', startDir: 1, optimalBlocks: 24, maxBlocks: 29,
    xpBase: 155, xpOptimalBonus: 60, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: 'Combina "maniobra_A" (rodear rocas por la izquierda) y "maniobra_B" (rodear agua por la derecha) en este cañón de 4 obstáculos.',
    grid: [
      '#################',
      '#####...#####...#',
      '#SW...R...W...RP#',
      '#...#####...#####',
      '#################'
    ]
  },
  {
    id: 48, zoneId: 'maestro', title: 'Sala de Lance', subtitle: 'Gran laberinto del dragón Dragonite',
    pokemonId: 149, biome: 'league', startDir: 1, optimalBlocks: 7, maxBlocks: 11,
    xpBase: 160, xpOptimalBonus: 65, allowedBlocks: BLOCKS_ALL,
    hint: 'La cámara de Lance es un laberinto profundo de 13×9. La regla de la mano izquierda encuentra a Dragonite sin fallar.',
    grid: [
      '#############',
      '#S..#.......#',
      '#.#.#.#####.#',
      '#.#...#...#.#',
      '#.#####.#.#.#',
      '#.#...#.#P#.#',
      '#.#.#.#.###.#',
      '#...#.#.....#',
      '#############'
    ]
  },
  {
    id: 49, zoneId: 'maestro', title: 'Cueva Celeste', subtitle: 'El desafío psíquico de Mewtwo',
    pokemonId: 150, biome: 'league', startDir: 1, optimalBlocks: 15, maxBlocks: 19,
    xpBase: 175, xpOptimalBonus: 70, allowedBlocks: BLOCKS_ALL, starterRoutine: 'esquivar',
    hint: 'Un recorrido completo en los 4 rumbos cardinales: avanza si hay camino, gira derecha si hay agua y ejecuta "esquivar" ante cada roca.',
    grid: [
      '#############',
      '#...#...#####',
      '#SR...R....W#',
      '###P######..#',
      '##..######R.#',
      '##.R######..#',
      '##..######.##',
      '##W.R...R..##',
      '###...#...W##',
      '#############'
    ]
  },
  {
    id: 50, zoneId: 'maestro', title: 'Meseta Añil · Nivel Final', subtitle: '¡El gran desafío definitivo de Mew!',
    pokemonId: 151, biome: 'league', startDir: 1, optimalBlocks: 26, maxBlocks: 32,
    xpBase: 250, xpOptimalBonus: 100, allowedBlocks: BLOCKS_ALL, starterRoutine: 'maniobra_A',
    hint: '¡Nivel 50! Une TODO: "mientras NO llegue", si hay camino adelante avanza; si hay agua ejecuta "maniobra_B" (rodeo derecho); si hay camino a la derecha gira derecha; si no, ejecuta "maniobra_A" (rodeo izquierdo).',
    grid: [
      '##############',
      '#...#####...##',
      '#SR...W...R..#',
      '#####...####.#',
      '###########..#',
      '###########.W#',
      '########.....#',
      '#P...R...W...#',
      '####...#######',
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
