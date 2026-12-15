import { rewardTable } from '../logic/battlepass.js';

/**
 * Wardrobe showcase helpers (v3.4): a small inline SVG portrait for every cosmetic item, the
 * "rarity" look of a card (derived from the shop price only: no new economy) and where an item
 * comes from (default / pass / shop, derived from the pass reward table).
 *
 * Everything is built with createElementNS + setAttribute / textContent (never innerHTML), and the
 * drawings are original (simple chibi busts of OUR skins, not copies of any other game's art).
 */

const NS = 'http://www.w3.org/2000/svg';

/** [tag, attrs, text?] list -> <svg viewBox="0 0 64 64"> */
function svg(parts) {
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('viewBox', '0 0 64 64');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('class', 'ward-svg');
  for (const [tag, attrs, text] of parts) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    root.appendChild(el);
  }
  return root;
}

const SKIN = '#f4c7a1';
const OUT = { stroke: '#10213f', 'stroke-width': 1.6, 'stroke-linejoin': 'round' };

/** Chest and shoulders of the boy (everything is drawn over it). */
const torso = (fill) => ['path', { d: 'M9 64 C9 47 19 41 32 41 C45 41 55 47 55 64 Z', fill, ...OUT }];
const face = (y = 29) => [
  ['circle', { cx: 32, cy: y, r: 11.5, fill: SKIN, ...OUT }],
  ['circle', { cx: 27.6, cy: y + 1, r: 1.7, fill: '#10213f' }],
  ['circle', { cx: 36.4, cy: y + 1, r: 1.7, fill: '#10213f' }],
  ['circle', { cx: 24.6, cy: y + 4.6, r: 2, fill: '#ff8f8f', opacity: 0.55 }],
  ['circle', { cx: 39.4, cy: y + 4.6, r: 2, fill: '#ff8f8f', opacity: 0.55 }],
  ['path', { d: `M29 ${y + 5} Q32 ${y + 8} 35 ${y + 5}`, fill: 'none', stroke: '#10213f', 'stroke-width': 1.5, 'stroke-linecap': 'round' }],
];
const scarf = (fill, tail = true) => [
  ['rect', { x: 20, y: 38, width: 24, height: 7, rx: 3.5, fill, ...OUT }],
  ...(tail ? [['path', { d: 'M38 43 L41 55 L35 55 L34 43 Z', fill, ...OUT }]] : []),
];
const beanie = (fill, band, pom = '#ffffff') => [
  ['path', { d: 'M19.5 27 C19.5 11 44.5 11 44.5 27 Z', fill, ...OUT }],
  ['rect', { x: 18.5, y: 23, width: 27, height: 6, rx: 3, fill: band, ...OUT }],
  ['circle', { cx: 32, cy: 12.5, r: 3.6, fill: pom, ...OUT }],
];
const goggles = (lens) => [
  ['rect', { x: 19.5, y: 19.5, width: 25, height: 7.5, rx: 3.7, fill: lens, ...OUT }],
  ['path', { d: 'M23 21.5 L28 21.5', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.8 }],
];

const BOY = {
  clasic: () => [torso('#d6332b'), ['rect', { x: 30.6, y: 45, width: 2.8, height: 19, fill: '#9c1f19' }], ...face(), ...beanie('#1e88e5', '#1565c0'), ...goggles('#49d0ff'), ...scarf('#ffc928')],
  schior: () => [
    torso('#1f5fd1'),
    ['path', { d: 'M14 52 L32 58 L50 52', fill: 'none', stroke: '#ffffff', 'stroke-width': 3 }],
    ['rect', { x: 24, y: 46, width: 16, height: 13, rx: 2, fill: '#ffffff', ...OUT }],
    ['text', { x: 32, y: 57, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 900, 'font-family': 'Arial Black, Arial, sans-serif', fill: '#d6332b' }, '7'],
    ...face(30),
    ['path', { d: 'M18.5 29 C18.5 9 45.5 9 45.5 29 L43 29 C43 22 21 22 21 29 Z', fill: '#eef3fa', ...OUT }],
    ['path', { d: 'M32 10 L32 22', stroke: '#d6332b', 'stroke-width': 3 }],
    ...goggles('#ffb347'),
  ],
  salvamont: () => [
    torso('#e3342f'),
    ['path', { d: 'M17 46 L22 64 M47 46 L42 64', stroke: '#2b2b2b', 'stroke-width': 3 }],
    ['rect', { x: 29, y: 46, width: 6, height: 15, fill: '#ffffff' }],
    ['rect', { x: 24.5, y: 50.5, width: 15, height: 6, fill: '#ffffff' }],
    ...face(),
    ['path', { d: 'M19.5 27 C19.5 12 44.5 12 44.5 27 Z', fill: '#e3342f', ...OUT }],
    ['rect', { x: 19, y: 22.5, width: 26, height: 4, rx: 2, fill: '#2b2b2b' }],
    ['circle', { cx: 32, cy: 22, r: 4.4, fill: '#fff6a8', ...OUT }],
    ['circle', { cx: 32, cy: 22, r: 2, fill: '#ffd200' }],
  ],
  junii: () => [
    torso('#f4f1e8'),
    ['path', { d: 'M26 42 L32 52 L38 42', fill: 'none', stroke: '#c62828', 'stroke-width': 2.4 }],
    ['circle', { cx: 22, cy: 51, r: 1.6, fill: '#1b1b1b' }],
    ['circle', { cx: 42, cy: 51, r: 1.6, fill: '#1b1b1b' }],
    ['rect', { x: 12, y: 58, width: 40, height: 2.6, fill: '#1e5fd1' }],
    ['rect', { x: 12, y: 60.6, width: 40, height: 2.6, fill: '#ffd200' }],
    ['rect', { x: 12, y: 63.2, width: 40, height: 2.6, fill: '#d6332b' }],
    ...face(),
    ['path', { d: 'M20 23 L23 4 L41 4 L44 23 Z', fill: '#1b1b1b', ...OUT }],
    ['rect', { x: 19, y: 20.5, width: 26, height: 4, rx: 2, fill: '#3a3a3a', ...OUT }],
    ['path', { d: 'M40 8 Q46 4 45 12', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6 }],
  ],
  stegar: () => [
    torso('#ffd200'),
    ['rect', { x: 21, y: 43, width: 5, height: 21, fill: '#1b1b1b' }],
    ['rect', { x: 38, y: 43, width: 5, height: 21, fill: '#1b1b1b' }],
    ...face(),
    ['path', { d: 'M20 26 C20 13 44 13 44 26 Z', fill: '#1b1b1b', ...OUT }],
    ['path', { d: 'M18 26 L47 26 L45 30 L19 29 Z', fill: '#ffd200', ...OUT }],
    ['rect', { x: 20, y: 38, width: 24, height: 7, rx: 3.5, fill: '#ffd200', ...OUT }],
    ['rect', { x: 26, y: 38, width: 4, height: 7, fill: '#1b1b1b' }],
    ['rect', { x: 34, y: 38, width: 4, height: 7, fill: '#1b1b1b' }],
  ],
  mascota: () => [
    torso('#8a5a32'),
    ['ellipse', { cx: 32, cy: 56, rx: 9, ry: 8, fill: '#d9b28a' }],
    ['circle', { cx: 19, cy: 15, r: 5.4, fill: '#8a5a32', ...OUT }],
    ['circle', { cx: 45, cy: 15, r: 5.4, fill: '#8a5a32', ...OUT }],
    ['circle', { cx: 19, cy: 15, r: 2.6, fill: '#d9b28a' }],
    ['circle', { cx: 45, cy: 15, r: 2.6, fill: '#d9b28a' }],
    ['circle', { cx: 32, cy: 28, r: 16, fill: '#8a5a32', ...OUT }],
    ...face(30).map(([t, a]) => (t === 'circle' && a.r === 11.5 ? [t, { ...a, r: 10 }] : [t, a])),
  ],
};

const bearHead = (fur, muzzle, inner) => [
  ['circle', { cx: 16, cy: 18, r: 7, fill: fur, ...OUT }],
  ['circle', { cx: 48, cy: 18, r: 7, fill: fur, ...OUT }],
  ['circle', { cx: 16, cy: 18, r: 3.4, fill: inner }],
  ['circle', { cx: 48, cy: 18, r: 3.4, fill: inner }],
  ['circle', { cx: 32, cy: 35, r: 20, fill: fur, ...OUT }],
  ['ellipse', { cx: 32, cy: 43, rx: 10, ry: 8, fill: muzzle, ...OUT }],
  ['ellipse', { cx: 32, cy: 39.5, rx: 3.8, ry: 2.8, fill: '#10213f' }],
  ['path', { d: 'M28.5 46 Q32 49 35.5 46', fill: 'none', stroke: '#10213f', 'stroke-width': 1.6, 'stroke-linecap': 'round' }],
  ['circle', { cx: 24.5, cy: 31.5, r: 2.2, fill: '#10213f' }],
  ['circle', { cx: 39.5, cy: 31.5, r: 2.2, fill: '#10213f' }],
  ['circle', { cx: 25.2, cy: 30.8, r: 0.7, fill: '#ffffff' }],
  ['circle', { cx: 40.2, cy: 30.8, r: 0.7, fill: '#ffffff' }],
];

const BEAR = {
  brun: () => bearHead('#7a4a26', '#c89a6a', '#4e2c14'),
  racadau: () => [
    ...bearHead('#6e4322', '#c39566', '#46270f'),
    ['ellipse', { cx: 32, cy: 17, rx: 17, ry: 5, fill: '#9aa5b1', ...OUT }],
    ['path', { d: 'M27 13 Q32 7 37 13', fill: 'none', stroke: '#10213f', 'stroke-width': 2.4 }],
    ['path', { d: 'M15 58 L32 52 L49 58 L45 64 L19 64 Z', fill: '#d6332b', ...OUT }],
    ['circle', { cx: 26, cy: 59, r: 1.3, fill: '#ffffff' }],
    ['circle', { cx: 38, cy: 59, r: 1.3, fill: '#ffffff' }],
  ],
  craciun: () => [
    ...bearHead('#f3f1ea', '#e6d9c4', '#d9c8b0'),
    ['path', { d: 'M15 20 C20 4 42 2 50 14 L56 24 L46 19 C40 16 24 16 15 20 Z', fill: '#d6332b', ...OUT }],
    ['rect', { x: 13, y: 17, width: 36, height: 6, rx: 3, fill: '#ffffff', ...OUT }],
    ['circle', { cx: 56, cy: 25, r: 3.6, fill: '#ffffff', ...OUT }],
    ['path', { d: 'M14 58 Q32 50 50 58 L48 63 Q32 56 16 63 Z', fill: '#2e9d4b', ...OUT }],
  ],
};

const NONE = () => [
  ['circle', { cx: 32, cy: 32, r: 17, fill: 'none', stroke: 'rgba(255,255,255,0.75)', 'stroke-width': 4 }],
  ['path', { d: 'M20 44 L44 20', stroke: 'rgba(255,255,255,0.75)', 'stroke-width': 4, 'stroke-linecap': 'round' }],
];
const star4 = (x, y, r, fill) => ['path', { d: `M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`, fill }];
const flake = (x, y, r, stroke) => {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    out.push(['path', { d: `M${x - dx} ${y - dy} L${x + dx} ${y + dy}`, stroke, 'stroke-width': 3, 'stroke-linecap': 'round' }]);
  }
  out.push(['circle', { cx: x, cy: y, r: r * 0.28, fill: stroke }]);
  return out;
};
const leaf = (x, y, rot, fill) => [
  ['path', { d: 'M0 -14 C10 -6 10 8 0 14 C-10 8 -10 -6 0 -14 Z', fill, ...OUT, transform: `translate(${x} ${y}) rotate(${rot})` }],
  ['path', { d: 'M0 -11 L0 13', stroke: '#6b3510', 'stroke-width': 1.4, transform: `translate(${x} ${y}) rotate(${rot})` }],
];

const TRAIL = {
  none: NONE,
  fulgi: () => [['path', { d: 'M6 52 Q24 40 38 30', fill: 'none', stroke: 'rgba(191,232,255,0.55)', 'stroke-width': 5, 'stroke-linecap': 'round' }], ...flake(41, 25, 13, '#dff4ff'), ...flake(17, 47, 7, '#9fd8ff'), ...flake(53, 49, 5, '#9fd8ff')],
  scantei: () => [
    ['path', { d: 'M6 54 Q22 46 34 32', fill: 'none', stroke: 'rgba(255,210,80,0.5)', 'stroke-width': 5, 'stroke-linecap': 'round' }],
    star4(38, 26, 16, '#ffe27a'),
    star4(38, 26, 7, '#ffffff'),
    star4(15, 47, 7, '#ffc928'),
    star4(53, 50, 5, '#fff2a8'),
    star4(22, 16, 4, '#fff2a8'),
  ],
  frunze: () => [...leaf(40, 26, 35, '#e3892b'), ...leaf(22, 44, -40, '#c4511f'), ['circle', { cx: 52, cy: 50, r: 3, fill: '#e3a93a' }]],
  tricolor: () => [
    ['path', { d: 'M6 30 Q30 14 58 22', fill: 'none', stroke: '#1e5fd1', 'stroke-width': 7, 'stroke-linecap': 'round' }],
    ['path', { d: 'M6 40 Q30 24 58 32', fill: 'none', stroke: '#ffd200', 'stroke-width': 7, 'stroke-linecap': 'round' }],
    ['path', { d: 'M6 50 Q30 34 58 42', fill: 'none', stroke: '#d6332b', 'stroke-width': 7, 'stroke-linecap': 'round' }],
  ],
};

/** The portrait of an item: an <svg> (skins, trails) or a big emoji glyph. */
export function itemIcon(kind, item) {
  if (kind === 'emoji') {
    if (!item.glyph) return svg(NONE());
    const s = document.createElement('span');
    s.className = 'ward-glyph';
    s.textContent = item.glyph;
    return s;
  }
  const draw = (kind === 'boy' ? BOY : kind === 'bear' ? BEAR : TRAIL)[item.id];
  return svg(draw ? draw() : NONE());
}

// ---- rarity (look only) and source --------------------------------------------------------------

export const TIERS = Object.freeze({
  base: 'Standard',
  common: 'Comun',
  rare: 'Rar',
  epic: 'Epic',
  legend: 'Legendar',
});

/** Rarity of an item from its shop price (crowns counted as 50 coins, like `duplicateValue`). */
export function itemTier(item) {
  const p = item?.price;
  if (!p) return 'base';
  const v = (p.coins || 0) + (p.crowns || 0) * 50;
  if (v <= 800) return 'common';
  if (v <= 1600) return 'rare';
  if (v <= 2500) return 'epic';
  return 'legend';
}

let passItems = null;
/** "kind/id" of every item the battle pass gives (the table is the same every season). */
function passSet() {
  if (!passItems) {
    passItems = new Set();
    for (const row of rewardTable()) for (const r of [row.free, row.premium]) if (r.item) passItems.add(`${r.item.kind}/${r.item.id}`);
  }
  return passItems;
}

/** Where an item comes from: "Implicit", "Pass · sezonul N" (also sold in the shop, like every pass item) or "Magazin". */
export function itemSource(kind, item, season) {
  if (!item?.price) return 'Implicit';
  if (passSet().has(`${kind}/${item.id}`)) return `Pass · sezonul ${season + 1}`;
  return 'Magazin';
}
