// ═══════════════════════════════════════════════════════════════════════
//  CRAFTCODE — blocks.js
//  Bloques avanzados de Google Blockly en español con temática Minecraft:
//  movimiento, picar, poner puente, bucles mientras [sensor], condicionales
//  y 3 rutinas reutilizables. Compilación segura a AST (sin eval).
// ═══════════════════════════════════════════════════════════════════════

export const SENSOR_OPTIONS = [
  ['hay camino adelante',         'path_ahead'],
  ['hay camino a la derecha',     'path_right'],
  ['hay camino a la izquierda',   'path_left'],
  ['hay bloque minable adelante', 'breakable_ahead'],
  ['hay lava adelante',           'lava_ahead'],
  ['hay agua adelante',           'water_ahead'],
  ['hay redstone adelante',       'redstone_ahead'],
  ['hay obstáculo adelante',      'obstacle_ahead']
];

export const ROUTINE_OPTIONS = [
  ['esquivar',   'esquivar'],
  ['maniobra_A', 'maniobra_A'],
  ['maniobra_B', 'maniobra_B']
];

export const SENSOR_LABELS = Object.fromEntries(SENSOR_OPTIONS.map(([label, val]) => [val, label]));

const BLOCK_COLORS = {
  event:     '#5D9C3E', // Verde Bloque Césped
  motion:    '#0284C7', // Azul Diamante
  action:    '#D97706', // Ámbar Pico / Madera
  control:   '#15803D', // Verde Esmeralda
  logic:     '#DC2626', // Rojo Redstone
  functions: '#7E22CE'  // Morado Portal del End
};

let blocksRegistered = false;

export function registerCraftBlocks(Blockly) {
  if (blocksRegistered || !Blockly) return;
  blocksRegistered = true;

  // 1. Bloque de Inicio
  Blockly.Blocks['craft_start'] = {
    init() {
      this.appendDummyInput()
        .appendField('🟩 Al iniciar expedición');
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.event);
      this.setTooltip('Punto de inicio de tu algoritmo en Minecraft. Conecta tus bloques debajo.');
      this.setDeletable(false);
      this.setMovable(true);
    }
  };

  // 2. Avanzar
  Blockly.Blocks['craft_move_forward'] = {
    init() {
      this.appendDummyInput().appendField('👣 avanzar');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Avanza 1 bloque hacia adelante.');
    }
  };

  // 3. Girar a la izquierda
  Blockly.Blocks['craft_turn_left'] = {
    init() {
      this.appendDummyInput().appendField('↺ girar a la izquierda');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira 90° hacia la izquierda.');
    }
  };

  // 4. Girar a la derecha
  Blockly.Blocks['craft_turn_right'] = {
    init() {
      this.appendDummyInput().appendField('↻ girar a la derecha');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira 90° hacia la derecha.');
    }
  };

  // 5. Picar bloque minable adelante
  Blockly.Blocks['craft_mine'] = {
    init() {
      this.appendDummyInput().appendField('⛏️ picar bloque');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.action);
      this.setTooltip('Rompe un bloque de madera o piedra que tengas justo delante para poder pasar.');
    }
  };

  // 6. Colocar puente sobre lava adelante
  Blockly.Blocks['craft_place_bridge'] = {
    init() {
      this.appendDummyInput().appendField('🧱 poner puente');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.action);
      this.setTooltip('Coloca un puente de tablones sobre la lava que tienes delante para poder cruzarla.');
    }
  };

  // 7. Repetir N veces
  Blockly.Blocks['craft_repeat'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔁 repetir')
        .appendField(new Blockly.FieldNumber(4, 1, 99, 1), 'TIMES')
        .appendField('veces');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite los bloques interiores el número de veces indicado.');
    }
  };

  // 8. Mientras NO llegue al Portal (y haya recogido los diamantes)
  Blockly.Blocks['craft_while_not_goal'] = {
    init() {
      this.appendDummyInput().appendField('🌀 mientras NO cruce el Portal');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite los pasos interiores hasta recoger los diamantes y entrar en el Portal.');
    }
  };

  // 9. Mientras se cumpla un sensor (Nivel avanzado)
  Blockly.Blocks['craft_while_sensor'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔄 mientras')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite las acciones interiores mientras la condición del sensor siga siendo cierta.');
    }
  };

  // 10. Condicional Si
  Blockly.Blocks['craft_if'] = {
    init() {
      this.appendDummyInput()
        .appendField('❓ si')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Ejecuta los bloques interiores solo si se cumple el sensor.');
    }
  };

  // 11. Condicional Si / Si no
  Blockly.Blocks['craft_if_else'] = {
    init() {
      this.appendDummyInput()
        .appendField('🔀 si')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.appendStatementInput('ELSE').setCheck(null).appendField('si no');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Si se cumple el sensor ejecuta la primera rama; si no, la segunda.');
    }
  };

  // 12. Definir rutina reutilizable
  Blockly.Blocks['craft_define_fn'] = {
    init() {
      this.appendDummyInput()
        .appendField('⚡ Definir rutina')
        .appendField(new Blockly.FieldDropdown(ROUTINE_OPTIONS), 'NAME');
      this.appendStatementInput('BODY').setCheck(null).appendField('pasos');
      this.setColour(BLOCK_COLORS.functions);
      this.setTooltip('Crea una función reutilizable con varios pasos para llamarla con un solo bloque.');
    }
  };

  // 13. Ejecutar rutina
  Blockly.Blocks['craft_call_fn'] = {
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

export function createCraftTheme(Blockly) {
  return Blockly.Theme.defineTheme('craftcode', {
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: '#F9F7F1',
      toolboxBackgroundColour: '#1F2937',
      toolboxForegroundColour: '#FFFFFF',
      flyoutBackgroundColour: '#ECE7DC',
      flyoutForegroundColour: '#111827',
      flyoutOpacity: 0.98,
      scrollbarColour: '#6B7280',
      insertionMarkerColour: '#2EE6D6',
      insertionMarkerOpacity: 0.65
    },
    fontStyle: {
      family: 'Outfit, Inter, sans-serif',
      weight: '700',
      size: 13
    },
    startHats: true
  });
}

export function buildToolboxForLevel(level) {
  const allowed = level.allowedBlocks || [];
  const contents = [];
  const addBlock = (type) => {
    if (allowed.includes(type)) contents.push({ kind: 'block', type });
  };

  // Movimiento
  addBlock('craft_move_forward');
  addBlock('craft_turn_left');
  addBlock('craft_turn_right');

  // Acciones Minecraft
  if (allowed.includes('craft_mine') || allowed.includes('craft_place_bridge')) {
    contents.push({ kind: 'sep', gap: '14' });
    addBlock('craft_mine');
    addBlock('craft_place_bridge');
  }

  // Bucles
  if (allowed.includes('craft_repeat') || allowed.includes('craft_while_not_goal') || allowed.includes('craft_while_sensor')) {
    contents.push({ kind: 'sep', gap: '14' });
    addBlock('craft_repeat');
    addBlock('craft_while_not_goal');
    addBlock('craft_while_sensor');
  }

  // Condicionales
  if (allowed.includes('craft_if') || allowed.includes('craft_if_else')) {
    contents.push({ kind: 'sep', gap: '14' });
    addBlock('craft_if');
    addBlock('craft_if_else');
  }

  // Rutinas
  if (allowed.includes('craft_define_fn') || allowed.includes('craft_call_fn')) {
    contents.push({ kind: 'sep', gap: '14' });
    addBlock('craft_define_fn');
    addBlock('craft_call_fn');
  }

  return { kind: 'flyoutToolbox', contents };
}

export function resetWorkspaceToStarter(workspace, level) {
  workspace.clear();
  const startBlock = workspace.newBlock('craft_start');
  startBlock.initSvg();
  startBlock.render();
  startBlock.moveBy(24, 22);

  if (level && level.starterRoutine) {
    const fnBlock = workspace.newBlock('craft_define_fn');
    fnBlock.setFieldValue(level.starterRoutine, 'NAME');
    fnBlock.initSvg();
    fnBlock.render();
    fnBlock.moveBy(24, 175);
  }
}

export function countUsedBlocks(workspace) {
  if (!workspace) return 0;
  return workspace.getAllBlocks(false).filter(b => b.type !== 'craft_start').length;
}

function compileChain(firstBlock) {
  const nodes = [];
  let cur = firstBlock;
  while (cur) {
    const id = cur.id;
    switch (cur.type) {
      case 'craft_move_forward':
        nodes.push({ type: 'move', blockId: id });
        break;
      case 'craft_turn_left':
        nodes.push({ type: 'turnLeft', blockId: id });
        break;
      case 'craft_turn_right':
        nodes.push({ type: 'turnRight', blockId: id });
        break;
      case 'craft_mine':
        nodes.push({ type: 'mine', blockId: id });
        break;
      case 'craft_place_bridge':
        nodes.push({ type: 'bridge', blockId: id });
        break;
      case 'craft_repeat': {
        const times = Math.max(0, Math.min(99, parseInt(cur.getFieldValue('TIMES'), 10) || 1));
        const body = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'repeat', times, body, blockId: id });
        break;
      }
      case 'craft_while_not_goal': {
        const body = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'whileNotGoal', body, blockId: id });
        break;
      }
      case 'craft_while_sensor': {
        const sensor = cur.getFieldValue('SENSOR') || 'breakable_ahead';
        const body = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'whileSensor', sensor, body, blockId: id });
        break;
      }
      case 'craft_if': {
        const sensor = cur.getFieldValue('SENSOR') || 'path_ahead';
        const thenBody = compileChain(cur.getInputTargetBlock('DO'));
        nodes.push({ type: 'if', sensor, thenBody, elseBody: [], blockId: id });
        break;
      }
      case 'craft_if_else': {
        const sensor = cur.getFieldValue('SENSOR') || 'path_ahead';
        const thenBody = compileChain(cur.getInputTargetBlock('DO'));
        const elseBody = compileChain(cur.getInputTargetBlock('ELSE'));
        nodes.push({ type: 'if', sensor, thenBody, elseBody, blockId: id });
        break;
      }
      case 'craft_call_fn': {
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

export function compileWorkspaceToAST(workspace) {
  const topBlocks = workspace.getTopBlocks(true);
  const functions = {};
  let main = [];

  for (const block of topBlocks) {
    if (block.type === 'craft_start') {
      main = compileChain(block.getNextBlock());
    } else if (block.type === 'craft_define_fn') {
      const fnName = block.getFieldValue('NAME') || 'esquivar';
      functions[fnName] = compileChain(block.getInputTargetBlock('BODY'));
    }
  }

  if (main.length === 0) {
    const loose = topBlocks.find(b => b.type !== 'craft_start' && b.type !== 'craft_define_fn');
    if (loose) return { main: [], functions, hasUnconnectedBlocks: true };
  }

  return { main, functions, hasUnconnectedBlocks: false };
}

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
      const hasStart = workspace.getTopBlocks(false).some(b => b.type === 'craft_start');
      if (!hasStart) {
        const startBlock = workspace.newBlock('craft_start');
        startBlock.initSvg();
        startBlock.render();
        startBlock.moveBy(24, 22);
      }
      return;
    }
  } catch (_) {}
  resetWorkspaceToStarter(workspace, level);
}
