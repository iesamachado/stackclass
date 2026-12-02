// ═══════════════════════════════════════════════════════════════════════
//  POKÉCODE — engine.js
//  Motor de simulación paso a paso, sensores del entorno, renderizado 2D
//  pixel-art retro-moderno, animación de captura Pokéball y audio 8-bit.
// ═══════════════════════════════════════════════════════════════════════

import { findTile } from './levels.js';
import { getPokemonSpriteUrl } from './pokedex.js';

export const DIRS = [
  { dx: 0,  dy: -1, name: 'Norte' }, // 0
  { dx: 1,  dy: 0,  name: 'Este'  }, // 1
  { dx: 0,  dy: 1,  name: 'Sur'   }, // 2
  { dx: -1, dy: 0,  name: 'Oeste' }  // 3
];

export const WALKABLE_TILES = new Set(['.', 'G', 'S', 'P']);

const BIOME_PALETTES = {
  meadow:     { bg: '#6BBF59', grassLight: '#7ED967', path: '#EED9A7', pathEdge: '#C9AF76', tree: '#2D6A4F', treeHi: '#40916C', rock: '#8D99AE', water: '#38BDF8' },
  forest:     { bg: '#3E8E5A', grassLight: '#52B788', path: '#DFC797', pathEdge: '#B89D67', tree: '#1B4332', treeHi: '#2D6A4F', rock: '#7F8C8D', water: '#0EA5E9' },
  coast:      { bg: '#38BDF8', grassLight: '#7DD3FC', path: '#F3DFB1', pathEdge: '#CCA86C', tree: '#0F766E', treeHi: '#14B8A6', rock: '#94A3B8', water: '#0284C7' },
  cave:       { bg: '#57534E', grassLight: '#78716C', path: '#D6CCC2', pathEdge: '#A89F91', tree: '#44403C', treeHi: '#57534E', rock: '#78716C', water: '#0369A1' },
  powerplant: { bg: '#334155', grassLight: '#475569', path: '#E2E8F0', pathEdge: '#94A3B8', tree: '#1E293B', treeHi: '#475569', rock: '#64748B', water: '#0284C7' },
  marsh:      { bg: '#4D7C0F', grassLight: '#65A30D', path: '#E7D5A8', pathEdge: '#BFA774', tree: '#365314', treeHi: '#4D7C0F', rock: '#78716C', water: '#0EA5E9' },
  tower:      { bg: '#312E81', grassLight: '#4338CA', path: '#E0E7FF', pathEdge: '#A5B4FC', tree: '#1E1B4B', treeHi: '#3730A3', rock: '#6366F1', water: '#0284C7' },
  safari:     { bg: '#65A30D', grassLight: '#84CC16', path: '#FDE68A', pathEdge: '#D97706', tree: '#3F6212', treeHi: '#4D7C0F', rock: '#92400E', water: '#0284C7' },
  victory:    { bg: '#7C2D12', grassLight: '#9A3412', path: '#FED7AA', pathEdge: '#EA580C', tree: '#431407', treeHi: '#7C2D12', rock: '#A8A29E', water: '#0284C7' },
  league:     { bg: '#1E1B4B', grassLight: '#312E81', path: '#FEF3C7', pathEdge: '#F59E0B', tree: '#0F172A', treeHi: '#334155', rock: '#94A3B8', water: '#0284C7' }
};

// ────────────────────────────────────────────────────────────────────────
//  AUDIO 8-BIT SINTETIZADO (Web Audio API sin dependencias)
// ────────────────────────────────────────────────────────────────────────
class RetroAudio {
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

  playTone(freq, duration = 0.08, type = 'square', volume = 0.08, delay = 0) {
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

  step()   { this.playTone(340, 0.055, 'triangle', 0.08); }
  turn()   { this.playTone(520, 0.05, 'square', 0.05); }
  bump()   { this.playTone(130, 0.18, 'sawtooth', 0.11); this.playTone(95, 0.18, 'sawtooth', 0.09, 0.08); }
  throwBall() {
    this.playTone(380, 0.07, 'sine', 0.08, 0);
    this.playTone(580, 0.09, 'sine', 0.08, 0.06);
  }
  wobble() { this.playTone(260, 0.07, 'triangle', 0.08); }
  captureFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, i === 3 ? 0.35 : 0.11, 'square', 0.08, i * 0.11));
  }
}

export const retroAudio = new RetroAudio();

// ────────────────────────────────────────────────────────────────────────
//  MOTOR DE SIMULACIÓN PURO (Usable también en pruebas automatizadas Node)
// ────────────────────────────────────────────────────────────────────────
export class PokeSimulation {
  constructor(level) {
    this.level = level;
    this.grid = level.grid;
    this.rows = this.grid.length;
    this.cols = this.grid[0].length;
    this.start = findTile(this.grid, 'S');
    this.goal = findTile(this.grid, 'P');
    this.reset();
  }

  reset() {
    this.x = this.start.x;
    this.y = this.start.y;
    this.dir = this.level.startDir;
    this.steps = 0;
    this.status = 'idle'; // idle | running | won | failed
    this.failReason = null;
    this.bumpedTile = null;
    this.visited = new Set([`${this.x},${this.y}`]);
  }

  getTile(x, y) {
    if (y < 0 || y >= this.rows || x < 0 || x >= this.cols) return '#';
    return this.grid[y][x];
  }

  isWalkable(x, y) {
    return WALKABLE_TILES.has(this.getTile(x, y));
  }

  isAtGoal() {
    return this.x === this.goal.x && this.y === this.goal.y;
  }

  distanceToGoal() {
    return Math.abs(this.x - this.goal.x) + Math.abs(this.y - this.goal.y);
  }

  evaluateSensor(sensor) {
    const aheadDir = DIRS[this.dir];
    const ax = this.x + aheadDir.dx;
    const ay = this.y + aheadDir.dy;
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
      case 'water_ahead':
        return aheadTile === 'W';
      case 'tall_grass_ahead':
        return aheadTile === 'G';
      case 'obstacle_ahead':
        return !this.isWalkable(ax, ay);
      default:
        return false;
    }
  }

  moveForward() {
    const d = DIRS[this.dir];
    const nx = this.x + d.dx;
    const ny = this.y + d.dy;
    const tile = this.getTile(nx, ny);
    this.steps++;

    if (!this.isWalkable(nx, ny)) {
      this.status = 'failed';
      this.bumpedTile = tile;
      const obstacleName = tile === 'W'
        ? 'el agua 💧 (¡tu entrenador no sabe nadar!)'
        : tile === 'R'
          ? 'una roca gigante 🪨'
          : 'un árbol o muro del borde 🌲';
      this.failReason = `¡Ups! Tu entrenador ha chocado contra ${obstacleName}. Prueba a girar antes de avanzar.`;
      return { ok: false, tile, x: this.x, y: this.y };
    }

    this.x = nx;
    this.y = ny;
    this.visited.add(`${this.x},${this.y}`);

    if (this.isAtGoal()) {
      this.status = 'won';
    }
    return { ok: true, tile, x: this.x, y: this.y, won: this.status === 'won' };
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

  /**
   * Generador paso a paso seguro sobre el AST compilado.
   * Produce eventos { action, blockId, sensor, sensorResult, ok, won, failReason }
   */
  *createStepper(ast, maxSteps = 450) {
    const functions = ast.functions || {};
    let ops = 0;

    const checkLimit = () => {
      ops++;
      if (ops > maxSteps) {
        this.status = 'failed';
        this.failReason = '¡Bucle infinito detectado! 🌀 Tu algoritmo dio demasiados pasos sin atrapar al Pokémon. Revisa tus condiciones de giro.';
        return false;
      }
      return true;
    };

    const self = this;

    function* execList(nodes, depth) {
      if (depth > 20) {
        self.status = 'failed';
        self.failReason = '¡Demasiadas llamadas anidadas entre rutinas! Evita que una rutina se llame a sí misma sin parar.';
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
          while (!self.isAtGoal() && self.status !== 'failed') {
            if (!checkLimit()) {
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
            if (node.body.length === 0) {
              self.status = 'failed';
              self.failReason = 'Tu bloque "mientras" está vacío. Coloca acciones dentro para mover al entrenador.';
              yield { action: 'error', blockId: node.blockId, failReason: self.failReason };
              return;
            }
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
            self.failReason = `Llamaste a la rutina "${node.name}", pero todavía no la has definido con bloques dentro.`;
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
      if (this.isAtGoal()) {
        this.status = 'won';
      } else {
        this.status = 'failed';
        const dist = this.distanceToGoal();
        this.failReason = `¡Casi! Tu código terminó sin chocar, pero aún estás a ${dist} casilla${dist !== 1 ? 's' : ''} del Pokémon. ¡Añade o ajusta tus bloques!`;
      }
    }
    yield { action: 'done', won: this.status === 'won', failReason: this.failReason };
  }
}

// ────────────────────────────────────────────────────────────────────────
//  RENDERIZADOR CANVAS 2D (Estética Pixel-Art Retro-Moderna Pokémon)
// ────────────────────────────────────────────────────────────────────────
export class PokeCanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = null;
    this.pokemonImg = null;
    this.pokemonImgLoaded = false;

    // Avatar personalizado del usuario (imagen URL o emoji)
    this.avatarImg = null;
    this.avatarImgLoaded = false;
    this.avatarEmoji = null;

    // Interpolación visual del entrenador
    this.visualX = 1;
    this.visualY = 1;
    this.bumpOffset = { x: 0, y: 0 };
    this.bumpTimer = 0;

    // Estado de animación de captura
    this.captureAnim = null; // { phase, t, fromX, fromY, toX, toY, particles }
    this.pokemonCaptured = false;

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
    this.captureAnim = null;
    this.pokemonCaptured = false;

    // Precargar sprite oficial de PokeAPI
    this.pokemonImgLoaded = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.pokemonImg = img;
      this.pokemonImgLoaded = true;
    };
    img.onerror = () => {
      this.pokemonImgLoaded = false;
    };
    img.src = getPokemonSpriteUrl(sim.level.pokemonId);
  }

  /**
   * Configura el avatar del usuario (URL de imagen/SVG o emoji) como cara del entrenador
   */
  setTrainerAvatar(rawAvatar, fallbackUrl = '') {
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
        if (nextFallback && nextFallback !== url) {
          loadUrl(nextFallback, '');
        }
      };
      img.src = url;
    };

    loadUrl(val || fallbackUrl, fallbackUrl);
  }

  syncTrainerImmediate() {
    if (!this.sim) return;
    this.visualX = this.sim.x;
    this.visualY = this.sim.y;
    this.captureAnim = null;
    this.pokemonCaptured = false;
  }

  triggerBump(dir) {
    const d = DIRS[dir];
    this.bumpOffset = { x: d.dx * 0.28, y: d.dy * 0.28 };
    this.bumpTimer = 0.35;
  }

  /**
   * Ejecuta la animación de lanzamiento de Pokéball y captura (~1.9s)
   */
  playCaptureAnimation() {
    return new Promise((resolve) => {
      if (!this.sim) { resolve(); return; }
      const d = DIRS[this.sim.dir];
      this.captureAnim = {
        elapsed: 0,
        duration: 1.85,
        fromX: this.sim.goal.x - d.dx * 0.7,
        fromY: this.sim.goal.y - d.dy * 0.7,
        toX: this.sim.goal.x,
        toY: this.sim.goal.y,
        wobbleSoundCount: 0,
        fanfarePlayed: false,
        particles: [],
        onComplete: resolve
      };
      retroAudio.throwBall();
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

  stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _update(dt) {
    if (!this.sim) return;
    // Suavizado rápido de posición del entrenador
    const lerp = Math.min(1, dt * 16);
    this.visualX += (this.sim.x - this.visualX) * lerp;
    this.visualY += (this.sim.y - this.visualY) * lerp;

    if (this.bumpTimer > 0) {
      this.bumpTimer = Math.max(0, this.bumpTimer - dt);
      if (this.bumpTimer === 0) this.bumpOffset = { x: 0, y: 0 };
    }

    if (this.captureAnim) {
      this.captureAnim.elapsed += dt;
      const e = this.captureAnim.elapsed;

      // Wobble sounds at 0.55s, 0.90s, 1.25s
      if (e >= 0.55 && this.captureAnim.wobbleSoundCount === 0) {
        this.captureAnim.wobbleSoundCount = 1;
        retroAudio.wobble();
      } else if (e >= 0.90 && this.captureAnim.wobbleSoundCount === 1) {
        this.captureAnim.wobbleSoundCount = 2;
        retroAudio.wobble();
      } else if (e >= 1.25 && this.captureAnim.wobbleSoundCount === 2) {
        this.captureAnim.wobbleSoundCount = 3;
        retroAudio.wobble();
      }

      if (e >= 1.48 && !this.captureAnim.fanfarePlayed) {
        this.captureAnim.fanfarePlayed = true;
        this.pokemonCaptured = true;
        retroAudio.captureFanfare();
        // Generar estrellas doradas
        for (let i = 0; i < 14; i++) {
          const angle = (Math.PI * 2 * i) / 14;
          const speed = 1.4 + Math.random() * 1.4;
          this.captureAnim.particles.push({
            x: 0, y: 0,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            life: 1
          });
        }
      }

      this.captureAnim.particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 2.2 * dt;
        p.life = Math.max(0, p.life - dt * 1.8);
      });

      if (e >= this.captureAnim.duration) {
        const done = this.captureAnim.onComplete;
        this.captureAnim = null;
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

    const pal = BIOME_PALETTES[this.sim.level.biome] || BIOME_PALETTES.meadow;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = 12;
    const tileSize = Math.floor(Math.min(
      (cssW - pad * 2) / this.sim.cols,
      (cssH - pad * 2) / this.sim.rows
    ));
    const offsetX = Math.floor((cssW - tileSize * this.sim.cols) / 2);
    const offsetY = Math.floor((cssH - tileSize * this.sim.rows) / 2);

    // 1. Dibujar mapa de casillas
    for (let y = 0; y < this.sim.rows; y++) {
      for (let x = 0; x < this.sim.cols; x++) {
        const ch = this.sim.grid[y][x];
        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;
        this._drawTile(ctx, ch, px, py, tileSize, x, y, pal);
      }
    }

    // 2. Dibujar Pokémon objetivo (si no fue absorbido todavía)
    const hidePokemon = this.pokemonCaptured || (this.captureAnim && this.captureAnim.elapsed > 0.42);
    if (!hidePokemon) {
      const gx = offsetX + this.sim.goal.x * tileSize;
      const gy = offsetY + this.sim.goal.y * tileSize;
      this._drawPokemon(ctx, gx, gy, tileSize);
    }

    // 3. Dibujar entrenador Pokémon
    const shake = this.bumpTimer > 0 ? Math.sin(this.bumpTimer * 48) * 0.14 : 0;
    const tx = offsetX + (this.visualX + this.bumpOffset.x * (this.bumpTimer / 0.35) + shake) * tileSize;
    const ty = offsetY + (this.visualY + this.bumpOffset.y * (this.bumpTimer / 0.35)) * tileSize;
    this._drawTrainer(ctx, tx, ty, tileSize, this.sim.dir);

    // 4. Animación de captura con Pokéball
    if (this.captureAnim) {
      this._drawCaptureAnimation(ctx, offsetX, offsetY, tileSize);
    } else if (this.pokemonCaptured) {
      const gx = offsetX + this.sim.goal.x * tileSize + tileSize / 2;
      const gy = offsetY + this.sim.goal.y * tileSize + tileSize * 0.56;
      this._drawPokeball(ctx, gx, gy, tileSize * 0.24, 0, true);
    }

    ctx.restore();
  }

  _drawTile(ctx, ch, px, py, s, gx, gy, pal) {
    // Base
    const checker = (gx + gy) % 2 === 0;
    if (ch === '.' || ch === 'S' || ch === 'P' || ch === 'G') {
      ctx.fillStyle = pal.path;
      ctx.fillRect(px, py, s, s);
      // Borde sutil de cuadrícula
      ctx.strokeStyle = pal.pathEdge;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

      // Piedritas decorativas sutiles
      if (ch === '.' && (gx * 7 + gy * 13) % 5 === 0) {
        ctx.fillStyle = pal.pathEdge;
        ctx.fillRect(px + s * 0.25, py + s * 0.68, Math.max(2, s * 0.09), Math.max(2, s * 0.07));
        ctx.fillRect(px + s * 0.65, py + s * 0.28, Math.max(2, s * 0.07), Math.max(2, s * 0.07));
      }

      // Huella de camino recorrido
      if (this.sim.visited.has(`${gx},${gy}`) && !(gx === this.sim.x && gy === this.sim.y)) {
        ctx.fillStyle = 'rgba(255, 203, 5, 0.28)';
        ctx.beginPath();
        ctx.arc(px + s / 2, py + s / 2, s * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Marcador de inicio
      if (ch === 'S') {
        ctx.fillStyle = 'rgba(42, 117, 187, 0.22)';
        ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
      }

      // Hierba alta animada
      if (ch === 'G') {
        ctx.fillStyle = '#2F9E44';
        ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
        const sway = Math.sin(this.animTime * 3.5 + gx + gy) * (s * 0.04);
        ctx.fillStyle = '#51CF66';
        for (let i = 0; i < 3; i++) {
          const bx = px + s * (0.22 + i * 0.26);
          ctx.beginPath();
          ctx.moveTo(bx - s * 0.08, py + s * 0.85);
          ctx.lineTo(bx + sway, py + s * 0.22);
          ctx.lineTo(bx + s * 0.1, py + s * 0.85);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#1B5E20';
        ctx.fillRect(px + 2, py + s * 0.78, s - 4, s * 0.16);
      }
      return;
    }

    if (ch === 'W') {
      // Agua animada
      ctx.fillStyle = pal.water;
      ctx.fillRect(px, py, s, s);
      const wave = Math.sin(this.animTime * 3 + gx * 0.9 + gy * 0.5) * (s * 0.06);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(px + s * 0.15 + wave, py + s * 0.3, s * 0.32, Math.max(2, s * 0.07));
      ctx.fillRect(px + s * 0.48 - wave, py + s * 0.65, s * 0.32, Math.max(2, s * 0.07));
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      return;
    }

    // Fondo césped/caverna para árboles y rocas
    ctx.fillStyle = checker ? pal.bg : pal.grassLight;
    ctx.fillRect(px, py, s, s);

    if (ch === 'R') {
      // Roca pixel-art 3D
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(px + s * 0.12, py + s * 0.18, s * 0.76, s * 0.7, s * 0.22);
      ctx.fill();
      ctx.fillStyle = pal.rock;
      ctx.beginPath();
      ctx.roundRect(px + s * 0.15, py + s * 0.14, s * 0.7, s * 0.58, s * 0.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(px + s * 0.26, py + s * 0.24, s * 0.24, s * 0.12);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px + s * 0.12, py + s * 0.14, s * 0.76, s * 0.74, s * 0.22);
      ctx.stroke();
      return;
    }

    // Árbol / muro '#'
    // Tronco
    ctx.fillStyle = '#6D4C41';
    ctx.fillRect(px + s * 0.38, py + s * 0.66, s * 0.24, s * 0.26);
    // Copa redondeada estilo Kanto
    ctx.fillStyle = pal.tree;
    ctx.beginPath();
    ctx.arc(px + s * 0.5, py + s * 0.45, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.treeHi;
    ctx.beginPath();
    ctx.arc(px + s * 0.44, py + s * 0.38, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px + s * 0.5, py + s * 0.45, s * 0.38, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawPokemon(ctx, px, py, s) {
    const bob = Math.sin(this.animTime * 4.2) * (s * 0.06);
    const cx = px + s / 2;
    const cy = py + s / 2;

    // Aura dorada de objetivo
    const pulse = 0.32 + Math.sin(this.animTime * 4) * 0.05;
    ctx.fillStyle = 'rgba(255, 203, 5, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, py + s * 0.8, s * pulse, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.pokemonImgLoaded && this.pokemonImg) {
      const drawSize = s * 1.15;
      ctx.drawImage(
        this.pokemonImg,
        cx - drawSize / 2,
        cy - drawSize / 2 + bob - s * 0.04,
        drawSize,
        drawSize
      );
    } else {
      // Fallback limpio si no hay red: Pokéball brillante
      this._drawPokeball(ctx, cx, cy + bob, s * 0.32, 0, false);
    }
  }

  _drawTrainer(ctx, px, py, s, dir) {
    const cx = px + s / 2;
    const cy = py + s / 2;
    const bob = Math.abs(Math.sin(this.animTime * 6)) * (s * 0.03);

    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, py + s * 0.87, s * 0.3, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flecha indicadora de orientación delante del entrenador
    const d = DIRS[dir];
    const arrowX = cx + d.dx * (s * 0.42);
    const arrowY = cy + d.dy * (s * 0.42);
    ctx.fillStyle = '#FFCB05';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const angle = Math.atan2(d.dy, d.dx);
    ctx.moveTo(arrowX + Math.cos(angle) * s * 0.12, arrowY + Math.sin(angle) * s * 0.12);
    ctx.lineTo(arrowX + Math.cos(angle + 2.4) * s * 0.1, arrowY + Math.sin(angle + 2.4) * s * 0.1);
    ctx.lineTo(arrowX + Math.cos(angle - 2.4) * s * 0.1, arrowY + Math.sin(angle - 2.4) * s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cuerpo (chaqueta azul entrenador Pokémon)
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - s * 0.21, cy + s * 0.1 - bob, s * 0.42, s * 0.28, s * 0.09);
    ctx.fill();
    ctx.stroke();
    // Detalle blanco central de la chaqueta
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - s * 0.04, cy + s * 0.12 - bob, s * 0.08, s * 0.23);

    // Cabeza con el avatar del usuario
    const headY = cy - s * 0.08 - bob;
    const headR = s * 0.255;

    ctx.fillStyle = this.avatarImgLoaded || this.avatarEmoji ? '#FFFFFF' : '#FDE0B6';
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    if (this.avatarImgLoaded && this.avatarImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, headY, headR - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      // Voltear ligeramente si mira al oeste para darle más dinamismo
      if (dir === 3) {
        ctx.translate(cx, headY);
        ctx.scale(-1, 1);
        ctx.drawImage(this.avatarImg, -headR, -headR, headR * 2, headR * 2);
      } else {
        ctx.drawImage(this.avatarImg, cx - headR, headY - headR, headR * 2, headR * 2);
      }
      ctx.restore();
    } else if (this.avatarEmoji) {
      ctx.save();
      ctx.font = `${Math.round(headR * 1.45)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.avatarEmoji, cx, headY + s * 0.02);
      ctx.restore();
    } else if (dir !== 0) {
      // Fallback clásico si no hay avatar
      ctx.fillStyle = '#111827';
      const ex = cx + d.dx * s * 0.06;
      const ey = headY + s * 0.02;
      ctx.fillRect(ex - s * 0.07, ey, Math.max(2, s * 0.045), Math.max(2, s * 0.055));
      ctx.fillRect(ex + s * 0.03, ey, Math.max(2, s * 0.045), Math.max(2, s * 0.055));
    }

    // Contorno negro nítido de la cabeza
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.stroke();

    // Gorra roja Pokémon posada en la parte superior (sin tapar la cara)
    const capY = headY - headR * 0.56;
    const capR = headR * 0.96;
    ctx.fillStyle = '#E3350D';
    ctx.beginPath();
    ctx.arc(cx, capY, capR, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Emblema blanco de la gorra
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - s * 0.06, capY - capR * 0.72, s * 0.12, s * 0.065);

    // Visera mirando hacia dir
    ctx.fillStyle = '#B91C1C';
    const brimX = cx + d.dx * s * 0.14;
    const brimY = capY - s * 0.02 + d.dy * s * 0.03;
    ctx.beginPath();
    ctx.roundRect(brimX - s * 0.14, brimY, s * 0.28, s * 0.065, 3);
    ctx.fill();
    ctx.stroke();
  }

  _drawPokeball(ctx, cx, cy, r, rotation = 0, captured = false) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    // Mitad superior roja
    ctx.fillStyle = '#E3350D';
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Mitad inferior blanca
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    // Contorno y banda negra
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();

    // Botón central
    ctx.fillStyle = captured ? '#22C55E' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawCaptureAnimation(ctx, offsetX, offsetY, s) {
    const a = this.captureAnim;
    const e = a.elapsed;
    const gx = offsetX + a.toX * s + s / 2;
    const gy = offsetY + a.toY * s + s * 0.56;

    if (e < 0.42) {
      // Fase 1: Lanzamiento parabólico
      const t = e / 0.42;
      const sx = offsetX + a.fromX * s + s / 2;
      const sy = offsetY + a.fromY * s + s * 0.56;
      const bx = sx + (gx - sx) * t;
      const by = sy + (gy - sy) * t - Math.sin(t * Math.PI) * s * 0.9;
      this._drawPokeball(ctx, bx, by, s * 0.25, t * Math.PI * 4, false);
    } else if (e < 0.55) {
      // Fase 2: Flash rojo de absorción
      const t = (e - 0.42) / 0.13;
      ctx.fillStyle = `rgba(255, 80, 80, ${1 - t})`;
      ctx.beginPath();
      ctx.arc(gx, gy, s * (0.2 + t * 0.55), 0, Math.PI * 2);
      ctx.fill();
      this._drawPokeball(ctx, gx, gy, s * 0.26, 0, false);
    } else if (e < 1.48) {
      // Fase 3: 3 sacudidas de suspense
      const wobblePhase = (e - 0.55) / 0.93;
      const rot = Math.sin(wobblePhase * Math.PI * 6) * 0.42 * (1 - wobblePhase * 0.2);
      this._drawPokeball(ctx, gx, gy, s * 0.26, rot, false);
    } else {
      // Fase 4: ¡Capturado! Estrellas doradas
      this._drawPokeball(ctx, gx, gy, s * 0.26, 0, true);
      a.particles.forEach(p => {
        if (p.life <= 0) return;
        ctx.fillStyle = `rgba(255, 203, 5, ${p.life})`;
        ctx.strokeStyle = `rgba(0, 0, 0, ${p.life * 0.8})`;
        ctx.lineWidth = 1.2;
        const px = gx + p.x * s;
        const py = gy + p.y * s;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(3, s * 0.08 * p.life), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }
}
