import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * GPU resources of ONE skin. Skins are swapped at run time (wardrobe, battle pass rewards), so,
 * unlike the rest of the game (which uses the global never-disposed caches of `materials.js`),
 * everything a skin creates is owned by its kit and released by `dispose()` when the skin is taken
 * off. Geometries and materials are cached inside the kit, so a skin never creates the same
 * resource twice.
 *
 * `SkinKit.live` counts the resources that currently exist over all kits; the tests use it to
 * prove that changing skins does not leak.
 */
export class SkinKit {
  static live = { geometries: 0, materials: 0 };

  constructor() {
    this.geos = new Map();
    this.mats = new Map();
    this.dyn = []; // groups made by swing(): animated by animate()
    this.disposed = false;
  }

  geo(key, factory) {
    let g = this.geos.get(key);
    if (!g) {
      g = factory();
      this.geos.set(key, g);
      SkinKit.live.geometries++;
    }
    return g;
  }

  mat(color, opts = {}) {
    const key = color + '|' + JSON.stringify(opts);
    let m = this.mats.get(key);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts });
      this.mats.set(key, m);
      SkinKit.live.materials++;
    }
    return m;
  }

  box(w, h, d) {
    return this.geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  }
  sph(r, ws = 10, hs = 8, phiLen = Math.PI * 2, thetaLen = Math.PI) {
    return this.geo(`s${r},${ws},${hs},${phiLen},${thetaLen}`, () => new THREE.SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen));
  }
  cyl(rt, rb, h, seg = 10, open = false) {
    return this.geo(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
  }
  cone(r, h, seg = 8) {
    return this.geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg));
  }
  torus(r, tube, rs = 6, ts = 14) {
    return this.geo(`t${r},${tube},${rs},${ts}`, () => new THREE.TorusGeometry(r, tube, rs, ts));
  }

  /** Mesh with a position (and an optional rotation) in one call. */
  mesh(geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    return m;
  }

  /**
   * Fewer draw calls: meshes of the list that hang on the same parent and share a material are
   * merged into ONE mesh (their positions / rotations are baked into the merged geometry, which
   * this kit owns like every other resource). Anything with children is left alone.
   * @returns the new list (merged meshes + everything that was not merged)
   */
  compact(objs) {
    const out = [];
    const groups = new Map(); // parent -> Map(material -> [mesh])
    for (const o of objs) {
      if (!o.isMesh || o.children.length || !o.parent) {
        out.push(o);
        continue;
      }
      if (!groups.has(o.parent)) groups.set(o.parent, new Map());
      const byMat = groups.get(o.parent);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(o);
    }
    for (const [parent, byMat] of groups) {
      for (const [material, meshes] of byMat) {
        if (meshes.length === 1) {
          out.push(meshes[0]);
          continue;
        }
        const parts = meshes.map((m) => {
          m.updateMatrix();
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          g.applyMatrix4(m.matrix);
          for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
          return g;
        });
        const merged = mergeGeometries(parts, false);
        for (const g of parts) g.dispose();
        this.geos.set(`merged#${this.geos.size}`, merged);
        SkinKit.live.geometries++;
        for (const m of meshes) m.removeFromParent();
        const mesh = new THREE.Mesh(merged, material);
        parent.add(mesh);
        out.push(mesh);
      }
    }
    return out;
  }

  /**
   * A small part that moves on its own (scarf end, pompom, hood strings, ears, tail...): a group
   * flagged `userData.dynamic` hung on `anchor` at (x, y, z), holding `meshes` (already positioned
   * relative to the pivot; merged per material inside the group). `animate()` turns it on a damped
   * spring driven by the view's motion state, so it lags, swings with the run cycle and bounces on
   * landings. Options (all optional):
   *   axis 'x' | 'y' | 'z' (default 'x'), base (rest angle), amp (run-cycle swing), mult (cycles per
   *   run cycle, default 1), phase, drag (extra angle at full speed), lean (x the lean angle),
   *   lift (x vertical speed), jolt (x squash), k (spring stiffness, default 90), damp (ratio, 0.3),
   *   orbit (rad/s: turns around y at that rate instead, e.g. a fly around the head).
   */
  swing(anchor, list, x, y, z, opts, ...meshes) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.userData.dynamic = true;
    g.userData.sway = {
      axis: opts.axis ?? 'x',
      base: opts.base ?? 0,
      amp: opts.amp ?? 0,
      mult: opts.mult ?? 1,
      phase: opts.phase ?? 0,
      drag: opts.drag ?? 0,
      lean: opts.lean ?? 0,
      lift: opts.lift ?? 0,
      jolt: opts.jolt ?? 0,
      k: opts.k ?? 90,
      damp: opts.damp ?? 0.3,
      orbit: opts.orbit ?? 0,
      a: opts.base ?? 0,
      v: 0,
    };
    g.rotation[g.userData.sway.axis] = g.userData.sway.a;
    for (const m of meshes) g.add(m);
    this.compact(meshes);
    anchor.add(g);
    list.push(g);
    this.dyn.push(g);
    return g;
  }

  /**
   * Move the swing() parts. `m` is the view's motion state, reused every frame (no allocation):
   * {t (s), run (run / pedal cycle, rad), lean (rad), vy (vertical speed), speedK (0..1), squash}.
   */
  animate(m, dt) {
    if (!(dt > 0)) return;
    const h = Math.min(dt, 1 / 30);
    for (let i = 0; i < this.dyn.length; i++) {
      const g = this.dyn[i];
      const s = g.userData.sway;
      if (s.orbit) {
        g.rotation.y = m.t * s.orbit + s.phase;
        g.rotation.z = Math.sin(m.t * s.orbit * 1.7) * 0.25;
        continue;
      }
      const target = s.base + s.amp * Math.sin(m.run * s.mult + s.phase) + s.drag * m.speedK + s.lean * m.lean + s.lift * m.vy + s.jolt * m.squash;
      const d = 2 * Math.sqrt(s.k) * s.damp;
      for (let k = 0; k < 2; k++) {
        s.v += ((target - s.a) * s.k - s.v * d) * (h / 2);
        s.a += s.v * (h / 2);
      }
      if (s.a > 1.6) s.a = 1.6;
      else if (s.a < -1.6) s.a = -1.6;
      g.rotation[s.axis] = s.a;
    }
  }

  /** Free every geometry and material of this skin. Safe to call twice. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const g of this.geos.values()) g.dispose();
    for (const m of this.mats.values()) m.dispose();
    SkinKit.live.geometries -= this.geos.size;
    SkinKit.live.materials -= this.mats.size;
    this.geos.clear();
    this.mats.clear();
    this.dyn.length = 0;
  }
}
