// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — blocks.js
//  Definición de bloques personalizados de Google Blockly en español,
//  tema visual Pokémon, toolbox progresivo por nivel y compilador AST.
// ═══════════════════════════════════════════════════════════════════════

export const SENSOR_OPTIONS = [
  ['hay camino adelante',        'path_ahead'],
  ['hay camino a la derecha',    'path_right'],
  ['hay camino a la izquierda',  'path_left'],
  ['hay agua adelante',          'water_ahead'],
  ['hay hierba alta adelante',   'tall_grass_ahead'],
  ['hay obstáculo adelante',     'obstacle_ahead']
];

export const ROUTINE_OPTIONS = [
  ['esquivar',   'esquivar'],
  ['maniobra_A', 'maniobra_A'],
  ['maniobra_B', 'maniobra_B']
];

export const SENSOR_LABELS = Object.fromEntries(SENSOR_OPTIONS.map(([label, val]) => [val, label]));

const BLOCK_COLORS = {
  event:      '#E3350D', // Rojo Pokéball
  motion:     '#2A75BB', // Azul Superball
  control:    '#2E9E45', // Verde Bosque Viridian
  logic:      '#E67E22', // Naranja Charmander
  functions:  '#8E44AD'  // Morado Mewtwo
};

let blocksRegistered = false;

export function registerPokeBlocks(Blockly) {
  if (blocksRegistered || !Blockly) return;
  blocksRegistered = true;

  // 1. Bloque de Inicio (fijo, no borrable)
  Blockly.Blocks['poke_start'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔴 Al iniciar aventura');
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.event);
      this.setTooltip('Punto de inicio de tu algoritmo. Conecta tus bloques debajo.');
      this.setDeletable(false);
      this.setMovable(true);
    }
  };

  // 2. Avanzar
  Blockly.Blocks['poke_move_forward'] = {
    init() {
      this.appendDummyInput()
        .appendField('👣 avanzar');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Mueve al entrenador 1 casilla hacia adelante.');
    }
  };

  // 3. Girar a la izquierda
  Blockly.Blocks['poke_turn_left'] = {
    init() {
      this.appendDummyInput()
        .appendField('↺ girar a la izquierda');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira al entrenador 90° hacia la izquierda (sin avanzar).');
    }
  };

  // 4. Girar a la derecha
  Blockly.Blocks['poke_turn_right'] = {
    init() {
      this.appendDummyInput()
        .appendField('↻ girar a la derecha');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira al entrenador 90° hacia la derecha (sin avanzar).');
    }
  };

  // 5. Bucle Repetir N veces
  Blockly.Blocks['poke_repeat'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔁 repetir')
        .appendField(new Blockly.FieldNumber(4, 1, 99, 1), 'TIMES')
        .appendField('veces');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite los bloques interiores el número de veces indicado.');
    }
  };

  // 6. Bucle Mientras no llegue al Pokémon
  Blockly.Blocks['poke_while_not_goal'] = {
    init() {
      this.appendDummyInput()
        .appendField('🎯 mientras NO llegue al Pokémon');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite las acciones interiores hasta alcanzar al Pokémon objetivo.');
    }
  };

  // 7. Condicional Si
  Blockly.Blocks['poke_if'] = {
    init() {
      this.appendDummyInput()
        .appendField('❓ si')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Ejecuta los bloques interiores solo si se cumple la condición del sensor.');
    }
  };

  // 8. Condicional Si / Si no
  Blockly.Blocks['poke_if_else'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔀 si')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.appendStatementInput('ELSE')
        .setCheck(null)
        .appendField('si no');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Si se cumple el sensor ejecuta la primera rama; si no, ejecuta la segunda.');
    }
  };

  // 9. Definir función / rutina reutilizable
  Blockly.Blocks['poke_define_fn'] = {
    init() {
      this.appendDummyInput()
        .appendField('⚡ Definir rutina')
        .appendField(new Blockly.FieldDropdown(ROUTINE_OPTIONS), 'NAME');
      this.appendStatementInput('BODY')
        .setCheck(null)
        .appendField('pasos');
      this.setColour(BLOCK_COLORS.functions);
      this.setTooltip('Crea una rutina reutilizable con varios pasos para llamarla después con un solo bloque.');
    }
  };

  // 10. Llamar a función / rutina
  Blockly.Blocks['poke_call_fn'] = {
    init() {
      this.appendDummyInput()
        .appendField('▶ ejecutar rutina')
        .appendField(new Blockly.FieldDropdown(ROUTINE_OPTIONS), 'NAME');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.functions);
      this.setTooltip('Ejecuta todos los pasos definidos dentro de esa rutina.');
    }
  };
}

export function createPokeTheme(Blockly) {
  return Blockly.Theme.defineTheme('pokecode', {
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: '#FFFDF7',
      toolboxBackgroundColour: '#1B263B',
      toolboxForegroundColour: '#FFFFFF',
      flyoutBackgroundColour: '#F1EFE7',
      flyoutForegroundColour: '#111827',
      flyoutOpacity: 0.98,
      scrollbarColour: '#94A3B8',
      insertionMarkerColour: '#FFCB05',
      insertionMarkerOpacity: 0.6
    },
    fontStyle: {
      family: 'Outfit, Inter, sans-serif',
      weight: '700',
      size: 13
    },
    startHats: true
  });
}

/**
 * Construye el toolbox de Blockly (flyout simple y claro, estilo Blockly Games)
 * adaptado a los bloques desbloqueados en el nivel actual.
 */
export function buildToolboxForLevel(level) {
  const allowed = level.allowedBlocks || [];
  const contents = [];

  const addBlock = (type) => {
    if (allowed.includes(type)) {
      contents.push({ kind: 'block', type });
    }
  };

  // Movimiento
  addBlock('poke_move_forward');
  addBlock('poke_turn_left');
  addBlock('poke_turn_right');

  // Bucles
  if (allowed.includes('poke_repeat') || allowed.includes('poke_while_not_goal')) {
    contents.push({ kind: 'sep', gap: '16' });
    addBlock('poke_repeat');
    addBlock('poke_while_not_goal');
  }

  // Condicionales
  if (allowed.includes('poke_if') || allowed.includes('poke_if_else')) {
    contents.push({ kind: 'sep', gap: '16' });
    addBlock('poke_if');
    addBlock('poke_if_else');
  }

  // Funciones
  if (allowed.includes('poke_define_fn') || allowed.includes('poke_call_fn')) {
    contents.push({ kind: 'sep', gap: '16' });
    addBlock('poke_define_fn');
    addBlock('poke_call_fn');
  }

  return {
    kind: 'flyoutToolbox',
    contents
  };
}

/**
 * Coloca el bloque inicial obligatorio 'poke_start' (y rutina base en niveles 9-10)
 */
export function resetWorkspaceToStarter(workspace, level) {
  workspace.clear();
  const startBlock = workspace.newBlock('poke_start');
  startBlock.initSvg();
  startBlock.render();
  startBlock.moveBy(28, 24);

  if (level && level.starterRoutine) {
    const fnBlock = workspace.newBlock('poke_define_fn');
    fnBlock.setFieldValue(level.starterRoutine, 'NAME');
    fnBlock.initSvg();
    fnBlock.render();
    fnBlock.moveBy(28, 170);
  }
}

/**
 * Cuenta bloques reales usados por el alumno (excluyendo el sombrero 'poke_start')
 */
export function countUsedBlocks(workspace) {
  if (!workspace) return 0;
  return workspace.getAllBlocks(false).filter(b => b.type !== 'poke_start').length;
}

/**
 * Compila una cadena de bloques de Blockly a nodos AST seguros (sin eval)
 */
function compileChain(firstBlock) {
  const nodes = [];
  let cur = firstBlock;
  while (cur) {
    const id = cur.id;
    switch (cur.type) {
      case 'poke_move_forward':
        nodes.push({ type: 'move', blockId: id });
        break;
      case 'poke_turn_left':
        nodes.push({ type: 'turnLeft', blockId: id });
        break;
      case 'poke_turn_right':
        nodes.push({ type: 'turnRight', blockId: id });
        break;
      case 'poke_repeat': {
        const times = Math.max(0, Math.min(100, parseInt(cur.getFieldValue('TIMES'), 10) || 1));
        const body = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'repeat', times, body, blockId: id });
        break;
      }
      case 'poke_while_not_goal': {
        const body = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'whileNotGoal', body, blockId: id });
        break;
      }
      case 'poke_if': {
        const sensor = cur.getFieldValue('SENSOR') || 'path_ahead';
        const thenBody = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'if', sensor, thenBody, elseBody: [], blockId: id });
        break;
      }
      case 'poke_if_else': {
        const sensor = cur.getFieldValue('SENSOR') || 'path_ahead';
        const thenBody = compileChain(cur.getInputTargetBlock('DO'));
        const elseBody = compileChain(cur.getInputTargetBlock('ELSE'));
        nodes.push({ type: 'if', sensor, thenBody, elseBody, blockId: id });
        break;
      }
      case 'poke_call_fn': {
        const name = cur.getFieldValue('NAME') || 'esquivar';
        nodes.push({ type: 'callFn', name, blockId: id });
        break;
      }
      default:
        break;
    }
    cur = cur.getNextBlock();
  }
  return nodes;
}

/**
 * Compila el workspace completo en { main: AST[], functions: Record<string, AST[]> }
 */
export function compileWorkspaceToAST(workspace) {
  const topBlocks = workspace.getTopBlocks(true);
  const functions = {};
  let main = [];

  for (const block of topBlocks) {
    if (block.type === 'poke_start') {
      main = compileChain(block.getNextBlock());
    } else if (block.type === 'poke_define_fn') {
      const fnName = block.getFieldValue('NAME') || 'esquivar';
      functions[fnName] = compileChain(block.getInputTargetBlock('BODY'));
    }
  }

  // Fallback amigable si el alumno dejó bloques sueltos sin conectar a poke_start
  if (main.length === 0) {
    const loose = topBlocks.find(b => b.type !== 'poke_start' && b.type !== 'poke_define_fn');
    if (loose) {
      return { main: [], functions, hasUnconnectedBlocks: true };
    }
  }

  return { main, functions, hasUnconnectedBlocks: false };
}

/**
 * Serialización JSON moderna de Blockly (con fallback seguro)
 */
export function serializeWorkspace(Blockly, workspace) {
  try {
    if (Blockly?.serialization?.workspaces?.save) {
      return JSON.stringify(Blockly.serialization.workspaces.save(workspace));
    }
  } catch (_) {}
  return null;
}

export function deserializeWorkspace(Blockly, workspace, savedStr, level) {
  if (!savedStr) {
    resetWorkspaceToStarter(workspace, level);
    return;
  }
  try {
    const state = JSON.parse(savedStr);
    if (Blockly?.serialization?.workspaces?.load) {
      workspace.clear();
      Blockly.serialization.workspaces.load(state, workspace);
      // Asegurar que exista el bloque poke_start
      const hasStart = workspace.getTopBlocks(false).some(b => b.type === 'poke_start');
      if (!hasStart) {
        const startBlock = workspace.newBlock('poke_start');
        startBlock.initSvg();
        startBlock.render();
        startBlock.moveBy(28, 24);
      }
      return;
    }
  } catch (_) {}
  resetWorkspaceToStarter(workspace, level);
}
