/* Paper Boat on screen: low poly scenery, rain, steering and menus. Rules are in rules.js. */
(function () {
'use strict';
const $ = i => document.getElementById(i), T = THREE, cv = $('c'), sin = Math.sin, PI = Math.PI;
const [D, save] = Kit.store('paperboat1', { best: 0, far: 0, runs: 0, sea: 0, mute: 0, daily: {} }); Kit.mute(D.mute);
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .1, 190);
const LOOK = [ // sky, water, light, for each stretch
  { sky: '#8fd0bd', sea: '#2b8a7c', sun: 2.3 }, { sky: '#46505c', sea: '#28505a', sun: 1.3 }, { sky: '#b9d68a', sea: '#4c7a3a', sun: 2.2 }, { sky: '#ffb08a', sea: '#2f7f9c', sun: 2.5 }];
LOOK.forEach(l => { l.sky = new T.Color(l.sky); l.sea = new T.Color(l.sea); });
scene.background = LOOK[0].sky.clone(); scene.fog = new T.Fog(LOOK[0].sky.clone(), 45, 150); const hemi = new T.HemisphereLight('#ffffff', '#5b7f78', 1.7), sun = new T.DirectionalLight('#fff3dc', 2.3); sun.position.set(-4, 9, 5); scene.add(hemi, sun);

/* The canal is straight in the rules. This bends it on screen. */
const bend = { value: new T.Vector3(0, -.0011, 0) };
function mat(o, M) { const m = new (M || T.MeshLambertMaterial)(o); m.onBeforeCompile = s => { s.uniforms.uBend = bend; s.vertexShader = 'uniform vec3 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', T.ShaderChunk.project_vertex.replace('gl_Position =', 'mvPosition.xy += uBend.xy * mvPosition.z * mvPosition.z;\ngl_Position =')); }; return m; }
const solid = mat({ vertexColors: true, flatShading: true, side: T.DoubleSide });
const G = { box: (a, b, c) => new T.BoxGeometry(a, b, c), cyl: (a, b, h, n) => new T.CylinderGeometry(a, b, h, n || 7), cone: (r, h, n) => new T.ConeGeometry(r, h, n || 7), ball: (r, d) => new T.IcosahedronGeometry(r, d || 0) }, O = new T.Object3D();
/* parts: [geometry, colour, x, y, z, {rx, ry, rz, sx, sy, sz}] joined into one mesh shape */
function model(parts) {
  return T.mergeGeometries(parts.map(([g, c, x, y, z, o = {}]) => { g = g.index ? g.toNonIndexed() : g.clone(); O.position.set(x || 0, y || 0, z || 0); O.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); O.scale.set(o.sx || 1, o.sy || 1, o.sz || 1); O.updateMatrix(); g.applyMatrix4(O.matrix); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new T.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }));
}
const mesh = g => new T.Mesh(g, solid), rnd = Kit.rng(5);

/* ---------- things in the water ---------- */
const THING = {
  crate: model([[G.box(1.5, 1.1, 1.5), '#c9793a', 0, .4], [G.box(1.6, .16, 1.6), '#8f4e20', 0, .82], [G.box(1.6, .16, 1.6), '#8f4e20', 0, .15], [G.box(.2, 1.12, 1.6), '#8f4e20', 0, .4]]),
  cone: model([[G.cone(.55, 1.5, 9), '#ff6a1f', 0, .7], [G.cyl(.3, .4, .3, 9), '#fff', 0, .75], [G.box(1.25, .16, 1.25), '#d9480f', 0, .02]]),
  pillar: model([[G.cyl(.75, .75, 9, 10), '#a5adb2', 0, 4], [G.cyl(.8, .8, .8, 10), '#ffcf1a', 0, 1.1], [G.cyl(.81, .81, .28, 10), '#22282c', 0, 1.1], [G.cyl(1, 1.1, .5, 10), '#79848b', 0, .1]]),
  lizard: model([[G.ball(.5, 1), '#5f7a34', 0, .12, 0, { sx: 1.7, sy: .55, sz: .8 }], [G.cone(.3, 1.6, 6), '#4c652a', -1.3, .12, 0, { rz: PI / 2 }], [G.ball(.34, 1), '#6f8c3e', .98, .3, 0, { sx: 1.3, sy: .7 }], [G.ball(.07), '#111', 1.2, .48, .16], [G.ball(.07), '#111', 1.2, .48, -.16], [G.box(.4, .03, .05), '#ff5d73', 1.6, .27]]),
  log: model([[G.cyl(.42, .42, 11.5, 9), '#ff7a1a', 0, .22, 0, { rz: PI / 2 }], ...[-4.4, -2.2, 0, 2.2, 4.4].map(x => [G.cyl(.45, .45, .5, 9), '#fff', x, .22, 0, { rz: PI / 2 }])]),
  ramp: model([[G.box(1.9, .14, 3), '#ffd23f', 0, .42, 0, { rx: .32 }], [G.box(.3, .15, 2.4), '#e2562b', 0, .46, .05, { rx: .32 }], [G.box(1.7, .4, .4), '#8f4e20', 0, .1, -1.1]]),
  duck: model([[G.ball(.36, 1), '#ffd81f', 0, .16, 0, { sx: 1, sy: .8, sz: 1.25 }], [G.ball(.24, 1), '#ffd81f', 0, .54, -.22], [G.cone(.1, .24, 5), '#ff7a1a', 0, .52, -.5, { rx: -PI / 2 }], [G.ball(.04), '#111', .14, .62, -.38], [G.ball(.04), '#111', -.14, .62, -.38], [G.cone(.16, .3, 5), '#f2c200', 0, .34, .42, { rx: .9 }]]),
  umbrella: model([...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const g = new T.BufferGeometry(), a = i * PI / 4, b = a + PI / 4; g.setAttribute('position', new T.Float32BufferAttribute([0, 1.9, 0, Math.cos(b) * 1.05, 1.3, sin(b) * 1.05, Math.cos(a) * 1.05, 1.3, sin(a) * 1.05], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); g.computeVertexNormals(); return [g, i % 2 ? '#fff' : '#f2412e']; }), [G.cyl(.04, .04, 1.7, 5), '#5a3212', 0, 1.05], [G.cyl(.55, .55, .14, 10), '#fff', 0, .1]])
};
const boatGeo = (() => { const B = [0, .95, -1.9], S = [0, .85, 1.7], L = [-.95, .62, -.1], R = [.95, .62, -.1], f = [0, -.05, -.8], b = [0, -.05, .8], q = [], c = [], put = (k, ...p) => p.forEach(v => { q.push(...v); c.push(...new T.Color(k).toArray()); });
  put('#ffffff', B, f, L); put('#f3efe6', f, b, L); put('#ffffff', b, S, L); put('#e9e3d8', B, R, f); put('#ddd6ca', f, R, b); put('#efe9df', b, R, S);
  const a = [0, 1.75, -.1], j = .56, F = [0, .35, -1.15], K = [0, .35, 1]; put('#ffffff', [-j, .35, -.1], a, K); put('#e6dfd3', [j, .35, -.1], K, a); put('#ffffff', F, a, [-j, .35, -.1]); put('#e6dfd3', F, [j, .35, -.1], a);
  const u = p => [p[0] * .93, p[1] - .16, p[2] * .93]; for (const [m, n] of [[B, L], [L, S], [B, R], [R, S]]) { const o = p => [p[0] * 1.015, p[1] - .02, p[2] * 1.015], w = p => { const d = u(p); return [d[0] * 1.03, d[1], d[2] * 1.03]; }; put('#f2412e', o(m), o(n), w(n)); put('#f2412e', o(m), w(n), w(m)); }
  put('#f2412e', [0, 1.7, -.1], [0, 2.45, -.1], [.75, 2.08, .1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })();
const paperMat = mat({ emissive: '#77746c', vertexColors: true, flatShading: true, side: T.DoubleSide }), boat = new T.Mesh(boatGeo, paperMat); scene.add(boat);
const brolly = mesh(THING.umbrella); brolly.scale.setScalar(.9); brolly.visible = false; boat.add(brolly);

/* ---------- banks: slots 12 long, redrawn for the stretch they fall in ---------- */
const LEN = 12, N = 15, wall = (c, c2, h) => [[G.box(2, h + 1.4, LEN), c, 6.6, h / 2 - .7], [G.box(2.5, .3, LEN), c2, 6.7, h + .05]];
function tree(x, z, s, c) { return [[G.cyl(.16 * s, .3 * s, 3 * s, 6), '#6b4a30', x, 1.5 * s + 1, z], [G.ball(1.5 * s), c, x, 3.4 * s + 1, z, { sx: 1.5, sy: .62, sz: 1.3 }], [G.ball(1.1 * s), c, x + 1.1 * s, 4 * s + 1, z + .6 * s, { sx: 1.4, sy: .6, sz: 1.2 }]]; }
function flats(c, h) { const p = [[G.box(7, h, 10), '#f7f3ea', 16, h / 2, 0]]; for (let y = 2; y < h; y += 2.1) p.push([G.box(.3, .85, 10.1), c, 12.4, y, 0], [G.box(.2, .8, 9.4), '#4a5b63', 12.48, y + 1, 0]); p.push([G.box(7.4, .6, 10.4), c, 16, h, 0], [G.box(2, 1.6, 2), '#e5dfd2', 16, h + 1, 0]); return p; }
const grass = c => [G.box(30, .4, LEN), c, 22.6, .8];
const BANK = [
  [model([...wall('#b8c4bd', '#dfe7e0', 1.3), grass('#6fb35c'), ...tree(10, -2, 1, '#2f8f4e')]), model([...wall('#b8c4bd', '#dfe7e0', 1.3), grass('#6fb35c'), ...flats('#f2745f', 19)]), model([...wall('#b8c4bd', '#dfe7e0', 1.3), grass('#6fb35c'), ...flats('#3f9fd1', 25)]), model([...wall('#b8c4bd', '#dfe7e0', 1.3), grass('#6fb35c'), ...tree(9.6, 2, 1.25, '#3aa35a'), ...tree(14, -3, .9, '#2f8f4e')])],
  [model([...wall('#7e888e', '#a5adb2', 1.6), [G.box(24, .3, LEN), '#59636a', 19, 1], [G.box(1.4, 9, 1.6), '#8d979d', 8.6, 4.5, 0], [G.box(20, 1.3, LEN), '#6b757c', 8, 9.4], [G.box(12, .7, 1.8), '#8d979d', 4, 8.5], [G.box(.3, .14, 5), '#fff1b0', 4.2, 8.6, 5], [G.box(.2, 1, LEN), '#f2a81d', 9.6, 2.2]])],
  [0, 1, 2].map(i => model([[G.box(3, 1.4, LEN), '#6b5636', 7.2, -.35], [G.box(28, .5, LEN), '#557a35', 22, .35], ...[0, 1, 2].flatMap(k => { const x = 6.6 + ((i + k) % 3) * 1.7, z = -4 + k * 4 + i * .5, s = .85 + ((i * 7 + k * 3) % 5) * .1; return [...[-1, -.4, .3, .9].map((a, n) => [G.cyl(.07, .1, 2.2, 5), '#7a5535', x + a * .55, .7, z + (n % 2 ? .5 : -.5), { rz: a * .55, rx: n % 2 ? -.35 : .35 }]), [G.cyl(.14, .2, 2.2, 6), '#7a5535', x, 2.4, z], [G.ball(1.35 * s), k % 2 ? '#3f8f3a' : '#57a544', x, 4 * s + .4, z, { sx: 1.25, sy: .8, sz: 1.2 }]]; })])),
  [0, 1, 2].map(i => model([[G.box(1.6, 1.6, LEN), '#d9b98c', 7.2, -.35], [G.box(9, .5, LEN), '#f0d3a0', 11.8, .2], ...(i === 0 ? [[G.cyl(.14, .24, 5.4, 6), '#8a5f38', 9.4, 3, 0, { rz: .14 }], ...[0, 1, 2, 3, 4, 5].map(k => [G.box(2.6, .08, .5), k % 2 ? '#2f9a55' : '#3bb066', 9 + Math.cos(k * PI / 3) * 1.1, 5.5, sin(k * PI / 3) * 1.1, { ry: -k * PI / 3, rz: -.3 }])] : i === 1 ? [[G.box(3, 1.3, 5), '#2f7fd0', 11, 1.1, 0], [G.box(3, 1.3, 5), '#f2412e', 11, 2.4, .5], [G.box(3, 1.3, 5), '#ffcf1a', 14.2, 1.1, -.6]] : [[G.cyl(.7, 1.1, 6.5, 10), '#fff', 11, 3.4, 0], [G.cyl(.86, .95, 1.3, 10), '#f2412e', 11, 3.6, 0], [G.cyl(.75, .75, .9, 8), '#ffe27a', 11, 7, 0], [G.cone(1, .9, 8), '#f2412e', 11, 7.9, 0]])]))
];
const slots = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const m = mesh(BANK[0][0]); m.scale.x = s; scene.add(m); slots.push({ m, s, i, n: -1 }); }
function banks(d) { for (const o of slots) { const base = Math.floor((d - 14) / LEN) + o.i, n = base; if (o.n !== n || o.dn) { o.n = n; const st = Boat.stage(Math.max(0, n * LEN)), v = BANK[st]; o.m.geometry = v[Math.abs(Math.imul(n * 2 + (o.s > 0 ? 1 : 0), 2654435761) >>> 8) % v.length]; } o.m.position.z = -(n * LEN - d); } }

/* ---------- water, foam and rain ---------- */
const wg = new T.PlaneGeometry(60, 168, 24, 62); wg.rotateX(-PI / 2); wg.translate(0, 0, -72); const wp = wg.attributes.position, wx = wp.array.slice(), sea = new T.Mesh(wg, mat({ color: '#2b8a7c', flatShading: true })); scene.add(sea);
function wave(x, z, t) { return sin(z * .55 + t * 1.9) * .1 + sin(x * .9 + z * .23 - t * 1.4) * .09; }
const foam = new T.InstancedMesh(new T.BoxGeometry(.07, .02, .8), mat({ color: '#ffffff', transparent: true, opacity: .38 }, T.MeshBasicMaterial), 60), foamAt = Array.from({ length: 60 }, () => [(rnd() - .5) * 10.4, rnd() * 150]); foam.frustumCulled = false; scene.add(foam);
const RAIN = 420, rp = new Float32Array(RAIN * 6), rd = Array.from({ length: RAIN }, () => [(rnd() - .5) * 34, rnd() * 17, -rnd() * 44 + 7]), rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); const rm = new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 }), rain = new T.LineSegments(rg, rm); rain.frustumCulled = false; scene.add(rain);
let bits = []; const bitG = new T.IcosahedronGeometry(.13, 0), bitM = {}; function burst(x, y, c, n, v) { if (Kit.calm) n = n / 4 | 0; bitM[c] ||= mat({ color: c }, T.MeshBasicMaterial); for (let i = 0; i < n; i++) { const m = new T.Mesh(bitG, bitM[c]); m.position.set(x, y, 0); bits.push({ m, l: .7, v: [(Math.random() - .5) * v, Math.random() * v * .8 + 1, (Math.random() - .3) * v] }); scene.add(m); } }

/* ---------- running ---------- */
let S = Boat.create(7), mode = 'title', drag = null, keys = 0, live = new Map(), clock = 0, st = -1, shake = 0, cover = 0, msgT = 0, daily = 0;
const msg = (t, s) => { $('msg').textContent = t; $('msg').classList.add('on'); msgT = s || 1.6; };
let rush = null; function hum() { if (rush || !Kit.audio()) return; const ac = Kit.ac, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = Kit.noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; n.connect(f).connect(g).connect(Kit.out); n.start(); rush = { f, g }; }
function begin(d) { hum(); daily = d ? Kit.today() : 0; S = Boat.create(d ? daily : (Math.random() * 1e9) | 0); live.forEach(m => scene.remove(m)); live.clear(); st = -1; mode = 'play'; drag = null; keys = 0; $('title').hidden = true; $('sheet').hidden = true; $('hud').hidden = false; document.activeElement.blur(); }
function events(ev) {
  for (const e of ev) {
    if (e.t === 'duck') { const o = live.get(e.id); if (o) { o.visible = false; } burst(S.x, S.y + .8, '#ffd81f', 6, 5); const n = Math.min(e.n, 14); Kit.tone(520 * 2 ** (n / 12), 700 * 2 ** (n / 12), .11, .16, 'triangle'); }
    else if (e.t === 'umbrella') { const o = live.get(e.id); if (o) o.visible = false; cover = 1.6; Kit.tone(392, 392, .2, .16, 'triangle'); Kit.tone(587, 587, .35, .16, 'triangle', Kit.ac && Kit.ac.currentTime + .08); }
    else if (e.t === 'hit') { shake = 1; Kit.buzz(60); Kit.tone(150, 50, .25, .5, 'triangle'); Kit.hiss(900, 200, .35, .4, 'lowpass'); burst(S.x, .5, '#ffffff', 22, 9); }
    else if (e.t === 'ramp') { Kit.hiss(500, 2600, .5, .16); burst(S.x, .3, '#ffffff', 10, 6); } else if (e.t === 'land') { Kit.hiss(1400, 300, .3, .3, 'lowpass'); burst(S.x, .2, '#ffffff', 16, 7); shake = .35; }
    else if (e.t === 'sea') { msg('You reached the sea! +1,000', 3); [523, 659, 784, 1046].forEach((f, i) => Kit.tone(f, f, .5, .15, 'triangle', Kit.ac && Kit.ac.currentTime + i * .11)); } else if (e.t === 'sunk') end();
  }
}
function end() {
  mode = 'over'; Kit.tone(300, 60, .9, .3, 'triangle'); const sc = Boat.total(S), m = Math.floor(S.d), nb = sc > D.best; D.runs++; D.best = Math.max(D.best, sc); D.far = Math.max(D.far, m); D.sea += S.sea; if (daily) D.daily = { [daily]: Math.max(D.daily[daily] || 0, sc) }; save();
  setTimeout(() => { if (mode !== 'over') return; $('hud').hidden = true; sheet(`<h2>${S.sea ? 'Out at sea' : 'Soaked through'}</h2><p>${S.sea ? 'You made it past the river mouth and kept going.' : `The sea was ${Math.max(1, Boat.SEA - m).toLocaleString()} m further. Umbrellas dry the paper, and so does the roof of the expressway.`}</p><div class="nums"><div><b class="n">${sc.toLocaleString()}</b>${nb ? 'new best' : 'score'}</div><div><b class="n">${m.toLocaleString()} m</b>distance</div><div><b class="n">${S.ducks}</b>ducks</div></div><div class="row"><button id="t">Title</button><button id="r" class="go">Fold another</button></div>`); $('t').onclick = title; $('r').onclick = () => begin(daily); }, 1300);
}
function sheet(h) { $('box').innerHTML = h; $('sheet').hidden = false; }
function pause() { if (mode !== 'play') return; mode = 'pause'; sheet(`<h2>Paused</h2><p>${Boat.STAGES[Boat.stage(S.d)]}, ${Math.floor(S.d)} m.</p><div class="row"><button id="t">Title</button><button id="r" class="go">Carry on</button></div>`); $('t').onclick = title; $('r').onclick = () => { $('sheet').hidden = true; mode = 'play'; Kit.audio(); }; }
function title() { mode = 'title'; $('sheet').hidden = true; $('hud').hidden = true; $('title').hidden = false; S = Boat.create(7); live.forEach(m => scene.remove(m)); live.clear(); $('stat').textContent = D.runs ? `Best ${D.best.toLocaleString()} · furthest ${D.far.toLocaleString()} m` : ''; const t = D.daily[Kit.today()]; $('daily').textContent = t ? `Daily: ${t.toLocaleString()}` : 'Daily canal'; $('snd').textContent = D.mute ? 'Sound off' : 'Sound on'; }
$('play').onclick = () => begin(0); $('daily').onclick = () => begin(1); $('pause').onclick = pause; $('snd').onclick = () => { D.mute = D.mute ? 0 : 1; Kit.mute(D.mute); save(); $('snd').textContent = D.mute ? 'Sound off' : 'Sound on'; };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
cv.addEventListener('pointerdown', e => { hum(); drag = { x: e.clientX, s: S.tx }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} }); cv.addEventListener('pointermove', e => { if (drag && mode === 'play') S.tx = Math.max(-4.4, Math.min(4.4, drag.s + (e.clientX - drag.x) / Math.min(innerWidth, 620) * 13)); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { drag = null; });
const KEY = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }; addEventListener('keydown', e => { if (KEY[e.key] && mode === 'play') { keys = KEY[e.key]; e.preventDefault(); } else if (e.key === 'Escape' || e.key === 'p') mode === 'pause' ? $('r').click() : pause(); }); addEventListener('keyup', e => { if (KEY[e.key] === keys) keys = 0; });
function size() { ren.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .8 ? 68 : 54; cam.updateProjectionMatrix(); } addEventListener('resize', size);

let last = 0, acc = 0; function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (mode !== 'pause') {
    clock += dt; if (mode === 'title') { const p = S.path[0]; if (p) S.tx = p.x; S.dry = 100; }
    if (keys && mode === 'play') S.tx = Math.max(-4.4, Math.min(4.4, S.tx + keys * dt * 15));
    if (mode !== 'over') for (acc += dt; acc >= 1 / 90; acc -= 1 / 90) { const ev = Boat.step(S, 1 / 90); if (mode === 'play') events(ev); }
    draw(dt);
  }
  requestAnimationFrame(frame);
}
function draw(dt) {
  const d = S.d, n = Boat.stage(d), L = LOOK[n], k = 1 - Math.pow(.25, dt * 2.2), t = clock, h = wave(S.x, 0 - 0, t) + (mode === 'over' ? 0 : 0);
  if (n !== st) { if (mode === 'play') msg(Boat.STAGES[n]); st = n; } if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on');
  scene.background.lerp(L.sky, k); scene.fog.color.copy(scene.background); sea.material.color.lerp(L.sea, k); sun.intensity += (L.sun - sun.intensity) * k; hemi.intensity += ((n === 1 ? 1.1 : 1.7) - hemi.intensity) * k;
  bend.value.x += (sin(d * .0062) * .0021 - bend.value.x) * Math.min(1, dt * 2); banks(d);
  for (let i = 0; i < wp.count; i++) wp.array[i * 3 + 1] = Math.abs(wx[i * 3]) > 9 && n !== 3 ? -.3 : wave(wx[i * 3], wx[i * 3 + 2] - d, t); wp.needsUpdate = true;
  foamAt.forEach((f, i) => { const z = -(((f[1] - d * 1) % 150 + 150) % 150) + 6; O.position.set(f[0], wave(f[0], z - d, t) + .07, z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); foam.setMatrixAt(i, O.matrix); }); foam.instanceMatrix.needsUpdate = true;
  const wet = n === 1 ? 0 : 1; rm.opacity += (wet * .5 - rm.opacity) * k; if (!Kit.calm) { rd.forEach((r, i) => { r[1] -= dt * 27; r[2] += dt * S.v * .5; if (r[1] < 0) { r[1] = 15 + Math.random() * 3; r[2] = -Math.random() * 44 + 5; r[0] = (Math.random() - .5) * 34; } const x = r[0] + S.x * .5; rp.set([x, r[1], r[2], x, r[1] + .75, r[2] - .22], i * 6); }); rg.attributes.position.needsUpdate = true; }
  const seen = new Set(); for (const o of S.items) { let m = live.get(o.id); if (!m) { m = mesh(THING[o.k]); m.userData.r = rnd() * 6; if (o.k === 'crate') m.rotation.y = m.userData.r; scene.add(m); live.set(o.id, m); } seen.add(o.id); const z = -(o.z - d), w = wave(o.x, z - d, t); m.position.set(o.x, (o.k === 'pillar' ? 0 : w) + (o.k === 'duck' ? o.y - .4 + (o.y > 1 ? .3 : 0) : 0), z); if (o.k === 'duck' || o.k === 'umbrella') m.rotation.y = t * 1.8 + m.userData.r; else if (o.k === 'lizard') { m.scale.x = Math.cos(S.t * o.w + o.ph) > 0 ? 1 : -1; m.rotation.y = sin(t * 8) * .12; } else if (o.k !== 'pillar' && o.k !== 'ramp') m.rotation.z = sin(t * 1.7 + m.userData.r) * .06; }
  for (const [i, m] of live) if (!seen.has(i)) { scene.remove(m); live.delete(i); }
  const soggy = 1 - S.dry / 100; paperMat.color.setRGB(1 - soggy * .34, 1 - soggy * .26, 1 - soggy * .2); boat.position.set(S.x, h + S.y - soggy * .2 + .05, 0); if (mode === 'over') { over += dt; boat.position.y -= over * .9; boat.rotation.z = over * .5; } else { over = 0; boat.rotation.set((S.y > 0 ? S.vy * .045 : sin(t * 2.6) * .05), -(S.vx || 0) * .035, -(S.vx || 0) * .032 + sin(t * 2.1) * .04); } boat.scale.y = 1 - soggy * .2; boat.visible = !(S.inv && mode === 'play' && (S.inv * 12 | 0) % 2);
  cover = Math.max(0, cover - dt); brolly.visible = cover > 0; brolly.position.y = .5; brolly.scale.setScalar(Math.min(.9, cover * 2));
  if (mode === 'play') { if (Math.random() < dt * 24 && S.y === 0) burst(S.x + (Math.random() < .5 ? -.6 : .6), .15, '#ffffff', 1, 2.4); $('dist').textContent = Math.floor(d).toLocaleString() + ' m'; $('duck').textContent = `${S.ducks} ${S.ducks === 1 ? 'duck' : 'ducks'}${S.chain > 2 ? `, ${S.chain} in a row` : ''}`; const y = $('dry'); y.querySelector('i').style.width = S.dry + '%'; y.classList.toggle('low', S.dry < 30); y.lastChild.textContent = S.dry < 30 ? 'Getting soggy' : 'Dry paper'; }
  bits = bits.filter(b => { b.l -= dt; b.v[1] -= dt * 14; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += (b.v[2] + S.v * .5) * dt; b.m.scale.setScalar(Math.max(.01, b.l / .7)); if (b.l <= 0) { scene.remove(b.m); return false; } return true; });
  shake *= Math.pow(.02, dt); const q = Kit.calm ? 0 : shake * .35, tall = innerWidth < innerHeight; if (mode === 'title') { cam.position.set(S.x * .9 + 2.8, tall ? 3 : 2.5, 6.2); cam.lookAt(S.x * .95 + (tall ? -.7 : -2.6), tall ? 1 : 1.5, -3); } else { cam.position.set(S.x * .62 + (Math.random() - .5) * q, 4.3 + S.y * .35 + (Math.random() - .5) * q, tall ? 8.6 : 7.4); cam.lookAt(S.x * .72, 1.1 + S.y * .3, -8); }
  if (rush) { const v = mode === 'play' ? .05 + S.v * .0035 : .03; rush.g.gain.value += (v - rush.g.gain.value) * Math.min(1, dt * 3); rush.f.frequency.value = (n === 1 ? 420 : 900) + S.v * 14; }
  ren.render(scene, cam);
}
let over = 0; window.PaperBoat = { get S() { return S; }, get mode() { return mode; }, begin, draw, skip(d) { S = Boat.create(9); while (S.d < d) { const p = S.path[0]; if (p) S.tx = p.x; S.dry = 90; Boat.step(S, 1 / 60); } live.forEach(m => scene.remove(m)); live.clear(); for (let i = 0; i < 40; i++) draw(.05); } };
size(); title(); requestAnimationFrame(frame);
})();
