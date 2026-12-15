import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../materials.js';
import { glossPatch } from '../gfx/patches.js';
import { Scenery, TRACK_HALF, canvasTexture, lambertVC, merged, part, rand } from './common.js';

/**
 * Level 4, AFI Brașov: inside the shopping mall. A long gallery with a glossy cream floor and three
 * levels of shops (stores that really are in AFI Brașov). Each shop front: a backlit fascia sign
 * (plain font, no logos), charcoal metal frames with a glass double door, glass with soft
 * reflections and a lit recess behind it (back wall drawn for its kind of shop by `THEMES`, shelved
 * side walls, ceiling light panels, floor), plus 3D mannequins or display tables near the glass.
 * Upper floors: white slabs with warm wood soffits and a warm LED line, glass balustrades on steel
 * posts. Pitched skylight on white steel trusses, hanging banners and kiosk lightboxes with generic
 * drawn pictures (no brands), planters, benches, kiosk islands and a few shoppers outside the lanes.
 * Indoor lighting: warm and even, no sky.
 */
const FOG = 0xf0e8dc;
const LEVEL_H = 5.6;
const SHOP_W = 12;
const CEIL = LEVEL_H * 3 + 0.8;

const SANS = 'Arial, Helvetica, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

// Tenants of AFI Brașov (from the mall's store directory, afibrasov.ro). `theme` picks what is drawn
// in the shop window; bg/sign/glow are the sign band, the letters and the light inside.
const SHOPS = [
  { name: 'ZARA', theme: 'fashion', bg: '#111111', sign: '#ffffff', glow: '#fff4e6', font: SERIF },
  { name: 'DEICHMANN', theme: 'shoes', bg: '#d7262e', sign: '#ffffff', glow: '#fff1ea' },
  { name: 'SEPHORA', theme: 'beauty', bg: '#0b0b0b', sign: '#ffffff', glow: '#fff0f3' },
  { name: 'JD SPORTS', theme: 'sport', bg: '#101010', sign: '#ffd200', glow: '#eef3ff' },
  { name: 'ALTEX', theme: 'tech', bg: '#e30613', sign: '#ffffff', glow: '#e9f4ff' },
  { name: 'NORIEL', theme: 'toys', bg: '#f7c600', sign: '#d4145a', glow: '#fff9e0' },
  { name: 'STARBUCKS', theme: 'coffee', bg: '#00704a', sign: '#ffffff', glow: '#ffe9c7' },
  { name: 'TEILOR', theme: 'jewelry', bg: '#1e2b3a', sign: '#e8c76a', glow: '#fff6dc', font: SERIF },
  { name: 'MANGO', theme: 'fashion', bg: '#2a2a2a', sign: '#f2e8da', glow: '#fff1df', font: SERIF },
  { name: 'SKECHERS', theme: 'shoes', bg: '#1f3b8f', sign: '#ffffff', glow: '#eef4ff' },
  { name: 'YVES ROCHER', theme: 'beauty', bg: '#2e6b34', sign: '#ffffff', glow: '#f2fbe9' },
  { name: 'INTERSPORT', theme: 'sport', bg: '#003a8c', sign: '#ffffff', glow: '#eaf2ff' },
  { name: 'ZARA HOME', theme: 'home', bg: '#3b3a36', sign: '#f4efe6', glow: '#fff3e2', font: SERIF },
  { name: 'INTIMISSIMI', theme: 'lingerie', bg: '#f3d9df', sign: '#7a2a3d', glow: '#fff3f6', font: SERIF },
  { name: 'BERSHKA', theme: 'fashion', bg: '#ffffff', sign: '#111111', glow: '#f1f1f1' },
  { name: 'CARREFOUR', theme: 'market', bg: '#0e4ea3', sign: '#ffffff', glow: '#eef6ff' },
  { name: 'LEVI’S', theme: 'denim', bg: '#c8102e', sign: '#ffffff', glow: '#eef2f8' },
  { name: 'NIKE', theme: 'sport', bg: '#f26b21', sign: '#ffffff', glow: '#fff3ea' },
  { name: 'ECCO', theme: 'shoes', bg: '#4a3a2c', sign: '#f3e6d3', glow: '#fff4e6' },
  { name: 'MAC', theme: 'beauty', bg: '#1a1a1a', sign: '#ffffff', glow: '#fbeef0' },
  { name: 'CALZEDONIA', theme: 'lingerie', bg: '#fdfdfd', sign: '#1f2a44', glow: '#fff4f6' },
  { name: 'THE NORTH FACE', theme: 'outdoor', bg: '#1b1b1b', sign: '#ffffff', glow: '#eef4f1' },
  { name: 'TOMMY HILFIGER', theme: 'fashion', bg: '#0c2340', sign: '#ffffff', glow: '#f2f5fb' },
  { name: 'VODAFONE', theme: 'tech', bg: '#e60000', sign: '#ffffff', glow: '#fff2f2' },
];

/** Little helpers for the window drawings (all in canvas pixels). */
const PALETTE = ['#c0392b', '#2c3e50', '#16a085', '#8e44ad', '#f39c12', '#7f8c8d', '#e9c46a', '#264653', '#e76f51', '#f4f1ea'];
const pick = (r, list = PALETTE) => list[(r() * list.length) | 0];

function rrect(g, x, y, w, h, rad) {
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
  g.fill();
}

function shelves(g, x0, x1, ys, color = 'rgba(90,70,55,0.55)') {
  g.fillStyle = color;
  for (const y of ys) g.fillRect(x0, y, x1 - x0, 4);
}

function tshirt(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + w * 0.3, y);
  g.lineTo(x + w * 0.7, y);
  g.lineTo(x + w, y + h * 0.22);
  g.lineTo(x + w * 0.86, y + h * 0.38);
  g.lineTo(x + w * 0.78, y + h * 0.3);
  g.lineTo(x + w * 0.78, y + h);
  g.lineTo(x + w * 0.22, y + h);
  g.lineTo(x + w * 0.22, y + h * 0.3);
  g.lineTo(x + w * 0.14, y + h * 0.38);
  g.lineTo(x, y + h * 0.22);
  g.closePath();
  g.fill();
}

function dress(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x + w * 0.35, y);
  g.lineTo(x + w * 0.65, y);
  g.lineTo(x + w * 0.7, y + h * 0.35);
  g.lineTo(x + w, y + h);
  g.lineTo(x, y + h);
  g.lineTo(x + w * 0.3, y + h * 0.35);
  g.closePath();
  g.fill();
}

function shoe(g, x, y, w, color, sole = '#f4f4f4') {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w * 0.45, y);
  g.quadraticCurveTo(x + w * 0.6, y + w * 0.22, x + w, y + w * 0.3);
  g.lineTo(x + w, y + w * 0.45);
  g.lineTo(x, y + w * 0.45);
  g.closePath();
  g.fill();
  g.fillStyle = sole;
  g.fillRect(x, y + w * 0.4, w, w * 0.08);
}

function mannequin(g, x, y, h, outfit) {
  g.fillStyle = '#f2ece4';
  g.beginPath();
  g.arc(x, y + h * 0.08, h * 0.07, 0, Math.PI * 2);
  g.fill();
  dress(g, x - h * 0.18, y + h * 0.16, h * 0.36, h * 0.62, outfit);
  g.fillStyle = '#8a8a8a';
  g.fillRect(x - 2, y + h * 0.78, 4, h * 0.2);
  g.fillRect(x - h * 0.1, y + h * 0.97, h * 0.2, 3);
}

/** What is drawn inside the window for each kind of shop (area x0..x1, top..bottom). */
const THEMES = {
  fashion(g, r, x0, x1, top, bot) {
    // a clothes rail with hangers + two mannequins near the entrance
    g.fillStyle = 'rgba(60,60,60,0.8)';
    g.fillRect(x0 + 10, top + 30, x1 - x0 - 20, 3);
    for (let x = x0 + 18; x < x1 - 40; x += 30) {
      if (Math.abs(x - (x0 + x1) / 2) < 70) continue;
      g.fillStyle = 'rgba(60,60,60,0.7)';
      g.fillRect(x + 11, top + 26, 2, 8);
      (r() < 0.5 ? tshirt : dress)(g, x, top + 34, 24, 52 + r() * 18, pick(r));
    }
    mannequin(g, (x0 + x1) / 2 - 34, top + 22, bot - top - 26, pick(r));
    mannequin(g, (x0 + x1) / 2 + 34, top + 22, bot - top - 26, pick(r));
  },
  denim(g, r, x0, x1, top, bot) {
    const blues = ['#1f3a68', '#2c5288', '#3e6aa8', '#5b84bf', '#18304f'];
    shelves(g, x0 + 8, x1 - 8, [top + 52, top + 100, top + 148]);
    for (const y of [top + 52, top + 100, top + 148]) {
      for (let x = x0 + 14; x < x1 - 30; x += 22) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        g.fillStyle = pick(r, blues);
        rrect(g, x, y - 14, 18, 14, 2); // folded jeans
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(x + 2, y - 9, 14, 1);
      }
    }
    mannequin(g, (x0 + x1) / 2, top + 22, bot - top - 26, '#2c5288');
  },
  shoes(g, r, x0, x1, top, bot) {
    const ys = [top + 44, top + 82, top + 120, top + 158];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.85)');
    for (const y of ys) {
      for (let x = x0 + 14; x < x1 - 36; x += 34) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        shoe(g, x, y - 13, 28, pick(r, ['#1a1a1a', '#7b4a2b', '#c0392b', '#f4f4f4', '#2c3e50', '#d4a373', '#e76f51']));
      }
    }
    // a bench and a mirror in the middle
    g.fillStyle = '#b07a4c';
    g.fillRect((x0 + x1) / 2 - 40, bot - 26, 80, 10);
    g.fillStyle = 'rgba(200,230,240,0.8)';
    g.fillRect((x0 + x1) / 2 - 14, top + 20, 28, 90);
  },
  sport(g, r, x0, x1, top, bot) {
    // sneaker wall on the left, jerseys on the right, balls on the floor
    const ys = [top + 44, top + 80, top + 116, top + 152];
    shelves(g, x0 + 8, (x0 + x1) / 2 - 50, ys, 'rgba(255,255,255,0.9)');
    for (const y of ys) for (let x = x0 + 14; x < (x0 + x1) / 2 - 80; x += 32) shoe(g, x, y - 12, 26, pick(r, ['#ffffff', '#111111', '#e63946', '#2a9d8f', '#ffd166', '#4361ee']));
    for (let x = (x0 + x1) / 2 + 56; x < x1 - 30; x += 34) {
      tshirt(g, x, top + 36, 30, 60, pick(r, ['#e63946', '#1d3557', '#ffd166', '#2a9d8f', '#111111', '#ffffff']));
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.font = `900 16px ${SANS}`;
      g.textAlign = 'center';
      g.fillText(String(((r() * 30) | 0) + 1), x + 15, top + 72);
    }
    for (let i = 0; i < 4; i++) {
      const bx = (x0 + x1) / 2 + 60 + i * 44;
      g.fillStyle = i % 2 ? '#f77f00' : '#ffffff';
      g.beginPath();
      g.arc(bx, bot - 18, 14, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(bx, bot - 18, 14, 0, Math.PI * 2);
      g.moveTo(bx - 14, bot - 18);
      g.lineTo(bx + 14, bot - 18);
      g.stroke();
    }
  },
  outdoor(g, r, x0, x1, top, bot) {
    // puffer jackets, backpacks, a tent
    for (let x = x0 + 16; x < (x0 + x1) / 2 - 60; x += 36) {
      const c = pick(r, ['#e63946', '#f4a261', '#264653', '#1b1b1b', '#2a9d8f', '#ffd166']);
      tshirt(g, x, top + 34, 32, 74, c);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let k = 1; k < 5; k++) g.fillRect(x + 8, top + 34 + k * 14, 16, 2); // quilting
    }
    g.fillStyle = '#e9a23b';
    g.beginPath();
    g.moveTo((x0 + x1) / 2 + 50, bot - 6);
    g.lineTo((x0 + x1) / 2 + 120, top + 70);
    g.lineTo((x0 + x1) / 2 + 190, bot - 6);
    g.closePath();
    g.fill();
    g.fillStyle = '#3d2b1f';
    g.beginPath();
    g.moveTo((x0 + x1) / 2 + 105, bot - 6);
    g.lineTo((x0 + x1) / 2 + 120, top + 120);
    g.lineTo((x0 + x1) / 2 + 135, bot - 6);
    g.fill();
    for (let i = 0; i < 2; i++) {
      g.fillStyle = pick(r, ['#2a9d8f', '#e63946', '#264653']);
      rrect(g, x1 - 60 + i * 26, bot - 60, 22, 50, 6);
    }
  },
  beauty(g, r, x0, x1, top, bot) {
    // glossy shelves full of bottles and lipsticks, a makeup counter in the middle
    const ys = [top + 50, top + 92, top + 134];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.95)');
    for (const y of ys) {
      for (let x = x0 + 14; x < x1 - 20; x += 14) {
        if (Math.abs(x - (x0 + x1) / 2) < 56) continue;
        const h = 14 + r() * 18;
        g.fillStyle = pick(r, ['#f4a6b8', '#d63384', '#1a1a1a', '#f1c6a8', '#b5179e', '#ffd6a5', '#ffffff', '#c9184a']);
        rrect(g, x, y - h, 9, h, 2);
        g.fillStyle = r() < 0.5 ? '#d4af37' : '#222222';
        g.fillRect(x + 2, y - h - 5, 5, 5);
      }
    }
    g.fillStyle = '#ffffff';
    g.fillRect((x0 + x1) / 2 - 46, bot - 40, 92, 34);
    g.fillStyle = '#111111';
    g.fillRect((x0 + x1) / 2 - 46, bot - 40, 92, 5);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc((x0 + x1) / 2, top + 60, 26, 0, Math.PI * 2); // round mirror with bulbs
    g.fill();
    g.fillStyle = '#ffe9a8';
    for (let k = 0; k < 10; k++) {
      g.beginPath();
      g.arc((x0 + x1) / 2 + Math.cos((k / 10) * Math.PI * 2) * 32, top + 60 + Math.sin((k / 10) * Math.PI * 2) * 32, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  },
  jewelry(g, r, x0, x1, top, bot) {
    // dark velvet displays with gold rings, necklaces and sparkles
    g.fillStyle = 'rgba(25,35,50,0.85)';
    g.fillRect(x0 + 10, top + 10, x1 - x0 - 20, bot - top - 20);
    for (let i = 0; i < 6; i++) {
      const cx = x0 + 40 + i * ((x1 - x0 - 80) / 5);
      if (Math.abs(cx - (x0 + x1) / 2) < 40) continue;
      g.fillStyle = '#f5f0e6';
      g.beginPath(); // neck bust
      g.moveTo(cx - 22, bot - 30);
      g.lineTo(cx - 10, top + 60);
      g.lineTo(cx + 10, top + 60);
      g.lineTo(cx + 22, bot - 30);
      g.fill();
      g.strokeStyle = '#e8c76a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, top + 64, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      g.fillStyle = pick(r, ['#e63946', '#4cc9f0', '#80ed99', '#ffffff']);
      g.beginPath();
      g.arc(cx, top + 81, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    // glass counter with rings
    g.fillStyle = 'rgba(220,240,255,0.5)';
    g.fillRect(x0 + 14, bot - 34, x1 - x0 - 28, 28);
    g.strokeStyle = '#e8c76a';
    g.lineWidth = 2;
    for (let x = x0 + 24; x < x1 - 20; x += 20) {
      g.beginPath();
      g.arc(x, bot - 20, 5, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 18; i++) {
      const sx = x0 + r() * (x1 - x0);
      const sy = top + r() * (bot - top);
      g.fillRect(sx - 4, sy, 9, 1.5); // sparkles
      g.fillRect(sx, sy - 4, 1.5, 9);
    }
  },
  lingerie(g, r, x0, x1, top, bot) {
    g.fillStyle = 'rgba(255,214,224,0.45)';
    g.fillRect(x0 + 10, top + 6, x1 - x0 - 20, bot - top - 12);
    for (let x = x0 + 20; x < x1 - 30; x += 34) {
      if (Math.abs(x - (x0 + x1) / 2) < 70) continue;
      const c = pick(r, ['#d63384', '#ffffff', '#1a1a1a', '#f4a6b8', '#7a2a3d', '#f1c6a8']);
      g.fillStyle = 'rgba(60,60,60,0.7)';
      g.fillRect(x + 12, top + 26, 2, 10);
      dress(g, x, top + 36, 26, 60, c); // nightdresses
      g.fillStyle = pick(r, ['#ffe0e9', '#f8f9fa', '#ffccd5', '#e7c6ff']);
      rrect(g, x + 3, top + 110, 20, 36, 4); // folded socks / tights
    }
    mannequin(g, (x0 + x1) / 2, top + 22, bot - top - 26, '#d63384');
  },
  tech(g, r, x0, x1, top, bot) {
    // a wall of TVs with bright pictures, phones on a counter
    for (let row = 0; row < 2; row++) {
      for (let x = x0 + 16; x < x1 - 70; x += 74) {
        if (Math.abs(x + 32 - (x0 + x1) / 2) < 60) continue;
        const y = top + 16 + row * 62;
        g.fillStyle = '#111111';
        g.fillRect(x, y, 66, 44);
        const gr = g.createLinearGradient(x, y, x + 66, y + 44);
        gr.addColorStop(0, pick(r, ['#4cc9f0', '#f72585', '#80ed99', '#ffd166', '#4361ee']));
        gr.addColorStop(1, pick(r, ['#3a0ca3', '#06d6a0', '#ef476f', '#118ab2']));
        g.fillStyle = gr;
        g.fillRect(x + 3, y + 3, 60, 38);
      }
    }
    g.fillStyle = '#ffffff';
    g.fillRect(x0 + 14, bot - 34, x1 - x0 - 28, 28);
    for (let x = x0 + 26; x < x1 - 26; x += 22) {
      if (Math.abs(x - (x0 + x1) / 2) < 50) continue;
      g.fillStyle = '#1a1a1a';
      rrect(g, x, bot - 52, 12, 22, 2);
      g.fillStyle = pick(r, ['#4cc9f0', '#80ed99', '#ffd166', '#f72585']);
      g.fillRect(x + 1.5, bot - 50, 9, 17);
    }
  },
  toys(g, r, x0, x1, top, bot) {
    const ys = [top + 60, top + 112, top + 164];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(255,255,255,0.9)');
    for (const y of ys) {
      for (let x = x0 + 16; x < x1 - 30; x += 30) {
        if (Math.abs(x - (x0 + x1) / 2) < 60) continue;
        const kind = (r() * 3) | 0;
        g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f72585', '#ff9f1c']);
        if (kind === 0) rrect(g, x, y - 34, 22, 34, 3); // toy box
        else if (kind === 1) {
          g.beginPath();
          g.arc(x + 11, y - 12, 12, 0, Math.PI * 2); // ball
          g.fill();
        } else {
          g.fillStyle = '#b07a4c'; // teddy bear
          g.beginPath();
          g.arc(x + 11, y - 12, 11, 0, Math.PI * 2);
          g.arc(x + 11, y - 30, 8, 0, Math.PI * 2);
          g.arc(x + 4, y - 37, 3.5, 0, Math.PI * 2);
          g.arc(x + 18, y - 37, 3.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // balloons over the entrance
    for (let i = 0; i < 5; i++) {
      const bx = (x0 + x1) / 2 - 40 + i * 20;
      g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f72585']);
      g.beginPath();
      g.ellipse(bx, top + 24 + (i % 2) * 8, 9, 11, 0, 0, Math.PI * 2);
      g.fill();
    }
  },
  coffee(g, r, x0, x1, top, bot) {
    // a menu board, a coffee counter with cups, round tables
    g.fillStyle = '#2b2b2b';
    g.fillRect(x0 + 20, top + 14, 150, 70);
    g.fillStyle = '#f4efe6';
    g.font = `700 13px ${SANS}`;
    g.textAlign = 'left';
    ['LATTE', 'CAPPUCCINO', 'FRAPPUCCINO', 'ESPRESSO'].forEach((t, i) => g.fillText(t, x0 + 30, top + 32 + i * 15));
    g.fillStyle = '#7a4b2a';
    g.fillRect(x0 + 14, bot - 46, 200, 40);
    for (let x = x0 + 22; x < x0 + 206; x += 18) {
      g.fillStyle = '#ffffff';
      g.fillRect(x, bot - 62, 11, 16);
      g.fillStyle = '#00704a';
      g.fillRect(x, bot - 56, 11, 4);
    }
    for (let i = 0; i < 3; i++) {
      const tx = (x0 + x1) / 2 + 70 + i * 52;
      g.fillStyle = '#3b2a1e';
      g.fillRect(tx - 2, bot - 40, 4, 34);
      g.beginPath();
      g.ellipse(tx, bot - 42, 18, 5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(tx - 8, bot - 54, 7, 10);
    }
  },
  home(g, r, x0, x1, top, bot) {
    // a sofa, lamps, vases and cushions
    g.fillStyle = '#c9b79c';
    rrect(g, x0 + 24, bot - 60, 150, 50, 8);
    g.fillStyle = '#b3a080';
    rrect(g, x0 + 24, bot - 84, 150, 30, 8);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = pick(r, ['#e9c46a', '#264653', '#e76f51', '#f4f1ea']);
      rrect(g, x0 + 36 + i * 46, bot - 76, 32, 26, 5);
    }
    for (const lx of [(x0 + x1) / 2 + 70, x1 - 50]) {
      g.fillStyle = '#3b3a36';
      g.fillRect(lx - 2, top + 60, 4, bot - top - 66);
      g.fillStyle = '#fff1cf';
      g.beginPath();
      g.moveTo(lx - 22, top + 62);
      g.lineTo(lx - 12, top + 30);
      g.lineTo(lx + 12, top + 30);
      g.lineTo(lx + 22, top + 62);
      g.fill();
    }
    shelves(g, (x0 + x1) / 2 + 100, x1 - 80, [top + 90, top + 130], 'rgba(120,100,80,0.8)');
    for (let x = (x0 + x1) / 2 + 106; x < x1 - 90; x += 18) {
      g.fillStyle = pick(r, ['#f4f1ea', '#d4a373', '#a3b18a', '#6c757d']);
      rrect(g, x, top + 70, 12, 20, 5);
      rrect(g, x, top + 112, 12, 18, 5);
    }
  },
  market(g, r, x0, x1, top, bot) {
    // supermarket aisles full of colorful products, a cart
    const ys = [top + 42, top + 78, top + 114, top + 150];
    shelves(g, x0 + 8, x1 - 8, ys, 'rgba(140,150,160,0.9)');
    for (const y of ys) {
      for (let x = x0 + 12; x < x1 - 14; x += 11) {
        if (Math.abs(x - (x0 + x1) / 2) < 52) continue;
        g.fillStyle = pick(r, ['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#f4a261', '#ffffff', '#8338ec']);
        const h = 16 + r() * 14;
        g.fillRect(x, y - h, 9, h);
      }
    }
    g.strokeStyle = '#555555';
    g.lineWidth = 3;
    const cx = (x0 + x1) / 2 - 22;
    g.strokeRect(cx, bot - 46, 44, 28);
    g.beginPath();
    g.arc(cx + 8, bot - 10, 5, 0, Math.PI * 2);
    g.arc(cx + 36, bot - 10, 5, 0, Math.PI * 2);
    g.stroke();
  },
};

function floorTexture(aniso) {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      const r = rand(31);
      for (let y = 0; y < h; y += 64) {
        for (let x = 0; x < w; x += 64) {
          g.fillStyle = ['#efe7da', '#ebe2d3', '#f3ece1', '#e6dccb'][(r() * 4) | 0];
          g.fillRect(x, y, 64, 64);
          // marble veins
          g.strokeStyle = 'rgba(160,140,120,0.18)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x + r() * 64, y);
          g.bezierCurveTo(x + r() * 64, y + 20, x + r() * 64, y + 44, x + r() * 64, y + 64);
          g.stroke();
          g.fillStyle = 'rgba(120,105,90,0.35)';
          g.fillRect(x, y, 64, 1);
          g.fillRect(x, y, 1, 64);
        }
      }
    },
    12,
    12,
    aniso,
  );
}

// ---------------------------------------------------------------------------------------------
// Shop fronts. Each shop is ONE textured model (one draw call per tenant, shared geometry):
// a backlit fascia sign and a recessed, lit interior (back wall with the theme drawing, side walls,
// a ceiling with light panels and a floor). The charcoal metal frames, the glass, the mannequins /
// display tables and the people are shared instanced models drawn on top.
// Texture layout (logical pixels, 1024 x 512): fascia rows 0..80, interior rows 88..424, and
// at the bottom three small tiles: side wall | recess ceiling | recess floor.
// ---------------------------------------------------------------------------------------------
const TEX_W = 1024;
const TEX_H = 512;
const REG = {
  fascia: [0, 0, 1024, 80],
  interior: [0, 88, 1024, 424],
  side: [0, 432, 336, 512],
  ceil: [344, 432, 680, 512],
  floor: [688, 432, 1024, 512],
};
const SHOP_D = 2.4; // depth of the lit recess behind the glass
const GLASS_TOP = 3.95;
const FASCIA = [4.0, 4.85];
const FRONT_W = SHOP_W - 0.5; // glass front between two pilasters
const FASHIONY = new Set(['fashion', 'denim', 'lingerie', 'outdoor', 'sport']);
const FLOORS = { coffee: '#8a5a3a', home: '#c9ab84', jewelry: '#2b3442', tech: '#e9ecef', market: '#dcdcd6', toys: '#f1e3b8' };

/** Shade a #rrggbb color toward black (k < 0) or white (k > 0). */
function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(k < 0 ? 0x000000 : 0xffffff), Math.abs(k));
  return `#${c.getHexString()}`;
}

function shopTexture(s, seed, q) {
  return canvasTexture(TEX_W * q, TEX_H * q, (g) => {
    g.scale(q, q);
    const r = rand(seed);
    // --- fascia: brand-colored brushed panel, thin metal edges, backlit letters (plain font) -------
    const fg = g.createLinearGradient(0, 0, 0, 80);
    fg.addColorStop(0, shade(s.bg, 0.12));
    fg.addColorStop(0.5, s.bg);
    fg.addColorStop(1, shade(s.bg, -0.18));
    g.fillStyle = fg;
    g.fillRect(0, 0, 1024, 88);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 4; y < 78; y += 3) g.fillRect(0, y + r() * 2, 1024, 1); // brushed metal
    g.fillStyle = '#a9aeb5';
    g.fillRect(0, 0, 1024, 3);
    g.fillRect(0, 77, 1024, 3);
    let size = 60;
    const font = () => `700 ${size}px ${s.font ?? SANS}`;
    g.font = font();
    while (g.measureText(s.name).width > 720 && size > 24) {
      size -= 2;
      g.font = font();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = s.sign;
    g.shadowBlur = 18; // halo of the backlit letters
    g.fillStyle = s.sign;
    g.fillText(s.name, 512, 42);
    g.shadowBlur = 0;
    g.fillText(s.name, 512, 42);
    g.textBaseline = 'alphabetic';

    // --- interior back wall ------------------------------------------------------------------
    const [, iy0, , iy1] = REG.interior;
    const ih = iy1 - iy0;
    const wall = g.createLinearGradient(0, iy0, 0, iy1);
    wall.addColorStop(0, shade(s.glow, -0.04));
    wall.addColorStop(0.75, shade(s.glow, -0.16));
    wall.addColorStop(0.76, shade(FLOORS[s.theme] ?? '#d8c3a5', -0.05));
    wall.addColorStop(1, shade(FLOORS[s.theme] ?? '#d8c3a5', -0.2));
    g.fillStyle = wall;
    g.fillRect(0, iy0, 1024, ih);
    g.fillStyle = 'rgba(120,90,60,0.06)'; // wall panels
    for (let x = 0; x < 1024; x += 128) g.fillRect(x, iy0, 3, ih * 0.75);
    // pools of light from the ceiling spots
    for (let x = 64; x < 1024; x += 128) {
      const sp = g.createRadialGradient(x, iy0 + 4, 4, x, iy0 + 60, 150);
      sp.addColorStop(0, 'rgba(255,250,235,0.85)');
      sp.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = sp;
      g.fillRect(x - 150, iy0, 300, ih);
    }
    // what this shop sells (the drawings work in a 512 x 168 box)
    g.save();
    g.translate(0, iy0 + 2);
    g.scale(2, 2);
    THEMES[s.theme](g, r, 10, 502, 0, 160);
    g.restore();
    // depth: darker ceiling edge and corners, a soft floor reflection
    let gr = g.createLinearGradient(0, iy0, 0, iy0 + 40);
    gr.addColorStop(0, 'rgba(40,30,20,0.35)');
    gr.addColorStop(1, 'rgba(40,30,20,0)');
    g.fillStyle = gr;
    g.fillRect(0, iy0, 1024, 40);
    for (const [x0, x1] of [[0, 60], [1024, 964]]) {
      gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, 'rgba(40,30,20,0.3)');
      gr.addColorStop(1, 'rgba(40,30,20,0)');
      g.fillStyle = gr;
      g.fillRect(Math.min(x0, x1), iy0, 60, ih);
    }
    g.fillStyle = s.bg; // gutter between regions (mipmaps)
    g.fillRect(0, 424, 1024, 8);

    // --- small tiles: side wall, ceiling with light panels, floor --------------------------------
    let [x0, y0, x1, y1] = REG.side;
    gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, s.glow);
    gr.addColorStop(1, shade(s.glow, -0.15));
    g.fillStyle = gr;
    g.fillRect(x0, y0, x1 - x0 + 4, y1 - y0);
    // wall shelving seen at an angle through the glass
    g.fillStyle = shade(s.glow, -0.35);
    for (let y = y0 + 16; y < y1 - 4; y += 16) g.fillRect(x0, y, x1 - x0, 2);
    for (let y = y0 + 16; y < y1 - 4; y += 16) {
      for (let x = x0 + 6; x < x1 - 40; x += 10 + r() * 8) {
        g.fillStyle = pick(r, ['#c0392b', '#2c3e50', '#e9c46a', '#264653', '#e76f51', '#f4f1ea', '#8e44ad', '#16a085']);
        g.fillRect(x, y - 9 - r() * 4, 6, 10);
      }
    }
    gr = g.createLinearGradient(x1, 0, x1 - 60, 0); // brighter toward the glass
    gr.addColorStop(0, 'rgba(255,250,240,0.7)');
    gr.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = gr;
    g.fillRect(x1 - 60, y0, 60, y1 - y0);
    [x0, y0, x1, y1] = REG.ceil;
    g.fillStyle = '#e7e2da';
    g.fillRect(x0 - 4, y0, x1 - x0 + 8, y1 - y0);
    g.fillStyle = '#fffdf6';
    for (let x = x0 + 14; x < x1 - 30; x += 56) g.fillRect(x, y0 + 22, 40, 36);
    [x0, y0, x1, y1] = REG.floor;
    const fl = FLOORS[s.theme] ?? '#d8c3a5';
    g.fillStyle = fl;
    g.fillRect(x0 - 4, y0, x1 - x0 + 4, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = x0; x < x1; x += 28) g.fillRect(x, y0, 2, y1 - y0); // planks / tiles
  });
}

/** A plane facing +z whose UVs cover `reg` of the shop texture. */
function regionPlane(w, h, reg, flip = false) {
  const p = new THREE.PlaneGeometry(w, h);
  const [x0, y0, x1, y1] = reg;
  const u0 = (x0 + 1) / TEX_W;
  const u1 = (x1 - 1) / TEX_W;
  const v0 = 1 - (y1 - 1) / TEX_H;
  const v1 = 1 - (y0 + 1) / TEX_H;
  const uv = p.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (flip ? 1 - uv.getX(i) : uv.getX(i)) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return p;
}

/** Shared shop model: local +x looks at the gallery, x = 0 is the glass, z along the gallery. */
function shopGeometry() {
  const H = FASCIA[0];
  const W = FRONT_W;
  const fascia = regionPlane(W, FASCIA[1] - FASCIA[0], REG.fascia).rotateY(Math.PI / 2).translate(0.13, (FASCIA[0] + FASCIA[1]) / 2, 0);
  const back = regionPlane(W, H, REG.interior).rotateY(Math.PI / 2).translate(-SHOP_D, H / 2, 0);
  const sideA = regionPlane(SHOP_D, H, REG.side).translate(-SHOP_D / 2, H / 2, -W / 2);
  const sideB = regionPlane(SHOP_D, H, REG.side, true).rotateY(Math.PI).translate(-SHOP_D / 2, H / 2, W / 2);
  const ceil = regionPlane(SHOP_D, W, REG.ceil).rotateX(Math.PI / 2).translate(-SHOP_D / 2, H, 0);
  const floor = regionPlane(SHOP_D, W, REG.floor).rotateX(-Math.PI / 2).translate(-SHOP_D / 2, 0.02, 0);
  return mergeGeometries([fascia, back, sideA, sideB, ceil, floor].map((p) => p.toNonIndexed()));
}

/** Charcoal frames, pilaster, door, bulkhead (one merged vertex-colored model per shop slot). */
function frameGeometry() {
  const CH = 0x2e3136;
  const ST = 0xaab0b8;
  const W = FRONT_W;
  const b = (w, h, d, c, x, y, z) => part(new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const p = [
    b(0.9, LEVEL_H, 0.5, 0xd8d2c8, -0.32, LEVEL_H / 2, SHOP_W / 2), // stone pilaster between two shops
    b(0.94, 0.1, 0.56, CH, -0.32, 0.05, SHOP_W / 2),
    b(0.1, FASCIA[1] - FASCIA[0] + 0.12, W + 0.1, CH, 0.06, (FASCIA[0] + FASCIA[1]) / 2, 0), // fascia surround
    b(0.32, LEVEL_H - FASCIA[1] - 0.06, W, 0xe9e3da, -0.08, (LEVEL_H + FASCIA[1] + 0.06) / 2, 0), // bulkhead
    b(0.14, 0.16, W, CH, 0.02, 0.08, 0), // kick rail
    b(0.14, 0.1, W, CH, 0.02, GLASS_TOP, 0), // transom
    b(0.14, 0.08, 2.6, CH, 0.02, 2.85, 0), // door head
    b(0.08, 2.85, 0.06, CH, 0.02, 1.42, 0), // the two glass doors meet here
  ];
  for (const z of [-W / 2, -3.4, -1.3, 1.3, 3.4, W / 2]) p.push(b(0.14, GLASS_TOP, Math.abs(z) > 5 ? 0.14 : 0.1, CH, 0.02, GLASS_TOP / 2, z));
  for (const z of [-0.2, 0.2]) p.push(b(0.05, 1.2, 0.05, ST, 0.12, 1.15, z)); // door handles
  for (const z of [-0.2, 0.2]) p.push(b(0.08, 0.04, 0.04, ST, 0.08, 1.15, z));
  return merged(p);
}

/** Two mannequins on white plinths, just behind the glass on each side of the door. */
function mannequinGeometry() {
  const SK = 0xefe9e1;
  const p = [];
  const outfits = [
    [0xc69c6d, 0x2b2d33],
    [0x1d1f24, 0x1d1f24],
  ];
  [-2.4, 2.4].forEach((z, i) => {
    const [top, bottom] = outfits[i];
    p.push(part(new THREE.BoxGeometry(0.9, 0.16, 0.9), 0xfafafa, -0.7, 0.08, z));
    p.push(part(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), 0x9a9a9a, -0.7, 0.36, z));
    p.push(part(new THREE.CylinderGeometry(0.09, 0.07, 0.75, 6), bottom, -0.7, 0.75 + 0.2, z - 0.1));
    p.push(part(new THREE.CylinderGeometry(0.09, 0.07, 0.75, 6), bottom, -0.7, 0.75 + 0.2, z + 0.1));
    p.push(part(new THREE.CylinderGeometry(0.2, 0.24, 0.72, 8), top, -0.7, 1.62, z)); // torso / coat
    if (i === 1) p.push(part(new THREE.ConeGeometry(0.42, 0.9, 10), top, -0.7, 1.12, z)); // dress skirt
    else p.push(part(new THREE.CylinderGeometry(0.24, 0.27, 0.55, 8), top, -0.7, 1.12, z)); // coat skirt
    p.push(part(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 6), SK, -0.7, 2.03, z));
    p.push(part(new THREE.SphereGeometry(0.13, 8, 6), SK, -0.7, 2.18, z));
    for (const a of [-1, 1]) p.push(part(new THREE.BoxGeometry(0.08, 0.62, 0.08).rotateX(a * 0.12), top, -0.7, 1.6, z + a * 0.27));
  });
  return merged(p);
}

/** Display tables / pedestals with products, for the shops that do not use mannequins. */
function displayGeometry() {
  const p = [];
  const r = rand(55);
  const cols = [0xe63946, 0xffd166, 0x118ab2, 0xf4a6b8, 0x2a9d8f, 0xffffff, 0x1a1a1a, 0xd4a373];
  for (const z of [-2.5, 2.5]) {
    p.push(part(new THREE.BoxGeometry(0.8, 0.9, 1.4), 0xfafafa, -0.8, 0.45, z));
    p.push(part(new THREE.BoxGeometry(0.84, 0.04, 1.44), 0xb48a5c, -0.8, 0.92, z));
    p.push(part(new THREE.BoxGeometry(0.6, 1.4, 0.6), 0xf2f2f2, -1.5, 0.7, z + (z < 0 ? -0.9 : 0.9)));
    for (let k = 0; k < 5; k++) {
      const h = 0.12 + r() * 0.2;
      p.push(part(new THREE.BoxGeometry(0.16, h, 0.16), cols[(r() * cols.length) | 0], -0.8 + (r() - 0.5) * 0.4, 0.94 + h / 2, z - 0.5 + k * 0.25));
    }
    for (let k = 0; k < 3; k++) {
      const h = 0.15 + r() * 0.15;
      p.push(part(new THREE.BoxGeometry(0.2, h, 0.2), cols[(r() * cols.length) | 0], -1.5, 1.4 + h / 2, z + (z < 0 ? -0.9 : 0.9) - 0.2 + k * 0.2));
    }
  }
  return merged(p);
}

/** Glass with soft diagonal reflections (unlit, transparent). */
function glassTexture() {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = 'rgba(225,240,250,0.10)';
    g.fillRect(0, 0, w, h);
    const r = rand(12);
    for (let i = 0; i < 4; i++) {
      const x = r() * w;
      const ww = 10 + r() * 30;
      g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.16})`;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + ww, 0);
      g.lineTo(x + ww - 60, h);
      g.lineTo(x - 60, h);
      g.fill();
    }
    const top = g.createLinearGradient(0, 0, 0, h);
    top.addColorStop(0, 'rgba(255,255,255,0.18)');
    top.addColorStop(0.3, 'rgba(255,255,255,0)');
    g.fillStyle = top;
    g.fillRect(0, 0, w, h);
  });
}

/** Wood slats of the soffits under each floor (a strip texture repeated along the gallery). */
function woodTexture(aniso) {
  return canvasTexture(
    64,
    64,
    (g) => {
      const r = rand(21);
      g.fillStyle = '#4a3220';
      g.fillRect(0, 0, 64, 64);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ['#b98955', '#a8794a', '#c49563', '#b0814f'][k];
        g.fillRect(0, k * 16 + 2, 64, 12);
        g.fillStyle = 'rgba(80,50,25,0.25)';
        for (let i = 0; i < 4; i++) g.fillRect(r() * 64, k * 16 + 3 + r() * 10, 20, 1);
      }
    },
    1,
    40,
    aniso,
  );
}

// Hanging banners and kiosk lightboxes: generic drawn pictures (no brands).
const BANNER_COL = 128;
const BANNER_H = 356;
function bannerTexture() {
  return canvasTexture(512, 400, (g) => {
    const designs = [
      { bg: ['#d6336c', '#7b1f4b'], title: 'REDUCERI', big: '-50%', pic: 'bag' },
      { bg: ['#1d3557', '#0b1a2e'], title: 'COLECȚIA', big: 'IARNĂ', pic: 'snow' },
      { bg: ['#2a9d8f', '#14524b'], title: 'BINE AȚI', big: 'VENIT', pic: 'hill' },
      { bg: ['#c1121f', '#6a040f'], title: 'SĂRBĂTORI', big: 'FERICITE', pic: 'gift' },
    ];
    designs.forEach((d, i) => {
      const x0 = i * BANNER_COL;
      const gr = g.createLinearGradient(0, 0, 0, BANNER_H);
      gr.addColorStop(0, d.bg[0]);
      gr.addColorStop(1, d.bg[1]);
      g.fillStyle = gr;
      g.fillRect(x0, 0, BANNER_COL, BANNER_H);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fillRect(x0 + 10, 10, BANNER_COL - 20, 2);
      g.fillRect(x0 + 10, BANNER_H - 12, BANNER_COL - 20, 2);
      const cx = x0 + BANNER_COL / 2;
      g.textAlign = 'center';
      g.fillStyle = '#ffffff';
      g.font = `700 15px ${SANS}`;
      g.fillText(d.title, cx, 44);
      g.font = `900 ${d.big.length > 5 ? 19 : 30}px ${SANS}`;
      g.fillText(d.big, cx, 80);
      g.save();
      g.translate(cx, 200);
      if (d.pic === 'bag') {
        g.fillStyle = '#ffffff';
        rrect(g, -32, -30, 64, 70, 6);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(0, -30, 18, Math.PI, 0);
        g.stroke();
        g.fillStyle = d.bg[0];
        g.font = `900 22px ${SANS}`;
        g.fillText('%', 0, 14);
      } else if (d.pic === 'snow') {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 4;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
          g.moveTo(Math.cos(a) * 26 + Math.cos(a + 0.6) * 10, Math.sin(a) * 26 + Math.sin(a + 0.6) * 10);
          g.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
          g.lineTo(Math.cos(a) * 26 + Math.cos(a - 0.6) * 10, Math.sin(a) * 26 + Math.sin(a - 0.6) * 10);
          g.stroke();
        }
      } else if (d.pic === 'hill') {
        g.fillStyle = '#0f3d37';
        g.beginPath();
        g.moveTo(-60, 50);
        g.quadraticCurveTo(-10, -60, 60, 50);
        g.fill();
        g.fillStyle = '#ffffff';
        g.font = `900 10px ${SANS}`;
        g.fillText('BRAȘOV', 2, -2);
        g.fillStyle = '#ffd166';
        g.beginPath();
        g.arc(34, -44, 10, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = '#ffd166';
        g.fillRect(-34, -20, 68, 58);
        g.fillStyle = '#ffffff';
        g.fillRect(-6, -20, 12, 58);
        g.fillRect(-40, -32, 80, 16);
        g.beginPath();
        g.ellipse(-12, -38, 14, 8, -0.4, 0, Math.PI * 2);
        g.ellipse(12, -38, 14, 8, 0.4, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.font = `700 11px ${SANS}`;
      g.fillText('ETAJ 0 • 1 • 2', cx, BANNER_H - 30);
    });
    g.fillStyle = '#8a9099'; // steel (rods and cables)
    g.fillRect(0, 364, 512, 36);
  });
}

function bannerUnitGeometry(a, bIdx) {
  const uvRect = (i) => [i * BANNER_COL + 2, 2, (i + 1) * BANNER_COL - 2, BANNER_H - 2];
  const steel = [8, 370, 500, 394];
  const plane = (w, h, reg) => {
    const p = new THREE.PlaneGeometry(w, h);
    const [x0, y0, x1, y1] = reg;
    const uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 512, 1 - (y1 - uv.getY(i) * (y1 - y0)) / 400);
    return p;
  };
  const bh = 5;
  const top = CEIL + 0.2;
  const y0 = CEIL - 6.3;
  const parts = [];
  [[a, -(TRACK_HALF - 0.6), 0], [bIdx, TRACK_HALF - 0.6, -11]].forEach(([d, x, z]) => {
    parts.push(plane(1.8, bh, uvRect(d)).translate(x, y0 + bh / 2, z));
    parts.push(plane(1.9, 0.07, steel).translate(x, y0 + bh + 0.03, z + 0.01));
    parts.push(plane(1.9, 0.07, steel).translate(x, y0 - 0.03, z + 0.01));
    for (const dx of [-0.8, 0.8]) parts.push(plane(0.025, top - y0 - bh, steel).translate(x + dx, (top + y0 + bh) / 2, z));
  });
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}

function lightboxTexture(kind) {
  return canvasTexture(256, 448, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    if (kind === 0) {
      gr.addColorStop(0, '#ffe3ec');
      gr.addColorStop(1, '#f48fb1');
    } else {
      gr.addColorStop(0, '#d7ecff');
      gr.addColorStop(1, '#4f8fd8');
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    if (kind === 0) {
      // a generic perfume bottle
      g.fillStyle = 'rgba(255,255,255,0.85)';
      rrect(g, 68, 170, 120, 150, 18);
      g.fillStyle = '#e8a0b8';
      rrect(g, 80, 196, 96, 110, 12);
      g.fillStyle = '#c9a227';
      g.fillRect(108, 130, 40, 40);
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.7;
      g.fillRect(90, 200, 10, 90);
      g.globalAlpha = 1;
      g.fillStyle = '#7a2a3d';
      g.font = `700 30px ${SERIF}`;
      g.fillText('PARFUMURI', w / 2, 70);
      g.font = `400 18px ${SANS}`;
      g.fillText('noua colecție', w / 2, 100);
      g.fillText('-30%', w / 2, 380);
    } else {
      // a generic phone
      g.fillStyle = '#1a1a1a';
      rrect(g, 78, 120, 100, 200, 16);
      const sc = g.createLinearGradient(84, 130, 172, 310);
      sc.addColorStop(0, '#80ed99');
      sc.addColorStop(0.5, '#4cc9f0');
      sc.addColorStop(1, '#7209b7');
      g.fillStyle = sc;
      rrect(g, 84, 128, 88, 184, 12);
      g.fillStyle = '#ffffff';
      g.font = `900 46px ${SANS}`;
      g.fillText('NOU', w / 2, 80);
      g.font = `700 20px ${SANS}`;
      g.fillText('telefoane & accesorii', w / 2, 370);
    }
  });
}

export class AfiScenery extends Scenery {
  constructor(ctx) {
    super(ctx);
    this.env = {
      fog: FOG,
      fogNear: this.mobile ? 36 : 46,
      fogFar: this.mobile ? 140 : 175,
      sky: null, // indoor
      clouds: false,
      sunGlow: false,
      hemi: { sky: 0xfff7ec, ground: 0xc9b8a2, intensity: 1.75 },
      sun: { color: 0xfff6e6, intensity: 1.25, offset: [-4, 24, 3] },
      exposure: 1.0,
      marks: { color: 0xb9a68e, opacity: 0.45 },
      weather: 'none',
      confetti: [0xff4fa3, 0x5ad1ff, 0xffd166, 0xffffff, 0x9b5de5],
    };
    // v3: polished marble: the skylight and its beams are reflected as light streaks at grazing angles
    const floor = glossPatch(new THREE.MeshPhongMaterial({ map: floorTexture(this.aniso), specular: 0x6a5a48, shininess: 70 }), { ceilY: CEIL + 0.45, halfW: TRACK_HALF + 1.5 });
    this.ground(floor, null, { width: 40 });
    this._shops();
    this._levels();
    this._ceiling();
    this._furniture();
  }

  _shops() {
    const span = SHOP_W * 22;
    const by = SHOPS.map(() => []);
    const all = [];
    const props = { man: [], disp: [] };
    for (const side of [-1, 1]) {
      for (let lvl = 0; lvl < 3; lvl++) {
        const front = TRACK_HALF + 5 + lvl * 0.9;
        for (let i = 0; i < 22; i++) {
          const k = (i * 7 + lvl * 5 + (side > 0 ? 11 : 0)) % SHOPS.length; // 7 is coprime with 24: every row shows all the shops
          const it = { o: i * SHOP_W + (side > 0 ? 5 : 0), x: side * front, y: lvl * LEVEL_H, rot: side < 0 ? 0 : Math.PI };
          by[k].push(it);
          all.push(it);
          if (lvl < 2 && SHOPS[k].theme !== 'coffee') props[FASHIONY.has(SHOPS[k].theme) ? 'man' : 'disp'].push(it);
        }
      }
    }
    // shop windows are lit: no shading. Smaller textures on phones.
    const q = this.mobile ? 0.5 : 0.75;
    const geo = shopGeometry();
    SHOPS.forEach((s, k) => this.recycler(geo, new THREE.MeshBasicMaterial({ map: shopTexture(s, k + 9, q) }), by[k], span, 30));
    this.recycler(frameGeometry(), lambertVC(), all, span, 30);
    this.recycler(mannequinGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), props.man, span, 30);
    this.recycler(displayGeometry(), lambertVC(), props.disp, span, 30);
    const glass = new THREE.PlaneGeometry(FRONT_W - 0.1, GLASS_TOP - 0.12).rotateY(Math.PI / 2).translate(0.03, GLASS_TOP / 2 + 0.02, 0);
    this.recycler(glass, new THREE.MeshBasicMaterial({ map: glassTexture(), transparent: true, depthWrite: false }), all, span, 30);
  }

  _levels() {
    const span = 24 * 11;
    const slabs = [];
    const glass = [];
    const rails = [];
    const soffits = [];
    const leds = [];
    const edgeOf = (lvl) => TRACK_HALF + 2.6 + lvl * 0.5;
    const frontOf = (lvl) => TRACK_HALF + 5 + lvl * 0.9;
    for (const side of [-1, 1]) {
      for (let lvl = 1; lvl < 3; lvl++) {
        const edge = edgeOf(lvl);
        for (let i = 0; i < 11; i++) {
          const o = i * 24;
          slabs.push({ o, x: side * (edge + 4), y: lvl * LEVEL_H - 0.35 });
          glass.push({ o, x: side * (edge + 0.1), y: lvl * LEVEL_H });
          rails.push({ o, x: side * (edge + 0.1), y: lvl * LEVEL_H });
          // warm wood soffit under the slab, from its edge to the shop fronts below
          soffits.push({ o, x: side * (edge + 0.12), y: lvl * LEVEL_H - 0.705, rot: side < 0 ? Math.PI : 0, sx: frontOf(lvl - 1) - edge - 0.1, sy: 1, sz: 1 });
          leds.push({ o, x: side * (edge + 0.05), y: lvl * LEVEL_H - 0.72 });
        }
      }
      // under the roof, above the top walkway
      for (let i = 0; i < 11; i++) soffits.push({ o: i * 24, x: side * (TRACK_HALF + 1.5), y: CEIL + 0.4, rot: side < 0 ? Math.PI : 0, sx: frontOf(2) - TRACK_HALF - 1.4, sy: 1, sz: 1 });
    }
    this.recycler(new THREE.BoxGeometry(8, 0.7, 24.02), new THREE.MeshLambertMaterial({ color: 0xfbf8f3 }), slabs, span, 30, { cast: true });
    this.recycler(
      new THREE.BoxGeometry(0.04, 1.0, 24).translate(0, 0.6, 0),
      new THREE.MeshPhongMaterial({ color: 0xcfe9e4, transparent: true, opacity: 0.28, shininess: 90, specular: 0xffffff, depthWrite: false }),
      glass,
      span,
      30,
    );
    // balustrade: steel posts every 2.4 m, round handrail, bottom channel
    const rail = [part(new THREE.CylinderGeometry(0.045, 0.045, 24, 8).rotateX(Math.PI / 2), 0xc4c9cf, 0, 1.12, 0), part(new THREE.BoxGeometry(0.12, 0.12, 24), 0x8f959c, 0, 0.06, 0)];
    for (let z = -12; z < 12; z += 2.4) rail.push(part(new THREE.BoxGeometry(0.05, 1.08, 0.05), 0xb9bec5, 0, 0.6, z));
    this.recycler(merged(rail), new THREE.MeshLambertMaterial({ vertexColors: true }), rails, span, 30);
    const soffit = new THREE.PlaneGeometry(1, 24).rotateX(Math.PI / 2).translate(0.5, 0, 0);
    this.recycler(soffit, new THREE.MeshLambertMaterial({ map: woodTexture(this.aniso) }), soffits, span, 30);
    // warm LED line under each slab edge (HDR: a thin line that the bloom pass makes glow)
    this.recycler(new THREE.BoxGeometry(0.06, 0.03, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.55).multiplyScalar(2.4), toneMapped: false }), leds, span, 30);
    // a glass bridge between the two sides on the top level, now and then
    const bridges = [{ o: 60 }, { o: 190 }].map((b) => ({ ...b, x: 0, y: LEVEL_H * 2 - 0.35 }));
    const bw = TRACK_HALF * 2 + 6;
    const bridgeParts = [
      part(new THREE.BoxGeometry(bw, 0.5, 4), 0xf6f2ea),
      part(new THREE.BoxGeometry(bw, 0.06, 3.6), 0xa8794a, 0, -0.27, 0), // wood underside
      part(new THREE.BoxGeometry(bw, 0.06, 0.06), 0xc4c9cf, 0, 1.45, 1.95),
      part(new THREE.BoxGeometry(bw, 0.06, 0.06), 0xc4c9cf, 0, 1.45, -1.95),
    ];
    for (let x = -bw / 2 + 0.5; x < bw / 2; x += 2) for (const z of [-1.95, 1.95]) bridgeParts.push(part(new THREE.BoxGeometry(0.05, 1.2, 0.05), 0xb9bec5, x, 0.85, z));
    this.recycler(merged(bridgeParts), lambertVC(), bridges, span, 30, { cast: true });
    this.recycler(
      merged([part(new THREE.BoxGeometry(bw, 1.1, 0.03), 0xcfe9e4, 0, 0.8, 1.93), part(new THREE.BoxGeometry(bw, 1.1, 0.03), 0xcfe9e4, 0, 0.8, -1.93)]),
      new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }),
      bridges,
      span,
      30,
    );
    // round white columns with a dark base ring
    const cols = [];
    for (const side of [-1, 1]) for (let i = 0; i < 11; i++) cols.push({ o: i * 24 + 12, x: side * (TRACK_HALF + 2.2) });
    this.recycler(new THREE.CylinderGeometry(0.45, 0.45, CEIL, 16).translate(0, CEIL / 2, 0), new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 40 }), cols, span, 30, { cast: true });
    this.recycler(new THREE.CylinderGeometry(0.56, 0.6, 0.35, 16).translate(0, 0.175, 0), new THREE.MeshPhongMaterial({ color: 0x3a3d42, shininess: 60 }), cols, span, 30);
  }

  _ceiling() {
    const span = 6 * 44;
    const half = TRACK_HALF + 1.5;
    const base = CEIL + 0.45;
    const rise = 1.2;
    const roofY = (x) => base + rise * (1 - Math.abs(x) / half);
    // flat ceiling over the upper walkways and the shops (both sides, one mesh)
    const side = (s) => new THREE.PlaneGeometry(30, 400).rotateX(Math.PI / 2).translate(s * (half + 15), base + 0.02, -150);
    this.group.add(new THREE.Mesh(merged([paint(side(-1), 0xf4efe7), paint(side(1), 0xf4efe7)]), new THREE.MeshLambertMaterial({ vertexColors: true })));
    // pitched skylight: bright glass (HDR: the bloom pass makes it glow) above a white steel truss grid
    const ang = Math.atan2(rise, half);
    const len = Math.hypot(half, rise);
    const skyPlane = (s) => new THREE.PlaneGeometry(len, 400).rotateX(Math.PI / 2).rotateZ(-s * ang).translate((s * half) / 2, base + rise / 2 + 0.2, -150);
    const sky = new THREE.Mesh(merged([skyPlane(-1), skyPlane(1)]), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdff3ff).multiplyScalar(2.6), side: THREE.DoubleSide }));
    this.group.add(sky);
    // one truss every 6 m (the floor reflection streaks of glossPatch use the same spacing)
    const W = 0xf1f3f5;
    const t = [];
    const bar = (x0, y0, x1, y1, th, z = 0, d = th) => {
      const l = Math.hypot(x1 - x0, y1 - y0);
      t.push(part(new THREE.BoxGeometry(l, th, d).rotateZ(Math.atan2(y1 - y0, x1 - x0)), W, (x0 + x1) / 2, (y0 + y1) / 2, z));
    };
    const y0 = CEIL + 0.15;
    bar(-half, base, 0, base + rise, 0.2);
    bar(0, base + rise, half, base, 0.2);
    bar(-half - 0.3, y0, half + 0.3, y0, 0.16);
    const xs = [-4.5, -3, -1.5, 0, 1.5, 3, 4.5];
    xs.forEach((x, i) => {
      bar(x, y0, x, roofY(x), 0.07);
      if (i < xs.length - 1) {
        const xn = xs[i + 1];
        if (x < 0) bar(x, y0, xn, roofY(xn), 0.06);
        else bar(x, roofY(x), xn, y0, 0.06);
      }
    });
    for (const x of [-4, -2, 0, 2, 4]) t.push(part(new THREE.BoxGeometry(0.09, 0.09, 6), W, x, roofY(x) + 0.12, -3)); // purlins
    bar(-half, base + 0.1, 0, base + rise + 0.1, 0.06, -3, 0.06); // glazing bars between two trusses
    bar(0, base + rise + 0.1, half, base + 0.1, 0.06, -3, 0.06);
    const trusses = [];
    for (let i = 0; i < 44; i++) trusses.push({ o: i * 6, x: 0, y: 0 });
    this.recycler(merged(t), new THREE.MeshLambertMaterial({ vertexColors: true }), trusses, span, 30);
    // cornice closing the gap between the top shops and the ceiling
    const cor = [];
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) cor.push({ o: i * 24, x: s * (TRACK_HALF + 5 + 1.8 - 0.1), y: LEVEL_H * 3 });
    this.recycler(new THREE.BoxGeometry(0.6, CEIL + 0.5 - LEVEL_H * 3, 24.02).translate(-0, (CEIL + 0.5 - LEVEL_H * 3) / 2, 0), new THREE.MeshLambertMaterial({ color: 0xe9e3da }), cor, span, 30);
    // hanging fabric banners facing the player, with generic drawn pictures
    const bmat = new THREE.MeshBasicMaterial({ map: bannerTexture(), color: 0xeeeeee });
    const b1 = [];
    const b2 = [];
    for (let i = 0; i < 6; i++) {
      b1.push({ o: i * 44 + 7, x: 0, y: 0 });
      b2.push({ o: i * 44 + 29, x: 0, y: 0 });
    }
    this.recycler(bannerUnitGeometry(0, 1), bmat, b1, span, 30, { bob: 0.04 });
    this.recycler(bannerUnitGeometry(2, 3), bmat, b2, span, 30, { bob: 0.04 });
  }

  _furniture() {
    const span = 264;
    const r = rand(34);
    const X_IN = TRACK_HALF + 1.15; // inner strip (benches, planters): clear of the lanes
    const X_KIOSK = TRACK_HALF + 3.1; // kiosk islands between the columns and the shop fronts
    const planters = [];
    const benches = [];
    const kiosks = [[], []];
    const people = [];
    for (const side of [-1, 1]) {
      const off = side < 0 ? 0 : 12;
      for (let i = 0; i < 11; i++) {
        const at = (d) => i * 24 + ((d + off) % 24);
        planters.push({ o: at(9), x: side * X_IN, s: 0.9 + r() * 0.2, rot: r() * 6 });
        planters.push({ o: at(15), x: side * X_IN, s: 0.9 + r() * 0.2, rot: r() * 6 });
        benches.push({ o: at(4), x: side * X_IN, rot: side < 0 ? 0 : Math.PI });
        if (i % 2 === 0) kiosks[side < 0 ? 0 : 1].push({ o: at(20), x: side * X_KIOSK });
        else {
          benches.push({ o: at(20), x: side * X_IN, rot: side < 0 ? 0 : Math.PI });
          people.push({ o: at(20), x: side * (TRACK_HALF + 3.9), rot: side < 0 ? -Math.PI / 2 : Math.PI / 2 }); // window shoppers
        }
        if (i % 3 === 1) people.push({ o: at(13), x: side * (TRACK_HALF + 4.4), y: LEVEL_H, rot: side < 0 ? Math.PI / 2 + 0.3 : -Math.PI / 2 - 0.3 }); // upper walkway
      }
    }
    // square planters with a small leafy tree (canopy kept within ~0.8 m of the trunk)
    const pl = [
      part(new THREE.BoxGeometry(1.0, 0.75, 1.0), 0xe4ddd1, 0, 0.375, 0),
      part(new THREE.BoxGeometry(1.06, 0.06, 1.06), 0x3a3d42, 0, 0.78, 0),
      part(new THREE.BoxGeometry(0.9, 0.04, 0.9), 0x4a3524, 0, 0.77, 0),
      part(new THREE.CylinderGeometry(0.06, 0.09, 1.4, 6), 0x6b4a2e, 0, 1.45, 0),
    ];
    const leaves = [
      [0, 2.35, 0, 0.62, 0x3f8a3c],
      [0.32, 2.05, 0.15, 0.45, 0x4e9e44],
      [-0.3, 2.1, -0.18, 0.45, 0x35783a],
      [0.05, 2.75, 0.05, 0.42, 0x58a84c],
      [-0.1, 1.9, 0.3, 0.36, 0x3f8a3c],
    ];
    for (const [x, y, z, rr, c] of leaves) pl.push(part(new THREE.IcosahedronGeometry(rr, rr > 0.5 ? 1 : 0), c, x, y, z));
    this.recycler(merged(pl), lambertVC(), planters, span, 30, { cast: true });
    // modern benches: wood slats on a charcoal frame
    const bench = [part(new THREE.BoxGeometry(0.75, 0.08, 2.4), 0xb07a4c, 0, 0.46, 0)];
    for (const z of [-0.95, 0.95]) bench.push(part(new THREE.BoxGeometry(0.7, 0.42, 0.08), 0x2e3136, 0, 0.21, z));
    bench.push(part(new THREE.BoxGeometry(0.1, 0.06, 2.0), 0x2e3136, 0, 0.12, 0));
    this.recycler(merged(bench), lambertVC(), benches, span, 30, { cast: true });
    // kiosk islands: white counter with a wood top, a glass display case and a backlit ad lightbox
    const kp = [
      part(new THREE.BoxGeometry(1.2, 0.1, 2.8), 0x2e3136, 0, 0.05, 0),
      part(new THREE.BoxGeometry(1.3, 0.9, 3.0), 0xf3f1ec, 0, 0.55, 0),
      part(new THREE.BoxGeometry(1.36, 0.06, 3.06), 0xa8774a, 0, 1.03, 0),
      part(new THREE.BoxGeometry(1.4, 2.5, 0.28), 0x2e3136, 0, 1.25 + 1.06, -1.3), // lightbox frame
      part(new THREE.BoxGeometry(1.0, 0.45, 1.0), 0xbfdde6, 0, 1.29, 0.85), // glass case
      part(new THREE.BoxGeometry(1.04, 0.03, 1.04), 0xc4c9cf, 0, 1.53, 0.85),
    ];
    const pc = [0xf4a6b8, 0xd63384, 0xffffff, 0xc9a227, 0x1a1a1a, 0xb5179e];
    for (let k = 0; k < 6; k++) kp.push(part(new THREE.BoxGeometry(0.12, 0.2 + (k % 3) * 0.06, 0.12), pc[k], -0.35 + (k % 3) * 0.35, 1.16 + (k % 3) * 0.03, -0.55 + ((k / 3) | 0) * 0.35));
    const kioskGeo = merged(kp);
    const lbGeo = new THREE.PlaneGeometry(1.2, 2.1).translate(0, 1.25 + 1.06, -1.3 + 0.145);
    kiosks.forEach((list, k) => {
      this.recycler(kioskGeo, lambertVC(), list, span, 30, { cast: true });
      this.recycler(lbGeo, new THREE.MeshBasicMaterial({ map: lightboxTexture(k), color: new THREE.Color(1.15, 1.15, 1.15), toneMapped: false }), list, span, 30);
    });
    // a few shoppers standing in front of the windows (one merged pair of people)
    const ppl = [];
    const human = (x, z, shirt, pants, hair, h = 1) => {
      ppl.push(part(new THREE.BoxGeometry(0.16 * h, 0.85 * h, 0.16), pants, x, 0.43 * h, z - 0.11));
      ppl.push(part(new THREE.BoxGeometry(0.16 * h, 0.85 * h, 0.16), pants, x, 0.43 * h, z + 0.11));
      ppl.push(part(new THREE.BoxGeometry(0.3, 0.62 * h, 0.5), shirt, x, 1.15 * h, z));
      ppl.push(part(new THREE.BoxGeometry(0.12, 0.55 * h, 0.12), shirt, x, 1.15 * h, z - 0.32));
      ppl.push(part(new THREE.BoxGeometry(0.12, 0.55 * h, 0.12), shirt, x, 1.15 * h, z + 0.32));
      ppl.push(part(new THREE.SphereGeometry(0.15, 8, 6), 0xf2c4a0, x, 1.62 * h, z));
      ppl.push(part(new THREE.SphereGeometry(0.155, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, x - 0.02, 1.64 * h, z));
    };
    human(0, -0.5, 0xc0392b, 0x2b3a55, 0x2b1d14);
    human(0.1, 0.45, 0xf4f1ea, 0x1d1f24, 0x8a5a2b, 0.95);
    ppl.push(part(new THREE.BoxGeometry(0.12, 0.35, 0.3), 0xe9c46a, 0.05, 0.85, 0.82)); // shopping bag
    this.recycler(merged(ppl), lambertVC(), people, span, 30);
  }
}
