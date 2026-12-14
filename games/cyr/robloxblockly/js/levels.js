// ═══════════════════════════════════════════════════════════════════════
//  BLOXCODE — levels.js
//  50 niveles EXPERTOS de Scratch / Blockly con temática ROBLOX
//  Todos los 50 niveles han sido verificados automáticamente con simulador AST.
// ═══════════════════════════════════════════════════════════════════════

export const ZONES = [
  { id: 'obby',      name: 'Zona 1 · Obby Clásico',     city: 'Parkour & Saltos',    badgeId: 'robloxblockly_obby',      color: '#00A2FF', icon: '🏃', mapPos: { x: 9,  y: 74 }, levels: [1, 5] },
  { id: 'tower',     name: 'Zona 2 · Torre Infierno',   city: 'Llaves y Láseres',    badgeId: 'robloxblockly_tower',     color: '#A855F7', icon: '🗼', mapPos: { x: 19, y: 34 }, levels: [6, 10] },
  { id: 'teleport',  name: 'Zona 3 · Lab Tele-Port',    city: 'Portales y Lógica',   badgeId: 'robloxblockly_teleport',  color: '#06B6D4', icon: '🌀', mapPos: { x: 30, y: 72 }, levels: [11, 15] },
  { id: 'tycoon',    name: 'Zona 4 · Fábrica Tycoon',   city: 'Variables y Bucles',  badgeId: 'robloxblockly_tycoon',    color: '#22C55E', icon: '💰', mapPos: { x: 40, y: 32 }, levels: [16, 20] },
  { id: 'jailbreak', name: 'Zona 5 · Jailbreak',        city: 'Seguridad Máxima',    badgeId: 'robloxblockly_jailbreak', color: '#3B82F6', icon: '🚨', mapPos: { x: 50, y: 74 }, levels: [21, 25] },
  { id: 'doors',     name: 'Zona 6 · Doors Hotel',      city: 'Laberintos 100',      badgeId: 'robloxblockly_doors',     color: '#D97706', icon: '🚪', mapPos: { x: 60, y: 34 }, levels: [26, 30] },
  { id: 'fruits',    name: 'Zona 7 · Blox Fruits',      city: 'Funciones (n)',       badgeId: 'robloxblockly_fruits',    color: '#F97316', icon: '🍎', mapPos: { x: 70, y: 72 }, levels: [31, 35] },
  { id: 'bedwars',   name: 'Zona 8 · BedWars Sky',      city: 'Islas y Rutinas',     badgeId: 'robloxblockly_bedwars',   color: '#EF4444', icon: '🛏️', mapPos: { x: 79, y: 34 }, levels: [36, 40] },
  { id: 'cyber',     name: 'Zona 9 · Brookhaven Cyber', city: 'Recursión y CPU',     badgeId: 'robloxblockly_cyber',     color: '#EC4899', icon: '🧬', mapPos: { x: 87, y: 70 }, levels: [41, 45] },
  { id: 'studio',    name: 'Zona 10 · Roblox Studio',   city: 'Gran Maestro HQ',     badgeId: 'robloxblockly_studio',    color: '#EAB308', icon: '👑', mapPos: { x: 93, y: 22 }, levels: [46, 50] }
];

const B_OBBY = [
  'roblox_move_forward', 'roblox_turn_left', 'roblox_turn_right', 'roblox_jump',
  'roblox_place_pad', 'roblox_repeat', 'roblox_while_not_goal', 'roblox_if', 'roblox_if_else', 'roblox_sensor'
];
const B_TOWER = [...B_OBBY, 'roblox_activate'];
const B_LOGIC = [...B_TOWER, 'roblox_while_cond', 'roblox_logic_op', 'roblox_logic_not'];
const B_VARS  = [...B_LOGIC, 'roblox_set_var', 'roblox_change_var', 'roblox_get_var', 'roblox_compare', 'roblox_math_op', 'roblox_number'];
const B_ALL   = [...B_VARS, 'roblox_define_fn', 'roblox_call_fn'];

export const LEVELS = [
  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 1 (Niveles 1–5) · OBBY CLÁSICO — Saltos (2 casillas) + Vacío 🏃
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 1, zoneId: 'obby', title: 'Parkour de Láseres', subtitle: 'Salta los láseres rojos y cruza el abismo',
    biome: 'obby', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 70, xpOptimalBonus: 30, allowedBlocks: B_OBBY,
    hint: 'Usa "mientras NO llegue a la Meta": si hay láser saltable adelante → saltar; si no, si hay vacío adelante → crear plataforma; si no → avanzar.',
    grid: [
      '#############',
      '#S.J.V.J.V.F#',
      '#############'
    ]
  },
  {
    id: 2, zoneId: 'obby', title: 'Puente Roto en L', subtitle: 'Combina plataformas sobre vacío doble y saltos',
    biome: 'obby', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 75, xpOptimalBonus: 30, allowedBlocks: B_OBBY,
    hint: 'Un vacío de 2 casillas seguidas (VV) NO se puede saltar: crea plataforma si hay vacío; salta si hay láser rojo; avanza si hay camino; gira derecha al llegar al muro.',
    grid: [
      '##########',
      '#S.VV.J..#',
      '########V#',
      '########V#',
      '########.#',
      '########J#',
      '########F#',
      '##########'
    ]
  },
  {
    id: 3, zoneId: 'obby', title: 'Escalera Aérea Obby', subtitle: 'Zig-zag sobre láseres recogiendo Robux',
    biome: 'obby', startDir: 1, optimalBlocks: 6, maxBlocks: 10,
    xpBase: 80, xpOptimalBonus: 35, allowedBlocks: B_OBBY,
    hint: 'Cada peldaño salta un láser rojo (saltar), gira derecha, salta otro láser rojo sobre un Robux y gira izquierda. ¡Repite el patrón 3 veces!',
    grid: [
      '#########',
      '#SJ.#####',
      '###J#####',
      '###RJ.###',
      '#####J###',
      '#####RJ.#',
      '#######J#',
      '#######F#',
      '#########'
    ]
  },
  {
    id: 4, zoneId: 'obby', title: 'Espiral del Abismo', subtitle: 'Recoge los 4 Robux en espiral hacia la Meta central',
    biome: 'obby', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: B_OBBY,
    hint: 'Dentro de "mientras NO llegue a la Meta": si hay láser saltable → saltar; si hay vacío → crear plataforma; si hay camino adelante → avanzar; si no → girar derecha.',
    grid: [
      '###########',
      '#S.J.R.VV.#',
      '#########J#',
      '#.VVJ.R.#.#',
      '#.#####.#R#',
      '#J#F.J..#V#',
      '#.#.#####.#',
      '#R#.....#J#',
      '#..J.VV...#',
      '###########'
    ]
  },
  {
    id: 5, zoneId: 'obby', title: 'Cima del Obby', subtitle: 'Giros a izquierda y derecha con saltos exactos',
    biome: 'obby', startDir: 1, optimalBlocks: 11, maxBlocks: 15,
    xpBase: 95, xpOptimalBonus: 40, allowedBlocks: B_OBBY,
    hint: 'Si hay láser rojo salta; si hay vacío pon plataforma; si hay camino avanza; si no, comprueba si hay camino a la derecha (gira derecha) y si no gira izquierda.',
    grid: [
      '############',
      '#S.J.R.#####',
      '######.#####',
      '######V#####',
      '######.J.R.#',
      '##########.#',
      '####F.J.V..#',
      '############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 2 (Niveles 6–10) · TORRE DEL INFIERNO — Llaves y Terminales 🗼
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 6, zoneId: 'tower', title: 'Puertas Blindadas', subtitle: 'Recoge las Tarjetas Llave y abre cada puerta',
    biome: 'tower', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 85, xpOptimalBonus: 35, allowedBlocks: B_TOWER,
    hint: 'Las tarjetas (K) se recogen al pisarlas. Cuando tengas una puerta cerrada (G) delante, usa "⚡ hackear / abrir" antes de avanzar.',
    grid: [
      '###########',
      '#S.K.G.J..#',
      '#########.#',
      '#F.G.R.K..#',
      '###########'
    ]
  },
  {
    id: 7, zoneId: 'tower', title: 'Cortafuegos Láser', subtitle: 'Hackea el Terminal para apagar la barrera láser',
    biome: 'tower', startDir: 1, optimalBlocks: 6, maxBlocks: 10,
    xpBase: 90, xpOptimalBonus: 35, allowedBlocks: B_TOWER,
    hint: 'Las barreras rojas altas (X) NO se pueden saltar. Cuando "hay terminal adelante", avanza sobre él y ejecuta "⚡ hackear / abrir".',
    grid: [
      '###########',
      '#S..H..X.F#',
      '###########'
    ]
  },
  {
    id: 8, zoneId: 'tower', title: 'Doble Conmutador', subtitle: 'Un terminal alterna las barreras: la cerrada se abre y la abierta se cierra',
    biome: 'tower', startDir: 1, optimalBlocks: 6, maxBlocks: 10,
    xpBase: 95, xpOptimalBonus: 40, allowedBlocks: B_TOWER,
    hint: 'La primera barrera está desactivada (x) y la segunda activa (X). Cuando tengas el terminal H delante, avanza y hackea para abrir X.',
    grid: [
      '############',
      '#S.x.R.H.XF#',
      '############'
    ]
  },
  {
    id: 9, zoneId: 'tower', title: 'Bóveda de la Torre', subtitle: 'Consigue la llave, hackea el terminal y evita el vacío',
    biome: 'tower', startDir: 1, optimalBlocks: 16, maxBlocks: 21,
    xpBase: 105, xpOptimalBonus: 45, allowedBlocks: B_TOWER,
    hint: 'Usa un algoritmo reactivo completo: si hay terminal adelante → avanzar y hackear; si hay puerta → abrir; si hay vacío → plataforma; si hay láser bajo → saltar.',
    grid: [
      '###########',
      '#S.K.VV.H.#',
      '#########.#',
      '#########X#',
      '#####F.G.R#',
      '###########'
    ]
  },
  {
    id: 10, zoneId: 'tower', title: 'Piso Final de la Torre', subtitle: 'Serpiente blindada con 2 llaves, 2 barreras y 3 Robux',
    biome: 'tower', startDir: 1, optimalBlocks: 18, maxBlocks: 24,
    xpBase: 115, xpOptimalBonus: 50, allowedBlocks: B_TOWER,
    hint: 'Un único bucle "mientras NO llegue a la Meta" gestiona terminal adelante (avanzar + hackear), puerta adelante (abrir), láser saltable, vacío, camino y giros.',
    grid: [
      '###########',
      '#S.K.G.R.H#',
      '#########.#',
      '#R.G.K.X..#',
      '#J#########',
      '#.VV.R.X.F#',
      '###########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 3 (Niveles 11–15) · LAB TELE-PORT — Portales + Lógica Y/O/NO 🌀
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 11, zoneId: 'teleport', title: 'Salto Cuántico A', subtitle: 'Entra en el Portal Azul (A) para cruzar al sector aislado',
    biome: 'teleport', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 95, xpOptimalBonus: 40, allowedBlocks: B_LOGIC,
    hint: 'Al pisar el portal azul A (1) aparecerás en el otro portal A (2) mirando igual. Recoge el Robux y cruza hacia la Meta.',
    grid: [
      '###########',
      '#S.J.R.1###',
      '###########',
      '###2.VV.F##',
      '###########'
    ]
  },
  {
    id: 12, zoneId: 'teleport', title: 'Balizas de Giro', subtitle: 'Baliza Cyan gira a la derecha · Baliza Magenta gira a la izquierda',
    biome: 'teleport', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 100, xpOptimalBonus: 40, allowedBlocks: B_LOGIC,
    hint: 'En un espacio abierto sin paredes laterales, si hay baliza cyan adelante → avanzar + girar derecha; si hay baliza magenta adelante → avanzar + girar izquierda; si no → avanzar.',
    grid: [
      '###########',
      '#.........#',
      '#S..R.C...#',
      '#.....R...#',
      '#..F..M..C#',
      '#........R#',
      '#..C.....C#',
      '#.........#',
      '###########'
    ]
  },
  {
    id: 13, zoneId: 'teleport', title: 'Compuerta Lógica Y', subtitle: 'Usa el operador Y para abrir solo cuando tengas tarjeta llave',
    biome: 'teleport', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 110, xpOptimalBonus: 45, allowedBlocks: B_LOGIC,
    hint: 'La puerta G está delante SIN llave todavía: usa "si (hay puerta cerrada adelante Y tengo tarjeta llave) hacer { hackear/abrir }". Si no tienes llave, gira a buscar la tarjeta K y vuelve!',
    grid: [
      '###########',
      '#S..G..R.F#',
      '###.#######',
      '###.#######',
      '###K#######',
      '###########'
    ]
  },
  {
    id: 14, zoneId: 'teleport', title: 'Doble Red de Portales', subtitle: 'Combina Portal Azul (A) y Portal Morado (B) con hackeo',
    biome: 'teleport', startDir: 1, optimalBlocks: 16, maxBlocks: 21,
    xpBase: 115, xpOptimalBonus: 45, allowedBlocks: B_LOGIC,
    hint: 'Cruza el portal A, hackea el terminal H al tenerlo delante, salta al portal B y supera la barrera apagada y el láser rojo hasta la Meta.',
    grid: [
      '############',
      '#S..R..1####',
      '############',
      '##2.H..3####',
      '############',
      '##4.X.R.J.F#',
      '############'
    ]
  },
  {
    id: 15, zoneId: 'teleport', title: 'Cruce con Operador O', subtitle: 'Unifica sensores con O e Y en una cámara cuántica',
    biome: 'teleport', startDir: 1, optimalBlocks: 17, maxBlocks: 23,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: B_LOGIC,
    hint: 'Si (hay láser saltable adelante O (hay vacío adelante Y puedo saltar adelante)) → saltar; si hay vacío → plataforma; baliza cyan gira derecha y magenta gira izquierda.',
    grid: [
      '############',
      '#S.J.V.R.1##',
      '############',
      '##2.VV.C####',
      '#######J####',
      '#######.####',
      '#######M.RC#',
      '##########.#',
      '##########F#',
      '############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 4 (Niveles 16–20) · FÁBRICA TYCOON — Variables y Contadores 💰
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 16, zoneId: 'tycoon', title: 'Espiral Creciente', subtitle: 'Fija contador = 1 y auméntalo en cada tramo (1, 2, 3, 4, 5)',
    biome: 'tycoon', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 120, xpOptimalBonus: 50, allowedBlocks: B_VARS,
    hint: 'Fija contador = 1. Repite 5 veces: { repetir (contador) veces { avanzar }, girar derecha, cambiar contador en +1 }. ¡Cada lado crece en 1!',
    grid: [
      '##########',
      '#........#',
      '#...F....#',
      '#........#',
      '#...S....#',
      '#........#',
      '#........#',
      '#........#',
      '#........#',
      '##########'
    ]
  },
  {
    id: 17, zoneId: 'tycoon', title: 'Espiral Decreciente', subtitle: 'Recoge los 4 Robux reduciendo contador de 6 hasta 2',
    biome: 'tycoon', startDir: 1, optimalBlocks: 8, maxBlocks: 12,
    xpBase: 125, xpOptimalBonus: 50, allowedBlocks: B_VARS,
    hint: 'Fija contador = 6. Repite 5 veces: { repetir (contador) veces { avanzar }, girar derecha, cambiar contador en -1 }.',
    grid: [
      '#########',
      '#S.....R#',
      '#.......#',
      '#..R.F..#',
      '#.......#',
      '#.......#',
      '#..R...R#',
      '#########'
    ]
  },
  {
    id: 18, zoneId: 'tycoon', title: 'Fábrica de Puentes', subtitle: 'Cada línea de vacío mide 1, 2, 3 y 4 bloques consecutivos',
    biome: 'tycoon', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 130, xpOptimalBonus: 55, allowedBlocks: B_VARS,
    hint: 'Fija contador = 1. Repite 4 veces: { repetir (contador) veces { crear plataforma, avanzar }, avanzar, girar derecha, cambiar contador en +1 }.',
    grid: [
      '#########',
      '##F.....#',
      '##V.....#',
      '##V.SV..#',
      '##V...V.#',
      '##V...V.#',
      '##RVVVR.#',
      '#########'
    ]
  },
  {
    id: 19, zoneId: 'tycoon', title: 'Escalera Aritmética', subtitle: 'Controla el número de saltos con "mientras (contador ≤ 3)"',
    biome: 'tycoon', startDir: 1, optimalBlocks: 9, maxBlocks: 13,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: B_VARS,
    hint: 'Fija contador = 1. Mientras (contador ≤ 3): { repetir (contador) veces { saltar }, girar derecha, cambiar contador en +1 }.',
    grid: [
      '#########',
      '#####SJR#',
      '#######J#',
      '#######.#',
      '#######J#',
      '#FJ.J.JR#',
      '#########'
    ]
  },
  {
    id: 20, zoneId: 'tycoon', title: 'Bóveda de Robux Restantes', subtitle: 'Usa la variable "robux restantes" para entrar a la Meta al llegar a 0',
    biome: 'tycoon', startDir: 1, optimalBlocks: 12, maxBlocks: 16,
    xpBase: 145, xpOptimalBonus: 60, allowedBlocks: B_VARS,
    hint: 'Usa "mientras (robux restantes > 0)" para rodear el anillo recogiendo los 4 Robux; al recoger el 4º en el pasillo oeste, gira derecha y avanza 3 casillas hacia el centro!',
    grid: [
      '#########',
      '#S..R...#',
      '#.#####.#',
      '#R..F.#R#',
      '#.#####.#',
      '#...R...#',
      '#########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 5 (Niveles 21–25) · JAILBREAK — Seguridad, Hackeo y Láseres 🚨
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 21, zoneId: 'jailbreak', title: 'Ala de Celdas', subtitle: 'Consigue 2 llaves, abre 2 compuertas y salta los láseres',
    biome: 'jailbreak', startDir: 1, optimalBlocks: 16, maxBlocks: 21,
    xpBase: 130, xpOptimalBonus: 55, allowedBlocks: B_VARS,
    hint: 'Un bucle reactivo con sensores: si hay puerta Y tienes llave → abrir; si hay láser saltable → saltar; si hay vacío → plataforma; avanza o gira derecha.',
    grid: [
      '############',
      '#S.K.J.G.R.#',
      '##########.#',
      '#F.G.J.K.R.#',
      '############'
    ]
  },
  {
    id: 22, zoneId: 'jailbreak', title: 'Cámara del Banco', subtitle: 'Alterna dos terminales en orden para cruzar láseres opuestos',
    biome: 'jailbreak', startDir: 1, optimalBlocks: 16, maxBlocks: 21,
    xpBase: 135, xpOptimalBonus: 55, allowedBlocks: B_VARS,
    hint: 'La primera barrera está activa (X) y la segunda desactivada (x). Hackea H1 para apagar X (encendiendo la 2ª), avanza y hackea H2 para abrir la 2ª.',
    grid: [
      '#############',
      '#S.H.X.R.H.x#',
      '###########.#',
      '###########F#',
      '#############'
    ]
  },
  {
    id: 23, zoneId: 'jailbreak', title: 'Joyería Láser', subtitle: 'Sala guiada por balizas Cyan/Magenta, terminal y saltos',
    biome: 'jailbreak', startDir: 1, optimalBlocks: 22, maxBlocks: 28,
    xpBase: 140, xpOptimalBonus: 60, allowedBlocks: B_VARS,
    hint: 'Si hay terminal adelante → avanzar y hackear; si hay baliza cyan → avanzar y girar derecha; si hay baliza magenta → avanzar y girar izquierda; si hay láser bajo → saltar.',
    grid: [
      '###########',
      '#S.J.R.H.C#',
      '#########.#',
      '#########X#',
      '#F.X.R.J.M#',
      '###########'
    ]
  },
  {
    id: 24, zoneId: 'jailbreak', title: 'Fuga por los Conductos', subtitle: 'Combina Portal Azul, llave, puerta y salto sobre vacío',
    biome: 'jailbreak', startDir: 1, optimalBlocks: 16, maxBlocks: 21,
    xpBase: 145, xpOptimalBonus: 60, allowedBlocks: B_VARS,
    hint: 'Recoge la tarjeta K antes del portal A (1); al salir por 2, abre la puerta G, hackea H, salta el láser y reclama la Meta.',
    grid: [
      '############',
      '#S.V.K.J.1##',
      '############',
      '##2.G.R.H.X#',
      '##########.#',
      '##########F#',
      '############'
    ]
  },
  {
    id: 25, zoneId: 'jailbreak', title: 'Helipuerto BlackHawk', subtitle: 'Misión final de Jailbreak: 3 Robux, 2 llaves y barreras',
    biome: 'jailbreak', startDir: 1, optimalBlocks: 18, maxBlocks: 24,
    xpBase: 160, xpOptimalBonus: 65, allowedBlocks: B_VARS,
    hint: 'Integra todas tus reglas de seguridad dentro de "mientras NO llegue a la Meta": terminal adelante, puerta+llave, láser saltable, vacío, camino y giros derecha/izquierda.',
    grid: [
      '############',
      '#S.K.J.R.H.#',
      '##########X#',
      '######K.R.G#',
      '######.#####',
      '#F.X.G.VV.R#',
      '############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 6 (Niveles 26–30) · DOORS HOTEL — Laberintos Universales 🚪
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 26, zoneId: 'doors', title: 'Recepción del Hotel', subtitle: 'Regla de la mano derecha + apertura automática de puertas',
    biome: 'doors', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 140, xpOptimalBonus: 55, allowedBlocks: B_VARS,
    hint: 'Sigue la pared derecha: si hay puerta adelante Y tienes llave → abrir; si hay camino derecha → girar derecha y avanzar; si hay camino adelante → avanzar; si no → girar izquierda.',
    grid: [
      '###########',
      '#S..#..K..#',
      '###.#.###.#',
      '#R..#...#.#',
      '#.#####.#.#',
      '#.#F.G..#.#',
      '#.#.###.#.#',
      '#...#...#.#',
      '###########'
    ]
  },
  {
    id: 27, zoneId: 'doors', title: 'Pasillo de Seek', subtitle: 'Laberinto con vacíos y puertas: ¡tiende puentes mientras exploras!',
    biome: 'doors', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 145, xpOptimalBonus: 60, allowedBlocks: B_VARS,
    hint: 'Añade "si hay vacío adelante → crear plataforma" antes de la regla de la mano derecha para que tu avatar cruce todos los huecos del hotel.',
    grid: [
      '###########',
      '#S.V..#R..#',
      '#####.#.#.#',
      '#K..#.#.#.#',
      '#.#.#.V.#.#',
      '#.#.###.#.#',
      '#...G.F.#.#',
      '###########'
    ]
  },
  {
    id: 28, zoneId: 'doors', title: 'Biblioteca Oscura', subtitle: 'Recoge 3 Robux en un laberinto con la mano izquierda',
    biome: 'doors', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 150, xpOptimalBonus: 60, allowedBlocks: B_VARS,
    hint: 'Usa la regla de la mano IZQUIERDA (si hay camino izquierda → girar izquierda + avanzar) junto con crear plataforma sobre vacío y abrir puertas.',
    grid: [
      '###########',
      '#S..R.#..R#',
      '#.###.#.#.#',
      '#.#...#.#.#',
      '#.#.###.#.#',
      '#.#.#F#.#.#',
      '#K..#G..#.#',
      '###.#####.#',
      '#..V..R...#',
      '###########'
    ]
  },
  {
    id: 29, zoneId: 'doors', title: 'Piso 50 · El Patio', subtitle: 'Terminal oculto en el laberinto para desactivar la barrera final',
    biome: 'doors', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 160, xpOptimalBonus: 65, allowedBlocks: B_VARS,
    hint: 'Con la mano derecha explorarás el ala del terminal H (hackéalo al tenerlo delante) y regresarás automáticamente para cruzar la barrera láser apagada hasta la Meta.',
    grid: [
      '###########',
      '#S...#...H#',
      '###.##.##.#',
      '#R.....#..#',
      '#.#######.#',
      '#.#F.X..#.#',
      '#.#####.#.#',
      '#..V....#R#',
      '###########'
    ]
  },
  {
    id: 30, zoneId: 'doors', title: 'Puerta 100 · El Ascensor', subtitle: 'Gran laberinto del hotel: 4 Robux, llave, vacío y puerta',
    biome: 'doors', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 175, xpOptimalBonus: 70, allowedBlocks: B_VARS,
    hint: 'Un algoritmo de mano derecha reforzado con crear plataforma (V) y abrir puerta (G con llave) recorre todas las alas del hotel hasta la Puerta 100.',
    grid: [
      '#############',
      '#S.R.#..R####',
      '####.#.#.####',
      '#K.....#...##',
      '######.######',
      '#.#..V..#R###',
      '#.#.###.#.#F#',
      '#..R#R.G....#',
      '#############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 7 (Niveles 31–35) · BLOX FRUITS — Funciones con Parámetro (n) 🍎
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 31, zoneId: 'fruits', title: 'Isla del Parámetro', subtitle: 'Define rutina_A(n) para avanzar n casillas y girar derecha',
    biome: 'fruits', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 150, xpOptimalBonus: 60, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): { repetir (n) veces { avanzar }, girar derecha }. Luego llámala con n = 5, n = 4, n = 3 y n = 2.',
    grid: [
      '########',
      '#S....R#',
      '#......#',
      '#..F...#',
      '#..R...#',
      '#..R..R#',
      '########'
    ]
  },
  {
    id: 32, zoneId: 'fruits', title: 'Archipiélago de Puentes', subtitle: 'rutina_A(n) tiende un puente de n plataformas sobre el océano',
    biome: 'fruits', startDir: 1, optimalBlocks: 12, maxBlocks: 16,
    xpBase: 155, xpOptimalBonus: 65, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): { repetir (n) veces { crear plataforma, avanzar }, avanzar, girar derecha }. Llámala con n = 4, 3, 2, 1.',
    grid: [
      '########',
      '#SVVVVR#',
      '#.....V#',
      '#..F..V#',
      '#..V..V#',
      '#..RVVR#',
      '########'
    ]
  },
  {
    id: 33, zoneId: 'fruits', title: 'Bucle + Función(contador)', subtitle: 'Llama a rutina_A(contador) dentro de un bucle descendente',
    biome: 'fruits', startDir: 1, optimalBlocks: 13, maxBlocks: 18,
    xpBase: 165, xpOptimalBonus: 65, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Fija contador = 6. Repite 5 veces: { llamar rutina_A con n = contador, cambiar contador en -1 }. En rutina_A(n): repetir n { si vacío → plataforma; avanzar }, girar derecha.',
    grid: [
      '#########',
      '#SV.V.VR#',
      '#......V#',
      '#..R.F..#',
      '#..V...V#',
      '#..V....#',
      '#..RV.VR#',
      '#########'
    ]
  },
  {
    id: 34, zoneId: 'fruits', title: 'Escala Doble (n × 2)', subtitle: 'Usa aritmética (n × 2) dentro de tu función parametrizada',
    biome: 'fruits', startDir: 1, optimalBlocks: 13, maxBlocks: 18,
    xpBase: 170, xpOptimalBonus: 70, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): { repetir (n) veces { avanzar }, girar derecha, repetir (n × 2) veces { avanzar }, girar izquierda }. Llámala con n = 1, 2.',
    grid: [
      '##########',
      '#S.#######',
      '##.#######',
      '##R..#####',
      '####.#####',
      '####.#####',
      '####.#####',
      '####F#####',
      '##########'
    ]
  },
  {
    id: 35, zoneId: 'fruits', title: 'Mar del Nuevo Mundo', subtitle: 'Cadena de saltos parametrizada: rutina_A(n) salta n láseres',
    biome: 'fruits', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 180, xpOptimalBonus: 75, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): { repetir (n) veces { saltar }, girar derecha }. Llámala con n = 3, 2, 2, 1 recogiendo los 3 Robux en cada esquina!',
    grid: [
      '#########',
      '#SJ.J.JR#',
      '#######J#',
      '###F###.#',
      '###J###J#',
      '###RJ.JR#',
      '#########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 8 (Niveles 36–40) · BEDWARS SKY — Doble Función y Estrategia 🛏️
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 36, zoneId: 'bedwars', title: 'Puente al Centro', subtitle: 'rutina_A(n) tiende puentes, rutina_B(n) salta defensas',
    biome: 'bedwars', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 175, xpOptimalBonus: 70, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n) para cruzar n vacíos (crear plataforma + avanzar) y rutina_B(n) para dar n saltos sobre láseres. Combínalas para cruzar las islas.',
    grid: [
      '##############',
      '#SVVV.J.J.VVF#',
      '##############'
    ]
  },
  {
    id: 37, zoneId: 'bedwars', title: 'Islas Esmeralda', subtitle: 'Función segura reutilizable para 3 tramos de distinta longitud',
    biome: 'bedwars', startDir: 1, optimalBlocks: 15, maxBlocks: 20,
    xpBase: 185, xpOptimalBonus: 75, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'rutina_A(n) repite n pasos seguros: si láser → saltar; si vacío → plataforma + avanzar; si no → avanzar. Llámala con 6, gira derecha, 3, gira derecha y 6.',
    grid: [
      '##########',
      '#S.V.J.R.#',
      '########V#',
      '########.#',
      '########J#',
      '#F.V.J.RR#',
      '##########'
    ]
  },
  {
    id: 38, zoneId: 'bedwars', title: 'Asalto con Perla', subtitle: 'Combina puente parametrizado, doble portal cuántico y hackeo',
    biome: 'bedwars', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 190, xpOptimalBonus: 75, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n) con terminal adelante (avanzar+hackear), láser (saltar), vacío (plataforma+avanzar) o avanzar. ¡Una sola llamada rutina_A(17) conquista las 3 islas!',
    grid: [
      '############',
      '#SVVVR.1####',
      '############',
      '##2.H.VV.3##',
      '############',
      '##4.X.JRF###',
      '############'
    ]
  },
  {
    id: 39, zoneId: 'bedwars', title: 'Fortaleza de Obsidiana', subtitle: 'Bucle con contador + rutina_A(contador) sobre islas con láseres',
    biome: 'bedwars', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 200, xpOptimalBonus: 80, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): repetir n veces { crear plataforma, avanzar }, avanzar, saltar, girar derecha. Llama con contador = 3, 2, 1.',
    grid: [
      '#########',
      '#SVVV.JR#',
      '#######V#',
      '#######V#',
      '#######.#',
      '#######J#',
      '###FJ.VR#',
      '#########'
    ]
  },
  {
    id: 40, zoneId: 'bedwars', title: 'Batalla de las 4 Camas', subtitle: 'Cuatro islas conectadas por puentes de longitud n y saltos',
    biome: 'bedwars', startDir: 1, optimalBlocks: 12, maxBlocks: 17,
    xpBase: 215, xpOptimalBonus: 85, allowedBlocks: B_ALL, starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): repetir n veces { crear plataforma, avanzar }, avanzar, saltar, girar derecha. Repite 3 veces rutina_A(3) y remata con rutina_A(2)!',
    grid: [
      '#########',
      '#SVVV.JR#',
      '#F#####V#',
      '#J#####V#',
      '#.#####V#',
      '#V#####.#',
      '#V#####J#',
      '#RJ.VVVR#',
      '#########'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 9 (Niveles 41–45) · BROOKHAVEN CYBER — Recursión y CPU 🧬
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 41, zoneId: 'cyber', title: 'Primera Recursión', subtitle: '¡Sin bucles! Usa rutina_A(n) llamándose a sí misma con (n - 1)',
    biome: 'cyber', startDir: 1, optimalBlocks: 10, maxBlocks: 14,
    xpBase: 195, xpOptimalBonus: 80, allowedBlocks: B_ALL.filter(b => b !== 'roblox_repeat' && b !== 'roblox_while_not_goal' && b !== 'roblox_while_cond'), starterRoutine: 'rutina_A',
    hint: '¡Los bucles están desactivados! En rutina_A(n): si (n > 0) hacer { avanzar, llamar rutina_A con n - 1 }. En el inicio: llamar rutina_A(7).',
    grid: [
      '##########',
      '#S..R..RF#',
      '##########'
    ]
  },
  {
    id: 42, zoneId: 'cyber', title: 'Espiral Recursiva', subtitle: 'Recursión pura en espiral decreciente (5, 4, 3, 2, 1)',
    biome: 'cyber', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 210, xpOptimalBonus: 85, allowedBlocks: B_ALL.filter(b => b !== 'roblox_while_not_goal' && b !== 'roblox_while_cond'), starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): si (n > 0) { repetir n veces { avanzar }, girar derecha, llamar rutina_A con (n - 1) }. ¡Una sola llamada rutina_A(5) resuelve toda la espiral!',
    grid: [
      '########',
      '#S....R#',
      '#......#',
      '#..RF..#',
      '#......#',
      '#..R..R#',
      '########'
    ]
  },
  {
    id: 43, zoneId: 'cyber', title: 'Doble Registro CPU', subtitle: 'Usa contador y pasos simultáneamente en una escalera doble',
    biome: 'cyber', startDir: 1, optimalBlocks: 14, maxBlocks: 19,
    xpBase: 215, xpOptimalBonus: 85, allowedBlocks: B_ALL,
    hint: 'Fija contador = 1 y pasos = 2. Repite 3 veces: avanzar "contador" veces, girar derecha, avanzar "pasos" veces, girar izquierda, y sumar +1 a ambas variables.',
    grid: [
      '###########',
      '#S.########',
      '##.########',
      '##R..######',
      '####.######',
      '####.######',
      '####R...###',
      '#######.###',
      '#######.###',
      '#######.###',
      '#######F###',
      '###########'
    ]
  },
  {
    id: 44, zoneId: 'cyber', title: 'Matriz Cuántica', subtitle: 'Recursión con sensores cruzando 2 pares de teletransportadores',
    biome: 'cyber', startDir: 1, optimalBlocks: 18, maxBlocks: 24,
    xpBase: 225, xpOptimalBonus: 90, allowedBlocks: B_ALL.filter(b => b !== 'roblox_repeat' && b !== 'roblox_while_not_goal' && b !== 'roblox_while_cond'), starterRoutine: 'rutina_A',
    hint: '¡Sin bucles! Haz que rutina_A(n) ejecute 1 paso inteligente (terminal, láser, vacío o avanzar) y luego se llame recursivamente con (n - 1) mientras n > 0.',
    grid: [
      '############',
      '#S.J.R.1####',
      '############',
      '##2.V.H.3###',
      '############',
      '##4.X.JRF###',
      '############'
    ]
  },
  {
    id: 45, zoneId: 'cyber', title: 'Núcleo Brookhaven', subtitle: 'Laberinto cibernético con terminal, puerta, vacío y 4 Robux',
    biome: 'cyber', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 240, xpOptimalBonus: 95, allowedBlocks: B_ALL,
    hint: 'Integra en "mientras NO llegue a la Meta": terminal adelante (avanzar+hackear), puerta+llave (abrir), vacío (plataforma), láser (saltar) y mano derecha.',
    grid: [
      '#############',
      '#S.R.#.K.H..#',
      '####.#.####.#',
      '#R...#....#.#',
      '#.#######.#.#',
      '#.#F.X.G#.#.#',
      '#.#.###.#.#.#',
      '#..V..R...#R#',
      '#############'
    ]
  },

  // ══════════════════════════════════════════════════════════════════════
  //  ZONA 10 (Niveles 46–50) · ROBLOX STUDIO HQ — Gran Desafío Maestro 👑
  // ══════════════════════════════════════════════════════════════════════
  {
    id: 46, zoneId: 'studio', title: 'Script Luau Pro', subtitle: 'Circuito de precisión: doble portal, 2 llaves, terminal y balizas',
    biome: 'studio', startDir: 1, optimalBlocks: 22, maxBlocks: 28,
    xpBase: 240, xpOptimalBonus: 95, allowedBlocks: B_ALL,
    hint: 'Combina un bucle maestro que gestiona terminal adelante, puerta con llave, láser saltable, vacío, baliza cyan (der.) y magenta (izq.).',
    grid: [
      '#############',
      '#S.K.J.R.1###',
      '#############',
      '##2.G.H.V.3##',
      '#############',
      '##4.X.K.C####',
      '########G####',
      '########M.RF#',
      '#############'
    ]
  },
  {
    id: 47, zoneId: 'studio', title: 'Mansión Headless', subtitle: 'Gran laberinto de 5 Robux, puerta blindada y fosos',
    biome: 'studio', startDir: 1, optimalBlocks: 19, maxBlocks: 25,
    xpBase: 250, xpOptimalBonus: 100, allowedBlocks: B_ALL,
    hint: 'La regla de la mano izquierda combinada con abrir puerta (si tienes llave) y crear plataforma sobre vacío resuelve toda la mansión.',
    grid: [
      '#############',
      '#S.R..#.K..R#',
      '#.###.#.###.#',
      '#.#...#...#.#',
      '#.#.#####.#.#',
      '#.#.#F.G..#.#',
      '#R..#.###.#.#',
      '###.#.#.#.#.#',
      '#..V..R...#R#',
      '#############'
    ]
  },
  {
    id: 48, zoneId: 'studio', title: 'Torre Valkyrie', subtitle: 'Espiral recursiva con vacíos y 4 Robux (¡sin mientras!)',
    biome: 'studio', startDir: 1, optimalBlocks: 16, maxBlocks: 22,
    xpBase: 265, xpOptimalBonus: 105, allowedBlocks: B_ALL.filter(b => b !== 'roblox_while_not_goal' && b !== 'roblox_while_cond'), starterRoutine: 'rutina_A',
    hint: 'Define rutina_A(n): si (n > 0) { repetir n veces { si vacío → plataforma; avanzar }, girar derecha, llamar rutina_A(n - 1) }. Llámala con n = 6.',
    grid: [
      '#########',
      '#SV.V.VR#',
      '#......V#',
      '#..R.V..#',
      '#..V.F.V#',
      '#..V....#',
      '#..RV.VR#',
      '#########'
    ]
  },
  {
    id: 49, zoneId: 'studio', title: 'Cámara del Dominus', subtitle: 'Doble seguridad alternada: hackea H1, cruza X1, hackea H2 y escapa',
    biome: 'studio', startDir: 1, optimalBlocks: 16, maxBlocks: 22,
    xpBase: 280, xpOptimalBonus: 110, allowedBlocks: B_ALL,
    hint: 'Combina hackeo al entrar en terminal (terminal adelante → avanzar + hackear), llaves/puertas, saltos sobre láseres, puentes sobre vacío y teletransporte.',
    grid: [
      '##############',
      '#S.K.H.X.R.1##',
      '##############',
      '##2.G.J.H.x.3#',
      '##############',
      '##4.VV.K.R.G.#',
      '############.#',
      '##F.R.J.V....#',
      '##############'
    ]
  },
  {
    id: 50, zoneId: 'studio', title: 'Gran Desafío Builderman · Nivel 50', subtitle: '¡El examen supremo de BloxCode! Todas las mecánicas unidas',
    biome: 'studio', startDir: 1, optimalBlocks: 22, maxBlocks: 30,
    xpBase: 350, xpOptimalBonus: 150, allowedBlocks: B_ALL,
    hint: '¡Nivel 50! Crea el algoritmo maestro universal: terminal adelante (avanzar+hackear), puerta+llave (abrir), láser saltable (saltar), vacío (plataforma), baliza cyan (der.), magenta (izq.), y giros en pared. ¡Recoge los 5 Robux y reclama la Corona de Builderman!',
    grid: [
      '##############',
      '#S.K.J.R.H.1##',
      '##############',
      '##2.X.G.R.VV.#',
      '############.#',
      '##3.R.J.K..M.#',
      '##############',
      '##4.G.VV.R.C##',
      '###########J##',
      '##F.R.V.J..M##',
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
