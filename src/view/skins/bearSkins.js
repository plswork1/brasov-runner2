/**
 * Skins of the bear (visual side; names and prices are in `logic/cosmetics.js`).
 *
 * A skin = three fur colors + extra parts. The bear has two bodies: the one on all fours (modes
 * 'run' and 'swim') and the upright rider (modes 'unicycle' and 'hydro'). A skin dresses BOTH, so
 * it works in all four modes. The vehicles and the outfits that belong to a mode (bike helmet on
 * the unicycle, life vest and captain's hat on the lake) are never touched: on the rider a skin only
 * adds things that do not collide with them (scarf, bandana, something on the back, the nose).
 *
 * Anchors: a.head (running head: sphere r 0.62 looking toward -z), a.rig (running body), a.riderHead
 * (rider head: sphere r 0.45), a.rider (rider torso, hips at y = 0, neck at y ~ 0.98).
 * build(kit, a) -> objects already attached to an anchor
 */

export const BEAR_BASE = Object.freeze({ fur: 0x6e4524, dark: 0x4f301a, light: 0x9a6a3c });

const add = (anchor, list, ...objs) => {
  for (const o of objs) {
    anchor.add(o);
    list.push(o);
  }
};

/**
 * A ring around the neck of both bodies (scarf / bandana). The hanging end is a moving part
 * (`tail` = extra meshes for it, placed relative to the knot) so it flaps with the gallop / pedalling.
 */
function neckwear(kit, a, list, color, tail) {
  const m = kit.mat(color);
  // running body: the neck goes forward and up from the shoulders to the head
  add(a.rig, list, kit.mesh(kit.torus(0.56, 0.11, 6, 14), m, 0, 1.68, -1.08, 1.05, 0, 0));
  // rider: a level ring under the chin
  add(a.rider, list, kit.mesh(kit.torus(0.34, 0.08, 6, 14), m, 0, 0.96, -0.03, Math.PI / 2, 0, 0));
  if (!tail) return m;
  kit.swing(a.rig, list, 0.3, 1.5, -1.45, { base: 0.25, amp: 0.3, drag: 0.4, jolt: -2, lean: 0.5, axis: 'x', k: 70, damp: 0.25 }, ...tail(m, 1));
  kit.swing(a.rider, list, 0.17, 0.9, -0.3, { base: 0.15, amp: 0.25, mult: 2, drag: 0.3, jolt: -3, lean: 0.6, axis: 'z', k: 70, damp: 0.25 }, ...tail(m, 0.7));
  return m;
}

export const BEAR_SKINS = Object.freeze({
  // ---- the Carpathian brown bear (the shared body has brows, claws, tufts and a chest blaze) ------
  brun: { id: 'brun', colors: {}, build: null },

  // ---- Ursul din Răcădău: straight from the bins, a lid for a hat, a red bandana and a fly --------
  racadau: {
    id: 'racadau',
    colors: { fur: 0x5c3b22, dark: 0x3b2413, light: 0x8a6238 },
    build(kit, a) {
      const out = [];
      const steel = kit.mat(0x9aa7b4);
      const steelDark = kit.mat(0x6c7884);
      const white = kit.mat(0xf4f4f4);
      // red bandana with white polka dots; its two knotted ends flap
      neckwear(kit, a, out, 0xd62828, (m, k) => [
        kit.mesh(kit.box(0.08 * k + 0.04, 0.42 * k, 0.05), m, -0.05 * k, -0.2 * k, 0, 0, 0, 0.25),
        kit.mesh(kit.box(0.08 * k + 0.04, 0.36 * k, 0.05), m, 0.07 * k, -0.17 * k, 0.02, 0, 0, -0.3),
        kit.mesh(kit.sph(0.07 * k + 0.03, 6, 5), m, 0, 0, 0),
      ]);
      // polka dots around the outside of the bandana ring (same frame as the ring in neckwear())
      for (let i = 0; i < 9; i++) {
        const th = (-200 + i * 30) * (Math.PI / 180);
        const r = 0.65;
        add(a.rig, out, kit.mesh(kit.sph(0.055, 5, 4), white, r * Math.cos(th), 1.68 + r * Math.sin(th) * Math.cos(1.05), -1.08 + r * Math.sin(th) * Math.sin(1.05)));
      }
      add(a.rig, out, kit.mesh(kit.cone(0.2, 0.36, 4), kit.mat(0xd62828), 0, 1.3, -1.5, Math.PI + 0.5, 0, 0));
      add(a.rider, out, kit.mesh(kit.cone(0.15, 0.3, 4), kit.mat(0xd62828), 0, 0.8, -0.36, Math.PI + 0.2, 0, 0));
      // running bear: dented bin lid worn as a hat, tilted, ribbed, with its handle
      const tilt = [0.12, 0, -0.22];
      add(a.head, out,
        kit.mesh(kit.cyl(0.52, 0.56, 0.07, 14), steel, 0.05, 0.62, 0.02, ...tilt),
        kit.mesh(kit.cyl(0.3, 0.5, 0.09, 14), steelDark, 0.07, 0.69, 0.03, ...tilt),
        kit.mesh(kit.box(0.2, 0.09, 0.06), steelDark, 0.09, 0.77, 0.04, ...tilt),
        kit.mesh(kit.torus(0.42, 0.025, 4, 16), steelDark, 0.06, 0.665, 0.02, Math.PI / 2 + 0.12, 0, -0.22));
      // rider: the lid hangs on its back like a shield (the head already has the helmet / captain's hat)
      add(a.rider, out, kit.mesh(kit.cyl(0.44, 0.44, 0.06, 14), steel, 0, 0.5, 0.5, Math.PI / 2 - 0.1, 0, 0));
      add(a.rider, out, kit.mesh(kit.cyl(0.3, 0.4, 0.05, 14), steel, 0, 0.5, 0.54, Math.PI / 2 - 0.1, 0, 0), kit.mesh(kit.box(0.2, 0.06, 0.08), steel, 0, 0.51, 0.59, -0.1, 0, 0));
      // a banana peel that came along, and a fish bone stuck in the fur
      const peel = kit.mat(0xffd84a);
      add(a.rig, out, kit.mesh(kit.box(0.34, 0.05, 0.1), peel, 0.2, 2.42, -0.5, 0, 0.6, 0.25), kit.mesh(kit.box(0.1, 0.05, 0.3), peel, 0.12, 2.43, -0.42, 0.2, 0.6, 0), kit.mesh(kit.box(0.08, 0.05, 0.26), peel, 0.3, 2.42, -0.6, -0.2, 0.9, 0));
      add(a.rig, out, kit.mesh(kit.box(0.04, 0.04, 0.5), white, -0.55, 1.75, 0.35, 0, 0.3, 0.6), kit.mesh(kit.cone(0.12, 0.16, 4), white, -0.62, 1.82, 0.62, Math.PI / 2, 0.3, 0.6));
      // and a fly that will not leave it alone
      const fly = (anchor, r, y) =>
        kit.swing(anchor, out, 0, y, 0, { orbit: 3.2 },
          kit.mesh(kit.sph(0.05, 5, 4), kit.mat(0x111111), r, 0, 0),
          kit.mesh(kit.box(0.09, 0.01, 0.05), kit.mat(0xdfefff, { transparent: true, opacity: 0.7 }), r, 0.04, 0));
      fly(a.head, 0.95, 0.5);
      return out;
    },
  },

  // ---- Ursul de Crăciun: white as snow, scarf with bells, Santa hat, a sack of presents ----------
  craciun: {
    id: 'craciun',
    colors: { fur: 0xefe9dd, dark: 0xcdc3b0, light: 0xffffff },
    build(kit, a) {
      const out = [];
      const red = kit.mat(0xc62828);
      const white = kit.mat(0xffffff);
      const gold = kit.mat(0xffd84a, { emissive: 0x3a2a00 });
      const green = kit.mat(0x2e7d32);
      // scarf with white stripes and two golden bells on its end
      neckwear(kit, a, out, 0xc62828, (m, k) => [
        kit.mesh(kit.box(0.2 * k, 0.5 * k, 0.1 * k), m, 0, -0.25 * k, 0),
        kit.mesh(kit.box(0.21 * k, 0.05 * k, 0.11 * k), white, 0, -0.2 * k, 0),
        kit.mesh(kit.box(0.21 * k, 0.05 * k, 0.11 * k), white, 0, -0.36 * k, 0),
        kit.mesh(kit.sph(0.06 * k, 6, 5), gold, -0.05 * k, -0.54 * k, 0),
        kit.mesh(kit.sph(0.06 * k, 6, 5), gold, 0.06 * k, -0.52 * k, 0.02),
      ]);
      // running bear: Santa hat with a holly sprig; the tip and its pompom bounce with the gallop
      kit.swing(a.head, out, 0, 0.45, 0.06, { base: -0.2, amp: 0.15, drag: -0.15, jolt: 3, axis: 'x', k: 60, damp: 0.2 },
        kit.mesh(kit.torus(0.4, 0.11, 6, 16), white, 0, 0, 0, Math.PI / 2, 0, 0),
        kit.mesh(kit.cone(0.4, 0.8, 12), red, 0, 0.38, 0.12, -0.3, 0, 0),
        kit.mesh(kit.sph(0.14, 8, 6), white, 0, 0.74, 0.36),
        kit.mesh(kit.box(0.18, 0.02, 0.09), green, -0.3, 0.12, -0.3, 0.3, 0.6, 0.2),
        kit.mesh(kit.box(0.18, 0.02, 0.09), green, -0.18, 0.12, -0.36, 0.3, -0.5, -0.2),
        kit.mesh(kit.sph(0.04, 5, 4), red, -0.25, 0.16, -0.36),
        kit.mesh(kit.sph(0.04, 5, 4), red, -0.2, 0.15, -0.4));
      // a red nose on both bodies
      add(a.head, out, kit.mesh(kit.sph(0.125, 8, 6), kit.mat(0xe53935, { emissive: 0x4a0000 }), 0, -0.04, -0.82));
      add(a.riderHead, out, kit.mesh(kit.sph(0.1, 8, 6), kit.mat(0xe53935, { emissive: 0x4a0000 }), 0, -0.02, -0.6));
      // rider: a sack of presents on its back, tied with a golden cord, two parcels peeking out
      add(a.rider, out, ell(kit, kit.sph(0.3, 10, 8), kit.mat(0x8d5a2b), 0, 0.5, 0.52, 1, 1.15, 0.9));
      add(a.rider, out, kit.mesh(kit.torus(0.11, 0.03, 5, 10), gold, 0, 0.84, 0.5, Math.PI / 2, 0, 0), kit.mesh(kit.box(0.04, 0.3, 0.04), gold, 0.04, 0.68, 0.24, 0.3, 0, 0.6));
      add(a.rider, out, kit.mesh(kit.box(0.2, 0.2, 0.2), green, -0.08, 0.95, 0.52, 0.2, 0.4, 0.1), kit.mesh(kit.box(0.17, 0.17, 0.17), red, 0.1, 0.93, 0.48, -0.1, -0.3, 0));
      return out;
    },
  },
});

/** A sphere stretched to (sx, sy, sz) times its size. */
function ell(kit, g, m, x, y, z, sx, sy, sz) {
  const e = kit.mesh(g, m, x, y, z);
  e.scale.set(sx, sy, sz);
  return e;
}

export const BEAR_SKIN_IDS = Object.freeze(Object.keys(BEAR_SKINS));
