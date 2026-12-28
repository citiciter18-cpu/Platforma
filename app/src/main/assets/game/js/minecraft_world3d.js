/* Майнкрафт 3D — Huge Procedural Chunked Voxel World (1024x1024x48), 6 Biomes, Caves, Ores, 3D Viewmodels & Voxel Mobs */
window.MinecraftWorld3D = (function () {
  const { MeshBuilder, hexToRgb } = window.Engine3D;
  const Data = window.MinecraftData;
  const B = Data.BLOCK_ID_BY_KEY;

  const CHUNK_SIZE = 16;
  const WORLD_HEIGHT = 48;
  const SEA_LEVEL = 14;
  const WORLD_HALF = 512; // 1024 x 1024 blocks!

  /* ==================== FAST DETERMINISTIC HASH & VALUE NOISE ==================== */
  function hash2(x, z, seed) {
    let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function hash3(x, y, z, seed) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 1274126177) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1597334677);
    h = Math.imul(h ^ (h >>> 13), 2246822519);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function smoothstep(t) { return t * t * (3 - 2 * t); }

  function noise2(x, z, seed) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = smoothstep(x - ix), fz = smoothstep(z - iz);
    const v00 = hash2(ix, iz, seed);
    const v10 = hash2(ix + 1, iz, seed);
    const v01 = hash2(ix, iz + 1, seed);
    const v11 = hash2(ix + 1, iz + 1, seed);
    const vx0 = v00 + (v10 - v00) * fx;
    const vx1 = v01 + (v11 - v01) * fx;
    return vx0 + (vx1 - vx0) * fz;
  }

  function fbm2(x, z, seed, octaves) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < (octaves || 3); i++) {
      val += noise2(x * freq, z * freq, seed + i * 101) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  /* ==================== BIOME & TERRAIN SAMPLER ==================== */
  function getBiomeAt(wx, wz, seed) {
    // Keep spawn area (near 0,0) welcoming Plains/Forest
    const distSpawn = Math.hypot(wx, wz);
    if (distSpawn < 24) return 'plains';

    const temp = fbm2(wx * 0.0085, wz * 0.0085, seed + 17, 2);
    const moist = fbm2(wx * 0.0085, wz * 0.0085, seed + 53, 2);
    const ridge = fbm2(wx * 0.011, wz * 0.011, seed + 91, 2);

    if (temp < 0.34) return 'taiga';
    if (temp > 0.68) return moist < 0.44 ? 'desert' : 'mesa';
    if (moist > 0.64) return 'jungle';
    if (ridge > 0.56 || moist > 0.48) return 'forest';
    return 'plains';
  }

  function getSurfaceHeight(wx, wz, seed, biome) {
    const b = biome || getBiomeAt(wx, wz, seed);
    const distSpawn = Math.hypot(wx, wz);
    const base = fbm2(wx * 0.022, wz * 0.022, seed + 5, 3);
    const detail = noise2(wx * 0.08, wz * 0.08, seed + 29);

    let h = 15 + base * 10 + (detail - 0.5) * 2.2;
    if (b === 'taiga') {
      h = 18 + Math.pow(base, 1.35) * 21 + (detail - 0.5) * 3.0;
    } else if (b === 'mesa') {
      const plateau = Math.floor(base * 4.5) * 3.2;
      h = 16 + plateau + detail * 1.4;
    } else if (b === 'desert') {
      h = 15 + base * 7.5 + Math.sin(wx * 0.09 + wz * 0.04) * 1.5;
    } else if (b === 'jungle') {
      h = 15 + base * 12 + detail * 2.4;
    } else if (b === 'plains') {
      h = 14.5 + base * 6.5 + (detail - 0.5) * 1.3;
    }

    // Smooth flat starter clearing around (0, 0) for starter village/cabin
    if (distSpawn < 14) {
      const t = Math.max(0, Math.min(1, (distSpawn - 6) / 8));
      h = 17 * (1 - t) + h * t;
    }

    return Math.max(6, Math.min(WORLD_HEIGHT - 10, Math.round(h)));
  }

  /* ==================== CHUNK STORAGE & GENERATOR ==================== */
  class VoxelWorld {
    constructor(seed, savedEdits) {
      this.seed = seed || 202607;
      this.chunks = new Map();       // "cx,cz" -> { cx, cz, data: Uint8Array, mesh: null, dirty: true }
      this.edits = Object.assign({}, savedEdits || {}); // "wx,wy,wz" -> blockId
    }

    chunkKey(cx, cz) { return `${cx},${cz}`; }

    ensureChunk(cx, cz) {
      const key = this.chunkKey(cx, cz);
      let ch = this.chunks.get(key);
      if (ch) return ch;
      ch = this._generateChunk(cx, cz);
      this.chunks.set(key, ch);
      return ch;
    }

    _idx(lx, y, lz) {
      return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
    }

    _generateChunk(cx, cz) {
      const data = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
      const wx0 = cx * CHUNK_SIZE;
      const wz0 = cz * CHUNK_SIZE;
      const seed = this.seed;

      // 1. Base terrain, caves, water, lava, ores
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          const wx = wx0 + lx;
          const wz = wz0 + lz;
          const biome = getBiomeAt(wx, wz, seed);
          const surfY = getSurfaceHeight(wx, wz, seed, biome);

          for (let y = 0; y < WORLD_HEIGHT; y++) {
            let blk = B.air;
            if (y === 0) {
              blk = B.bedrock;
            } else if (y <= surfY) {
              // Carve occasional underground caves (safe away from spawn cabin)
              const distSp = Math.hypot(wx, wz);
              let isCave = false;
              if (y >= 2 && y <= surfY - 3 && distSp > 12) {
                const c1 = noise2(wx * 0.09 + y * 0.14, wz * 0.09 - y * 0.11, seed + 301);
                const c2 = noise2(wx * 0.11 - y * 0.08, wz * 0.11 + y * 0.13, seed + 409);
                if (c1 > 0.72 && c2 > 0.68) isCave = true;
              }
              if (isCave) {
                blk = y <= 3 ? B.lava : B.air;
              } else if (y === surfY) {
                if (surfY < SEA_LEVEL) blk = B.sand;
                else if (biome === 'desert') blk = B.sand;
                else if (biome === 'mesa') blk = B.terracotta;
                else if (biome === 'taiga' && surfY >= 21) blk = B.snow;
                else blk = B.grass;
              } else if (y >= surfY - 3) {
                if (biome === 'desert') blk = y >= surfY - 1 ? B.sand : B.sandstone;
                else if (biome === 'mesa') blk = B.terracotta;
                else blk = B.dirt;
              } else {
                // Stone & Deepslate with rich ores (including Copper, Amethyst, Ruby, Titanium & Enderite!)
                const r = hash3(wx, y, wz, seed + 777);
                if (y <= 4 && r < 0.008) blk = B.enderite_ore;
                else if (y <= 5 && r < 0.017) blk = B.ancient_debris;
                else if (y <= 6 && r < 0.028) blk = B.obsidian;
                else if (y <= 8 && r < 0.040) blk = B.titanium_ore;
                else if (y <= 9 && r < 0.056) blk = B.diamond_ore;
                else if (y <= 10 && r < 0.068) blk = B.ruby_ore;
                else if (y <= 11 && r < 0.080) blk = B.emerald_ore;
                else if (y <= 13 && r < 0.102) blk = B.redstone_ore;
                else if (y <= 14 && r < 0.120) blk = B.amethyst_ore;
                else if (y <= 15 && r < 0.142) blk = B.gold_ore;
                else if (y <= 17 && r < 0.160) blk = B.lapis_ore;
                else if (y <= 24 && r < 0.200) blk = B.iron_ore;
                else if (y <= 28 && r < 0.238) blk = B.copper_ore;
                else if (y <= 32 && r < 0.280) blk = B.coal_ore;
                else blk = y <= 6 ? B.deepslate : B.stone;
              }
            } else if (y <= SEA_LEVEL) {
              blk = biome === 'taiga' && y === SEA_LEVEL ? B.ice : B.water;
            }
            data[this._idx(lx, y, lz)] = blk;
          }
        }
      }

      // Helper to safely set local voxel inside chunk
      const setLocal = (lx, y, lz, blkId) => {
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y <= 0 || y >= WORLD_HEIGHT) return;
        data[this._idx(lx, y, lz)] = blkId;
      };
      const getLocal = (lx, y, lz) => {
        if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || y < 0 || y >= WORLD_HEIGHT) return B.air;
        return data[this._idx(lx, y, lz)];
      };

      // 2. Trees, Cacti, Pumpkins & Melons (keep away from chunk outer 2-block margin so canopies stay crisp!)
      for (let lx = 2; lx < CHUNK_SIZE - 2; lx++) {
        for (let lz = 2; lz < CHUNK_SIZE - 2; lz++) {
          const wx = wx0 + lx;
          const wz = wz0 + lz;
          if (Math.hypot(wx, wz) < 12) continue; // keep starter camp clear

          const biome = getBiomeAt(wx, wz, seed);
          const surfY = getSurfaceHeight(wx, wz, seed, biome);
          if (surfY <= SEA_LEVEL || surfY > WORLD_HEIGHT - 11) continue;

          const topBlk = getLocal(lx, surfY, lz);
          const rnd = hash2(wx * 3 + 11, wz * 3 - 7, seed + 999);

          if (biome === 'desert') {
            if (topBlk === B.sand && rnd < 0.015) {
              const ch = 2 + Math.floor(hash2(wx, wz, seed + 123) * 3);
              for (let k = 1; k <= ch; k++) setLocal(lx, surfY + k, lz, B.cactus);
            }
          } else if (topBlk === B.grass || topBlk === B.snow) {
            const treeProb = biome === 'forest' ? 0.055 : biome === 'jungle' ? 0.062 : biome === 'taiga' ? 0.04 : biome === 'plains' ? 0.013 : 0.008;
            if (rnd < treeProb) {
              const isBirch = biome === 'forest' && hash2(wx, wz, seed + 444) > 0.62;
              const isSpruce = biome === 'taiga';
              const isJungle = biome === 'jungle';
              const logId = isSpruce ? B.spruce_log : isBirch ? B.birch_log : B.oak_log;
              const leafId = isSpruce ? B.spruce_leaves : isJungle ? B.jungle_leaves : B.oak_leaves;
              const trunkH = isJungle ? 6 + Math.floor(rnd * 30 % 3) : isSpruce ? 5 : 4 + (Math.abs(wx + wz) % 2);

              for (let k = 1; k <= trunkH; k++) setLocal(lx, surfY + k, lz, logId);
              const cy = surfY + trunkH;
              if (isSpruce) {
                for (let dy = -2; dy <= 2; dy++) {
                  const rad = dy === 2 ? 0 : dy === 1 ? 1 : dy === 0 ? 1 : 2;
                  for (let ox = -rad; ox <= rad; ox++) {
                    for (let oz = -rad; oz <= rad; oz++) {
                      if (Math.abs(ox) === 2 && Math.abs(oz) === 2) continue;
                      if (getLocal(lx + ox, cy + dy, lz + oz) === B.air) {
                        setLocal(lx + ox, cy + dy, lz + oz, leafId);
                      }
                    }
                  }
                }
              } else {
                for (let dy = -1; dy <= 2; dy++) {
                  const rad = dy >= 1 ? 1 : 2;
                  for (let ox = -rad; ox <= rad; ox++) {
                    for (let oz = -rad; oz <= rad; oz++) {
                      if (Math.abs(ox) === 2 && Math.abs(oz) === 2 && dy === 0) continue;
                      if (getLocal(lx + ox, cy + dy, lz + oz) === B.air) {
                        setLocal(lx + ox, cy + dy, lz + oz, leafId);
                      }
                    }
                  }
                }
              }
            } else if (rnd > 0.992 && biome === 'plains') {
              setLocal(lx, surfY + 1, lz, B.pumpkin);
            } else if (rnd > 0.990 && biome === 'jungle') {
              setLocal(lx, surfY + 1, lz, B.melon_block);
            }
          }
        }
      }

      // 3. Starter Village Outpost at Chunk (0, 0): Cozy Oak Cabin with Crafting Table, Furnace, Chest, Bed & Torches!
      if (cx === 0 && cz === 0) {
        const y0 = 17;
        // Stone floor platform (x: 6..12, z: 6..12)
        for (let x = 6; x <= 12; x++) {
          for (let z = 6; z <= 12; z++) {
            setLocal(x, y0, z, B.stone_bricks);
            for (let yy = y0 + 1; yy <= y0 + 6; yy++) setLocal(x, yy, z, B.air);
          }
        }
        // Walls
        for (let yy = y0 + 1; yy <= y0 + 3; yy++) {
          for (let x = 6; x <= 12; x++) {
            setLocal(x, yy, 6, (x === 9 && yy <= y0 + 2) ? B.air : (x === 6 || x === 12) ? B.oak_log : (yy === y0 + 2 && (x === 7 || x === 11)) ? B.glass : B.oak_planks);
            setLocal(x, yy, 12, (x === 6 || x === 12) ? B.oak_log : (yy === y0 + 2 && x === 9) ? B.glass : B.oak_planks);
          }
          for (let z = 7; z <= 11; z++) {
            setLocal(6, yy, z, (yy === y0 + 2 && z === 9) ? B.glass : B.oak_planks);
            setLocal(12, yy, z, (yy === y0 + 2 && z === 9) ? B.glass : B.oak_planks);
          }
        }
        // Roof
        for (let x = 6; x <= 12; x++) {
          for (let z = 6; z <= 12; z++) {
            setLocal(x, y0 + 4, z, B.spruce_planks);
          }
        }
        for (let x = 7; x <= 11; x++) {
          for (let z = 7; z <= 11; z++) {
            setLocal(x, y0 + 5, z, B.spruce_planks);
          }
        }
        // Functional stations inside & torches outside!
        setLocal(7, y0 + 1, 11, B.crafting_table);
        setLocal(8, y0 + 1, 11, B.furnace);
        setLocal(11, y0 + 1, 11, B.chest);
        setLocal(11, y0 + 1, 9, B.bed_block);
        setLocal(11, y0 + 1, 8, B.bookshelf);
        setLocal(7, y0 + 2, 5, B.torch);
        setLocal(11, y0 + 2, 5, B.torch);
        setLocal(9, y0 + 3, 9, B.glowstone);
      }

      // 4. Apply any persisted player block edits inside this chunk
      const prefixChecks = Object.keys(this.edits);
      if (prefixChecks.length > 0) {
        for (let i = 0; i < prefixChecks.length; i++) {
          const k = prefixChecks[i];
          const parts = k.split(',');
          const ex = parts[0] | 0, ey = parts[1] | 0, ez = parts[2] | 0;
          const ecx = Math.floor(ex / CHUNK_SIZE);
          const ecz = Math.floor(ez / CHUNK_SIZE);
          if (ecx === cx && ecz === cz && ey >= 0 && ey < WORLD_HEIGHT) {
            const lx = ex - wx0;
            const lz = ez - wz0;
            data[this._idx(lx, ey, lz)] = this.edits[k];
          }
        }
      }

      return { cx, cz, key: this.chunkKey(cx, cz), data, mesh: null, dirty: true };
    }

    getBlock(wx, wy, wz) {
      const ix = Math.floor(wx), iy = Math.floor(wy), iz = Math.floor(wz);
      if (iy < 0 || iy >= WORLD_HEIGHT) return B.air;
      if (Math.abs(ix) > WORLD_HALF || Math.abs(iz) > WORLD_HALF) return B.bedrock;
      const cx = Math.floor(ix / CHUNK_SIZE);
      const cz = Math.floor(iz / CHUNK_SIZE);
      const ch = this.chunks.get(this.chunkKey(cx, cz));
      if (!ch) return B.air;
      const lx = ix - cx * CHUNK_SIZE;
      const lz = iz - cz * CHUNK_SIZE;
      return ch.data[this._idx(lx, iy, lz)];
    }

    setBlock(wx, wy, wz, blkId, recordEdit) {
      const ix = Math.floor(wx), iy = Math.floor(wy), iz = Math.floor(wz);
      if (iy <= 0 || iy >= WORLD_HEIGHT) return false;
      if (Math.abs(ix) > WORLD_HALF || Math.abs(iz) > WORLD_HALF) return false;
      const cx = Math.floor(ix / CHUNK_SIZE);
      const cz = Math.floor(iz / CHUNK_SIZE);
      const ch = this.ensureChunk(cx, cz);
      const lx = ix - cx * CHUNK_SIZE;
      const lz = iz - cz * CHUNK_SIZE;
      ch.data[this._idx(lx, iy, lz)] = blkId;
      ch.dirty = true;

      if (recordEdit !== false) {
        this.edits[`${ix},${iy},${iz}`] = blkId;
      }

      // Mark neighbor chunks dirty if edit sits on chunk edge
      if (lx === 0) { const n = this.chunks.get(this.chunkKey(cx - 1, cz)); if (n) n.dirty = true; }
      if (lx === CHUNK_SIZE - 1) { const n = this.chunks.get(this.chunkKey(cx + 1, cz)); if (n) n.dirty = true; }
      if (lz === 0) { const n = this.chunks.get(this.chunkKey(cx, cz - 1)); if (n) n.dirty = true; }
      if (lz === CHUNK_SIZE - 1) { const n = this.chunks.get(this.chunkKey(cx, cz + 1)); if (n) n.dirty = true; }
      return true;
    }

    isSolid(wx, wy, wz) {
      const id = this.getBlock(wx, wy, wz);
      const def = Data.BLOCKS[id];
      return !!(def && def.solid);
    }

    getHighestSolidY(wx, wz) {
      const ix = Math.floor(wx), iz = Math.floor(wz);
      const cx = Math.floor(ix / CHUNK_SIZE);
      const cz = Math.floor(iz / CHUNK_SIZE);
      this.ensureChunk(cx, cz);
      for (let y = WORLD_HEIGHT - 1; y >= 1; y--) {
        if (this.isSolid(ix, y, iz)) return y;
      }
      return SEA_LEVEL;
    }

    /* ==================== FAST HIDDEN-FACE-CULLED CHUNK MESHER ==================== */
    buildChunkMesh(renderer, ch) {
      if (ch.mesh) {
        renderer.deleteMesh(ch.mesh);
        ch.mesh = null;
      }
      const verts = [];
      const wx0 = ch.cx * CHUNK_SIZE;
      const wz0 = ch.cz * CHUNK_SIZE;

      const pushQuad = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, nx, ny, nz, rgb, em) => {
        verts.push(
          x0, y0, z0, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0,
          x1, y1, z1, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0,
          x2, y2, z2, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0,
          x0, y0, z0, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0,
          x2, y2, z2, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0,
          x3, y3, z3, nx, ny, nz, rgb[0], rgb[1], rgb[2], em, 0
        );
      };

      const tintRgb = (hex, mul) => {
        const base = hexToRgb(hex);
        return [
          Math.min(1, base[0] * mul),
          Math.min(1, base[1] * mul),
          Math.min(1, base[2] * mul)
        ];
      };

      const isOccluding = (wx, wy, wz, selfId) => {
        const nb = this.getBlock(wx, wy, wz);
        if (nb === B.air) return false;
        const nbDef = Data.BLOCKS[nb];
        if (!nbDef) return false;
        if (nbDef.isTorch) return false;
        if (nbDef.transparent) {
          // Don't draw internal faces between identical water/glass/ice/leaves blocks
          return nb === selfId;
        }
        return true;
      };

      for (let y = 0; y < WORLD_HEIGHT; y++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
          for (let lx = 0; lx < CHUNK_SIZE; lx++) {
            const id = ch.data[this._idx(lx, y, lz)];
            if (id === 0) continue;
            const def = Data.BLOCKS[id];
            if (!def) continue;

            const wx = wx0 + lx;
            const wz = wz0 + lz;
            const em = def.emissive || 0;

            // Special 3D Torch & Lantern geometry!
            if (def.isTorch) {
              if (def.key === 'lantern') {
                const ironC = hexToRgb('#334155');
                const coreC = hexToRgb('#FDE047');
                const lx0 = wx + 0.30, lx1 = wx + 0.70, lz0 = wz + 0.30, lz1 = wz + 0.70;
                // Iron base & top cap
                pushQuad(lx0, y, lz1, lx1, y, lz1, lx1, y + 0.12, lz1, lx0, y + 0.12, lz1, 0, 0, 1, ironC, 0);
                pushQuad(lx1, y, lz0, lx0, y, lz0, lx0, y + 0.12, lz0, lx1, y + 0.12, lz0, 0, 0, -1, ironC, 0);
                pushQuad(lx1, y, lz1, lx1, y, lz0, lx1, y + 0.12, lz0, lx1, y + 0.12, lz1, 1, 0, 0, ironC, 0);
                pushQuad(lx0, y, lz0, lx0, y, lz1, lx0, y + 0.12, lz1, lx0, y + 0.12, lz0, -1, 0, 0, ironC, 0);
                // Glowing golden glass core
                const gx0 = wx + 0.33, gx1 = wx + 0.67, gz0 = wz + 0.33, gz1 = wz + 0.67;
                pushQuad(gx0, y + 0.12, gz1, gx1, y + 0.12, gz1, gx1, y + 0.56, gz1, gx0, y + 0.56, gz1, 0, 0, 1, coreC, 0.96);
                pushQuad(gx1, y + 0.12, gz0, gx0, y + 0.12, gz0, gx0, y + 0.56, gz0, gx1, y + 0.56, gz0, 0, 0, -1, coreC, 0.96);
                pushQuad(gx1, y + 0.12, gz1, gx1, y + 0.12, gz0, gx1, y + 0.56, gz0, gx1, y + 0.56, gz1, 1, 0, 0, coreC, 0.96);
                pushQuad(gx0, y + 0.12, gz0, gx0, y + 0.12, gz1, gx0, y + 0.56, gz1, gx0, y + 0.56, gz0, -1, 0, 0, coreC, 0.96);
                // Top lid
                pushQuad(lx0, y + 0.56, lz1, lx1, y + 0.56, lz1, lx1, y + 0.68, lz1, lx0, y + 0.68, lz1, 0, 0, 1, ironC, 0);
                pushQuad(lx1, y + 0.56, lz0, lx0, y + 0.56, lz0, lx0, y + 0.68, lz0, lx1, y + 0.68, lz0, 0, 0, -1, ironC, 0);
                pushQuad(lx0, y + 0.68, lz1, lx1, y + 0.68, lz1, lx1, y + 0.68, lz0, lx0, y + 0.68, lz0, 0, 1, 0, ironC, 0);
                continue;
              }
              const woodC = hexToRgb('#8A5A2F');
              const flameC = hexToRgb('#FEF08A');
              const emberC = hexToRgb('#F97316');
              const x0 = wx + 0.43, x1 = wx + 0.57, z0 = wz + 0.43, z1 = wz + 0.57;
              // Stick
              pushQuad(x0, y, z1, x1, y, z1, x1, y + 0.62, z1, x0, y + 0.62, z1, 0, 0, 1, woodC, 0);
              pushQuad(x1, y, z0, x0, y, z0, x0, y + 0.62, z0, x1, y + 0.62, z0, 0, 0, -1, woodC, 0);
              pushQuad(x1, y, z1, x1, y, z0, x1, y + 0.62, z0, x1, y + 0.62, z1, 1, 0, 0, woodC, 0);
              pushQuad(x0, y, z0, x0, y, z1, x0, y + 0.62, z1, x0, y + 0.62, z0, -1, 0, 0, woodC, 0);
              // Glowing flame head
              const fx0 = wx + 0.41, fx1 = wx + 0.59, fz0 = wz + 0.41, fz1 = wz + 0.59;
              pushQuad(fx0, y + 0.62, fz1, fx1, y + 0.62, fz1, fx1, y + 0.84, fz1, fx0, y + 0.84, fz1, 0, 0, 1, emberC, 0.96);
              pushQuad(fx1, y + 0.62, fz0, fx0, y + 0.62, fz0, fx0, y + 0.84, fz0, fx1, y + 0.84, fz0, 0, 0, -1, emberC, 0.96);
              pushQuad(fx1, y + 0.62, fz1, fx1, y + 0.62, fz0, fx1, y + 0.84, fz0, fx1, y + 0.84, fz1, 1, 0, 0, emberC, 0.96);
              pushQuad(fx0, y + 0.62, fz0, fx0, y + 0.62, fz1, fx0, y + 0.84, fz1, fx0, y + 0.84, fz0, -1, 0, 0, emberC, 0.96);
              pushQuad(fx0, y + 0.84, fz1, fx1, y + 0.84, fz1, fx1, y + 0.84, fz0, fx0, y + 0.84, fz0, 0, 1, 0, flameC, 1.0);
              continue;
            }

            // Subtle deterministic per-block organic brightness variation (gives authentic Minecraft voxel texture feel!)
            const vNoise = (((wx * 73856093) ^ (y * 19349663) ^ (wz * 83492791)) & 15) / 15;
            const shadeVar = 0.93 + vNoise * 0.13;
            const yTop = def.liquid ? y + 0.88 : y + 1.0;

            const topRgb = tintRgb(def.top || '#94A3B8', shadeVar);
            const sideX = tintRgb(def.side || '#64748B', shadeVar * 0.92);
            const sideZ = tintRgb(def.side || '#64748B', shadeVar * 0.85);
            const botRgb = tintRgb(def.bot || '#475569', shadeVar * 0.72);
            const oreRgb = def.oreColor ? hexToRgb(def.oreColor) : null;
            const grassLip = def.sideTop ? tintRgb(def.sideTop, shadeVar * 0.95) : null;

            // +Y Top
            if (!isOccluding(wx, y + 1, wz, id)) {
              pushQuad(wx, yTop, wz + 1, wx + 1, yTop, wz + 1, wx + 1, yTop, wz, wx, yTop, wz, 0, 1, 0, topRgb, em);
              if (oreRgb) {
                pushQuad(wx + 0.25, yTop + 0.006, wz + 0.65, wx + 0.55, yTop + 0.006, wz + 0.65, wx + 0.55, yTop + 0.006, wz + 0.35, wx + 0.25, yTop + 0.006, wz + 0.35, 0, 1, 0, oreRgb, 0.25);
              }
            }
            // -Y Bottom
            if (y > 0 && !isOccluding(wx, y - 1, wz, id)) {
              pushQuad(wx, y, wz, wx + 1, y, wz, wx + 1, y, wz + 1, wx, y, wz + 1, 0, -1, 0, botRgb, em);
            }
            // +Z Front
            if (!isOccluding(wx, y, wz + 1, id)) {
              pushQuad(wx, y, wz + 1, wx + 1, y, wz + 1, wx + 1, yTop, wz + 1, wx, yTop, wz + 1, 0, 0, 1, sideZ, em);
              if (grassLip) {
                pushQuad(wx, yTop - 0.24, wz + 1.005, wx + 1, yTop - 0.24, wz + 1.005, wx + 1, yTop, wz + 1.005, wx, yTop, wz + 1.005, 0, 0, 1, grassLip, 0);
              } else if (oreRgb) {
                pushQuad(wx + 0.22, y + 0.28, wz + 1.005, wx + 0.50, y + 0.28, wz + 1.005, wx + 0.50, y + 0.54, wz + 1.005, wx + 0.22, y + 0.54, wz + 1.005, 0, 0, 1, oreRgb, 0.25);
                pushQuad(wx + 0.60, y + 0.56, wz + 1.005, wx + 0.82, y + 0.56, wz + 1.005, wx + 0.82, y + 0.78, wz + 1.005, wx + 0.60, y + 0.78, wz + 1.005, 0, 0, 1, oreRgb, 0.25);
              } else if (def.pattern === 'tnt') {
                const band = hexToRgb('#F8FAFC');
                pushQuad(wx, y + 0.34, wz + 1.005, wx + 1, y + 0.34, wz + 1.005, wx + 1, y + 0.66, wz + 1.005, wx, y + 0.66, wz + 1.005, 0, 0, 1, band, 0);
              } else if (def.pattern === 'furnace') {
                const fire = hexToRgb('#F97316');
                pushQuad(wx + 0.26, y + 0.18, wz + 1.005, wx + 0.74, y + 0.18, wz + 1.005, wx + 0.74, y + 0.48, wz + 1.005, wx + 0.26, y + 0.48, wz + 1.005, 0, 0, 1, fire, 0.85);
              } else if (def.pattern === 'bookshelf') {
                const bk1 = hexToRgb('#EF4444');
                const bk2 = hexToRgb('#3B82F6');
                pushQuad(wx + 0.1, y + 0.18, wz + 1.005, wx + 0.48, y + 0.18, wz + 1.005, wx + 0.48, y + 0.45, wz + 1.005, wx + 0.1, y + 0.45, wz + 1.005, 0, 0, 1, bk1, 0);
                pushQuad(wx + 0.52, y + 0.55, wz + 1.005, wx + 0.9, y + 0.55, wz + 1.005, wx + 0.9, y + 0.82, wz + 1.005, wx + 0.52, y + 0.82, wz + 1.005, 0, 0, 1, bk2, 0);
              }
            }
            // -Z Back
            if (!isOccluding(wx, y, wz - 1, id)) {
              pushQuad(wx + 1, y, wz, wx, y, wz, wx, yTop, wz, wx + 1, yTop, wz, 0, 0, -1, sideZ, em);
              if (grassLip) {
                pushQuad(wx + 1, yTop - 0.24, wz - 0.005, wx, yTop - 0.24, wz - 0.005, wx, yTop, wz - 0.005, wx + 1, yTop, wz - 0.005, 0, 0, -1, grassLip, 0);
              } else if (oreRgb) {
                pushQuad(wx + 0.72, y + 0.30, wz - 0.005, wx + 0.42, y + 0.30, wz - 0.005, wx + 0.42, y + 0.60, wz - 0.005, wx + 0.72, y + 0.60, wz - 0.005, 0, 0, -1, oreRgb, 0.25);
              } else if (def.pattern === 'tnt') {
                const band = hexToRgb('#F8FAFC');
                pushQuad(wx + 1, y + 0.34, wz - 0.005, wx, y + 0.34, wz - 0.005, wx, y + 0.66, wz - 0.005, wx + 1, y + 0.66, wz - 0.005, 0, 0, -1, band, 0);
              }
            }
            // +X Right
            if (!isOccluding(wx + 1, y, wz, id)) {
              pushQuad(wx + 1, y, wz + 1, wx + 1, y, wz, wx + 1, yTop, wz, wx + 1, yTop, wz + 1, 1, 0, 0, sideX, em);
              if (grassLip) {
                pushQuad(wx + 1.005, yTop - 0.24, wz + 1, wx + 1.005, yTop - 0.24, wz, wx + 1.005, yTop, wz, wx + 1.005, yTop, wz + 1, 1, 0, 0, grassLip, 0);
              } else if (oreRgb) {
                pushQuad(wx + 1.005, y + 0.34, wz + 0.72, wx + 1.005, y + 0.34, wz + 0.42, wx + 1.005, y + 0.62, wz + 0.42, wx + 1.005, y + 0.62, wz + 0.72, 1, 0, 0, oreRgb, 0.25);
              } else if (def.pattern === 'tnt') {
                const band = hexToRgb('#F8FAFC');
                pushQuad(wx + 1.005, y + 0.34, wz + 1, wx + 1.005, y + 0.34, wz, wx + 1.005, y + 0.66, wz, wx + 1.005, y + 0.66, wz + 1, 1, 0, 0, band, 0);
              }
            }
            // -X Left
            if (!isOccluding(wx - 1, y, wz, id)) {
              pushQuad(wx, y, wz, wx, y, wz + 1, wx, yTop, wz + 1, wx, yTop, wz, -1, 0, 0, sideX, em);
              if (grassLip) {
                pushQuad(wx - 0.005, yTop - 0.24, wz, wx - 0.005, yTop - 0.24, wz + 1, wx - 0.005, yTop, wz + 1, wx - 0.005, yTop, wz, -1, 0, 0, grassLip, 0);
              } else if (oreRgb) {
                pushQuad(wx - 0.005, y + 0.28, wz + 0.24, wx - 0.005, y + 0.28, wz + 0.56, wx - 0.005, y + 0.56, wz + 0.56, wx - 0.005, y + 0.56, wz + 0.24, -1, 0, 0, oreRgb, 0.25);
              } else if (def.pattern === 'tnt') {
                const band = hexToRgb('#F8FAFC');
                pushQuad(wx - 0.005, y + 0.34, wz, wx - 0.005, y + 0.34, wz + 1, wx - 0.005, y + 0.66, wz + 1, wx - 0.005, y + 0.66, wz, -1, 0, 0, band, 0);
              }
            }
          }
        }
      }

      if (verts.length > 0) {
        ch.mesh = renderer.uploadMesh(new Float32Array(verts), []);
      }
      ch.dirty = false;
      return ch.mesh;
    }

    /* Stream chunks in a radius around player, unload far chunks cleanly */
    updateChunks(renderer, px, pz, radius) {
      const pcx = Math.floor(px / CHUNK_SIZE);
      const pcz = Math.floor(pz / CHUNK_SIZE);
      const rad = radius || 2;
      const keep = new Set();

      // Ensure chunks in spiral/grid order
      let rebuiltThisFrame = 0;
      for (let dz = -rad; dz <= rad; dz++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          const ch = this.ensureChunk(cx, cz);
          keep.add(ch.key);
        }
      }

      // Rebuild up to 2 dirty chunks per frame for silky 60fps streaming (prioritize closest)
      const dirtyList = [];
      for (const ch of this.chunks.values()) {
        if (!keep.has(ch.key)) {
          if (ch.mesh) renderer.deleteMesh(ch.mesh);
          this.chunks.delete(ch.key);
          continue;
        }
        if (ch.dirty) {
          const dist2 = (ch.cx - pcx) * (ch.cx - pcx) + (ch.cz - pcz) * (ch.cz - pcz);
          dirtyList.push({ ch, dist2 });
        }
      }
      dirtyList.sort((a, b) => a.dist2 - b.dist2);
      const limit = dirtyList.length > 8 ? 3 : 2;
      for (let i = 0; i < Math.min(limit, dirtyList.length); i++) {
        this.buildChunkMesh(renderer, dirtyList[i].ch);
        rebuiltThisFrame++;
      }
      return rebuiltThisFrame;
    }

    disposeAll(renderer) {
      for (const ch of this.chunks.values()) {
        if (ch.mesh && renderer) renderer.deleteMesh(ch.mesh);
      }
      this.chunks.clear();
    }
  }

  /* ==================== 3D FIRST-PERSON HELD ITEM VIEWMODELS (ALL TOOLS, SWORDS & BLOCKS!) ==================== */
  function buildHeldItemMesh(renderer, itemId) {
    const mb = new MeshBuilder();
    const it = itemId ? Data.getItemById(itemId) : null;

    // Classic blocky Steve/Alex right forearm & hand
    mb.addBox(0.30, -0.32, -0.36, 0.14, 0.14, 0.42, '#D9A782');
    mb.addBox(0.30, -0.32, -0.14, 0.155, 0.155, 0.22, '#22B8CF'); // Cyan Steve sleeve!

    if (!it) {
      return { mesh: mb.build(renderer), glow: false, color: '#FFFFFF' };
    }

    const c = it.color || '#CBD5E1';
    const e = it.edge || '#64748B';
    const em = it.glow ? 0.35 : 0;

    if (it.kind === 'block') {
      const blk = Data.getBlockById(it.blockId);
      if (blk.key === 'lantern') {
        mb.addBox(0.26, -0.24, -0.62, 0.16, 0.05, 0.16, '#334155');
        mb.addBox(0.26, -0.10, -0.62, 0.13, 0.22, 0.13, '#FDE047', 0.95);
        mb.addBox(0.26, 0.03, -0.62, 0.16, 0.05, 0.16, '#334155');
      } else if (blk.isTorch) {
        mb.addBox(0.26, -0.14, -0.62, 0.07, 0.38, 0.07, '#8A5A2F');
        mb.addBox(0.26, 0.08, -0.62, 0.09, 0.11, 0.09, '#F97316', 0.95);
        mb.addBox(0.26, 0.14, -0.62, 0.06, 0.06, 0.06, '#FEF08A', 1.0);
      } else {
        mb.addBox(0.26, -0.18, -0.64, 0.26, 0.26, 0.26, blk.side || c, blk.emissive || 0);
        mb.addBox(0.26, -0.045, -0.64, 0.264, 0.02, 0.264, blk.top || c, blk.emissive || 0);
        if (blk.oreColor) {
          mb.addBox(0.128, -0.16, -0.60, 0.015, 0.07, 0.07, blk.oreColor, 0.35);
          mb.addBox(0.26, -0.15, -0.506, 0.07, 0.07, 0.015, blk.oreColor, 0.35);
        }
      }
    } else if (it.kind === 'sword') {
      // Sculpted Minecraft voxel sword in right hand!
      mb.addBox(0.28, -0.26, -0.55, 0.055, 0.16, 0.055, '#7C4D25'); // grip
      mb.addBox(0.28, -0.35, -0.55, 0.08, 0.06, 0.08, e);           // pommel
      mb.addBox(0.28, -0.16, -0.58, 0.06, 0.05, 0.24, e);           // crossguard
      mb.addBox(0.28, 0.10, -0.64, 0.04, 0.52, 0.10, c, em);        // main blade
      mb.addBox(0.28, 0.38, -0.66, 0.036, 0.10, 0.06, c, em);       // blade tip
    } else if (it.kind === 'dagger') {
      mb.addBox(0.28, -0.24, -0.54, 0.048, 0.14, 0.048, '#7C4D25');
      mb.addBox(0.28, -0.15, -0.56, 0.055, 0.04, 0.18, e);
      mb.addBox(0.28, -0.01, -0.60, 0.032, 0.28, 0.075, c, em);
      mb.addBox(0.28, 0.15, -0.61, 0.028, 0.07, 0.042, c, em);
    } else if (it.kind === 'battleaxe') {
      mb.addBox(0.28, -0.12, -0.58, 0.052, 0.58, 0.052, '#6B4423');
      mb.addBox(0.28, 0.14, -0.60, 0.05, 0.26, 0.34, c, em);
      mb.addBox(0.28, 0.14, -0.77, 0.035, 0.30, 0.06, e, em);
      mb.addBox(0.28, 0.14, -0.43, 0.035, 0.30, 0.06, e, em);
    } else if (it.kind === 'warhammer') {
      mb.addBox(0.28, -0.12, -0.58, 0.054, 0.56, 0.054, '#6B4423');
      mb.addBox(0.28, 0.18, -0.60, 0.14, 0.18, 0.32, c, em);
      mb.addBox(0.28, 0.18, -0.77, 0.15, 0.20, 0.04, e, em);
      mb.addBox(0.28, 0.18, -0.43, 0.15, 0.20, 0.04, e, em);
    } else if (it.kind === 'spear') {
      mb.addBox(0.28, -0.06, -0.60, 0.042, 0.72, 0.042, '#8A5A2F');
      mb.addBox(0.28, 0.32, -0.61, 0.055, 0.18, 0.09, c, em);
      mb.addBox(0.28, 0.44, -0.62, 0.04, 0.10, 0.05, e, em);
    } else if (it.kind === 'scythe') {
      mb.addBox(0.28, -0.10, -0.58, 0.046, 0.64, 0.046, '#6B4423');
      mb.addBox(0.28, 0.22, -0.72, 0.04, 0.11, 0.34, c, em);
      mb.addBox(0.28, 0.14, -0.88, 0.035, 0.16, 0.08, e, em);
    } else if (it.kind === 'staff_fire' || it.kind === 'staff_ice' || it.kind === 'staff_bolt') {
      mb.addBox(0.28, -0.10, -0.60, 0.048, 0.66, 0.048, '#5C3A21');
      mb.addBox(0.28, 0.22, -0.60, 0.12, 0.06, 0.12, e, 0.45);
      mb.addSphere(0.28, 0.32, -0.60, 0.095, 0.095, 0.095, 6, 8, c, 0.95);
    } else if (it.kind === 'pickaxe') {
      mb.addBox(0.28, -0.14, -0.58, 0.05, 0.48, 0.05, '#8A5A2F');   // handle
      mb.addBox(0.28, 0.12, -0.62, 0.055, 0.09, 0.34, c, em);       // main pick head
      mb.addBox(0.28, 0.05, -0.78, 0.05, 0.11, 0.08, e, em);        // front curved spike
      mb.addBox(0.28, 0.06, -0.46, 0.05, 0.10, 0.08, e, em);        // rear spike
    } else if (it.kind === 'axe') {
      mb.addBox(0.28, -0.14, -0.58, 0.05, 0.48, 0.05, '#8A5A2F');
      mb.addBox(0.28, 0.09, -0.66, 0.06, 0.20, 0.18, c, em);
      mb.addBox(0.28, 0.06, -0.76, 0.04, 0.24, 0.06, e, em);
    } else if (it.kind === 'shovel') {
      mb.addBox(0.28, -0.14, -0.58, 0.05, 0.46, 0.05, '#8A5A2F');
      mb.addBox(0.28, 0.15, -0.60, 0.05, 0.19, 0.15, c, em);
    } else if (it.kind === 'hoe') {
      mb.addBox(0.28, -0.14, -0.58, 0.05, 0.48, 0.05, '#8A5A2F');
      mb.addBox(0.28, 0.12, -0.69, 0.05, 0.08, 0.24, c, em);
      mb.addBox(0.28, 0.05, -0.78, 0.045, 0.09, 0.06, e, em);
    } else if (it.kind === 'bow' || it.kind === 'crossbow') {
      mb.addBox(0.26, -0.16, -0.60, 0.05, 0.18, 0.06, '#8A5A2F');
      mb.addBox(0.26, 0.02, -0.66, 0.05, 0.22, 0.06, '#A1622C');
      mb.addBox(0.26, -0.34, -0.66, 0.05, 0.22, 0.06, '#A1622C');
      mb.addBox(0.26, -0.16, -0.54, 0.015, 0.56, 0.015, '#F1F5F9'); // bowstring
      mb.addBox(0.26, -0.16, -0.68, 0.025, 0.025, 0.34, '#D6B88D'); // loaded arrow
      mb.addBox(0.26, -0.16, -0.86, 0.04, 0.04, 0.07, '#CBD5E1');
    } else if (it.kind === 'trident') {
      mb.addBox(0.28, -0.06, -0.62, 0.045, 0.64, 0.045, c, 0.35);
      mb.addBox(0.28, 0.24, -0.62, 0.05, 0.05, 0.24, e, 0.35);
      mb.addBox(0.28, 0.34, -0.62, 0.04, 0.18, 0.04, c, 0.45);
      mb.addBox(0.28, 0.32, -0.72, 0.04, 0.14, 0.04, c, 0.45);
      mb.addBox(0.28, 0.32, -0.52, 0.04, 0.14, 0.04, c, 0.45);
    } else if (it.kind === 'shield') {
      mb.addBox(0.16, -0.18, -0.58, 0.06, 0.42, 0.30, '#B58952');
      mb.addBox(0.15, -0.18, -0.58, 0.07, 0.44, 0.04, '#CBD5E1');
      mb.addBox(0.15, -0.18, -0.44, 0.07, 0.44, 0.04, '#CBD5E1');
      mb.addBox(0.15, -0.18, -0.72, 0.07, 0.44, 0.04, '#CBD5E1');
    } else if (it.kind === 'spyglass') {
      mb.addBox(0.26, -0.18, -0.62, 0.08, 0.08, 0.36, c);
      mb.addBox(0.26, -0.18, -0.80, 0.10, 0.10, 0.06, e, 0.35);
    } else if (it.kind === 'fire_charge' || it.kind === 'snowball' || it.kind === 'wind_charge' || it.kind === 'pearl') {
      mb.addSphere(0.26, -0.16, -0.60, 0.11, 0.11, 0.11, 6, 8, c, it.kind === 'snowball' ? 0.15 : 0.85);
    } else if (it.kind === 'food' || it.kind === 'potion' || it.kind === 'chorus' || it.kind === 'xp_bottle') {
      mb.addSphere(0.26, -0.18, -0.60, 0.10, 0.11, 0.10, 6, 8, c, em);
      mb.addBox(0.26, -0.06, -0.60, 0.03, 0.06, 0.03, e, em);
    } else {
      // Generic 3D item (bucket, flint, compass, clock, totem, gem, armor)
      mb.addBox(0.26, -0.18, -0.60, 0.14, 0.16, 0.10, c, em);
      mb.addBox(0.26, -0.18, -0.62, 0.08, 0.08, 0.12, e, em);
    }

    return { mesh: mb.build(renderer), glow: !!it.glow, color: c };
  }

  /* ==================== 3D VOXEL MOBS (PIG, COW, SHEEP, ZOMBIE, SKELETON, CREEPER, ENDERMAN) ==================== */
  function buildMobRig(renderer, mobId) {
    const m = Data.MOB_TYPES[mobId] || Data.MOB_TYPES.zombie;
    const bodyMb = new MeshBuilder();
    const legL = new MeshBuilder();
    const legR = new MeshBuilder();

    if (mobId === 'pig' || mobId === 'cow' || mobId === 'sheep') {
      // Quadruped voxel animal!
      bodyMb.addBox(0, 0.62, 0, m.w, 0.52, 1.05, m.body);
      bodyMb.addBox(0, 0.78, 0.62, 0.46, 0.44, 0.44, m.head);
      bodyMb.addBox(-0.12, 0.84, 0.85, 0.08, 0.08, 0.03, '#111827'); // eyes
      bodyMb.addBox(0.12, 0.84, 0.85, 0.08, 0.08, 0.03, '#111827');
      if (mobId === 'pig') {
        bodyMb.addBox(0, 0.70, 0.86, 0.22, 0.15, 0.09, '#F472B6'); // snout
      } else if (mobId === 'cow') {
        bodyMb.addBox(-0.22, 1.03, 0.62, 0.08, 0.16, 0.08, '#E2E8F0'); // horns
        bodyMb.addBox(0.22, 1.03, 0.62, 0.08, 0.16, 0.08, '#E2E8F0');
        bodyMb.addBox(0.22, 0.68, -0.1, 0.42, 0.26, 0.34, '#E2E8F0'); // white patch
      }
      legL.addBox(-0.22, 0.22, 0.34, 0.18, 0.44, 0.18, m.leg);
      legL.addBox(0.22, 0.22, -0.34, 0.18, 0.44, 0.18, m.leg);
      legR.addBox(0.22, 0.22, 0.34, 0.18, 0.44, 0.18, m.leg);
      legR.addBox(-0.22, 0.22, -0.34, 0.18, 0.44, 0.18, m.leg);
    } else if (mobId === 'creeper') {
      bodyMb.addBox(0, 0.92, 0, 0.48, 0.86, 0.34, m.body);
      bodyMb.addBox(0, 1.56, 0, 0.50, 0.50, 0.50, m.head);
      // Iconic creeper face
      bodyMb.addBox(-0.12, 1.62, 0.26, 0.11, 0.11, 0.03, '#0F172A');
      bodyMb.addBox(0.12, 1.62, 0.26, 0.11, 0.11, 0.03, '#0F172A');
      bodyMb.addBox(0, 1.49, 0.26, 0.16, 0.14, 0.03, '#0F172A');
      bodyMb.addBox(-0.11, 1.42, 0.26, 0.08, 0.12, 0.03, '#0F172A');
      bodyMb.addBox(0.11, 1.42, 0.26, 0.08, 0.12, 0.03, '#0F172A');
      legL.addBox(-0.16, 0.25, 0.14, 0.20, 0.50, 0.20, m.leg);
      legL.addBox(0.16, 0.25, -0.14, 0.20, 0.50, 0.20, m.leg);
      legR.addBox(0.16, 0.25, 0.14, 0.20, 0.50, 0.20, m.leg);
      legR.addBox(-0.16, 0.25, -0.14, 0.20, 0.50, 0.20, m.leg);
    } else if (mobId === 'enderman') {
      // Tall Enderman with glowing purple eyes!
      bodyMb.addBox(0, 1.68, 0, 0.46, 0.78, 0.26, m.body);
      bodyMb.addBox(0, 2.34, 0, 0.48, 0.48, 0.48, m.head);
      bodyMb.addBox(-0.13, 2.34, 0.25, 0.13, 0.06, 0.03, '#E879F9', 0.95);
      bodyMb.addBox(0.13, 2.34, 0.25, 0.13, 0.06, 0.03, '#E879F9', 0.95);
      bodyMb.addBox(-0.34, 1.50, 0.14, 0.12, 1.15, 0.12, m.leg);
      bodyMb.addBox(0.34, 1.50, 0.14, 0.12, 1.15, 0.12, m.leg);
      legL.addBox(-0.14, 0.65, 0, 0.13, 1.30, 0.13, m.leg);
      legR.addBox(0.14, 0.65, 0, 0.13, 1.30, 0.13, m.leg);
    } else {
      // Zombie / Skeleton humanoid
      const armW = mobId === 'skeleton' ? 0.14 : 0.22;
      bodyMb.addBox(0, 1.06, 0, 0.52, 0.72, 0.28, m.body);
      bodyMb.addBox(0, 1.66, 0, 0.48, 0.48, 0.48, m.head);
      bodyMb.addBox(-0.11, 1.68, 0.25, 0.10, 0.08, 0.03, '#0F172A');
      bodyMb.addBox(0.11, 1.68, 0.25, 0.10, 0.08, 0.03, '#0F172A');
      // Outstretched zombie/skeleton arms
      bodyMb.addBox(-0.37, 1.24, 0.30, armW, armW, 0.64, m.head);
      bodyMb.addBox(0.37, 1.24, 0.30, armW, armW, 0.64, m.head);
      legL.addBox(-0.14, 0.36, 0, armW, 0.72, armW, m.leg);
      legR.addBox(0.14, 0.36, 0, armW, 0.72, armW, m.leg);
    }

    return {
      body: bodyMb.build(renderer),
      legL: legL.build(renderer),
      legR: legR.build(renderer)
    };
  }

  /* ==================== COMMON PROPS (SELECTION WIREFRAME, ARROW, PEARL, SHADOW) ==================== */
  function buildCommonProps(renderer) {
    // 1. Crisp 3D Wireframe Cube Selection Outline around targeted voxel
    const selMb = new MeshBuilder();
    const s = 1.016, t = 0.026, o = -0.008;
    const c = '#FFFFFF';
    // 12 thin edges of cube [0..1]
    selMb.addBox(0.5, o, o, s, t, t, c, 0.9);
    selMb.addBox(0.5, o, 1 - o, s, t, t, c, 0.9);
    selMb.addBox(0.5, 1 - o, o, s, t, t, c, 0.9);
    selMb.addBox(0.5, 1 - o, 1 - o, s, t, t, c, 0.9);
    selMb.addBox(o, 0.5, o, t, s, t, c, 0.9);
    selMb.addBox(1 - o, 0.5, o, t, s, t, c, 0.9);
    selMb.addBox(o, 0.5, 1 - o, t, s, t, c, 0.9);
    selMb.addBox(1 - o, 0.5, 1 - o, t, s, t, c, 0.9);
    selMb.addBox(o, o, 0.5, t, t, s, c, 0.9);
    selMb.addBox(1 - o, o, 0.5, t, t, s, c, 0.9);
    selMb.addBox(o, 1 - o, 0.5, t, t, s, c, 0.9);
    selMb.addBox(1 - o, 1 - o, 0.5, t, t, s, c, 0.9);

    // 2. Flying 3D Arrow
    const arrMb = new MeshBuilder();
    arrMb.addBox(0, 0, 0, 0.05, 0.05, 0.72, '#D6B88D');
    arrMb.addBox(0, 0, 0.38, 0.09, 0.09, 0.14, '#CBD5E1');
    arrMb.addBox(0, 0, -0.34, 0.12, 0.02, 0.14, '#F8FAFC');
    arrMb.addBox(0, 0, -0.34, 0.02, 0.12, 0.14, '#F8FAFC');

    // 3. Flying 3D Ender Pearl
    const pearlMb = new MeshBuilder();
    pearlMb.addSphere(0, 0, 0, 0.18, 0.18, 0.18, 6, 8, '#14B8A6', 0.85);

    // 4. Flying 3D Trident
    const triMb = new MeshBuilder();
    triMb.addBox(0, 0, 0, 0.06, 0.06, 1.25, '#2DD4BF', 0.5);
    triMb.addBox(0, 0, 0.58, 0.26, 0.06, 0.07, '#0F766E', 0.5);
    triMb.addBox(0, 0, 0.72, 0.05, 0.05, 0.24, '#5EEAD4', 0.7);
    triMb.addBox(-0.11, 0, 0.68, 0.05, 0.05, 0.18, '#5EEAD4', 0.7);
    triMb.addBox(0.11, 0, 0.68, 0.05, 0.05, 0.18, '#5EEAD4', 0.7);

    // 5. Sun & Moon voxel quads in the sky
    const sunMb = new MeshBuilder();
    sunMb.addBox(0, 0, 0, 14, 14, 2, '#FEF08A', 1.0);
    const moonMb = new MeshBuilder();
    moonMb.addBox(0, 0, 0, 11, 11, 2, '#E0F2FE', 0.95);

    // 6. Soft ground shadow disc
    const shMb = new MeshBuilder();
    shMb.addCylinder(0, 0, 0, 0.55, 0.55, 0.03, 10, '#0F172A');

    // 7. Elemental magic projectiles (Fireball, Iceball, Lightning Bolt)
    const fireMb = new MeshBuilder();
    fireMb.addSphere(0, 0, 0, 0.24, 0.24, 0.24, 6, 8, '#F97316', 0.96);
    fireMb.addSphere(0, 0, 0, 0.14, 0.14, 0.14, 5, 6, '#FEF08A', 1.0);
    const iceMb = new MeshBuilder();
    iceMb.addSphere(0, 0, 0, 0.18, 0.18, 0.18, 6, 8, '#38BDF8', 0.90);
    const boltMb = new MeshBuilder();
    boltMb.addBox(0, 0, 0, 0.09, 0.09, 0.92, '#FACC15', 1.0);
    boltMb.addBox(0, 0, 0, 0.14, 0.14, 0.42, '#C084FC', 0.90);

    return {
      selectionBox: selMb.build(renderer),
      arrow: arrMb.build(renderer),
      pearl: pearlMb.build(renderer),
      trident: triMb.build(renderer),
      fireball: fireMb.build(renderer),
      iceball: iceMb.build(renderer),
      bolt: boltMb.build(renderer),
      sun: sunMb.build(renderer),
      moon: moonMb.build(renderer),
      shadow: shMb.build(renderer)
    };
  }

  return {
    CHUNK_SIZE,
    WORLD_HEIGHT,
    SEA_LEVEL,
    WORLD_HALF,
    getBiomeAt,
    getSurfaceHeight,
    VoxelWorld,
    buildHeldItemMesh,
    buildMobRig,
    buildCommonProps
  };
})();
