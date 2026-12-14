// ═══════════════════════════════════════════════════════════════════════
//  BLOXCODE — catalog.js
//  Catálogo de 50 Objetos y Accesorios Roblox (1 por nivel) +
//  10 Insignias de Experiencia (1 cada 5 niveles, 100% integradas con StackClass)
// ═══════════════════════════════════════════════════════════════════════

export const RARITY_STYLES = {
  Común:      { bg: '#E2E8F0', text: '#1E293B' },
  'Poco Común': { bg: '#DCFCE7', text: '#166534' },
  Raro:       { bg: '#DBEAFE', text: '#1E40AF' },
  Épico:      { bg: '#F3E8FF', text: '#6B21A8' },
  Legendario: { bg: '#FEF3C7', text: '#92400E' },
  Mítico:     { bg: '#FCE7F3', text: '#9D174D' }
};

export const BLOX_CATALOG = [
  // Zona 1: Obby Clásico (1–5)
  { levelId: 1,  itemId: 1,  zoneId: 'obby', zone: 'Obby Clásico',     name: 'Bloxy Cola',           icon: '🥤', rarity: 'Común',      concept: 'Saltos Obby + Repetir', desc: 'La bebida clásica de todo corredor de Obbys para empezar con energía.' },
  { levelId: 2,  itemId: 2,  zoneId: 'obby', zone: 'Obby Clásico',     name: 'Gorra Noob',           icon: '🧢', rarity: 'Común',      concept: 'Saltar vs Plataforma',  desc: 'Un clásico azul y amarillo del primer avatar de Roblox.' },
  { levelId: 3,  itemId: 3,  zoneId: 'obby', zone: 'Obby Clásico',     name: 'Muelles Speed Coil',   icon: '🌀', rarity: 'Poco Común', concept: 'Condicionales Parkour', desc: 'Acelera tus saltos precisos sobre láseres rojos y vacíos.' },
  { levelId: 4,  itemId: 4,  zoneId: 'obby', zone: 'Obby Clásico',     name: 'Espada Linked Sword',  icon: '⚔️', rarity: 'Poco Común', concept: 'Bucles Anidados',       desc: 'La espada clásica de las arenas de Roblox desde 2007.' },
  { levelId: 5,  itemId: 5,  zoneId: 'obby', zone: 'Obby Clásico',     name: 'Trofeo Obby Dorado',   icon: '🏆', rarity: 'Raro',       concept: 'Maestría Obby',         desc: 'Otorgado solo a quienes cruzan los circuitos aéreos sin caer.' },

  // Zona 2: Torre del Infierno (6–10)
  { levelId: 6,  itemId: 6,  zoneId: 'tower', zone: 'Torre del Infierno', name: 'Tarjeta Nivel 1',    icon: '💳', rarity: 'Común',      concept: 'Llaves y Puertas',      desc: 'Desbloquea compuertas blindadas de la Torre.' },
  { levelId: 7,  itemId: 7,  zoneId: 'tower', zone: 'Torre del Infierno', name: 'Consola Bypass',     icon: '💻', rarity: 'Poco Común', concept: 'Terminales Láser',      desc: 'Hackea los emisores láser para abrir camino seguro.' },
  { levelId: 8,  itemId: 8,  zoneId: 'tower', zone: 'Torre del Infierno', name: 'Gravity Coil',       icon: '🌌', rarity: 'Raro',       concept: 'Estado de Barreras',    desc: 'Reduce la gravedad en los pisos más altos de la torre.' },
  { levelId: 9,  itemId: 9,  zoneId: 'tower', zone: 'Torre del Infierno', name: 'Escudo Láser',       icon: '🛡️', rarity: 'Raro',       concept: 'Doble Conmutación',     desc: 'Resiste los campos de energía entre plantas.' },
  { levelId: 10, itemId: 10, zoneId: 'tower', zone: 'Torre del Infierno', name: 'Halo de la Torre',   icon: '😇', rarity: 'Épico',      concept: 'Algoritmo Seguro',      desc: 'Símbolo luminoso de los escaladores imparables.' },

  // Zona 3: Lab Tele-Port (11–15)
  { levelId: 11, itemId: 11, zoneId: 'teleport', zone: 'Lab Tele-Port', name: 'Núcleo Portal Azul',  icon: '🔵', rarity: 'Poco Común', concept: 'Teletransporte 1↔2',   desc: 'Enlaza dos coordenadas distantes del laboratorio.' },
  { levelId: 12, itemId: 12, zoneId: 'teleport', zone: 'Lab Tele-Port', name: 'Baliza Cyan',         icon: '🔷', rarity: 'Poco Común', concept: 'Sensores de Baliza',   desc: 'Emite pulsos codificados para guiar giros automáticos.' },
  { levelId: 13, itemId: 13, zoneId: 'teleport', zone: 'Lab Tele-Port', name: 'Operador Y / O',      icon: '🔀', rarity: 'Raro',       concept: 'Lógica Booleana',      desc: 'Combina múltiples sensores en una sola decisión.' },
  { levelId: 14, itemId: 14, zoneId: 'teleport', zone: 'Lab Tele-Port', name: 'Portal Cuántico',     icon: '🟣', rarity: 'Raro',       concept: 'Doble Portal + NO',    desc: 'Permite saltar entre sectores paralelos con negación lógica.' },
  { levelId: 15, itemId: 15, zoneId: 'teleport', zone: 'Lab Tele-Port', name: 'Gafas Quantum',       icon: '🥽', rarity: 'Épico',      concept: 'Mientras <Condición>', desc: 'Detectan rutas ocultas entre portales encadenados.' },

  // Zona 4: Fábrica Tycoon (16–20)
  { levelId: 16, itemId: 16, zoneId: 'tycoon', zone: 'Fábrica Tycoon',  name: 'Dropper de Robux',    icon: '💰', rarity: 'Poco Común', concept: 'Variable contador',    desc: 'Genera recursos en progresión aritmética exacta.' },
  { levelId: 17, itemId: 17, zoneId: 'tycoon', zone: 'Fábrica Tycoon',  name: 'Cinta Transportadora',icon: '⚙️', rarity: 'Raro',       concept: 'Bucle con Variable',   desc: 'Ajusta su longitud en cada vuelta usando contador.' },
  { levelId: 18, itemId: 18, zoneId: 'tycoon', zone: 'Fábrica Tycoon',  name: 'Upgrader Neón',       icon: '🔋', rarity: 'Raro',       concept: 'Espiral Creciente',    desc: 'Multiplica la eficiencia de tus bucles dinámicos.' },
  { levelId: 19, itemId: 19, zoneId: 'tycoon', zone: 'Fábrica Tycoon',  name: 'Reactor Tycoon',      icon: '⚡', rarity: 'Épico',      concept: 'Espiral Decreciente',  desc: 'Controla secuencias descendentes sin desperdiciar bloques.' },
  { levelId: 20, itemId: 20, zoneId: 'tycoon', zone: 'Fábrica Tycoon',  name: 'Maletín Millonario',  icon: '💼', rarity: 'Épico',      concept: 'Comparar Variables',   desc: 'Recompensa de los magnates de la programación.' },

  // Zona 5: Jailbreak (21–25)
  { levelId: 21, itemId: 21, zoneId: 'jailbreak', zone: 'Jailbreak',    name: 'Tarjeta Policía',     icon: '🪪', rarity: 'Raro',       concept: 'Infiltración Lógica',  desc: 'Abre las celdas y puertas de máxima seguridad.' },
  { levelId: 22, itemId: 22, zoneId: 'jailbreak', zone: 'Jailbreak',    name: 'Gafas Láser',         icon: '🕶️', rarity: 'Raro',       concept: 'Láseres y Saltos',     desc: 'Permiten esquivar haces de seguridad en el banco.' },
  { levelId: 23, itemId: 23, zoneId: 'jailbreak', zone: 'Jailbreak',    name: 'Bóveda de Joyería',   icon: '💎', rarity: 'Épico',      concept: 'Condicionales Y/O',    desc: 'Protegida por sensores cruzados y puertas blindadas.' },
  { levelId: 24, itemId: 24, zoneId: 'jailbreak', zone: 'Jailbreak',    name: 'Jetpack Turbo',       icon: '🚀', rarity: 'Épico',      concept: 'Doble Seguridad',      desc: 'Salto asistido sobre fosos de alta seguridad.' },
  { levelId: 25, itemId: 25, zoneId: 'jailbreak', zone: 'Jailbreak',    name: 'Helicóptero BlackHawk',icon: '🚁', rarity: 'Legendario', concept: 'Fuga Perfecta',       desc: 'Extracción limpia tras hackear toda la prisión.' },

  // Zona 6: Doors Hotel (26–30)
  { levelId: 26, itemId: 26, zoneId: 'doors', zone: 'Doors Hotel',      name: 'Linterna del Hotel',  icon: '🔦', rarity: 'Raro',       concept: 'Laberinto con Llaves', desc: 'Ilumina pasillos oscuros llenos de habitaciones cerradas.' },
  { levelId: 27, itemId: 27, zoneId: 'doors', zone: 'Doors Hotel',      name: 'Ganzúa Maestra',      icon: '🗝️', rarity: 'Raro',       concept: 'Mano Derecha + Abrir', desc: 'Combina exploración universal con apertura automática.' },
  { levelId: 28, itemId: 28, zoneId: 'doors', zone: 'Doors Hotel',      name: 'Crucifijo Protector', icon: '✨', rarity: 'Épico',      concept: 'Sensores Múltiples',   desc: 'Detiene peligros inesperados en pasillos laberínticos.' },
  { levelId: 29, itemId: 29, zoneId: 'doors', zone: 'Doors Hotel',      name: 'Llave Esqueleto',     icon: '💀', rarity: 'Épico',      concept: 'Laberinto Robux',      desc: 'Abre incluso las habitaciones secretas del piso 50.' },
  { levelId: 30, itemId: 30, zoneId: 'doors', zone: 'Doors Hotel',      name: 'Puerta 100 Dorada',   icon: '🚪', rarity: 'Legendario', concept: 'Explorador Universal', desc: 'Supera el hotel completo con un único algoritmo compacto.' },

  // Zona 7: Blox Fruits (31–35)
  { levelId: 31, itemId: 31, zoneId: 'fruits', zone: 'Blox Fruits',     name: 'Fruta Llama',         icon: '🔥', rarity: 'Raro',       concept: 'Función con n',        desc: 'Tu primera función parametrizada que adapta su alcance.' },
  { levelId: 32, itemId: 32, zoneId: 'fruits', zone: 'Blox Fruits',     name: 'Fruta Hielo',         icon: '❄️', rarity: 'Raro',       concept: 'Llamadas Múltiples',   desc: 'Congela el vacío en tramos de longitud variable n.' },
  { levelId: 33, itemId: 33, zoneId: 'fruits', zone: 'Blox Fruits',     name: 'Fruta Luz',           icon: '🌟', rarity: 'Épico',      concept: 'Función + Variable',   desc: 'Combina un bucle contador con llamadas rutina_A(contador).' },
  { levelId: 34, itemId: 34, zoneId: 'fruits', zone: 'Blox Fruits',     name: 'Fruta Buda',          icon: '🪷', rarity: 'Épico',      concept: 'Expresión n × 2',      desc: 'Escala tu algoritmo usando aritmética dentro de llamadas.' },
  { levelId: 35, itemId: 35, zoneId: 'fruits', zone: 'Blox Fruits',     name: 'Fruta Dragón',        icon: '🐉', rarity: 'Legendario', concept: 'Arquitectura Modular', desc: 'Poder mítico para dominar islas con funciones limpias.' },

  // Zona 8: BedWars Sky (36–40)
  { levelId: 36, itemId: 36, zoneId: 'bedwars', zone: 'BedWars Sky',    name: 'Bloques de Lana',     icon: '🧱', rarity: 'Raro',       concept: 'Puentes Paramétricos', desc: 'Tiende puentes aéreos exactos de n bloques entre islas.' },
  { levelId: 37, itemId: 37, zoneId: 'bedwars', zone: 'BedWars Sky',    name: 'Arco Táctico',        icon: '🏹', rarity: 'Épico',      concept: 'Doble Función (A y B)',desc: 'Coordina dos funciones parametrizadas distintas.' },
  { levelId: 38, itemId: 38, zoneId: 'bedwars', zone: 'BedWars Sky',    name: 'Perla Tele-Sky',      icon: '🔮', rarity: 'Épico',      concept: 'Islas y Portales',     desc: 'Salta entre islas flotantes uniendo portales y puentes.' },
  { levelId: 39, itemId: 39, zoneId: 'bedwars', zone: 'BedWars Sky',    name: 'Armadura Esmeralda',  icon: '💚', rarity: 'Legendario', concept: 'Defensa Completa',     desc: 'Forjada con Robux y esmeraldas del centro del mapa.' },
  { levelId: 40, itemId: 40, zoneId: 'bedwars', zone: 'BedWars Sky',    name: 'Cama Invencible',     icon: '🛏️', rarity: 'Legendario', concept: 'Estrategia Total',     desc: 'Has conquistado todas las islas aéreas de BedWars.' },

  // Zona 9: Brookhaven Cyber (41–45)
  { levelId: 41, itemId: 41, zoneId: 'cyber', zone: 'Brookhaven Cyber', name: 'Chip Recursivo',      icon: '🧬', rarity: 'Épico',      concept: 'Recursión (n - 1)',    desc: 'Una función que se invoca a sí misma hasta el caso base.' },
  { levelId: 42, itemId: 42, zoneId: 'cyber', zone: 'Brookhaven Cyber', name: 'Dron Autónomo',       icon: '🤖', rarity: 'Épico',      concept: 'Espiral Recursiva',    desc: 'Resuelve espirales de longitud decreciente con elegancia.' },
  { levelId: 43, itemId: 43, zoneId: 'cyber', zone: 'Brookhaven Cyber', name: 'Doble Registro CPU',  icon: '🎛️', rarity: 'Legendario', concept: 'Doble Variable',       desc: 'Coordina contador y pasos simultáneamente.' },
  { levelId: 44, itemId: 44, zoneId: 'cyber', zone: 'Brookhaven Cyber', name: 'Matriz Cuántica',     icon: '🕸️', rarity: 'Legendario', concept: 'Red de Portales',      desc: 'Navega una red cibernética con doble teletransporte.' },
  { levelId: 45, itemId: 45, zoneId: 'cyber', zone: 'Brookhaven Cyber', name: 'Traje Cyber-Admin',   icon: '🦾', rarity: 'Mítico',     concept: 'Código de Élite',      desc: 'Reservado a los ingenieros del núcleo de Brookhaven.' },

  // Zona 10: Roblox Studio HQ (46–50)
  { levelId: 46, itemId: 46, zoneId: 'studio', zone: 'Roblox Studio HQ',name: 'Script Luau Pro',     icon: '📜', rarity: 'Legendario', concept: 'Integración Total I',  desc: 'Combina sensores, lógica Y/O, saltos, puentes y hackeo.' },
  { levelId: 47, itemId: 47, zoneId: 'studio', zone: 'Roblox Studio HQ',name: 'Headless Horseman',   icon: '🎃', rarity: 'Legendario', concept: 'Laberinto Experto',    desc: 'Uno de los conjuntos más codiciados del catálogo Roblox.' },
  { levelId: 48, itemId: 48, zoneId: 'studio', zone: 'Roblox Studio HQ',name: 'Valkyrie Helm',       icon: '🪽', rarity: 'Mítico',     concept: 'Circuito Maestro',     desc: 'Yelmo alado de los arquitectos supremos de algoritmos.' },
  { levelId: 49, itemId: 49, zoneId: 'studio', zone: 'Roblox Studio HQ',name: 'Dominus Empyreus',    icon: '👑', rarity: 'Mítico',     concept: 'Recursión + Robux',    desc: 'El accesorio más legendario de todo el metaverso.' },
  { levelId: 50, itemId: 50, zoneId: 'studio', zone: 'Roblox Studio HQ',name: 'Corona de Builderman',icon: '💠', rarity: 'Mítico',     concept: 'Gran Maestro BloxCode',desc: 'La distinción máxima por superar los 50 retos expertos.' }
];

export const BLOX_BADGES = [
  { id: 'robloxblockly_obby',      name: 'Corredor de Obby',     icon: '🏃', xp: 80,  desc: 'Supera la Zona 1: Obby Clásico · Parkour y saltos (Niveles 1–5).',           requiredLevels: [1, 2, 3, 4, 5] },
  { id: 'robloxblockly_tower',     name: 'Escalador de Torre',   icon: '🗼', xp: 100, desc: 'Supera la Zona 2: Torre del Infierno · Llaves y láseres (Niveles 6–10).',    requiredLevels: [6, 7, 8, 9, 10] },
  { id: 'robloxblockly_teleport',  name: 'Viajero Cuántico',     icon: '🌀', xp: 125, desc: 'Supera la Zona 3: Lab Tele-Port · Portales y lógica Y/O/NO (Niveles 11–15).',requiredLevels: [11, 12, 13, 14, 15] },
  { id: 'robloxblockly_tycoon',    name: 'Magnate Tycoon',       icon: '💰', xp: 150, desc: 'Supera la Zona 4: Fábrica Tycoon · Variables y contadores (Niveles 16–20).', requiredLevels: [16, 17, 18, 19, 20] },
  { id: 'robloxblockly_jailbreak', name: 'Hacker de Jailbreak',  icon: '🚨', xp: 175, desc: 'Supera la Zona 5: Jailbreak · Seguridad y terminales (Niveles 21–25).',      requiredLevels: [21, 22, 23, 24, 25] },
  { id: 'robloxblockly_doors',     name: 'Superviviente Doors',  icon: '🚪', xp: 200, desc: 'Supera la Zona 6: Doors Hotel · Laberintos avanzados (Niveles 26–30).',      requiredLevels: [26, 27, 28, 29, 30] },
  { id: 'robloxblockly_fruits',    name: 'Maestro Blox Fruits',  icon: '🍎', xp: 230, desc: 'Supera la Zona 7: Blox Fruits · Funciones con parámetro n (Niveles 31–35).', requiredLevels: [31, 32, 33, 34, 35] },
  { id: 'robloxblockly_bedwars',   name: 'Estratega BedWars',    icon: '🛏️', xp: 260, desc: 'Supera la Zona 8: BedWars Sky · Estrategia modular (Niveles 36–40).',        requiredLevels: [36, 37, 38, 39, 40] },
  { id: 'robloxblockly_cyber',     name: 'Arquitecto Recursivo', icon: '🧬', xp: 300, desc: 'Supera la Zona 9: Brookhaven Cyber · Recursión y doble variable (41–45).',   requiredLevels: [41, 42, 43, 44, 45] },
  { id: 'robloxblockly_studio',    name: 'Leyenda Builderman',   icon: '👑', xp: 500, desc: 'Supera los 50 niveles expertos de BloxCode en Roblox Studio HQ.',            requiredLevels: [46, 47, 48, 49, 50] }
];

export function getItemByLevel(levelId) {
  return BLOX_CATALOG.find(item => item.levelId === Number(levelId)) || BLOX_CATALOG[0];
}

export function getUnlockedBadges(completedLevels = {}) {
  return BLOX_BADGES.filter(b => b.requiredLevels.every(id => Boolean(completedLevels[id])));
}
