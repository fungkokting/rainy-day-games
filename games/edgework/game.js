/* Screen, input, sound and saving. The rules live in engine.js. */
(function () {
'use strict';
const E = Edge, A = Art, $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d'), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NIGHT_SAY = ['Everything the lake ever took is walking home tonight.', 'They have started swimming under the ice to meet you.', 'No moon. Listen for the bell.', 'You can see straight down. Something can see up.'];

/* ---------- saving ---------- */
const KEY = 'edgework1';
let D = { run: null, daily: {}, best: 0, runs: 0, wins: 0, shoved: 0, ring: 0, far: 0, sunk: 0, winter: 0, topWinter: 0, skater: 'wren', learned: 0, seen: {}, sound: 1 };
try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
const UNLOCK = { wren: () => true, odd: () => D.shoved >= 8, marta: () => D.ring >= 3, juno: () => D.far >= 6 };
const HOW = { odd: () => `Sink 8 things by shoving them. ${Math.min(8, D.shoved)} so far.`, marta: () => 'Sink three things in one ring.', juno: () => 'Reach the third night, Long dark.' };

/* ---------- sound ---------- */
let ac = null, out = null, noiseBuf = null;
function audio() {
  if (ac || !D.sound) { if (ac && ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const b = noiseBuf.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4; v.gain.value = .035; l.frequency.value = .09; lg.gain.value = 190; l.connect(lg).connect(f.frequency); n.connect(f).connect(v).connect(out); n.start(); l.start();
  } catch (e) { ac = null; }
}
function noise(d, f0, f1, vol, type, q) {
  if (!ac || !D.sound) return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  n.buffer = noiseBuf; f.type = type || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(f).connect(v).connect(out); n.start(t, Math.random()); n.stop(t + d);
}
function tone(f0, f1, d, vol, type, at) {
  if (!ac || !D.sound) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), v = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(out); o.start(t); o.stop(t + d + .02);
}
const SFX = {
  slide: n => noise(.1 + n * .055, 2600, 5200, .16, 'bandpass', 2.4), crack: () => { noise(.09, 5000, 900, .5, 'highpass'); noise(.5, 900, 120, .5, 'lowpass'); tone(150, 42, .4, .5); },
  splash: () => { noise(.45, 1500, 260, .34, 'bandpass', .7); tone(420, 90, .3, .16); }, thud: () => { tone(170, 60, .14, .5, 'triangle'); noise(.07, 900, 300, .3); },
  swing: () => noise(.13, 700, 1900, .16, 'bandpass', 1.5), hurt: () => { tone(230, 70, .3, .5, 'sawtooth'); noise(.15, 600, 200, .4); }, heal: () => { tone(520, 540, .2, .14); tone(780, 800, .3, .12, 'sine', .09); },
  ring: n => { for (let i = 0; i <= n; i++) tone([392, 494, 587, 784, 988, 1175][Math.min(i, 5)], [392, 494, 587, 784, 988, 1175][Math.min(i, 5)], .5, .13, 'triangle', .05 + i * .08); }, tick: () => tone(900, 880, .03, .04, 'square'), win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, f, .7, .15, 'triangle', i * .13)), lose: () => [330, 262, 196, 131].forEach((f, i) => tone(f, f * .98, .6, .16, 'triangle', i * .18))
};
const buzz = p => { if (D.sound && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

/* ---------- view ---------- */
let S = null, prev = null, mode = 'title', vw = 0, vh = 0, dpr = 1, bg = null, bgKey = '', L = { x: 0, y: 0, s: 50 };
let V = null, busy = false, aim = null, shake = 0, parts = [], floats = [], T = 0, sayText = '', tut = -1, flashT = 0;
const night = () => S ? (S.tut ? 0 : S.rink / 3 | 0) : 0;
const at = (x, y) => [L.x + (x + .5) * L.s, L.y + (y + .5) * L.s];
const cell = c => at(c % 7, c / 7 | 0);

function size() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr;
  const top = $('hud').querySelector('header').offsetHeight || 60, bot = $('hud').querySelector('footer').offsetHeight || 110, pt = parseFloat(getComputedStyle($('hud')).paddingTop) || 10, pb = parseFloat(getComputedStyle($('hud')).paddingBottom) || 14;
  const room = vh - top - bot - pt - pb; L.s = Math.floor(Math.min((vw - 22) / 7.3, room / 9.45, 92)); L.x = Math.round((vw - L.s * 7) / 2); L.y = Math.round(top + pt + (room - L.s * 9) / 2); L.top = top + pt; L.bot = vh - bot - pb; bgKey = '';
}
addEventListener('resize', size);

function sync() {
  V = { x: S.x, y: S.y, lx: 0, ly: 0, trail: S.trail.slice(), hot: E.danger(S), water: {}, foes: S.foes.map(f => ({ id: f.id, k: f.k, x: f.x, y: f.y, d: f.d, st: f.st, arm: f.arm, lives: f.lives, o: 1 })), old: V ? V.water : {} };
  S.water.forEach((w, i) => { if (w) V.water[i] = { o: 1, w }; });
}
function theme() {
  const P = A.PAL[night()], r = document.documentElement.style; r.setProperty('--bank', P.bank); r.setProperty('--ice', P.ice); r.setProperty('--ink', night() === 3 ? '#020d12' : P.water); document.body.classList.toggle('dark', !!S && night() === 3);
}
const heart = on => `<svg viewBox="0 0 24 22"><path d="M12 21C5 15 1 11 1 6.500A5.500 5.500 0 0 1 12 4.500 5.500 5.500 0 0 1 23 6.500C23 11 19 15 12 21z" fill="${on ? '#ffcf1a' : 'none'}" stroke="${on ? '#ffcf1a' : '#ffffff90'}" stroke-width="2"/></svg>`;
function hud() {
  if (!S) return;
  $('hearts').innerHTML = Array.from({ length: S.max }, (_, i) => heart(i < S.hp)).join(''); $('hearts').setAttribute('aria-label', `${S.hp} of ${S.max} hearts`);
  const left = E.dawnAt(S) - S.turn, more = S.queue.length;
  $('where').textContent = S.tut ? `Lesson ${S.tut} of 3` : `${E.NIGHTS[night()].name}, rink ${S.rink % 3 + 1} · ${left > 0 ? `dawn in ${left}` : 'past dawn'}${more ? ` · ${more} to come` : ''}`;
  $('score').textContent = S.tut ? '' : S.score.toLocaleString(); const len = S.trail.length - 1, max = E.lineMax(S);
  $('line').querySelector('i').style.width = len / max * 100 + '%'; $('line').querySelector('span').textContent = `Line ${len} of ${max}`;
  $('undo').disabled = busy || !prev || !S.undo; $('wait').disabled = busy;
}
function say(t) { if (t !== sayText) { sayText = t; $('say').textContent = t; } }
function idle() {
  if (tut >= 0) return say(['Drag any way to skate. Go right around the Drifter and back onto your own line.', 'Skate into a Drifter to shove it. The cracked patch is thin ice: it holds you, not them.', 'Red cells get hit right after you move, so finish somewhere clear. Sink them both.'][tut]);
  const n = S.foes.find(f => !D.seen[f.k]); if (n) { D.seen[n.k] = 1; save(); return say(`${E.FOES[n.k].name}. ${E.FOES[n.k].say}`); }
  if (S.free) return say('Free glide. Move again before anyone acts.');
  if (E.dawnAt(S) - S.turn === 5) return say(S.rink === 11 ? 'Dawn is close. After it, the cold takes a heart every five turns.' : 'Five turns to dawn. If anything is still up, it costs a heart and the upgrade.');
  say('');
}

/* ---------- playing a turn ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
function tween(ms, f) { if (calm) ms *= .4; return new Promise(r => { const t0 = performance.now(); (function k() { const p = Math.min(1, (performance.now() - t0) / ms); f(p); p < 1 ? requestAnimationFrame(k) : r(); })(); }); }
const ease = p => 1 - Math.pow(1 - p, 3), vf = i => V.foes.find(f => f.id === i);
function floatText(x, y, t, big) { floats.push({ x, y, t, big, a: 0 }); }
function spray(px, py, n, col, v) { if (calm) n = n / 3 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = (.3 + Math.random()) * v; parts.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, r: 1 + Math.random() * 2.6, col }); } }
function breakIce(cells) {
  const P = A.PAL[night()];
  for (const c of cells) { V.water[c] = { o: 0, w: 4 }; const [x, y] = cell(c), q = L.s / 2; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4 + Math.random() * .5; parts.push({ shard: 1, x: x + Math.cos(a) * q * .5, y: y + Math.sin(a) * q * .5, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, rot: a, vr: (Math.random() - .5) * 3, l: 1, r: q * (.5 + Math.random() * .35), col: Math.random() > .4 ? P.ice2 : '#fff' }); } }
}

async function animate(ev) {
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], f = e.id && vf(e.id);
    if (e.t === 'go') {
      let n = 0; for (let j = i; ev[j] && ev[j].t === 'go'; j++) n++; if (!ev[i - 1] || ev[i - 1].t !== 'go') SFX.slide(n);
      const x0 = V.x, y0 = V.y, dx = Math.sign(e.x - x0), dy = Math.sign(e.y - y0); V.lx = dx; V.ly = dy; V.move = 1; const [px, py] = at(x0, y0); spray(px, py + L.s * .3, 4, '#ffffff', 40);
      await tween(46 * Math.max(1, e.n), p => { V.x = x0 + (e.x - x0) * p; V.y = y0 + (e.y - y0) * p; }); if (!ev[i + 1] || ev[i + 1].t !== 'ring') V.trail = e.trail; if (!ev[i + 1] || ev[i + 1].t !== 'go') { V.lx = V.ly = 0; V.move = 0; }
    } else if (e.t === 'ring') {
      V.lx = V.ly = 0; V.loop = e.loop; flashT = 1; buzz(e.n ? [20, 40, 50] : 15); await tween(130, p => { V.loopA = p; });
      SFX.crack(); SFX.ring(e.n); shake = 5 + e.cells.length * .5 + e.n * 3; breakIce(e.cells); V.trail = [E.id(e.x, e.y)]; V.loop = null;
      if (e.n > 1) { let mx = 0, my = 0; e.cells.forEach(c => { mx += c % 7; my += c / 7 | 0; }); floatText(mx / e.cells.length, my / e.cells.length, `${e.n} at once +${e.bonus}`, 1); }
      const down = ev.filter((o, j) => j > i && o.t === 'sink' && o.how === 'ring').map(o => vf(o.id)); await tween(380, p => { e.cells.forEach(c => { V.water[c].o = Math.min(1, p * 2.4); }); down.forEach(o => { if (o) { o.o = 1 - p; o.dip = p; } }); });
    } else if (e.t === 'crack') { SFX.crack(); shake = 5; breakIce(e.cells); e.cells.forEach(c => { V.water[c].o = 1; }); }
    else if (e.t === 'sink') { SFX.splash(); const [px, py] = at(e.x, e.y); spray(px, py, 16, '#ffffff', 110); if (f) { if (e.how !== 'ring') await tween(300, p => { f.o = 1 - p; f.dip = p; }); V.foes = V.foes.filter(o => o !== f); } if (e.k !== 'ferryman' || !S.marks.some(m => m.k === 'ferryman')) floatText(e.x, e.y, '+' + E.FOES[e.k].pts); }
    else if (e.t === 'shove') { SFX.thud(); buzz(18); shake = 4; const [a, b] = E.DIRS[e.d]; if (e.firm || (e.x === e.x0 && e.y === e.y0)) await tween(140, p => { const k = Math.sin(p * Math.PI) * .16; V.ox = a * k; V.oy = b * k; if (f) { f.x = e.x0 + a * k * .5; f.y = e.y0 + b * k * .5; } }); else await tween(150, p => { const q = ease(p), k = Math.sin(p * Math.PI) * .3; V.ox = a * k; V.oy = b * k; if (f) { f.x = e.x0 + (e.x - e.x0) * q; f.y = e.y0 + (e.y - e.y0) * q; } }); V.ox = V.oy = 0; }
    else if (e.t === 'mine') { V.hot = {}; e.hot.forEach(c => { V.hot[c] = 1; }); await wait(60); }
    else if (e.t === 'hit') { const g2 = [e]; while (ev[i + 1] && ev[i + 1].t === 'hit') g2.push(ev[++i]); SFX.swing(); V.strike = [].concat(...g2.map(o => o.cells)); await tween(170, p => { V.sa = 1 - p; g2.forEach(o => { const k = vf(o.id); if (k) k.jab = Math.sin(p * Math.PI); }); }); V.strike = null; }
    else if (e.t === 'charge') { SFX.swing(); await tween(210, p => { if (f) { f.x = e.x0 + (e.x - e.x0) * p * p; f.y = e.y0 + (e.y - e.y0) * p * p; } }); }
    else if (e.t === 'hurt') { SFX.hurt(); buzz([60, 40, 60]); shake = 14; V.ouch = 1; const [px, py] = at(V.x, V.y); spray(px, py, 18, A.RED, 130); await tween(260, p => { V.ouch = 1 - p; }); hud(); }
    else if (e.t === 'charm') { SFX.heal(); floatText(V.x, V.y, 'Charm held'); }
    else if (e.t === 'heal') { SFX.heal(); floatText(V.x, V.y - .4, '+1 heart'); hud(); }
    else if (e.t === 'stun') { if (f) { f.st = 1; f.arm = 0; } }
    else if (e.t === 'walk') { const all = [e]; while (ev[i + 1] && 'walk scrape'.includes(ev[i + 1].t)) { i++; if (ev[i].t === 'walk') all.push(ev[i]); else { V.trail = ev[i].trail; noise(.12, 3000, 1500, .2); } } V.hot = {}; await tween(190, p => { const q = ease(p); all.forEach(o => { const k = vf(o.id); if (k) { k.x = o.x0 + (o.x - o.x0) * q; k.y = o.y0 + (o.y - o.y0) * q; } }); }); }
    else if (e.t === 'scrape') { V.trail = e.trail; noise(.12, 3000, 1500, .2); }
    else if (e.t === 'mend') { e.cells.forEach(c => { delete V.water[c]; }); noise(.2, 1800, 4200, .15); }
    else if (e.t === 'rise') { SFX.splash(); const n = { id: e.id, k: e.k, x: e.x, y: e.y, d: 2, st: 0, o: 0 }; V.foes.push(n); const [px, py] = at(e.x, e.y); spray(px, py, 10, '#ffffff', 80); await tween(170, p => { n.o = p; n.dip = 1 - p; }); n.dip = 0; }
    else if (e.t === 'dawn') { V.dawn = 0; SFX.lose(); buzz(80); say(e.n ? 'Dawn. The rest go under on their own.' : 'Dawn.'); await tween(700, p => { V.dawn = p; V.foes.forEach(o => { o.o = 1 - p; o.dip = p; }); }); V.foes = []; }
    else if (e.t === 'cold') { SFX.hurt(); shake = 6; floatText(V.x, V.y, 'Cold: -1 heart', 1); await wait(250); }
  }
}

async function go(d, n) {
  if (busy || !S || S.over || S.clear || mode !== 'play') return;
  const before = JSON.stringify(S), ev = E.act(S, d, n); if (!ev) return;
  aim = null; busy = true; say(''); prev = before; $('undo').disabled = $('wait').disabled = true;
  if (tut < 0) { D.run = S.over ? null : JSON.stringify(S); save(); }
  const mine = S; await animate(ev); if (S !== mine) { return; }
  busy = false; sync(); hud(); idle();
  if (S.over === 1) return tut >= 0 ? lesson(tut) : lose();
  if (S.clear) return tut >= 0 ? taught() : S.over === 2 ? win() : cleared();
}
function undo() { if (busy || !prev || !S.undo) return; const u = S.undo; S = JSON.parse(prev); S.undo = u - 1; prev = null; D.run = tut < 0 ? JSON.stringify(S) : D.run; save(); aim = null; V = null; sync(); hud(); SFX.tick(); say(tut >= 0 ? '' : 'Taken back. One per rink.'); if (tut >= 0) idle(); }

/* ---------- aiming ---------- */
function setAim(d, n) {
  if (d < 0 || busy || !S || S.clear || S.over) { aim = null; return; }
  const max = E.range(S, d); n = Math.max(1, Math.min(n, max)); if (!max) { aim = null; return say('No room that way.'); }
  if (aim && aim.d === d && aim.n === n) return;
  const p = E.preview(S, d, n); aim = { d, n, max, p }; SFX.tick();
  const bits = []; if (p.ring) bits.push(`Breaks ${p.ring.cells.length} ${p.ring.cells.length === 1 ? 'cell' : 'cells'}${p.sunk.length ? `, sinks ${p.sunk.length}` : ', sinks nothing'}`); else if (p.sunk.length) bits.push('Shoves it under'); else if (p.shove) bits.push(p.shove.firm ? 'It will not budge' : p.shove.bump ? 'Shove, and stun' : 'Shove');
  if (p.hit) bits.push(S.charm ? 'you get hit, the charm holds' : 'you get hit'); say(bits.length ? bits.join('. ') + '.' : tut >= 0 ? sayText : '');
}
function fromPoint(px, py) { const x = Math.floor((px - L.x) / L.s), y = Math.floor((py - L.y) / L.s); if (x < 0 || y < 0 || x > 6 || y > 8) return null; const dx = x - S.x, dy = y - S.y; return { x, y, d: dx && dy || !dx && !dy ? -1 : dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0, n: Math.abs(dx + dy) }; }
let drag = null;
cv.addEventListener('pointerdown', e => { audio(); if (mode !== 'play') return; drag = { x: e.clientX, y: e.clientY, on: 0, touch: e.pointerType !== 'mouse', id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => {
  if (mode !== 'play' || busy) return;
  if (!drag) { if (e.pointerType === 'mouse') { const q = fromPoint(e.clientX, e.clientY); if (q && q.d >= 0) { if (E.range(S, q.d)) setAim(q.d, q.n); } else if (aim) { aim = null; idle(); } } return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, m = Math.max(Math.abs(dx), Math.abs(dy));
  if (m > 16) { drag.on = 1; setAim(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0), Math.round(m / (L.s * .8))); } else if (drag.on && aim) { aim = null; idle(); }
});
function up(e) {
  if (!drag) return; const q = drag; drag = null; if (mode !== 'play' || busy) return;
  if (q.on) { if (aim) go(aim.d, aim.n); return; }
  const c = fromPoint(e.clientX, e.clientY); if (!c) { aim = null; return idle(); }
  const f = E.foeAt(S, c.x, c.y); if (c.d >= 0) { const was = aim && aim.d === c.d && aim.n === Math.min(c.n, aim.max); if (aim && was || !q.touch) { setAim(c.d, c.n); if (aim) return go(aim.d, aim.n); } setAim(c.d, c.n); if (aim && !f && !sayText) say('Tap again to go.'); } else aim = null;
  if (f) say(`${E.FOES[f.k].name}. ${E.FOES[f.k].say}`); else if (!aim) idle();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; aim = null; });
addEventListener('keydown', e => {
  const k = e.key, d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[k.length === 1 ? k.toLowerCase() : k];
  if (mode !== 'play') { if (k === 'Escape' && mode === 'pause') resume(); return; }
  if (e.target.closest && e.target.closest('button') && (k === 'Enter' || k === ' ')) return;
  audio();
  if (d !== undefined) { e.preventDefault(); if (busy) return; if (aim && aim.d === d) setAim(d, e.shiftKey ? 9 : aim.n + 1); else if (aim && aim.d === (d + 2) % 4 && aim.n > 1) setAim(aim.d, aim.n - 1); else setAim(d, e.shiftKey ? 9 : 1); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (aim) go(aim.d, aim.n); }
  else if (k === '.') go(0, 0); else if (k.toLowerCase() === 'u') undo();
  else if (k === 'Escape' || k.toLowerCase() === 'p') { if (aim) { aim = null; idle(); } else pause(); }
});

/* ---------- drawing ---------- */
function cellsPath(cells, r, grow) {
  const s = L.s, on = new Set(cells); g.beginPath();
  for (const c of on) { const x = L.x + c % 7 * s, y = L.y + (c / 7 | 0) * s, i = 3 - grow; g.roundRect(x + i, y + i, s - 2 * i, s - 2 * i, r); if (c % 7 < 6 && on.has(c + 1)) g.rect(x + s - r - 4, y + i, 2 * r + 8, s - 2 * i); if (on.has(c + 7)) g.rect(x + i, y + s - r - 4, s - 2 * i, 2 * r + 8); if (c % 7 < 6 && on.has(c + 1) && on.has(c + 7) && on.has(c + 8)) g.rect(x + s - r - 4, y + s - r - 4, 2 * r + 8, 2 * r + 8); }
}
let hatch = null;
function hatching() { if (hatch) return hatch; const c = document.createElement('canvas'); c.width = c.height = 12; const h = c.getContext('2d'); h.strokeStyle = A.RED; h.lineWidth = 3.4; h.beginPath(); for (const o of [-12, 0, 12]) { h.moveTo(o - 2, 14); h.lineTo(o + 14, -2); } h.stroke(); return hatch = g.createPattern(c, 'repeat'); }
function figure(x, y, f) { const [px, py] = at(x, y); g.save(); g.translate(px, py); g.scale(L.s, L.s); f(); g.restore(); }
function polyline(pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); }

function board(dt) {
  const n = night(), P = A.PAL[n], s = L.s, key = [n, S.rink, S.tut, S.cells.join(''), vw, vh, L.s, L.y].join();
  if (key !== bgKey) { bgKey = key; bg = A.lake(vw, vh, dpr, L, S, n, S.rink * 91 + n + 5); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0);
  const k = calm ? 0 : shake; g.setTransform(dpr, 0, 0, dpr, (Math.random() - .5) * k * dpr, (Math.random() - .5) * k * dpr); shake *= Math.pow(.004, dt); if (shake < .3) shake = 0;

  const wet = Object.keys(V.water).map(Number).filter(c => S.cells[c] !== 1);
  if (wet.length) {
    g.globalAlpha = Math.min(1, ...wet.map(c => V.water[c].o || .01)); const solid = wet.filter(c => V.water[c].o >= 1), fresh = wet.filter(c => V.water[c].o < 1);
    for (const [set, a] of [[solid, 1], [fresh, fresh.length ? V.water[fresh[0]].o : 1]]) if (set.length) { g.globalAlpha = a; g.fillStyle = '#ffffffd0'; cellsPath(set, 11, 2.5); g.fill(); g.fillStyle = P.water; cellsPath(set, 9, 0); g.fill(); g.save(); g.clip(); g.strokeStyle = P.ice; g.lineWidth = 1.2; for (const c of set) { const [x, y] = cell(c); g.globalAlpha = a * .28; g.beginPath(); for (let i = -1; i < 2; i += 2) { const w = Math.sin(T * 1.6 + c + i) * 4; g.moveTo(x - s * .26 + w, y + i * s * .2); g.quadraticCurveTo(x + w, y + i * s * .2 - 5, x + s * .22 + w, y + i * s * .2); } g.stroke(); if (V.water[c].w === 1) { g.globalAlpha = .5; g.fillStyle = P.ice2; g.fillRect(x - s / 2, y - s / 2, s, s); } } g.restore(); }
    g.globalAlpha = 1;
  }

  for (const m of S.marks) if (m.x >= 0 && !busy) { g.globalAlpha = .3 + Math.sin(T * 4) * .1; const [x, y] = at(m.x, m.y); g.fillStyle = P.water; A.dot(g, x, y + s * .08, s * .42, s * .36); g.globalAlpha = .55; figure(m.x, m.y, () => { g.scale(.72, .72); A.foe(g, m.k, n, T, { d: 1, id: 0 }); }); g.globalAlpha = .8; g.strokeStyle = P.line; g.lineWidth = 1.5; g.setLineDash([4, 5]); g.beginPath(); g.ellipse(x, y + s * .08, s * .43, s * .37, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }

  const hot = Object.keys(V.hot).map(Number);
  const red = n === 3 ? '#ff4766' : A.RED; for (const c of hot) { const x = L.x + c % 7 * s, y = L.y + (c / 7 | 0) * s; g.fillStyle = red; g.globalAlpha = .24; g.beginPath(); g.roundRect(x + 3, y + 3, s - 6, s - 6, 7); g.fill(); g.globalAlpha = .62; g.fillStyle = hatching(); g.fill(); g.globalAlpha = 1; g.strokeStyle = red; g.lineWidth = 2.2; g.stroke(); }
  if (V.strike) { g.fillStyle = A.RED; g.globalAlpha = V.sa; for (const c of V.strike) { const x = L.x + c % 7 * s, y = L.y + (c / 7 | 0) * s; g.fillRect(x + 2, y + 2, s - 4, s - 4); } g.globalAlpha = 1; }

  const line = V.trail.map(cell); if (V.move) line.push(at(V.x, V.y));
  if (line.length > 1) { g.lineJoin = g.lineCap = 'round'; const max = E.lineMax(S), old = Math.max(0, V.trail.length - 1 - max + 3); for (const [w, col] of [[8, n === 3 ? '#062028' : '#ffffffb0'], [3.4, P.line]]) { g.strokeStyle = col; g.lineWidth = w; if (old) { g.globalAlpha = .45; polyline(line.slice(0, old + 1)); g.stroke(); g.globalAlpha = 1; } polyline(line.slice(old)); g.stroke(); } }
  if (V.loop) { g.strokeStyle = '#fff'; g.lineWidth = 4 + V.loopA * 7; g.lineJoin = 'round'; polyline(V.loop.map(cell)); g.closePath(); g.stroke(); }

  if (!busy && !S.clear && !S.over) {
    if (aim) {
      const p = aim.p, [tx, ty] = at(p.x, p.y); if (p.ring) { g.globalAlpha = .45 + Math.sin(T * 7) * .1; g.fillStyle = P.water; cellsPath(p.ring.cells, 9, 0); g.fill(); g.globalAlpha = 1; }
      g.strokeStyle = n === 3 ? '#fff' : P.water; g.lineWidth = 3; g.setLineDash([7, 6]); g.lineDashOffset = -T * 40; polyline([at(S.x, S.y), [tx, ty]]); g.stroke(); g.setLineDash([]);
      if (p.shove) { const [a, b] = E.DIRS[aim.d], f = S.foes.find(o => o.id === p.shove.id), [fx, fy] = at(f.x + a * .5, f.y + b * .5); g.save(); g.translate(fx, fy); g.rotate(Math.atan2(b, a)); g.fillStyle = A.COAT[S.skater]; g.strokeStyle = '#1b1410'; g.lineWidth = 2; A.path(g, [[-7, -9], [9, 0], [-7, 9]]); g.stroke(); g.fill(); g.restore(); }
      g.lineWidth = 4; g.strokeStyle = p.hit ? A.RED : '#fff'; g.fillStyle = p.hit ? A.RED + '66' : '#ffffff55'; g.beginPath(); g.arc(tx, ty, s * .36, 0, TAU); g.fill(); g.stroke(); if (p.hit) { g.lineWidth = 5; g.beginPath(); g.moveTo(tx - 8, ty - 8); g.lineTo(tx + 8, ty + 8); g.moveTo(tx + 8, ty - 8); g.lineTo(tx - 8, ty + 8); g.stroke(); }
    } else { g.fillStyle = n === 3 ? '#fff' : P.water; g.globalAlpha = .5; for (let d = 0; d < 4; d++) for (let i = 1; i < 9; i++) { const x = S.x + E.DIRS[d][0] * i, y = S.y + E.DIRS[d][1] * i; if (x < 0 || y < 0 || x > 6 || y > 8 || S.cells[E.id(x, y)] === 1 || S.water[E.id(x, y)] || E.foeAt(S, x, y)) break; const [px, py] = at(x, y); A.dot(g, px, py, 2.6); } g.globalAlpha = 1; }
  }

  const all = V.foes.map(f => ({ y: f.y, f })); all.push({ y: V.y + .01, me: 1 }); all.sort((a, b) => a.y - b.y);
  const doomed = aim && !busy ? aim.p.sunk : [];
  for (const o of all) {
    if (o.me) figure(V.x + (V.ox || 0), V.y + (V.oy || 0) - .06, () => { if (V.ouch) { g.globalAlpha = .5 + .5 * Math.cos(V.ouch * 20); } A.skater(g, S.skater, V.lx, V.ly, T); g.globalAlpha = 1; });
    else { const f = o.f; figure(f.x, f.y + (f.dip || 0) * .3 - .04, () => { g.globalAlpha = f.o * (f.st ? .62 : 1); const z = 1 - (f.dip || 0) * .4 + (f.jab || 0) * .14; g.scale(z, z); if (f.dip) g.rotate(f.dip * .5); if (doomed.includes(f.id)) g.rotate(Math.sin(T * 22) * .07); A.foe(g, f.k, n, T, f);
      if (f.st) { g.fillStyle = '#fff'; g.strokeStyle = P.water; g.lineWidth = .03; for (let i = 0; i < 3; i++) { const a = T * 4 + i * TAU / 3; g.beginPath(); g.arc(Math.cos(a) * .22, -.5 + Math.sin(a) * .07, .045, 0, TAU); g.stroke(); g.fill(); } }
      if (f.lives) { for (let i = 0; i < f.lives; i++) { g.fillStyle = '#1b1410'; A.dot(g, (i - (f.lives - 1) / 2) * .17, -.74, .075); g.fillStyle = '#ffcf1a'; A.dot(g, (i - (f.lives - 1) / 2) * .17, -.74, .052); } } g.globalAlpha = 1; }); }
  }
  effects(dt);
  if (V.dawn) { g.globalAlpha = V.dawn * .5; g.fillStyle = '#ffe08a'; g.fillRect(-20, -20, vw + 40, vh + 40); g.globalAlpha = 1; }
}
function effects(dt) {
  parts = parts.filter(p => (p.l -= dt * (p.shard ? 1.15 : 2)) > 0);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.col; if (p.shard) { p.rot += p.vr * dt; const r = p.r * (.45 + p.l * .55); g.globalAlpha = Math.min(1, p.l * 1.6); g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, .55 + p.l * .45); A.path(g, [[-r, -r * .7], [r * .8, -r * .9], [r, r * .6], [-r * .4, r]]); g.fill(); g.restore(); } else { p.vx *= .94; p.vy *= .94; g.globalAlpha = p.l; A.dot(g, p.x, p.y, p.r); } }
  g.globalAlpha = 1; floats = floats.filter(f => (f.a += dt * .8) < 1); g.textAlign = 'center'; g.lineJoin = 'round';
  for (const f of floats) { const [x, y] = at(f.x, f.y); g.font = `700 ${f.big ? 26 : 19}px "Familjen Grotesk",system-ui,sans-serif`; const w = g.measureText(f.t).width / 2 + 8, px = Math.max(w, Math.min(vw - w, x)); g.globalAlpha = Math.min(1, (1 - f.a) * 3); g.strokeStyle = '#14100c'; g.lineWidth = 5; g.fillStyle = '#ffcf1a'; const py = y - L.s * .5 - ease(f.a) * 30; g.strokeText(f.t, px, py); g.fillText(f.t, px, py); } g.globalAlpha = 1;
}

/* Title: one skater, one ring, over and over. */
let ta = 0, tc = 0, tbg = null, tbk = '';
function titleScene(dt) {
  const P = A.PAL[0], wide = vw >= 900, top = $('title').querySelector('p').getBoundingClientRect().bottom, gap = $('play').getBoundingClientRect().top - top, cx = wide ? vw * .7 : vw * .56, cy = wide ? vh * .5 : top + gap * .6, rx = wide ? Math.min(vw * .22, vh * .42) : vw * .31, ry = wide ? rx * .72 : Math.min(vw * .27, gap * .27), z = wide ? Math.min(170, vh * .22) : Math.min(100, gap * .3);
  if (tbk !== vw + ',' + vh) { tbk = vw + ',' + vh; const s = Math.max(vw, vh) / 6; tbg = A.lake(vw, vh, dpr, { x: (vw - s * 7) / 2, y: (vh - s * 9) / 2, s }, null, 0, 12); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tbg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  tc += calm ? 0 : dt; const lap = 3.4, p = tc % 7, a = calm ? 4.6 : Math.min(1, p / lap) * TAU, hole = calm ? 0 : p > lap ? Math.min(1, (p - lap) * 3) * Math.min(1, (7 - p) * 1.5) : 0, s0 = -2.4, pos = t => [cx + Math.cos(s0 + t) * rx, cy + Math.sin(s0 + t) * ry];
  if (hole) { const N = 26, q = k => { g.beginPath(); for (let i = 0; i < N; i++) { const t = i / N * TAU, j = k * (i % 2 ? .97 : .89); g.lineTo(cx + Math.cos(t) * rx * j, cy + Math.sin(t) * ry * j); } g.closePath(); }; g.globalAlpha = hole; g.fillStyle = '#fff'; q(1.03); g.fill(); g.fillStyle = P.water; q(.99); g.fill(); g.globalAlpha = 1; }
  const pts = []; for (let t = 0; t <= a; t += .06) pts.push(pos(t)); pts.push(pos(a)); g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[13, '#ffffffc0'], [5, P.line]]) { g.strokeStyle = c; g.lineWidth = w; polyline(pts); g.stroke(); }
  const put = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); }, sinkA = hole ? Math.max(0, 1 - (p - lap) * 2.2) : p < .6 ? p / .6 : 1;
  const [sx, sy] = pos(a), me = () => put(sx, sy - z * .3, z, () => A.skater(g, D.skater, p < lap && !calm ? -Math.sin(s0 + a) : 0, p < lap && !calm ? Math.cos(s0 + a) : 0, T));
  if (sy < cy) me(); g.globalAlpha = sinkA; [['drifter', -.42, .05], ['lampman', .02, -.2], ['drifter', .42, .15]].forEach(([k, x, y], i) => put(cx + x * rx, cy + y * ry - z * .2 + (1 - sinkA) * z * .3, z * (.6 + sinkA * .4), () => A.foe(g, k, 0, T, { d: 1, id: i }))); g.globalAlpha = 1; if (sy >= cy) me();
}
let last = 0;
function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; T += dt; if (S && V) board(dt); else titleScene(dt); requestAnimationFrame(frame); }

/* ---------- screens ---------- */
function sheet(html, m) { mode = m || 'sheet'; aim = null; $('box').innerHTML = html; $('sheet').hidden = false; $('sheet').scrollTop = 0; $('box').focus({ preventScroll: true }); }
const shut = () => { $('sheet').hidden = true; };
const on = (sel, f) => $('box').querySelectorAll(sel).forEach((b, i) => b.addEventListener('click', () => { audio(); f(b, i); }));
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

function title() {
  S = V = prev = null; tut = -1; busy = false; mode = 'title'; parts = []; floats = []; shut(); theme(); document.documentElement.style.setProperty('--bank', A.PAL[0].ice); $('hud').hidden = true; $('title').hidden = false;
  $('play').textContent = D.run ? 'Continue your run' : 'Play'; $('snd').textContent = D.sound ? 'Sound on' : 'Sound off';
  const t = D.daily[today()]; $('daily').textContent = t ? `Daily run: ${t.toLocaleString()}` : 'Daily run'; $('stat').textContent = D.runs ? `Best score ${D.best.toLocaleString()} · ${D.wins} of ${D.runs} runs won` : '';
}
function enter() { document.activeElement && document.activeElement.blur(); $('title').hidden = true; $('hud').hidden = false; shut(); mode = 'play'; busy = false; prev = null; V = null; parts = []; floats = []; theme(); sync(); hud(); size(); idle(); }
function start(o) {
  S = E.newRun(o); tut = -1; D.run = JSON.stringify(S); save(); enter(); intro();
}
function intro() { if (S.rink % 3) return; sheet(`<h2>${E.NIGHTS[night()].name}</h2><p>${NIGHT_SAY[night()]}</p><p><b>Three rinks.</b> ${S.rink === 9 ? 'The Ferryman is on the last one.' : 'Sink everything before dawn to earn an upgrade after each.'}</p><div class="row"><button class="go">Onto the ice</button></div>`); on('button', () => { shut(); mode = 'play'; size(); idle(); }); }
const seed = () => (Math.random() * 2 ** 31) | 0;
function play() { audio(); if (D.run) { try { S = JSON.parse(D.run); if (S.v !== 1) throw 0; tut = -1; enter(); if (S.clear) cleared(); else if (!S.turn) intro(); return; } catch (e) { D.run = null; } } if (!D.learned) return lesson(0); start({ skater: D.skater, winter: D.winter, seed: seed() }); }
function daily() { audio(); if (D.run) return ask('Start today’s run?', 'Your run in progress will be lost.', 'Start daily', () => { D.run = null; daily(); }); start({ skater: 'wren', winter: 0, seed: today() * 7, daily: today() }); }
function ask(h, p, yes, f) { sheet(`<h2>${h}</h2><p>${p}</p><div class="row"><button id="no">Keep playing</button><button id="yes" class="go">${yes}</button></div>`, 'ask'); on('#yes', f); on('#no', () => S ? resume() : title()); }

function lesson(n) { tut = n; S = E.lesson(n); enter(); }
function taught() {
  if (tut < 2) { const n = tut + 1; sheet(`<h2>${['Good ring', 'Good shove'][tut]}</h2><p>${['Whatever is inside when the ring closes goes under. The hole freezes over again in three turns.', 'Open water works too, so a ring you broke earlier can still catch something.'][tut]}</p><div class="row"><button class="go">Next</button></div>`); on('button', () => lesson(n)); }
  else { D.learned = 1; save(); sheet(`<h2>That’s all of it</h2><p>Your line fades from the far end once it gets too long. You can take back one move per rink. Tap anything on the ice to read what it does.</p><div class="row"><button class="go">Start the first night</button></div>`); on('button', () => D.run ? title() : start({ skater: D.skater, winter: D.winter, seed: seed() })); }
}
function bank() {
  if (S.banked) return; S.banked = 1; D.shoved += S.shoved; D.sunk += S.sunk; D.ring = Math.max(D.ring, S.best); D.far = Math.max(D.far, S.rink + (S.over === 2 ? 1 : 0)); D.best = Math.max(D.best, S.score); D.runs++; if (S.daily) D.daily[S.daily] = Math.max(D.daily[S.daily] || 0, S.score); D.run = null; save();
}
const locks = () => Object.keys(UNLOCK).filter(k => UNLOCK[k]());
const nums = () => `<div class="nums"><div><b>${S.score.toLocaleString()}</b>score</div><div><b>${S.sunk}</b>sunk</div><div><b>${S.best}</b>best ring</div><div><b>${S.turns}</b>turns</div></div>`;
const news = was => { const n = locks().filter(k => !was.includes(k)); return n.length ? `<p><b>New skater: ${n.map(k => E.SKATERS[k].name).join(' and ')}.</b></p>` : ''; };

function cleared() {
  if (S.late) { sheet(`<h2>Caught by dawn</h2><p>Some were still up, so you lost a heart and there is no upgrade this time. You have ${S.hp} of ${S.max} hearts.</p><div class="row"><button class="go">Next rink</button></div>`); return on('button', onward); }
  SFX.win(); if (!S.offer) { S.offer = E.offer(S); D.run = JSON.stringify(S); save(); }
  const rest = S.rink % 3 === 2 && S.hp < S.max, cards = S.offer.map(k => { const c = E.has(S, k), p = E.PERKS[k]; return `<button data-k="${k}">${A.svg(k)}<b>${p.name}${c ? `, level ${c + 1}` : ''}</b><span>${p.say}</span></button>`; }).join('') + (rest ? `<button data-k="rest">${A.svg('rest')}<b>Warm up instead</b><span>Heal to full before the next night.</span></button>` : '');
  sheet(`<h2>All under</h2><p>${S.hp} of ${S.max} hearts. Pick one to take with you.</p><div class="cards">${cards}</div>`);
  on('.cards button', b => { const k = b.dataset.k; k === 'rest' ? E.rest(S) : E.take(S, k); SFX.heal(); onward(); });
}
function onward() { delete S.offer; E.next(S); D.run = JSON.stringify(S); save(); enter(); intro(); }
function lose() {
  SFX.lose(); const can = S.undo > 0 && prev;
  const end = () => { const was = locks(); bank(); sheet(`<h2>The lake keeps you</h2><p>You reached ${E.NIGHTS[night()].name}, rink ${S.rink % 3 + 1}.</p>${nums()}${news(was)}<div class="row"><button id="t">Title</button><button id="r" class="go">Skate again</button></div>`); on('#t', title); on('#r', () => start({ skater: S.skater, winter: S.winter, seed: S.daily ? S.daily * 7 : seed(), daily: S.daily })); };
  if (!can) return end(); sheet(`<h2>Last heart gone</h2><p>You still have your take back for this rink.</p><div class="row"><button id="e">End the run</button><button id="b" class="go">Take back the move</button></div>`); on('#e', end); on('#b', () => { shut(); mode = 'play'; undo(); });
}
function win() {
  SFX.win(); const was = locks(), up = !S.daily && S.winter >= D.topWinter && S.winter < 5; D.wins++; if (up) D.topWinter = S.winter + 1; bank();
  sheet(`<h2>Morning</h2><p>The Ferryman goes down for the third time and takes his oar with him. The post gets through.</p>${nums()}${news(was)}${up ? `<p><b>Winter ${D.topWinter} is open.</b> ${E.WINTERS[D.topWinter - 1]}. Set it on the Skaters page.</p>` : ''}<div class="row"><button class="go">Title</button></div>`); on('button', title);
}
function pause() { if (busy) return; sheet(`<h2>Paused</h2><p>${tut >= 0 ? 'Learning the ropes.' : `Your run is saved on this device.`}</p><div class="foes">${Object.keys(S.perks).map(k => `<p style="margin:0"><b>${E.PERKS[k].name}${S.perks[k] > 1 ? ' ' + S.perks[k] : ''}.</b> ${E.PERKS[k].say}</p>`).join('')}</div><div class="row"><button id="s">Sound ${D.sound ? 'on' : 'off'}</button><button id="t">${tut >= 0 && !D.learned ? 'Skip the lessons' : 'Leave to title'}</button><button id="r" class="go">Back to the ice</button></div>`, 'pause'); on('#r', resume); on('#t', () => { if (tut >= 0 && !D.learned) { D.learned = 1; save(); start({ skater: D.skater, winter: D.winter, seed: seed() }); } else title(); }); on('#s', b => { sound(); b.textContent = D.sound ? 'Sound on' : 'Sound off'; }); }
function resume() { shut(); mode = 'play'; idle(); }
function sound() { D.sound = D.sound ? 0 : 1; save(); if (D.sound) { audio(); if (out) out.gain.value = .55; } else if (out) out.gain.value = 0; }
function who() {
  sheet(`<h2>Skaters</h2><p>${D.run ? 'Your choice applies to the next run you start.' : 'Who goes out tonight?'}</p><div class="cards">${Object.keys(E.SKATERS).map(k => { const o = UNLOCK[k](); return `<button data-k="${k}" ${o ? '' : 'disabled'} aria-pressed="${D.skater === k}"><b>${E.SKATERS[k].name}</b><span>${o ? E.SKATERS[k].say : HOW[k]()}</span></button>`; }).join('')}</div>${D.topWinter ? `<h3>Winter ${D.winter}</h3><p style="margin:0 0 8px">${D.winter ? E.WINTERS.slice(0, D.winter).join('. ') + '.' : 'The ordinary kind.'}</p><div class="step"><button id="m" aria-label="Easier" ${D.winter ? '' : 'disabled'}>−</button><button id="p" aria-label="Harder" ${D.winter < D.topWinter ? '' : 'disabled'}>+</button></div>` : ''}<div class="row"><button id="t" class="go">Done</button></div>`);
  $('box').querySelectorAll('.cards button').forEach(b => b.prepend(A.icon('skater', b.dataset.k))); on('.cards button', b => { D.skater = b.dataset.k; save(); who(); }); on('#m', () => { D.winter--; save(); who(); }); on('#p', () => { D.winter++; save(); who(); }); on('#t', title);
}
function guide() {
  sheet(`<h2>Field guide</h2><h3>Your turn</h3><p style="margin:0">Slide any distance in a straight line. Cross your own line to close a ring and break the ice inside. Skate into something to shove it one cell. Then every red cell gets hit, everything moves, and new red cells show.</p><h3>Controls</h3><p style="margin:0">Drag and let go, or tap a cell twice. With a mouse, click a cell. On a keyboard, arrows aim and Enter goes, Shift with an arrow aims all the way, full stop waits and U takes a move back.</p><h3>What walks out there</h3><div class="foes">${Object.keys(E.FOES).map(k => `<div data-k="${k}"><p style="margin:0"><b>${E.FOES[k].name}.</b> ${E.FOES[k].say}</p></div>`).join('')}</div><div class="row"><button id="l">Replay the lessons</button><button id="t" class="go">Done</button></div>`);
  $('box').querySelectorAll('.foes div').forEach(b => b.prepend(A.icon('foe', b.dataset.k))); on('#t', title); on('#l', () => lesson(0));
}
$('play').onclick = play; $('daily').onclick = daily; $('who').onclick = who; $('guide').onclick = guide; $('snd').onclick = () => { sound(); title(); };
$('pause').onclick = pause; $('undo').onclick = undo; $('wait').onclick = () => go(0, 0);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : D.sound && ac.resume(); });

window.Edgework = { get state() { return S; }, get busy() { return busy; }, get mode() { return mode; }, go, load(s) { S = s; tut = -1; enter(); } };
size(); title(); requestAnimationFrame(frame);
})();
