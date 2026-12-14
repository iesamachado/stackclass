// ═══════════════════════════════════════════════════════════════════════
//  STACKCLASS — blockly-js-mode.js
//  Modo JavaScript (Código Real) desbloqueable al completar los 50 niveles
//  de PokéCode, CraftCode o BloxCode (y siempre disponible para docentes):
//   1. Compilador seguro JavaScript -> AST (sin eval, sin acceso al DOM)
//      con resaltado línea a línea y mensajes de error en español.
//   2. Guía interactiva de equivalencias "Bloque Scratch/Blockly → JavaScript"
//      adaptada a cada uno de los 3 juegos, con inserción directa de código.
//   3. Editor de código con numeración de líneas, soporte Tab, auto-guardado
//      por nivel y seguimiento independiente de niveles superados en JS.
// ═══════════════════════════════════════════════════════════════════════

import { escapeHtml } from './utils.js';

// ── Mapeo de acciones y sensores JS por juego ───────────────────────────
const GAME_JS_SPECS = {
  pokeblockly: {
    gameName: 'PokéCode',
    goalGoalFn: 'enMeta',
    goalAliases: new Set(['enmeta', 'capturado', 'enpokemon', 'lleguealpokemon', 'meta']),
    actions: {
      avanzar:          'move',
      mover:            'move',
      girarizquierda:   'turnLeft',
      girar_izquierda:  'turnLeft',
      izquierda:        'turnLeft',
      girarderecha:     'turnRight',
      girar_derecha:    'turnRight',
      derecha:          'turnRight'
    },
    sensors: {
      haycaminoadelante:    'path_ahead',
      hay_camino_adelante:  'path_ahead',
      caminoadelante:       'path_ahead',
      haycaminoderecha:     'path_right',
      haycaminoaladerecha:  'path_right',
      hay_camino_derecha:   'path_right',
      haycaminoizquierda:   'path_left',
      haycaminoalaizquierda:'path_left',
      hay_camino_izquierda: 'path_left',
      hayaguaadelante:      'water_ahead',
      hay_agua_adelante:    'water_ahead',
      hayagua:              'water_ahead',
      hayhierbaaltaadelante:'tall_grass_ahead',
      hayhierbaalta:        'tall_grass_ahead',
      hay_hierba_alta:      'tall_grass_ahead',
      hayobstaculoadelante: 'obstacle_ahead',
      hayobstaculo:         'obstacle_ahead',
      hay_obstaculo_adelante:'obstacle_ahead'
    },
    supportsWhileSensor: false,
    supportsVars: false,
    supportsFnParams: false,
    starterCode: (level) => `// 🔴 PokéCode · Nivel ${level.id}: ${level.title} (Modo JavaScript)\n// Escribe aquí tu código JS real. Consulta la guía "Bloques → JS" a la izquierda.\n\navanzar();\n`,
    reference: [
      {
        cat: 'Movimiento',
        items: [
          { block: '👣 avanzar', color: '#2A75BB', js: 'avanzar();', desc: 'Avanza 1 casilla hacia adelante (en JS cada instrucción termina en punto y coma ;).', snippet: 'avanzar();\n' },
          { block: '↺ girar a la izquierda', color: '#2A75BB', js: 'girarIzquierda();', desc: 'Gira 90° a la izquierda. Observa el estilo camelCase de JavaScript.', snippet: 'girarIzquierda();\n' },
          { block: '↻ girar a la derecha', color: '#2A75BB', js: 'girarDerecha();', desc: 'Gira 90° a la derecha.', snippet: 'girarDerecha();\n' }
        ]
      },
      {
        cat: 'Bucles (Control)',
        items: [
          { block: '🔁 repetir 4 veces', color: '#2E9E45', js: 'for (let i = 0; i < 4; i++) {\n  // pasos\n}', desc: 'El bucle for repite el bloque entre llaves { } cambiando i de 0 hasta 3 (4 vueltas).', snippet: 'for (let i = 0; i < 4; i++) {\n  avanzar();\n}\n' },
          { block: '🎯 mientras NO llegue al Pokémon', color: '#2E9E45', js: 'while (!enMeta()) {\n  // pasos\n}', desc: 'El operador ! significa NO. Repite mientras aún no hayas capturado al Pokémon.', snippet: 'while (!enMeta()) {\n  avanzar();\n}\n' }
        ]
      },
      {
        cat: 'Condicionales y Sensores',
        items: [
          { block: '❓ si [sensor] hacer', color: '#E67E22', js: 'if (hayCaminoAdelante()) {\n  avanzar();\n}', desc: 'Ejecuta el código entre llaves solo si el sensor devuelve true (verdadero).', snippet: 'if (hayCaminoAdelante()) {\n  avanzar();\n}\n' },
          { block: '🔀 si [sensor] / si no', color: '#E67E22', js: 'if (hayCaminoAdelante()) {\n  avanzar();\n} else {\n  girarDerecha();\n}', desc: 'La rama else se ejecuta cuando la condición del if es falsa.', snippet: 'if (hayCaminoAdelante()) {\n  avanzar();\n} else {\n  girarDerecha();\n}\n' },
          { block: '📡 Sensores PokéCode', color: '#0284C7', js: 'hayCaminoAdelante()\nhayCaminoDerecha()\nhayCaminoIzquierda()\nhayAguaAdelante()\nhayHierbaAlta()\nhayObstaculoAdelante()', desc: 'Funciones sensor que devuelven true o false según lo que rodea al entrenador.', snippet: 'hayCaminoAdelante()' }
        ]
      },
      {
        cat: 'Funciones (Rutinas)',
        items: [
          { block: '⚡ Definir rutina esquivar', color: '#8E44AD', js: 'function esquivar() {\n  girarIzquierda();\n  avanzar();\n}', desc: 'Declara una función reutilizable con la palabra clave function.', snippet: 'function esquivar() {\n  girarIzquierda();\n  avanzar();\n}\n' },
          { block: '▶ ejecutar rutina esquivar', color: '#8E44AD', js: 'esquivar();', desc: 'Invoca tu función escribiendo su nombre seguido de paréntesis ().', snippet: 'esquivar();\n' }
        ]
      }
    ]
  },

  craftblockly: {
    gameName: 'CraftCode',
    goalGoalFn: 'enPortal',
    goalAliases: new Set(['enportal', 'enmeta', 'portal', 'meta', 'cruceportal']),
    actions: {
      avanzar:          'move',
      mover:            'move',
      girarizquierda:   'turnLeft',
      girar_izquierda:  'turnLeft',
      girarderecha:     'turnRight',
      girar_derecha:    'turnRight',
      picar:            'mine',
      picarbloque:      'mine',
      picar_bloque:     'mine',
      minar:            'mine',
      ponerpuente:      'bridge',
      poner_puente:     'bridge',
      puente:           'bridge'
    },
    sensors: {
      haycaminoadelante:      'path_ahead',
      hay_camino_adelante:    'path_ahead',
      haycaminoderecha:       'path_right',
      haycaminoaladerecha:    'path_right',
      hay_camino_derecha:     'path_right',
      haycaminoizquierda:     'path_left',
      haycaminoalaizquierda:  'path_left',
      hay_camino_izquierda:   'path_left',
      haybloqueminable:       'breakable_ahead',
      haybloqueminableadelante:'breakable_ahead',
      hay_bloque_minable:     'breakable_ahead',
      hayrocaadelante:        'breakable_ahead',
      haylavaadelante:        'lava_ahead',
      hay_lava_adelante:      'lava_ahead',
      haylava:                'lava_ahead',
      hayaguaadelante:        'water_ahead',
      hay_agua_adelante:      'water_ahead',
      hayagua:                'water_ahead',
      hayredstoneadelante:    'redstone_ahead',
      hay_redstone_adelante:  'redstone_ahead',
      hayredstone:            'redstone_ahead',
      hayobstaculoadelante:   'obstacle_ahead',
      hayobstaculo:           'obstacle_ahead',
      hay_obstaculo_adelante: 'obstacle_ahead'
    },
    supportsWhileSensor: true,
    supportsVars: false,
    supportsFnParams: false,
    starterCode: (level) => `// ⛏️ CraftCode · Nivel ${level.id}: ${level.title} (Modo JavaScript)\n// Programa tu expedición Minecraft en JS real. Revisa las equivalencias a la izquierda.\n\nwhile (!enPortal()) {\n  avanzar();\n}\n`,
    reference: [
      {
        cat: 'Movimiento y Acciones Minecraft',
        items: [
          { block: '👣 avanzar', color: '#0284C7', js: 'avanzar();', desc: 'Avanza 1 bloque hacia adelante.', snippet: 'avanzar();\n' },
          { block: '↺ girar izquierda / ↻ derecha', color: '#0284C7', js: 'girarIzquierda();\ngirarDerecha();', desc: 'Gira 90° a izquierda o derecha.', snippet: 'girarDerecha();\n' },
          { block: '⛏️ picar bloque', color: '#D97706', js: 'picar();', desc: 'Rompe un bloque minable (madera/piedra) justo delante.', snippet: 'picar();\n' },
          { block: '🧱 poner puente', color: '#D97706', js: 'ponerPuente();', desc: 'Coloca un puente de tablones sobre la lava que hay delante.', snippet: 'ponerPuente();\n' }
        ]
      },
      {
        cat: 'Bucles (Control)',
        items: [
          { block: '🔁 repetir 4 veces', color: '#15803D', js: 'for (let i = 0; i < 4; i++) {\n  picar();\n  avanzar();\n}', desc: 'Bucle for estándar en JS para repetir N veces.', snippet: 'for (let i = 0; i < 4; i++) {\n  picar();\n  avanzar();\n}\n' },
          { block: '🌀 mientras NO cruce el Portal', color: '#15803D', js: 'while (!enPortal()) {\n  // pasos\n}', desc: 'Repite hasta recoger todos los diamantes y entrar al Portal.', snippet: 'while (!enPortal()) {\n  avanzar();\n}\n' },
          { block: '🔄 mientras [sensor]', color: '#15803D', js: 'while (hayBloqueMinable()) {\n  picar();\n  avanzar();\n}', desc: 'Bucle while que continúa mientras el sensor sea verdadero.', snippet: 'while (hayBloqueMinable()) {\n  picar();\n  avanzar();\n}\n' }
        ]
      },
      {
        cat: 'Condicionales y Sensores',
        items: [
          { block: '❓ si / 🔀 si-no', color: '#DC2626', js: 'if (hayLavaAdelante()) {\n  ponerPuente();\n} else if (hayBloqueMinable()) {\n  picar();\n} else {\n  avanzar();\n}', desc: 'Encadena decisiones con if, else if y else.', snippet: 'if (hayLavaAdelante()) {\n  ponerPuente();\n}\n' },
          { block: '📡 Sensores CraftCode', color: '#0284C7', js: 'hayCaminoAdelante()\nhayCaminoDerecha()\nhayCaminoIzquierda()\nhayBloqueMinable()\nhayLavaAdelante()\nhayAguaAdelante()\nhayRedstoneAdelante()\nhayObstaculoAdelante()', desc: 'Sensores del terreno que devuelven true o false.', snippet: 'hayBloqueMinable()' }
        ]
      },
      {
        cat: 'Funciones (Rutinas)',
        items: [
          { block: '⚡ Definir rutina maniobra_A', color: '#7E22CE', js: 'function maniobra_A() {\n  girarIzquierda();\n  avanzar();\n}', desc: 'Define funciones reutilizables con function nombre() { ... }.', snippet: 'function maniobra_A() {\n  girarIzquierda();\n  avanzar();\n}\n' },
          { block: '▶ ejecutar rutina', color: '#7E22CE', js: 'maniobra_A();', desc: 'Ejecuta todos los pasos de tu función.', snippet: 'maniobra_A();\n' }
        ]
      }
    ]
  },

  robloxblockly: {
    gameName: 'BloxCode',
    goalGoalFn: 'enMeta',
    goalAliases: new Set(['enmeta', 'meta', 'enportal', 'completado']),
    actions: {
      avanzar:          'move',
      mover:            'move',
      girarizquierda:   'turnLeft',
      girar_izquierda:  'turnLeft',
      girarderecha:     'turnRight',
      girar_derecha:    'turnRight',
      saltar:           'jump',
      crearplataforma:  'placePad',
      crear_plataforma: 'placePad',
      ponerplataforma:  'placePad',
      plataforma:       'placePad',
      hackear:          'activate',
      abrir:            'activate',
      activar:          'activate',
      hackearabrir:     'activate'
    },
    sensors: {
      haycaminoadelante:      'path_ahead',
      hay_camino_adelante:    'path_ahead',
      haycaminoderecha:       'path_right',
      haycaminoaladerecha:    'path_right',
      hay_camino_derecha:     'path_right',
      haycaminoizquierda:     'path_left',
      haycaminoalaizquierda:  'path_left',
      hay_camino_izquierda:   'path_left',
      hayvacioadelante:       'void_ahead',
      hay_vacio_adelante:     'void_ahead',
      hayvacio:               'void_ahead',
      haylasersaltable:       'laser_low_ahead',
      haylaserbajo:           'laser_low_ahead',
      hay_laser_saltable:     'laser_low_ahead',
      haylasersaltableadelante:'laser_low_ahead',
      puedosaltar:            'can_jump',
      puedosaltaradelante:    'can_jump',
      puedo_saltar:           'can_jump',
      haypuertacerrada:       'door_ahead',
      haypuertaadelante:      'door_ahead',
      hay_puerta_cerrada:     'door_ahead',
      haypuertacerradaadelante:'door_ahead',
      haybarreralaser:        'barrier_ahead',
      hay_barrera_laser:      'barrier_ahead',
      haymuroadelante:        'wall_ahead',
      haymuro:                'wall_ahead',
      hay_muro_adelante:      'wall_ahead',
      estoyenterminal:        'on_terminal',
      estoy_en_terminal:      'on_terminal',
      hayterminaladelante:    'terminal_ahead',
      hay_terminal_adelante:  'terminal_ahead',
      hayterminal:            'terminal_ahead',
      haybalizacyan:          'beacon_ahead',
      haybalizacyanadelante:  'beacon_ahead',
      hay_baliza_cyan:        'beacon_ahead',
      haybalizamagenta:       'magenta_ahead',
      haybalizamagentaadelante:'magenta_ahead',
      hay_baliza_magenta:     'magenta_ahead',
      tengollave:             'has_key',
      tengotarjetallave:      'has_key',
      tengo_llave:            'has_key'
    },
    supportsWhileSensor: true,
    supportsVars: true,
    supportsFnParams: true,
    starterCode: (level) => `// 🟦 BloxCode · Nivel ${level.id}: ${level.title} (Modo JavaScript PRO)\n// Usa JavaScript real con variables, lógica (&&, ||, !) y funciones con parámetro n.\n\nwhile (!enMeta()) {\n  avanzar();\n}\n`,
    reference: [
      {
        cat: 'Parkour y Acciones Roblox',
        items: [
          { block: '👣 avanzar / ↺ girar / ↻ girar', color: '#2563EB', js: 'avanzar();\ngirarIzquierda();\ngirarDerecha();', desc: 'Movimiento básico del avatar Roblox.', snippet: 'avanzar();\n' },
          { block: '🦘 saltar (2 casillas)', color: '#2563EB', js: 'saltar();', desc: 'Salta por encima de 1 casilla de láser bajo rojo o vacío.', snippet: 'saltar();\n' },
          { block: '🟦 crear plataforma', color: '#F59E0B', js: 'crearPlataforma();', desc: 'Construye una plataforma energética sobre el vacío delante.', snippet: 'crearPlataforma();\n' },
          { block: '⚡ hackear / abrir', color: '#F59E0B', js: 'hackear();  // o abrir();', desc: 'Hackea un Terminal (alterna láseres) o abre una puerta cerrada con llave.', snippet: 'hackear();\n' }
        ]
      },
      {
        cat: 'Bucles y Control',
        items: [
          { block: '🔁 repetir (N) veces', color: '#D97706', js: 'for (let i = 0; i < contador; i++) {\n  avanzar();\n}', desc: 'Bucle for que acepta números, variables (contador) o el parámetro n.', snippet: 'for (let i = 0; i < 4; i++) {\n  avanzar();\n}\n' },
          { block: '🌀 mientras NO llegue a la Meta', color: '#D97706', js: 'while (!enMeta()) {\n  // pasos\n}', desc: 'Repite hasta recoger todos los Robux y alcanzar la Meta.', snippet: 'while (!enMeta()) {\n  avanzar();\n}\n' },
          { block: '🔄 mientras <condición>', color: '#D97706', js: 'while (robuxRestantes() > 0) {\n  // pasos\n}', desc: 'Repite mientras cualquier condición booleana o comparación sea true.', snippet: 'while (contador <= 3) {\n  saltar();\n  contador++;\n}\n' }
        ]
      },
      {
        cat: 'Sensores y Lógica (&&, ||, !)',
        items: [
          { block: '❓ si / 🔀 si-no + Y / O / NO', color: '#10B981', js: 'if (hayPuertaCerrada() && tengoLlave()) {\n  abrir();\n} else if (hayLaserSaltable() || !hayCaminoAdelante()) {\n  saltar();\n}', desc: 'En JS: && es Y, || es O, y ! es NO.', snippet: 'if (hayPuertaCerrada() && tengoLlave()) {\n  abrir();\n}\n' },
          { block: '📡 Sensores BloxCode', color: '#06B6D4', js: 'hayCaminoAdelante(), hayCaminoDerecha(), hayCaminoIzquierda()\nhayVacioAdelante(), hayLaserSaltable(), puedoSaltar()\nhayPuertaCerrada(), hayBarreraLaser(), hayMuroAdelante()\nhayTerminalAdelante(), estoyEnTerminal(), tengoLlave()\nhayBalizaCyan(), hayBalizaMagenta()', desc: 'Todos los sensores disponibles como funciones booleanas.', snippet: 'hayLaserSaltable()' }
        ]
      },
      {
        cat: 'Variables y Operadores',
        items: [
          { block: '📦 fijar contador a 1', color: '#EA580C', js: 'let contador = 1;\nlet pasos = 2;', desc: 'Crea o asigna valores a las variables contador y pasos.', snippet: 'let contador = 1;\n' },
          { block: '📦 cambiar contador en +1 / -1', color: '#EA580C', js: 'contador++;   // suma 1\ncontador--;   // resta 1\ncontador += 2;', desc: 'Incrementa o decrementa una variable en JavaScript.', snippet: 'contador++;\n' },
          { block: '📊 robux restantes / llaves', color: '#EA580C', js: 'robuxRestantes()\nllaves()', desc: 'Consulta cuántos Robux faltan o cuántas tarjetas llave llevas.', snippet: 'robuxRestantes() > 0' }
        ]
      },
      {
        cat: 'Funciones con Parámetro y Recursión',
        items: [
          { block: '🧩 Definir rutina_A (parámetro n)', color: '#DB2777', js: 'function rutina_A(n) {\n  if (n > 0) {\n    avanzar();\n    rutina_A(n - 1);\n  }\n}', desc: 'Función con parámetro n; ¡puede llamarse a sí misma (recursión)!', snippet: 'function rutina_A(n) {\n  for (let i = 0; i < n; i++) {\n    avanzar();\n  }\n  girarDerecha();\n}\n' },
          { block: '▶ llamar rutina_A con n = 5', color: '#DB2777', js: 'rutina_A(5);', desc: 'Llama a tu función pasándole un número, variable o expresión.', snippet: 'rutina_A(5);\n' }
        ]
      }
    ]
  }
};

export function getJsSpec(gameId) {
  return GAME_JS_SPECS[gameId] || GAME_JS_SPECS.pokeblockly;
}

// ── Medallas de Maestría en Modo JavaScript (3 por juego = 9 en total) ──
export const JS_MODE_BADGES = {
  pokeblockly: [
    { id: 'pokeblockly_js_inicio',  name: 'Entrenador JS',       icon: '💻', xp: 100, requiredJsCount: 1,  desc: 'Supera tu primer nivel de PokéCode escribiendo código JavaScript real (sin bloques).' },
    { id: 'pokeblockly_js_mitad',   name: 'Desarrollador Kanto', icon: '⌨️', xp: 250, requiredJsCount: 25, desc: 'Supera 25 niveles de PokéCode en Modo JavaScript.' },
    { id: 'pokeblockly_js_maestro', name: 'Maestro PokéCode JS', icon: '⚡', xp: 600, requiredJsCount: 50, desc: 'Completa los 50 niveles de PokéCode programando en JavaScript real.' }
  ],
  craftblockly: [
    { id: 'craftblockly_js_inicio',  name: 'Script de Redstone',   icon: '💻', xp: 120, requiredJsCount: 1,  desc: 'Supera tu primer nivel de CraftCode escribiendo código JavaScript real (sin bloques).' },
    { id: 'craftblockly_js_mitad',   name: 'Arquitecto Voxel JS',  icon: '⌨️', xp: 300, requiredJsCount: 25, desc: 'Supera 25 niveles de CraftCode en Modo JavaScript.' },
    { id: 'craftblockly_js_maestro', name: 'Leyenda CraftCode JS', icon: '🔥', xp: 700, requiredJsCount: 50, desc: 'Completa los 50 niveles de CraftCode programando en JavaScript real.' }
  ],
  robloxblockly: [
    { id: 'robloxblockly_js_inicio',  name: 'Scripter Novato JS',  icon: '💻', xp: 150, requiredJsCount: 1,  desc: 'Supera tu primer nivel experto de BloxCode en JavaScript real (sin bloques).' },
    { id: 'robloxblockly_js_mitad',   name: 'Ingeniero Studio JS', icon: '⌨️', xp: 350, requiredJsCount: 25, desc: 'Supera 25 niveles expertos de BloxCode en Modo JavaScript.' },
    { id: 'robloxblockly_js_maestro', name: 'Gran Maestro JS',     icon: '💎', xp: 850, requiredJsCount: 50, desc: 'Completa los 50 niveles expertos de BloxCode programando en JavaScript real.' }
  ]
};

export function getJsBadgesForGame(gameId) {
  return JS_MODE_BADGES[gameId] || [];
}

export function getUnlockedJsBadges(gameId, jsCompletedLevels = {}) {
  const count = Object.keys(jsCompletedLevels || {}).length;
  return getJsBadgesForGame(gameId).filter(b => count >= b.requiredJsCount);
}

// ── Normalizador de identificadores (ignora tildes y mayúsculas) ────────
function normId(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// ═══════════════════════════════════════════════════════════════════════
//  TOKENIZADOR JAVASCRIPT
// ═══════════════════════════════════════════════════════════════════════
function tokenizeJS(src) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const n = src.length;

  const isIdentStart = ch => /[A-Za-z_$\u00C0-\u024F]/.test(ch);
  const isIdentPart  = ch => /[A-Za-z0-9_$\u00C0-\u024F]/.test(ch);
  const isDigit      = ch => /[0-9]/.test(ch);

  const KEYWORDS = new Set(['let', 'var', 'const', 'for', 'while', 'if', 'else', 'function', 'true', 'false']);

  while (i < n) {
    const ch = src[i];

    // Espacios y saltos de línea
    if (ch === '\n') { line++; i++; continue; }
    if (/\s/.test(ch)) { i++; continue; }

    // Comentario de línea //
    if (ch === '/' && src[i + 1] === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }

    // Comentario de bloque /* ... */
    if (ch === '/' && src[i + 1] === '*') {
      const startLine = line;
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') line++;
        i++;
      }
      if (i >= n) throw new Error(`Error en la línea ${startLine}: Comentario /* sin cerrar con */.`);
      i += 2;
      continue;
    }

    // Números enteros
    if (isDigit(ch)) {
      let numStr = '';
      while (i < n && isDigit(src[i])) numStr += src[i++];
      tokens.push({ type: 'number', value: parseInt(numStr, 10), line });
      continue;
    }

    // Identificadores y palabras clave
    if (isIdentStart(ch)) {
      let id = '';
      while (i < n && isIdentPart(src[i])) id += src[i++];
      tokens.push({ type: KEYWORDS.has(id) ? 'kw' : 'ident', value: id, line });
      continue;
    }

    // Operadores de 3 y 2 caracteres
    const three = src.slice(i, i + 3);
    if (three === '===' || three === '!==') {
      tokens.push({ type: 'op', value: three, line });
      i += 3;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '>=', '<=', '&&', '||', '++', '--', '+=', '-='].includes(two)) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }

    // Símbolos de 1 carácter
    if ('(){};,+-*<>!=!'.includes(ch)) {
      const type = '(){};,'.includes(ch) ? 'punc' : 'op';
      tokens.push({ type, value: ch, line });
      i++;
      continue;
    }

    throw new Error(`Error en la línea ${line}: Carácter inesperado "${ch}".`);
  }

  tokens.push({ type: 'eof', value: '', line });
  return tokens;
}

// ═══════════════════════════════════════════════════════════════════════
//  COMPILADOR SEGURO JAVASCRIPT -> AST DEL SIMULADOR
// ═══════════════════════════════════════════════════════════════════════
export function compileJsToAST(code, gameId) {
  const spec = getJsSpec(gameId);
  const tokens = tokenizeJS(code || '');
  let pos = 0;

  const peek = (offset = 0) => tokens[Math.min(pos + offset, tokens.length - 1)];
  const next = () => tokens[pos++];
  const match = (type, value = null) => {
    const t = peek();
    if (t.type === type && (value === null || t.value === value)) {
      pos++;
      return t;
    }
    return null;
  };
  const expect = (type, value, msg) => {
    const t = match(type, value);
    if (!t) {
      const got = peek();
      throw new Error(`Error en la línea ${got.line}: ${msg || `Se esperaba "${value}"`}.`);
    }
    return t;
  };

  // Pre-escanear nombres de funciones declaradas para dar mensajes de error útiles
  const declaredFunctions = new Set();
  for (let k = 0; k < tokens.length - 1; k++) {
    if (tokens[k].type === 'kw' && tokens[k].value === 'function' && tokens[k + 1].type === 'ident') {
      declaredFunctions.add(tokens[k + 1].value);
    }
  }

  const functions = {};
  let currentFnParamName = null;

  function makeLineId(line) {
    return `js-line-${line}`;
  }

  function parseProgram() {
    const main = [];
    while (peek().type !== 'eof') {
      if (peek().type === 'kw' && peek().value === 'function') {
        parseFunctionDecl();
      } else {
        const stmt = parseStatement();
        if (stmt) main.push(stmt);
      }
    }
    return { main, functions };
  }

  function parseFunctionDecl() {
    const fnTok = expect('kw', 'function', 'Se esperaba "function"');
    const nameTok = expect('ident', null, 'Falta el nombre de la función después de "function"');
    expect('punc', '(', `Falta "(" después de function ${nameTok.value}`);
    let paramName = null;
    if (peek().type === 'ident') {
      paramName = next().value;
      if (!spec.supportsFnParams) {
        throw new Error(`Error en la línea ${fnTok.line}: En ${spec.gameName} las funciones no usan parámetros (escribe "function ${nameTok.value}()").`);
      }
    }
    expect('punc', ')', `Falta ")" en la declaración de function ${nameTok.value}`);
    const prevParam = currentFnParamName;
    currentFnParamName = paramName;
    const body = parseBlock();
    currentFnParamName = prevParam;
    functions[nameTok.value] = body;
  }

  function parseBlock() {
    const open = expect('punc', '{', 'Se esperaba "{" para abrir el bloque de código');
    const stmts = [];
    while (peek().type !== 'eof' && !(peek().type === 'punc' && peek().value === '}')) {
      if (peek().type === 'kw' && peek().value === 'function') {
        parseFunctionDecl();
      } else {
        const st = parseStatement();
        if (st) stmts.push(st);
      }
    }
    if (!match('punc', '}')) {
      throw new Error(`Error en la línea ${open.line}: Falta cerrar la llave "}" del bloque abierto aquí.`);
    }
    return stmts;
  }

  function parseStatement() {
    const t = peek();
    if (t.type === 'punc' && t.value === ';') { next(); return null; }

    if (t.type === 'kw') {
      if (t.value === 'for')   return parseFor();
      if (t.value === 'while') return parseWhile();
      if (t.value === 'if')    return parseIf();
      if (t.value === 'let' || t.value === 'var' || t.value === 'const') return parseVarDecl();
      throw new Error(`Error en la línea ${t.line}: Palabra clave "${t.value}" inesperada aquí.`);
    }

    if (t.type === 'ident') {
      // Llamada a función: nombre(...)
      if (peek(1).type === 'punc' && peek(1).value === '(') {
        const call = parseCallStatement();
        match('punc', ';');
        return call;
      }
      // Asignación o incremento de variable: contador = ..., contador++, contador += ...
      if (peek(1).type === 'op' && ['=', '+=', '-=', '++', '--'].includes(peek(1).value)) {
        const stmt = parseVarAssign();
        match('punc', ';');
        return stmt;
      }
      throw new Error(`Error en la línea ${t.line}: "${t.value}" debe llevar paréntesis si es un comando (ej. ${t.value}();) o una asignación.`);
    }

    throw new Error(`Error en la línea ${t.line}: Instrucción no reconocida cerca de "${t.value}".`);
  }

  function validateVarName(name, line) {
    if (!spec.supportsVars) {
      throw new Error(`Error en la línea ${line}: Las variables como "${name}" solo están disponibles en BloxCode.`);
    }
    const clean = normId(name);
    if (clean === 'contador' || clean === 'pasos') return clean;
    throw new Error(`Error en la línea ${line}: Variable "${name}" no soportada. Usa "contador" o "pasos".`);
  }

  function parseVarDecl() {
    next(); // let / var / const
    const nameTok = expect('ident', null, 'Se esperaba el nombre de la variable (contador o pasos)');
    const varName = validateVarName(nameTok.value, nameTok.line);
    expect('op', '=', `Falta "=" para dar un valor inicial a ${varName}`);
    const val = parseNumExpr();
    match('punc', ';');
    return { type: 'setVar', name: varName, val, blockId: makeLineId(nameTok.line) };
  }

  function parseVarAssign() {
    const nameTok = next();
    const varName = validateVarName(nameTok.value, nameTok.line);
    const opTok = next();
    const blockId = makeLineId(nameTok.line);

    if (opTok.value === '++') return { type: 'changeVar', name: varName, delta: { type: 'number', value: 1 }, blockId };
    if (opTok.value === '--') return { type: 'changeVar', name: varName, delta: { type: 'number', value: -1 }, blockId };
    if (opTok.value === '+=') return { type: 'changeVar', name: varName, delta: parseNumExpr(), blockId };
    if (opTok.value === '-=') {
      const rhs = parseNumExpr();
      const neg = rhs.type === 'number'
        ? { type: 'number', value: -rhs.value }
        : { type: 'mathOp', op: '-', a: { type: 'number', value: 0 }, b: rhs };
      return { type: 'changeVar', name: varName, delta: neg, blockId };
    }
    if (opTok.value === '=') {
      const val = parseNumExpr();
      return { type: 'setVar', name: varName, val, blockId };
    }
    throw new Error(`Error en la línea ${opTok.line}: Operador "${opTok.value}" no válido.`);
  }

  function parseCallStatement() {
    const idTok = next();
    const rawName = idTok.value;
    const lower = normId(rawName);
    const blockId = makeLineId(idTok.line);

    expect('punc', '(', `Falta "(" después de ${rawName}`);

    // 1. Comprobar si es una acción nativa del juego
    if (spec.actions[lower]) {
      if (peek().type !== 'punc' || peek().value !== ')') {
        throw new Error(`Error en la línea ${idTok.line}: El comando ${rawName}() no lleva argumentos dentro de los paréntesis.`);
      }
      expect('punc', ')', `Falta ")" en ${rawName}()`);
      return { type: spec.actions[lower], blockId };
    }

    // 2. Comprobar si es una llamada a función definida por el alumno
    if (declaredFunctions.has(rawName)) {
      let arg = { type: 'number', value: 1 };
      if (peek().type !== 'punc' || peek().value !== ')') {
        if (!spec.supportsFnParams) {
          throw new Error(`Error en la línea ${idTok.line}: En ${spec.gameName}, ${rawName}() no acepta parámetros.`);
        }
        arg = parseNumExpr();
      }
      expect('punc', ')', `Falta ")" al llamar a ${rawName}()`);
      return spec.supportsFnParams
        ? { type: 'callFn', name: rawName, arg, blockId }
        : { type: 'callFn', name: rawName, blockId };
    }

    const validCmds = Object.keys(spec.actions).slice(0, 6).join('(), ') + '()';
    throw new Error(`Error en la línea ${idTok.line}: Comando desconocido "${rawName}()". Comandos válidos: ${validCmds} o una función definida con function.`);
  }

  // Parsea: for (let i = 0; i < N; i++) { ... }  o  for (let i = 1; i <= N; i++) { ... }
  function parseFor() {
    const forTok = expect('kw', 'for', 'Se esperaba "for"');
    const blockId = makeLineId(forTok.line);
    expect('punc', '(', 'Falta "(" después de for. Ejemplo: for (let i = 0; i < 4; i++) { ... }');

    // Init: let i = 0 (o i = 0)
    if (peek().type === 'kw' && (peek().value === 'let' || peek().value === 'var')) next();
    const loopVarTok = expect('ident', null, 'Falta la variable del bucle for (ej. let i = 0)');
    expect('op', '=', 'Falta "=" en el inicio del bucle for (ej. let i = 0)');
    const startExpr = parseNumExpr();
    expect('punc', ';', 'Falta ";" después del inicio del bucle for (ej. for (let i = 0; i < 4; i++))');

    // Cond: i < N  o  i <= N  o  i > 0
    const condVarTok = expect('ident', null, `Falta la condición del bucle for (ej. ${loopVarTok.value} < 4)`);
    if (condVarTok.value !== loopVarTok.value) {
      throw new Error(`Error en la línea ${condVarTok.line}: La condición del for debe usar la misma variable "${loopVarTok.value}".`);
    }
    const cmpTok = expect('op', null, 'Se esperaba "<" o "<=" en la condición del bucle for');
    if (!['<', '<=', '>', '>='].includes(cmpTok.value)) {
      throw new Error(`Error en la línea ${cmpTok.line}: Usa "<" o "<=" en el bucle for (ej. i < 4).`);
    }
    const endExpr = parseNumExpr();
    expect('punc', ';', 'Falta ";" después de la condición del bucle for');

    // Step: i++ / i-- / i += 1 / i = i + 1
    const stepVarTok = expect('ident', null, `Falta el incremento del bucle for (ej. ${loopVarTok.value}++)`);
    if (stepVarTok.value !== loopVarTok.value) {
      throw new Error(`Error en la línea ${stepVarTok.line}: El incremento del for debe usar "${loopVarTok.value}++".`);
    }
    const stepOp = next();
    let dir = 1;
    if (stepOp.type === 'op' && stepOp.value === '++') {
      dir = 1;
    } else if (stepOp.type === 'op' && stepOp.value === '--') {
      dir = -1;
    } else if (stepOp.type === 'op' && (stepOp.value === '+=' || stepOp.value === '-=')) {
      const stNum = parseNumExpr();
      if (stNum.type !== 'number' || stNum.value !== 1) {
        throw new Error(`Error en la línea ${stepOp.line}: En el bucle for usa paso de 1 (${loopVarTok.value}++).`);
      }
      dir = stepOp.value === '+=' ? 1 : -1;
    } else {
      throw new Error(`Error en la línea ${stepOp.line}: Usa "${loopVarTok.value}++" para incrementar el bucle for.`);
    }

    expect('punc', ')', 'Falta ")" al cerrar la cabecera del bucle for');
    const body = parseBlock();

    // Calcular expresión de repeticiones
    let timesExpr;
    if (dir === 1 && (cmpTok.value === '<' || cmpTok.value === '<=')) {
      const startVal = startExpr.type === 'number' ? startExpr.value : null;
      if (startVal === 0 && cmpTok.value === '<') {
        timesExpr = endExpr;
      } else if (startVal === 1 && cmpTok.value === '<=') {
        timesExpr = endExpr;
      } else if (startVal !== null && endExpr.type === 'number') {
        const count = cmpTok.value === '<' ? (endExpr.value - startVal) : (endExpr.value - startVal + 1);
        timesExpr = { type: 'number', value: Math.max(0, count) };
      } else {
        const diff = { type: 'mathOp', op: '-', a: endExpr, b: startExpr };
        timesExpr = cmpTok.value === '<='
          ? { type: 'mathOp', op: '+', a: diff, b: { type: 'number', value: 1 } }
          : diff;
      }
    } else if (dir === -1 && (cmpTok.value === '>' || cmpTok.value === '>=')) {
      if (endExpr.type === 'number' && endExpr.value === 0 && cmpTok.value === '>') {
        timesExpr = startExpr;
      } else if (startExpr.type === 'number' && endExpr.type === 'number') {
        const count = cmpTok.value === '>' ? (startExpr.value - endExpr.value) : (startExpr.value - endExpr.value + 1);
        timesExpr = { type: 'number', value: Math.max(0, count) };
      } else {
        timesExpr = { type: 'mathOp', op: '-', a: startExpr, b: endExpr };
      }
    } else {
      throw new Error(`Error en la línea ${forTok.line}: La dirección del bucle for no coincide con la condición (usa "for (let i = 0; i < N; i++)").`);
    }

    if (spec.supportsVars) {
      return { type: 'repeat', times: timesExpr, body, blockId };
    }
    if (timesExpr.type !== 'number') {
      throw new Error(`Error en la línea ${forTok.line}: En ${spec.gameName} el límite del bucle for debe ser un número entero (ej. i < 4).`);
    }
    return { type: 'repeat', times: Math.max(0, Math.min(100, timesExpr.value)), body, blockId };
  }

  function parseWhile() {
    const wTok = expect('kw', 'while', 'Se esperaba "while"');
    const blockId = makeLineId(wTok.line);
    expect('punc', '(', 'Falta "(" después de while');
    const cond = parseBoolExpr();
    expect('punc', ')', 'Falta ")" después de la condición de while');
    const body = parseBlock();

    // Caso especial: while (!enMeta()) / while (!enPortal())
    if (cond.type === 'logicNot' && cond.a?.type === 'goalCheck') {
      return { type: 'whileNotGoal', body, blockId };
    }

    if (spec.supportsVars) {
      return { type: 'whileCond', cond: lowerGoalChecks(cond, wTok.line), body, blockId };
    }

    if (spec.supportsWhileSensor && cond.type === 'sensor') {
      return { type: 'whileSensor', sensor: cond.sensor, body, blockId };
    }

    throw new Error(
      spec.supportsWhileSensor
        ? `Error en la línea ${wTok.line}: En ${spec.gameName} usa "while (!${spec.goalGoalFn}())" o "while (sensor())".`
        : `Error en la línea ${wTok.line}: En ${spec.gameName} el bucle while se usa como "while (!${spec.goalGoalFn}())".`
    );
  }

  function parseIf() {
    const ifTok = expect('kw', 'if', 'Se esperaba "if"');
    const blockId = makeLineId(ifTok.line);
    expect('punc', '(', 'Falta "(" después de if');
    const cond = parseBoolExpr();
    expect('punc', ')', 'Falta ")" después de la condición de if');
    const thenBody = parseBlock();
    let elseBody = [];

    if (match('kw', 'else')) {
      if (peek().type === 'kw' && peek().value === 'if') {
        elseBody = [parseIf()];
      } else {
        elseBody = parseBlock();
      }
    }

    if (spec.supportsVars) {
      return { type: 'if', cond: lowerGoalChecks(cond, ifTok.line), thenBody, elseBody, blockId };
    }

    // Para PokéCode y CraftCode: desazucarar !sensor, A && B y A || B en nodos if { sensor } nativos
    return compileSimpleIf(cond, thenBody, elseBody, blockId, ifTok.line);
  }

  function compileSimpleIf(cond, thenBody, elseBody, blockId, line) {
    if (cond.type === 'sensor') {
      return { type: 'if', sensor: cond.sensor, thenBody, elseBody, blockId };
    }
    if (cond.type === 'logicNot') {
      return compileSimpleIf(cond.a, elseBody, thenBody, blockId, line);
    }
    if (cond.type === 'logicOp' && cond.op === 'AND') {
      const inner = compileSimpleIf(cond.b, thenBody, elseBody, blockId, line);
      return compileSimpleIf(cond.a, [inner], elseBody, blockId, line);
    }
    if (cond.type === 'logicOp' && cond.op === 'OR') {
      const inner = compileSimpleIf(cond.b, thenBody, elseBody, blockId, line);
      return compileSimpleIf(cond.a, thenBody, [inner], blockId, line);
    }
    throw new Error(`Error en la línea ${line}: Condición no soportada en ${spec.gameName}. Usa un sensor como hayCaminoAdelante().`);
  }

  function lowerGoalChecks(expr, line) {
    if (!expr) return expr;
    if (expr.type === 'goalCheck') {
      throw new Error(`Error en la línea ${line}: Usa ${spec.goalGoalFn}() únicamente dentro de "while (!${spec.goalGoalFn}())".`);
    }
    if (expr.a) expr.a = lowerGoalChecks(expr.a, line);
    if (expr.b) expr.b = lowerGoalChecks(expr.b, line);
    return expr;
  }

  // ── Expresiones Booleanas (precedencia: || -> && -> ! -> primary/compare) ──
  function parseBoolExpr() {
    let left = parseBoolAnd();
    while (match('op', '||')) {
      const right = parseBoolAnd();
      left = { type: 'logicOp', op: 'OR', a: left, b: right };
    }
    return left;
  }

  function parseBoolAnd() {
    let left = parseBoolUnary();
    while (match('op', '&&')) {
      const right = parseBoolUnary();
      left = { type: 'logicOp', op: 'AND', a: left, b: right };
    }
    return left;
  }

  function parseBoolUnary() {
    if (match('op', '!')) {
      return { type: 'logicNot', a: parseBoolUnary() };
    }
    return parseBoolPrimary();
  }

  function parseBoolPrimary() {
    const t = peek();

    if (t.type === 'punc' && t.value === '(') {
      // Puede ser (boolExpr) o (numExpr) > ...
      const savedPos = pos;
      try {
        next();
        const inner = parseBoolExpr();
        expect('punc', ')', 'Falta ")" en la expresión booleana');
        return inner;
      } catch (_) {
        pos = savedPos;
      }
    }

    if (t.type === 'kw' && (t.value === 'true' || t.value === 'false')) {
      next();
      return { type: 'bool', value: t.value === 'true' };
    }

    // Sensor o goalCheck: nombre()
    if (t.type === 'ident' && peek(1).type === 'punc' && peek(1).value === '(') {
      const lower = normId(t.value);
      if (spec.goalAliases.has(lower)) {
        next(); expect('punc', '('); expect('punc', ')', `Falta ")" en ${t.value}()`);
        return { type: 'goalCheck' };
      }
      if (spec.sensors[lower]) {
        next(); expect('punc', '('); expect('punc', ')', `Falta ")" en ${t.value}()`);
        return { type: 'sensor', sensor: spec.sensors[lower] };
      }
      // Si es función numérica (robuxRestantes(), llaves()) -> parsear comparación
      if (lower !== 'robuxrestantes' && lower !== 'robux_restantes' && lower !== 'llaves') {
        throw new Error(`Error en la línea ${t.line}: Sensor desconocido "${t.value}()". Consulta la lista de sensores en la guía "Bloques → JS".`);
      }
    }

    // Comparación numérica: a == b, contador <= 3, robuxRestantes() > 0
    if (spec.supportsVars) {
      const a = parseNumExpr();
      const opTok = peek();
      if (opTok.type === 'op' && ['===', '==', '!==', '!=', '>', '<', '>=', '<='].includes(opTok.value)) {
        next();
        const op = opTok.value === '===' ? '==' : opTok.value === '!==' ? '!=' : opTok.value;
        const b = parseNumExpr();
        return { type: 'compare', op, a, b };
      }
      throw new Error(`Error en la línea ${opTok.line}: Se esperaba un operador de comparación (==, !=, >, <, >=, <=).`);
    }

    throw new Error(`Error en la línea ${t.line}: Se esperaba un sensor booleano (por ejemplo hayCaminoAdelante()) cerca de "${t.value}".`);
  }

  // ── Expresiones Numéricas (precedencia: +/- -> * -> unary -> primary) ──
  function parseNumExpr() {
    let left = parseNumTerm();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = next().value;
      const right = parseNumTerm();
      if (left.type === 'number' && right.type === 'number') {
        left = { type: 'number', value: op === '+' ? left.value + right.value : left.value - right.value };
      } else {
        left = { type: 'mathOp', op, a: left, b: right };
      }
    }
    return left;
  }

  function parseNumTerm() {
    let left = parseNumUnary();
    while (peek().type === 'op' && peek().value === '*') {
      next();
      const right = parseNumUnary();
      if (left.type === 'number' && right.type === 'number') {
        left = { type: 'number', value: left.value * right.value };
      } else {
        left = { type: 'mathOp', op: '*', a: left, b: right };
      }
    }
    return left;
  }

  function parseNumUnary() {
    if (match('op', '-')) {
      const inner = parseNumUnary();
      if (inner.type === 'number') return { type: 'number', value: -inner.value };
      return { type: 'mathOp', op: '-', a: { type: 'number', value: 0 }, b: inner };
    }
    if (match('op', '+')) return parseNumUnary();
    return parseNumPrimary();
  }

  function parseNumPrimary() {
    const t = peek();
    if (t.type === 'number') {
      next();
      return { type: 'number', value: t.value };
    }
    if (t.type === 'punc' && t.value === '(') {
      next();
      const inner = parseNumExpr();
      expect('punc', ')', 'Falta ")" en la expresión matemática');
      return inner;
    }
    if (t.type === 'ident') {
      next();
      const lower = normId(t.value);
      // Funciones numéricas: robuxRestantes(), llaves()
      if (peek().type === 'punc' && peek().value === '(') {
        expect('punc', '(');
        expect('punc', ')', `Falta ")" en ${t.value}()`);
        if (lower === 'robuxrestantes' || lower === 'robux_restantes') return { type: 'getVar', name: 'robux_left' };
        if (lower === 'llaves') return { type: 'getVar', name: 'keys' };
        throw new Error(`Error en la línea ${t.line}: Función numérica desconocida "${t.value}()".`);
      }
      if (!spec.supportsVars) {
        throw new Error(`Error en la línea ${t.line}: No se esperaba "${t.value}"; en ${spec.gameName} usa números enteros.`);
      }
      if (currentFnParamName && t.value === currentFnParamName) return { type: 'getVar', name: 'n' };
      if (lower === 'n') return { type: 'getVar', name: 'n' };
      if (lower === 'contador' || lower === 'pasos') return { type: 'getVar', name: lower };
      if (lower === 'robuxrestantes' || lower === 'robux_restantes') return { type: 'getVar', name: 'robux_left' };
      if (lower === 'llaves') return { type: 'getVar', name: 'keys' };
      throw new Error(`Error en la línea ${t.line}: Variable "${t.value}" desconocida. Usa "contador", "pasos", "n", "robuxRestantes()" o "llaves()".`);
    }
    throw new Error(`Error en la línea ${t.line}: Se esperaba un número o variable cerca de "${t.value}".`);
  }

  const ast = parseProgram();
  return { ...ast, hasUnconnectedBlocks: false };
}

export function countJsCodeLines(code) {
  return String(code || '')
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('//') && !l.startsWith('/*') && !l.startsWith('*'))
    .length;
}

// ═══════════════════════════════════════════════════════════════════════
//  ESTILOS AUTOCONTENIDOS DEL EDITOR JS Y GUÍA BLOQUES -> JS
// ═══════════════════════════════════════════════════════════════════════
function injectJsModeStyles() {
  if (typeof document === 'undefined' || document.getElementById('blockly-js-mode-styles')) return;
  const style = document.createElement('style');
  style.id = 'blockly-js-mode-styles';
  style.textContent = `
    .jsmode-toggle-group {
      display: inline-flex;
      align-items: center;
      border: 2px solid #000;
      border-radius: 10px;
      overflow: hidden;
      background: #0F172A;
      box-shadow: 2px 2px 0 #000;
    }
    .jsmode-tab-btn {
      border: none;
      background: transparent;
      color: #CBD5E1;
      padding: 5px 11px;
      font-size: 0.78rem;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background 0.14s ease, color 0.14s ease;
    }
    .jsmode-tab-btn:hover { background: rgba(255,255,255,0.12); color: #FFF; }
    .jsmode-tab-btn.is-active { background: #FACC15; color: #0F172A; }
    .jsmode-tab-btn.is-js.is-active { background: #38BDF8; color: #0F172A; }
    .jsmode-tab-btn.is-locked { opacity: 0.65; }

    .jsmode-shell {
      flex: 1;
      display: none;
      grid-template-columns: minmax(245px, 310px) 1fr;
      min-height: 560px;
      background: #0F172A;
      color: #E2E8F0;
      overflow: hidden;
    }
    .jsmode-shell.is-active { display: grid; }
    @media (max-width: 900px) {
      .jsmode-shell { grid-template-columns: 1fr; }
    }

    /* Panel izquierdo: Guía interactiva Bloques -> JS */
    .jsmode-ref-panel {
      background: #1E293B;
      border-right: 3px solid #000;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .jsmode-ref-header {
      padding: 10px 12px;
      background: #0F172A;
      border-bottom: 2px solid #334155;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .jsmode-ref-header strong { font-size: 0.82rem; color: #38BDF8; }
    .jsmode-ref-body {
      padding: 10px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .jsmode-ref-cat-title {
      font-size: 0.7rem;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94A3B8;
      margin: 0 0 6px;
    }
    .jsmode-ref-card {
      background: #0F172A;
      border: 1.5px solid #334155;
      border-radius: 10px;
      padding: 8px 9px;
      margin-bottom: 6px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .jsmode-ref-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      flex-wrap: wrap;
    }
    .jsmode-block-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 6px;
      border: 1.5px solid #000;
      color: #FFF;
      font-size: 0.72rem;
      font-weight: 800;
      box-shadow: 1.5px 1.5px 0 #000;
    }
    .jsmode-insert-btn {
      border: 1.5px solid #38BDF8;
      background: rgba(56, 189, 248, 0.14);
      color: #7DD3FC;
      border-radius: 6px;
      padding: 2px 7px;
      font-size: 0.68rem;
      font-weight: 800;
      cursor: pointer;
    }
    .jsmode-insert-btn:hover { background: #38BDF8; color: #0F172A; }
    .jsmode-code-chip {
      background: #020617;
      border: 1px solid #334155;
      border-radius: 6px;
      padding: 5px 8px;
      font-family: var(--font-mono, 'Fira Code', monospace);
      font-size: 0.74rem;
      color: #FDE047;
      white-space: pre-wrap;
      margin: 0;
      line-height: 1.38;
    }
    .jsmode-ref-desc {
      font-size: 0.72rem;
      color: #CBD5E1;
      line-height: 1.35;
      margin: 0;
    }

    /* Panel derecho: Editor de código JS */
    .jsmode-editor-col {
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: #0B1120;
    }
    .jsmode-editor-subbar {
      padding: 7px 12px;
      background: #0F172A;
      border-bottom: 2px solid #1E293B;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 0.76rem;
      color: #94A3B8;
    }
    .jsmode-exec-badge {
      background: #1E293B;
      border: 1.5px solid #38BDF8;
      color: #38BDF8;
      border-radius: 999px;
      padding: 2px 9px;
      font-family: var(--font-mono, monospace);
      font-size: 0.72rem;
      font-weight: 800;
      display: none;
    }
    .jsmode-exec-badge.is-visible { display: inline-block; }

    .jsmode-code-wrap {
      flex: 1;
      display: flex;
      position: relative;
      overflow: hidden;
      min-height: 440px;
    }
    .jsmode-gutter {
      width: 44px;
      background: #0F172A;
      border-right: 1.5px solid #1E293B;
      color: #64748B;
      font-family: var(--font-mono, 'Fira Code', monospace);
      font-size: 0.88rem;
      line-height: 1.6;
      padding: 12px 6px 12px 0;
      text-align: right;
      user-select: none;
      overflow: hidden;
      flex-shrink: 0;
    }
    .jsmode-gutter-line { padding-right: 6px; border-radius: 3px; }
    .jsmode-gutter-line.is-active {
      background: #FACC15;
      color: #0F172A;
      font-weight: 900;
    }
    .jsmode-textarea {
      flex: 1;
      background: #0B1120;
      color: #F8FAFC;
      border: none;
      outline: none;
      resize: none;
      padding: 12px 14px;
      font-family: var(--font-mono, 'Fira Code', monospace);
      font-size: 0.88rem;
      line-height: 1.6;
      tab-size: 2;
      white-space: pre;
      overflow: auto;
      caret-color: #38BDF8;
    }
    .jsmode-error-bar {
      display: none;
      background: #450A0A;
      border-top: 2px solid #EF4444;
      color: #FECACA;
      padding: 8px 12px;
      font-size: 0.8rem;
      font-weight: 800;
      font-family: var(--font-mono, monospace);
    }
    .jsmode-error-bar.is-visible { display: block; }

    /* Banner de desbloqueo en modal de victoria */
    .jsmode-unlock-banner {
      width: 100%;
      background: linear-gradient(135deg, #0F172A, #1E3A8A);
      color: #FFFFFF;
      border: 2.5px solid #000;
      border-radius: 12px;
      padding: 11px 13px;
      text-align: center;
      margin-top: 6px;
      box-shadow: 3px 3px 0 #000;
    }
    .jsmode-unlock-banner strong { display: block; color: #38BDF8; font-size: 0.92rem; margin-bottom: 3px; }
    .jsmode-unlock-banner small { display: block; color: #E2E8F0; font-size: 0.78rem; margin-bottom: 8px; }
    .jsmode-unlock-cta {
      border: 2px solid #000;
      background: #38BDF8;
      color: #0F172A;
      border-radius: 8px;
      padding: 6px 13px;
      font-weight: 900;
      font-size: 0.8rem;
      cursor: pointer;
      box-shadow: 2px 2px 0 #000;
    }
    .jsmode-unlock-cta:hover { filter: brightness(1.08); }
  `;
  document.head.appendChild(style);
}

// ═══════════════════════════════════════════════════════════════════════
//  CONTROLADOR UI DE MODO JAVASCRIPT
// ═══════════════════════════════════════════════════════════════════════
export function createJsModeController({
  gameId,
  totalLevels = 50,
  toolbarSelector = '.editor-toolbar-left',
  blocklyDivId = 'blockly-div',
  isTeacherMode = false,
  getProgress,
  getCurrentLevel,
  onSaveProgress,
  onModeChanged,
  onShowToast
}) {
  injectJsModeStyles();
  const spec = getJsSpec(gameId);

  let mode = 'blocks'; // 'blocks' | 'js'
  let toggleWrap = null;
  let btnBlocks = null;
  let btnJs = null;
  let shellEl = null;
  let gutterEl = null;
  let textareaEl = null;
  let errorBarEl = null;
  let execBadgeEl = null;
  let jsStatusEl = null;
  let activeLine = null;

  function isUnlocked() {
    if (isTeacherMode) return true;
    const prog = getProgress();
    const completedCount = Object.keys(prog?.completedLevels || {}).length;
    return completedCount >= totalLevels;
  }

  function getJsCompletedCount() {
    const prog = getProgress();
    return Object.keys(prog?.jsCompletedLevels || {}).length;
  }

  function ensureUI() {
    if (typeof document === 'undefined') return;

    // 1. Botón selector Bloques / Modo JS en la barra del editor
    if (!toggleWrap) {
      const toolbarLeft = document.querySelector(toolbarSelector);
      if (toolbarLeft) {
        toggleWrap = document.createElement('div');
        toggleWrap.className = 'jsmode-toggle-group';
        toggleWrap.innerHTML = `
          <button type="button" class="jsmode-tab-btn is-active" data-jsmode="blocks">🧩 Bloques</button>
          <button type="button" class="jsmode-tab-btn is-js" data-jsmode="js">🔒 Modo JS</button>
        `;
        btnBlocks = toggleWrap.querySelector('[data-jsmode="blocks"]');
        btnJs = toggleWrap.querySelector('[data-jsmode="js"]');

        btnBlocks.addEventListener('click', () => setMode('blocks'));
        btnJs.addEventListener('click', () => {
          if (!isUnlocked()) {
            const done = Object.keys(getProgress()?.completedLevels || {}).length;
            if (typeof onShowToast === 'function') {
              onShowToast(
                'Modo JavaScript bloqueado 🔒',
                `Supera los ${totalLevels} niveles en Bloques (llevas ${done}/${totalLevels}) para desbloquear el reto en código JavaScript real.`,
                'info',
                4800
              );
            }
            return;
          }
          setMode('js');
        });
        toolbarLeft.appendChild(toggleWrap);
      }
    }

    // 2. Shell del Editor JS + Guía de Equivalencias junto a #blockly-div
    if (!shellEl) {
      const blocklyDiv = document.getElementById(blocklyDivId);
      if (blocklyDiv && blocklyDiv.parentElement) {
        shellEl = document.createElement('div');
        shellEl.className = 'jsmode-shell';
        shellEl.id = 'jsmode-shell';

        const refHtml = spec.reference.map(group => `
          <div>
            <h5 class="jsmode-ref-cat-title">${escapeHtml(group.cat)}</h5>
            ${group.items.map((item, idx) => `
              <div class="jsmode-ref-card">
                <div class="jsmode-ref-top">
                  <span class="jsmode-block-pill" style="background:${item.color};">${escapeHtml(item.block)}</span>
                  <button type="button" class="jsmode-insert-btn" data-snippet="${escapeHtml(item.snippet)}">+ Insertar</button>
                </div>
                <pre class="jsmode-code-chip">${escapeHtml(item.js)}</pre>
                <p class="jsmode-ref-desc">${escapeHtml(item.desc)}</p>
              </div>
            `).join('')}
          </div>
        `).join('');

        shellEl.innerHTML = `
          <aside class="jsmode-ref-panel" aria-label="Guía de equivalencias Bloques a JavaScript">
            <div class="jsmode-ref-header">
              <strong>📖 Bloques → JavaScript</strong>
              <span style="font-size:0.68rem; color:#94A3B8;">Clic en "+ Insertar"</span>
            </div>
            <div class="jsmode-ref-body">${refHtml}</div>
          </aside>
          <div class="jsmode-editor-col">
            <div class="jsmode-editor-subbar">
              <span id="jsmode-level-status">💻 Modo JavaScript · Escribe código JS real (sin bloques)</span>
              <span class="jsmode-exec-badge" id="jsmode-exec-badge">▶ Línea 1</span>
            </div>
            <div class="jsmode-code-wrap">
              <div class="jsmode-gutter" id="jsmode-gutter" aria-hidden="true"></div>
              <textarea class="jsmode-textarea" id="jsmode-textarea" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Editor de código JavaScript"></textarea>
            </div>
            <div class="jsmode-error-bar" id="jsmode-error-bar" role="alert"></div>
          </div>
        `;

        blocklyDiv.parentElement.appendChild(shellEl);
        gutterEl = shellEl.querySelector('#jsmode-gutter');
        textareaEl = shellEl.querySelector('#jsmode-textarea');
        errorBarEl = shellEl.querySelector('#jsmode-error-bar');
        execBadgeEl = shellEl.querySelector('#jsmode-exec-badge');
        jsStatusEl = shellEl.querySelector('#jsmode-level-status');

        // Insertar snippets al cursor
        shellEl.querySelectorAll('.jsmode-insert-btn').forEach(btn => {
          btn.addEventListener('click', () => insertAtCursor(btn.dataset.snippet || ''));
        });

        // Sincronizar numeración de líneas y guardado automático
        textareaEl.addEventListener('input', () => {
          clearError();
          updateGutter();
          saveCurrentLevelCode();
        });
        textareaEl.addEventListener('scroll', () => {
          if (gutterEl) gutterEl.scrollTop = textareaEl.scrollTop;
        });
        textareaEl.addEventListener('keydown', (e) => {
          if (e.key === 'Tab') {
            e.preventDefault();
            insertAtCursor('  ');
          }
        });
      }
    }
  }

  function insertAtCursor(text) {
    if (!textareaEl) return;
    const start = textareaEl.selectionStart ?? textareaEl.value.length;
    const end = textareaEl.selectionEnd ?? textareaEl.value.length;
    const val = textareaEl.value;
    textareaEl.value = val.slice(0, start) + text + val.slice(end);
    textareaEl.selectionStart = textareaEl.selectionEnd = start + text.length;
    textareaEl.focus();
    clearError();
    updateGutter();
    saveCurrentLevelCode();
  }

  function updateGutter() {
    if (!gutterEl || !textareaEl) return;
    const lines = textareaEl.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= Math.max(lines, 18); i++) {
      const cls = activeLine === i ? 'jsmode-gutter-line is-active' : 'jsmode-gutter-line';
      html += `<div class="${cls}">${i}</div>`;
    }
    gutterEl.innerHTML = html;
    gutterEl.scrollTop = textareaEl.scrollTop;
  }

  function saveCurrentLevelCode() {
    const lvl = getCurrentLevel();
    const prog = getProgress();
    if (!lvl || !prog || !textareaEl) return;
    if (!prog.savedJsCode || typeof prog.savedJsCode !== 'object') prog.savedJsCode = {};
    prog.savedJsCode[lvl.id] = textareaEl.value;
    if (typeof onSaveProgress === 'function') onSaveProgress();
  }

  function loadLevel(level) {
    ensureUI();
    clearError();
    highlightLine(null);
    const prog = getProgress();
    const saved = prog?.savedJsCode?.[level.id];
    if (textareaEl) {
      textareaEl.value = typeof saved === 'string' && saved.trim().length > 0
        ? saved
        : spec.starterCode(level);
      updateGutter();
    }
    refreshToggleUI();
  }

  function resetCurrentLevelCode() {
    const lvl = getCurrentLevel();
    const prog = getProgress();
    if (!lvl) return;
    if (prog?.savedJsCode) delete prog.savedJsCode[lvl.id];
    if (textareaEl) {
      textareaEl.value = spec.starterCode(lvl);
      clearError();
      updateGutter();
    }
    if (typeof onSaveProgress === 'function') onSaveProgress();
  }

  function refreshToggleUI() {
    ensureUI();
    const unlocked = isUnlocked();
    const jsDone = getJsCompletedCount();

    if (btnBlocks) btnBlocks.classList.toggle('is-active', mode === 'blocks');
    if (btnJs) {
      btnJs.classList.toggle('is-active', mode === 'js');
      btnJs.classList.toggle('is-locked', !unlocked);
      if (unlocked) {
        btnJs.textContent = `💻 Modo JS (${jsDone}/${totalLevels})`;
        btnJs.title = 'Cambia entre Bloques y programación real en JavaScript';
      } else {
        const done = Object.keys(getProgress()?.completedLevels || {}).length;
        btnJs.textContent = `🔒 Modo JS (${done}/${totalLevels})`;
        btnJs.title = `Completa los ${totalLevels} niveles en Bloques para desbloquear el Modo JavaScript`;
      }
    }

    const lvl = getCurrentLevel();
    if (jsStatusEl && lvl) {
      const doneInJs = Boolean(getProgress()?.jsCompletedLevels?.[lvl.id]);
      jsStatusEl.textContent = doneInJs
        ? `✅ Nivel ${lvl.id} superado en JavaScript · Código real sin bloques`
        : `💻 Nivel ${lvl.id} en JavaScript · Escribe código JS real sin bloques`;
    }
  }

  function setMode(nextMode) {
    ensureUI();
    if (nextMode === 'js' && !isUnlocked()) return false;
    mode = nextMode === 'js' ? 'js' : 'blocks';

    const blocklyDiv = document.getElementById(blocklyDivId);
    if (blocklyDiv) blocklyDiv.style.display = mode === 'blocks' ? '' : 'none';
    if (shellEl) shellEl.classList.toggle('is-active', mode === 'js');

    if (mode === 'js') {
      const lvl = getCurrentLevel();
      if (lvl) loadLevel(lvl);
    }

    refreshToggleUI();
    if (typeof onModeChanged === 'function') onModeChanged(mode);
    return true;
  }

  function showError(msg) {
    if (!errorBarEl) return;
    errorBarEl.textContent = `⚠️ ${msg}`;
    errorBarEl.classList.add('is-visible');
  }

  function clearError() {
    if (!errorBarEl) return;
    errorBarEl.textContent = '';
    errorBarEl.classList.remove('is-visible');
  }

  function highlightLine(blockIdOrNull) {
    let lineNum = null;
    if (typeof blockIdOrNull === 'string' && blockIdOrNull.startsWith('js-line-')) {
      lineNum = parseInt(blockIdOrNull.slice(8), 10) || null;
    } else if (typeof blockIdOrNull === 'number') {
      lineNum = blockIdOrNull;
    }
    if (activeLine === lineNum) return;
    activeLine = lineNum;
    updateGutter();
    if (execBadgeEl) {
      if (lineNum) {
        execBadgeEl.textContent = `▶ Ejecutando línea ${lineNum}`;
        execBadgeEl.classList.add('is-visible');
      } else {
        execBadgeEl.classList.remove('is-visible');
      }
    }
  }

  function compileCurrentCode() {
    clearError();
    const code = textareaEl ? textareaEl.value : '';
    const lineCount = countJsCodeLines(code);
    if (lineCount === 0) {
      const msg = 'Escribe al menos una instrucción JavaScript (por ejemplo: avanzar();).';
      showError(msg);
      return { ok: false, error: msg };
    }
    try {
      const ast = compileJsToAST(code, gameId);
      if (!ast.main || ast.main.length === 0) {
        const msg = 'Has definido funciones pero falta llamarlas en el código principal.';
        showError(msg);
        return { ok: false, error: msg };
      }
      return { ok: true, ast, lines: lineCount };
    } catch (err) {
      const msg = err?.message || 'Error de sintaxis en tu código JavaScript.';
      showError(msg);
      return { ok: false, error: msg };
    }
  }

  function recordJsVictory(levelId) {
    const prog = getProgress();
    if (!prog) return { isFirstJsClear: false, lines: 0 };
    if (!prog.jsCompletedLevels || typeof prog.jsCompletedLevels !== 'object') {
      prog.jsCompletedLevels = {};
    }
    const lines = countJsCodeLines(textareaEl?.value || '');
    const prev = prog.jsCompletedLevels[levelId];
    const isFirstJsClear = !prev;
    prog.jsCompletedLevels[levelId] = {
      bestLines: prev ? Math.min(prev.bestLines ?? 999, lines) : lines,
      completedAt: prev?.completedAt || new Date().toISOString()
    };
    refreshToggleUI();
    return { isFirstJsClear, lines };
  }

  function getUnlockBannerHtml({ justCompletedAll50 = false, currentMode = mode } = {}) {
    if (currentMode === 'js') return '';
    if (!isUnlocked()) return '';
    if (!justCompletedAll50 && getCurrentLevel()?.id !== totalLevels) return '';
    return `
      <div class="jsmode-unlock-banner">
        <strong>💻 ¡MODO JAVASCRIPT DESBLOQUEADO!</strong>
        <small>Has conquistado los ${totalLevels} niveles en Bloques. ¿Te atreves a repetirlos ahora escribiendo código JavaScript real sin bloques?</small>
        <button type="button" class="jsmode-unlock-cta" id="btn-launch-js-mode">🚀 Empezar Nivel 1 en JavaScript</button>
      </div>
    `;
  }

  return {
    init: () => { ensureUI(); refreshToggleUI(); },
    isJsMode: () => mode === 'js',
    isUnlocked,
    setMode,
    loadLevel,
    resetCurrentLevelCode,
    refreshToggleUI,
    compileCurrentCode,
    highlightLine,
    recordJsVictory,
    getJsCompletedCount,
    getCodeLines: () => countJsCodeLines(textareaEl?.value || ''),
    getUnlockBannerHtml
  };
}
