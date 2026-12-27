// Makes levels.js: random boards, each solved by computer, kept when the shortest answer has the wanted length.
const P = require('./rules.js'), fs = require('fs'); let seed = 4242;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, seed | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, R = n => Math.floor(rnd() * n);
function board(w, h, cols, letters, gaps, pools) {
  const t = Array.from({ length: h }, () => Array(w).fill('#')), put = c => { for (let k = 0; k < 60; k++) { const x = R(w), y = R(h); if (t[y][x] === '#') { t[y][x] = c; return; } } };
  for (let i = 0; i < gaps; i++) put('.'); put('S'); for (let i = 0; i < cols; i++) put('RBG'[i]); for (let i = 0; i < letters; i++) put('rbg'[i % cols]); for (let i = 0; i < pools; i++) put('~');
  const st = [], seen = new Set(); t.forEach((r, y) => r.forEach((c, x) => { if (c === 'S') st.push([x, y]); })); const q = st.slice(); q.forEach(p => seen.add(p + ''));
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of P.DIR) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && t[Y][X] !== '.' && !seen.has([X, Y] + '')) { seen.add([X, Y] + ''); q.push([X, Y]); } } }
  t.forEach((r, y) => r.forEach((c, x) => { if (c !== '.' && !seen.has([x, y] + '')) t[y][x] = '.'; })); return t.map(r => r.join(''));
}
const want = (n, a) => Array.from({ length: n }, () => a);
//          w  h cols letters gaps pools min max
const plan = [...want(3, [3, 4, 1, 1, 1, 0, 5, 7]), ...want(4, [4, 4, 1, 1, 4, 0, 8, 11]), ...want(4, [4, 5, 1, 2, 5, 0, 11, 15]), ...want(5, [4, 5, 2, 2, 5, 0, 13, 17]), ...want(5, [5, 5, 2, 2, 8, 1, 16, 21]), ...want(5, [5, 5, 2, 3, 7, 1, 19, 25]), ...want(5, [5, 5, 3, 3, 7, 0, 22, 28]), ...want(5, [5, 6, 3, 3, 10, 1, 26, 36]), ...want(30, [5, 5, 2, 3, 7, 1, 18, 26])];
const out = [], keep = new Set();
for (const [w, h, c, l, g, p, lo, hi] of plan) for (;;) {
  const b = board(w, h, c, l, g, p), s = b.join(''); if ('RBG'.slice(0, c).split('').some(x => !s.includes(x)) || (s.match(/[rbg]/g) || []).length !== l || keep.has(s)) continue;
  const L = P.parse(b), a = P.solve(L, P.start(L), 200000); if (a && a.length >= lo && a.length <= hi) { keep.add(s); out.push({ b, par: a.length }); break; }
}
const main = []; let i = 0; for (const n of [3, 4, 4, 5, 5, 5, 5, 5]) { main.push(...out.slice(i, i + n).sort((a, b) => a.par - b.par)); i += n; }
fs.writeFileSync(__dirname + '/levels.js', '/* Made by make-levels.js. par is the fewest rolls that solve the board. */\nwindow.LEVELS = ' + JSON.stringify(main) + ';\nwindow.DAILY = ' + JSON.stringify(out.slice(i)) + ';\n'); console.log(main.map(x => x.par).join(' '), '| daily', out.length - i); main.slice(0, 3).concat(main[35]).forEach(x => console.log(x.b.join('\n') + '\n'));
