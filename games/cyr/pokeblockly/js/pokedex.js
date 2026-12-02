// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — pokedex.js
//  Catálogo oficial de 50 Pokémon de Kanto y 10 Medallas de Gimnasio
// ═══════════════════════════════════════════════════════════════════════

export const POKEMON_SPRITE_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export function getPokemonSpriteUrl(dexId) {
  return `${POKEMON_SPRITE_BASE}/${dexId}.png`;
}

export const TYPE_STYLES = {
  Eléctrico: { bg: '#FFCB05', text: '#000000', emoji: '⚡' },
  Planta:    { bg: '#48C774', text: '#000000', emoji: '🌿' },
  Veneno:    { bg: '#A855F7', text: '#FFFFFF', emoji: '☠️' },
  Agua:      { bg: '#38BDF8', text: '#000000', emoji: '💧' },
  Fuego:     { bg: '#FB7185', text: '#000000', emoji: '🔥' },
  Acero:     { bg: '#94A3B8', text: '#000000', emoji: '⚙️' },
  Psíquico:  { bg: '#F472B6', text: '#000000', emoji: '🔮' },
  Fantasma:  { bg: '#6366F1', text: '#FFFFFF', emoji: '👻' },
  Normal:    { bg: '#D6D3D1', text: '#000000', emoji: '⭐' },
  Dragón:    { bg: '#60A5FA', text: '#000000', emoji: '🐉' },
  Volador:   { bg: '#93C5FD', text: '#000000', emoji: '🪽' },
  Bicho:     { bg: '#A3E635', text: '#000000', emoji: '🐛' },
  Roca:      { bg: '#C2A878', text: '#000000', emoji: '🪨' },
  Tierra:    { bg: '#D97706', text: '#FFFFFF', emoji: '🏜️' },
  Hada:      { bg: '#F9A8D4', text: '#000000', emoji: '✨' },
  Hielo:     { bg: '#67E8F9', text: '#000000', emoji: '❄️' }
};

export const POKEDEX_CATALOG = [
  // ── ZONA 1: Secuencias Básicas (Niveles 1–5) ──────────────────────────
  { dexId: 25,  levelId: 1,  zoneId: 'roca',     name: 'Pikachu',    types: ['Eléctrico'],        zone: 'Pueblo Paleta',       concept: 'Primera secuencia',      height: '0.4 m', weight: '6.0 kg',   desc: 'Almacena electricidad en sus mejillas. Te acompaña en tu primera secuencia de pasos.' },
  { dexId: 1,   levelId: 2,  zoneId: 'roca',     name: 'Bulbasaur',  types: ['Planta', 'Veneno'], zone: 'Bosque Verde',        concept: 'Giros alternos',         height: '0.7 m', weight: '6.9 kg',   desc: 'La semilla de su lomo crece con la luz del sol mientras aprende a sortear rocas.' },
  { dexId: 16,  levelId: 3,  zoneId: 'roca',     name: 'Pidgey',     types: ['Normal', 'Volador'],zone: 'Ruta 1',              concept: 'Recorrido en U',         height: '0.3 m', weight: '1.8 kg',   desc: 'Posee un gran sentido de la orientación y nunca pierde el rumbo entre los árboles.' },
  { dexId: 10,  levelId: 4,  zoneId: 'roca',     name: 'Caterpie',   types: ['Bicho'],            zone: 'Claro Viridian',      concept: 'Zig-zag manual',         height: '0.3 m', weight: '2.9 kg',   desc: 'Avanza con paciencia sorteando troncos y piedras en el corazón del bosque.' },
  { dexId: 95,  levelId: 5,  zoneId: 'roca',     name: 'Onix',       types: ['Roca', 'Tierra'],   zone: 'Gimnasio Plateada',   concept: 'Prueba de Secuencias',   height: '8.8 m', weight: '210.0 kg', desc: 'El coloso de piedra de Brock. Supera su pasillo rocoso para ganar la Medalla Roca.' },

  // ── ZONA 2: Bucles Repetir (Niveles 6–10) ─────────────────────────────
  { dexId: 7,   levelId: 6,  zoneId: 'cascada',  name: 'Squirtle',   types: ['Agua'],             zone: 'Muelle Celeste',      concept: 'Bucle Repetir',          height: '0.5 m', weight: '9.0 kg',   desc: 'Su caparazón hidrodinámico adora los recorridos largos resueltos con bucles limpios.' },
  { dexId: 4,   levelId: 7,  zoneId: 'cascada',  name: 'Charmander', types: ['Fuego'],            zone: 'Monte Moon',          concept: 'Escalera en bucle',      height: '0.6 m', weight: '8.5 kg',   desc: 'Su llama brilla más fuerte cuando detectas un patrón repetitivo de escalones.' },
  { dexId: 35,  levelId: 8,  zoneId: 'cascada',  name: 'Clefairy',   types: ['Hada'],             zone: 'Cueva Lunar',         concept: 'Bucles secuenciales',    height: '0.6 m', weight: '7.5 kg',   desc: 'Baila a la luz de la luna trazando figuras geométricas exactas con bucles.' },
  { dexId: 39,  levelId: 9,  zoneId: 'cascada',  name: 'Jigglypuff', types: ['Normal', 'Hada'],   zone: 'Puente Pepita',       concept: 'Bucles anidados',        height: '0.5 m', weight: '5.5 kg',   desc: 'Su canción rítmica enseña a meter un bucle dentro de otro para ahorrar bloques.' },
  { dexId: 121, levelId: 10, zoneId: 'cascada',  name: 'Starmie',    types: ['Agua', 'Psíquico'], zone: 'Gimnasio Celeste',    concept: 'Maestría en Repetir',    height: '1.1 m', weight: '80.0 kg',  desc: 'La estrella de Misty. Solo un bucle anidado perfecto logra cruzar su piscina.' },

  // ── ZONA 3: Condicionales Si / Si-No (Niveles 11–15) ──────────────────
  { dexId: 81,  levelId: 11, zoneId: 'trueno',   name: 'Magnemite',  types: ['Eléctrico', 'Acero'],zone: 'Central Eléctrica',  concept: 'Si / Si-No básico',      height: '0.3 m', weight: '6.0 kg',   desc: 'Sus sensores electromagnéticos detectan paredes al instante para girar a tiempo.' },
  { dexId: 100, levelId: 12, zoneId: 'trueno',   name: 'Voltorb',    types: ['Eléctrico'],        zone: 'Pasillo Voltio',      concept: 'Giros a izquierda',      height: '0.5 m', weight: '10.4 kg',  desc: 'Rueda por pasillos en espiral invirtiendo su dirección al detectar obstáculos.' },
  { dexId: 52,  levelId: 13, zoneId: 'trueno',   name: 'Meowth',     types: ['Normal'],           zone: 'Puerto Carmín',       concept: 'Si anidado (Der/Izq)',   height: '0.4 m', weight: '4.2 kg',   desc: 'Ágil y astuto: comprueba si hay camino a la derecha o a la izquierda en cada esquina.' },
  { dexId: 125, levelId: 14, zoneId: 'trueno',   name: 'Electabuzz', types: ['Eléctrico'],        zone: 'Turbina Norte',       concept: 'Zig-zag condicional',    height: '1.1 m', weight: '30.0 kg',  desc: 'Recorre la red eléctrica decidiendo el giro correcto sin contar los pasos.' },
  { dexId: 26,  levelId: 15, zoneId: 'trueno',   name: 'Raichu',     types: ['Eléctrico'],        zone: 'Gimnasio Carmín',     concept: 'Prueba de Decisiones',   height: '0.8 m', weight: '30.0 kg',  desc: 'El as del Lt. Surge. Domina los condicionales encadenados para conseguir la Medalla Trueno.' },

  // ── ZONA 4: Sensores del Entorno (Niveles 16–20) ──────────────────────
  { dexId: 54,  levelId: 16, zoneId: 'arcoiris', name: 'Psyduck',    types: ['Agua'],             zone: 'Pantano Silvestre',   concept: 'Sensor de agua',         height: '0.8 m', weight: '19.6 kg',  desc: 'Distingue el agua de las rocas para girar al lado correcto antes de mojarse.' },
  { dexId: 43,  levelId: 17, zoneId: 'arcoiris', name: 'Oddish',     types: ['Planta', 'Veneno'], zone: 'Jardín Azulona',      concept: 'Sensor de hierba alta',  height: '0.5 m', weight: '5.4 kg',   desc: 'Se oculta en la hierba alta, que sirve de pista para saber cuándo girar.' },
  { dexId: 69,  levelId: 18, zoneId: 'arcoiris', name: 'Bellsprout', types: ['Planta', 'Veneno'], zone: 'Prado Húmedo',        concept: 'Agua vs Roca',           height: '0.7 m', weight: '4.0 kg',   desc: 'Flexiona su tallo entre charcos y piedras guiándose por sensores del terreno.' },
  { dexId: 2,   levelId: 19, zoneId: 'arcoiris', name: 'Ivysaur',    types: ['Planta', 'Veneno'], zone: 'Invernadero',         concept: 'Doble sensor',           height: '1.0 m', weight: '13.0 kg',  desc: 'Combina la detección de hierba alta y agua para atravesar el jardín botánico.' },
  { dexId: 45,  levelId: 20, zoneId: 'arcoiris', name: 'Vileplume',  types: ['Planta', 'Veneno'], zone: 'Gimnasio Azulona',    concept: 'Prueba de Sensores',     height: '1.2 m', weight: '18.6 kg',  desc: 'El Pokémon estrella de Erika. Usa todos tus sensores para ganar la Medalla Arcoíris.' },

  // ── ZONA 5: Bucle Mientras (Niveles 21–25) ────────────────────────────
  { dexId: 92,  levelId: 21, zoneId: 'alma',     name: 'Gastly',     types: ['Fantasma', 'Veneno'],zone: 'Torre Lavanda P1',   concept: 'Bucle Mientras',         height: '1.3 m', weight: '0.1 kg',   desc: 'Flota por pasillos de longitud desconocida que solo el bucle Mientras alcanza.' },
  { dexId: 93,  levelId: 22, zoneId: 'alma',     name: 'Haunter',    types: ['Fantasma', 'Veneno'],zone: 'Torre Lavanda P2',   concept: 'Espiral Mientras',       height: '1.6 m', weight: '0.1 kg',   desc: 'Se esconde en espirales profundas donde no hace falta contar cuántas vueltas das.' },
  { dexId: 94,  levelId: 23, zoneId: 'alma',     name: 'Gengar',     types: ['Fantasma', 'Veneno'],zone: 'Cima Torre Lavanda',  concept: 'Serpiente Mientras',     height: '1.5 m', weight: '40.5 kg',  desc: 'Ríe desde las sombras al final de pasillos sinuosos con curvas alternas.' },
  { dexId: 104, levelId: 24, zoneId: 'alma',     name: 'Cubone',     types: ['Tierra'],           zone: 'Camino Bicis',        concept: 'Mientras + Agua/Roca',   height: '0.4 m', weight: '6.5 kg',   desc: 'Avanza sin rendirse leyendo las señales de agua y roca hasta llegar a su meta.' },
  { dexId: 89,  levelId: 25, zoneId: 'alma',     name: 'Muk',        types: ['Veneno'],           zone: 'Gimnasio Fucsia',     concept: 'Prueba de Mientras',     height: '1.2 m', weight: '30.0 kg',  desc: 'El reto ninja de Koga. Cruza su circuito interminable para obtener la Medalla Alma.' },

  // ── ZONA 6: Laberintos Dinámicos (Niveles 26–30) ──────────────────────
  { dexId: 133, levelId: 26, zoneId: 'pantano',  name: 'Eevee',      types: ['Normal'],           zone: 'Zona Safari Norte',   concept: 'Regla mano derecha',     height: '0.3 m', weight: '6.5 kg',   desc: 'Su adaptabilidad simboliza la regla de la mano derecha para salir de laberintos.' },
  { dexId: 63,  levelId: 27, zoneId: 'pantano',  name: 'Abra',       types: ['Psíquico'],         zone: 'Zona Safari Sur',     concept: 'Regla mano izquierda',   height: '0.9 m', weight: '19.5 kg',  desc: 'Se teletransporta si dudas. Mantén siempre el muro izquierdo para atraparlo.' },
  { dexId: 123, levelId: 28, zoneId: 'pantano',  name: 'Scyther',    types: ['Bicho', 'Volador'], zone: 'Pradera Safari',      concept: 'Callejones sin salida',  height: '1.5 m', weight: '56.0 kg',  desc: 'Se esconde tras bifurcaciones engañosas que obligan a dar media vuelta automáticamente.' },
  { dexId: 115, levelId: 29, zoneId: 'pantano',  name: 'Kangaskhan', types: ['Normal'],           zone: 'Laguna Safari',       concept: 'Laberinto acuático',     height: '2.2 m', weight: '80.0 kg',  desc: 'Protege a su cría en un intrincado laberinto rodeado de lagos y hierba alta.' },
  { dexId: 65,  levelId: 30, zoneId: 'pantano',  name: 'Alakazam',   types: ['Psíquico'],         zone: 'Gimnasio Azafrán',    concept: 'Laberinto Psíquico',     height: '1.5 m', weight: '48.0 kg',  desc: 'El genio mental de Sabrina. Solo un algoritmo de exploración general gana la Medalla Pantano.' },

  // ── ZONA 7: Funciones Reutilizables (Niveles 31–35) ───────────────────
  { dexId: 37,  levelId: 31, zoneId: 'volcan',   name: 'Vulpix',     types: ['Fuego'],            zone: 'Playa Canela',        concept: 'Primera rutina',         height: '0.6 m', weight: '9.9 kg',   desc: 'Sus seis colas te inspiran a crear tu primera rutina "esquivar" reutilizable.' },
  { dexId: 58,  levelId: 32, zoneId: 'volcan',   name: 'Growlithe',  types: ['Fuego'],            zone: 'Mansión Pokémon',     concept: 'Rutina + Mientras',      height: '0.7 m', weight: '19.0 kg',  desc: 'Leal y disciplinado: llama a tu rutina cada vez que una roca bloquee el pasillo.' },
  { dexId: 77,  levelId: 33, zoneId: 'volcan',   name: 'Ponyta',     types: ['Fuego'],            zone: 'Ladera Volcánica',    concept: 'Salto doble en rutina',  height: '1.0 m', weight: '30.0 kg',  desc: 'Salta barreras de rocas gemelas encapsulando el desvío en una sola función.' },
  { dexId: 126, levelId: 34, zoneId: 'volcan',   name: 'Magmar',     types: ['Fuego'],            zone: 'Cráter Canela',       concept: 'Rutina multidireccional',height: '1.3 m', weight: '44.5 kg',  desc: 'Descubre cómo una misma rutina relativa funciona mirando al Este, Sur y Oeste.' },
  { dexId: 59,  levelId: 35, zoneId: 'volcan',   name: 'Arcanine',   types: ['Fuego'],            zone: 'Gimnasio Canela',     concept: 'Prueba de Funciones',    height: '1.9 m', weight: '155.0 kg', desc: 'El guardián ardiente de Blaine. Combina rutinas y sensores para la Medalla Volcán.' },

  // ── ZONA 8: Doble Rutina y Lógica Combinada (Niveles 36–40) ───────────
  { dexId: 50,  levelId: 36, zoneId: 'tierra',   name: 'Diglett',    types: ['Tierra'],           zone: 'Cueva Diglett',       concept: 'Dos rutinas distintas',  height: '0.2 m', weight: '0.8 kg',   desc: 'Excava túneles que requieren dos maniobras diferentes: una para rocas y otra para agua.' },
  { dexId: 74,  levelId: 37, zoneId: 'tierra',   name: 'Geodude',    types: ['Roca', 'Tierra'],   zone: 'Sendero Rocoso',      concept: 'Rutina de escalón',      height: '0.4 m', weight: '20.0 kg',  desc: 'Organiza escaleras complejas llamando a una subrutina limpia desde un bucle.' },
  { dexId: 111, levelId: 38, zoneId: 'tierra',   name: 'Rhyhorn',    types: ['Tierra', 'Roca'],   zone: 'Cañón Verde',         concept: 'Desvío por la derecha',  height: '1.0 m', weight: '115.0 kg', desc: 'Rodea obstáculos por el lado opuesto ajustando la simetría de tus funciones.' },
  { dexId: 34,  levelId: 39, zoneId: 'tierra',   name: 'Nidoking',   types: ['Veneno', 'Tierra'], zone: 'Fortaleza Verde',     concept: 'Doble desvío simétrico', height: '1.4 m', weight: '62.0 kg',  desc: 'Distingue si debes rodear por izquierda (roca) o por derecha (agua) usando dos rutinas.' },
  { dexId: 112, levelId: 40, zoneId: 'tierra',   name: 'Rhydon',     types: ['Tierra', 'Roca'],   zone: 'Gimnasio Verde',      concept: 'Prueba Gimnasio Verde',  height: '1.9 m', weight: '120.0 kg', desc: 'El último líder de Kanto. Supera su fortaleza modular para ganar la Medalla Tierra.' },

  // ── ZONA 9: Aves Legendarias y Calle Victoria (Niveles 41–45) ─────────
  { dexId: 131, levelId: 41, zoneId: 'elite',    name: 'Lapras',     types: ['Agua', 'Hielo'],    zone: 'Islas Espuma',        concept: 'Archipiélago laberinto', height: '2.5 m', weight: '220.0 kg', desc: 'Navega entre islotes y canales helados sin equivocarte en ninguna bifurcación.' },
  { dexId: 143, levelId: 42, zoneId: 'elite',    name: 'Snorlax',    types: ['Normal'],           zone: 'Ruta 12 · Puente',    concept: 'Desvío gigante',         height: '2.1 m', weight: '460.0 kg', desc: 'Bloquea el puente durmiendo: construye una rutina de rodeo amplio para pasar.' },
  { dexId: 144, levelId: 43, zoneId: 'elite',    name: 'Articuno',   types: ['Hielo', 'Volador'], zone: 'Gruta Helada',        concept: 'Laberinto Legendario I', height: '1.7 m', weight: '55.4 kg',  desc: 'Ave legendaria del hielo. Su caverna cristalina exige control total de la mano izquierda.' },
  { dexId: 145, levelId: 44, zoneId: 'elite',    name: 'Zapdos',     types: ['Eléctrico', 'Volador'],zone: 'Cima Central',     concept: 'Circuito Legendario II', height: '1.6 m', weight: '52.6 kg',  desc: 'Ave legendaria del trueno. Combina sensores de agua y esquivas eléctricas en 4 direcciones.' },
  { dexId: 146, levelId: 45, zoneId: 'elite',    name: 'Moltres',    types: ['Fuego', 'Volador'], zone: 'Calle Victoria',      concept: 'Prueba Élite',           height: '2.0 m', weight: '60.0 kg',  desc: 'Ave legendaria del fuego. Solo los aspirantes al Alto Mando conquistan su ruta.' },

  // ── ZONA 10: Liga PokéCode · Meseta Añil (Niveles 46–50) ──────────────
  { dexId: 130, levelId: 46, zoneId: 'maestro',  name: 'Gyarados',   types: ['Agua', 'Volador'],  zone: 'Sala Lorelei',        concept: 'Fosa Abisal',            height: '6.5 m', weight: '235.0 kg', desc: 'Domina el laberinto rodeado de rápidos sin desperdiciar ni un solo bloque.' },
  { dexId: 6,   levelId: 47, zoneId: 'maestro',  name: 'Charizard',  types: ['Fuego', 'Volador'], zone: 'Sala Bruno',          concept: 'Cañón de Fuego',         height: '1.7 m', weight: '90.5 kg',  desc: 'Vuela sobre cráteres combinando dos rutinas especializadas dentro de un bucle Mientras.' },
  { dexId: 149, levelId: 48, zoneId: 'maestro',  name: 'Dragonite',  types: ['Dragón', 'Volador'],zone: 'Sala Lance',          concept: 'Espiral del Dragón',     height: '2.2 m', weight: '210.0 kg', desc: 'El orgullo del campeón dragón: un laberinto profundo con múltiples trampas y retornos.' },
  { dexId: 150, levelId: 49, zoneId: 'maestro',  name: 'Mewtwo',     types: ['Psíquico'],         zone: 'Cueva Celeste',       concept: 'Desafío Psíquico',       height: '2.0 m', weight: '122.0 kg', desc: 'El legendario más temido de Kanto. Exige precisión total con sensores y rutinas en 4 rumbos.' },
  { dexId: 151, levelId: 50, zoneId: 'maestro',  name: 'Mew',        types: ['Psíquico'],         zone: 'Meseta Añil · Final', concept: 'Gran Maestro PokéCode',  height: '0.4 m', weight: '4.0 kg',   desc: 'El Pokémon singular definitivo. Solo quien domina toda la algoritmia de Kanto logra capturarlo.' }
];

export const POKE_BADGES = [
  { id: 'pokeblockly_roca',     zoneId: 'roca',     name: 'Medalla Roca',     icon: '🪨', color: '#A8A29E', xp: 50,  requiredLevels: [1, 2, 3, 4, 5],         desc: 'Supera la Zona 1: Secuencias básicas (Niveles 1–5).' },
  { id: 'pokeblockly_cascada',  zoneId: 'cascada',  name: 'Medalla Cascada',  icon: '💧', color: '#38BDF8', xp: 75,  requiredLevels: [6, 7, 8, 9, 10],        desc: 'Supera la Zona 2: Bucles Repetir (Niveles 6–10).' },
  { id: 'pokeblockly_trueno',   zoneId: 'trueno',   name: 'Medalla Trueno',   icon: '⚡', color: '#FFCB05', xp: 100, requiredLevels: [11, 12, 13, 14, 15],    desc: 'Supera la Zona 3: Condicionales Si / Si-No (Niveles 11–15).' },
  { id: 'pokeblockly_arcoiris', zoneId: 'arcoiris', name: 'Medalla Arcoíris', icon: '🌈', color: '#EC4899', xp: 125, requiredLevels: [16, 17, 18, 19, 20],    desc: 'Supera la Zona 4: Sensores del entorno (Niveles 16–20).' },
  { id: 'pokeblockly_alma',     zoneId: 'alma',     name: 'Medalla Alma',     icon: '💖', color: '#F43F5E', xp: 150, requiredLevels: [21, 22, 23, 24, 25],    desc: 'Supera la Zona 5: Bucles Mientras (Niveles 21–25).' },
  { id: 'pokeblockly_pantano',  zoneId: 'pantano',  name: 'Medalla Pantano',  icon: '🔮', color: '#8B5CF6', xp: 175, requiredLevels: [26, 27, 28, 29, 30],    desc: 'Supera la Zona 6: Laberintos dinámicos (Niveles 26–30).' },
  { id: 'pokeblockly_volcan',   zoneId: 'volcan',   name: 'Medalla Volcán',   icon: '🌋', color: '#F97316', xp: 200, requiredLevels: [31, 32, 33, 34, 35],    desc: 'Supera la Zona 7: Funciones reutilizables (Niveles 31–35).' },
  { id: 'pokeblockly_tierra',   zoneId: 'tierra',   name: 'Medalla Tierra',   icon: '🌍', color: '#84CC16', xp: 225, requiredLevels: [36, 37, 38, 39, 40],    desc: 'Supera la Zona 8: Doble rutina y lógica combinada (Niveles 36–40).' },
  { id: 'pokeblockly_elite',    zoneId: 'elite',    name: 'Medalla Élite',    icon: '⭐', color: '#06B6D4', xp: 250, requiredLevels: [41, 42, 43, 44, 45],    desc: 'Supera la Zona 9: Aves Legendarias y Calle Victoria (Niveles 41–45).' },
  { id: 'pokeblockly_maestro',  zoneId: 'maestro',  name: 'Maestro PokéCode', icon: '🏆', color: '#F59E0B', xp: 400, requiredLevels: [46, 47, 48, 49, 50],    desc: 'Conquista la Meseta Añil y captura a Mewtwo y Mew (Niveles 46–50).' }
];

export function getPokemonByLevel(levelId) {
  return POKEDEX_CATALOG.find(p => p.levelId === Number(levelId)) || POKEDEX_CATALOG[0];
}

export function getPokemonByDexId(dexId) {
  return POKEDEX_CATALOG.find(p => p.dexId === Number(dexId)) || null;
}

export function getUnlockedBadges(completedLevelsMap) {
  const doneSet = new Set(Object.keys(completedLevelsMap || {}).map(Number));
  return POKE_BADGES.filter(badge =>
    badge.requiredLevels.every(lvl => doneSet.has(lvl))
  );
}
