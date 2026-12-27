/* Everything that is drawn: palettes, the lake, skaters, foes. Figures are drawn in a unit cell around (0,0). */
(function () {
'use strict';
const PAL = [
  { bank: '#0f5560', tree: '#0a3e47', ice: '#9be0d6', ice2: '#c4f1e6', line: '#0b5260', water: '#062a33', foe: '#0c2028', eye: '#eafff9' },
  { bank: '#8f2b4d', tree: '#6d1c3b', ice: '#ffb9a6', ice2: '#ffd9c6', line: '#8a1f49', water: '#380c2a', foe: '#2c0a22', eye: '#fff1e4' },
  { bank: '#2c1a70', tree: '#1f1054', ice: '#ad98f0', ice2: '#cfc0ff', line: '#3a1f9c', water: '#140a3c', foe: '#130a2e', eye: '#f3eeff' },
  { bank: '#071a21', tree: '#12323d', ice: '#1d4a56', ice2: '#2a6370', line: '#b5fff0', water: '#010b0f', foe: '#e6f6f1', eye: '#08222b' }
];
const COAT = { wren: '#ffcf1a', odd: '#43c96b', marta: '#ff5a9d', juno: '#3f86ff' };
const RED = '#d90f3c', TAU = Math.PI * 2;

function rng(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
const dot = (g, x, y, r, r2) => { g.beginPath(); g.ellipse(x, y, r, r2 || r, 0, 0, TAU); g.fill(); };

function pine(g, x, y, h, col, snow) {
  for (let i = 0; i < 3; i++) { const w = h * (.2 + i * .1), t = y - h + i * h * .24; g.fillStyle = col; path(g, [[x, t], [x + w, t + h * .42], [x - w, t + h * .42]]); g.fill(); g.fillStyle = snow; path(g, [[x, t], [x + w * .5, t + h * .21], [x + w * .1, t + h * .15], [x - w * .5, t + h * .21]]); g.fill(); }
}

/* Shore, ice and rocks never change during a rink, so they are painted once. */
function lake(w, h, dpr, L, S, night, seed) {
  const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d'), P = PAL[night], r = rng(seed); g.scale(dpr, dpr);
  g.fillStyle = P.bank; g.fillRect(0, 0, w, h);
  const s = L.s, x0 = L.x, y0 = L.y, bw = s * 7, bh = s * 9;
  const n = Math.round(w * h / 6000), trees = [];
  for (let i = 0; i < n; i++) trees.push([r() * w, r() * h, s * (.7 + r() * .8)]);
  trees.sort((a, b) => a[1] - b[1]);
  const clear = (x, y, t) => x > x0 - s * .3 - t * .4 && x < x0 + bw + s * .3 + t * .4 && y > y0 - s * .4 && y - t < y0 + bh + s * .4;
  const text = (x, y, t) => L.top && Math.abs(x - w / 2) < 310 + t && (y - t < L.top || y > L.bot);
  trees.forEach(t => { if (!text(...t) && !clear(...t)) pine(g, t[0], t[1], t[2], P.tree, night === 3 ? '#8fb7bd' : P.ice + '55'); });
  const edge = k => { const p = []; const N = 44; for (let i = 0; i < N; i++) { const a = i / N * 4, side = a | 0, f = a - side, j = (Math.sin(i * 2.3 + seed) * .06 + k) * s;
    p.push(side === 0 ? [x0 + f * bw, y0 - j] : side === 1 ? [x0 + bw + j, y0 + f * bh] : side === 2 ? [x0 + bw - f * bw, y0 + bh + j] : [x0 - j, y0 + bh - f * bh]); } return p; };
  const blob = p => { g.beginPath(); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let q = m(p[p.length - 1], p[0]); g.moveTo(...q); p.forEach((a, i) => { q = m(a, p[(i + 1) % p.length]); g.quadraticCurveTo(a[0], a[1], q[0], q[1]); }); g.closePath(); };
  g.fillStyle = P.tree; blob(edge(.26)); g.save(); g.translate(0, s * .1); g.fill(); g.restore();
  g.fillStyle = '#ffffff'; g.globalAlpha = night === 3 ? .35 : .85; blob(edge(.24)); g.fill(); g.globalAlpha = 1;
  blob(edge(.15)); const gr = g.createLinearGradient(x0, y0, x0 + bw * .5, y0 + bh); gr.addColorStop(0, P.ice2); gr.addColorStop(1, P.ice); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { g.globalAlpha = (night === 3 ? .05 : .16) + r() * .12; g.lineWidth = .6 + r() * 1.2; const x = x0 + r() * bw, y = y0 + r() * bh, R = s * (1 + r() * 4), a = r() * TAU; g.beginPath(); g.arc(x, y, R, a, a + .3 + r() * .7); g.stroke(); }
  g.fillStyle = '#fff'; for (let i = 0; i < 50; i++) { g.globalAlpha = .1 + r() * .16; dot(g, x0 + r() * bw, y0 + r() * bh, r() * s * .05 + .6); }
  g.globalAlpha = 1; g.restore();
  g.fillStyle = P.line; g.globalAlpha = night === 3 ? .3 : .24;
  for (let y = 1; y < 9; y++) for (let x = 1; x < 7; x++) { g.fillRect(x0 + x * s - 3, y0 + y * s - .5, 6, 1); g.fillRect(x0 + x * s - .5, y0 + y * s - 3, 1, 6); }
  g.globalAlpha = 1;
  if (S) for (let i = 0; i < 63; i++) { const x = x0 + (i % 7 + .5) * s, y = y0 + ((i / 7 | 0) + .5) * s; if (S.cells[i] === 2) thin(g, x, y, s, P, r); if (S.cells[i] === 1) rock(g, x, y, s, P, r, night); }
  return c;
}
function thin(g, x, y, s, P, r) {
  const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, R = s * (.38 + r() * .09); p.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); }
  g.fillStyle = P.water; g.globalAlpha = .32; path(g, p); g.fill(); g.globalAlpha = .9; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
  g.lineWidth = 1.3; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s * .17, y + Math.sin(a) * s * .17); g.lineTo(x + Math.cos(a + .4) * s * .32, y + Math.sin(a + .4) * s * .32); g.stroke(); }
  g.globalAlpha = 1;
}
function rock(g, x, y, s, P, r, night) {
  const f = r() > .5 ? 1 : -1, q = a => a.map(p => [x + p[0] * f * s, y + p[1] * s]);
  g.fillStyle = P.water; g.globalAlpha = .25; dot(g, x, y + s * .3, s * .45, s * .16); g.globalAlpha = 1;
  g.fillStyle = night === 3 ? '#0b2229' : P.tree; path(g, q([[-.42, .3], [-.36, -.1], [-.1, -.42], [.2, -.34], [.4, 0], [.42, .32], [0, .4]])); g.fill();
  g.fillStyle = night === 3 ? '#16343e' : P.bank; path(g, q([[-.1, -.42], [.2, -.34], [.4, 0], [.42, .32], [.12, .1]])); g.fill();
  g.fillStyle = '#fff'; path(g, q([[-.36, -.1], [-.1, -.45], [.2, -.37], [.4, 0], [.2, -.1], [.08, -.02], [-.08, -.16], [-.2, -.02]])); g.fill();
}

function skater(g, k, lx, ly, t) {
  const coat = COAT[k] || COAT.wren, dark = '#1b1410', big = k === 'odd' ? 1.14 : 1; g.save(); g.scale(big, big);
  g.fillStyle = '#00000038'; dot(g, 0, .33, .27, .09);
  g.rotate(lx * .3); g.translate(0, Math.sin(t * 2.4) * .008);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = dark;
  g.lineWidth = .09; g.beginPath(); g.moveTo(-.08, .1); g.lineTo(-.12 - lx * .1, .28); g.moveTo(.08, .1); g.lineTo(.12 - lx * .1, .28); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.22 - lx * .1, .33); g.lineTo(-.02 - lx * .1, .33); g.moveTo(.02 - lx * .1, .33); g.lineTo(.22 - lx * .1, .33); g.stroke();
  g.strokeStyle = dark; g.lineWidth = .05; g.fillStyle = coat;
  g.beginPath(); g.moveTo(-.1, -.2); g.lineTo(-.25 - lx * .06, .15); g.quadraticCurveTo(0, .23, .25 - lx * .06, .15); g.lineTo(.1, -.2); g.closePath(); g.stroke(); g.fill();
  g.lineWidth = .13; g.beginPath(); g.moveTo(-.13, -.12); g.lineTo(-.28 - lx * .12, .02 - Math.abs(lx) * .06); g.moveTo(.13, -.12); g.lineTo(.28 - lx * .12, .02 - Math.abs(lx) * .06); g.stroke();
  g.strokeStyle = coat; g.lineWidth = .075; g.stroke();
  g.fillStyle = k === 'odd' ? '#e9a978' : k === 'juno' ? '#7a4a2c' : k === 'marta' ? '#f3c7a0' : '#d99c6c'; g.strokeStyle = dark; g.lineWidth = .05; g.beginPath(); g.arc(0, -.3, .135, 0, TAU); g.stroke(); g.fill();
  if (k === 'odd') { g.fillStyle = '#b4461d'; g.beginPath(); g.arc(0, -.27, .13, .1, Math.PI - .1); g.fill(); }
  g.fillStyle = dark; if (ly > -.5) { dot(g, -.05 + lx * .05, -.3, .02, .026); dot(g, .05 + lx * .05, -.3, .02, .026); }
  g.fillStyle = k === 'marta' ? '#29133f' : k === 'juno' ? '#fff' : k === 'odd' ? '#20563a' : '#d8431f'; g.beginPath(); g.arc(0, -.33, .15, Math.PI, TAU); g.closePath(); g.lineWidth = .04; g.stroke(); g.fill(); g.fillRect(-.17, -.35, .34, .045); dot(g, 0, -.5, .045);
  const sc = k === 'marta' ? '#fff' : k === 'juno' ? '#ffcf1a' : k === 'odd' ? '#ffcf1a' : '#d8431f';
  g.strokeStyle = sc; g.lineWidth = .075; g.beginPath(); g.moveTo(-.1, -.17); g.lineTo(.1, -.17); g.stroke();
  g.beginPath(); g.moveTo(.07, -.17); const wx = lx ? -lx * .3 : .16, wy = ly ? -ly * .2 : (lx ? 0 : .16); g.quadraticCurveTo(.07 + wx * .6, -.17 + wy * .3 + Math.sin(t * 6) * .05, .07 + wx, -.15 + wy + Math.sin(t * 6 + 1) * .04); g.stroke();
  g.restore();
}

const eyes = (g, P, x, y, r, gap) => { g.fillStyle = P.eye; dot(g, x - gap, y, r, r * 1.25); dot(g, x + gap, y, r, r * 1.25); };
const DRAW = {
  drifter(g, P, t) {
    g.beginPath(); g.moveTo(-.25, .3); g.bezierCurveTo(-.3, -.1, -.2, -.44, 0, -.45); g.bezierCurveTo(.2, -.44, .3, -.1, .25, .3);
    for (let i = 0; i < 4; i++) g.quadraticCurveTo(.19 - i * .125, .22 + Math.sin(t * 3 + i) * .03, .125 - i * .125, .31); g.fill();
    g.lineWidth = .05; g.beginPath(); g.moveTo(.3, .28); g.lineTo(.3, -.3); g.arc(.23, -.3, .07, 0, Math.PI, true); g.stroke(); eyes(g, P, 0, -.24, .036, .07);
  },
  lampman(g, P, t) {
    g.fillStyle = '#ffb52e'; g.globalAlpha = .3 + Math.sin(t * 5) * .06; dot(g, .22, -.26, .25); g.globalAlpha = 1; g.fillStyle = P.foe;
    path(g, [[-.2, .32], [-.13, -.24], [.04, -.24], [.12, .32]]); g.fill(); dot(g, -.05, -.3, .11); g.fillRect(-.22, -.38, .34, .04); g.fillRect(-.14, -.54, .18, .18);
    g.lineWidth = .045; g.beginPath(); g.moveTo(0, -.08); g.lineTo(.22, -.44); g.lineTo(.22, -.36); g.stroke();
    g.fillRect(.13, -.38, .18, .24); g.fillStyle = '#ffd35c'; g.fillRect(.16, -.34, .12, .16); eyes(g, P, -.05, -.29, .023, .045);
  },
  pike(g, P, t, f) {
    const d = f ? f.d : 1; g.rotate([-Math.PI / 2, 0, Math.PI / 2, 0][d]); if (d === 3) g.scale(-1, 1);
    const w = Math.sin(t * 5) * .03; g.beginPath(); g.moveTo(.46, .02); g.quadraticCurveTo(.2, -.2, -.1, -.15); g.lineTo(-.18, -.27); g.lineTo(-.25, -.11); g.lineTo(-.34, -.06); g.lineTo(-.48, -.2 + w); g.lineTo(-.42, w); g.lineTo(-.48, .2 + w); g.lineTo(-.34, .06); g.quadraticCurveTo(-.1, .2, .16, .14); g.lineTo(.42, .09); g.lineTo(.24, .03); g.closePath(); g.fill();
    g.fillStyle = P.eye; dot(g, .17, -.06, .036); g.lineWidth = .025; g.strokeStyle = P.eye; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-.04 - i * .1, -.07); g.lineTo(-.1 - i * .1, .07); g.stroke(); } path(g, [[.27, .035], [.3, .075], [.33, .045], [.36, .08], [.39, .06]]); g.fill();
  },
  rake(g, P, t) {
    const b = Math.sin(t * 8) * .02; g.lineWidth = .055; g.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.moveTo(s * .12, .02); g.lineTo(s * (.28 + i * .07), -.14 + i * .12 + b * s); g.lineTo(s * (.32 + i * .06), .1 + i * .11); } g.stroke();
    g.beginPath(); g.ellipse(0, .02, .25, .2, 0, 0, TAU); g.fill(); for (let i = -2; i < 3; i++) { path(g, [[i * .09 - .035, -.12], [i * .1, -.32 + Math.abs(i) * .04], [i * .09 + .035, -.12]]); g.fill(); } eyes(g, P, 0, .01, .04, .08);
  },
  bell(g, P, t) {
    g.rotate(Math.sin(t * 2) * .04); g.beginPath(); g.moveTo(-.4, .28); g.quadraticCurveTo(-.27, .16, -.26, -.1); g.bezierCurveTo(-.24, -.46, .24, -.46, .26, -.1); g.quadraticCurveTo(.27, .16, .4, .28); g.closePath(); g.fill(); g.lineWidth = .06; g.beginPath(); g.arc(0, -.42, .07, 0, TAU); g.stroke(); dot(g, Math.sin(t * 2) * .06, .32, .075);
    g.strokeStyle = P.eye; g.globalAlpha = .6; g.lineWidth = .025; g.beginPath(); g.moveTo(-.29, .13); g.quadraticCurveTo(0, .2, .29, .13); g.stroke(); g.globalAlpha = 1; eyes(g, P, 0, -.08, .045, .1);
  },
  stitch(g, P, t) {
    g.lineWidth = .05; g.beginPath(); g.moveTo(-.34, .34); g.lineTo(.32, -.42); g.stroke(); g.lineWidth = .025; g.strokeStyle = P.line; g.beginPath(); g.moveTo(.32, -.42); g.bezierCurveTo(.5, -.1, .1, .3 + Math.sin(t * 3) * .05, .42, .32); g.stroke();
    g.fillStyle = P.foe; dot(g, 0, .02, .24, .27); g.strokeStyle = P.eye; g.lineWidth = .025; g.beginPath(); g.moveTo(-.12, .13); g.lineTo(.12, .13); for (let i = -2; i < 3; i++) { g.moveTo(i * .055, .09); g.lineTo(i * .055, .17); } g.stroke(); eyes(g, P, 0, -.06, .042, .085);
  },
  ferryman(g, P, t) {
    g.scale(1.22, 1.22); g.beginPath(); g.moveTo(-.44, .16); g.quadraticCurveTo(0, .28, .44, .16); g.quadraticCurveTo(.3, .38, 0, .38); g.quadraticCurveTo(-.3, .38, -.44, .16); g.fill();
    path(g, [[-.2, .24], [-.13, -.26], [.13, -.26], [.2, .24]]); g.fill(); g.beginPath(); g.ellipse(0, -.29, .29, .065, 0, 0, TAU); g.fill(); path(g, [[-.13, -.3], [0, -.52], [.13, -.3]]); g.fill();
    g.save(); g.rotate(Math.sin(t * 1.4) * .06); g.lineWidth = .045; g.beginPath(); g.moveTo(.3, -.44); g.lineTo(.3, .3); g.stroke(); g.fillRect(.24, .12, .12, .24); g.restore(); eyes(g, P, 0, -.18, .035, .06);
  }
};
function foe(g, k, night, t, f) {
  const P = PAL[night]; g.save(); g.fillStyle = '#00000030'; dot(g, 0, .33, k === 'bell' || k === 'ferryman' ? .4 : .28, .09);
  if (k !== 'pike') g.translate(0, Math.sin(t * 2.2 + (f ? f.id : 0)) * .015);
  g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = P.foe; DRAW[k](g, P, t, f); g.restore();
}
function icon(kind, k, size) {
  const c = document.createElement('canvas'), n = size || 58; c.width = c.height = n * 2; const g = c.getContext('2d'); g.translate(n, n * 1.08); g.scale(n * 1.75, n * 1.75);
  if (kind === 'foe') foe(g, k, 0, 1, { d: 1, id: 0 }); else skater(g, k, 0, 0, 1); return c;
}

/* One small picture per upgrade, 24 by 24, drawn in the button's own colour. */
const ICON = {
  line: 'M3 18c5 0 4-11 9-11s4 11 9 11M3 21h18', coat: 'M8 3l4 3 4-3 5 5-3 3v10H6V11L3 8z', shove: 'M3 12h11M10 7l5 5-5 5M19 4v16', slow: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9',
  wide: 'M4 4h16v16H4zM9 9h6v6H9zM4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5', glide: 'M3 8h12a3 3 0 1 0-3-3M3 13h16M3 18h9', shock: 'M12 9a3 3 0 1 0 .1 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M5 19l2-2',
  ember: 'M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4z', spikes: 'M3 19h18L18 8l-3 7-3-9-3 9-3-7z', skim: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0', tether: 'M4 20C4 8 20 16 20 4M8 20h-4v-4M16 4h4v4',
  charm: 'M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z', domino: 'M4 5h4v15H4zM11 6l4-1 3 14-4 1zM20 20l2-1', rest: 'M4 12h16v2a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4'
};
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

window.Art = { PAL, COAT, RED, lake, skater, foe, icon, svg, rng, path, dot };
})();
