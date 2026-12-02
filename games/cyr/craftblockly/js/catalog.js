// ═══════════════════════════════════════════════════════════════════════
//  CRAFTCODE — catalog.js
//  50 Bloques, Objetos y Criaturas de Minecraft + 10 Logros de Bioma
// ═══════════════════════════════════════════════════════════════════════

export const RARITY_STYLES = {
  Común:      { bg: '#CBD5E1', text: '#000000' },
  Raro:       { bg: '#38BDF8', text: '#000000' },
  Épico:      { bg: '#C084FC', text: '#000000' },
  Legendario: { bg: '#FACC15', text: '#000000' }
};

export const CRAFT_CATALOG = [
  // ── ZONA 1: Aldea y Bosque (Niveles 1–5) · Secuencias + Minar ─────────
  { itemId: 1,  levelId: 1,  zoneId: 'madera',   icon: '🪵', name: 'Tronco de Roble',      rarity: 'Común',      zone: 'Bosque Inicial',    concept: 'Minar bloques',          desc: 'El primer paso en cualquier mundo: usa tu pico para abrirte camino entre la madera.' },
  { itemId: 2,  levelId: 2,  zoneId: 'madera',   icon: '🧰', name: 'Mesa de Crafteo',      rarity: 'Común',      zone: 'Aldea Llanura',     concept: 'Bucle + Minar',          desc: 'Con la mesa de crafteo aprendes a repetir secuencias de minado y avance.' },
  { itemId: 3,  levelId: 3,  zoneId: 'madera',   icon: '⛏️', name: 'Pico de Madera',       rarity: 'Común',      zone: 'Cantera Norte',     concept: 'Picar y girar',          desc: 'Abre paso a través de muros de piedra alternando giros y golpes de pico.' },
  { itemId: 4,  levelId: 4,  zoneId: 'madera',   icon: '🧱', name: 'Adoquín',              rarity: 'Común',      zone: 'Muralla Aldea',     concept: 'Escalera minada',        desc: 'Cada escalón de la cantera está tapado por piedra: automatízalo en un bucle.' },
  { itemId: 5,  levelId: 5,  zoneId: 'madera',   icon: '🔥', name: 'Horno de Piedra',      rarity: 'Raro',       zone: 'Forja del Aldeano', concept: 'Prueba de Minado',       desc: 'Despeja el túnel completo con bucles anidados para forjar tus primeras herramientas.' },

  // ── ZONA 2: Minas Abandonadas (Niveles 6–10) · Puentes sobre Lava ─────
  { itemId: 6,  levelId: 6,  zoneId: 'hierro',   icon: '🌉', name: 'Puente de Tablones',   rarity: 'Común',      zone: 'Río de Lava',       concept: 'Poner puente',           desc: 'Coloca tablones sobre la lava ardiente antes de dar un paso adelante.' },
  { itemId: 7,  levelId: 7,  zoneId: 'hierro',   icon: '⚙️', name: 'Lingote de Hierro',    rarity: 'Común',      zone: 'Galería de Hierro', concept: 'Si hay lava → puente',   desc: 'Combina un bucle con el sensor de lava para construir puentes solo donde hacen falta.' },
  { itemId: 8,  levelId: 8,  zoneId: 'hierro',   icon: '🪣', name: 'Cubo de Agua',         rarity: 'Raro',       zone: 'Grieta Volcánica',  concept: 'Minar + Puente',         desc: 'A veces hay piedra y a veces lava: decide automáticamente si picar o tender puente.' },
  { itemId: 9,  levelId: 9,  zoneId: 'hierro',   icon: '🛤️', name: 'Vía de Vagoneta',      rarity: 'Raro',       zone: 'Mina Abandonada',   concept: 'Curvas y lava',          desc: 'Sigue las galerías mineras sorteando bedrock, picando rocas y cruzando fosos de magma.' },
  { itemId: 10, levelId: 10, zoneId: 'hierro',   icon: '🛡️', name: 'Escudo de Hierro',     rarity: 'Raro',       zone: 'Cámara del Minero', concept: 'Prueba de Minas',        desc: 'Domina los sensores de piedra y lava juntos para conquistar las Minas Abandonadas.' },

  // ── ZONA 3: Cavernas de Redstone (Niveles 11–15) · Mientras + Redstone ─
  { itemId: 11, levelId: 11, zoneId: 'redstone', icon: '🔴', name: 'Polvo de Redstone',    rarity: 'Raro',       zone: 'Veta de Redstone',  concept: 'Sensor Redstone',        desc: 'Las marcas brillantes de Redstone en el suelo indican exactamente dónde debes girar.' },
  { itemId: 12, levelId: 12, zoneId: 'redstone', icon: '💡', name: 'Lámpara de Redstone',  rarity: 'Raro',       zone: 'Circuito Este',     concept: 'Mientras + Minar',       desc: 'Atraviesa galerías de longitud desconocida picando bloques hasta alcanzar el portal.' },
  { itemId: 13, levelId: 13, zoneId: 'redstone', icon: '⚡', name: 'Repetidor Redstone',   rarity: 'Raro',       zone: 'Túnel de Impulsos', concept: 'Redstone + Lava',        desc: 'Une señales de Redstone, construcción de puentes y el bucle Mientras sin contar pasos.' },
  { itemId: 14, levelId: 14, zoneId: 'redstone', icon: '🧭', name: 'Brújula Magnética',    rarity: 'Épico',      zone: 'Cruce Subterráneo', concept: 'Mientras + 3 sensores',  desc: 'Distingue en cada paso entre camino libre, bloque minable, lava o giro por bedrock.' },
  { itemId: 15, levelId: 15, zoneId: 'redstone', icon: '⚙️', name: 'Pistón Pegajoso',      rarity: 'Épico',      zone: 'Núcleo Redstone',   concept: 'Prueba de Redstone',     desc: 'Completa el circuito maestro de Redstone para obtener tu Medalla de Ingeniero.' },

  // ── ZONA 4: Templo de la Jungla (Niveles 16–20) · Laberintos + Acción ──
  { itemId: 16, levelId: 16, zoneId: 'jungla',   icon: '🌿', name: 'Liana de la Jungla',   rarity: 'Común',      zone: 'Entrada del Templo',concept: 'Mano derecha + picar',   desc: 'Un laberinto selvático donde algunas puertas están tapiadas con bloques rompibles.' },
  { itemId: 17, levelId: 17, zoneId: 'jungla',   icon: '🎋', name: 'Bambú Esmeralda',      rarity: 'Raro',       zone: 'Pasillo Musgoso',   concept: 'Mano izquierda + lava',  desc: 'Explora manteniendo la pared izquierda mientras tiendes puentes sobre fosos trampa.' },
  { itemId: 18, levelId: 18, zoneId: 'jungla',   icon: '🏹', name: 'Dispensador Oculto',   rarity: 'Raro',       zone: 'Sala de Trampas',   concept: 'Callejones minables',    desc: 'Sortea múltiples callejones sin salida en un templo lleno de obstáculos rompibles.' },
  { itemId: 19, levelId: 19, zoneId: 'jungla',   icon: '🐆', name: 'Ocelote Sigiloso',     rarity: 'Épico',      zone: 'Ruinas Profundas',  concept: 'Laberinto mixto',        desc: 'Combina exploración por mano derecha con minado y puentes sobre lava en una sola lógica.' },
  { itemId: 20, levelId: 20, zoneId: 'jungla',   icon: '💚', name: 'Esmeralda Ancestral',  rarity: 'Épico',      zone: 'Cámara del Tesoro', concept: 'Prueba de la Jungla',    desc: 'Resuelve el gran templo de la jungla para reclamar la Esmeralda Ancestral.' },

  // ── ZONA 5: Monumento Oceánico (Niveles 21–25) · Recoger Diamantes 💎 ─
  { itemId: 21, levelId: 21, zoneId: 'diamante', icon: '💎', name: 'Diamante Puro',        rarity: 'Épico',      zone: 'Sima de Diamantes', concept: 'Recoger antes de salir', desc: 'El portal solo se activa cuando hayas recogido TODOS los diamantes del mapa.' },
  { itemId: 22, levelId: 22, zoneId: 'diamante', icon: '🔱', name: 'Tridente Marino',      rarity: 'Épico',      zone: 'Atrio Oceánico',    concept: 'Diamantes en espiral',   desc: 'Recorre toda la espiral submarina recogiendo los 3 diamantes antes de cruzar el portal.' },
  { itemId: 23, levelId: 23, zoneId: 'diamante', icon: '🐚', name: 'Corazón del Mar',      rarity: 'Épico',      zone: 'Bóveda Prismarina', concept: 'Minar para recoger',     desc: 'Los diamantes están encerrados tras bloques de roca: pícalos y recógelos todos.' },
  { itemId: 24, levelId: 24, zoneId: 'diamante', icon: '🧽', name: 'Esponja Seca',         rarity: 'Épico',      zone: 'Laberinto Abisal',  concept: 'Explorar y recolectar',  desc: 'Usa la regla de la mano derecha para barrer el laberinto y recoger cada diamante.' },
  { itemId: 25, levelId: 25, zoneId: 'diamante', icon: '👑', name: 'Armadura de Diamante', rarity: 'Legendario', zone: 'Trono del Guardián',concept: 'Prueba de Diamantes',    desc: 'Reúne los 4 diamantes entre lava y muros rompibles para activar el portal final.' },

  // ── ZONA 6: Fortaleza del Nether (Niveles 26–30) · Rutinas ──────────────
  { itemId: 26, levelId: 26, zoneId: 'nether',   icon: '🔥', name: 'Piedra del Nether',    rarity: 'Raro',       zone: 'Portal Carmesí',    concept: 'Rutina de rodeo',        desc: 'Crea una rutina reutilizable para rodear columnas de bedrock sobre el mar de lava.' },
  { itemId: 27, levelId: 27, zoneId: 'nether',   icon: '🧪', name: 'Verruga del Nether',   rarity: 'Raro',       zone: 'Puente de Basalto', concept: 'Rutina picar + puente',  desc: 'Encapsula la secuencia "picar → avanzar → puente" en una función limpia y reusable.' },
  { itemId: 28, levelId: 28, zoneId: 'nether',   icon: '👻', name: 'Lágrima de Ghast',     rarity: 'Épico',      zone: 'Valle de Almas',    concept: 'Rutina sobre lava',      desc: 'Usa tu rutina de desvío en 2 direcciones cardinales cambiando rumbo con Redstone.' },
  { itemId: 29, levelId: 29, zoneId: 'nether',   icon: '☄️', name: 'Vara de Blaze',        rarity: 'Épico',      zone: 'Torre de Blazes',   concept: 'Rutina + Diamantes',     desc: 'Recoge las cargas ígneas del camino mientras sorteas columnas con tu rutina.' },
  { itemId: 30, levelId: 30, zoneId: 'nether',   icon: '💀', name: 'Cráneo Wither',        rarity: 'Legendario', zone: 'Altar de la Fortaleza',concept: 'Prueba del Nether',     desc: 'Recorre los 3 flancos de la fortaleza combinando rutinas, lava y minado.' },

  // ── ZONA 7: Bastión Piglin (Niveles 31–35) · Doble Rutina ─────────────
  { itemId: 31, levelId: 31, zoneId: 'bastion',  icon: '🪙', name: 'Lingote de Oro',       rarity: 'Raro',       zone: 'Puerta del Bastión',concept: 'Dos rutinas opuestas',   desc: 'Define una rutina para rodear por la izquierda (roca) y otra por la derecha (agua).' },
  { itemId: 32, levelId: 32, zoneId: 'bastion',  icon: '🐖', name: 'Estandarte Piglin',    rarity: 'Épico',      zone: 'Pasarela Dorada',   concept: 'Doble rutina + minar',   desc: 'Combina dos rutinas de desvío con picado automático en la cámara del tesoro.' },
  { itemId: 33, levelId: 33, zoneId: 'bastion',  icon: '🖤', name: 'Escombros Ancestrales',rarity: 'Épico',      zone: 'Bóveda de Netherita',concept: 'Doble rutina + puente',  desc: 'Cruza los fosos de lava y rodea las murallas del bastión usando 2 funciones.' },
  { itemId: 34, levelId: 34, zoneId: 'bastion',  icon: '⚔️', name: 'Espada de Netherita',  rarity: 'Legendario', zone: 'Forja Piglin',      concept: 'Rutina doble 2 rumbos',  desc: 'Tus dos rutinas relativas se adaptan automáticamente al girar hacia el Sur.' },
  { itemId: 35, levelId: 35, zoneId: 'bastion',  icon: '🏆', name: 'Lingote de Netherita', rarity: 'Legendario', zone: 'Tesoro del Bastión',concept: 'Prueba del Bastión',     desc: 'Captura los diamantes del bastión usando doble rutina, minado y puentes.' },

  // ── ZONA 8: Ciudad Antigua · Warden (Niveles 36–40) · Deep Dark ───────
  { itemId: 36, levelId: 36, zoneId: 'warden',   icon: '🌌', name: 'Sensor de Sculk',      rarity: 'Épico',      zone: 'Oscuridad Profunda',concept: 'Laberinto + Redstone',   desc: 'En la Ciudad Antigua los pasillos oscuros exigen exploración sistemática sin fallos.' },
  { itemId: 37, levelId: 37, zoneId: 'warden',   icon: '🕯️', name: 'Vela de Almas',        rarity: 'Épico',      zone: 'Cripta Silenciosa', concept: 'Laberinto + 3 diamantes',desc: 'Recoge los 3 fragmentos de eco escondidos en las ramas del laberinto profundo.' },
  { itemId: 38, levelId: 38, zoneId: 'warden',   icon: '🔷', name: 'Fragmento de Eco',     rarity: 'Épico',      zone: 'Puente del Warden', concept: 'Salto ancho + lava',     desc: 'Construye una rutina de salto doble sobre barreras anchas y puentes de lava.' },
  { itemId: 39, levelId: 39, zoneId: 'warden',   icon: '🧭', name: 'Brújula de Eco',       rarity: 'Legendario', zone: 'Laberinto Abisal II',concept: 'Mano izq. + minar/lava',desc: 'Atraviesa 13×9 casillas de piedra rompible, fosos de lava y 3 diamantes.' },
  { itemId: 40, levelId: 40, zoneId: 'warden',   icon: '👾', name: 'Corazón del Warden',   rarity: 'Legendario', zone: 'Portal de la Ciudad',concept: 'Prueba Deep Dark',      desc: 'Escapa del Warden combinando rutinas en 4 direcciones, minado y recolección.' },

  // ── ZONA 9: Fortaleza del End (Niveles 41–45) · Mientras [Sensor] ─────
  { itemId: 41, levelId: 41, zoneId: 'end',      icon: '👁️', name: 'Ojo de Ender',         rarity: 'Épico',      zone: 'Biblioteca Stronghold',concept: 'Mientras [sensor]',     desc: 'Usa "mientras [hay bloque minable]" o "mientras [hay lava]" para despejar tramos enteros.' },
  { itemId: 42, levelId: 42, zoneId: 'end',      icon: '🔮', name: 'Perla de Ender',       rarity: 'Épico',      zone: 'Pasillo del Portal',concept: 'Mientras + Rutinas',     desc: 'Combina bucles condicionales de sensor con rutinas modulares en la fortaleza.' },
  { itemId: 43, levelId: 43, zoneId: 'end',      icon: '📦', name: 'Caja de Shulker',      rarity: 'Legendario', zone: 'Ciudad del End',    concept: 'Laberinto Shulker',      desc: 'Un laberinto tridimensional de 13×9 lleno de diamantes, bloques y fosos de vacío.' },
  { itemId: 44, levelId: 44, zoneId: 'end',      icon: '🪽', name: 'Élitros del End',      rarity: 'Legendario', zone: 'Barco del End',     concept: '4 rumbos + minar/lava',  desc: 'Completa la vuelta entera al barco del End sorteando 4 rumbos con bloques y lava.' },
  { itemId: 45, levelId: 45, zoneId: 'end',      icon: '🌟', name: 'Faro Mágico (Beacon)', rarity: 'Legendario', zone: 'Altar del End',     concept: 'Prueba del End',         desc: 'Recoge los 4 cristales del altar combinando sensores, puentes y doble rutina.' },

  // ── ZONA 10: El End · Dragón del End (Niveles 46–50) · Maestría Total ─
  { itemId: 46, levelId: 46, zoneId: 'dragon',   icon: '⚡', name: 'Cristal del End I',    rarity: 'Legendario', zone: 'Torre Obsidiana I', concept: 'Doble rutina + 4 diam.', desc: 'Primera torre del End: alterna desvíos izquierdos y derechos recogiendo cada cristal.' },
  { itemId: 47, levelId: 47, zoneId: 'dragon',   icon: '💥', name: 'Cristal del End II',   rarity: 'Legendario', zone: 'Torre Obsidiana II',concept: 'Laberinto Supremo I',    desc: 'Un laberinto de 13×9 con bloques rompibles, lava y 4 cristales repartidos.' },
  { itemId: 48, levelId: 48, zoneId: 'dragon',   icon: '🔥', name: 'Aliento de Dragón',    rarity: 'Legendario', zone: 'Anillo de Obsidiana',concept: '4 rumbos maestro',      desc: 'Circuito de 4 rumbos cardinales con 5 desvíos, bloques minables y puentes de lava.' },
  { itemId: 49, levelId: 49, zoneId: 'dragon',   icon: '🥚', name: 'Huevo de Dragón',      rarity: 'Legendario', zone: 'Santuario Final',   concept: 'Laberinto Supremo II',   desc: 'Penúltima prueba: 13×9 cámaras con 5 cristales, lava y paredes de piedra selladas.' },
  { itemId: 50, levelId: 50, zoneId: 'dragon',   icon: '🐉', name: 'Dragón del End',       rarity: 'Legendario', zone: 'Nido del Dragón · 50',concept: 'Gran Maestro CraftCode',desc: '¡El desafío supremo de CraftCode! Une doble rutina, minado, puentes y cristales en 3 rumbos.' }
];

export const CRAFT_BADGES = [
  { id: 'craftblockly_madera',   zoneId: 'madera',   name: 'Primer Pico',             icon: '🪵', color: '#A16207', xp: 60,  requiredLevels: [1, 2, 3, 4, 5],       desc: 'Supera la Zona 1: Aldea y Bosque · Minado básico (Niveles 1–5).' },
  { id: 'craftblockly_hierro',   zoneId: 'hierro',   name: 'Minero de Hierro',        icon: '⛏️', color: '#94A3B8', xp: 85,  requiredLevels: [6, 7, 8, 9, 10],      desc: 'Supera la Zona 2: Minas Abandonadas · Puentes sobre lava (Niveles 6–10).' },
  { id: 'craftblockly_redstone', zoneId: 'redstone', name: 'Ingeniero Redstone',      icon: '🔴', color: '#EF4444', xp: 110, requiredLevels: [11, 12, 13, 14, 15],  desc: 'Supera la Zona 3: Cavernas de Redstone · Mientras + sensores (Niveles 11–15).' },
  { id: 'craftblockly_jungla',   zoneId: 'jungla',   name: 'Explorador de la Jungla', icon: '🌿', color: '#22C55E', xp: 135, requiredLevels: [16, 17, 18, 19, 20],  desc: 'Supera la Zona 4: Templo de la Jungla · Laberintos interactivos (Niveles 16–20).' },
  { id: 'craftblockly_diamante', zoneId: 'diamante', name: 'Buscador de Diamantes',   icon: '💎', color: '#2EE6D6', xp: 160, requiredLevels: [21, 22, 23, 24, 25],  desc: 'Supera la Zona 5: Monumento Oceánico · Recolección total (Niveles 21–25).' },
  { id: 'craftblockly_nether',   zoneId: 'nether',   name: 'Caminante del Nether',    icon: '🔥', color: '#F97316', xp: 185, requiredLevels: [26, 27, 28, 29, 30],  desc: 'Supera la Zona 6: Fortaleza del Nether · Rutinas modulares (Niveles 26–30).' },
  { id: 'craftblockly_bastion',  zoneId: 'bastion',  name: 'Conquistador Piglin',     icon: '🪙', color: '#EAB308', xp: 210, requiredLevels: [31, 32, 33, 34, 35],  desc: 'Supera la Zona 7: Bastión Piglin · Doble rutina simétrica (Niveles 31–35).' },
  { id: 'craftblockly_warden',   zoneId: 'warden',   name: 'Superviviente del Warden',icon: '🌌', color: '#0EA5E9', xp: 240, requiredLevels: [36, 37, 38, 39, 40],  desc: 'Supera la Zona 8: Ciudad Antigua · Deep Dark avanzado (Niveles 36–40).' },
  { id: 'craftblockly_end',      zoneId: 'end',      name: 'Ojo de Ender',            icon: '👁️', color: '#A855F7', xp: 280, requiredLevels: [41, 42, 43, 44, 45],  desc: 'Supera la Zona 9: Fortaleza del End · Mientras [sensor] (Niveles 41–45).' },
  { id: 'craftblockly_dragon',   zoneId: 'dragon',   name: 'Leyenda de CraftCode',    icon: '🐉', color: '#7E22CE', xp: 450, requiredLevels: [46, 47, 48, 49, 50],  desc: 'Derrota al Dragón del End y completa los 50 niveles de CraftCode.' }
];

export function getItemByLevel(levelId) {
  return CRAFT_CATALOG.find(item => item.levelId === Number(levelId)) || CRAFT_CATALOG[0];
}

export function getUnlockedBadges(completedLevelsMap) {
  const doneSet = new Set(Object.keys(completedLevelsMap || {}).map(Number));
  return CRAFT_BADGES.filter(badge =>
    badge.requiredLevels.every(lvl => doneSet.has(lvl))
  );
}
