// ═══════════════════════════════════════════════════════════════════════
//  BLOXCODE — blocks.js
//  Bloques expertos de Google Blockly (estilo Scratch 3.0) con temática Roblox:
//   - Movimiento y Parkour: avanzar, girar, saltar 2 casillas
//   - Acciones Roblox: crear plataforma sobre vacío, hackear terminal / abrir puerta
//   - Variables y Operadores aritméticos (+, -, ×)
//   - Lógica booleana compuesta (Y, O, NO, comparaciones =, ≠, >, <, ≥, ≤)
//   - Control avanzado: repetir (expr), mientras NO Meta, mientras <cond>, si / si-no
//   - Mis Bloques: Funciones con parámetro numérico (n) y soporte de recursión
//  Compilación 100% segura a AST (sin eval).
// ═══════════════════════════════════════════════════════════════════════

export const SENSOR_OPTIONS = [
  ['hay camino adelante',         'path_ahead'],
  ['hay camino a la derecha',     'path_right'],
  ['hay camino a la izquierda',   'path_left'],
  ['hay vacío adelante',          'void_ahead'],
  ['hay láser saltable adelante', 'laser_low_ahead'],
  ['puedo saltar adelante',       'can_jump'],
  ['hay puerta cerrada adelante', 'door_ahead'],
  ['hay barrera láser adelante',  'barrier_ahead'],
  ['hay muro adelante',           'wall_ahead'],
  ['estoy en terminal',           'on_terminal'],
  ['hay terminal adelante',       'terminal_ahead'],
  ['hay baliza cyan adelante',    'beacon_ahead'],
  ['hay baliza magenta adelante', 'magenta_ahead'],
  ['tengo tarjeta llave',         'has_key']
];

export const VAR_SET_OPTIONS = [
  ['contador', 'contador'],
  ['pasos',    'pasos']
];

export const VAR_GET_OPTIONS = [
  ['contador',         'contador'],
  ['pasos',            'pasos'],
  ['parámetro n',      'n'],
  ['robux restantes',  'robux_left'],
  ['llaves',           'keys']
];

export const ROUTINE_OPTIONS = [
  ['rutina_A', 'rutina_A'],
  ['rutina_B', 'rutina_B'],
  ['rutina_C', 'rutina_C']
];

export const COMPARE_OPTIONS = [
  ['=',  '=='],
  ['≠',  '!='],
  ['>',  '>'],
  ['<',  '<'],
  ['≥',  '>='],
  ['≤',  '<='],
];

export const MATH_OPTIONS = [
  ['+', '+'],
  ['−', '-'],
  ['×', '*']
];

export const LOGIC_OP_OPTIONS = [
  ['Y', 'AND'],
  ['O', 'OR']
];

export const SENSOR_LABELS = Object.fromEntries(SENSOR_OPTIONS.map(([label, val]) => [val, label]));

const BLOCK_COLORS = {
  event:     '#00A2FF', // Azul Roblox Studio
  motion:    '#2563EB', // Azul Obby
  action:    '#F59E0B', // Dorado Robux / Ingeniería
  control:   '#D97706', // Ámbar Control Scratch
  logic:     '#10B981', // Verde Operadores Scratch
  sensors:   '#06B6D4', // Cyan Sensores Scratch
  variables: '#EA580C', // Naranja Variables Scratch
  functions: '#DB2777'  // Rosa Mis Bloques Scratch
};

let blocksRegistered = false;

export function registerBloxBlocks(Blockly) {
  if (blocksRegistered || !Blockly) return;
  blocksRegistered = true;

  // 1. Bloque de Inicio
  Blockly.Blocks['roblox_start'] = {
    init() {
      this.appendDummyInput()
        .appendField('🟦 Al iniciar experiencia Roblox');
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.event);
      this.setTooltip('Punto de inicio de tu script en BloxCode. Conecta tus bloques debajo.');
      this.setDeletable(false);
      this.setMovable(true);
    }
  };

  // 2. Avanzar
  Blockly.Blocks['roblox_move_forward'] = {
    init() {
      this.appendDummyInput().appendField('👣 avanzar');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Avanza 1 casilla hacia adelante.');
    }
  };

  // 3. Girar a la izquierda
  Blockly.Blocks['roblox_turn_left'] = {
    init() {
      this.appendDummyInput().appendField('↺ girar izquierda');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira 90° hacia la izquierda.');
    }
  };

  // 4. Girar a la derecha
  Blockly.Blocks['roblox_turn_right'] = {
    init() {
      this.appendDummyInput().appendField('↻ girar derecha');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Gira 90° hacia la derecha.');
    }
  };

  // 5. Saltar 2 casillas (sobre láser bajo / vacío / suelo)
  Blockly.Blocks['roblox_jump'] = {
    init() {
      this.appendDummyInput().appendField('🦘 saltar (2 casillas)');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.motion);
      this.setTooltip('Salta por encima de 1 casilla (láser bajo rojo o vacío) y aterriza 2 casillas adelante.');
    }
  };

  // 6. Crear plataforma sobre vacío adelante
  Blockly.Blocks['roblox_place_pad'] = {
    init() {
      this.appendDummyInput().appendField('🟦 crear plataforma');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.action);
      this.setTooltip('Crea una plataforma energética sobre el vacío que tienes justo delante.');
    }
  };

  // 7. Hackear terminal / abrir puerta cerrada
  Blockly.Blocks['roblox_activate'] = {
    init() {
      this.appendDummyInput().appendField('⚡ hackear / abrir');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.action);
      this.setTooltip('Si estás en (o frente a) un Terminal, alterna las barreras láser. Si hay una puerta cerrada delante y tienes tarjeta llave, la abre.');
    }
  };

  // 8. Repetir (expr numérica) veces
  Blockly.Blocks['roblox_repeat'] = {
    init() {
      this.appendValueInput('TIMES')
        .setCheck('Number')
        .appendField('🔁 repetir');
      this.appendDummyInput()
        .appendField('veces');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite los bloques interiores el número de veces indicado (acepta números, variables o el parámetro n).');
    }
  };

  // 9. Mientras NO llegue a la Meta
  Blockly.Blocks['roblox_while_not_goal'] = {
    init() {
      this.appendDummyInput().appendField('🌀 mientras NO llegue a la Meta');
      this.appendStatementInput('DO').setCheck(null).appendField('hacer');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite los bloques interiores hasta recoger todos los Robux y llegar a la Meta.');
    }
  };

  // 10. Mientras <condición booleana>
  Blockly.Blocks['roblox_while_cond'] = {
    init() {
      this.appendValueInput('COND')
        .setCheck('Boolean')
        .appendField('🔄 mientras');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Repite mientras la condición (sensor, comparación o lógica Y/O/NO) sea verdadera.');
    }
  };

  // 11. Condicional Si <condición>
  Blockly.Blocks['roblox_if'] = {
    init() {
      this.appendValueInput('COND')
        .setCheck('Boolean')
        .appendField('❓ si');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Ejecuta los bloques interiores solo si la condición es verdadera.');
    }
  };

  // 12. Condicional Si <condición> / Si no
  Blockly.Blocks['roblox_if_else'] = {
    init() {
      this.appendValueInput('COND')
        .setCheck('Boolean')
        .appendField('🔀 si');
      this.appendStatementInput('DO')
        .setCheck(null)
        .appendField('hacer');
      this.appendStatementInput('ELSE')
        .setCheck(null)
        .appendField('si no');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.control);
      this.setTooltip('Ejecuta la primera rama si la condición es verdadera; si no, ejecuta la segunda.');
    }
  };

  // 13. Sensor booleano
  Blockly.Blocks['roblox_sensor'] = {
    init() {
      this.appendDummyInput()
        .appendField('📡')
        .appendField(new Blockly.FieldDropdown(SENSOR_OPTIONS), 'SENSOR');
      this.setOutput(true, 'Boolean');
      this.setColour(BLOCK_COLORS.sensors);
      this.setTooltip('Comprueba el entorno alrededor de tu avatar Roblox.');
    }
  };

  // 14. Operador lógico Y / O
  Blockly.Blocks['roblox_logic_op'] = {
    init() {
      this.appendValueInput('A').setCheck('Boolean');
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown(LOGIC_OP_OPTIONS), 'OP');
      this.appendValueInput('B').setCheck('Boolean');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Combina dos condiciones con Y (ambas ciertas) u O (al menos una cierta).');
    }
  };

  // 15. Negación lógica NO
  Blockly.Blocks['roblox_logic_not'] = {
    init() {
      this.appendValueInput('A')
        .setCheck('Boolean')
        .appendField('NO');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Invierte una condición: verdadero pasa a falso y viceversa.');
    }
  };

  // 16. Comparación numérica
  Blockly.Blocks['roblox_compare'] = {
    init() {
      this.appendValueInput('A').setCheck('Number');
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown(COMPARE_OPTIONS), 'OP');
      this.appendValueInput('B').setCheck('Number');
      this.setInputsInline(true);
      this.setOutput(true, 'Boolean');
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Compara dos valores numéricos o variables.');
    }
  };

  // 17. Fijar variable
  Blockly.Blocks['roblox_set_var'] = {
    init() {
      this.appendValueInput('VAL')
        .setCheck('Number')
        .appendField('📦 fijar')
        .appendField(new Blockly.FieldDropdown(VAR_SET_OPTIONS), 'VAR')
        .appendField('a');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.variables);
      this.setTooltip('Asigna un valor numérico inicial a la variable.');
    }
  };

  // 18. Cambiar variable en delta
  Blockly.Blocks['roblox_change_var'] = {
    init() {
      this.appendValueInput('DELTA')
        .setCheck('Number')
        .appendField('📦 cambiar')
        .appendField(new Blockly.FieldDropdown(VAR_SET_OPTIONS), 'VAR')
        .appendField('en');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.variables);
      this.setTooltip('Suma (o resta si es negativo) una cantidad a la variable.');
    }
  };

  // 19. Número literal
  Blockly.Blocks['roblox_number'] = {
    init() {
      this.appendDummyInput()
        .appendField(new Blockly.FieldNumber(1, -99, 99, 1), 'NUM');
      this.setOutput(true, 'Number');
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Valor numérico entero.');
    }
  };

  // 20. Leer variable o parámetro n
  Blockly.Blocks['roblox_get_var'] = {
    init() {
      this.appendDummyInput()
        .appendField('📊')
        .appendField(new Blockly.FieldDropdown(VAR_GET_OPTIONS), 'VAR');
      this.setOutput(true, 'Number');
      this.setColour(BLOCK_COLORS.variables);
      this.setTooltip('Devuelve el valor actual de la variable, parámetro n, Robux restantes o llaves.');
    }
  };

  // 21. Operador aritmético (+, -, ×)
  Blockly.Blocks['roblox_math_op'] = {
    init() {
      this.appendValueInput('A').setCheck('Number');
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown(MATH_OPTIONS), 'OP');
      this.appendValueInput('B').setCheck('Number');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(BLOCK_COLORS.logic);
      this.setTooltip('Realiza una suma, resta o multiplicación entre dos valores.');
    }
  };

  // 22. Definir función con parámetro n
  Blockly.Blocks['roblox_define_fn'] = {
    init() {
      this.appendDummyInput()
        .appendField('🧩 Definir')
        .appendField(new Blockly.FieldDropdown(ROUTINE_OPTIONS), 'NAME')
        .appendField('(parámetro n)');
      this.appendStatementInput('BODY')
        .setCheck(null)
        .appendField('pasos');
      this.setColour(BLOCK_COLORS.functions);
      this.setTooltip('Crea una función reutilizable que recibe un número "n" (puede incluso llamarse a sí misma).');
    }
  };

  // 23. Llamar función con argumento
  Blockly.Blocks['roblox_call_fn'] = {
    init() {
      this.appendValueInput('ARG')
        .setCheck('Number')
        .appendField('▶ llamar')
        .appendField(new Blockly.FieldDropdown(ROUTINE_OPTIONS), 'NAME')
        .appendField('con n =');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(BLOCK_COLORS.functions);
      this.setTooltip('Ejecuta la función pasándole el valor indicado como parámetro n.');
    }
  };
}

export function createBloxTheme(Blockly) {
  return Blockly.Theme.defineTheme('bloxcode', {
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: '#F1F5F9',
      toolboxBackgroundColour: '#0F172A',
      toolboxForegroundColour: '#FFFFFF',
      flyoutBackgroundColour: '#E2E8F0',
      flyoutForegroundColour: '#0F172A',
      flyoutOpacity: 0.98,
      scrollbarColour: '#64748B',
      insertionMarkerColour: '#00A2FF',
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

// Helper para crear bloques del toolbox con shadow inputs cómodos (estilo Scratch)
function numShadow(val) {
  return { shadow: { type: 'roblox_number', fields: { NUM: val } } };
}
function sensorShadow(sensor = 'path_ahead') {
  return { shadow: { type: 'roblox_sensor', fields: { SENSOR: sensor } } };
}

export function buildToolboxForLevel(level) {
  const allowed = level.allowedBlocks || [];
  const has = (type) => allowed.includes(type);
  const contents = [];

  const pushBlock = (type, extra = {}) => {
    if (has(type)) contents.push({ kind: 'block', type, ...extra });
  };

  // Movimiento & Parkour
  pushBlock('roblox_move_forward');
  pushBlock('roblox_turn_left');
  pushBlock('roblox_turn_right');
  pushBlock('roblox_jump');

  // Acciones Roblox
  if (has('roblox_place_pad') || has('roblox_activate')) {
    contents.push({ kind: 'sep', gap: '12' });
    pushBlock('roblox_place_pad');
    pushBlock('roblox_activate');
  }

  // Control
  if (has('roblox_repeat') || has('roblox_while_not_goal') || has('roblox_while_cond') || has('roblox_if') || has('roblox_if_else')) {
    contents.push({ kind: 'sep', gap: '12' });
    pushBlock('roblox_repeat', { inputs: { TIMES: numShadow(3) } });
    pushBlock('roblox_while_not_goal');
    pushBlock('roblox_while_cond', { inputs: { COND: sensorShadow('path_ahead') } });
    pushBlock('roblox_if', { inputs: { COND: sensorShadow('void_ahead') } });
    pushBlock('roblox_if_else', { inputs: { COND: sensorShadow('path_ahead') } });
  }

  // Sensores y Lógica Booleana
  if (has('roblox_sensor') || has('roblox_logic_op') || has('roblox_logic_not') || has('roblox_compare')) {
    contents.push({ kind: 'sep', gap: '12' });
    pushBlock('roblox_sensor');
    pushBlock('roblox_logic_op', {
      inputs: {
        A: sensorShadow('path_ahead'),
        B: sensorShadow('path_right')
      }
    });
    pushBlock('roblox_logic_not', { inputs: { A: sensorShadow('path_ahead') } });
    pushBlock('roblox_compare', {
      inputs: {
        A: { shadow: { type: 'roblox_get_var', fields: { VAR: 'contador' } } },
        B: numShadow(0)
      }
    });
  }

  // Variables y Aritmética
  if (has('roblox_set_var') || has('roblox_change_var') || has('roblox_get_var') || has('roblox_math_op') || has('roblox_number')) {
    contents.push({ kind: 'sep', gap: '12' });
    pushBlock('roblox_set_var', { inputs: { VAL: numShadow(1) } });
    pushBlock('roblox_change_var', { inputs: { DELTA: numShadow(1) } });
    pushBlock('roblox_get_var');
    pushBlock('roblox_math_op', { inputs: { A: numShadow(1), B: numShadow(1) } });
    pushBlock('roblox_number');
  }

  // Funciones con parámetro (Mis Bloques)
  if (has('roblox_define_fn') || has('roblox_call_fn')) {
    contents.push({ kind: 'sep', gap: '12' });
    pushBlock('roblox_define_fn');
    pushBlock('roblox_call_fn', { inputs: { ARG: numShadow(3) } });
  }

  return { kind: 'flyoutToolbox', contents };
}

export function resetWorkspaceToStarter(workspace, level) {
  workspace.clear();
  const startBlock = workspace.newBlock('roblox_start');
  startBlock.initSvg();
  startBlock.render();
  startBlock.moveBy(24, 22);

  if (level && level.starterRoutine) {
    const fnBlock = workspace.newBlock('roblox_define_fn');
    fnBlock.setFieldValue(level.starterRoutine, 'NAME');
    fnBlock.initSvg();
    fnBlock.render();
    fnBlock.moveBy(24, 185);
  }
}

/**
 * Cuenta bloques usados excluyendo el bloque de inicio y los shadow blocks
 * por defecto (números o sensores sombra), pero contando bloques reales añadidos.
 */
export function countUsedBlocks(workspace) {
  if (!workspace) return 0;
  return workspace.getAllBlocks(false).filter(b => b.type !== 'roblox_start' && !b.isShadow()).length;
}

function compileExpr(block, defaultNode) {
  if (!block) return defaultNode;
  const id = block.id;
  switch (block.type) {
    case 'roblox_number':
      return { type: 'number', value: Number(block.getFieldValue('NUM')) || 0, blockId: id };
    case 'roblox_get_var':
      return { type: 'getVar', name: block.getFieldValue('VAR') || 'contador', blockId: id };
    case 'roblox_math_op':
      return {
        type: 'mathOp',
        op: block.getFieldValue('OP') || '+',
        a: compileExpr(block.getInputTargetBlock('A'), { type: 'number', value: 0 }),
        b: compileExpr(block.getInputTargetBlock('B'), { type: 'number', value: 0 }),
        blockId: id
      };
    case 'roblox_sensor':
      return { type: 'sensor', sensor: block.getFieldValue('SENSOR') || 'path_ahead', blockId: id };
    case 'roblox_logic_op':
      return {
        type: 'logicOp',
        op: block.getFieldValue('OP') || 'AND',
        a: compileExpr(block.getInputTargetBlock('A'), { type: 'bool', value: false }),
        b: compileExpr(block.getInputTargetBlock('B'), { type: 'bool', value: false }),
        blockId: id
      };
    case 'roblox_logic_not':
      return {
        type: 'logicNot',
        a: compileExpr(block.getInputTargetBlock('A'), { type: 'bool', value: false }),
        blockId: id
      };
    case 'roblox_compare':
      return {
        type: 'compare',
        op: block.getFieldValue('OP') || '==',
        a: compileExpr(block.getInputTargetBlock('A'), { type: 'number', value: 0 }),
        b: compileExpr(block.getInputTargetBlock('B'), { type: 'number', value: 0 }),
        blockId: id
      };
    default:
      return defaultNode;
  }
}

function compileChain(firstBlock) {
  const nodes = [];
  let cur = firstBlock;
  while (cur) {
    const id = cur.id;
    switch (cur.type) {
      case 'roblox_move_forward':
        nodes.push({ type: 'move', blockId: id });
        break;
      case 'roblox_turn_left':
        nodes.push({ type: 'turnLeft', blockId: id });
        break;
      case 'roblox_turn_right':
        nodes.push({ type: 'turnRight', blockId: id });
        break;
      case 'roblox_jump':
        nodes.push({ type: 'jump', blockId: id });
        break;
      case 'roblox_place_pad':
        nodes.push({ type: 'placePad', blockId: id });
        break;
      case 'roblox_activate':
        nodes.push({ type: 'activate', blockId: id });
        break;
      case 'roblox_set_var':
        nodes.push({
          type: 'setVar',
          name: cur.getFieldValue('VAR') || 'contador',
          val: compileExpr(cur.getInputTargetBlock('VAL'), { type: 'number', value: 0 }),
          blockId: id
        });
        break;
      case 'roblox_change_var':
        nodes.push({
          type: 'changeVar',
          name: cur.getFieldValue('VAR') || 'contador',
          delta: compileExpr(cur.getInputTargetBlock('DELTA'), { type: 'number', value: 1 }),
          blockId: id
        });
        break;
      case 'roblox_repeat':
        nodes.push({
          type: 'repeat',
          times: compileExpr(cur.getInputTargetBlock('TIMES'), { type: 'number', value: 1 }),
          body: compileChain(cur.getInputTargetBlock('DO')),
          blockId: id
        });
        break;
      case 'roblox_while_not_goal':
        nodes.push({
          type: 'whileNotGoal',
          body: compileChain(cur.getInputTargetBlock('DO')),
          blockId: id
        });
        break;
      case 'roblox_while_cond':
        nodes.push({
          type: 'whileCond',
          cond: compileExpr(cur.getInputTargetBlock('COND'), { type: 'bool', value: false }),
          body: compileChain(cur.getInputTargetBlock('DO')),
          blockId: id
        });
        break;
      case 'roblox_if':
        nodes.push({
          type: 'if',
          cond: compileExpr(cur.getInputTargetBlock('COND'), { type: 'bool', value: false }),
          thenBody: compileChain(cur.getInputTargetBlock('DO')),
          elseBody: [],
          blockId: id
        });
        break;
      case 'roblox_if_else':
        nodes.push({
          type: 'if',
          cond: compileExpr(cur.getInputTargetBlock('COND'), { type: 'bool', value: false }),
          thenBody: compileChain(cur.getInputTargetBlock('DO')),
          elseBody: compileChain(cur.getInputTargetBlock('ELSE')),
          blockId: id
        });
        break;
      case 'roblox_call_fn':
        nodes.push({
          type: 'callFn',
          name: cur.getFieldValue('NAME') || 'rutina_A',
          arg: compileExpr(cur.getInputTargetBlock('ARG'), { type: 'number', value: 1 }),
          blockId: id
        });
        break;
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
    if (block.type === 'roblox_start') {
      main = compileChain(block.getNextBlock());
    } else if (block.type === 'roblox_define_fn') {
      const fnName = block.getFieldValue('NAME') || 'rutina_A';
      functions[fnName] = compileChain(block.getInputTargetBlock('BODY'));
    }
  }

  if (main.length === 0) {
    const loose = topBlocks.find(b => b.type !== 'roblox_start' && b.type !== 'roblox_define_fn');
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
      const hasStart = workspace.getTopBlocks(false).some(b => b.type === 'roblox_start');
      if (!hasStart) resetWorkspaceToStarter(workspace, level);
      return;
    }
  } catch (_) {}
  resetWorkspaceToStarter(workspace, level);
}
