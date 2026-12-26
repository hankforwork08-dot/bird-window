/**
 * 高山林木下方場景：幽暗的林下、落葉與青苔、倒木、姑婆芋、一條蜿蜒的林道；抬頭是層層樹冠與葉縫灑下的光（canopy.js）。
 * 地面取點 litter 落葉層 / trail 林道 / stage 林道上看得清楚的一段（雉類走這裡） / moss 倒木與石堆旁；停棲點 log 倒木 / stone 苔石 / low 低枝與灌叢 / sill 窗沿
 * place.fogTo 由出沒規則控制（濃霧事件），這裡負責霧、細雨與光線的樣子。
 */
import * as THREE from 'three';
import { seeded, smooth, lerp } from '../core/util.js';
import { WIN } from '../core/window.js';
import { canvasTex, softTex, barkMat, leafTex, leafMat, Wood, Foliage, wind, forest, thicket, instanced } from './flora.js';
import { createCanopy } from './canopy.js';
import { alocasias } from './alocasia.js';
import { bump, terrain, stones, scatterStones, mossy, grounds } from './terrain.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

/** 遠處樹幹的中心線：分段集中在根部；近的高到看不見樹頂，遠的縮短、樹頂交給樹冠遮住 */
class Bole extends THREE.Curve { constructor(h) { super(); this.h = h; } getPoint(k, o = new V()) { return o.set(.05 * Math.sin(k * 3), this.h * Math.pow(k, 2.2) - .5, 0); } getPointAt(k, o) { return this.getPoint(k, o); } }

export function createAlpineScene({ low = false } = {}) {
  const group = new THREE.Group(), R = seeded(53), perches = [], G0 = -1.0, EYE = v3(0, 1.62, 0), blocks = [], cover = [];
  const add = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  /* ---------- 林道與地形 ---------- */
  const path = new THREE.CatmullRomCurve3([[2.6, -2.4], [1.5, -4.6], [-.3, -7], [-.5, -9.6], [1.4, -12.6], [2.4, -16], [.6, -20.5], [-2.6, -26], [-2, -34], [2, -46]].map(p => v3(p[0], 0, p[1]))), pp = path.getSpacedPoints(220);
  const pathD = (x, z) => { let m = 1e9; for (const p of pp) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < m) m = q; } return Math.sqrt(m); };
  const cacheD = new Map(), pd = (x, z) => { const k = Math.round(x * 20) * 10007 + Math.round(z * 20); let v = cacheD.get(k); if (v === undefined) { v = pathD(x, z); if (cacheD.size < 90000) cacheD.set(k, v); } return v; };
  const heightAt = (x, z) => { const d = pd(x, z), off = smooth(.55, 2.2, d); return G0 + off * (.12 + .1 * bump(x * .55, z * .5)) + .02 * bump(x * 2.1, z * 1.8) + smooth(2.5, 9, d) * .75 + smooth(-14, -40, z) * 1.2; };
  const mossK = (x, z) => smooth(.1, .75, bump(x * .62 + 2, z * .7) * .6 + .3) * smooth(.7, 1.5, pd(x, z));

  /* ---------- 地面貼圖：落葉層與踩實的林道 ---------- */
  const leaves = (x, n, cols, s0, s1) => { for (let i = 0; i < n; i++) { const X = R() * 1024, Y = R() * 1024, s = s0 + R() * (s1 - s0), a = R() * 6.28, c = cols[Math.floor(R() * cols.length)]; x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = 'rgba(14,9,5,.4)'; x.beginPath(); x.ellipse(2, 3, s, s * .42, 0, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .62, s, 0); x.quadraticCurveTo(0, s * .62, -s, 0); x.fill(); x.strokeStyle = 'rgba(30,18,8,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); } };
  const litterT = canvasTex(1024, 1024, x => { x.fillStyle = '#3b2c1e'; x.fillRect(0, 0, 1024, 1024); leaves(x, 5200, ['#6d4c2c', '#8a6238', '#5a3f26', '#7a5a38', '#a07a48', '#4d3824', '#84502c', '#6a5a38'], 9, 26); for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(${R() < .5 ? '40,28,18' : '130,104,74'},.6)`; x.lineWidth = 1 + R() * 2.5; const X = R() * 1024, Y = R() * 1024, a = R() * 6.28, l = 14 + R() * 50; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); } }, true);
  const trailT = canvasTex(1024, 1024, x => { x.fillStyle = '#5f4c38'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${R() < .5 ? '40,30,20' : '150,126,96'},${.08 + R() * .2})`; const r = 1 + R() * 3; x.fillRect(R() * 1024, R() * 1024, r, r); } leaves(x, 620, ['#7a5530', '#8a6238', '#5a3f26', '#94703e'], 8, 20); for (let i = 0; i < 260; i++) { const t = 80 + R() * 60; x.fillStyle = `rgb(${t},${t * .94},${t * .84})`; x.beginPath(); x.ellipse(R() * 1024, R() * 1024, 3 + R() * 8, 2 + R() * 5, R() * 3, 0, 7); x.fill(); } }, true);
  const ground = terrain({ height: heightAt, texA: litterT, texB: trailT, low, uvA: .36, uvB: .34, far: 62, look: (x, z) => { const m = mossK(x, z), n = .95 + .12 * bump(x * .6, z * .5); return { b: 1 - smooth(.35, .8, pd(x, z) + .16 * bump(x * 2, z * 2)), c: [lerp(1.15, .62, m) * n, lerp(1.1, 1.22, m) * n, lerp(1.02, .42, m) * n] }; } }); group.add(ground);

  /* ---------- 巨木、倒木、低枝 ---------- */
  const bark = mossy(barkMat(R, '#6a5648'), 0, -99), mossBark = mossy(barkMat(R, '#5f4c3c'), .95, -99), wood = new Wood(), logs = new Wood(), leafA = new Foliage(R), trees = [];
  const giant = (x, z, r, lean = 0) => { const y = heightAt(x, z); trees.push([x, y, z, r, lean]); const H = Math.max(20, 1.45 * Math.hypot(x, z)); // 高到抬頭也看不見樹頂
    wood.tube([v3(x, y - .3, z), v3(x + lean * .3, y + 2, z), v3(x + lean, y + 8, z), v3(x + lean * 1.5, y + 13.5, z), v3(x + lean * 1.6, y + H, z)], r * 1.35, r * .12, Math.round(H * 1.8), 18, .8, H * 1.1); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + R(), L = r * (1.8 + R() * 1.2), ex = x + Math.cos(a) * L, ez = z + Math.sin(a) * L; wood.tube([v3(x + Math.cos(a) * r * .7, y + .5, z + Math.sin(a) * r * .7), v3(x + Math.cos(a) * r * 1.4, y + .14, z + Math.sin(a) * r * 1.4), v3(ex, heightAt(ex, ez) - .05, ez)], r * .3, .03, 7, 8); } blocks.push([v3(x, y + .4, z), r * 1.35], [v3(x, y + 1.2, z), r * 1.1], [v3(x, y + 2, z), r]); };
  giant(-3.7, -7.3, .52, -.25); giant(4.4, -8.6, .66, .3); giant(-1.9, -14.2, .5, .1); giant(6.9, -13.6, .6); giant(-7.6, -12.4, .7); giant(4.4, -19, .6, -.2); giant(-5.6, -20, .62);
  const fallen = (pts, r0, r1, kind, n) => { const c = logs.tube(pts.map(([x, z, h]) => v3(x, heightAt(x, z) + h, z)), r0, r1, 22, 14, .5); for (let i = 0; i < n; i++) { const k = .1 + .8 * i / Math.max(1, n - 1), r = r0 + (r1 - r0) * Math.pow(k, .85); perches.push({ pos: c.getPointAt(k).add(v3(0, r * .94, 0)), dir: c.getTangentAt(k), kind, group: kind + pts[0][0], r }); } for (let k = .05; k < 1; k += .16) { const p = c.getPointAt(k), r = r0 + (r1 - r0) * k; blocks.push([p, r * 1.05, r + .06]); } cover.push(c.getPointAt(.4).add(v3(0, 0, -r0 - .35))); return c; };
  const L1 = fallen([[-4.6, -5.5, .1], [-3.1, -6.0, .16], [-1.5, -6.1, .1]], .25, .13, 'log', 6); fallen([[1.3, -9.6, .12], [2.9, -8.7, .2], [4.6, -7.2, .34]], .2, .13, 'log', 6); fallen([[-3.2, -11.6, .2], [-1.3, -10.6, .1]], .24, .2, 'log', 4);
  logs.tube([L1.getPointAt(.55), L1.getPointAt(.55).add(v3(.12, .42, -.1)), L1.getPointAt(.55).add(v3(.42, .72, -.2))], .045, .012, 7, 7);
  const branch = (pts, r0, n, g) => { const c = wood.tube(pts.map(p => v3(...p)), r0, .012, 18, 8); for (let i = 0; i < n; i++) { const k = .42 + .52 * i / Math.max(1, n - 1); perches.push({ pos: c.getPointAt(k).add(v3(0, lerp(r0, .012, k) * .9, 0)), dir: c.getTangentAt(k), kind: 'low', group: g, r: .02 }); } for (let i = 0; i < 9; i++) { const P = c.getPointAt(.35 + R() * .65), a = R() * 6.28, E = P.clone().add(v3(Math.cos(a) * .26, R() * .3 - .08, -.12 - R() * .2)); wood.tube([P, P.clone().lerp(E, .5).add(v3(0, .03, 0)), E], .008, .003, 3, 4); for (let q = 0; q < 3; q++) leafA.add(P.clone().lerp(E, .5 + q * .28).add(v3((R() - .5) * .1, (R() - .5) * .1, (R() - .5) * .1)), P.clone().add(v3(0, -.4, 0)), .24 + R() * .12, .8 + R() * .3); } };
  branch([[-3.5, .75, -7.2], [-2.6, .95, -6.7], [-1.7, .72, -6.3], [-1.0, .5, -6.1]], .05, 6, 'lowA'); branch([[4.2, .2, -8.4], [3.2, .35, -7.5], [2.3, .15, -6.8], [1.7, -.12, -6.5]], .05, 6, 'lowB'); branch([[-3.6, 2.0, -7.1], [-2.3, 2.35, -7.2], [-1.2, 2.05, -7.4]], .06, 5, 'lowC'); branch([[4.3, 1.7, -8.4], [3.0, 2.0, -8.2], [1.9, 1.6, -8.0]], .06, 5, 'lowD');
  // 樹冠下緣：會在地上投下葉影
  for (const b of [[-5, 4.9, -8.6, 1.9], [-2.4, 5.4, -10, 1.7], [.4, 5.7, -11, 1.8], [3, 5.2, -10, 1.8], [5.6, 4.7, -9.4, 1.9], [-3.6, 4.2, -6.6, 1.2], [4.2, 4.1, -7.2, 1.2], [0, 6.4, -15, 2.4], [-6, 5.4, -14, 2.2], [6, 5.6, -15, 2.2]]) leafA.blob(v3(b[0], b[1], b[2]), b[3], low ? 110 : 210, .55, .6);

  /* ---------- 苔石 ---------- */
  const kit = stones(low, { moss: .95, color: '#7f7a70' }), list = [], stone = (x, z, s, h, k) => { const y = heightAt(x, z) - .05; list.push([x, y, z, R() * 6.28, s, h, s * (.75 + R() * .4), .7 + R() * .3]); if (s > .15) blocks.push([v3(x, y + h * .4, z), s * .95]); if (k) perches.push({ pos: v3(x, y + h * .84, z), dir: null, kind: 'stone', group: 's' + perches.length, r: .01 }); };
  for (const q of [[2.75, -5.6, .3, .32, 1], [3.4, -5.9, .42, .44, 1], [-1.9, -8.3, .34, .34, 1], [-2.6, -8.9, .46, .46, 1], [.9, -11, .3, .28, 1], [1.7, -7.7, .2, .2, 1], [-4.2, -9.6, .6, .6, 1], [-2.2, -4.9, .22, .22, 1]]) stone(...q);
  for (let i = 0; i < 60; i++) { const z = -4 - R() * 16, x = (R() * 2 - 1) * (2 - z * .7); if (pd(x, z) < .75) continue; const s = .05 + Math.pow(R(), 2.5) * .26; stone(x, z, s, s * .75); } scatterStones(group, kit, list);

  /* ---------- 蕨類、姑婆芋、灌叢 ---------- */
  { const frT = canvasTex(128, 512, x => { x.clearRect(0, 0, 128, 512); x.strokeStyle = '#5b7a34'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 512); x.lineTo(64, 10); x.stroke(); for (let y = 500; y > 8; y -= 15) { const w = 60 * Math.sin(Math.pow((512 - y) / 512, .55) * 3.14) + 2; for (const s of [-1, 1]) { x.fillStyle = ['#5f8a38', '#6f9a42', '#507830'][Math.floor(R() * 3)]; x.beginPath(); x.moveTo(64, y + 5); x.quadraticCurveTo(64 + s * w * .6, y - 9, 64 + s * w, y - 12); x.quadraticCurveTo(64 + s * w * .5, y + 7, 64, y + 7); x.fill(); } } });
    const p = [], uv = [], nn = [], ix = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 + R() * .4, L = .42 + R() * .16, b = p.length / 3; for (let s = 0; s <= 7; s++) { const t = s / 7, r = L * t, y = L * (Math.sin(t * 2.3) * .55), w = .075; for (const e of [-1, 1]) { p.push(Math.cos(a) * r - Math.sin(a) * w * e, y, Math.sin(a) * r + Math.cos(a) * w * e); uv.push(e * .5 + .5, t); nn.push(0, 1, .3); } if (s) { const i = b + s * 2; ix.push(i - 2, i - 1, i, i, i - 1, i + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); frT.wrapS = frT.wrapT = THREE.ClampToEdgeWrapping;
    const N = low ? 110 : 230, F = instanced(g, new THREE.MeshLambertMaterial({ map: frT, alphaTest: .4, side: THREE.DoubleSide }), N); let q = 0; while (F.count < N && q++ < 9000) { const z = -3.2 - Math.pow(R(), 1.2) * 18, x = (R() * 2 - 1) * (2.5 - z * .8), d = pd(x, z); if (d < .95 || (z > -8.5 && d < 1.7 && R() < .8)) continue; const s = .7 + R() * .9, l = .7 + R() * .45; F.put(x, heightAt(x, z) - .02, z, R() * 6.28, s, s, s, [l, l, l * .9]); if (s > 1.2 && z > -11) blocks.push([v3(x, heightAt(x, z) + .18, z), .3 * s, .1]); } F.castShadow = F.receiveShadow = true; group.add(F); }
  const taro = [[-4.9, -8.6, 1.5], [-5.6, -9.6, 1.7], [5.4, -6.4, 1.3], [6.2, -7.4, 1.6], [3.1, -10.9, 1.3], [3.9, -11.6, 1.6], [-1.0, -12.6, 1.2], [-3.4, -13.2, 1.6], [-5.0, -4.2, .95], [4.6, -4.6, .9], [-6.8, -7.2, 1.5], [.1, -16.5, 1.4], [5.4, -15, 1.7], [-4.4, -17, 1.7]];
  { const L = []; for (const [x, z, s] of taro) { L.push([x, heightAt(x, z) - .03, z, s * .92, .95 + R() * .15]); const a = R() * 6.28, X = x + Math.cos(a) * .5 * s, Z = z + Math.sin(a) * .35 * s; if (pd(X, Z) > .9) L.push([X, heightAt(X, Z) - .03, Z, s * (.5 + R() * .15), 1 + R() * .15]); blocks.push([v3(x, heightAt(x, z) + s * .5, z), .48 * s]); cover.push(v3(x * .94, heightAt(x, z), z - .5)); } group.add(alocasias(R, L)); }
  const shr = [[-3.0, -9.9, .55], [-5.8, -6.2, .7], [2.3, -12.9, .6], [5.6, -10.4, .85], [-1.6, -16.8, .7], [3.9, -13.6, .8], [-6.6, -10.8, .9], [1.1, -14.6, .4], [3.6, -4.9, .34], [-3.3, -4.6, .34]]; shr.forEach(b => { blocks.push([v3(b[0], heightAt(b[0], b[1]) + b[2] * .5, b[1]), b[2] * .95]); if (b[2] > .5) cover.push(v3(b[0], heightAt(b[0], b[1]), b[1] - b[2] * .7)); });
  const items = shr.map(b => [b[0], heightAt(b[0], b[1]) - .08, b[1], b[2]]); for (let i = 0, t = 0; i < 46 && t < 700; t++) { const z = -15 - R() * 26, x = (R() * 2 - 1) * (5 - z * .8); if (pd(x, z) < 1.3) continue; items.push([x, heightAt(x, z) - .1, z, .6 + R() * 1.1]); i++; } group.add(thicket(R, items, low, ['#39582e', '#4c7038', '#2c4726']));

  /* ---------- 遠處林木：一根根沒入霧裡 ---------- */
  const tops = []; { const W = new Wood(); W.tube(new Bole(62), .34, .066, 12, 9, .4, 6); W.uv.forEach((_, i) => { if (i % 2) W.uv[i] = W.p[(i - 1) / 2 * 3 + 1] * .7; }); const T = [], N = low ? 60 : 110; for (let t = 0; T.length < N && t < 5000; t++) { const z = -15 - Math.pow(R(), .8) * 40, x = (R() * 2 - 1) * (6 - z * .9); if (pd(x, z) < 1.5 || T.some(s => Math.hypot(s[0] - x, s[1] - z) < 1.7)) continue; T.push([x, z, .7 + R() * .9]); }
    const I = instanced(W.build(), bark, N); for (const [x, z, s] of T) { const l = .75 + R() * .4; const y = heightAt(x, z), tall = z > -20; if (!tall) tops.push(v3(x, y + 16.5, z)); I.put(x, y, z, R() * 6, s, tall ? 1 : .28, s, [l, l, l]); } I.castShadow = true; group.add(I);
    const sp = []; for (let t = 0; sp.length < (low ? 36 : 62) && t < 3000; t++) { const z = -17 - R() * 38, x = (R() * 2 - 1) * (8 - z * .95); if (pd(x, z) < 2 || sp.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.6)) continue; sp.push([x, z, 1.7 + R() * 1.1]); } group.add(forest(R, sp, G0 + .9, bark, low)); }

  for (let i = 0; i < 5; i++) perches.push({ pos: v3(-.6 + i * .32, WIN.bottom, -.17), dir: v3(1, 0, 0), kind: 'sill', group: 'sill', r: 0 });
  leafA.clear(perches.map(p => p.pos.clone().add(v3(0, .1, 0))), v3(0, 1.55, 1.4), .1);
  const canopy = createCanopy({ trees, tops, wood, bark, heightAt, low, eye: EYE }); canopy.dapple(ground); group.add(canopy.group);
  add(wood.build(), bark); add(logs.build(), mossBark); add(leafA.build(), leafMat(leafTex(R, { n: 38, len: 46, wid: .28, cols: ['#3f6632', '#54803c', '#2f5028', '#6d8f45'] }), .03));

  /* ---------- 流動的霧、細雨 ---------- */
  const fogT = softTex(256, 128, x => { for (let i = 0; i < 26; i++) { const X = 50 + R() * 156, Y = 46 + R() * 36, r = 20 + R() * 26, l = x.createRadialGradient(X, Y, 0, X, Y, r); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 256, 128); } }), mists = [];
  for (let i = 0; i < (low ? 16 : 26); i++) { const z = -5 - i * .85, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogT, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.scale.set(6 + R() * 5, 1.5 + R() * 1.8, 1); m.position.set(0, G0 + .35 + R() * 1.7, z); m.renderOrder = 2; m.userData = { x: (R() * 2 - 1) * 9, v: .16 + R() * .22, w: 11 - z * .5 }; group.add(m); mists.push(m); }
  const NR = 420, rp = new Float32Array(NR * 6), drops = Array.from({ length: NR }, () => [(R() * 2 - 1) * 7, R() * 7, -2.4 - R() * 11]), rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rainM = new THREE.LineBasicMaterial({ color: 0xdfe8ea, transparent: true, opacity: 0, depthWrite: false }), rain = new THREE.LineSegments(rainG, rainM); rain.frustumCulled = false; group.add(rain);

  /* ---------- 給鳥的取點 ---------- */
  const near = (x, z) => list.some(s => s[4] > .15 && Math.hypot(s[0] - x, s[2] - z) < s[4] + .5) || blocks.some(([c, r, s]) => s && s > .12 && s < .4 && Math.hypot(c.x - x, c.z - z) < .65);
  const fits = { litter: (x, z) => pd(x, z) > .5 && pd(x, z) < 3.2, trail: (x, z) => pd(x, z) < .5, stage: (x, z) => z > -9.4 && z < -5 && pd(x, z) < .95, moss: (x, z) => pd(x, z) > .3 && near(x, z) };
  const G = grounds({ eye: EYE, blocks, fits, height: heightAt, home: v3(-.3, heightAt(-.3, -7), -7), near: -4.2, depth: 8, spread: [.9, .42] });
  const out = {}, tint = new THREE.Color(0xb4c8b0), grey = new THREE.Color(), tmp = new THREE.Color();
  const P = { id: 'alpine', shade: { kind: 'needle', cover: .6 }, group, perches, ...G, heightAt: (x, z) => heightAt(x, z) + .01, G: G0, cover, landKinds: ['litter', 'trail', 'moss', 'stage'], land: 1, fog: .0, fogTo: 0,
    /** 林下光線：把時段光色壓暗、偏綠，並依濃霧拉近能見度 */
    grade(T) { for (const k in T) if (T[k]?.isColor) (out[k] ||= new THREE.Color()).copy(T[k]); else out[k] = T[k]; const f = P.fog, m = T.mist; out.sunI = T.sunI * lerp(.62, .12, f); out.hemi = T.hemi * lerp(1.12, 1.3, f); out.sky.multiply(tint); grey.copy(T.fog).lerp(tmp.setRGB(.62, .68, .68).multiplyScalar(lerp(.2, 1, 1 - T.stars)), .55); out.fog.copy(grey); out.fogN = lerp(lerp(7, 5, m), 3, f); out.fogF = lerp(lerp(46, 38, m), 25, f); out.hor.lerp(grey, .55 + .4 * f); out.zen.lerp(grey, .45 + .5 * f); out.hill.lerp(grey, .8); out.cloud.lerp(grey, .7); return out; },
    update(T, time, dt = .016) { wind.value = time; P.fog += (P.fogTo - P.fog) * (1 - Math.exp(-dt * .38)); const f = Math.max(P.fog, T.mist * .42);
      for (const m of mists) { const u = m.userData; m.position.x = ((u.x + time * u.v + u.w) % (u.w * 2) + u.w * 2) % (u.w * 2) - u.w; m.material.opacity = (.08 + f * .6) * (.22 + .78 * smooth(9, 14, -m.position.z)) * (1 - smooth(.8, 1, Math.abs(m.position.x) / u.w)); m.material.color.copy(T.fog); }
      const rn = smooth(.35, .8, P.fog); rain.visible = rn > .02; rainM.opacity = rn * .26; if (rain.visible) { drops.forEach((d, i) => { const y = ((d[1] - time * 3.4) % 6 + 6) % 6 - 1.1; rp.set([d[0], y, d[2], d[0] + .012, y + .1, d[2]], i * 6); }); rainG.attributes.position.needsUpdate = true; }
      canopy.update(T, (1 - P.fog) * (1 - T.stars) * smooth(.6, 1.9, T.sunI) * .65); } };
  return P;
}
