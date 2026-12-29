/* Dragon Realm 3D — Sculptural WebGL Engine (Smooth Spheres/Capsules, GPU Neon & Mega Neon Rainbow Shaders, 3D-to-Screen Projection) */
window.Engine3D = (function () {
  const _rgbCache = Object.create(null);
  function hexToRgb(hex) {
    if (Array.isArray(hex)) return hex;
    const key = String(hex || '#FFFFFF');
    const cached = _rgbCache[key];
    if (cached) return cached;
    const h = key.replace('#', '');
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const num = parseInt(full, 16) || 0;
    const out = [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
    _rgbCache[key] = out;
    return out;
  }
  const DEFAULT_NEON_RGB = [0.2, 0.9, 1.0];

  const Mat4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    identity(out) {
      out.fill(0);
      out[0] = out[5] = out[10] = out[15] = 1;
      return out;
    },
    multiply(out, a, b) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3],
        a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7],
        a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11],
        a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
      out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
      out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
      out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
      out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      return out;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy / 2);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) / (near - far);
      out[11] = -1;
      out[14] = (2 * far * near) / (near - far);
      return out;
    },
    lookAt(out, eye, center, up) {
      let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;
      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    fromTRS(out, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      const cx = Math.cos(rx), sinx = Math.sin(rx);
      const cy = Math.cos(ry), siny = Math.sin(ry);
      const cz = Math.cos(rz), sinz = Math.sin(rz);
      const r00 = cy * cz + siny * sinx * sinz;
      const r01 = cz * siny * sinx - cy * sinz;
      const r02 = cx * siny;
      const r10 = cx * sinz;
      const r11 = cx * cz;
      const r12 = -sinx;
      const r20 = -siny * cz + cy * sinx * sinz;
      const r21 = sinz * siny + cy * cz * sinx;
      const r22 = cy * cx;
      out[0] = r00 * sx; out[1] = r10 * sx; out[2] = r20 * sx; out[3] = 0;
      out[4] = r01 * sy; out[5] = r11 * sy; out[6] = r21 * sy; out[7] = 0;
      out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
      out[12] = tx; out[13] = ty; out[14] = tz; out[15] = 1;
      return out;
    }
  };

  /* Sculptural MeshBuilder: 11 floats per vertex [px,py,pz, nx,ny,nz, r,g,b, emissive, neon] */
  class MeshBuilder {
    constructor() {
      this.verts = [];
      this.tris = [];
    }

    pushVertex(px, py, pz, nx, ny, nz, rgb, emissive, neon) {
      this.verts.push(px, py, pz, nx, ny, nz, rgb[0], rgb[1], rgb[2], emissive || 0, neon || 0);
    }

    addTriSmooth(p0, p1, p2, n0, n1, n2, colorHex, emissive, neon) {
      const rgb = hexToRgb(colorHex);
      const em = emissive || 0;
      const ne = neon || 0;
      this.pushVertex(p0[0], p0[1], p0[2], n0[0], n0[1], n0[2], rgb, em, ne);
      this.pushVertex(p1[0], p1[1], p1[2], n1[0], n1[1], n1[2], rgb, em, ne);
      this.pushVertex(p2[0], p2[1], p2[2], n2[0], n2[1], n2[2], rgb, em, ne);
      const nx = (n0[0] + n1[0] + n2[0]) / 3;
      const ny = (n0[1] + n1[1] + n2[1]) / 3;
      const nz = (n0[2] + n1[2] + n2[2]) / 3;
      this.tris.push({ p0, p1, p2, n: [nx, ny, nz], rgb, emissive: em, neon: ne });
    }

    addTri(p0, p1, p2, colorHex, emissive, neon) {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const n = [nx, ny, nz];
      this.addTriSmooth(p0, p1, p2, n, n, n, colorHex, emissive, neon);
    }

    addQuad(p0, p1, p2, p3, colorHex, emissive, neon) {
      this.addTri(p0, p1, p2, colorHex, emissive, neon);
      this.addTri(p0, p2, p3, colorHex, emissive, neon);
    }

    addDoubleQuad(p0, p1, p2, p3, colorHex, emissive, neon) {
      this.addQuad(p0, p1, p2, p3, colorHex, emissive, neon);
      this.addQuad(p3, p2, p1, p0, colorHex, emissive, neon);
    }

    addBox(cx, cy, cz, sx, sy, sz, colorHex, emissive, neon) {
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
      this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], colorHex, emissive, neon);
      this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], colorHex, emissive, neon);
      this.addQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], colorHex, emissive, neon);
      this.addQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], colorHex, emissive, neon);
      this.addQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], colorHex, emissive, neon);
      this.addQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], colorHex, emissive, neon);
    }

    /* Smooth organic ellipsoid/sphere with per-vertex interpolated normals! */
    addSphere(cx, cy, cz, rx, ry, rz, latSegs, lonSegs, colorHex, emissive, neon) {
      const lat = Math.max(4, latSegs || 8);
      const lon = Math.max(6, lonSegs || 12);
      const rings = [];
      for (let i = 0; i <= lat; i++) {
        const theta = (i / lat) * Math.PI;
        const st = Math.sin(theta), ct = Math.cos(theta);
        const row = [];
        for (let j = 0; j <= lon; j++) {
          const phi = (j / lon) * Math.PI * 2;
          const sp = Math.sin(phi), cp = Math.cos(phi);
          const nx = st * cp, ny = ct, nz = st * sp;
          row.push({
            p: [cx + rx * nx, cy + ry * ny, cz + rz * nz],
            n: [nx, ny, nz]
          });
        }
        rings.push(row);
      }
      for (let i = 0; i < lat; i++) {
        for (let j = 0; j < lon; j++) {
          const a = rings[i][j];
          const b = rings[i + 1][j];
          const c = rings[i + 1][j + 1];
          const d = rings[i][j + 1];
          if (i > 0) this.addTriSmooth(a.p, d.p, b.p, a.n, d.n, b.n, colorHex, emissive, neon);
          if (i < lat - 1) this.addTriSmooth(b.p, d.p, c.p, b.n, d.n, c.n, colorHex, emissive, neon);
        }
      }
    }

    /* Smooth tapered tube/limb between two 3D points (great for legs, tails, necks, horns, antlers, branches) */
    addCapsule(x1, y1, z1, x2, y2, z2, r1, r2, segs, colorHex, emissive, neon) {
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.0001) return;
      const ax = dx / len, ay = dy / len, az = dz / len;
      let ux = Math.abs(ay) < 0.9 ? 0 : 1;
      let uy = Math.abs(ay) < 0.9 ? 1 : 0;
      let uz = 0;
      let bx = ay * uz - az * uy;
      let by = az * ux - ax * uz;
      let bz = ax * uy - ay * ux;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      const cx = ay * bz - az * by;
      const cy = az * bx - ax * bz;
      const cz = ax * by - ay * bx;

      const s = Math.max(5, segs || 8);
      const ring1 = [], ring2 = [], norms = [];
      for (let i = 0; i < s; i++) {
        const a = (i / s) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = bx * ca + cx * sa;
        const ny = by * ca + cy * sa;
        const nz = bz * ca + cz * sa;
        norms.push([nx, ny, nz]);
        ring1.push([x1 + nx * r1, y1 + ny * r1, z1 + nz * r1]);
        ring2.push([x2 + nx * r2, y2 + ny * r2, z2 + nz * r2]);
      }
      for (let i = 0; i < s; i++) {
        const j = (i + 1) % s;
        this.addTriSmooth(ring1[i], ring1[j], ring2[j], norms[i], norms[j], norms[j], colorHex, emissive, neon);
        this.addTriSmooth(ring1[i], ring2[j], ring2[i], norms[i], norms[j], norms[i], colorHex, emissive, neon);
      }
      // Rounded end caps
      if (r1 > 0.02) {
        const cap1 = [x1 - ax * r1 * 0.65, y1 - ay * r1 * 0.65, z1 - az * r1 * 0.65];
        const cn1 = [-ax, -ay, -az];
        for (let i = 0; i < s; i++) {
          const j = (i + 1) % s;
          this.addTriSmooth(cap1, ring1[j], ring1[i], cn1, norms[j], norms[i], colorHex, emissive, neon);
        }
      }
      if (r2 > 0.02) {
        const cap2 = [x2 + ax * r2 * 0.65, y2 + ay * r2 * 0.65, z2 + az * r2 * 0.65];
        const cn2 = [ax, ay, az];
        for (let i = 0; i < s; i++) {
          const j = (i + 1) % s;
          this.addTriSmooth(cap2, ring2[i], ring2[j], cn2, norms[i], norms[j], colorHex, emissive, neon);
        }
      }
    }

    addCylinder(cx, cy, cz, rTop, rBot, h, segs, colorHex, emissive, neon) {
      const y0 = cy - h * 0.5, y1 = cy + h * 0.5;
      const top = [], bot = [], norms = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        norms.push([ca, 0.15, sa]);
        top.push([cx + ca * rTop, y1, cz + sa * rTop]);
        bot.push([cx + ca * rBot, y0, cz + sa * rBot]);
      }
      const cTop = [cx, y1, cz], cBot = [cx, y0, cz];
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        if (rTop > 0.001 && rBot > 0.001) {
          this.addTriSmooth(bot[i], bot[j], top[j], norms[i], norms[j], norms[j], colorHex, emissive, neon);
          this.addTriSmooth(bot[i], top[j], top[i], norms[i], norms[j], norms[i], colorHex, emissive, neon);
        } else if (rTop <= 0.001) {
          this.addTri(bot[i], bot[j], cTop, colorHex, emissive, neon);
        } else {
          this.addTri(cBot, top[j], top[i], colorHex, emissive, neon);
        }
        if (rTop > 0.001) this.addTri(cTop, top[j], top[i], colorHex, emissive, neon);
        if (rBot > 0.001) this.addTri(cBot, bot[i], bot[j], colorHex, emissive, neon);
      }
    }

    addCone(cx, cy, cz, rBot, h, segs, colorHex, emissive, neon) {
      this.addCylinder(cx, cy, cz, 0.0005, rBot, h, segs || 8, colorHex, emissive, neon);
    }

    addOctahedron(cx, cy, cz, rx, ry, rz, colorHex, emissive, neon) {
      const top = [cx, cy + ry, cz], bot = [cx, cy - ry, cz];
      const p0 = [cx + rx, cy, cz], p1 = [cx, cy, cz + rz], p2 = [cx - rx, cy, cz], p3 = [cx, cy, cz - rz];
      this.addTri(top, p0, p1, colorHex, emissive, neon);
      this.addTri(top, p1, p2, colorHex, emissive, neon);
      this.addTri(top, p2, p3, colorHex, emissive, neon);
      this.addTri(top, p3, p0, colorHex, emissive, neon);
      this.addTri(bot, p1, p0, colorHex, emissive, neon);
      this.addTri(bot, p2, p1, colorHex, emissive, neon);
      this.addTri(bot, p3, p2, colorHex, emissive, neon);
      this.addTri(bot, p0, p3, colorHex, emissive, neon);
    }

    addTorus(cx, cy, cz, majorR, minorR, segM, segm, colorHex, emissive, neon) {
      const ring = [];
      for (let i = 0; i < segM; i++) {
        const theta = (i / segM) * Math.PI * 2;
        const ct = Math.cos(theta), st = Math.sin(theta);
        const sub = [];
        for (let j = 0; j < segm; j++) {
          const phi = (j / segm) * Math.PI * 2;
          const cp = Math.cos(phi), sp = Math.sin(phi);
          const r = majorR + minorR * cp;
          sub.push({
            p: [cx + r * ct, cy + minorR * sp, cz + r * st],
            n: [cp * ct, sp, cp * st]
          });
        }
        ring.push(sub);
      }
      for (let i = 0; i < segM; i++) {
        const ni = (i + 1) % segM;
        for (let j = 0; j < segm; j++) {
          const nj = (j + 1) % segm;
          const a = ring[i][j], b = ring[ni][j], c = ring[ni][nj], d = ring[i][nj];
          this.addTriSmooth(a.p, b.p, c.p, a.n, b.n, c.n, colorHex, emissive, neon);
          this.addTriSmooth(a.p, c.p, d.p, a.n, c.n, d.n, colorHex, emissive, neon);
        }
      }
    }

    build(renderer) {
      return renderer.uploadMesh(new Float32Array(this.verts), this.tris);
    }
  }

  /* Main WebGL Shaders with GPU Neon & Rainbow Mega Neon Glow! */
  const VERT_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec3 aColor;
    attribute float aEmissive;
    attribute float aNeon;
    uniform mat4 uVP;
    uniform mat4 uModel;
    varying vec3 vNorm;
    varying vec3 vColor;
    varying vec3 vWorldPos;
    varying float vEmissive;
    varying float vNeon;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      vColor = aColor;
      vEmissive = aEmissive;
      vNeon = aNeon;
      gl_Position = uVP * wp;
    }
  `;

  const FRAG_SRC = `
    precision mediump float;
    varying vec3 vNorm;
    varying vec3 vColor;
    varying vec3 vWorldPos;
    varying float vEmissive;
    varying float vNeon;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform float uNeonMode;
    uniform vec3 uNeonColor;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uSunI;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyGround;
    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;
    uniform float uFogMax;
    uniform float uExposure;
    uniform float uSaturation;
    uniform float uDetail;

    vec3 hsv2rgb(vec3 c) {
      vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
      vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
      return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
    }

    float hash13(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float vnoise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float n000 = hash13(i);
      float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
      float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
      float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
      float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
      float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
      float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
      float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
      return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
                 mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
    }

    void main() {
      vec3 n = normalize(vNorm);
      vec3 sunDir = normalize(uSunDir);
      vec3 viewDir = normalize(uCamPos - vWorldPos);
      float dist = length(uCamPos - vWorldPos);

      /* Procedural surface detail: breaks up big flat-shaded faces (grass, roads,
         snow, sand, walls) with organic variation — no textures needed. */
      float detFade = clamp(1.0 - dist / 300.0, 0.0, 1.0);
      float det = vnoise(vWorldPos * 1.15) * 0.62 + vnoise(vWorldPos * 4.7) * 0.38;
      float patch = vnoise(vWorldPos * 0.045 + vec3(7.3));
      vec3 baseCol = vColor * (1.0 + (det - 0.5) * 0.34 * uDetail * detFade + (patch - 0.5) * 0.13 * uDetail);

      /* Hemisphere sky ambient (ground bounce -> sky zenith) */
      float hemi = n.y * 0.5 + 0.5;
      vec3 ambient = mix(uSkyGround, uSkyTop, hemi) * 0.60;

      /* Warm key sun with soft wrap diffuse so shadow sides stay readable */
      float diff = clamp((dot(n, sunDir) + 0.32) / 1.32, 0.0, 1.0);
      vec3 lit = baseCol * (ambient + uSunColor * diff * 0.74 * uSunI);

      /* Blinn-Phong sun specular sheen: water, glass, metal, snow & sand glint */
      vec3 hv = normalize(sunDir + viewDir);
      float spec = pow(max(dot(n, hv), 0.0), 46.0);
      lit += uSunColor * spec * 0.38 * uSunI * (1.0 - clamp(vEmissive, 0.0, 1.0)) * clamp(diff + 0.15, 0.0, 1.0);

      /* Fresnel sky rim for sculpted, rounded silhouettes */
      float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
      lit += mix(uSkyTop, vec3(1.0), 0.30) * rim * 0.20 * (0.55 + 0.45 * uSunI);

      float em = vEmissive;
      vec3 emCol = vColor * (1.10 + 0.16 * sin(uTime * 3.0 + vWorldPos.y * 0.35));

      if (vNeon > 0.5 && uNeonMode > 0.5) {
        float pulse = 0.98 + 0.26 * sin(uTime * 4.5 + vWorldPos.y * 0.8);
        if (uNeonMode > 1.5) {
          float hue = fract(uTime * 0.36 + vWorldPos.y * 0.06 + vWorldPos.x * 0.02);
          vec3 rainbow = hsv2rgb(vec3(hue, 0.92, 1.0));
          emCol = mix(rainbow, vec3(1.0), 0.18) * pulse;
        } else {
          emCol = mix(uNeonColor, vec3(1.0), 0.14) * pulse;
        }
        em = 1.0;
        lit = emCol;
      } else {
        lit = mix(lit, emCol, clamp(em, 0.0, 1.0));
      }

      /* Atmospheric distance fog matched to the sky horizon color */
      float fogT = clamp((dist - uFogNear) / max(uFogFar - uFogNear, 1.0), 0.0, 1.0);
      float fog = fogT * fogT * (3.0 - 2.0 * fogT) * uFogMax;
      vec3 finalCol = mix(lit, uFogColor, fog);

      /* Gentle filmic grade: exposure + saturation boost + soft contrast S-curve */
      finalCol *= uExposure;
      float luma = dot(finalCol, vec3(0.299, 0.587, 0.114));
      finalCol = mix(vec3(luma), finalCol, uSaturation);
      finalCol = mix(finalCol, finalCol * finalCol * (3.0 - 2.0 * clamp(finalCol, 0.0, 1.0)), 0.16);
      gl_FragColor = vec4(finalCol, 1.0);
    }
  `;

  const SKY_VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  const SKY_FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyMid;
    uniform vec3 uSkyBot;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uSunI;
    uniform vec3 uCloudColor;
    uniform float uCloudAmt;
    uniform float uStars;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    uniform vec3 uCamFwd;
    uniform float uTanFov;
    uniform float uAspect;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 5; i++) {
        v += a * noise2(p);
        p = p * 2.03 + vec2(11.7, 7.9);
        a *= 0.55;
      }
      return v;
    }

    float hash31(vec3 p) {
      return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv * 2.0 - 1.0;
      vec3 dir = normalize(uCamFwd + (uCamRight * uv.x * uAspect + uCamUp * uv.y) * uTanFov);
      vec3 sunDir = normalize(uSunDir);
      float h = dir.y;

      /* Three-stop atmosphere gradient by true view direction */
      vec3 col = mix(uSkyBot, uSkyMid, smoothstep(-0.02, 0.30, h));
      col = mix(col, uSkyTop, smoothstep(0.20, 0.78, h));
      col = mix(col, uSkyBot * 0.94, 1.0 - smoothstep(-0.35, 0.0, h));

      float sd = dot(dir, sunDir);
      float glow = pow(max(sd, 0.0), 160.0) * 0.55 + pow(max(sd, 0.0), 7.0) * 0.16;
      float disc = smoothstep(0.99935, 0.99965, sd);
      col += uSunColor * (glow * uSunI + disc * 1.35 * uSunI);
      /* Warm sunset band hugging the horizon around the sun azimuth */
      col += uSunColor * pow(max(sd, 0.0), 3.0) * (1.0 - clamp(abs(h), 0.0, 1.0)) * 0.10 * uSunI;

      /* Procedural drifting clouds projected on the sky dome plane */
      float cloudFade = smoothstep(0.015, 0.24, h);
      if (cloudFade > 0.001 && uCloudAmt > 0.001) {
        vec2 cp = dir.xz / max(h + 0.18, 0.06);
        cp = cp * 0.85 + vec2(uTime * 0.009, uTime * 0.0035);
        float cl = fbm(cp);
        float density = smoothstep(0.66 - uCloudAmt * 0.30, 0.82 - uCloudAmt * 0.30, cl);
        vec3 cloudCol = uCloudColor * (0.80 + 0.30 * cl) + uSunColor * pow(max(sd, 0.0), 3.0) * 0.22 * uSunI;
        col = mix(col, cloudCol, density * cloudFade * 0.92);
      }

      /* Twinkling stars for night / dusk atmospheres */
      if (uStars > 0.001) {
        vec3 cell = floor(dir * 230.0);
        float sh = hash31(cell);
        float star = smoothstep(0.9965, 1.0, sh);
        float tw = 0.65 + 0.35 * sin(uTime * 2.2 + sh * 90.0);
        float starVis = star * tw * uStars * smoothstep(0.08, 0.55, h) * (0.35 + 0.65 * uSunI);
        col += vec3(0.9, 0.95, 1.0) * starVis * 0.8;
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const PART_VERT = `
    attribute vec3 aPos;
    attribute vec3 aColor;
    attribute float aSize;
    uniform mat4 uVP;
    varying vec3 vColor;
    void main() {
      vColor = aColor;
      gl_Position = uVP * vec4(aPos, 1.0);
      gl_PointSize = clamp(aSize / max(gl_Position.w, 1.0), 2.0, 56.0);
    }
  `;

  const PART_FRAG = `
    precision mediump float;
    varying vec3 vColor;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float r2 = dot(c, c) * 4.0;
      if (r2 > 1.0) discard;
      float core = exp(-r2 * 3.5);
      float halo = exp(-r2 * 1.2) * 0.55;
      float alpha = clamp(core + halo, 0.0, 1.0);
      vec3 col = vColor * (1.15 + core * 0.9);
      gl_FragColor = vec4(col, alpha * 0.9);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.highQuality = true;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.time = 0;
      this.camPos = [0, 14, 30];
      /* Atmosphere: sky gradient, sun, fog, clouds, stars & color grade (per-game presets via setAtmosphere) */
      this.atmo = {
        skyTop: hexToRgb('#2B6FE0'), skyMid: hexToRgb('#63B3FF'), skyBot: hexToRgb('#DFF6FF'),
        fogColor: hexToRgb('#C4E6F8'), sunColor: hexToRgb('#FFF1C4'),
        sunDir: [0.48, 0.82, 0.34], sunI: 1.12,
        fogNear: 165, fogFar: 520, fogMax: 0.72,
        cloudColor: hexToRgb('#FFFFFF'), cloudAmt: 0.55, stars: 0.04,
        exposure: 1.0, saturation: 1.12, detail: 0.5
      };
      this.camRight = [1, 0, 0];
      this.camUp = [0, 1, 0];
      this.camFwd = [0, 0, -1];
      this.viewMatrix = Mat4.create();
      this.projMatrix = Mat4.create();
      this.vpMatrix = Mat4.create();
      this.gl = null;
      this.ctx2d = null;
      this.useWebGL = false;
      this.activeProgName = '';
      this.partScratch = new Float32Array(256 * 7);
      this.fallbackTris = [];
      this.initContext();
      this.resize();
    }

    initContext() {
      try {
        const opts = { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' };
        const gl = this.canvas.getContext('webgl', opts) || this.canvas.getContext('experimental-webgl', opts);
        if (gl) {
          this.gl = gl;
          this.mainProg = createProgram(gl, VERT_SRC, FRAG_SRC);
          this.skyProg = createProgram(gl, SKY_VERT, SKY_FRAG);
          this.partProg = createProgram(gl, PART_VERT, PART_FRAG);
          if (this.mainProg && this.skyProg && this.partProg) {
            this.useWebGL = true;
            this.mainLoc = {
              aPos: gl.getAttribLocation(this.mainProg, 'aPos'),
              aNorm: gl.getAttribLocation(this.mainProg, 'aNorm'),
              aColor: gl.getAttribLocation(this.mainProg, 'aColor'),
              aEmissive: gl.getAttribLocation(this.mainProg, 'aEmissive'),
              aNeon: gl.getAttribLocation(this.mainProg, 'aNeon'),
              uVP: gl.getUniformLocation(this.mainProg, 'uVP'),
              uModel: gl.getUniformLocation(this.mainProg, 'uModel'),
              uCamPos: gl.getUniformLocation(this.mainProg, 'uCamPos'),
              uTime: gl.getUniformLocation(this.mainProg, 'uTime'),
              uNeonMode: gl.getUniformLocation(this.mainProg, 'uNeonMode'),
              uNeonColor: gl.getUniformLocation(this.mainProg, 'uNeonColor'),
              uSunDir: gl.getUniformLocation(this.mainProg, 'uSunDir'),
              uSunColor: gl.getUniformLocation(this.mainProg, 'uSunColor'),
              uSunI: gl.getUniformLocation(this.mainProg, 'uSunI'),
              uSkyTop: gl.getUniformLocation(this.mainProg, 'uSkyTop'),
              uSkyGround: gl.getUniformLocation(this.mainProg, 'uSkyGround'),
              uFogColor: gl.getUniformLocation(this.mainProg, 'uFogColor'),
              uFogNear: gl.getUniformLocation(this.mainProg, 'uFogNear'),
              uFogFar: gl.getUniformLocation(this.mainProg, 'uFogFar'),
              uFogMax: gl.getUniformLocation(this.mainProg, 'uFogMax'),
              uExposure: gl.getUniformLocation(this.mainProg, 'uExposure'),
              uSaturation: gl.getUniformLocation(this.mainProg, 'uSaturation'),
              uDetail: gl.getUniformLocation(this.mainProg, 'uDetail')
            };
            this.skyLoc = {
              aPos: gl.getAttribLocation(this.skyProg, 'aPos'),
              uTime: gl.getUniformLocation(this.skyProg, 'uTime'),
              uSkyTop: gl.getUniformLocation(this.skyProg, 'uSkyTop'),
              uSkyMid: gl.getUniformLocation(this.skyProg, 'uSkyMid'),
              uSkyBot: gl.getUniformLocation(this.skyProg, 'uSkyBot'),
              uSunDir: gl.getUniformLocation(this.skyProg, 'uSunDir'),
              uSunColor: gl.getUniformLocation(this.skyProg, 'uSunColor'),
              uSunI: gl.getUniformLocation(this.skyProg, 'uSunI'),
              uCloudColor: gl.getUniformLocation(this.skyProg, 'uCloudColor'),
              uCloudAmt: gl.getUniformLocation(this.skyProg, 'uCloudAmt'),
              uStars: gl.getUniformLocation(this.skyProg, 'uStars'),
              uCamRight: gl.getUniformLocation(this.skyProg, 'uCamRight'),
              uCamUp: gl.getUniformLocation(this.skyProg, 'uCamUp'),
              uCamFwd: gl.getUniformLocation(this.skyProg, 'uCamFwd'),
              uTanFov: gl.getUniformLocation(this.skyProg, 'uTanFov'),
              uAspect: gl.getUniformLocation(this.skyProg, 'uAspect')
            };
            this.partLoc = {
              aPos: gl.getAttribLocation(this.partProg, 'aPos'),
              aColor: gl.getAttribLocation(this.partProg, 'aColor'),
              aSize: gl.getAttribLocation(this.partProg, 'aSize'),
              uVP: gl.getUniformLocation(this.partProg, 'uVP')
            };
            this.skyBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
            this.partBuf = gl.createBuffer();
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            return;
          }
        }
      } catch (e) {
        console.warn('WebGL fallback to Canvas2D 3D:', e);
      }
      this.ctx2d = this.canvas.getContext('2d');
      this.useWebGL = false;
    }

    setHighQuality(hq) {
      this.highQuality = hq;
      this.resize();
    }

    /* Per-game atmosphere preset. Colors accept '#RRGGBB' or [r,g,b] 0..1 arrays. */
    setAtmosphere(patch) {
      if (!patch || !this.atmo) return;
      const A = this.atmo;
      for (const k of ['skyTop', 'skyMid', 'skyBot', 'fogColor', 'sunColor', 'cloudColor']) {
        if (patch[k] !== undefined) A[k] = hexToRgb(patch[k]);
      }
      if (patch.sunDir && patch.sunDir.length >= 3) {
        const l = Math.hypot(patch.sunDir[0], patch.sunDir[1], patch.sunDir[2]) || 1;
        A.sunDir = [patch.sunDir[0] / l, patch.sunDir[1] / l, patch.sunDir[2] / l];
      }
      for (const k of ['sunI', 'fogNear', 'fogFar', 'fogMax', 'cloudAmt', 'stars', 'exposure', 'saturation', 'detail']) {
        if (typeof patch[k] === 'number' && isFinite(patch[k])) A[k] = patch[k];
      }
    }

    resize() {
      const cap = this.highQuality ? 2.0 : 1.0;
      this.dpr = Math.min(window.devicePixelRatio || 1, cap);
      const w = Math.max(1, Math.floor(window.innerWidth * this.dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * this.dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      if (this.gl) this.gl.viewport(0, 0, w, h);
    }

    uploadMesh(floatData, tris) {
      if (this.useWebGL) {
        const gl = this.gl;
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, floatData, gl.STATIC_DRAW);
        return { buf, count: floatData.length / 11 };
      }
      return { tris };
    }

    deleteMesh(mesh) {
      if (!mesh) return;
      if (this.useWebGL && this.gl && mesh.buf) {
        try { this.gl.deleteBuffer(mesh.buf); } catch (e) {}
        mesh.buf = null;
      }
      mesh.count = 0;
      mesh.tris = null;
    }

    _useMainProg() {
      if (this.activeProgName === 'main') return;
      const gl = this.gl;
      const loc = this.mainLoc;
      gl.useProgram(this.mainProg);
      gl.enableVertexAttribArray(loc.aPos);
      gl.enableVertexAttribArray(loc.aNorm);
      gl.enableVertexAttribArray(loc.aColor);
      gl.enableVertexAttribArray(loc.aEmissive);
      gl.enableVertexAttribArray(loc.aNeon);
      this.activeProgName = 'main';
    }

    beginFrame(eye, target, timeSec, fovDeg, nearPlane) {
      this.time = timeSec;
      this.camPos = eye;
      const aspect = Math.max(0.5, this.canvas.width / Math.max(1, this.canvas.height));
      const fovRad = (fovDeg || 54) * Math.PI / 180;
      Mat4.perspective(this.projMatrix, fovRad, aspect, nearPlane || 0.5, 560);
      Mat4.lookAt(this.viewMatrix, eye, target, [0, 1, 0]);
      Mat4.multiply(this.vpMatrix, this.projMatrix, this.viewMatrix);

      /* Camera basis for the directional sky dome (sun, clouds & stars move correctly with view) */
      {
        let fx = target[0] - eye[0], fy = target[1] - eye[1], fz = target[2] - eye[2];
        const fl = Math.hypot(fx, fy, fz) || 1;
        fx /= fl; fy /= fl; fz /= fl;
        let rx = -fz, ry = 0, rz = fx;
        let rl = Math.hypot(rx, rz);
        if (rl < 1e-5) { rx = 1; ry = 0; rz = 0; rl = 1; }
        rx /= rl; rz /= rl;
        const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
        this.camFwd = [fx, fy, fz];
        this.camRight = [rx, ry, rz];
        this.camUp = [ux, uy, uz];
      }

      const A = this.atmo;
      if (this.useWebGL) {
        const gl = this.gl;
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(this.skyProg);
        this.activeProgName = 'sky';
        gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
        gl.enableVertexAttribArray(this.skyLoc.aPos);
        gl.vertexAttribPointer(this.skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
        const sl = this.skyLoc;
        gl.uniform1f(sl.uTime, timeSec);
        gl.uniform3fv(sl.uSkyTop, A.skyTop);
        gl.uniform3fv(sl.uSkyMid, A.skyMid);
        gl.uniform3fv(sl.uSkyBot, A.skyBot);
        gl.uniform3fv(sl.uSunDir, A.sunDir);
        gl.uniform3fv(sl.uSunColor, A.sunColor);
        gl.uniform1f(sl.uSunI, A.sunI);
        gl.uniform3fv(sl.uCloudColor, A.cloudColor);
        gl.uniform1f(sl.uCloudAmt, A.cloudAmt);
        gl.uniform1f(sl.uStars, A.stars);
        gl.uniform3fv(sl.uCamRight, this.camRight);
        gl.uniform3fv(sl.uCamUp, this.camUp);
        gl.uniform3fv(sl.uCamFwd, this.camFwd);
        gl.uniform1f(sl.uTanFov, Math.tan(fovRad * 0.5));
        gl.uniform1f(sl.uAspect, aspect);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        gl.enable(gl.DEPTH_TEST);
        this._useMainProg();
        const ml = this.mainLoc;
        gl.uniformMatrix4fv(ml.uVP, false, this.vpMatrix);
        gl.uniform3fv(ml.uCamPos, eye);
        gl.uniform1f(ml.uTime, timeSec);
        gl.uniform1f(ml.uNeonMode, 0);
        gl.uniform3f(ml.uNeonColor, 0.2, 0.9, 1.0);
        gl.uniform3fv(ml.uSunDir, A.sunDir);
        gl.uniform3fv(ml.uSunColor, A.sunColor);
        gl.uniform1f(ml.uSunI, A.sunI);
        gl.uniform3fv(ml.uSkyTop, A.skyTop);
        gl.uniform3fv(ml.uSkyGround, A.skyBot);
        gl.uniform3fv(ml.uFogColor, A.fogColor);
        gl.uniform1f(ml.uFogNear, A.fogNear);
        gl.uniform1f(ml.uFogFar, A.fogFar);
        gl.uniform1f(ml.uFogMax, A.fogMax);
        gl.uniform1f(ml.uExposure, A.exposure);
        gl.uniform1f(ml.uSaturation, A.saturation);
        gl.uniform1f(ml.uDetail, A.detail);
      } else if (this.ctx2d) {
        const ctx = this.ctx2d;
        const w = this.canvas.width, h = this.canvas.height;
        const css = (rgb) => `rgb(${Math.min(255, (rgb[0] * 255) | 0)},${Math.min(255, (rgb[1] * 255) | 0)},${Math.min(255, (rgb[2] * 255) | 0)})`;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, css(A.skyTop));
        g.addColorStop(0.55, css(A.skyMid));
        g.addColorStop(1, css(A.skyBot));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        this.fallbackTris.length = 0;
      }
    }

    clearDepth() {
      if (this.useWebGL && this.gl) {
        this.gl.clear(this.gl.DEPTH_BUFFER_BIT);
      }
    }

    drawMesh(mesh, modelMat, neonMode, neonColorHex) {
      if (!mesh) return;
      const nMode = neonMode || 0;
      const nRgb = neonColorHex ? hexToRgb(neonColorHex) : DEFAULT_NEON_RGB;

      if (this.useWebGL) {
        const gl = this.gl;
        const loc = this.mainLoc;
        this._useMainProg();
        gl.uniformMatrix4fv(loc.uModel, false, modelMat);
        gl.uniform1f(loc.uNeonMode, nMode);
        gl.uniform3f(loc.uNeonColor, nRgb[0], nRgb[1], nRgb[2]);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
        const stride = 44; // 11 floats * 4 bytes
        gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, stride, 12);
        gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, stride, 24);
        gl.vertexAttribPointer(loc.aEmissive, 1, gl.FLOAT, false, stride, 36);
        gl.vertexAttribPointer(loc.aNeon, 1, gl.FLOAT, false, stride, 40);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      } else if (mesh.tris) {
        const vp = this.vpMatrix;
        const m = modelMat;
        const w = this.canvas.width, h = this.canvas.height;
        const projPt = (p) => {
          const wx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
          const wy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
          const wz = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
          const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
          const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
          const cz = vp[2] * wx + vp[6] * wy + vp[10] * wz + vp[14];
          const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
          if (cw <= 0.4) return null;
          return [(cx / cw * 0.5 + 0.5) * w, (0.5 - cy / cw * 0.5) * h, cz / cw];
        };
        for (let i = 0; i < mesh.tris.length; i++) {
          const t = mesh.tris[i];
          const a = projPt(t.p0), b = projPt(t.p1), c = projPt(t.p2);
          if (!a || !b || !c) continue;
          const zAvg = (a[2] + b[2] + c[2]) / 3;
          if (zAvg < -1 || zAvg > 1) continue;
          let rgb = t.rgb;
          let shade = Math.max(0.45, Math.min(1.05, 0.55 + t.n[1] * 0.35 + t.emissive * 0.45));
          if (t.neon > 0.5 && nMode > 0) {
            shade = 1.05;
            if (nMode === 2) {
              const hue = (this.time * 130) % 360;
              rgb = hexToRgb(hue < 120 ? '#FF3B8D' : hue < 240 ? '#00F5FF' : '#FFE600');
            } else {
              rgb = nRgb;
            }
          }
          const col = `rgb(${Math.min(255, (rgb[0] * shade * 255) | 0)},${Math.min(255, (rgb[1] * shade * 255) | 0)},${Math.min(255, (rgb[2] * shade * 255) | 0)})`;
          this.fallbackTris.push({ a, b, c, z: zAvg, col });
        }
      }
    }

    drawParticles(particles) {
      if (!particles || particles.length === 0) return;
      if (this.useWebGL) {
        const gl = this.gl;
        const needFloats = particles.length * 7;
        if (this.partScratch.length < needFloats) {
          this.partScratch = new Float32Array(Math.max(needFloats, this.partScratch.length * 2));
        }
        const data = this.partScratch;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const o = i * 7;
          data[o] = p.x; data[o + 1] = p.y; data[o + 2] = p.z;
          data[o + 3] = p.r; data[o + 4] = p.g; data[o + 5] = p.b;
          data[o + 6] = p.size * this.dpr;
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        const mLoc = this.mainLoc;
        const pLoc = this.partLoc;
        if (mLoc.aPos >= 0 && mLoc.aPos !== pLoc.aPos && mLoc.aPos !== pLoc.aColor && mLoc.aPos !== pLoc.aSize) gl.disableVertexAttribArray(mLoc.aPos);
        if (mLoc.aNorm >= 0 && mLoc.aNorm !== pLoc.aPos && mLoc.aNorm !== pLoc.aColor && mLoc.aNorm !== pLoc.aSize) gl.disableVertexAttribArray(mLoc.aNorm);
        if (mLoc.aColor >= 0 && mLoc.aColor !== pLoc.aPos && mLoc.aColor !== pLoc.aColor && mLoc.aColor !== pLoc.aSize) gl.disableVertexAttribArray(mLoc.aColor);
        if (mLoc.aEmissive >= 0 && mLoc.aEmissive !== pLoc.aPos && mLoc.aEmissive !== pLoc.aColor && mLoc.aEmissive !== pLoc.aSize) gl.disableVertexAttribArray(mLoc.aEmissive);
        if (mLoc.aNeon >= 0 && mLoc.aNeon !== pLoc.aPos && mLoc.aNeon !== pLoc.aColor && mLoc.aNeon !== pLoc.aSize) gl.disableVertexAttribArray(mLoc.aNeon);
        gl.useProgram(this.partProg);
        this.activeProgName = 'part';
        gl.uniformMatrix4fv(pLoc.uVP, false, this.vpMatrix);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, needFloats), gl.DYNAMIC_DRAW);
        const stride = 28;
        gl.enableVertexAttribArray(pLoc.aPos);
        gl.vertexAttribPointer(pLoc.aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(pLoc.aColor);
        gl.vertexAttribPointer(pLoc.aColor, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(pLoc.aSize);
        gl.vertexAttribPointer(pLoc.aSize, 1, gl.FLOAT, false, stride, 24);
        gl.drawArrays(gl.POINTS, 0, particles.length);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        this._useMainProg();
      }
    }

    /* Project a 3D world point to CSS screen coordinates for overhead pet nameplates */
    projectToScreen(wx, wy, wz) {
      const vp = this.vpMatrix;
      const cx = vp[0] * wx + vp[4] * wy + vp[8] * wz + vp[12];
      const cy = vp[1] * wx + vp[5] * wy + vp[9] * wz + vp[13];
      const cz = vp[2] * wx + vp[6] * wy + vp[10] * wz + vp[14];
      const cw = vp[3] * wx + vp[7] * wy + vp[11] * wz + vp[15];
      if (cw <= 0.3) return { x: -999, y: -999, visible: false };
      const ndcX = cx / cw;
      const ndcY = cy / cw;
      const ndcZ = cz / cw;
      const cssW = this.canvas.width / this.dpr;
      const cssH = this.canvas.height / this.dpr;
      const visible = ndcZ >= -1 && ndcZ <= 1 && ndcX >= -1.15 && ndcX <= 1.15 && ndcY >= -1.15 && ndcY <= 1.15;
      return {
        x: (ndcX * 0.5 + 0.5) * cssW,
        y: (0.5 - ndcY * 0.5) * cssH,
        visible
      };
    }

    endFrame() {
      if (!this.useWebGL && this.ctx2d) {
        const ctx = this.ctx2d;
        this.fallbackTris.sort((a, b) => b.z - a.z);
        for (let i = 0; i < this.fallbackTris.length; i++) {
          const t = this.fallbackTris[i];
          ctx.fillStyle = t.col;
          ctx.beginPath();
          ctx.moveTo(t.a[0], t.a[1]);
          ctx.lineTo(t.b[0], t.b[1]);
          ctx.lineTo(t.c[0], t.c[1]);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  return { Mat4, MeshBuilder, Renderer, hexToRgb };
})();
