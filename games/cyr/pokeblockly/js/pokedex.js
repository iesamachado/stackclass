// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — pokedex.js
//  Catálogo oficial de Pokémon capturables y Medallas de Gimnasio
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
  Volador:   { bg: '#93C5FD', text: '#000000', emoji: '🪽' }
};

export const POKEDEX_CATALOG = [
  {
    dexId: 25,
    levelId: 1,
    name: 'Pikachu',
    types: ['Eléctrico'],
    zone: 'Pueblo Paleta',
    concept: 'Secuencias básicas',
    height: '0.4 m',
    weight: '6.0 kg',
    desc: 'Almacena electricidad en sus mejillas. Su energía te guía en tus primeros pasos programando secuencias de instrucciones.'
  },
  {
    dexId: 1,
    levelId: 2,
    name: 'Bulbasaur',
    types: ['Planta', 'Veneno'],
    zone: 'Bosque Verde',
    concept: 'Giros y navegación',
    height: '0.7 m',
    weight: '6.9 kg',
    desc: 'Lleva una semilla en el lomo desde que nace. Sabe orientarse perfectamente entre los árboles y rocas del Bosque Verde.'
  },
  {
    dexId: 7,
    levelId: 3,
    name: 'Squirtle',
    types: ['Agua'],
    zone: 'Ciudad Celeste',
    concept: 'Bucle Repetir',
    height: '0.5 m',
    weight: '9.0 kg',
    desc: 'Su caparazón hidrodinámico le permite nadar a gran velocidad. Adora los algoritmos limpios que repiten pasos sin esfuerzo.'
  },
  {
    dexId: 4,
    levelId: 4,
    name: 'Charmander',
    types: ['Fuego'],
    zone: 'Monte Moon',
    concept: 'Patrones en bucle',
    height: '0.6 m',
    weight: '8.5 kg',
    desc: 'La llama de su cola arde con más fuerza cuando descubres un patrón repetitivo y resuelves escaleras enteras con un solo bucle.'
  },
  {
    dexId: 81,
    levelId: 5,
    name: 'Magnemite',
    types: ['Eléctrico', 'Acero'],
    zone: 'Central Eléctrica',
    concept: 'Condicional Si / Si-No',
    height: '0.3 m',
    weight: '6.0 kg',
    desc: 'Flota usando campos electromagnéticos. Sus sensores detectan paredes al instante para decidir cuándo avanzar o girar.'
  },
  {
    dexId: 54,
    levelId: 6,
    name: 'Psyduck',
    types: ['Agua'],
    zone: 'Pantano Silvestre',
    concept: 'Sensores del entorno',
    height: '0.8 m',
    weight: '19.6 kg',
    desc: 'Aunque suele distraerse en la hierba alta, sus poderes mentales le ayudan a distinguir el agua de las rocas antes de dar un paso.'
  },
  {
    dexId: 94,
    levelId: 7,
    name: 'Gengar',
    types: ['Fantasma', 'Veneno'],
    zone: 'Torre Lavanda',
    concept: 'Bucle Mientras',
    height: '1.5 m',
    weight: '40.5 kg',
    desc: 'Se esconde en pasillos infinitos donde nadie conoce la distancia exacta. Solo un bucle "mientras" logra darle alcance.'
  },
  {
    dexId: 133,
    levelId: 8,
    name: 'Eevee',
    types: ['Normal'],
    zone: 'Zona Safari',
    concept: 'Laberintos dinámicos',
    height: '0.3 m',
    weight: '6.5 kg',
    desc: 'Su genética adaptable representa el poder de combinar bucles y condicionales para superar cualquier laberinto sin atascarse.'
  },
  {
    dexId: 149,
    levelId: 9,
    name: 'Dragonite',
    types: ['Dragón', 'Volador'],
    zone: 'Calle Victoria',
    concept: 'Funciones reutilizables',
    height: '2.2 m',
    weight: '210.0 kg',
    desc: 'Rodea el globo en 16 horas gracias a su eficiencia. Solo los entrenadores que dominan las rutinas reutilizables logran atraparlo.'
  },
  {
    dexId: 150,
    levelId: 10,
    name: 'Mewtwo',
    types: ['Psíquico'],
    zone: 'Meseta Añil',
    concept: 'Maestría Algorítmica',
    height: '2.0 m',
    weight: '122.0 kg',
    desc: 'El desafío definitivo de la Liga PokéCode. Requiere unir bucles mientras, sensores múltiples y rutinas modulares con precisión.'
  }
];

export const POKE_BADGES = [
  {
    id: 'pokeblockly_roca',
    name: 'Medalla Roca',
    icon: '🪨',
    color: '#A8A29E',
    xp: 50,
    requiredLevels: [1, 2],
    desc: 'Domina las secuencias básicas de movimiento y giro (Niveles 1-2).'
  },
  {
    id: 'pokeblockly_cascada',
    name: 'Medalla Cascada',
    icon: '💧',
    color: '#38BDF8',
    xp: 75,
    requiredLevels: [3, 4],
    desc: 'Optimiza recorridos y patrones usando bucles Repetir (Niveles 3-4).'
  },
  {
    id: 'pokeblockly_trueno',
    name: 'Medalla Trueno',
    icon: '⚡',
    color: '#FFCB05',
    xp: 100,
    requiredLevels: [5, 6],
    desc: 'Toma decisiones con condicionales Si / Si-No y sensores (Niveles 5-6).'
  },
  {
    id: 'pokeblockly_arcoiris',
    name: 'Medalla Arcoíris',
    icon: '🌈',
    color: '#EC4899',
    xp: 125,
    requiredLevels: [7, 8],
    desc: 'Supera laberintos desconocidos con bucles Mientras (Niveles 7-8).'
  },
  {
    id: 'pokeblockly_maestro',
    name: 'Maestro PokéCode',
    icon: '🏆',
    color: '#F59E0B',
    xp: 250,
    requiredLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    desc: 'Completa la Pokédex al 100% y supera la Liga PokéCode (Niveles 1-10).'
  }
];

export function getPokemonByLevel(levelId) {
  return POKEDEX_CATALOG.find(p => p.levelId === levelId) || POKEDEX_CATALOG[0];
}

export function getPokemonByDexId(dexId) {
  return POKEDEX_CATALOG.find(p => p.dexId === dexId) || null;
}

export function getUnlockedBadges(completedLevelsMap) {
  const doneSet = new Set(Object.keys(completedLevelsMap || {}).map(Number));
  return POKE_BADGES.filter(badge =>
    badge.requiredLevels.every(lvl => doneSet.has(lvl))
  );
}
