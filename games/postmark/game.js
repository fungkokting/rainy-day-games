/* Postmark on screen: three.js board, input and menus. Rules are in rules.js. */
(function () {
'use strict';
const $ = i => document.getElementById(i), T = THREE, cv = $('c'), COL = ['#fffaf2', '#e2263c', '#1f5fe0', '#17935a'];
const [D, save] = Kit.store('postmark1', { done: {}, at: 0, mute: 0, daily: {} }); Kit.mute(D.mute);
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 200); scene.background = new T.Color('#f59ab8');
scene.add(new T.HemisphereLight('#ffffff', '#f3a9c2', 2.1)); const sun = new T.DirectionalLight('#fff4e2', 2.3); sun.position.set(-5, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.normalBias = .03; scene.add(sun);
const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshLambertMaterial({ color: '#f59ab8' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.62; floor.receiveShadow = true; scene.add(floor);

/* ---------- painted textures ---------- */
function mark(g, k, x, y, r) { g.beginPath(); if (k === 1) g.arc(x, y, r, 0, 7); else if (k === 2) { const a = r * .38; g.rect(x - a, y - r, 2 * a, 2 * r); g.rect(x - r, y - a, 2 * r, 2 * a); } else { g.moveTo(x, y - r * 1.15); g.lineTo(x + r * 1.15, y); g.lineTo(x, y + r * 1.15); g.lineTo(x - r * 1.15, y); g.closePath(); } g.fill(); }
function tex(f) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); f(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const FACE = [0, 1, 2, 3].map(k => new T.MeshLambertMaterial({ map: tex(g => { g.fillStyle = k ? COL[k] : '#fffdf8'; g.fillRect(0, 0, 256, 256); if (k) { g.fillStyle = '#ffffffe8'; mark(g, k, 128, 128, 62); } else { g.strokeStyle = '#eedfd6'; g.lineWidth = 7; g.strokeRect(42, 42, 172, 172); } }) }));
const paint = (base, f) => new T.MeshLambertMaterial({ map: tex(g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); f && f(g); }) });
const TOP = { '#': paint('#fff0dc', g => { g.strokeStyle = '#f2d9bd'; g.lineWidth = 5; g.strokeRect(12, 12, 232, 232); }), '~': paint('#fff0dc', g => { g.fillStyle = '#7fd0ee'; g.beginPath(); g.ellipse(128, 132, 98, 80, .3, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.ellipse(120, 128, 58, 42, .3, 2.6, 4.6); g.stroke(); }) };
for (const c of 'RBG') { const k = Post.INK[c]; TOP[c] = paint('#4a2438', g => { g.fillStyle = COL[k]; g.beginPath(); g.roundRect(26, 26, 204, 204, 24); g.fill(); g.fillStyle = '#ffffff55'; mark(g, k, 128, 128, 50); }); }
const letter = (k, done) => paint('#fff0dc', g => { g.save(); g.translate(128, 128); g.rotate(-.06); g.fillStyle = done ? '#fff' : '#fffdfa'; g.shadowColor = '#0003'; g.shadowBlur = 10; g.fillRect(-108, -76, 216, 152); g.shadowBlur = 0; g.strokeStyle = '#d9b9a3'; g.lineWidth = 5; g.beginPath(); g.moveTo(-108, -76); g.lineTo(0, 14); g.lineTo(108, -76); g.stroke(); g.strokeRect(-108, -76, 216, 152); if (done) { g.fillStyle = COL[k]; mark(g, k, 0, 0, 58); g.fillStyle = '#fff'; mark(g, k, 0, 0, 30); } else { g.setLineDash([14, 10]); g.strokeStyle = COL[k]; g.lineWidth = 9; g.fillStyle = COL[k] + '33'; mark(g, k, 0, 0, 54); g.stroke(); } g.restore(); });
const LETTER = [0, 1, 2, 3].map(k => k ? [letter(k, 0), letter(k, 1)] : 0);
const side = new T.MeshLambertMaterial({ color: '#d85f8b' }), tileGeo = new T.BoxGeometry(.96, .5, .96), cubeGeo = new T.RoundedBoxGeometry(.9, .9, .9, 3, .09);

/* ---------- state ---------- */
let L = null, S = null, hist = [], rolls = 0, lv = 0, mode = 'title', tiles = new T.Group(), queue = [], anim = null, bits = [], hint = null, spin = 0, yaw = .42;
const cube = new T.Mesh(cubeGeo, Array(6).fill(FACE[0])), pivot = new T.Group(); cube.castShadow = true; scene.add(tiles, pivot); pivot.add(cube);
const arrow = new T.Mesh(new T.ConeGeometry(.2, .42, 4), new T.MeshBasicMaterial({ color: '#3a0f2a' })); arrow.visible = false; scene.add(arrow);
const at = (x, y) => [x - (L.w - 1) / 2, y - (L.h - 1) / 2];
function faces() { const f = S.f; cube.material = [f[3], f[5], f[0], f[1], f[4], f[2]].map(k => FACE[k]); }
function place() { const [x, z] = at(S.x, S.y); pivot.position.set(x, 0, z); pivot.rotation.set(0, 0, 0); cube.position.set(0, .45, 0); cube.rotation.set(0, 0, 0); faces(); }
function topOf(i) { const c = L.t[i]; return Post.LET[c] ? LETTER[Post.LET[c]][S.done >> L.letters.indexOf(i) & 1] : TOP[c]; }
function build() {
  tiles.clear(); L.t.forEach((c, i) => { if (c === '.') return; const m = new T.Mesh(tileGeo, [side, side, topOf(i), side, side, side]), [x, z] = at(i % L.w, i / L.w | 0); m.position.set(x, -.25, z); m.userData = { i, y: -.25, drop: Kit.calm ? 0 : 1 + (i % L.w + (i / L.w | 0)) * .12 }; m.receiveShadow = m.castShadow = true; tiles.add(m); }); place(); fit();
}
function repaint() { tiles.children.forEach(m => { m.material[2] = topOf(m.userData.i); }); }
function fit() {
  const w = innerWidth, h = innerHeight; ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!L) return;
  const title = mode === 'title', wide = w > h, bx = title && wide ? .1 : -.93, tx = .93, by = title ? (wide ? -.8 : -.32) : -.56, ty = title ? (wide ? .8 : .28) : .74, v = new T.Vector3(), hw = L.w / 2, hh = L.h / 2; let d = 5;
  for (; d < 60; d += .25) { aim(d, 0, 0); let a = 9, b = -9, p = 9, q = -9; for (const X of [-hw, hw]) for (const Z of [-hh, hh]) for (const Y of [-.5, .9]) { v.set(X, Y, Z).project(cam); a = Math.min(a, v.x); b = Math.max(b, v.x); p = Math.min(p, v.y); q = Math.max(q, v.y); } if (b - a < tx - bx && q - p < ty - by) { cam.setViewOffset(w, h, -((bx + tx) / 2 - (a + b) / 2) * w / 2, ((by + ty) / 2 - (p + q) / 2) * h / 2, w, h); break; } }
}
function aim(d) { cam.clearViewOffset(); const p = .92; cam.position.set(Math.sin(yaw) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(yaw) * Math.cos(p) * d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); }
addEventListener('resize', fit);

/* ---------- playing ---------- */
const NOTE = ['Swipe to roll. Ink goes on whichever face is down.', 'Bring the inky face back down onto the letter to stamp it.', 'The small plan on the left shows every face, even hidden ones.'];
const say = t => { $('say').textContent = t || ''; };
function open(n) { shut(); lv = n; mode = 'play'; const daily = n < 0, q = daily ? DAILY[Kit.today() % DAILY.length] : LEVELS[n]; L = Post.parse(q.b); L.par = q.par; S = Post.start(L); hist = []; queue = []; anim = null; rolls = 0; hint = null; arrow.visible = false; $('title').hidden = true; $('top').hidden = $('bot').hidden = false; if (!daily) { D.at = n; save(); } build(); hud(); say(daily ? '' : NOTE[n] || (n === 21 ? 'Puddles wash the face that lands in them.' : '')); cv.focus({ preventScroll: true }); }
function hud() { $('name').textContent = lv < 0 ? 'Today' : `Board ${lv + 1}`; $('count').textContent = `${rolls} ${rolls === 1 ? 'roll' : 'rolls'}, best possible ${L.par}`; $('undo').disabled = !hist.length; net(); }
function net() {
  const g = $('net').getContext('2d'), s = 56; g.clearRect(0, 0, 232, 176); const put = (x, y, k, b) => { g.fillStyle = COL[k]; g.beginPath(); g.roundRect(x + 2, y + 2, s - 4, s - 4, 9); g.fill(); g.lineWidth = b ? 6 : 3; g.strokeStyle = '#3a0f2a'; g.stroke(); if (k) { g.fillStyle = '#fff'; mark(g, k, x + s / 2, y + s / 2, 13); } };
  const f = S.f; put(58, 60, f[0]); put(58, 2, f[2]); put(58, 118, f[4]); put(0, 60, f[5]); put(116, 60, f[3]); put(174, 60, f[1], 1);
}
function move(d) {
  if (mode !== 'play') return; if (anim) { if (queue.length < 2) queue.push(d); return; } const n = Post.roll(L, S, d); hint = null; arrow.visible = false;
  if (!n) { Kit.tone(130, 90, .09, .2, 'triangle'); anim = { d, t: 0, bump: 1 }; return; }
  hist.push(S); rolls++; anim = { d, t: 0, n }; Kit.hiss(1500, 600, .08, .1);
}
function land(n) {
  S = n; place(); Kit.tone(190, 110, .08, .28, 'triangle'); const [x, z] = at(S.x, S.y), k = S.f[1];
  if (n.ev === 'ink') { Kit.hiss(700, 250, .2, .25, 'lowpass'); splash(x, z, COL[k], 14); say(''); } if (n.ev === 'wash') { Kit.hiss(1800, 500, .25, .2); splash(x, z, '#7fd0ee', 16); }
  if (n.ev === 'stamp') { const c = Post.LET[L.t[n.at]]; Kit.tone(95, 60, .16, .6, 'triangle'); [523, 659, 784].forEach((f, i) => Kit.tone(f, f, .3, .12, 'triangle', Kit.ac && Kit.ac.currentTime + .05 + i * .06)); Kit.buzz(25); splash(x, z, COL[c], 26); repaint(); }
  hud(); if (Post.won(L, S)) { mode = 'won'; queue = []; setTimeout(win, 650); }
}
function splash(x, z, c, n) { if (Kit.calm) return; for (let i = 0; i < n; i++) { const m = new T.Mesh(splash.g ||= new T.SphereGeometry(.05, 6, 5), new T.MeshBasicMaterial({ color: c })), a = Math.random() * 6.3; m.position.set(x, .06, z); bits.push({ m, v: [Math.cos(a) * (1 + Math.random() * 1.6), 1.5 + Math.random() * 2.4, Math.sin(a) * (1 + Math.random() * 1.6)] }); scene.add(m); } }
function undo() { if (!hist.length || anim) return; S = hist.pop(); rolls--; mode = 'play'; place(); repaint(); hud(); arrow.visible = false; }
function showHint() { if (anim || mode !== 'play') return; const a = Post.solve(L, S); if (!a) { say('No way through from here. Undo a few rolls or restart.'); return; } const d = a[0], [x, z] = at(S.x + Post.DIR[d][0], S.y + Post.DIR[d][1]); hint = d; arrow.visible = true; arrow.position.set(x, .35, z); arrow.rotation.set([-1, 0, 1, 0][d] * Math.PI / 2, 0, [0, -1, 0, 1][d] * Math.PI / 2); say(`Roll that way. ${a.length} to go.`); }
function win() {
  const best = lv < 0 ? D.daily[Kit.today()] : D.done[lv], perfect = rolls <= L.par; if (lv < 0) D.daily = { [Kit.today()]: Math.min(best || 999, rolls) }; else { D.done[lv] = Math.min(best || 999, rolls); D.at = Math.min(LEVELS.length - 1, lv + 1); } save();
  const last = lv < 0 || lv === LEVELS.length - 1; sheet(`<h2>${perfect ? 'Perfect post' : 'All stamped'}</h2><p>${perfect ? `${rolls} rolls. It can’t be done in fewer.` : `${rolls} rolls. It can be done in ${L.par}.`}</p><div class="row"><button id="r">Try again</button><button id="n" class="go">${last ? 'All boards' : 'Next board'}</button></div>`);
  $('r').onclick = () => open(lv); $('n').onclick = () => last ? boards() : open(lv + 1); $('n').focus();
}
function sheet(h) { $('box').innerHTML = h; $('sheet').hidden = false; } function shut() { $('sheet').hidden = true; }
function boards() { sheet(`<h2>Boards</h2><div class="grid">${LEVELS.map((l, i) => `<button data-i="${i}" class="${D.done[i] ? D.done[i] <= l.par ? 'p' : 'd' : ''}" aria-label="Board ${i + 1}${D.done[i] ? ', best ' + D.done[i] : ''}">${i + 1}</button>`).join('')}</div><p>Green is solved. Red is solved in the fewest rolls.</p><div class="row"><button id="t">Title</button>${mode === 'play' ? '<button id="x" class="go">Back</button>' : ''}</div>`); $('box').querySelectorAll('[data-i]').forEach(b => { b.onclick = () => open(+b.dataset.i); }); $('t').onclick = title; if ($('x')) $('x').onclick = shut; }
function title() { shut(); mode = 'title'; const q = LEVELS[24]; L = Post.parse(q.b); S = Post.start(L); S.f = [2, 0, 0, 3, 1, 0]; hist = []; anim = null; arrow.visible = false; $('title').hidden = false; $('top').hidden = $('bot').hidden = true; const n = Object.keys(D.done).length; $('play').textContent = n ? `Play board ${D.at + 1}` : 'Play'; $('snd').textContent = D.mute ? 'Sound off' : 'Sound on'; $('daily').textContent = D.daily[Kit.today()] ? 'Today: solved' : 'Today’s board'; build(); }

/* ---------- input ---------- */
let p0 = null; cv.addEventListener('pointerdown', e => { Kit.audio(); p0 = [e.clientX, e.clientY]; });
const swipe = (x, y) => { const a = yaw, X = x * Math.cos(a) + y * Math.sin(a), Y = y * Math.cos(a) - x * Math.sin(a); return Math.abs(X) > Math.abs(Y) ? (X > 0 ? 1 : 3) : (Y > 0 ? 2 : 0); };
addEventListener('pointermove', e => { if (!p0) return; const x = e.clientX - p0[0], y = e.clientY - p0[1]; if (Math.hypot(x, y) > 34) { p0 = null; move(swipe(x, y)); } }); addEventListener('pointerup', () => { p0 = null; });
addEventListener('keydown', e => { const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key]; if (d !== undefined && mode === 'play' && $('sheet').hidden) { e.preventDefault(); Kit.audio(); move(d); } else if (e.key === 'u' || e.key === 'z') undo(); else if (e.key === 'r' && mode === 'play') open(lv); });
$('undo').onclick = undo; $('again').onclick = () => open(lv); $('hint').onclick = () => { Kit.audio(); showHint(); }; $('lv').onclick = boards; $('all').onclick = boards; $('play').onclick = () => { Kit.audio(); open(D.at); }; $('daily').onclick = () => { Kit.audio(); open(-1); }; $('snd').onclick = () => { D.mute = D.mute ? 0 : 1; Kit.mute(D.mute); save(); $('snd').textContent = D.mute ? 'Sound off' : 'Sound on'; };

/* ---------- frame ---------- */
let last = 0; function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; spin += dt;
  if (anim) { const a = anim, [dx, dz] = Post.DIR[a.d]; a.t += dt / (Kit.calm ? .05 : a.bump ? .16 : .19); const p = Math.min(1, a.t), q = a.bump ? Math.sin(p * Math.PI) * .13 : p * p * (3 - 2 * p), [x, z] = at(S.x, S.y); pivot.position.set(x + dx * .45, 0, z + dz * .45); cube.position.set(-dx * .45, .45, -dz * .45); pivot.rotation.set(dz * q * Math.PI / 2, 0, -dx * q * Math.PI / 2); if (!a.bump) { pivot.position.x += dx * .1 * q; pivot.position.z += dz * .1 * q; } if (p === 1) { anim = null; if (a.n) land(a.n); else place(); if (queue.length && !anim) move(queue.shift()); } }
  for (const m of tiles.children) { const u = m.userData; if (u.drop > 0) { u.drop = Math.max(0, u.drop - dt * 2.6); m.position.y = u.y - Math.min(1, u.drop) ** 2 * 1.4; } }
  if (arrow.visible) arrow.position.y = .4 + Math.sin(spin * 6) * .09;
  bits = bits.filter(b => { b.v[1] -= dt * 11; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += b.v[2] * dt; if (b.m.position.y < -.6) { scene.remove(b.m); b.m.material.dispose(); return false; } return true; });
  ren.render(scene, cam); requestAnimationFrame(frame);
}
window.Postmark = { get s() { return S; }, get L() { return L; }, get busy() { return !!anim; }, get mode() { return mode; }, move, open };
title(); requestAnimationFrame(frame);
})();
