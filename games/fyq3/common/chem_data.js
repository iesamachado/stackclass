// ═══════════════════════════════════════════════════════════════════════
//  STACKCLASS — Física y Química 3º ESO · Base de datos química IUPAC
//  Elementos esenciales de 3º ESO, valencias/estados de oxidación,
//  utilidades de formulación binaria y nomenclatura IUPAC (2005).
// ═══════════════════════════════════════════════════════════════════════

export const ELEMENTS = [
  // Grupo 1 — Hidrógeno + Alcalinos
  { z: 1,  symbol: 'H',  name: 'Hidrógeno',  group: 1,  period: 1, family: 'No metal',        category: 'nonmetal',   valences: [1, -1],          mainValence: '+1 / -1', tier: 1, hint: 'Primer elemento (Z=1). Único no metal del Grupo 1.' },
  { z: 3,  symbol: 'Li', name: 'Litio',      group: 1,  period: 2, family: 'Alcalino',        category: 'alkali',     valences: [1],              mainValence: '+1',      tier: 1, hint: 'Metal alcalino del periodo 2 (baterías).' },
  { z: 11, symbol: 'Na', name: 'Sodio',      group: 1,  period: 3, family: 'Alcalino',        category: 'alkali',     valences: [1],              mainValence: '+1',      tier: 1, hint: 'Metal alcalino del periodo 3 (del latín Natrium).' },
  { z: 19, symbol: 'K',  name: 'Potasio',    group: 1,  period: 4, family: 'Alcalino',        category: 'alkali',     valences: [1],              mainValence: '+1',      tier: 1, hint: 'Metal alcalino del periodo 4 (del latín Kalium).' },
  { z: 37, symbol: 'Rb', name: 'Rubidio',    group: 1,  period: 5, family: 'Alcalino',        category: 'alkali',     valences: [1],              mainValence: '+1',      tier: 2, hint: 'Metal alcalino del periodo 5.' },
  { z: 55, symbol: 'Cs', name: 'Cesio',      group: 1,  period: 6, family: 'Alcalino',        category: 'alkali',     valences: [1],              mainValence: '+1',      tier: 2, hint: 'Metal alcalino del periodo 6.' },

  // Grupo 2 — Alcalinotérreos
  { z: 4,  symbol: 'Be', name: 'Berilio',    group: 2,  period: 2, family: 'Alcalinotérreo',  category: 'alkaline',   valences: [2],              mainValence: '+2',      tier: 1, hint: 'Alcalinotérreo del periodo 2.' },
  { z: 12, symbol: 'Mg', name: 'Magnesio',   group: 2,  period: 3, family: 'Alcalinotérreo',  category: 'alkaline',   valences: [2],              mainValence: '+2',      tier: 1, hint: 'Alcalinotérreo del periodo 3.' },
  { z: 20, symbol: 'Ca', name: 'Calcio',     group: 2,  period: 4, family: 'Alcalinotérreo',  category: 'alkaline',   valences: [2],              mainValence: '+2',      tier: 1, hint: 'Alcalinotérreo del periodo 4 (huesos y caliza).' },
  { z: 38, symbol: 'Sr', name: 'Estroncio',  group: 2,  period: 5, family: 'Alcalinotérreo',  category: 'alkaline',   valences: [2],              mainValence: '+2',      tier: 2, hint: 'Alcalinotérreo del periodo 5.' },
  { z: 56, symbol: 'Ba', name: 'Bario',      group: 2,  period: 6, family: 'Alcalinotérreo',  category: 'alkaline',   valences: [2],              mainValence: '+2',      tier: 2, hint: 'Alcalinotérreo del periodo 6.' },

  // Metales de transición esenciales en 3º ESO
  { z: 24, symbol: 'Cr', name: 'Cromo',      group: 6,  period: 4, family: 'Metal de transición', category: 'transition', valences: [2, 3, 6],    mainValence: '+2, +3, +6', tier: 2, hint: 'Metal de transición del grupo 6 (aceros inoxidables).' },
  { z: 25, symbol: 'Mn', name: 'Manganeso',  group: 7,  period: 4, family: 'Metal de transición', category: 'transition', valences: [2, 3, 4, 7], mainValence: '+2, +4, +7', tier: 2, hint: 'Metal de transición del grupo 7 (¡no confundir con Mg!).' },
  { z: 26, symbol: 'Fe', name: 'Hierro',     group: 8,  period: 4, family: 'Metal de transición', category: 'transition', valences: [2, 3],       mainValence: '+2, +3',     tier: 2, hint: 'Metal de transición (del latín Ferrum), valencias +2 y +3.' },
  { z: 27, symbol: 'Co', name: 'Cobalto',    group: 9,  period: 4, family: 'Metal de transición', category: 'transition', valences: [2, 3],       mainValence: '+2, +3',     tier: 2, hint: 'Metal de transición ferromagnético del grupo 9.' },
  { z: 28, symbol: 'Ni', name: 'Níquel',     group: 10, period: 4, family: 'Metal de transición', category: 'transition', valences: [2, 3],       mainValence: '+2, +3',     tier: 2, hint: 'Metal de transición del grupo 10.' },
  { z: 29, symbol: 'Cu', name: 'Cobre',      group: 11, period: 4, family: 'Metal de transición', category: 'transition', valences: [1, 2],       mainValence: '+1, +2',     tier: 2, hint: 'Metal rojizo conductor (del latín Cuprum), valencias +1 y +2.' },
  { z: 30, symbol: 'Zn', name: 'Cinc',       group: 12, period: 4, family: 'Metal de transición', category: 'transition', valences: [2],          mainValence: '+2',         tier: 2, hint: 'Metal de transición con única valencia fija +2.' },
  { z: 47, symbol: 'Ag', name: 'Plata',      group: 11, period: 5, family: 'Metal de transición', category: 'transition', valences: [1],          mainValence: '+1',         tier: 2, hint: 'Metal precioso (del latín Argentum), única valencia +1.' },
  { z: 78, symbol: 'Pt', name: 'Platino',    group: 10, period: 6, family: 'Metal de transición', category: 'transition', valences: [2, 4],       mainValence: '+2, +4',     tier: 2, hint: 'Metal noble muy denso, valencias +2 y +4.' },
  { z: 79, symbol: 'Au', name: 'Oro',        group: 11, period: 6, family: 'Metal de transición', category: 'transition', valences: [1, 3],       mainValence: '+1, +3',     tier: 2, hint: 'Metal precioso amarillo (del latín Aurum), valencias +1 y +3.' },
  { z: 80, symbol: 'Hg', name: 'Mercurio',   group: 12, period: 6, family: 'Metal de transición', category: 'transition', valences: [1, 2],       mainValence: '+1, +2',     tier: 2, hint: 'Único metal líquido a temperatura ambiente (Hydrargyrum).' },

  // Grupo 13 — Térreos / Boroideos
  { z: 5,  symbol: 'B',  name: 'Boro',       group: 13, period: 2, family: 'Semimetal (Grupo 13)', category: 'metalloid', valences: [3],          mainValence: '+3',      tier: 1, hint: 'Semimetal que encabeza el Grupo 13.' },
  { z: 13, symbol: 'Al', name: 'Aluminio',   group: 13, period: 3, family: 'Metal (Grupo 13)',     category: 'postmetal', valences: [3],          mainValence: '+3',      tier: 1, hint: 'Metal ligero del Grupo 13 con única valencia +3.' },

  // Grupo 14 — Carbonoideos
  { z: 6,  symbol: 'C',  name: 'Carbono',    group: 14, period: 2, family: 'Carbonoideo',     category: 'nonmetal',   valences: [-4, 2, 4],       mainValence: '+2, +4 / -4', tier: 1, hint: 'Base de la química orgánica, Grupo 14, periodo 2.' },
  { z: 14, symbol: 'Si', name: 'Silicio',    group: 14, period: 3, family: 'Carbonoideo',     category: 'metalloid',  valences: [-4, 4],          mainValence: '+4 / -4',     tier: 1, hint: 'Semimetal del Grupo 14 usado en microchips.' },
  { z: 50, symbol: 'Sn', name: 'Estaño',     group: 14, period: 5, family: 'Carbonoideo',     category: 'postmetal',  valences: [2, 4],           mainValence: '+2, +4',      tier: 2, hint: 'Metal del Grupo 14 (del latín Stannum), valencias +2 y +4.' },
  { z: 82, symbol: 'Pb', name: 'Plomo',      group: 14, period: 6, family: 'Carbonoideo',     category: 'postmetal',  valences: [2, 4],           mainValence: '+2, +4',      tier: 2, hint: 'Metal pesado del Grupo 14 (del latín Plumbum), valencias +2 y +4.' },

  // Grupo 15 — Nitrogenoideos
  { z: 7,  symbol: 'N',  name: 'Nitrógeno',  group: 15, period: 2, family: 'Nitrogenoideo',   category: 'nonmetal',   valences: [-3, 1, 2, 3, 4, 5], mainValence: '-3, +3, +5', tier: 1, hint: 'Gas mayoritario del aire (78%), Grupo 15, periodo 2.' },
  { z: 15, symbol: 'P',  name: 'Fósforo',    group: 15, period: 3, family: 'Nitrogenoideo',   category: 'nonmetal',   valences: [-3, 3, 5],       mainValence: '-3, +3, +5',  tier: 1, hint: 'No metal del Grupo 15 (del griego Phosphoros — ¡no es F!).' },
  { z: 33, symbol: 'As', name: 'Arsénico',   group: 15, period: 4, family: 'Nitrogenoideo',   category: 'metalloid',  valences: [-3, 3, 5],       mainValence: '-3, +3, +5',  tier: 2, hint: 'Semimetal del Grupo 15, periodo 4.' },
  { z: 51, symbol: 'Sb', name: 'Antimonio',  group: 15, period: 5, family: 'Nitrogenoideo',   category: 'metalloid',  valences: [-3, 3, 5],       mainValence: '-3, +3, +5',  tier: 2, hint: 'Semimetal del Grupo 15 (del latín Stibium).' },

  // Grupo 16 — Anfígenos / Calcógenos
  { z: 8,  symbol: 'O',  name: 'Oxígeno',    group: 16, period: 2, family: 'Anfígeno',        category: 'nonmetal',   valences: [-2],             mainValence: '-2',          tier: 1, hint: 'Anfígeno del periodo 2. Actúa con -2 en los óxidos.' },
  { z: 16, symbol: 'S',  name: 'Azufre',     group: 16, period: 3, family: 'Anfígeno',        category: 'nonmetal',   valences: [-2, 2, 4, 6],    mainValence: '-2, +2, +4, +6', tier: 1, hint: 'No metal amarillo del Grupo 16 (del latín Sulfur).' },
  { z: 34, symbol: 'Se', name: 'Selenio',    group: 16, period: 4, family: 'Anfígeno',        category: 'nonmetal',   valences: [-2, 2, 4, 6],    mainValence: '-2, +4, +6',  tier: 2, hint: 'Anfígeno del periodo 4.' },
  { z: 52, symbol: 'Te', name: 'Telurio',    group: 16, period: 5, family: 'Anfígeno',        category: 'metalloid',  valences: [-2, 2, 4, 6],    mainValence: '-2, +4, +6',  tier: 2, hint: 'Anfígeno semimetálico del periodo 5.' },

  // Grupo 17 — Halógenos
  { z: 9,  symbol: 'F',  name: 'Flúor',      group: 17, period: 2, family: 'Halógeno',        category: 'halogen',    valences: [-1],             mainValence: '-1',          tier: 1, hint: 'Halógeno más electronegativo. Única valencia: -1.' },
  { z: 17, symbol: 'Cl', name: 'Cloro',      group: 17, period: 3, family: 'Halógeno',        category: 'halogen',    valences: [-1, 1, 3, 5, 7], mainValence: '-1, +1, +3, +5, +7', tier: 1, hint: 'Halógeno del periodo 3 (presente en la sal común).' },
  { z: 35, symbol: 'Br', name: 'Bromo',      group: 17, period: 4, family: 'Halógeno',        category: 'halogen',    valences: [-1, 1, 3, 5, 7], mainValence: '-1, +1, +3, +5, +7', tier: 1, hint: 'Halógeno líquido de color pardo rojizo (periodo 4).' },
  { z: 53, symbol: 'I',  name: 'Yodo',       group: 17, period: 5, family: 'Halógeno',        category: 'halogen',    valences: [-1, 1, 3, 5, 7], mainValence: '-1, +1, +3, +5, +7', tier: 1, hint: 'Halógeno sólido violáceo del periodo 5 (símbolo I).' },

  // Grupo 18 — Gases Nobles
  { z: 2,  symbol: 'He', name: 'Helio',      group: 18, period: 1, family: 'Gas noble',       category: 'noble',      valences: [0],              mainValence: '0',           tier: 1, hint: 'Gas noble más ligero (Z=2), llena globos.' },
  { z: 10, symbol: 'Ne', name: 'Neón',       group: 18, period: 2, family: 'Gas noble',       category: 'noble',      valences: [0],              mainValence: '0',           tier: 1, hint: 'Gas noble del periodo 2 (Z=10), tubos luminosos.' },
  { z: 18, symbol: 'Ar', name: 'Argón',      group: 18, period: 3, family: 'Gas noble',       category: 'noble',      valences: [0],              mainValence: '0',           tier: 1, hint: 'Gas noble del periodo 3 (Z=18).' },
  { z: 36, symbol: 'Kr', name: 'Kriptón',    group: 18, period: 4, family: 'Gas noble',       category: 'noble',      valences: [0],              mainValence: '0',           tier: 2, hint: 'Gas noble del periodo 4 (Z=36).' },
  { z: 54, symbol: 'Xe', name: 'Xenón',      group: 18, period: 5, family: 'Gas noble',       category: 'noble',      valences: [0],              mainValence: '0',           tier: 2, hint: 'Gas noble del periodo 5 (Z=54).' }
];

export const ELEMENTS_BY_SYMBOL = Object.fromEntries(ELEMENTS.map(e => [e.symbol, e]));

export const CATEGORY_COLORS = {
  alkali:     { bg: '#fee2e2', border: '#dc2626', accent: '#ef4444', label: 'Alcalino' },
  alkaline:   { bg: '#ffedd5', border: '#ea580c', accent: '#f97316', label: 'Alcalinotérreo' },
  transition: { bg: '#fef3c7', border: '#d97706', accent: '#f59e0b', label: 'Metal transición' },
  postmetal:  { bg: '#dcfce7', border: '#16a34a', accent: '#22c55e', label: 'Metal p' },
  metalloid:  { bg: '#ccfbf1', border: '#0d9488', accent: '#14b8a6', label: 'Semimetal' },
  nonmetal:   { bg: '#dbeafe', border: '#2563eb', accent: '#3b82f6', label: 'No metal' },
  halogen:    { bg: '#e0e7ff', border: '#4f46e5', accent: '#6366f1', label: 'Halógeno' },
  noble:      { bg: '#f3e8ff', border: '#9333ea', accent: '#a855f7', label: 'Gas noble' }
};

export function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) { const t = y; y = x % y; x = t; }
  return x || 1;
}

export function toRoman(n) {
  const map = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII' };
  return map[Math.abs(n)] || String(n);
}

/**
 * Convierte "Fe2O3" en "Fe<sub>2</sub>O<sub>3</sub>" para renderizado limpio.
 */
export function formatFormulaHtml(formula) {
  return String(formula || '').replace(/(\d+)/g, '<sub>$1</sub>');
}

/**
 * Formatea una carga iónica como "Fe<sup>3+</sup>" o "O<sup>2−</sup>".
 */
export function formatIonHtml(symbol, charge) {
  const abs = Math.abs(charge);
  const sign = charge > 0 ? '+' : '−';
  const sup = abs === 1 ? sign : `${abs}${sign}`;
  return `${symbol}<sup>${sup}</sup>`;
}

/**
 * Prefijos multiplicadores IUPAC (2005).
 */
export const MULTIPLIER_PREFIX = {
  1: 'mono',
  2: 'di',
  3: 'tri',
  4: 'tetra',
  5: 'penta',
  6: 'hexa',
  7: 'hepta'
};

/**
 * Raíz aniónica IUPAC para compuestos binarios (anión a la derecha).
 */
export const ANION_STEMS = {
  O:  'óxido',
  H:  'hidruro',
  F:  'fluoruro',
  Cl: 'cloruro',
  Br: 'bromuro',
  I:  'yoduro',
  S:  'sulfuro',
  Se: 'seleniuro',
  Te: 'telururo',
  N:  'nitruro',
  P:  'fosfuro',
  C:  'carburo'
};

/**
 * Genera fórmula simplificada y nombres IUPAC (composición + Stock) a partir
 * de un catión { symbol, name, charge, multiValence } y un anión { symbol, charge }.
 */
export function buildBinaryCompound(cation, anion) {
  const pos = Math.abs(cation.charge);
  const neg = Math.abs(anion.charge);
  const d = gcd(pos, neg);
  const subCat = neg / d;
  const subAn = pos / d;

  // Caso especial: agua y compuestos hidrógeno + anión no metálico (H2O, HCl, H2S, HBr, HF, HI)
  const isAcidHydrogen = cation.symbol === 'H' && ['F', 'Cl', 'Br', 'I', 'S', 'Se', 'Te', 'O'].includes(anion.symbol);

  const formula = `${cation.symbol}${subCat > 1 ? subCat : ''}${anion.symbol}${subAn > 1 ? subAn : ''}`;
  const rawUnreducedFormula = `${cation.symbol}${neg > 1 ? neg : ''}${anion.symbol}${pos > 1 ? pos : ''}`;
  const needsSimplification = d > 1;

  // Nombre especial muy común
  if (formula === 'H2O') {
    return {
      formula, rawUnreducedFormula, subCat, subAn, needsSimplification, gcdFactor: d,
      prefixName: 'Agua (oxidano / monóxido de dihidrógeno)',
      stockName: 'Agua'
    };
  }

  const anionStem = ANION_STEMS[anion.symbol] || `${anion.symbol}uro`;
  const catLower = cation.name.toLowerCase();

  // Prefijo anión: evitar "monóxido" redundante si es valencia fija y 1:1 cuando no hace falta, pero IUPAC acepta "monóxido" / "óxido"
  const anPrefRaw = subAn === 1
    ? (cation.multiValence ? (anion.symbol === 'O' ? 'mon' : 'mono') : '')
    : (subAn === 4 && anion.symbol === 'O' ? 'tetr' : (subAn === 5 && anion.symbol === 'O' ? 'pent' : MULTIPLIER_PREFIX[subAn]));
  const anWord = `${anPrefRaw}${anionStem}`;
  const anCap = anWord.charAt(0).toUpperCase() + anWord.slice(1);

  const catPref = subCat > 1 ? MULTIPLIER_PREFIX[subCat] : '';
  const prefixName = `${anCap} de ${catPref}${catLower}`;

  // Nomenclatura de Stock (número de oxidación solo si el catión tiene más de una valencia)
  const stockBase = anionStem.charAt(0).toUpperCase() + anionStem.slice(1);
  const stockName = isAcidHydrogen
    ? `${stockBase} de hidrógeno`
    : (cation.multiValence
      ? `${stockBase} de ${catLower}(${toRoman(pos)})`
      : `${stockBase} de ${catLower}`);

  return {
    formula,
    rawUnreducedFormula,
    subCat,
    subAn,
    needsSimplification,
    gcdFactor: d,
    prefixName,
    stockName
  };
}
