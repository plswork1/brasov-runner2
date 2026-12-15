/**
 * Skins of the boy (visual side; names, prices and ownership are in `logic/cosmetics.js`).
 *
 * A skin = colors for the base body + which base head parts are shown in the winter / summer
 * outfit + extra parts built from primitives (helmet, backpack, vest...).
 *
 * The body itself (legs, seated legs, torso, arms, head) is the same for every skin and is posed
 * by PlayerView for each ride, so EVERY skin works with all four rides (snowboard, skateboard,
 * bicycle, pedal boat): extras are only ever attached to the torso, the head or an arm, never to
 * the legs or to the ride.
 *
 * Coordinates: the boy looks toward -z. `torso` is the jacket (a 0.66 x 0.78 x 0.42 box from y = 0.01
 * to 0.79), `head` is a sphere of radius 0.27. Parts returned in `noJet` are hidden while the
 * jetpack is on his back.
 *
 * build(kit, a) -> {always?, winter?, summer?, noJet?}  (arrays of objects already attached to an
 * anchor: a.torso, a.head, a.armL, a.armR, a.scarfTail)
 */

export const BASE_COLORS = Object.freeze({
  jacket: 0xd93b30,
  hem: 0xffffff,
  pants: 0x1d3557,
  boots: 0x222a3a,
  mitten: 0x2d9cdb,
  skin: 0xf2c4a0,
  hat: 0x2d9cdb,
  pompom: 0xffffff,
  strap: 0x1b2230,
  lens: 0x7fd1ff,
  cap: 0xd93b30,
  hair: 0x4a2e1a,
  scarf: 0xffcf3f,
  trim: 0xffffff, // zip and its pull
  sole: 0xeeeae2, // shoe soles
});

const add = (anchor, list, ...objs) => {
  for (const o of objs) {
    anchor.add(o);
    list.push(o);
  }
};

/** A sphere stretched to (sx, sy, sz) times its size: pads, hoods, pockets. */
const ell = (kit, g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
  const e = kit.mesh(g, m, x, y, z, rx, ry, rz);
  e.scale.set(sx, sy, sz);
  return e;
};

export const BOY_SKINS = Object.freeze({
  // ---- the original look (the shared body already has zip, collar, pockets, cuffs, soles) --------
  clasic: {
    id: 'clasic',
    colors: {},
    winter: ['hem', 'hat', 'pompom', 'strap', 'lens', 'scarf', 'scarfTail'],
    summer: ['hem', 'cap', 'visor', 'hair', 'eyes'],
    build: null,
  },

  // ---- Schior din Poiana: racing suit, helmet with goggles, bib number 7, ski pass on a lanyard ---
  schior: {
    id: 'schior',
    colors: { jacket: 0x1565c0, hem: 0xffffff, pants: 0x1565c0, boots: 0xe9eef5, mitten: 0x111827, strap: 0x111827, lens: 0xff9f1c, sole: 0x111827 },
    winter: ['hem', 'strap', 'lens'],
    summer: ['hem', 'strap', 'lens'],
    build(kit, a) {
      const always = [];
      const noJet = [];
      const white = kit.mat(0xffffff);
      const red = kit.mat(0xe63946);
      const black = kit.mat(0x111827);
      // helmet: shell, red stripe, side chevrons, ear pads, chin strap, a small spoiler at the back
      add(a.head, always, kit.mesh(kit.sph(0.31, 14, 9, Math.PI * 2, Math.PI * 0.6), white, 0, 0.04, 0));
      add(a.head, always, kit.mesh(kit.box(0.1, 0.05, 0.5), red, 0, 0.325, 0));
      for (const sx of [-1, 1]) {
        add(a.head, always, kit.mesh(kit.sph(0.09, 8, 6), black, sx * 0.28, -0.08, 0.02));
        add(a.head, always, kit.mesh(kit.box(0.025, 0.2, 0.03), black, sx * 0.24, -0.2, -0.06, 0.4, 0, 0));
        add(a.head, always, kit.mesh(kit.box(0.03, 0.05, 0.16), red, sx * 0.29, 0.13, 0.07, 0, 0, sx * 0.5));
      }
      add(a.head, always, kit.mesh(kit.box(0.24, 0.05, 0.1), black, 0, 0.2, 0.29, 0.5, 0, 0));
      // race bib: white panel with a red "7", front and back
      const seven = (z, list) => {
        add(a.torso, list, kit.mesh(kit.box(0.5, 0.44, 0.03), white, 0, 0.47, z));
        add(a.torso, list, kit.mesh(kit.box(0.2, 0.055, 0.04), red, 0, 0.6, z));
        add(a.torso, list, kit.mesh(kit.box(0.055, 0.28, 0.04), red, 0.03, 0.46, z, 0, 0, z < 0 ? 0.32 : -0.32));
      };
      seven(-0.225, always);
      seven(0.225, noJet);
      // white turtleneck, sky-blue speed streaks down the sides of the suit
      add(a.torso, always, kit.mesh(kit.cyl(0.2, 0.22, 0.12, 10), white, 0, 0.84, 0));
      const streak = kit.mat(0x7cc4ff);
      for (const sx of [-1, 1]) {
        add(a.torso, always, kit.mesh(kit.box(0.03, 0.62, 0.1), streak, sx * 0.335, 0.44, -0.08, 0.25, 0, 0));
        add(a.torso, always, kit.mesh(kit.box(0.03, 0.4, 0.06), streak, sx * 0.335, 0.4, 0.09, 0.25, 0, 0));
      }
      // white stripe down the arms, white glove cuffs
      for (const arm of [a.armL, a.armR]) add(arm, always, kit.mesh(kit.box(0.21, 0.5, 0.06), white, 0, -0.28, 0), kit.mesh(kit.box(0.235, 0.06, 0.255), white, 0, -0.56, 0));
      // the Poiana ski pass on a red lanyard, swinging with every push
      kit.swing(a.torso, always, -0.2, 0.7, -0.235, { amp: 0.18, drag: -0.5, lift: 0.6, jolt: -2, lean: 0.3, axis: 'x' },
        kit.mesh(kit.box(0.015, 0.2, 0.015), red, 0, -0.1, 0),
        kit.mesh(kit.box(0.12, 0.085, 0.015), white, 0, -0.23, -0.005),
        kit.mesh(kit.box(0.12, 0.025, 0.018), kit.mat(0x1565c0), 0, -0.21, -0.007));
      return { always, noJet };
    },
  },

  // ---- Salvamontist: rescue jacket with the white cross, radio, backpack, head torch --------------
  salvamont: {
    id: 'salvamont',
    colors: { jacket: 0xd62828, hem: 0x1d3557, pants: 0x1d3557, boots: 0x4a3320, mitten: 0x111827, hat: 0xd62828, pompom: 0xffffff, cap: 0xd62828, sole: 0x1b1410 },
    winter: ['hem', 'hat', 'pompom', 'eyes'],
    summer: ['hem', 'cap', 'visor', 'hair', 'eyes'],
    build(kit, a) {
      const always = [];
      const winter = [];
      const noJet = [];
      const white = kit.mat(0xffffff);
      const navy = kit.mat(0x1d3557);
      const orange = kit.mat(0xf08a24);
      const black = kit.mat(0x15181d);
      // navy shoulders, reflective bands, the white cross on the chest
      add(a.torso, always, kit.mesh(kit.box(0.68, 0.16, 0.44), navy, 0, 0.72, 0));
      add(a.torso, always, kit.mesh(kit.box(0.26, 0.08, 0.03), white, 0, 0.42, -0.225), kit.mesh(kit.box(0.08, 0.26, 0.03), white, 0, 0.42, -0.225));
      add(a.torso, always, kit.mesh(kit.box(0.69, 0.035, 0.45), white, 0, 0.2, 0));
      // backpack straps over the shoulders, chest buckle, radio clipped to the left strap
      for (const sx of [-1, 1]) {
        add(a.torso, always, kit.mesh(kit.box(0.08, 0.66, 0.035), navy, sx * 0.2, 0.46, -0.23));
        add(a.torso, always, kit.mesh(kit.box(0.08, 0.04, 0.44), navy, sx * 0.2, 0.8, 0));
      }
      add(a.torso, always, kit.mesh(kit.box(0.4, 0.035, 0.03), black, 0, 0.58, -0.245), kit.mesh(kit.box(0.07, 0.06, 0.04), black, 0, 0.58, -0.25));
      add(a.torso, always, kit.mesh(kit.box(0.1, 0.16, 0.06), black, -0.2, 0.64, -0.27), kit.mesh(kit.box(0.02, 0.14, 0.02), black, -0.23, 0.78, -0.27));
      // coil of rope on the hip
      add(a.torso, always, kit.mesh(kit.torus(0.15, 0.04, 5, 12), orange, -0.36, 0.16, 0, 0, Math.PI / 2, 0));
      // backpack: body, lid, side pockets, sleeping mat on top, small cross
      const pack = kit.mat(0x264a73);
      add(a.torso, noJet, kit.mesh(kit.box(0.46, 0.5, 0.2), pack, 0, 0.42, 0.31), kit.mesh(kit.box(0.48, 0.12, 0.23), pack, 0, 0.64, 0.31, -0.12, 0, 0));
      for (const sx of [-1, 1]) add(a.torso, noJet, kit.mesh(kit.box(0.07, 0.24, 0.14), pack, sx * 0.26, 0.32, 0.31));
      add(a.torso, noJet, kit.mesh(kit.cyl(0.09, 0.09, 0.46, 8), orange, 0, 0.76, 0.3, 0, 0, Math.PI / 2));
      add(a.torso, noJet, kit.mesh(kit.box(0.2, 0.06, 0.02), white, 0, 0.45, 0.415), kit.mesh(kit.box(0.06, 0.2, 0.02), white, 0, 0.45, 0.415));
      // reflective band on each sleeve
      for (const arm of [a.armL, a.armR]) add(arm, always, kit.mesh(kit.box(0.215, 0.04, 0.235), white, 0, -0.36, 0));
      // whistle on an orange cord, swinging on the right strap
      kit.swing(a.torso, always, 0.2, 0.72, -0.25, { amp: 0.22, mult: 1, drag: -0.4, lift: 0.5, jolt: -2.5, lean: 0.4 },
        kit.mesh(kit.box(0.015, 0.16, 0.015), orange, 0, -0.08, 0),
        kit.mesh(kit.box(0.05, 0.05, 0.08), kit.mat(0xffd21f), 0, -0.18, -0.02));
      // head torch (winter outfit): band around the hat + lamp
      add(a.head, winter, kit.mesh(kit.torus(0.285, 0.025, 5, 14), navy, 0, 0.09, 0, Math.PI / 2, 0, 0));
      add(a.head, winter, kit.mesh(kit.box(0.11, 0.09, 0.07), kit.mat(0xfff3b0, { emissive: 0x8a7a20 }), 0, 0.1, -0.3));
      return { always, winter, noJet };
    },
  },

  // ---- Junele Brașovului: festive costume of the Juni from Șchei --------------------------------
  junii: {
    id: 'junii',
    colors: { jacket: 0xf5f1e6, pants: 0x18181b, boots: 0x18181b, mitten: 0xf2c4a0, hair: 0x2b1d14, trim: 0xce1126, sole: 0x5b3a1c },
    winter: ['eyes', 'hair'],
    summer: ['eyes', 'hair'],
    build(kit, a) {
      const always = [];
      const black = kit.mat(0x18181b);
      const gold = kit.mat(0xd4a017, { emissive: 0x3a2a00 });
      const sash = [0x002b7f, 0xfcd116, 0xce1126].map((c) => kit.mat(c));
      // black vest with golden trim (open at the front) and golden buttons
      for (const sx of [-1, 1]) {
        add(a.torso, always, kit.mesh(kit.box(0.2, 0.58, 0.03), black, sx * 0.22, 0.48, -0.225));
        add(a.torso, always, kit.mesh(kit.box(0.03, 0.58, 0.035), gold, sx * 0.115, 0.48, -0.226));
        add(a.torso, always, kit.mesh(kit.box(0.2, 0.03, 0.035), gold, sx * 0.22, 0.765, -0.226));
        add(a.torso, always, kit.mesh(kit.box(0.03, 0.58, 0.44), black, sx * 0.335, 0.48, 0));
        for (const y of [0.36, 0.5, 0.64]) add(a.torso, always, kit.mesh(kit.cyl(0.028, 0.028, 0.02, 8), gold, sx * 0.165, y, -0.245, Math.PI / 2, 0, 0));
      }
      add(a.torso, always, kit.mesh(kit.box(0.66, 0.58, 0.03), black, 0, 0.48, 0.225));
      // red cross-stitch motif down the white shirt
      for (let i = 0; i < 4; i++) add(a.torso, always, kit.mesh(kit.box(0.045, 0.045, 0.02), sash[2], 0, 0.36 + i * 0.1, -0.222, 0, 0, Math.PI / 4));
      // tricolor sash around the waist: blue, yellow, red
      sash.forEach((m, i) => add(a.torso, always, kit.mesh(kit.box(0.7, 0.055, 0.46), m, 0, 0.05 + i * 0.055, 0)));
      // tassels of the sash hanging at the hip
      kit.swing(a.torso, always, 0.3, 0.06, -0.16, { amp: 0.25, drag: -0.3, lift: 0.5, jolt: -2, lean: 0.5, axis: 'z' },
        ...sash.map((m, i) => kit.mesh(kit.box(0.045, 0.22, 0.045), m, 0, -0.11, -0.05 + i * 0.05)));
      // the buzdugan (the Juni's mace) tucked into the sash
      kit.swing(a.torso, always, -0.3, 0.12, -0.12, { base: 0.25, jolt: -1.5, amp: 0.05, axis: 'z', k: 140 },
        kit.mesh(kit.cyl(0.025, 0.025, 0.42, 6), kit.mat(0x6b4423), 0, 0.12, 0),
        kit.mesh(kit.sph(0.075, 8, 6), gold, 0, 0.36, 0),
        kit.mesh(kit.cone(0.03, 0.08, 4), gold, 0.07, 0.36, 0, 0, 0, -Math.PI / 2),
        kit.mesh(kit.cone(0.03, 0.08, 4), gold, -0.07, 0.36, 0, 0, 0, Math.PI / 2));
      // tall black fur hat, ridged
      const fur = kit.mat(0x15120f);
      add(a.head, always, kit.mesh(kit.cyl(0.25, 0.285, 0.36, 10), fur, 0, 0.32, 0), kit.mesh(kit.cyl(0.29, 0.295, 0.06, 10), fur, 0, 0.15, 0));
      // tricolor cockade with two ribbons that flutter behind
      kit.swing(a.head, always, -0.2, 0.3, -0.19, { amp: 0.15, drag: 0.5, lean: 0.3, axis: 'x', mult: 2 },
        kit.mesh(kit.cyl(0.07, 0.07, 0.02, 10), sash[0], 0, 0, 0, Math.PI / 2, 0, 0.4),
        kit.mesh(kit.cyl(0.045, 0.045, 0.025, 10), sash[1], 0, 0, -0.005, Math.PI / 2, 0, 0.4),
        kit.mesh(kit.cyl(0.022, 0.022, 0.03, 8), sash[2], 0, 0, -0.01, Math.PI / 2, 0, 0.4),
        kit.mesh(kit.box(0.035, 0.18, 0.015), sash[2], -0.02, -0.1, 0.01, 0, 0, 0.15),
        kit.mesh(kit.box(0.035, 0.16, 0.015), sash[0], 0.025, -0.09, 0.01, 0, 0, -0.15));
      // wide red cuffs with embroidery
      for (const arm of [a.armL, a.armR]) add(arm, always, kit.mesh(kit.box(0.24, 0.08, 0.26), sash[2], 0, -0.5, 0), kit.mesh(kit.box(0.205, 0.035, 0.225), sash[2], 0, -0.1, 0));
      return { always };
    },
  },

  // ---- Stegarul: yellow and black hoodie, face paint, a flag in the back pocket ------------------
  stegar: {
    id: 'stegar',
    colors: { jacket: 0xffd200, hem: 0x18181b, pants: 0x18181b, boots: 0x2a2a2a, mitten: 0x18181b, hat: 0xffd200, pompom: 0x18181b, cap: 0xffd200, scarf: 0xffd200, trim: 0x18181b, sole: 0xffd200 },
    winter: ['hem', 'hat', 'pompom', 'scarf', 'scarfTail', 'eyes'],
    summer: ['hem', 'cap', 'visor', 'hair', 'eyes', 'scarf', 'scarfTail'],
    build(kit, a) {
      const always = [];
      const noJet = [];
      const black = kit.mat(0x18181b);
      const yellow = kit.mat(0xffd200);
      const white = kit.mat(0xffffff);
      // black stripes on the shirt (front and back) and on the sleeves, sweatbands on the wrists
      for (const sx of [-1, 1]) {
        add(a.torso, always, kit.mesh(kit.box(0.1, 0.62, 0.03), black, sx * 0.17, 0.47, -0.225));
        add(a.torso, noJet, kit.mesh(kit.box(0.1, 0.62, 0.03), black, sx * 0.17, 0.47, 0.225));
      }
      for (const arm of [a.armL, a.armR]) add(arm, always, kit.mesh(kit.box(0.21, 0.1, 0.23), black, 0, -0.2, 0), kit.mesh(kit.box(0.21, 0.1, 0.23), black, 0, -0.4, 0), kit.mesh(kit.box(0.235, 0.07, 0.255), black, 0, -0.53, 0));
      // fan badge on the chest: white shield, black band, yellow star
      add(a.torso, always, kit.mesh(kit.cyl(0.1, 0.1, 0.02, 12), white, 0, 0.55, -0.235, Math.PI / 2, 0, 0));
      add(a.torso, always, kit.mesh(kit.cyl(0.075, 0.075, 0.025, 12), black, 0, 0.55, -0.24, Math.PI / 2, 0, 0));
      for (let i = 0; i < 2; i++) add(a.torso, always, kit.mesh(kit.cone(0.05, 0.03, 5), yellow, 0, 0.55, -0.255, -Math.PI / 2, 0, i * Math.PI / 5));
      // hood lying on the back, black lining
      add(a.torso, noJet, ell(kit, kit.sph(0.5, 10, 7), yellow, 0, 0.74, 0.27, 0.5, 0.28, 0.24, -0.3, 0, 0));
      add(a.torso, noJet, kit.mesh(kit.box(0.34, 0.03, 0.12), black, 0, 0.83, 0.3, -0.3, 0, 0));
      // hood strings with black aglets, bouncing on the chest
      kit.swing(a.torso, always, 0, 0.8, -0.23, { amp: 0.2, mult: 1, drag: -0.6, lift: 0.6, jolt: -2.5, lean: 0.4 },
        kit.mesh(kit.box(0.02, 0.22, 0.02), white, -0.07, -0.11, 0),
        kit.mesh(kit.box(0.02, 0.18, 0.02), white, 0.07, -0.09, 0),
        kit.mesh(kit.box(0.03, 0.05, 0.03), black, -0.07, -0.23, 0),
        kit.mesh(kit.box(0.03, 0.05, 0.03), black, 0.07, -0.19, 0));
      // small flag stuck in the back pocket, waving
      kit.swing(a.torso, noJet, 0.22, 0.1, 0.23, { amp: 0.35, mult: 2, drag: 0.8, axis: 'y', lean: -0.6, k: 60, damp: 0.2 },
        kit.mesh(kit.cyl(0.012, 0.012, 0.6, 5), white, 0, 0.3, 0),
        kit.mesh(kit.box(0.015, 0.09, 0.26), yellow, 0, 0.53, 0.13),
        kit.mesh(kit.box(0.016, 0.09, 0.26), black, 0, 0.44, 0.13));
      // face paint: yellow and black stripes on the cheeks
      for (const sx of [-1, 1]) {
        add(a.head, always, kit.mesh(kit.box(0.025, 0.08, 0.02), yellow, sx * 0.16, -0.06, -0.225, 0, sx * 0.55, 0));
        add(a.head, always, kit.mesh(kit.box(0.025, 0.08, 0.02), black, sx * 0.185, -0.06, -0.205, 0, sx * 0.65, 0));
      }
      // black blocks on the fan scarf (they ride along with the flapping tail)
      for (const z of [-0.2, 0.1]) add(a.scarfTail, always, kit.mesh(kit.box(0.145, 0.105, 0.14), black, 0, 0, z));
      return { always, noJet };
    },
  },

  // ---- Mascota Ursuleț: a plush bear costume with wiggling ears and a wagging tail ---------------
  mascota: {
    id: 'mascota',
    colors: { jacket: 0x9a6a3c, pants: 0x9a6a3c, boots: 0x5b3a1c, mitten: 0x5b3a1c, scarf: 0xd62828, trim: 0xe2c79c, sole: 0xe2c79c, hair: 0x5b3a1c },
    winter: ['scarf', 'scarfTail', 'eyes'],
    summer: ['eyes'],
    brows: false,
    build(kit, a) {
      const always = [];
      const noJet = [];
      const fur = kit.mat(0x9a6a3c);
      const dark = kit.mat(0x5b3a1c);
      const light = kit.mat(0xe2c79c);
      const ink = kit.mat(0x111111);
      // hood pushed back so the face stays visible, with a little bear face on top
      add(a.head, always, kit.mesh(kit.sph(0.315, 14, 9, Math.PI * 2, Math.PI * 0.62), fur, 0, 0.03, 0.04, 0.38, 0, 0));
      add(a.head, always, kit.mesh(kit.torus(0.27, 0.04, 5, 16), light, 0, 0.07, -0.08, 1.95, 0, 0));
      for (const sx of [-1, 1]) {
        add(a.head, always, kit.mesh(kit.sph(0.03, 5, 4), ink, sx * 0.09, 0.27, -0.2));
        // round ears that wiggle with every step
        kit.swing(a.head, always, sx * 0.2, 0.3, 0.06, { amp: 0.18, mult: 2, phase: sx, jolt: sx * 2.5, lean: sx * 0.3, axis: 'z', k: 140, damp: 0.25 },
          kit.mesh(kit.sph(0.105, 8, 6), fur, sx * 0.01, 0.02, 0),
          kit.mesh(kit.sph(0.055, 6, 5), light, sx * 0.01, 0.02, -0.07));
      }
      add(a.head, always, kit.mesh(kit.sph(0.085, 8, 6), light, 0, 0.2, -0.25));
      add(a.head, always, kit.mesh(kit.sph(0.035, 6, 5), ink, 0, 0.22, -0.325));
      // light belly with a stitched heart, fluffy collar
      add(a.torso, always, kit.mesh(kit.box(0.38, 0.46, 0.03), light, 0, 0.38, -0.225));
      add(a.torso, always, kit.mesh(kit.box(0.07, 0.07, 0.02), dark, -0.025, 0.47, -0.243, 0, 0, Math.PI / 4), kit.mesh(kit.box(0.07, 0.07, 0.02), dark, 0.025, 0.47, -0.243, 0, 0, Math.PI / 4));
      add(a.torso, always, kit.mesh(kit.cone(0.05, 0.06, 4), dark, 0, 0.43, -0.243, Math.PI, 0, Math.PI / 4));
      add(a.torso, always, ell(kit, kit.sph(0.5, 10, 6), light, 0, 0.8, 0, 0.62, 0.14, 0.46));
      // paw pads on the mittens
      for (const arm of [a.armL, a.armR]) add(arm, always, ell(kit, kit.sph(0.5, 8, 6), light, 0, -0.64, -0.1, 0.13, 0.12, 0.06), kit.mesh(kit.box(0.24, 0.08, 0.26), light, 0, -0.53, 0));
      // hood strings with little pompoms
      kit.swing(a.head, always, 0, -0.2, -0.17, { amp: 0.2, drag: -0.4, lift: 0.5, jolt: -2, lean: 0.4 },
        kit.mesh(kit.box(0.015, 0.16, 0.015), kit.mat(0xd62828), -0.09, -0.08, 0),
        kit.mesh(kit.box(0.015, 0.13, 0.015), kit.mat(0xd62828), 0.09, -0.07, 0),
        kit.mesh(kit.sph(0.035, 6, 5), light, -0.09, -0.17, 0),
        kit.mesh(kit.sph(0.035, 6, 5), light, 0.09, -0.14, 0));
      // round tail that wags
      kit.swing(a.torso, noJet, 0, 0.12, 0.22, { amp: 0.45, mult: 1, axis: 'y', jolt: 2, k: 120, damp: 0.25 },
        kit.mesh(kit.sph(0.11, 8, 6), dark, 0, 0, 0.06));
      return { always, noJet };
    },
  },
});

export const BOY_SKIN_IDS = Object.freeze(Object.keys(BOY_SKINS));
