/* Satay Four rules: sixteen skewers in a 4 by 4 square, four pieces high. Four in a row in any direction wins. */
(function (root) {
'use strict';
const LINES = [], cell = (x, y, z) => x + y * 4 + z * 16; // z is height
for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) { if (dx * 9 + dy * 3 + dz <= 0) continue; const X = x + dx * 3, Y = y + dy * 3, Z = z + dz * 3; if ([X, Y, Z].some(v => v < 0 || v > 3)) continue; LINES.push([0, 1, 2, 3].map(i => cell(x + dx * i, y + dy * i, z + dz * i))); }
const BY = Array.from({ length: 64 }, () => []); LINES.forEach((l, i) => l.forEach(c => BY[c].push(i)));
const create = () => ({ b: Array(64).fill(0), h: Array(16).fill(0), turn: 1, n: 0, win: 0, line: null, log: [] });
function play(S, p) { if (S.win || S.h[p] > 3) return -1; const c = p + S.h[p] * 16; S.b[c] = S.turn; S.h[p]++; S.n++; S.log.push(p); for (const i of BY[c]) if (LINES[i].every(k => S.b[k] === S.turn)) { S.win = S.turn; S.line = LINES[i]; } if (!S.win && S.n === 64) S.win = 3; S.turn = 3 - S.turn; return c; }
function undo(S) { if (!S.log.length) return; const p = S.log.pop(); S.h[p]--; S.b[p + S.h[p] * 16] = 0; S.n--; S.turn = 3 - S.turn; S.win = 0; S.line = null; }
const WORTH = [0, 1, 7, 60, 1e5];
/* The computer looks ahead, keeping count of how full each line is. */
function think(S, depth, slip, rnd) {
  const b = S.b.slice(), h = S.h.slice(), cnt = [0, new Int8Array(LINES.length), new Int8Array(LINES.length)]; let sc = 0; const val = i => { const a = cnt[1][i], c = cnt[2][i]; return a && c ? 0 : WORTH[a] - WORTH[c]; }; LINES.forEach((l, i) => { l.forEach(c => { if (b[c]) cnt[b[c]][i]++; }); sc += val(i); });
  const put = (p, who) => { const c = p + h[p]++ * 16; b[c] = who; let w = 0; for (const i of BY[c]) { sc -= val(i); cnt[who][i]++; sc += val(i); if (cnt[who][i] === 4) w = 1; } return w; }, take = (p, who) => { const c = p + --h[p] * 16; b[c] = 0; for (const i of BY[c]) { sc -= val(i); cnt[who][i]--; sc += val(i); } };
  const ORDER = [5, 6, 9, 10, 0, 3, 12, 15, 1, 2, 4, 7, 8, 11, 13, 14], me = S.turn;
  const look = (d, who, lo, hi) => { let any = 0, best = -1e9; for (const p of ORDER) { if (h[p] > 3) continue; any = 1; const w = put(p, who), v = w ? 1e6 + d : d <= 1 ? (who === 1 ? sc : -sc) : -look(d - 1, 3 - who, -hi, -lo); take(p, who); if (v > best) best = v; if (v > lo) lo = v; if (lo >= hi) break; } return any ? best : 0; };
  const all = []; for (const p of ORDER) { if (h[p] > 3) continue; const w = put(p, me), v = w ? 2e6 : depth <= 1 ? (me === 1 ? sc : -sc) : -look(depth - 1, 3 - me, -1e9, 1e9); take(p, me); all.push([p, v + rnd() * 3]); }
  all.sort((a, b) => b[1] - a[1]); if (slip && all.length > 1 && all[0][1] < 1e6 && rnd() < slip) return all[1 + (rnd() * Math.min(3, all.length - 1) | 0)][0]; return all[0][0];
}
root.Satay = { LINES, create, play, undo, think, cell };
if (typeof module !== 'undefined') module.exports = root.Satay;
})(typeof window !== 'undefined' ? window : globalThis);
