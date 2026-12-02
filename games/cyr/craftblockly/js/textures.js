// ═══════════════════════════════════════════════════════════════════════
//  CRAFTCODE — textures.js
//  Atlas procedural 16×16 pixel-art fiel a los bloques clásicos de
//  Minecraft (césped, camino, piedra, adoquín, menas, tronco de roble,
//  tablones, bedrock, lava y agua animadas, prismarina, nether, sculk,
//  obsidiana, piedra del End, purpur, diamante y pico de diamante).
//  100% autónomo (sin URLs externas) y lazy-init seguro para Node.js.
// ═══════════════════════════════════════════════════════════════════════

function pxHash(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function makeSprite(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);
  return c;
}

function fillNoise(ctx, size, palette, seed, stretchX = 1, stretchY = 1) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = pxHash(Math.floor(x / stretchX), Math.floor(y / stretchY), seed);
      const idx = Math.min(palette.length - 1, Math.floor(r * palette.length));
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawPixelMatrix(ctx, rows, colorMap) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = colorMap[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

// ── Generadores de Bloques 16×16 ────────────────────────────────────────

function createGrassTop() {
  return makeSprite(16, (ctx) => {
    const pal = ['#5D9B37', '#67A83E', '#538E30', '#72B545', '#4B822A', '#60A039'];
    fillNoise(ctx, 16, pal, 11);
    // Pequeños brillos de briznas
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(x, y, 99);
        if (r > 0.88) { ctx.fillStyle = '#82C651'; ctx.fillRect(x, y, 1, 1); }
        else if (r < 0.08) { ctx.fillStyle = '#3F6F23'; ctx.fillRect(x, y, 1, 1); }
      }
    }
  });
}

function createGrassSide() {
  return makeSprite(16, (ctx) => {
    // Tierra base abajo
    const dirt = ['#866043', '#79553A', '#966C4A', '#6A4930', '#8E6545'];
    fillNoise(ctx, 16, dirt, 22);
    // Piedritas grises en la tierra
    for (let y = 5; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (pxHash(x, y, 27) > 0.93) {
          ctx.fillStyle = '#9E9E9E';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // Borde de césped colgando arriba (dientes irregulares clásicos de Minecraft)
    const overhangs = [4, 5, 4, 3, 5, 6, 4, 3, 4, 5, 6, 4, 3, 5, 4, 4];
    for (let x = 0; x < 16; x++) {
      const h = overhangs[x];
      for (let y = 0; y < h; y++) {
        const r = pxHash(x, y, 31);
        ctx.fillStyle = y === h - 1 ? '#3F6F23' : (r > 0.55 ? '#6BB040' : '#589634');
        ctx.fillRect(x, y, 1, 1);
      }
      // Sombra bajo el césped
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, h, 1, 1);
    }
  });
}

function createDirtPath() {
  return makeSprite(16, (ctx) => {
    const pal = ['#A88C54', '#9C804A', '#B4985E', '#8F7340', '#A1854E'];
    fillNoise(ctx, 16, pal, 41);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(x, y, 47);
        if (r > 0.91) { ctx.fillStyle = '#C4AA70'; ctx.fillRect(x, y, 1, 1); }
        else if (r < 0.08) { ctx.fillStyle = '#7A5E32'; ctx.fillRect(x, y, 1, 1); }
      }
    }
  });
}

function createStone(seed = 51, tint = null) {
  return makeSprite(16, (ctx) => {
    const base = tint || ['#7F7F7F', '#878787', '#757575', '#6E6E6E', '#8D8D8D'];
    // Estratos horizontales suaves típicos de stone.png
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(Math.floor(x / 2), y, seed) * 0.65 + pxHash(x, y, seed + 7) * 0.35;
        ctx.fillStyle = base[Math.min(base.length - 1, Math.floor(r * base.length))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createSmoothStone() {
  return makeSprite(16, (ctx) => {
    const base = ['#9E9E9E', '#A5A5A5', '#969696', '#A0A0A0'];
    fillNoise(ctx, 16, base, 61);
    // Borde de losa pulida de Minecraft
    ctx.fillStyle = '#B8B8B8';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillStyle = '#6D6D6D';
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#858585';
    ctx.fillRect(1, 14, 14, 1);
  });
}

function createCobblestone(mossy = false, oreColor = null) {
  return makeSprite(16, (ctx) => {
    // Patrón clásico de adoquín 16×16 (piedras redondeadas con mortero oscuro)
    const map = [
      'MMMMMMMMMMMMMMMM',
      'MLLMMHHHMMLLMMHM',
      'MLDMMHHDMMLDMMDM',
      'MDDMMDDDMMDDDDDM',
      'MMMMMMMMMMMMMMMM',
      'MMHHHMMLLMMHHHMM',
      'MMHHDMMLDMMHHDMM',
      'MMDDDMMDDDDDDDMM',
      'MMMMMMMMMMMMMMMM',
      'MLLMMHHHMMLLMMHM',
      'MLDMMHHDMMLDMMDM',
      'MDDMMDDDMMDDDDDM',
      'MMMMMMMMMMMMMMMM',
      'MMHHHMMLLMMHHMMM',
      'MMHHDMMLDMMHDMMM',
      'MMDDDMMDDDDDDMMM'
    ];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const ch = map[y][x];
        const r = pxHash(x, y, mossy ? 73 : 71);
        let col = '#7C7C7C';
        if (ch === 'M') col = r > 0.5 ? '#484848' : '#555555';
        else if (ch === 'H') col = r > 0.5 ? '#9E9E9E' : '#8F8F8F';
        else if (ch === 'L') col = r > 0.5 ? '#888888' : '#7B7B7B';
        else if (ch === 'D') col = r > 0.5 ? '#6B6B6B' : '#606060';

        if (mossy && (ch === 'M' || (r > 0.68 && ch !== 'H'))) {
          col = r > 0.72 ? '#5E9336' : (r > 0.4 ? '#4B792A' : '#3A611F');
        }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    if (oreColor) {
      // Vetas de mena pixeladas (hierro o redstone)
      const spots = [[3, 2], [4, 2], [4, 3], [10, 6], [11, 6], [11, 7], [5, 10], [6, 10], [6, 11], [12, 13], [13, 13]];
      spots.forEach(([sx, sy], i) => {
        ctx.fillStyle = i % 3 === 0 ? oreColor[0] : (i % 3 === 1 ? oreColor[1] : oreColor[2]);
        ctx.fillRect(sx, sy, 1, 1);
      });
    }
  });
}

function createOakLogTop() {
  return makeSprite(16, (ctx) => {
    const bark = ['#584225', '#684F2D', '#4A361D'];
    const rings = ['#C5A36E', '#B08C57', '#9B7846', '#D2B37D'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const edge = x === 0 || y === 0 || x === 15 || y === 15;
        const innerBark = x === 1 || y === 1 || x === 14 || y === 14;
        const r = pxHash(x, y, 81);
        if (edge) {
          ctx.fillStyle = bark[Math.floor(r * bark.length)];
        } else if (innerBark) {
          ctx.fillStyle = r > 0.45 ? '#755834' : '#624829';
        } else {
          const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          const ringIdx = Math.floor(dist) % 2 === 0 ? 0 : 2;
          ctx.fillStyle = rings[(ringIdx + (r > 0.5 ? 1 : 0)) % rings.length];
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createOakLogSide() {
  return makeSprite(16, (ctx) => {
    const pal = ['#5D4628', '#6B5230', '#4E3A20', '#785D38', '#42301A'];
    // Estrías verticales de corteza de roble
    for (let x = 0; x < 16; x++) {
      const colShift = Math.floor(pxHash(x, 0, 88) * pal.length);
      for (let y = 0; y < 16; y++) {
        const r = pxHash(x, Math.floor(y / 2), 89);
        const idx = (colShift + (r > 0.65 ? 1 : r < 0.25 ? 4 : 0)) % pal.length;
        ctx.fillStyle = pal[idx];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createOakPlanks(palette = null) {
  return makeSprite(16, (ctx) => {
    const pal = palette || ['#BC9862', '#AE8A54', '#C7A46E', '#9F7C49', '#B5905B'];
    const seam = palette ? '#3B2816' : '#6F532E';
    const hi = palette ? '#D8B982' : '#D4B47D';
    fillNoise(ctx, 16, pal, 93, 2, 1);
    // 4 tablones horizontales con juntas verticales escalonadas
    [0, 4, 8, 12].forEach((rowY, idx) => {
      ctx.fillStyle = hi;
      ctx.fillRect(0, rowY, 16, 1);
      ctx.fillStyle = seam;
      ctx.fillRect(0, rowY + 3, 16, 1);
      const jointX = [5, 11, 3, 9][idx];
      ctx.fillRect(jointX, rowY, 1, 4);
      ctx.fillStyle = hi;
      ctx.fillRect((jointX + 1) % 16, rowY + 1, 1, 2);
    });
  });
}

function createBedrock(palette = null, seed = 101) {
  return makeSprite(16, (ctx) => {
    // Clásico mosaico de alto contraste de Bedrock
    const pal = palette || ['#141414', '#2C2C2C', '#484848', '#686868', '#8F8F8F', '#222222'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const block = pxHash(Math.floor(x / 2), Math.floor(y / 2), seed);
        const fine = pxHash(x, y, seed + 13);
        const v = block * 0.62 + fine * 0.38;
        ctx.fillStyle = pal[Math.min(pal.length - 1, Math.floor(v * pal.length))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Borde superior sutil 3D
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 15, 16, 1);
  });
}

function createPrismarine(bricks = false) {
  return makeSprite(16, (ctx) => {
    const pal = ['#5EA89B', '#4E9488', '#6EB8AA', '#417E74', '#7BC4B6'];
    fillNoise(ctx, 16, pal, bricks ? 115 : 111);
    if (bricks) {
      ctx.fillStyle = '#2B5B53';
      for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(8, 0, 1, 4);
      ctx.fillRect(4, 4, 1, 4);
      ctx.fillRect(12, 4, 1, 4);
      ctx.fillRect(8, 8, 1, 4);
      ctx.fillRect(4, 12, 1, 4);
      ctx.fillRect(12, 12, 1, 4);
      ctx.fillStyle = '#97DFD1';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(5, 5, 6, 1);
      ctx.fillRect(9, 9, 6, 1);
    } else {
      ctx.fillStyle = '#336860';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(7, 0, 1, 16);
    }
  });
}

function createNetherBricks() {
  return makeSprite(16, (ctx) => {
    const pal = ['#3E1C21', '#32151A', '#492228', '#38181D'];
    fillNoise(ctx, 16, pal, 121);
    ctx.fillStyle = '#1B0A0D';
    [0, 4, 8, 12].forEach((y, i) => {
      ctx.fillRect(0, y + 3, 16, 1);
      const off = (i % 2) * 4;
      ctx.fillRect(off, y, 1, 4);
      ctx.fillRect((off + 8) % 16, y, 1, 4);
    });
  });
}

function createNetherrackQuartz() {
  return makeSprite(16, (ctx) => {
    const pal = ['#733030', '#5E2424', '#863A3A', '#4E1C1C', '#692B2B'];
    fillNoise(ctx, 16, pal, 131);
    // Cristales blancos de cuarzo del Nether
    const q = [[2, 3], [3, 3], [3, 4], [10, 2], [11, 2], [11, 3], [6, 9], [7, 9], [7, 10], [12, 11], [13, 11], [13, 12]];
    q.forEach(([x, y], i) => {
      ctx.fillStyle = i % 2 === 0 ? '#F3ECE2' : '#D5C9BA';
      ctx.fillRect(x, y, 1, 1);
    });
  });
}

function createSculkFloor() {
  return makeSprite(16, (ctx) => {
    const pal = ['#071820', '#0B232E', '#051218', '#0E2E3C'];
    fillNoise(ctx, 16, pal, 141);
    // Motas bioluminiscentes cian de Sculk
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(x, y, 145);
        if (r > 0.91) { ctx.fillStyle = '#00E5D4'; ctx.fillRect(x, y, 1, 1); }
        else if (r > 0.84) { ctx.fillStyle = '#0EA5E9'; ctx.fillRect(x, y, 1, 1); }
      }
    }
  });
}

function createDeepslateOre() {
  return makeSprite(16, (ctx) => {
    const pal = ['#3B3F46', '#2F3339', '#484D56', '#25292E', '#525862'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(Math.floor(x / 2), y, 151);
        ctx.fillStyle = pal[Math.floor(r * pal.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Veta de diamante / eco de Deep Dark
    const pts = [[3, 3], [4, 3], [4, 4], [11, 5], [12, 5], [5, 11], [6, 11], [10, 12], [11, 12]];
    pts.forEach(([x, y], i) => {
      ctx.fillStyle = i % 2 === 0 ? '#2EE6D6' : '#0284C7';
      ctx.fillRect(x, y, 1, 1);
    });
  });
}

function createEndStone() {
  return makeSprite(16, (ctx) => {
    const pal = ['#E4E2A4', '#DAD794', '#ECEAB2', '#CBC882', '#DFDC9B'];
    fillNoise(ctx, 16, pal, 161);
    // Cráteres porosos característicos de End Stone
    const pits = [[2, 2], [3, 2], [9, 4], [10, 4], [10, 5], [4, 10], [5, 10], [12, 12], [13, 12]];
    pits.forEach(([x, y]) => {
      ctx.fillStyle = '#B8B46E';
      ctx.fillRect(x, y, 1, 1);
    });
  });
}

function createPurpurBlock() {
  return makeSprite(16, (ctx) => {
    const pal = ['#A978A9', '#B685B6', '#9D6D9D', '#C293C2'];
    fillNoise(ctx, 16, pal, 171);
    // Cuadrícula 2×2 icónica del bloque Purpur de El End
    ctx.fillStyle = '#6E466E';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#D5A9D5';
    ctx.fillRect(0, 0, 7, 1);
    ctx.fillRect(0, 0, 1, 7);
    ctx.fillRect(8, 0, 7, 1);
    ctx.fillRect(8, 0, 1, 7);
    ctx.fillRect(0, 8, 7, 1);
    ctx.fillRect(0, 8, 1, 7);
    ctx.fillRect(8, 8, 7, 1);
    ctx.fillRect(8, 8, 1, 7);
  });
}

function createObsidian() {
  return makeSprite(16, (ctx) => {
    const pal = ['#120B1F', '#1B112E', '#0D0817', '#261842', '#170E28'];
    fillNoise(ctx, 16, pal, 181);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = pxHash(x, y, 187);
        if (r > 0.90) { ctx.fillStyle = '#4C2A85'; ctx.fillRect(x, y, 1, 1); }
        else if (r > 0.85) { ctx.fillStyle = '#361E5E'; ctx.fillRect(x, y, 1, 1); }
      }
    }
    ctx.fillStyle = 'rgba(192,132,252,0.16)';
    ctx.fillRect(0, 0, 16, 1);
  });
}

function createLavaFrame(frame) {
  return makeSprite(16, (ctx) => {
    const pal = ['#C2410C', '#EA580C', '#F97316', '#FB923C', '#FACC15', '#FEF08A'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const sx = (x + frame * 2) % 16;
        const sy = (y + frame) % 16;
        const n1 = pxHash(Math.floor(sx / 2), Math.floor(sy / 2), 201);
        const n2 = pxHash(sx, sy, 209);
        const val = n1 * 0.72 + n2 * 0.28;
        let idx = Math.floor(val * pal.length);
        if (val < 0.16) {
          ctx.fillStyle = '#9A3412';
        } else {
          ctx.fillStyle = pal[Math.min(pal.length - 1, idx)];
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createWaterFrame(frame, deep = false) {
  return makeSprite(16, (ctx) => {
    const pal = deep
      ? ['#1E3A8A', '#1D4ED8', '#2563EB', '#3B82F6']
      : ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const sx = (x + frame * 2) % 16;
        const sy = (y + frame) % 16;
        const wave = Math.sin((sx + sy) * 0.55) * 0.5 + 0.5;
        const n = pxHash(sx, sy, 221) * 0.45 + wave * 0.55;
        ctx.fillStyle = pal[Math.min(pal.length - 1, Math.floor(n * pal.length))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function createRedstoneDust(bright = false) {
  return makeSprite(16, (ctx) => {
    const rows = [
      '................',
      '.......rr.......',
      '......rRRr......',
      '......rRhr......',
      '.......rr.......',
      '....rr.rr.rr....',
      '..rrRRrRRrRRrr..',
      '.rRRhRRRRRRhRRr.',
      '.rRRRRhRRhRRRRr.',
      '..rrRRrRRrRRrr..',
      '....rr.rr.rr....',
      '.......rr.......',
      '......rRhr......',
      '......rRRr......',
      '.......rr.......',
      '................'
    ];
    drawPixelMatrix(ctx, rows, {
      r: bright ? '#B91C1C' : '#7F1D1D',
      R: bright ? '#FF2626' : '#DC2626',
      h: bright ? '#FECACA' : '#F87171'
    });
  });
}

function createDiamondSprite(isEndCrystal = false) {
  return makeSprite(16, (ctx) => {
    const rows = [
      '................',
      '.....oooooo.....',
      '....oHBBBBBo....',
      '...oHHBCCCBo....',
      '..oHBBCCCCBBo...',
      '..oBBCCWWCCBo...',
      '..oBBCCWWCCBo...',
      '..oBBCCCCCCBo...',
      '...oBBCCCCBo....',
      '....oBBCCBo.....',
      '.....oBBBo......',
      '......oBo.......',
      '.......o........',
      '................',
      '................',
      '................'
    ];
    drawPixelMatrix(ctx, rows, isEndCrystal
      ? { o: '#2E1065', B: '#C026D3', C: '#F0ABFC', H: '#FFFFFF', W: '#FAE8FF' }
      : { o: '#0B3B49', B: '#14B8A6', C: '#2EE6D6', H: '#ECFEFF', W: '#A5F3FC' }
    );
  });
}

function createPickaxeSprite() {
  return makeSprite(12, (ctx) => {
    const rows = [
      '....oooo....',
      '..ooCCCCoo..',
      '.oCHCCCCBBo.',
      '.oCo..ooBBo.',
      '..o....oBBoo',
      '......oWoBBo',
      '.....oWo.oo.',
      '....oWo.....',
      '...oWo......',
      '..oWo.......',
      '.oWo........',
      '.oo.........'
    ];
    drawPixelMatrix(ctx, rows, {
      o: '#0F172A',
      C: '#2EE6D6',
      H: '#ECFEFF',
      B: '#0D9488',
      W: '#A16207'
    });
  });
}

function createCrackOverlay() {
  return makeSprite(16, (ctx) => {
    const rows = [
      '................',
      '................',
      '...k............',
      '....kk.....k....',
      '.....k....kk....',
      '......k..k......',
      '.......kk.......',
      '......k..k......',
      '.....k....k.....',
      '....k.....k.....',
      '....k......k....',
      '...k............',
      '................',
      '................',
      '................',
      '................'
    ];
    drawPixelMatrix(ctx, rows, { k: 'rgba(15, 23, 42, 0.72)' });
  });
}

function createPortalSwirl(frame, unlocked) {
  return makeSprite(16, (ctx) => {
    // Marco exterior de Obsidiana
    const obs = createObsidian();
    ctx.drawImage(obs, 0, 0);

    // Interior del portal (10×10)
    const pal = unlocked
      ? ['#6B21A8', '#7E22CE', '#9333EA', '#A855F7', '#C084FC', '#E9D5FF']
      : ['#334155', '#475569', '#64748B', '#475569'];
    for (let y = 2; y < 14; y++) {
      for (let x = 2; x < 14; x++) {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const ang = Math.atan2(dy, dx);
        const swirl = Math.sin(dist * 1.15 - frame * 1.55 + ang * 2) * 0.5 + 0.5;
        const n = pxHash(x, y, 250 + frame) * 0.25 + swirl * 0.75;
        ctx.fillStyle = pal[Math.min(pal.length - 1, Math.floor(n * pal.length))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Esquinas iluminadas si desbloqueado
    if (unlocked) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(1, 1, 1, 1); ctx.fillRect(14, 1, 1, 1);
      ctx.fillRect(1, 14, 1, 1); ctx.fillRect(14, 14, 1, 1);
    }
  });
}

// ── Atlas Singleton por Bioma ───────────────────────────────────────────

let _cachedAtlas = null;

export function getMinecraftTextures() {
  if (_cachedAtlas) return _cachedAtlas;
  if (typeof document === 'undefined') return null;

  const grassTop = createGrassTop();
  const grassSide = createGrassSide();
  const dirtPath = createDirtPath();
  const stone = createStone(51);
  const smoothStone = createSmoothStone();
  const cobble = createCobblestone(false);
  const cobbleIron = createCobblestone(false, ['#F2D0B8', '#D8AF93', '#9A745A']);
  const cobbleRedstone = createCobblestone(false, ['#FF4444', '#DC2626', '#991B1B']);
  const mossyCobble = createCobblestone(true);
  const oakTop = createOakLogTop();
  const oakSide = createOakLogSide();
  const oakPlanks = createOakPlanks();
  const netherPlanks = createOakPlanks(['#78716C', '#6B645F', '#8A837E', '#57534E', '#736C67']);
  const endPlanks = createOakPlanks(['#A855F7', '#9333EA', '#C084FC', '#7E22CE', '#A252EC']);

  const bedrock = createBedrock();
  const jungleBedrock = createBedrock(['#14261A', '#1F3A26', '#2D5236', '#3E6B47', '#192E1F', '#4E7D54'], 105);
  const oceanBedrock = createBedrock(['#0B2733', '#133C4D', '#1B5268', '#266C84', '#0F303F'], 109);
  const netherBedrock = createBedrock(['#1A0A0E', '#2B1117', '#3D1820', '#54222D', '#230D12'], 113);
  const deepslateBedrock = createBedrock(['#070B12', '#111827', '#1E293B', '#334155', '#0B1120'], 117);
  const obsidian = createObsidian();

  const prismarine = createPrismarine(false);
  const prismarineBricks = createPrismarine(true);
  const netherBricks = createNetherBricks();
  const netherrackQuartz = createNetherrackQuartz();
  const sculkFloor = createSculkFloor();
  const deepslateOre = createDeepslateOre();
  const endStone = createEndStone();
  const purpur = createPurpurBlock();

  const lavaFrames = [0, 1, 2, 3].map(f => createLavaFrame(f));
  const waterFrames = [0, 1, 2, 3].map(f => createWaterFrame(f, false));
  const deepWaterFrames = [0, 1, 2, 3].map(f => createWaterFrame(f, true));
  const portalOpen = [0, 1, 2, 3].map(f => createPortalSwirl(f, true));
  const portalLocked = [0, 1, 2, 3].map(f => createPortalSwirl(f, false));

  _cachedAtlas = {
    biomes: {
      overworld: {
        bg: '#2A4A1C',
        floor: grassTop,
        floorAlt: grassTop,
        wallTop: bedrock,
        wallFront: bedrock,
        breakableTop: oakTop,
        breakableFront: oakSide,
        bridge: oakPlanks,
        water: waterFrames,
        particleBreak: '#A87C4C',
        particleBridge: '#C5A16A'
      },
      mines: {
        bg: '#18181B',
        floor: stone,
        floorAlt: stone,
        wallTop: bedrock,
        wallFront: bedrock,
        breakableTop: cobbleIron,
        breakableFront: cobble,
        bridge: oakPlanks,
        water: deepWaterFrames,
        particleBreak: '#9CA3AF',
        particleBridge: '#C5A16A'
      },
      redstone: {
        bg: '#16111A',
        floor: smoothStone,
        floorAlt: smoothStone,
        wallTop: bedrock,
        wallFront: bedrock,
        breakableTop: cobbleRedstone,
        breakableFront: cobble,
        bridge: oakPlanks,
        water: deepWaterFrames,
        particleBreak: '#EF4444',
        particleBridge: '#C5A16A'
      },
      jungle: {
        bg: '#0E2E19',
        floor: dirtPath,
        floorAlt: dirtPath,
        wallTop: jungleBedrock,
        wallFront: grassSide,
        breakableTop: mossyCobble,
        breakableFront: mossyCobble,
        bridge: oakPlanks,
        water: waterFrames,
        particleBreak: '#65A30D',
        particleBridge: '#C5A16A'
      },
      ocean: {
        bg: '#092B3A',
        floor: prismarine,
        floorAlt: prismarine,
        wallTop: oceanBedrock,
        wallFront: oceanBedrock,
        breakableTop: prismarineBricks,
        breakableFront: prismarineBricks,
        bridge: oakPlanks,
        water: deepWaterFrames,
        particleBreak: '#5EA89B',
        particleBridge: '#C5A16A'
      },
      nether: {
        bg: '#25070A',
        floor: netherBricks,
        floorAlt: netherBricks,
        wallTop: netherBedrock,
        wallFront: netherBedrock,
        breakableTop: netherrackQuartz,
        breakableFront: netherrackQuartz,
        bridge: netherPlanks,
        water: deepWaterFrames,
        particleBreak: '#863A3A',
        particleBridge: '#8A837E'
      },
      deepdark: {
        bg: '#040B12',
        floor: sculkFloor,
        floorAlt: sculkFloor,
        wallTop: deepslateBedrock,
        wallFront: deepslateBedrock,
        breakableTop: deepslateOre,
        breakableFront: deepslateOre,
        bridge: netherPlanks,
        water: deepWaterFrames,
        particleBreak: '#2EE6D6',
        particleBridge: '#8A837E'
      },
      end: {
        bg: '#120822',
        floor: endStone,
        floorAlt: endStone,
        wallTop: obsidian,
        wallFront: obsidian,
        breakableTop: purpur,
        breakableFront: purpur,
        bridge: endPlanks,
        water: deepWaterFrames,
        particleBreak: '#C084FC',
        particleBridge: '#A855F7'
      }
    },
    lava: lavaFrames,
    redstoneDim: createRedstoneDust(false),
    redstoneBright: createRedstoneDust(true),
    diamond: createDiamondSprite(false),
    endCrystal: createDiamondSprite(true),
    pickaxe: createPickaxeSprite(),
    plankIcon: oakPlanks,
    crack: createCrackOverlay(),
    portalOpen,
    portalLocked
  };

  return _cachedAtlas;
}
