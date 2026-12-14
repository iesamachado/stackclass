// ═══════════════════════════════════════════════════════════════════════
//  BLOXCODE — engine.js
//  Simulador Experto Roblox paso a paso:
//   - Saltar 2 casillas sobre láseres bajos (J) y vacíos (V)
//   - Crear plataformas energéticas (=) sobre el vacío (V)
//   - Recoger tarjetas llave (K) y abrir puertas cerradas (G)
//   - Hackear terminales (H) para alternar barreras láser altas (X <-> x)
//   - Teletransportadores cuánticos (1 <-> 2, 3 <-> 4) y Balizas (C, M)
//   - Variables (contador, pasos), expresiones, lógica (Y/O/NO) y recursión (n)
//  + Renderizado 2D estilo Roblox Studio / Obby con studs y animaciones.
// ═══════════════════════════════════════════════════════════════════════

import { findTile, countTiles } from './levels.js';

export const DIRS = [
  { dx: 0,  dy: -1, name: 'Norte' }, // 0
  { dx: 1,  dy: 0,  name: 'Este'  }, // 1
  { dx: 0,  dy: 1,  name: 'Sur'   }, // 2
  { dx: -1, dy: 0,  name: 'Oeste' }  // 3
];

export const WALKABLE_TILES = new Set(['.', 'S', 'F', 'R', 'K', 'H', 'h', 'C', 'M', '1', '2', '3', '4', '=', 'x']);
export const JUMPABLE_OVER  = new Set(['.', 'S', 'F', 'R', 'K', 'H', 'h', 'C', 'M', '1', '2', '3', '4', '=', 'x', 'J', 'V']);

const TELEPORT_PAIRS = { '1': '2', '2': '1', '3': '4', '4': '3' };

const BIOME_PALETTES = {
  obby:      { bg: '#0EA5E9', floor: '#E2E8F0', floorAlt: '#CBD5E1', wall: '#1E293B', wallHi: '#334155', stud: 'rgba(15,23,42,0.12)', pad: '#38BDF8', accent: '#00A2FF' },
  tower:     { bg: '#3B0764', floor: '#F3E8FF', floorAlt: '#E9D5FF', wall: '#581C87', wallHi: '#7E22CE', stud: 'rgba(88,28,135,0.15)', pad: '#A855F7', accent: '#C084FC' },
  teleport:  { bg: '#082F49', floor: '#CFFAFE', floorAlt: '#A5F3FC', wall: '#0E7490', wallHi: '#06B6D4', stud: 'rgba(8,47,73,0.14)',   pad: '#22D3EE', accent: '#06B6D4' },
  tycoon:    { bg: '#14532D', floor: '#DCFCE7', floorAlt: '#BBF7D0', wall: '#166534', wallHi: '#15803D', stud: 'rgba(20,83,45,0.14)',  pad: '#4ADE80', accent: '#22C55E' },
  jailbreak: { bg: '#172554', floor: '#DBEAFE', floorAlt: '#BFDBFE', wall: '#1E3A8A', wallHi: '#1D4ED8', stud: 'rgba(23,37,84,0.15)',  pad: '#60A5FA', accent: '#3B82F6' },
  doors:     { bg: '#291D16', floor: '#FDE68A', floorAlt: '#FCD34D', wall: '#451A03', wallHi: '#78350F', stud: 'rgba(69,26,3,0.16)',   pad: '#F59E0B', accent: '#D97706' },
  fruits:    { bg: '#0C4A6E', floor: '#FEF3C7', floorAlt: '#FDE68A', wall: '#0369A1', wallHi: '#0284C7', stud: 'rgba(12,74,110,0.14)', pad: '#38BDF8', accent: '#F97316' },
  bedwars:   { bg: '#1E1B4B', floor: '#E0E7FF', floorAlt: '#C7D2FE', wall: '#312E81', wallHi: '#4338CA', stud: 'rgba(30,27,75,0.15)',  pad: '#818CF8', accent: '#EF4444' },
  cyber:     { bg: '#090D16', floor: '#1E293B', floorAlt: '#263449', wall: '#020617', wallHi: '#0F172A', stud: 'rgba(56,189,248,0.16)',pad: '#00E5FF', accent: '#EC4899' },
  studio:    { bg: '#0F172A', floor: '#F8FAFC', floorAlt: '#E2E8F0', wall: '#1E293B', wallHi: '#00A2FF', stud: 'rgba(0,162,255,0.15)', pad: '#00A2FF', accent: '#FACC15' }
};

// ────────────────────────────────────────────────────────────────────────
//  AUDIO SYNTH ROBLOX (Web Audio API)
// ────────────────────────────────────────────────────────────────────────
class BloxAudio {
  constructor() {
    this.muted = false;
    this.ctx = null;
  }

  _ensureCtx() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.08, type = 'square', volume = 0.07, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  step()     { this.playTone(290, 0.045, 'triangle', 0.07); }
  turn()     { this.playTone(480, 0.04, 'square', 0.045); }
  jump()     { this.playTone(320, 0.06, 'sine', 0.1, 0); this.playTone(620, 0.11, 'sine', 0.09, 0.05); }
  pad()      { this.playTone(340, 0.06, 'triangle', 0.09, 0); this.playTone(510, 0.09, 'triangle', 0.08, 0.05); }
  hack()     { this.playTone(740, 0.05, 'square', 0.07, 0); this.playTone(980, 0.07, 'square', 0.07, 0.05); this.playTone(1240, 0.08, 'sine', 0.07, 0.1); }
  robux()    { this.playTone(880, 0.07, 'sine', 0.09, 0); this.playTone(1320, 0.13, 'sine', 0.09, 0.06); }
  key()      { this.playTone(660, 0.07, 'triangle', 0.09, 0); this.playTone(990, 0.12, 'triangle', 0.09, 0.06); }
  teleport() { this.playTone(520, 0.06, 'sine', 0.08, 0); this.playTone(780, 0.06, 'sine', 0.08, 0.04); this.playTone(1170, 0.12, 'sine', 0.08, 0.08); }
  bump()     { this.playTone(140, 0.16, 'sawtooth', 0.1, 0); this.playTone(95, 0.2, 'sawtooth', 0.09, 0.08); }
  victory()  {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this.playTone(n, i === 4 ? 0.34 : 0.1, 'square', 0.08, i * 0.085));
  }
}

export const bloxAudio = new BloxAudio();

// ────────────────────────────────────────────────────────────────────────
//  SIMULADOR PURO DE BLOXCODE (100% Verificable en Node.js)
// ────────────────────────────────────────────────────────────────────────
export class BloxSimulation {
  constructor(level) {
    this.level = level;
    this.baseGrid = level.grid;
    this.rows = this.baseGrid.length;
    this.cols = this.baseGrid[0].length;
    this.start = findTile(this.baseGrid, 'S');
    this.goal = findTile(this.baseGrid, 'F');
    this.totalRobux = countTiles(this.baseGrid, 'R');
    this.portals = this._indexPortals(this.baseGrid);
    this.reset();
  }

  _indexPortals(grid) {
    const map = {};
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const ch = grid[y][x];
        if (ch === '1' || ch === '2' || ch === '3' || ch === '4') {
          map[ch] = { x, y };
        }
      }
    }
    return map;
  }

  reset() {
    this.grid = this.baseGrid.map(row => row.split(''));
    this.x = this.start.x;
    this.y = this.start.y;
    this.dir = this.level.startDir;
    this.steps = 0;
    this.keys = 0;
    this.collectedRobux = 0;
    this.lasersToggled = false;
    this.vars = { contador: 0, pasos: 0 };
    this.paramStack = [0];
    this.status = 'idle'; // idle | running | won | failed
    this.failReason = null;
    this.visited = new Set([`${this.x},${this.y}`]);
  }

  get currentParamN() {
    return this.paramStack[this.paramStack.length - 1] ?? 0;
  }

  getTile(x, y) {
    if (y < 0 || y >= this.rows || x < 0 || x >= this.cols) return '#';
    return this.grid[y][x];
  }

  setTile(x, y, ch) {
    if (y >= 0 && y < this.rows && x >= 0 && x < this.cols) {
      this.grid[y][x] = ch;
    }
  }

  isWalkable(x, y) {
    return WALKABLE_TILES.has(this.getTile(x, y));
  }

  hasWon() {
    return this.x === this.goal.x && this.y === this.goal.y && this.collectedRobux >= this.totalRobux;
  }

  evaluateNumberExpr(expr) {
    if (!expr) return 0;
    switch (expr.type) {
      case 'number':
        return Number(expr.value) || 0;
      case 'getVar': {
        if (expr.name === 'n') return this.currentParamN;
        if (expr.name === 'robux_left') return Math.max(0, this.totalRobux - this.collectedRobux);
        if (expr.name === 'keys') return this.keys;
        return Number(this.vars[expr.name]) || 0;
      }
      case 'mathOp': {
        const a = this.evaluateNumberExpr(expr.a);
        const b = this.evaluateNumberExpr(expr.b);
        if (expr.op === '+') return a + b;
        if (expr.op === '-') return a - b;
        if (expr.op === '*') return a * b;
        return a;
      }
      default:
        return 0;
    }
  }

  evaluateSensor(sensor) {
    const ad = DIRS[this.dir];
    const ax = this.x + ad.dx;
    const ay = this.y + ad.dy;
    const aheadTile = this.getTile(ax, ay);
    const curTile = this.getTile(this.x, this.y);

    switch (sensor) {
      case 'path_ahead':
        return this.isWalkable(ax, ay);
      case 'path_right': {
        const rd = DIRS[(this.dir + 1) % 4];
        return this.isWalkable(this.x + rd.dx, this.y + rd.dy);
      }
      case 'path_left': {
        const ld = DIRS[(this.dir + 3) % 4];
        return this.isWalkable(this.x + ld.dx, this.y + ld.dy);
      }
      case 'void_ahead':
        return aheadTile === 'V';
      case 'laser_low_ahead':
        return aheadTile === 'J';
      case 'can_jump': {
        const lx = this.x + ad.dx * 2;
        const ly = this.y + ad.dy * 2;
        return JUMPABLE_OVER.has(aheadTile) && this.isWalkable(lx, ly);
      }
      case 'door_ahead':
        return aheadTile === 'G';
      case 'barrier_ahead':
        return aheadTile === 'X';
      case 'wall_ahead':
        return aheadTile === '#';
      case 'on_terminal':
        return curTile === 'H';
      case 'terminal_ahead':
        return aheadTile === 'H';
      case 'beacon_ahead':
        return aheadTile === 'C';
      case 'magenta_ahead':
        return aheadTile === 'M';
      case 'has_key':
        return this.keys > 0;
      default:
        return false;
    }
  }

  evaluateBoolExpr(expr) {
    if (!expr) return false;
    switch (expr.type) {
      case 'bool':
        return Boolean(expr.value);
      case 'sensor':
        return this.evaluateSensor(expr.sensor);
      case 'logicOp': {
        const a = this.evaluateBoolExpr(expr.a);
        if (expr.op === 'AND') return a && this.evaluateBoolExpr(expr.b);
        if (expr.op === 'OR')  return a || this.evaluateBoolExpr(expr.b);
        return false;
      }
      case 'logicNot':
        return !this.evaluateBoolExpr(expr.a);
      case 'compare': {
        const a = this.evaluateNumberExpr(expr.a);
        const b = this.evaluateNumberExpr(expr.b);
        switch (expr.op) {
          case '==': return a === b;
          case '!=': return a !== b;
          case '>':  return a > b;
          case '<':  return a < b;
          case '>=': return a >= b;
          case '<=': return a <= b;
          default:   return false;
        }
      }
      default:
        return false;
    }
  }

  _enterTile(nx, ny) {
    this.x = nx;
    this.y = ny;
    this.visited.add(`${this.x},${this.y}`);

    const tile = this.getTile(nx, ny);
    let gotRobux = false;
    let gotKey = false;
    let teleportedTo = null;

    if (tile === 'R') {
      this.setTile(nx, ny, '.');
      this.collectedRobux++;
      gotRobux = true;
    } else if (tile === 'K') {
      this.setTile(nx, ny, '.');
      this.keys++;
      gotKey = true;
    } else if (TELEPORT_PAIRS[tile]) {
      const targetChar = TELEPORT_PAIRS[tile];
      const dest = this.portals[targetChar];
      if (dest) {
        this.x = dest.x;
        this.y = dest.y;
        this.visited.add(`${this.x},${this.y}`);
        teleportedTo = { fromX: nx, fromY: ny, toX: dest.x, toY: dest.y, portal: tile };
      }
    }

    if (this.hasWon()) {
      this.status = 'won';
    }

    return { gotRobux, gotKey, teleportedTo, won: this.status === 'won' };
  }

  moveForward() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (!this.isWalkable(nx, ny)) {
      this.status = 'failed';
      const obstacleMsg = tile === 'V'
        ? 'el vacío del Obby 🕳️. Usa "🟦 crear plataforma" o "🦘 saltar (2 casillas)".'
        : tile === 'J'
          ? 'un láser bajo rojo ⚡. ¡Solo puedes cruzarlo con "🦘 saltar (2 casillas)"!'
          : tile === 'G'
            ? 'una puerta blindada 🔒. Recoge una Tarjeta Llave 💳 y usa "⚡ hackear / abrir" delante.'
            : tile === 'X'
              ? 'una barrera láser de alta seguridad 🚧. ¡Busca un Terminal 💻 y usa "⚡ hackear / abrir" para apagarla!'
              : 'un muro sólido Roblox 🧱. Gira antes de avanzar.';
      this.failReason = `¡Oof! Has chocado contra ${obstacleMsg}`;
      return { ok: false, tile, x: this.x, y: this.y };
    }

    const effects = this._enterTile(nx, ny);
    return { ok: true, tile, x: this.x, y: this.y, ...effects };
  }

  jumpForward() {
    const d = DIRS[this.dir];
    const mx = this.x + d.dx;
    const my = this.y + d.dy;
    const lx = this.x + d.dx * 2;
    const ly = this.y + d.dy * 2;
    const midTile = this.getTile(mx, my);
    const landTile = this.getTile(lx, ly);
    this.steps++;

    if (!JUMPABLE_OVER.has(midTile)) {
      this.status = 'failed';
      this.failReason = midTile === 'X'
        ? '¡No puedes saltar una barrera láser alta 🚧! Hackea el Terminal 💻 primero.'
        : midTile === 'G'
          ? '¡No puedes saltar una puerta cerrada 🔒! Ábrela con una llave y "⚡ hackear / abrir".'
          : '¡No puedes saltar a través de un muro sólido 🧱!';
      return { ok: false, x: this.x, y: this.y };
    }

    if (!this.isWalkable(lx, ly)) {
      this.status = 'failed';
      this.failReason = landTile === 'V'
        ? '¡Has caído al vacío al aterrizar! El salto cubre exactamente 2 casillas.'
        : landTile === 'J'
          ? '¡Aterrizaste sobre un láser bajo! Calcula bien la distancia del salto (2 casillas).'
          : '¡La casilla de aterrizaje a 2 pasos está bloqueada!';
      return { ok: false, x: this.x, y: this.y };
    }

    const fromX = this.x;
    const fromY = this.y;
    const effects = this._enterTile(lx, ly);
    return { ok: true, fromX, fromY, landX: lx, landY: ly, x: this.x, y: this.y, ...effects };
  }

  placePadAhead() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (tile !== 'V') {
      this.status = 'failed';
      this.failReason = tile === 'J'
        ? '⚡ No se puede crear plataforma sobre un láser bajo rojo. ¡Tienes que saltarlo con "🦘 saltar"!'
        : '🟦 Solo puedes crear una plataforma cuando hay vacío 🕳️ justo delante. Usa "si hay vacío adelante".';
      return { ok: false, x: nx, y: ny, tile };
    }

    this.setTile(nx, ny, '=');
    return { ok: true, x: nx, y: ny, tile: '=' };
  }

  activateAction() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const curTile = this.getTile(this.x, this.y);
    const aheadTile = this.getTile(nx, ny);
    this.steps++;

    // 1. Abrir puerta cerrada delante si tiene llave
    if (aheadTile === 'G') {
      if (this.keys <= 0) {
        this.status = 'failed';
        this.failReason = '🔒 Necesitas una Tarjeta Llave 💳 antes de abrir esta puerta cerrada.';
        return { ok: false, kind: 'door', x: nx, y: ny };
      }
      this.keys--;
      this.setTile(nx, ny, '.');
      return { ok: true, kind: 'door', x: nx, y: ny };
    }

    // 2. Hackear terminal en la casilla actual o justo delante -> alterna todas las barreras X <-> x
    if (curTile === 'H' || curTile === 'h' || aheadTile === 'H' || aheadTile === 'h') {
      const tx = (curTile === 'H' || curTile === 'h') ? this.x : nx;
      const ty = (curTile === 'H' || curTile === 'h') ? this.y : ny;
      const toggledCoords = [];
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (this.grid[y][x] === 'X') {
            this.grid[y][x] = 'x';
            toggledCoords.push({ x, y, active: false });
          } else if (this.grid[y][x] === 'x') {
            this.grid[y][x] = 'X';
            toggledCoords.push({ x, y, active: true });
          }
        }
      }
      this.lasersToggled = !this.lasersToggled;
      this.setTile(tx, ty, this.getTile(tx, ty) === 'H' ? 'h' : 'H');
      return { ok: true, kind: 'terminal', x: tx, y: ty, toggledCount: toggledCoords.length };
    }

    this.status = 'failed';
    this.failReason = '⚡ No hay ninguna puerta cerrada delante ni estás en un Terminal 💻 para hackear.';
    return { ok: false, kind: 'none', x: nx, y: ny };
  }

  turnLeft() {
    this.dir = (this.dir + 3) % 4;
    this.steps++;
    return { ok: true, dir: this.dir };
  }

  turnRight() {
    this.dir = (this.dir + 1) % 4;
    this.steps++;
    return { ok: true, dir: this.dir };
  }

  *createStepper(ast, maxOps = 2500) {
    const functions = ast.functions || {};
    let ops = 0;

    const checkLimit = () => {
      ops++;
      if (ops > maxOps) {
        this.status = 'failed';
        this.failReason = '¡Bucle infinito detectado! 🌀 Tu script superó el límite de operaciones sin llegar a la Meta.';
        return false;
      }
      return true;
    };

    const self = this;

    function* execList(nodes, depth) {
      if (depth > 28) {
        self.status = 'failed';
        self.failReason = '¡Stack Overflow! Demasiadas llamadas recursivas anidadas (>28). Revisa el caso base (ej. si n > 0).';
        yield { action: 'error', failReason: self.failReason };
        return;
      }

      for (const node of nodes) {
        if (self.status === 'won' || self.status === 'failed') return;
        if (!checkLimit()) {
          yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
          return;
        }

        if (node.type === 'move') {
          const res = self.moveForward();
          yield { action: 'move', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok || res.won) return;
        } else if (node.type === 'jump') {
          const res = self.jumpForward();
          yield { action: 'jump', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok || res.won) return;
        } else if (node.type === 'placePad') {
          const res = self.placePadAhead();
          yield { action: 'placePad', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok) return;
        } else if (node.type === 'activate') {
          const res = self.activateAction();
          yield { action: 'activate', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok) return;
        } else if (node.type === 'turnLeft') {
          const res = self.turnLeft();
          yield { action: 'turnLeft', blockId: node.blockId, ...res };
        } else if (node.type === 'turnRight') {
          const res = self.turnRight();
          yield { action: 'turnRight', blockId: node.blockId, ...res };
        } else if (node.type === 'setVar') {
          const val = Math.trunc(self.evaluateNumberExpr(node.val));
          self.vars[node.name] = val;
          yield { action: 'var', blockId: node.blockId, name: node.name, value: val };
        } else if (node.type === 'changeVar') {
          const delta = Math.trunc(self.evaluateNumberExpr(node.delta));
          self.vars[node.name] = (self.vars[node.name] || 0) + delta;
          yield { action: 'var', blockId: node.blockId, name: node.name, value: self.vars[node.name], delta };
        } else if (node.type === 'repeat') {
          const count = Math.max(0, Math.min(200, Math.trunc(self.evaluateNumberExpr(node.times))));
          for (let i = 0; i < count; i++) {
            if (self.status === 'won' || self.status === 'failed') return;
            yield* execList(node.body || [], depth);
          }
        } else if (node.type === 'whileNotGoal') {
          let guard = 0;
          while (!self.hasWon() && self.status !== 'failed') {
            guard++;
            if (guard > 500 || !checkLimit()) {
              self.status = 'failed';
              self.failReason = '¡Bucle "mientras NO llegue a la Meta" infinito! Revisa tus giros y sensores.';
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            yield* execList(node.body || [], depth);
            if ((node.body || []).length === 0) break;
          }
        } else if (node.type === 'whileCond') {
          let guard = 0;
          while (self.status !== 'won' && self.status !== 'failed') {
            const ok = self.evaluateBoolExpr(node.cond);
            yield { action: 'cond', blockId: node.blockId, result: ok };
            if (!ok) break;
            guard++;
            if (guard > 250 || !checkLimit()) {
              self.status = 'failed';
              self.failReason = '¡Bucle "mientras <condición>" infinito! La condición nunca pasó a ser falsa.';
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            yield* execList(node.body || [], depth);
            if ((node.body || []).length === 0) break;
          }
        } else if (node.type === 'if') {
          const ok = self.evaluateBoolExpr(node.cond);
          yield { action: 'cond', blockId: node.blockId, result: ok };
          if (ok) {
            yield* execList(node.thenBody || [], depth);
          } else if (node.elseBody && node.elseBody.length > 0) {
            yield* execList(node.elseBody, depth);
          }
        } else if (node.type === 'callFn') {
          const fnBody = functions[node.name];
          const argVal = Math.trunc(self.evaluateNumberExpr(node.arg));
          if (!fnBody || fnBody.length === 0) {
            self.status = 'failed';
            self.failReason = `La función "${node.name}" está vacía o no está definida. Usa "🧩 Definir ${node.name} (parámetro n)".`;
            yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
            return;
          }
          yield { action: 'callFn', blockId: node.blockId, fnName: node.name, argVal };
          self.paramStack.push(argVal);
          try {
            yield* execList(fnBody, depth + 1);
          } finally {
            self.paramStack.pop();
          }
        }
      }
    }

    this.status = 'running';
    yield* execList(ast.main || [], 0);

    if (this.status !== 'won' && this.status !== 'failed') {
      if (this.x === this.goal.x && this.y === this.goal.y && this.collectedRobux < this.totalRobux) {
        this.status = 'failed';
        this.failReason = `💰 Llegaste a la Meta, pero te faltan Robux (${this.collectedRobux}/${this.totalRobux}). ¡Recógelos todos primero!`;
      } else {
        this.status = 'failed';
        this.failReason = `Tu script terminó sin alcanzar la Meta 🏆. Ajusta tus bloques y vuelve a intentarlo.`;
      }
    }

    yield { action: 'done', won: this.status === 'won', failReason: this.failReason };
  }
}

// ────────────────────────────────────────────────────────────────────────
//  RENDERIZADOR CANVAS 2D ROBLOX OBBY / STUDIO
// ────────────────────────────────────────────────────────────────────────
export class BloxCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = null;
    this.animFrame = null;
    this.time = 0;

    this.renderX = 1;
    this.renderY = 1;
    this.jumpArc = 0;
    this.bumpX = 0;
    this.bumpY = 0;
    this.particles = [];
    this.victoryFlash = 0;

    this.avatarImg = null;
    this.avatarLoaded = false;
  }

  setPlayerAvatar(primaryUrl, fallbackUrl) {
    const loadUrl = (url, nextFallback) => {
      if (!url) {
        if (nextFallback) loadUrl(nextFallback, null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.avatarImg = img;
        this.avatarLoaded = true;
      };
      img.onerror = () => {
        if (nextFallback) loadUrl(nextFallback, null);
      };
      img.src = url;
    };
    loadUrl(primaryUrl, fallbackUrl);
  }

  setSimulation(sim) {
    this.sim = sim;
    this.particles = [];
    this.victoryFlash = 0;
    this.syncPlayerImmediate();
    this._resizeCanvas();
  }

  syncPlayerImmediate() {
    if (!this.sim) return;
    this.renderX = this.sim.x;
    this.renderY = this.sim.y;
    this.jumpArc = 0;
    this.bumpX = 0;
    this.bumpY = 0;
  }

  triggerBump(dir) {
    const d = DIRS[dir] || DIRS[1];
    this.bumpX = d.dx * 0.24;
    this.bumpY = d.dy * 0.24;
  }

  triggerJumpArc() {
    this.jumpArc = 1.0;
  }

  triggerActionBurst(tx, ty, kind = 'robux') {
    const colorMap = {
      robux:    ['#FACC15', '#FEF08A', '#F59E0B'],
      key:      ['#FDE047', '#38BDF8', '#FFFFFF'],
      pad:      ['#38BDF8', '#7DD3FC', '#0EA5E9'],
      hack:     ['#22C55E', '#4ADE80', '#00E5FF'],
      door:     ['#F59E0B', '#FBBF24', '#FFFFFF'],
      teleport: ['#A855F7', '#38BDF8', '#E879F9']
    };
    const palette = colorMap[kind] || colorMap.robux;
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
      const spd = 0.03 + Math.random() * 0.06;
      this.particles.push({
        x: tx + 0.5,
        y: ty + 0.5,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        size: 3 + Math.random() * 4,
        color: palette[i % palette.length]
      });
    }
  }

  async playVictoryAnimation() {
    bloxAudio.victory();
    this.victoryFlash = 1.0;
    if (this.sim) {
      this.triggerActionBurst(this.sim.goal.x, this.sim.goal.y, 'robux');
      this.triggerActionBurst(this.sim.goal.x, this.sim.goal.y, 'teleport');
    }
    await new Promise(r => setTimeout(r, 650));
  }

  _resizeCanvas() {
    if (!this.canvas || !this.sim) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parent = this.canvas.parentElement;
    const maxW = parent ? Math.max(300, parent.clientWidth - 4) : 440;
    const aspect = this.sim.rows / this.sim.cols;
    const targetW = Math.min(540, maxW);
    const targetH = Math.max(220, Math.min(440, Math.round(targetW * aspect)));
    const finalW = Math.round(targetH / aspect);

    this.canvas.style.width = `${Math.min(targetW, finalW)}px`;
    this.canvas.style.height = `${Math.round(Math.min(targetW, finalW) * aspect)}px`;
    this.canvas.width = Math.round(Math.min(targetW, finalW) * dpr);
    this.canvas.height = Math.round(Math.min(targetW, finalW) * aspect * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cssW = Math.min(targetW, finalW);
    this.cssH = Math.round(this.cssW * aspect);
  }

  startLoop() {
    if (this.animFrame) return;
    const tick = () => {
      this.time += 0.04;
      this._updateAnimations();
      this.draw();
      this.animFrame = requestAnimationFrame(tick);
    };
    this.animFrame = requestAnimationFrame(tick);
  }

  _updateAnimations() {
    if (!this.sim) return;
    const dx = this.sim.x - this.renderX;
    const dy = this.sim.y - this.renderY;
    if (Math.hypot(dx, dy) > 3.2) {
      // Teletransporte instantáneo
      this.renderX = this.sim.x;
      this.renderY = this.sim.y;
    } else {
      this.renderX += dx * 0.28;
      this.renderY += dy * 0.28;
    }
    this.bumpX *= 0.72;
    this.bumpY *= 0.72;
    this.jumpArc = Math.max(0, this.jumpArc - 0.08);
    this.victoryFlash = Math.max(0, this.victoryFlash - 0.03);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  draw() {
    if (!this.sim || !this.ctx || !this.cssW) return;
    const ctx = this.ctx;
    const sim = this.sim;
    const pal = BIOME_PALETTES[sim.level.biome] || BIOME_PALETTES.obby;
    const cellW = this.cssW / sim.cols;
    const cellH = this.cssH / sim.rows;
    const cell = Math.min(cellW, cellH);

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // 1. Dibujar tiles
    for (let y = 0; y < sim.rows; y++) {
      for (let x = 0; x < sim.cols; x++) {
        const ch = sim.grid[y][x];
        const px = x * cellW;
        const py = y * cellH;
        this._drawTile(ctx, ch, px, py, cellW, cellH, x, y, pal);
      }
    }

    // 2. Dibujar partículas
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x * cellW - p.size / 2, p.y * cellH - p.size / 2, p.size, p.size);
      ctx.restore();
    }

    // 3. Dibujar Avatar Roblox
    const arcLift = Math.sin(this.jumpArc * Math.PI) * cell * 0.45;
    const avX = (this.renderX + this.bumpX + 0.5) * cellW;
    const avY = (this.renderY + this.bumpY + 0.5) * cellH - arcLift;
    this._drawRobloxAvatar(ctx, avX, avY, cell, sim.dir, arcLift);

    // 4. Flash de victoria
    if (this.victoryFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(250, 204, 21, ${this.victoryFlash * 0.35})`;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
      ctx.restore();
    }
  }

  _drawStuds(ctx, px, py, w, h, color) {
    ctx.fillStyle = color;
    const r = Math.max(1.5, Math.min(w, h) * 0.085);
    const offsets = [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]];
    for (const [ox, oy] of offsets) {
      ctx.beginPath();
      ctx.arc(px + w * ox, py + h * oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTile(ctx, ch, px, py, w, h, gx, gy, pal) {
    // Vacío / Abismo
    if (ch === 'V') {
      ctx.fillStyle = '#020617';
      ctx.fillRect(px, py, w, h);
      const wave = Math.sin(this.time * 1.4 + gx + gy) * 0.5 + 0.5;
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.14 + wave * 0.14})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3, py + 3, w - 6, h - 6);
      return;
    }

    // Muro sólido Roblox 3D con studs
    if (ch === '#') {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(px, py, w, h);
      ctx.fillStyle = pal.wallHi;
      ctx.fillRect(px + 2, py + 2, w - 4, h * 0.72);
      this._drawStuds(ctx, px, py, w, h * 0.78, 'rgba(255,255,255,0.14)');
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, w - 1, h - 1);
      return;
    }

    // Suelo base Obby con studs
    ctx.fillStyle = (gx + gy) % 2 === 0 ? pal.floor : pal.floorAlt;
    ctx.fillRect(px, py, w, h);
    this._drawStuds(ctx, px, py, w, h, pal.stud);
    ctx.strokeStyle = 'rgba(15,23,42,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, w, h);

    const cx = px + w / 2;
    const cy = py + h / 2;
    const s = Math.min(w, h);

    if (ch === '=') {
      // Plataforma energética creada sobre vacío
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(px, py, w, h);
      ctx.fillStyle = pal.pad;
      ctx.fillRect(px + 3, py + 3, w - 6, h - 6);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
      this._drawStuds(ctx, px, py, w, h, 'rgba(255,255,255,0.35)');
    } else if (ch === 'J') {
      // Láser bajo / Pinchos saltables (rojo neón)
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
      const pulse = 0.65 + Math.sin(this.time * 2.8 + gx) * 0.35;
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      for (let i = 0; i < 3; i++) {
        const bx = px + (i + 0.5) * (w / 3);
        ctx.beginPath();
        ctx.moveTo(bx - w * 0.14, py + h * 0.8);
        ctx.lineTo(bx, py + h * 0.22);
        ctx.lineTo(bx + w * 0.14, py + h * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2, py + 2, w - 4, h - 4);
    } else if (ch === 'X') {
      // Barrera láser alta ACTIVA (impasable y no saltable)
      ctx.fillStyle = '#450A0A';
      ctx.fillRect(px, py, w, h);
      const glow = 0.75 + Math.sin(this.time * 4) * 0.25;
      ctx.strokeStyle = `rgba(255, 40, 80, ${glow})`;
      ctx.lineWidth = Math.max(3, s * 0.12);
      ctx.beginPath();
      ctx.moveTo(px + 3, py + h * 0.28); ctx.lineTo(px + w - 3, py + h * 0.28);
      ctx.moveTo(px + 3, py + h * 0.5);  ctx.lineTo(px + w - 3, py + h * 0.5);
      ctx.moveTo(px + 3, py + h * 0.72); ctx.lineTo(px + w - 3, py + h * 0.72);
      ctx.stroke();
      ctx.fillStyle = '#F87171';
      ctx.fillRect(px + 1, py + 2, 5, h - 4);
      ctx.fillRect(px + w - 6, py + 2, 5, h - 4);
    } else if (ch === 'x') {
      // Barrera láser DESACTIVADA (pasable)
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
      ctx.setLineDash([]);
    } else if (ch === 'G') {
      // Puerta cerrada blindada
      ctx.fillStyle = '#334155';
      ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(cx, cy - s * 0.04, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - s * 0.06, cy, s * 0.12, s * 0.2);
    } else if (ch === 'K') {
      // Tarjeta Llave dorada
      const bob = Math.sin(this.time * 2.2) * 2.5;
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.fillRect(-s * 0.28, -s * 0.2, s * 0.56, s * 0.4);
      ctx.strokeRect(-s * 0.28, -s * 0.2, s * 0.56, s * 0.4);
      ctx.fillStyle = '#0EA5E9';
      ctx.fillRect(-s * 0.2, -s * 0.08, s * 0.16, s * 0.14);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, -s * 0.06, s * 0.2, s * 0.06);
      ctx.fillRect(0, s * 0.04, s * 0.14, s * 0.05);
      ctx.restore();
    } else if (ch === 'H' || ch === 'h') {
      // Terminal de Hackeo
      const active = ch === 'h';
      ctx.fillStyle = active ? '#064E3B' : '#0F172A';
      ctx.fillRect(px + 4, py + 4, w - 8, h - 8);
      ctx.strokeStyle = active ? '#22C55E' : '#00E5FF';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
      ctx.fillStyle = active ? '#4ADE80' : '#38BDF8';
      ctx.font = `bold ${Math.round(s * 0.34)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(active ? 'OK' : '⚡', cx, cy + 1);
    } else if (ch === 'R') {
      // Robux dorado giratorio
      const bob = Math.sin(this.time * 2.4 + gx) * 2.5;
      const scaleX = 0.65 + Math.abs(Math.cos(this.time * 1.4 + gx)) * 0.35;
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.scale(scaleX, 1);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const rx = Math.cos(a) * s * 0.3;
        const ry = Math.sin(a) * s * 0.3;
        if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-s * 0.09, -s * 0.09, s * 0.18, s * 0.18);
      ctx.restore();
    } else if (ch === '1' || ch === '2' || ch === '3' || ch === '4') {
      // Teletransportador Cuántico (Azul 1-2, Morado 3-4)
      const isBlue = ch === '1' || ch === '2';
      const ringCol = isBlue ? '#0EA5E9' : '#A855F7';
      const glowCol = isBlue ? '#7DD3FC' : '#E879F9';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.time * 1.6 * (isBlue ? 1 : -1));
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.33, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.strokeStyle = glowCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.2, 0.5, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#0F172A';
      ctx.font = `900 ${Math.round(s * 0.28)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isBlue ? 'A' : 'B', cx, cy);
    } else if (ch === 'C' || ch === 'M') {
      // Baliza direccional Cyan / Magenta
      const col = ch === 'C' ? '#06B6D4' : '#EC4899';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.28);
      ctx.lineTo(cx + s * 0.28, cy);
      ctx.lineTo(cx, cy + s * 0.28);
      ctx.lineTo(cx - s * 0.28, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (ch === 'S') {
      // Spawn Pad Roblox
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px + 4, py + 4, w - 8, h - 8);
      ctx.strokeStyle = '#00A2FF';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
      ctx.fillStyle = '#00A2FF';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch === 'F') {
      // Meta Trofeo / Checkered Finish
      const ready = this.sim.collectedRobux >= this.sim.totalRobux;
      const sq = 4;
      for (let r = 0; r < sq; r++) {
        for (let c = 0; c < sq; c++) {
          ctx.fillStyle = (r + c) % 2 === 0
            ? (ready ? '#22C55E' : '#475569')
            : '#FFFFFF';
          ctx.fillRect(px + c * (w / sq), py + r * (h / sq), w / sq, h / sq);
        }
      }
      ctx.font = `${Math.round(s * 0.56)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ready ? '🏆' : '🔒', cx, cy + 1);
    }
  }

  _drawRobloxAvatar(ctx, cx, cy, cell, dir, arcLift) {
    const s = cell * 0.78;
    // Sombra en el suelo
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + arcLift + s * 0.36, s * 0.32, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso azul clásico Roblox
    ctx.fillStyle = '#00A2FF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - s * 0.28, cy + s * 0.04, s * 0.56, s * 0.28);
    ctx.strokeRect(cx - s * 0.28, cy + s * 0.04, s * 0.56, s * 0.28);

    // Cabeza cuadrada estilo Roblox (con avatar del alumno si está cargado)
    const headSize = s * 0.54;
    const hx = cx - headSize / 2;
    const hy = cy - headSize * 0.85;
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(hx, hy, headSize, headSize, 5);
    ctx.fill();
    ctx.stroke();

    if (this.avatarLoaded && this.avatarImg) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(hx + 2, hy + 2, headSize - 4, headSize - 4, 4);
      ctx.clip();
      ctx.drawImage(this.avatarImg, hx + 2, hy + 2, headSize - 4, headSize - 4);
      ctx.restore();
    } else {
      // Cara clásica sonrisa Roblox
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - headSize * 0.18, hy + headSize * 0.38, 2.2, 0, Math.PI * 2);
      ctx.arc(cx + headSize * 0.18, hy + headSize * 0.38, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, hy + headSize * 0.56, headSize * 0.18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Flecha indicadora de dirección brillante
    const d = DIRS[dir] || DIRS[1];
    const ax = cx + d.dx * (cell * 0.44);
    const ay = cy + d.dy * (cell * 0.44);
    const angle = Math.atan2(d.dy, d.dx);
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 0.18, 0);
    ctx.lineTo(-s * 0.1, -s * 0.13);
    ctx.lineTo(-s * 0.1, s * 0.13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
