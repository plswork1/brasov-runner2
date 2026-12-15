import * as THREE from 'three';
import { merged, part, rand, tint } from './common.js';

/**
 * Mount Tâmpa with the BRAȘOV sign, as seen from the old town (levels 1-3 backdrops).
 *
 *   buildTampa({x, z, winter, haze, hazeK, scale, tall, letters}) -> THREE.Group
 *
 * - The mountain is a long ridge (summit left of center, long slope down to the right) with a steep
 *   face toward the town (+z) and a gentle back. Its surface is a height field covered by ~1000 small
 *   firs stamped into ONE merged geometry, so the silhouette and the face read as forest.
 * - The sign: six extruded white capital letters (shapes built in code, a real Ș with the comma below),
 *   in one straight upright row, each on a dark metal lattice, standing on a terrace cut in the face.
 * - The TV antenna mast on the summit, to the left of the sign.
 * Built once per level; 3 draw calls (ground, details, letters). Far away: fog off, every color is
 * tinted toward `haze` by `hazeK` (manual aerial perspective). Nothing here glows (all colors <= 1).
 */

// --- Letters ------------------------------------------------------------------------------------
// Unit letters: height 1, stroke T, condensed bold sans. A letter is a union of simple shapes; the
// overlapping pieces share the same plane and color, so the overlap is invisible.
const T = 0.19;

function rectS(x0, y0, x1, y1) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();
  return s;
}

function polyS(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

/** Elliptic ring sector, counter-clockwise from a0 to a1 (no holes: a ring is built from sectors and bars). */
function arcS(cx, cy, rx, ry, a0, a1, t) {
  const s = new THREE.Shape();
  s.absellipse(cx, cy, rx, ry, a0, a1, false, 0);
  s.lineTo(cx + Math.cos(a1) * (rx - t), cy + Math.sin(a1) * (ry - t));
  s.absellipse(cx, cy, rx - t, ry - t, a1, a0, true, 0);
  s.closePath();
  return s;
}

/** "D" bowl of B / R: two bars and a half ring on the right (open on the left, where the stem is). */
function bowlS(x0, y0, x1, y1, t) {
  const ry = (y1 - y0) / 2;
  const rx = Math.min(ry, (x1 - x0) * 0.62);
  return [rectS(x0, y0, x1 - rx + 0.001, y0 + t), rectS(x0, y1 - t, x1 - rx + 0.001, y1), arcS(x1 - rx, y0 + ry, rx, ry, -Math.PI / 2, Math.PI / 2, t)];
}

/** Condensed O: two straight sides and two half rings. */
function ringS(w, t) {
  const ry = Math.min(0.36, w * 0.56);
  const tx = t * 1.08;
  return [rectS(0, ry - 0.001, tx, 1 - ry + 0.001), rectS(w - tx, ry - 0.001, w, 1 - ry + 0.001), arcS(w / 2, 1 - ry, w / 2, ry, 0, Math.PI, tx), arcS(w / 2, ry, w / 2, ry, Math.PI, Math.PI * 2, tx)];
}

const GLYPHS = {
  B: { w: 0.6, shapes: (w) => [rectS(0, 0, T, 1), ...bowlS(0, 0, w, 0.5 + T / 2, T), ...bowlS(0, 0.5 - T / 2, w * 0.93, 1, T)] },
  R: {
    w: 0.62,
    shapes: (w) => [rectS(0, 0, T, 1), ...bowlS(0, 0.43, w * 0.96, 1, T), polyS([[w * 0.3, 0.47], [w * 0.3 + T * 1.25, 0.47], [w, 0], [w - T * 1.3, 0]])],
  },
  A: {
    w: 0.74,
    shapes: (w) => {
      const tw = T * 1.12;
      const ap = 0.11 * w; // half width of the flat apex
      return [
        polyS([[0, 0], [tw, 0], [w / 2 - ap + tw, 1], [w / 2 - ap, 1]]),
        polyS([[w - tw, 0], [w, 0], [w / 2 + ap, 1], [w / 2 + ap - tw, 1]]),
        rectS(w / 2 - ap - 0.001, 1 - T * 0.9, w / 2 + ap + 0.001, 1),
        rectS(w * 0.2, 0.2, w * 0.8, 0.2 + T * 0.8),
      ];
    },
  },
  Ș: {
    w: 0.58,
    shapes: (w) => {
      const ry = (1 + T) / 4;
      const c = w / 2;
      return [
        arcS(c, 1 - ry, w / 2, ry, Math.PI * 0.1, Math.PI * 1.5, T),
        arcS(c, ry, w / 2, ry, Math.PI * 1.1, Math.PI * 2.5, T),
        // the comma below (Romanian Ș, not a cedilla)
        polyS([[c - 0.075, -0.08], [c + 0.085, -0.08], [c + 0.07, -0.2], [c - 0.07, -0.33], [c - 0.03, -0.2], [c - 0.075, -0.2]]),
      ];
    },
  },
  O: { w: 0.64, shapes: (w) => ringS(w, T) },
  V: {
    w: 0.7,
    shapes: (w) => {
      const tw = T * 1.12;
      const ap = 0.1 * w;
      return [
        polyS([[0, 1], [tw, 1], [w / 2 - ap + tw, 0], [w / 2 - ap, 0]]),
        polyS([[w - tw, 1], [w, 1], [w / 2 + ap, 0], [w / 2 + ap - tw, 0]]),
        rectS(w / 2 - ap - 0.001, 0, w / 2 + ap + 0.001, T * 0.9),
      ];
    },
  },
};

/** The letter's pieces as extruded geometries (unit size, front face at z = 0, depth `d`). */
function letterGeometries(ch, d) {
  const G = GLYPHS[ch];
  return G.shapes(G.w).map((sh) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d));
}

/** Extrusion: group 0 = front/back caps, group 1 = sides. The sides get a grey so the letters read as 3D. */
function paintCapsSides(g, side) {
  const col = g.attributes.color;
  const grp = g.groups.find((q) => q.materialIndex === 1);
  if (grp) for (let i = grp.start; i < grp.start + grp.count; i++) col.setXYZ(i, side.r, side.g, side.b);
  return g;
}

// --- Small helpers --------------------------------------------------------------------------------

const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** A thin bar (box) from point p to point q, painted. */
function bar(p, q, th, color) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const len = Math.hypot(dx, dy, dz);
  const g = new THREE.BoxGeometry(th, len, th);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), new THREE.Vector3(dx, dy, dz), new THREE.Vector3(0, 0, 1));
  // lookAt points -z at the target; we want +y along the bar
  m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  g.applyMatrix4(m);
  return part(g, color, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
}

/**
 * Copies a non-indexed template ({pos: Float32Array, role: Uint8Array per vertex}) many times into one
 * position/color buffer: much faster than merging ~1000 small geometries.
 */
class Stamper {
  constructor(maxVerts) {
    this.pos = new Float32Array(maxVerts * 3);
    this.col = new Float32Array(maxVerts * 3);
    this.n = 0;
  }

  add(tpl, x, y, z, sx, sy, colors) {
    const { pos, role } = tpl;
    const P = this.pos;
    const C = this.col;
    for (let i = 0, k = this.n * 3; i < role.length; i++, k += 3) {
      P[k] = x + pos[i * 3] * sx;
      P[k + 1] = y + pos[i * 3 + 1] * sy;
      P[k + 2] = z + pos[i * 3 + 2] * sx;
      const c = colors[role[i]];
      C[k] = c.r;
      C[k + 1] = c.g;
      C[k + 2] = c.b;
    }
    this.n += role.length;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, this.n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, this.n * 3), 3));
    g.computeVertexNormals();
    return g;
  }
}

/** Template from (geometry, role) pairs: role = index into the per-tree color list. */
function template(parts) {
  const pos = [];
  const role = [];
  for (const [g0, r] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i++) pos.push(a[i]);
    for (let i = 0; i < a.length / 3; i++) role.push(r);
  }
  return { pos: new Float32Array(pos), role: new Uint8Array(role) };
}

// Unit fir (height ~1, base radius ~0.36): two tiers + (winter) a snow cap; 'broad' is a leafy tree.
function firTemplate(winter) {
  const p = [
    [new THREE.ConeGeometry(0.36, 0.62, 6, 1, true).translate(0, 0.38, 0), 0],
    [new THREE.ConeGeometry(0.27, 0.55, 6, 1, true).translate(0, 0.72, 0), 1],
  ];
  if (winter) p.push([new THREE.ConeGeometry(0.15, 0.24, 6, 1, true).translate(0, 0.9, 0), 2]);
  return template(p);
}
function broadTemplate() {
  return template([[new THREE.IcosahedronGeometry(0.34, 0).scale(1, 0.95, 1).translate(0, 0.5, 0), 0]]);
}

// --- Tâmpa ------------------------------------------------------------------------------------------

/**
 * @param o {x, z, winter, haze, hazeK, scale, tall (vertical stretch), letters (sign size)}
 */
export function buildTampa({ x = 0, z = -150, winter = false, haze = 0xd7e7f6, hazeK = 0.35, scale = 1, tall = 1, letters = 1 } = {}) {
  const s = scale;
  const a = 66 * s; // half length of the ridge
  const D = 30 * s; // depth of the town-facing face
  const Db = 22 * s; // depth of the back
  const b = 40 * s * tall; // height of the summit above the foot
  const cy = -8 * s; // the foot is below the ground (hidden by the town)
  const xs = -0.24 * a; // summit (antenna), left of center
  const r = rand(77);
  const C = (hex, k = hazeK) => new THREE.Color(tint(hex, haze, k));
  // dark greens are tiny in linear light: a full haze mix turns them into beige / olive
  const kF = hazeK * (winter ? 0.55 : 0.3);
  const CF = (hex) => C(hex, kF);

  // ridge profile: steeper on the left of the summit, long slope down to the right
  const ridge = (px) => {
    const u = (px - xs) / a;
    const k = u < 0 ? u / 0.78 : u / 1.4;
    let v = Math.max(0, 1 - k * k);
    v = Math.pow(v, 0.9) * (1 + 0.035 * Math.sin(px / (6.5 * s)) + 0.025 * Math.sin(px / (2.7 * s) + 1));
    return v * (1 - smooth(0.78, 1, Math.abs(px) / a));
  };
  const crestZ = (px) => 1.8 * s * Math.sin(px / (11 * s));
  // cross profile: steep town face (+z), gentle back
  const face = (px, pz) => {
    const dz = pz - crestZ(px);
    if (dz >= 0) {
      const u = Math.min(1, dz / D);
      return 0.5 * (1 + Math.cos(Math.PI * Math.pow(u, 0.8)));
    }
    const u = Math.min(1, -dz / Db);
    return 0.5 * (1 + Math.cos(Math.PI * u));
  };
  const natural = (px, pz) => cy + b * ridge(px) * face(px, pz);

  // --- where the sign stands: right of the summit, ~62% up the face, on a terrace ---------------
  const L = 8.2 * s * letters; // letter height
  const word = ['B', 'R', 'A', 'Ș', 'O', 'V'];
  const gap = 0.17;
  const widths = word.map((ch) => GLYPHS[ch].w);
  const W = (widths.reduce((p, q) => p + q, 0) + gap * (word.length - 1)) * L;
  const xc = xs + 0.32 * a;
  const signY = cy + b * ridge(xc) * 0.5;
  let lo = 0;
  let hi = D;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (natural(xc, mid) > signY) lo = mid;
    else hi = mid;
  }
  const zs = (lo + hi) / 2;
  const hw = W / 2 + 1.5 * s;
  const clearing = (px, pz) => (1 - smooth(hw, hw + 3 * s, Math.abs(px - xc))) * smooth(zs - 4.5 * s, zs - 2.2 * s, pz) * (1 - smooth(zs + 0.6 * s, zs + 1.8 * s, pz));
  const height = (px, pz) => {
    const n = natural(px, pz);
    const m = clearing(px, pz);
    return m > 0 ? n + (signY - n) * m : n;
  };

  // --- ground (height field) ----------------------------------------------------------------------
  const NX = 150;
  const NZ = 44;
  const ground = new THREE.PlaneGeometry(2 * a, D + Db, NX, NZ).rotateX(-Math.PI / 2);
  ground.translate(0, 0, (D - Db) / 2);
  const gp = ground.attributes.position;
  const gcol = new Float32Array(gp.count * 3);
  const forestFloor = winter ? [0x203a33, 0x284538, 0x2e4c42] : [0x173d22, 0x1b4426, 0x204a28];
  const snowFloor = [0xdfe8f1, 0xcbd8e5];
  const grass = winter ? [0xe9eff6, 0xdce6f0] : [0x5e7040, 0x687a46];
  const rock = winter ? 0x8e98a3 : 0x857f72;
  const cc = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const px = gp.getX(i);
    const pz = gp.getZ(i);
    const m = clearing(px, pz);
    const h0 = height(px, pz);
    const top = (h0 - cy) / b;
    // "crowns": a little roughness everywhere the forest is
    const rough = (1 - m) * (Math.sin(px * 1.3 / s) * Math.cos(pz * 1.1 / s) * 0.35 + (r() - 0.5) * 0.5) * s;
    gp.setY(i, h0 + (h0 > cy + 0.5 ? rough : 0));
    let hex;
    if (m > 0.75) hex = grass[(r() * 2) | 0];
    else if (m > 0.3 && pz > zs) hex = rock; // the step below the terrace
    else if (winter && r() < 0.25 + top * 0.45) hex = snowFloor[(r() * 2) | 0];
    else hex = forestFloor[(r() * 3) | 0];
    cc.copy(hex === rock || grass.includes(hex) || snowFloor.includes(hex) ? C(hex) : CF(hex));
    gcol.set([cc.r, cc.g, cc.b], i * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
  ground.deleteAttribute('uv');
  ground.computeVertexNormals();

  // --- forest ---------------------------------------------------------------------------------------
  const fir = firTemplate(winter);
  const broad = broadTemplate();
  const st = new Stamper(2600 * fir.role.length);
  const firGreens = winter ? [0x1a372f, 0x214237, 0x27493d] : [0x1d5530, 0x235f33, 0x2a6a38, 0x184a2a];
  const leafy = [0x2f6a2a, 0x3a7630, 0x2a6228, 0x326a2c]; // beech patches (summer only)
  const snow = [0xe6edf5, 0xd4e0ec];
  const step = 1.9 * s;
  const ax = xs; // antenna
  const az = crestZ(xs) - 1.2 * s;
  for (let gx = -a; gx < a; gx += step) {
    for (let gz = -Db * 0.55; gz < D * 0.97; gz += step) {
      const px = gx + (r() - 0.5) * step * 0.9;
      const pz = gz + (r() - 0.5) * step * 0.9;
      const h0 = height(px, pz);
      if (h0 < cy + 1.2 * s) continue;
      if (clearing(px, pz) > 0.4) continue;
      if (Math.hypot(px - ax, pz - az) < 3.2 * s) continue;
      const th = (2.6 + r() * 1.9) * s;
      if (!winter && r() < 0.14) {
        const c0 = CF(leafy[(r() * 4) | 0]);
        st.add(broad, px, h0 - 0.4 * s, pz, th * 1.25, th * 1.05, [c0]);
      } else {
        const g = CF(firGreens[(r() * firGreens.length) | 0]);
        const g2 = winter && r() < 0.45 ? C(snow[1], hazeK) : CF(firGreens[(r() * firGreens.length) | 0]);
        st.add(fir, px, h0 - 0.35 * s, pz, th, th * 1.08, [g, g2, C(snow[0])]);
      }
    }
  }
  const details = [st.geometry()];

  // --- the BRAȘOV sign --------------------------------------------------------------------------------
  const letterParts = [];
  const white = tint(0xc4c8ce, haze, hazeK * 0.35);
  const sideGrey = new THREE.Color(tint(0x9aa3ae, haze, hazeK * 0.5));
  const steel = tint(0x3b4048, haze, hazeK);
  const steel2 = tint(0x555c66, haze, hazeK);
  const depth = 0.12;
  const yb = signY + 0.34 * L; // bottom of the letters
  const zf = zs + 0.6 * s; // front face of the letters
  const th = 0.05 * L;
  let cx = xc - W / 2;
  word.forEach((ch, i) => {
    const w = widths[i] * L;
    for (const g of letterGeometries(ch, depth)) {
      g.scale(L, L, L);
      letterParts.push(paintCapsSides(part(g, white, cx, yb, zf), sideGrey));
    }
    // lattice behind the letter: a front and a back frame tied together, legs into the ground
    const zA = zf - depth * L - th * 0.6;
    const zB = zA - 0.42 * L;
    const y0 = signY - 0.3 * s;
    const y1 = yb + 0.9 * L;
    const xsF = [cx + 0.12 * w, cx + 0.5 * w, cx + 0.88 * w];
    for (const zz of [zA, zB]) {
      for (const vx of xsF) details.push(bar([vx, y0, zz], [vx, y1, zz], th, steel));
      for (const hy of [yb + 0.05 * L, yb + 0.48 * L, y1 - th]) details.push(bar([xsF[0] - 0.08 * w, hy, zz], [xsF[2] + 0.08 * w, hy, zz], th * 0.8, steel2));
    }
    for (let k = 0; k < 2; k++) {
      details.push(bar([xsF[k], y0 + 0.1 * L, zA], [xsF[k + 1], yb + 0.48 * L, zA], th * 0.7, steel2));
      details.push(bar([xsF[k + 1], y0 + 0.1 * L, zA], [xsF[k], yb + 0.48 * L, zA], th * 0.7, steel2));
    }
    for (const vx of xsF) {
      details.push(bar([vx, y1, zA], [vx, yb + 0.48 * L, zB], th * 0.7, steel2));
      details.push(bar([vx, yb, zA], [vx, yb + 0.48 * L, zB], th * 0.7, steel2));
    }
    cx += w + gap * L;
  });

  // rocks along the front edge of the terrace
  for (let i = 0; i < 16; i++) {
    const px = xc - hw - 1.5 * s + (i / 15) * (2 * hw + 3 * s) + (r() - 0.5) * 2 * s;
    const pz = zs + (1.0 + r() * 1.4) * s;
    const rs = (0.7 + r() * 0.9) * s;
    const g = new THREE.DodecahedronGeometry(rs, 0).scale(1.3, 0.8, 1);
    g.rotateY(r() * 6);
    details.push(part(g, tint(winter && r() < 0.5 ? 0xdde6ef : rock, haze, hazeK), px, height(px, pz) + rs * 0.2, pz));
  }

  // --- the antenna mast on the summit -------------------------------------------------------------
  const ay = natural(ax, az) - 0.4 * s;
  const mastH = 17 * s;
  const red = tint(0xc8402f, haze, hazeK);
  const light = tint(0xdfe3e8, haze, hazeK);
  const segs = 7;
  for (let k = 0; k < segs; k++) {
    const t0 = k / segs;
    const t1 = (k + 1) / segs;
    const r0 = (1.5 - 1.2 * t0) * s;
    const r1 = (1.5 - 1.2 * t1) * s;
    const g = new THREE.CylinderGeometry(r1, r0, mastH / segs, 4, 1, true).rotateY(Math.PI / 4);
    details.push(part(g, k % 2 ? light : red, ax, ay + mastH * (t0 + t1) / 2, az));
  }
  details.push(part(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 4 * s, 4), red, ax, ay + mastH + 2 * s, az));
  for (const [hy, dx] of [[0.55, 1], [0.72, -1]]) {
    const dish = new THREE.CylinderGeometry(0.9 * s, 0.9 * s, 0.3 * s, 8).rotateX(Math.PI / 2).rotateY(dx * 0.6);
    details.push(part(dish, light, ax + dx * 0.9 * s, ay + mastH * hy, az + 0.6 * s));
  }
  for (const hy of [0.33, 0.66, 0.97]) details.push(part(new THREE.BoxGeometry(2.6 * s * (1.1 - hy * 0.7), 0.25 * s, 2.6 * s * (1.1 - hy * 0.7)), steel, ax, ay + mastH * hy, az));
  details.push(part(new THREE.BoxGeometry(4.2 * s, 2.4 * s, 3 * s), tint(winter ? 0xd8e1ea : 0x9a9a92, haze, hazeK), ax + 3.2 * s, ay + 0.9 * s, az - 0.8 * s));

  // --- meshes -------------------------------------------------------------------------------------
  const matVC = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(ground, matVC));
  grp.add(new THREE.Mesh(merged(details), matVC));
  // letters: lit (the sides shade) but with an emissive floor so they stay white on a shaded face
  const letterMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: new THREE.Color(tint(0x9a9ea4, haze, hazeK * 0.5)) });
  grp.add(new THREE.Mesh(merged(letterParts), letterMat));
  grp.position.set(x, 0, z);
  return grp;
}
