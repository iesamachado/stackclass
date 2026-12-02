// ═══════════════════════════════════════════════════════════════════════
//  CRAFTCODE — engine.js
//  Simulador Minecraft paso a paso (minar bloques, construir puentes sobre
//  lava, recoger diamantes y cruzar el Portal) + Renderizado 2D Voxel con
//  avatar del usuario dentro de casco Minecraft y sonido retro 8-bit.
// ═══════════════════════════════════════════════════════════════════════

import { findTile, countTiles } from './levels.js';
import { getMinecraftTextures } from './textures.js';

export const DIRS = [
  { dx: 0,  dy: -1, name: 'Norte' }, // 0
  { dx: 1,  dy: 0,  name: 'Este'  }, // 1
  { dx: 0,  dy: 1,  name: 'Sur'   }, // 2
  { dx: -1, dy: 0,  name: 'Oeste' }  // 3
];

export const WALKABLE_TILES = new Set(['.', 'K', 'D', 'S', 'P', '=']);

const BIOME_PALETTES = {
  overworld: { bg: '#4E8B32', floor: '#C29B61', floorAlt: '#B68E55', wall: '#374151', wallHi: '#4B5563', breakable: '#9A6B3B', breakHi: '#B8844E', water: '#2563EB', bridge: '#D9A05B' },
  mines:     { bg: '#27272A', floor: '#9CA3AF', floorAlt: '#8B929E', wall: '#18181B', wallHi: '#3F3F46', breakable: '#6B7280', breakHi: '#9CA3AF', water: '#1D4ED8', bridge: '#C08446' },
  redstone:  { bg: '#1F1A24', floor: '#71717A', floorAlt: '#63636B', wall: '#18181B', wallHi: '#3B2F3B', breakable: '#52525B', breakHi: '#71717A', water: '#1D4ED8', bridge: '#B45309' },
  jungle:    { bg: '#166534', floor: '#A3B18A', floorAlt: '#95A57C', wall: '#14532D', wallHi: '#22543D', breakable: '#78716C', breakHi: '#A8A29E', water: '#0284C7', bridge: '#CA8A04' },
  ocean:     { bg: '#0E7490', floor: '#67E8F9', floorAlt: '#53DCEB', wall: '#164E63', wallHi: '#155E75', breakable: '#0891B2', breakHi: '#22D3EE', water: '#1E40AF', bridge: '#D97706' },
  nether:    { bg: '#450A0A', floor: '#991B1B', floorAlt: '#881818', wall: '#2B0808', wallHi: '#5C1414', breakable: '#78350F', breakHi: '#92400E', water: '#1D4ED8', bridge: '#78716C' },
  deepdark:  { bg: '#09111E', floor: '#1E293B', floorAlt: '#172133', wall: '#020617', wallHi: '#0F172A', breakable: '#334155', breakHi: '#475569', water: '#0369A1', bridge: '#0EA5E9' },
  end:       { bg: '#1E1035', floor: '#E7E0A8', floorAlt: '#DDD59B', wall: '#170B29', wallHi: '#3B1E66', breakable: '#581C87', breakHi: '#7E22CE', water: '#1D4ED8', bridge: '#A855F7' }
};

// ────────────────────────────────────────────────────────────────────────
//  AUDIO 8-BIT MINECRAFT (Web Audio API)
// ────────────────────────────────────────────────────────────────────────
class CraftAudio {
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

  step()    { this.playTone(260, 0.05, 'triangle', 0.08); }
  turn()    { this.playTone(460, 0.045, 'square', 0.05); }
  mine()    { this.playTone(180, 0.06, 'sawtooth', 0.1); this.playTone(120, 0.08, 'square', 0.09, 0.05); }
  bridge()  { this.playTone(300, 0.06, 'triangle', 0.1); this.playTone(420, 0.08, 'triangle', 0.09, 0.05); }
  diamond() { this.playTone(880, 0.08, 'sine', 0.09, 0); this.playTone(1318, 0.14, 'sine', 0.09, 0.07); }
  bump()    { this.playTone(115, 0.18, 'sawtooth', 0.11); this.playTone(85, 0.18, 'sawtooth', 0.09, 0.08); }
  portalFanfare() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => this.playTone(n, i === 4 ? 0.35 : 0.1, 'square', 0.08, i * 0.09));
  }
}

export const craftAudio = new CraftAudio();

// ────────────────────────────────────────────────────────────────────────
//  SIMULADOR PURO DE CRAFTCODE (Verificable también en Node.js)
// ════════════════════════════════════════════════════════════════════════
export class CraftSimulation {
  constructor(level) {
    this.level = level;
    this.baseGrid = level.grid;
    this.rows = this.baseGrid.length;
    this.cols = this.baseGrid[0].length;
    this.start = findTile(this.baseGrid, 'S');
    this.goal = findTile(this.baseGrid, 'P');
    this.totalDiamonds = countTiles(this.baseGrid, 'D');
    this.reset();
  }

  reset() {
    this.grid = this.baseGrid.map(row => row.split(''));
    this.x = this.start.x;
    this.y = this.start.y;
    this.dir = this.level.startDir;
    this.steps = 0;
    this.minedCount = 0;
    this.bridgedCount = 0;
    this.collectedDiamonds = 0;
    this.status = 'idle'; // idle | running | won | failed
    this.failReason = null;
    this.visited = new Set([`${this.x},${this.y}`]);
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
    return this.x === this.goal.x && this.y === this.goal.y && this.collectedDiamonds >= this.totalDiamonds;
  }

  distanceToGoal() {
    return Math.abs(this.x - this.goal.x) + Math.abs(this.y - this.goal.y);
  }

  evaluateSensor(sensor) {
    const ad = DIRS[this.dir];
    const ax = this.x + ad.dx;
    const ay = this.y + ad.dy;
    const aheadTile = this.getTile(ax, ay);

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
      case 'breakable_ahead':
        return aheadTile === 'B';
      case 'lava_ahead':
        return aheadTile === 'L';
      case 'water_ahead':
        return aheadTile === 'W';
      case 'redstone_ahead':
        return aheadTile === 'K';
      case 'obstacle_ahead':
        return !this.isWalkable(ax, ay);
      default:
        return false;
    }
  }

  mineAhead() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (tile !== 'B') {
      this.status = 'failed';
      this.failReason = tile === '#'
        ? '¡No puedes picar la Bedrock ⬛! Es indestructible; tendrás que rodearla o girar.'
        : tile === 'L'
          ? '¡No puedes picar la lava 🔥! Usa el bloque "🧱 poner puente" para cruzarla.'
          : '⛏️ No había ningún bloque minable delante de ti. Comprueba con "si hay bloque minable adelante".';
      return { ok: false, x: nx, y: ny, tile };
    }

    this.setTile(nx, ny, '.');
    this.minedCount++;
    return { ok: true, x: nx, y: ny, tile: '.' };
  }

  placeBridgeAhead() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (tile !== 'L') {
      this.status = 'failed';
      this.failReason = '🧱 Solo puedes colocar un puente cuando hay lava 🔥 justo delante. Usa "si hay lava adelante".';
      return { ok: false, x: nx, y: ny, tile };
    }

    this.setTile(nx, ny, '=');
    this.bridgedCount++;
    return { ok: true, x: nx, y: ny, tile: '=' };
  }

  moveForward() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (!this.isWalkable(nx, ny)) {
      this.status = 'failed';
      const obstacleMsg = tile === 'B'
        ? 'un bloque rompible 🪨. ¡Usa "⛏️ picar bloque" antes de avanzar!'
        : tile === 'L'
          ? 'la lava ardiente 🔥. ¡Usa "🧱 poner puente" antes de cruzar!'
          : tile === 'W'
            ? 'agua profunda 💧. Gira o rodéala para no caer.'
            : 'un muro de Bedrock indestructible ⬛. Prueba a girar antes de avanzar.';
      this.failReason = `¡Cuidado! Has chocado contra ${obstacleMsg}`;
      return { ok: false, tile, x: this.x, y: this.y };
    }

    this.x = nx;
    this.y = ny;
    this.visited.add(`${this.x},${this.y}`);

    let gotDiamond = false;
    if (tile === 'D') {
      this.setTile(nx, ny, '.');
      this.collectedDiamonds++;
      gotDiamond = true;
    }

    if (this.hasWon()) {
      this.status = 'won';
    }
    return { ok: true, tile, x: this.x, y: this.y, gotDiamond, won: this.status === 'won' };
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

  *createStepper(ast, maxSteps = 550) {
    const functions = ast.functions || {};
    let ops = 0;

    const checkLimit = () => {
      ops++;
      if (ops > maxSteps) {
        this.status = 'failed';
        this.failReason = '¡Bucle infinito detectado! 🌀 Tu algoritmo dio demasiados pasos sin activar el Portal.';
        return false;
      }
      return true;
    };

    const self = this;

    function* execList(nodes, depth) {
      if (depth > 24) {
        self.status = 'failed';
        self.failReason = '¡Demasiadas llamadas anidadas entre rutinas! Revisa que no se llamen en bucle infinito.';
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
        } else if (node.type === 'mine') {
          const res = self.mineAhead();
          yield { action: 'mine', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok) return;
        } else if (node.type === 'bridge') {
          const res = self.placeBridgeAhead();
          yield { action: 'bridge', blockId: node.blockId, ...res, failReason: self.failReason };
          if (!res.ok) return;
        } else if (node.type === 'turnLeft') {
          const res = self.turnLeft();
          yield { action: 'turnLeft', blockId: node.blockId, ...res };
        } else if (node.type === 'turnRight') {
          const res = self.turnRight();
          yield { action: 'turnRight', blockId: node.blockId, ...res };
        } else if (node.type === 'repeat') {
          for (let i = 0; i < node.times; i++) {
            if (self.status === 'won' || self.status === 'failed') return;
            yield* execList(node.body, depth + 1);
          }
        } else if (node.type === 'whileNotGoal') {
          while (!self.hasWon() && self.status !== 'failed') {
            if (!checkLimit()) {
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            if (!node.body || node.body.length === 0) {
              self.status = 'failed';
              self.failReason = 'Tu bloque "mientras" está vacío. Añade acciones dentro.';
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            yield* execList(node.body, depth + 1);
          }
        } else if (node.type === 'whileSensor') {
          while (self.evaluateSensor(node.sensor) && !self.hasWon() && self.status !== 'failed') {
            if (!checkLimit()) {
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            if (!node.body || node.body.length === 0) {
              self.status = 'failed';
              self.failReason = 'Tu bloque "mientras [sensor]" está vacío.';
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            yield { action: 'sensor', blockId: node.blockId, sensor: node.sensor, sensorResult: true };
            yield* execList(node.body, depth + 1);
          }
        } else if (node.type === 'if') {
          const val = self.evaluateSensor(node.sensor);
          yield { action: 'sensor', blockId: node.blockId, sensor: node.sensor, sensorResult: val };
          if (val) {
            yield* execList(node.thenBody, depth + 1);
          } else if (node.elseBody && node.elseBody.length > 0) {
            yield* execList(node.elseBody, depth + 1);
          }
        } else if (node.type === 'callFn') {
          const body = functions[node.name];
          if (!body || body.length === 0) {
            self.status = 'failed';
            self.failReason = `Llamaste a la rutina "${node.name}", pero todavía está vacía.`;
            yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
            return;
          }
          yield { action: 'callFn', blockId: node.blockId, fnName: node.name };
          yield* execList(body, depth + 1);
        }
      }
    }

    this.status = 'running';
    yield* execList(ast.main || [], 0);

    if (this.status === 'running') {
      if (this.hasWon()) {
        this.status = 'won';
      } else {
        this.status = 'failed';
        if (this.x === this.goal.x && this.y === this.goal.y && this.collectedDiamonds < this.totalDiamonds) {
          const missing = this.totalDiamonds - this.collectedDiamonds;
          this.failReason = `🔒 Llegaste al Portal, pero aún te falta${missing > 1 ? 'n' : ''} ${missing} diamante${missing > 1 ? 's' : ''} 💎 por recoger.`;
        } else {
          const dist = this.distanceToGoal();
          this.failReason = `¡Casi! Tu código terminó sin chocar, pero aún estás a ${dist} bloque${dist !== 1 ? 's' : ''} del Portal.`;
        }
      }
    }
    yield { action: 'done', won: this.status === 'won', failReason: this.failReason };
  }
}

// ────────────────────────────────────────────────────────────────────────
//  RENDERIZADOR CANVAS 2D VOXEL PIXEL-ART MINECRAFT
// ────────────────────────────────────────────────────────────────────────
export class CraftCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = null;

    // Avatar del usuario para la cara del personaje Steve/Alex
    this.avatarImg = null;
    this.avatarImgLoaded = false;
    this.avatarEmoji = null;

    this.visualX = 1;
    this.visualY = 1;
    this.bumpOffset = { x: 0, y: 0 };
    this.bumpTimer = 0;
    this.swingTimer = 0;
    this.swingType = 'mine'; // mine | bridge
    this.particles = [];
    this.portalAnim = null;

    this.animTime = 0;
    this._rafId = null;
    this._lastTs = 0;
  }

  setSimulation(sim) {
    this.sim = sim;
    this.visualX = sim.x;
    this.visualY = sim.y;
    this.bumpOffset = { x: 0, y: 0 };
    this.bumpTimer = 0;
    this.swingTimer = 0;
    this.particles = [];
    this.portalAnim = null;
  }

  setPlayerAvatar(rawAvatar, fallbackUrl = '') {
    this.avatarImg = null;
    this.avatarImgLoaded = false;
    this.avatarEmoji = null;

    const val = (rawAvatar || '').trim();
    const isEmoji = Boolean(
      val &&
      !val.startsWith('http') &&
      !val.startsWith('/') &&
      !val.startsWith('data:')
    );

    if (isEmoji) {
      this.avatarEmoji = val;
      return;
    }

    const loadUrl = (url, nextFallback = '') => {
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        this.avatarImg = img;
        this.avatarImgLoaded = true;
      };
      img.onerror = () => {
        if (nextFallback && nextFallback !== url) loadUrl(nextFallback, '');
      };
      img.src = url;
    };

    loadUrl(val || fallbackUrl, fallbackUrl);
  }

  syncPlayerImmediate() {
    if (!this.sim) return;
    this.visualX = this.sim.x;
    this.visualY = this.sim.y;
    this.particles = [];
    this.portalAnim = null;
  }

  triggerBump(dir) {
    const d = DIRS[dir];
    this.bumpOffset = { x: d.dx * 0.28, y: d.dy * 0.28 };
    this.bumpTimer = 0.35;
  }

  triggerActionBurst(gx, gy, type) {
    this.swingType = type;
    this.swingTimer = 0.28;
    const atlas = getMinecraftTextures();
    const bTex = atlas?.biomes?.[this.sim?.level?.biome] || atlas?.biomes?.overworld;
    const baseColor = type === 'mine'
      ? (bTex?.particleBreak || '#9CA3AF')
      : type === 'bridge'
        ? (bTex?.particleBridge || '#C5A16A')
        : '#2EE6D6';
    const altColor = type === 'mine' ? '#4B5563' : type === 'bridge' ? '#78502A' : '#A5F3FC';
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 1.8;
      this.particles.push({
        gx: gx + 0.35 + Math.random() * 0.3,
        gy: gy + 0.35 + Math.random() * 0.3,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.85,
        color: i % 3 === 0 ? altColor : baseColor,
        life: 1
      });
    }
  }

  playPortalAnimation() {
    return new Promise((resolve) => {
      craftAudio.portalFanfare();
      this.portalAnim = { elapsed: 0, duration: 1.35, onComplete: resolve };
      if (this.sim) {
        for (let i = 0; i < 20; i++) {
          const ang = (Math.PI * 2 * i) / 20;
          this.particles.push({
            gx: this.sim.goal.x + 0.5, gy: this.sim.goal.y + 0.5,
            vx: Math.cos(ang) * 2.1, vy: Math.sin(ang) * 2.1,
            color: i % 2 === 0 ? '#C084FC' : '#2EE6D6',
            life: 1.2
          });
        }
      }
    });
  }

  startLoop() {
    if (this._rafId) return;
    const tick = (ts) => {
      const dt = this._lastTs ? Math.min(0.05, (ts - this._lastTs) / 1000) : 0.016;
      this._lastTs = ts;
      this.animTime += dt;
      this._update(dt);
      this.draw();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _update(dt) {
    if (!this.sim) return;
    const lerp = Math.min(1, dt * 16);
    this.visualX += (this.sim.x - this.visualX) * lerp;
    this.visualY += (this.sim.y - this.visualY) * lerp;

    if (this.bumpTimer > 0) {
      this.bumpTimer = Math.max(0, this.bumpTimer - dt);
      if (this.bumpTimer === 0) this.bumpOffset = { x: 0, y: 0 };
    }
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
    }

    this.particles = this.particles.filter(p => p.life > 0);
    this.particles.forEach(p => {
      p.gx += p.vx * dt;
      p.gy += p.vy * dt;
      p.vy += 2.5 * dt;
      p.life -= dt * 1.9;
    });

    if (this.portalAnim) {
      this.portalAnim.elapsed += dt;
      if (this.portalAnim.elapsed >= this.portalAnim.duration) {
        const done = this.portalAnim.onComplete;
        this.portalAnim = null;
        if (done) done();
      }
    }
  }

  draw() {
    const canvas = this.canvas;
    const ctx = this.ctx;
    if (!this.sim || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.floor(rect.width));
    const cssH = Math.max(220, Math.floor(rect.height));

    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    const atlas = getMinecraftTextures();
    const biomeKey = this.sim.level.biome || 'overworld';
    const bTex = atlas?.biomes?.[biomeKey] || atlas?.biomes?.overworld;
    const pal = BIOME_PALETTES[biomeKey] || BIOME_PALETTES.overworld;

    // Fondo exterior oscuro del bioma con textura sutil de marco
    ctx.fillStyle = bTex ? bTex.bg : pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = 10;
    const s = Math.floor(Math.min((cssW - pad * 2) / this.sim.cols, (cssH - pad * 2) / this.sim.rows));
    const ox = Math.floor((cssW - s * this.sim.cols) / 2);
    const oy = Math.floor((cssH - s * this.sim.rows) / 2);

    // Sombra de profundidad alrededor del mapa completo
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(ox - 3, oy - 3, s * this.sim.cols + 6, s * this.sim.rows + 6);

    // 1. Casillas voxel 16×16 pixel-art con profundidad 2.5D y sombras AO
    for (let y = 0; y < this.sim.rows; y++) {
      for (let x = 0; x < this.sim.cols; x++) {
        this._drawTile(ctx, this.sim.grid[y][x], ox + x * s, oy + y * s, s, x, y, atlas, bTex, biomeKey);
      }
    }

    // 2. Jugador Minecraft con cara del avatar del usuario y pico pixel-art
    const shake = this.bumpTimer > 0 ? Math.sin(this.bumpTimer * 48) * 0.14 : 0;
    const scalePortal = this.portalAnim ? Math.max(0.1, 1 - this.portalAnim.elapsed / this.portalAnim.duration) : 1;
    const tx = ox + (this.visualX + this.bumpOffset.x * (this.bumpTimer / 0.35) + shake) * s;
    const ty = oy + (this.visualY + this.bumpOffset.y * (this.bumpTimer / 0.35)) * s;
    this._drawPlayer(ctx, tx, ty, s, this.sim.dir, scalePortal, atlas);

    // 3. Partículas pixeladas de bloques rotos / chispas
    this.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      const sz = Math.max(3, Math.floor(s * 0.14));
      ctx.fillRect(Math.floor(ox + p.gx * s - sz / 2), Math.floor(oy + p.gy * s - sz / 2), sz, sz);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  _drawTile(ctx, ch, px, py, s, gx, gy, atlas, bTex, biomeKey) {
    if (!atlas || !bTex) return;
    const frame4 = Math.floor(this.animTime * 4) % 4;
    const isRaised = (t) => t === '#' || t === 'B';
    const northTile = this.sim.getTile(gx, gy - 1);
    const southTile = this.sim.getTile(gx, gy + 1);
    const westTile  = this.sim.getTile(gx - 1, gy);

    // ── 1. MURO BEDROCK / OBSIDIANA INDESTRUCTIBLE (#) ──
    if (ch === '#') {
      const showFront = gy < this.sim.rows - 1 && southTile !== '#';
      if (showFront) {
        const topH = Math.floor(s * 0.74);
        const frontH = s - topH;
        ctx.drawImage(bTex.wallTop, 0, 0, 16, 12, px, py, s, topH);
        ctx.drawImage(bTex.wallFront, 0, 0, 16, 16, px, py + topH, s, frontH);
        // Sombreado de cara frontal 3D
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(px, py + topH, s, frontH);
        // Arista brillante donde dobla la cara superior
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(px, py + topH - 1, s, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(px, py + s - 1, s, 1);
      } else {
        ctx.drawImage(bTex.wallTop, px, py, s, s);
      }
      // Borde iluminado superior si no hay muro al norte
      if (gy > 0 && northTile !== '#') {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(px, py, s, 2);
      }
      // Sutil cuadrícula de bloque
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      return;
    }

    // ── 2. BLOQUE MINABLE (B) · 3D individual con grietas Minecraft ──
    if (ch === 'B') {
      const topH = Math.floor(s * 0.75);
      const frontH = s - topH;
      // Cara superior 16×16
      ctx.drawImage(bTex.breakableTop, 0, 0, 16, 13, px, py, s, topH);
      // Cara frontal 3D sombreada
      ctx.drawImage(bTex.breakableFront, 0, 0, 16, 16, px, py + topH, s, frontH);
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ctx.fillRect(px, py + topH, s, frontH);
      // Grieta de bloque minable
      ctx.drawImage(atlas.crack, px, py, s, topH);
      // Resalte 3D + esquinas doradas sutiles indicando "minable con pico"
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(px + 1, py + 1, s - 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.fillRect(px, py + s - 1, s, 1);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      // Pequeños destellos dorados en las 4 esquinas
      const corner = Math.max(2, Math.floor(s * 0.1));
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px + 2, py + 2, corner, 2);
      ctx.fillRect(px + 2, py + 2, 2, corner);
      ctx.fillRect(px + s - 2 - corner, py + 2, corner, 2);
      ctx.fillRect(px + s - 4, py + 2, 2, corner);
      return;
    }

    // ── 3. LAVA ANIMADA (L) · Foso hundido ──
    if (ch === 'L') {
      ctx.drawImage(atlas.lava[frame4], px, py, s, s);
      // Brillo pulsante cálido
      const pulse = 0.08 + Math.sin(this.animTime * 4 + gx + gy) * 0.06;
      ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
      ctx.fillRect(px, py, s, s);
      // Borde hundido si hay suelo/muro arriba o a la izquierda
      if (northTile !== 'L') {
        ctx.fillStyle = 'rgba(67, 20, 7, 0.65)';
        ctx.fillRect(px, py, s, Math.max(3, Math.floor(s * 0.12)));
      }
      if (westTile !== 'L') {
        ctx.fillStyle = 'rgba(67, 20, 7, 0.35)';
        ctx.fillRect(px, py, Math.max(2, Math.floor(s * 0.08)), s);
      }
      return;
    }

    // ── 4. AGUA PROFUNDA ANIMADA (W) · Canal hundido ──
    if (ch === 'W') {
      ctx.drawImage(bTex.water[frame4], px, py, s, s);
      if (northTile !== 'W') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(px, py, s, Math.max(3, Math.floor(s * 0.12)));
      }
      if (westTile !== 'W') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.fillRect(px, py, Math.max(2, Math.floor(s * 0.08)), s);
      }
      return;
    }

    // ── 5. PUENTE DE TABLONES SOBRE LAVA (=) ──
    if (ch === '=') {
      ctx.drawImage(atlas.lava[frame4], px, py, s, s);
      const inset = Math.max(2, Math.floor(s * 0.06));
      ctx.drawImage(bTex.bridge, px + inset, py + inset, s - inset * 2, s - inset * 2);
      ctx.strokeStyle = '#3B2313';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + inset + 0.5, py + inset + 0.5, s - inset * 2 - 1, s - inset * 2 - 1);
      return;
    }

    // ── 6. SUELO TRANSITABLE (., S, K, D, P) ──
    const floorSprite = (gx + gy) % 2 === 0 ? bTex.floor : bTex.floorAlt;
    ctx.drawImage(floorSprite, px, py, s, s);

    // Sutil diferencia de tablero para facilitar contar casillas
    if ((gx + gy) % 2 === 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.045)';
      ctx.fillRect(px, py, s, s);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

    // Sombras de oclusión ambiental (AO) proyectadas por muros adyacentes
    if (isRaised(northTile)) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(px, py, s, Math.max(4, Math.floor(s * 0.18)));
    }
    if (isRaised(westTile)) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(px, py, Math.max(3, Math.floor(s * 0.10)), s);
    }

    // Huella sutil de pasos visitados
    if (this.sim.visited.has(`${gx},${gy}`) && !(gx === this.sim.x && gy === this.sim.y) && ch !== 'P') {
      ctx.fillStyle = 'rgba(46, 230, 214, 0.25)';
      const dot = Math.max(4, Math.floor(s * 0.18));
      ctx.fillRect(px + Math.floor((s - dot) / 2), py + Math.floor((s - dot) / 2), dot, dot);
    }

    // ── Marca de Redstone (K) ──
    if (ch === 'K') {
      const bright = Math.sin(this.animTime * 6 + gx) > 0;
      ctx.drawImage(bright ? atlas.redstoneBright : atlas.redstoneDim, px, py, s, s);
      // Chispa de redstone flotante
      const sparkY = ((this.animTime * 18 + gx * 7) % (s * 0.45));
      ctx.fillStyle = '#FF5555';
      ctx.fillRect(px + Math.floor(s * 0.46), py + Math.floor(s * 0.55 - sparkY), 3, 3);
    }

    // ── Diamante / Cristal del End flotante (D) ──
    if (ch === 'D') {
      const bob = Math.sin(this.animTime * 4.5 + gx * 1.1) * (s * 0.06);
      // Sombra en el suelo
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(px + Math.floor(s * 0.28), py + Math.floor(s * 0.72), Math.floor(s * 0.44), Math.max(3, Math.floor(s * 0.1)));
      const sprite = biomeKey === 'end' ? atlas.endCrystal : atlas.diamond;
      const ds = Math.floor(s * 0.82);
      ctx.drawImage(sprite, px + Math.floor((s - ds) / 2), py + Math.floor((s - ds) / 2 + bob - s * 0.04), ds, ds);
    }

    // ── Portal del Nether / End (P) ──
    if (ch === 'P') {
      const unlocked = this.sim.collectedDiamonds >= this.sim.totalDiamonds;
      const pSprite = unlocked ? atlas.portalOpen[frame4] : atlas.portalLocked[frame4];
      ctx.drawImage(pSprite, px, py, s, s);
      ctx.strokeStyle = unlocked ? '#FACC15' : '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, s - 2, s - 2);
      // Partículas púrpuras flotantes si el portal está activo
      if (unlocked) {
        for (let i = 0; i < 2; i++) {
          const t = (this.animTime * 1.3 + i * 0.5) % 1;
          const ppx = px + s * (0.25 + ((gx * 3 + i * 5) % 5) * 0.12);
          const ppy = py + s * (0.75 - t * 0.65);
          ctx.fillStyle = i === 0 ? '#E9D5FF' : '#C084FC';
          ctx.fillRect(Math.floor(ppx), Math.floor(ppy), 3, 3);
        }
      }
    }
  }

  _drawPlayer(ctx, px, py, s, dir, scale = 1, atlas = null) {
    const cx = px + s / 2;
    const cy = py + s / 2;
    const bob = Math.abs(Math.sin(this.animTime * 6)) * (s * 0.025);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Sombra voxel bajo el personaje
    ctx.fillStyle = 'rgba(0,0,0,0.40)';
    ctx.fillRect(-s * 0.30, s * 0.28, s * 0.60, s * 0.13);

    // Indicador direccional pixelado dorado delante del jugador
    const d = DIRS[dir];
    const ax = d.dx * (s * 0.43);
    const ay = d.dy * (s * 0.43);
    const angle = Math.atan2(d.dy, d.dx);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(ax + Math.cos(angle) * s * 0.13, ay + Math.sin(angle) * s * 0.13);
    ctx.lineTo(ax + Math.cos(angle + 2.45) * s * 0.10, ay + Math.sin(angle + 2.45) * s * 0.10);
    ctx.lineTo(ax + Math.cos(angle - 2.45) * s * 0.10, ay + Math.sin(angle - 2.45) * s * 0.10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Piernas azules Steve + botas de diamante
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(-s * 0.18, s * 0.22 - bob * 0.4, s * 0.15, s * 0.12);
    ctx.fillRect(s * 0.03,  s * 0.22 - bob * 0.4, s * 0.15, s * 0.12);
    ctx.fillStyle = '#2EE6D6';
    ctx.fillRect(-s * 0.18, s * 0.30 - bob * 0.4, s * 0.15, s * 0.05);
    ctx.fillRect(s * 0.03,  s * 0.30 - bob * 0.4, s * 0.15, s * 0.05);

    // Brazos cúbicos Steve a los lados
    ctx.fillStyle = '#0891B2';
    ctx.fillRect(-s * 0.30, s * 0.06 - bob, s * 0.10, s * 0.20);
    ctx.fillRect(s * 0.20,  s * 0.06 - bob, s * 0.10, s * 0.20);
    ctx.fillStyle = '#D4A373';
    ctx.fillRect(-s * 0.30, s * 0.20 - bob, s * 0.10, s * 0.07);
    ctx.fillRect(s * 0.20,  s * 0.20 - bob, s * 0.10, s * 0.07);

    // Torso cúbico con peto de diamante pixelado
    ctx.fillStyle = '#06B6D4';
    ctx.fillRect(-s * 0.20, s * 0.05 - bob, s * 0.40, s * 0.20);
    ctx.fillStyle = '#67E8F9';
    ctx.fillRect(-s * 0.14, s * 0.08 - bob, s * 0.28, s * 0.06);
    ctx.fillStyle = '#0E7490';
    ctx.fillRect(-s * 0.14, s * 0.18 - bob, s * 0.28, s * 0.04);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-s * 0.20, s * 0.05 - bob, s * 0.40, s * 0.20);

    // Cabeza cúbica con el avatar del usuario
    const headSize = Math.floor(s * 0.50);
    const hx = -headSize / 2;
    const hy = -s * 0.37 - bob;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(hx, hy, headSize, headSize);

    if (this.avatarImgLoaded && this.avatarImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx + 1, hy + 1, headSize - 2, headSize - 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      if (dir === 3) {
        ctx.scale(-1, 1);
        ctx.drawImage(this.avatarImg, -headSize / 2, hy, headSize, headSize);
      } else {
        ctx.drawImage(this.avatarImg, hx, hy, headSize, headSize);
      }
      ctx.restore();
    } else if (this.avatarEmoji) {
      ctx.font = `${Math.round(headSize * 0.72)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.avatarEmoji, 0, hy + headSize * 0.52);
    } else {
      ctx.fillStyle = '#D4A373';
      ctx.fillRect(hx + 1, hy + 1, headSize - 2, headSize - 2);
      ctx.fillStyle = '#4B3621';
      ctx.fillRect(hx + 1, hy + 1, headSize - 2, headSize * 0.22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hx + headSize * 0.18, hy + headSize * 0.44, headSize * 0.22, headSize * 0.14);
      ctx.fillRect(hx + headSize * 0.60, hy + headSize * 0.44, headSize * 0.22, headSize * 0.14);
      ctx.fillStyle = '#3B28CC';
      ctx.fillRect(hx + headSize * 0.26, hy + headSize * 0.44, headSize * 0.12, headSize * 0.14);
      ctx.fillRect(hx + headSize * 0.62, hy + headSize * 0.44, headSize * 0.12, headSize * 0.14);
    }

    // Casco de Diamante pixel-art 3D (visera superior + protectores laterales)
    const helmH = Math.max(5, Math.floor(headSize * 0.24));
    const sideW = Math.max(3, Math.floor(headSize * 0.12));
    ctx.fillStyle = '#2EE6D6';
    ctx.fillRect(hx - 1, hy - 2, headSize + 2, helmH);
    ctx.fillRect(hx - 1, hy + helmH - 2, sideW, Math.floor(headSize * 0.35));
    ctx.fillRect(hx + headSize + 1 - sideW, hy + helmH - 2, sideW, Math.floor(headSize * 0.35));
    // Brillo pixelado del casco
    ctx.fillStyle = '#A5F3FC';
    ctx.fillRect(hx + 2, hy, Math.floor(headSize * 0.38), Math.max(2, Math.floor(helmH * 0.45)));
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(hx, hy, headSize, headSize);
    ctx.strokeRect(hx - 1, hy - 2, headSize + 2, helmH);

    // Pico de diamante pixel-art en mano al picar o tablón de roble al tender puente
    if (this.swingTimer > 0 && atlas) {
      const swing = Math.sin(this.swingTimer * 26) * 0.45;
      const toolSize = Math.floor(s * 0.46);
      ctx.save();
      ctx.translate(d.dx * s * 0.34, d.dy * s * 0.34);
      ctx.rotate(swing);
      ctx.imageSmoothingEnabled = false;
      const sprite = this.swingType === 'mine' ? atlas.pickaxe : atlas.plankIcon;
      ctx.drawImage(sprite, -toolSize / 2, -toolSize / 2, toolSize, toolSize);
      ctx.restore();
    }

    ctx.restore();
  }
}
