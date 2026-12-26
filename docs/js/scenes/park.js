/**
 * 公園場景（只管「長什麼樣」與「哪裡可以停」；出沒規則在 parkRules.js）
 * createParkScene() → { group, perches, groundPoint, trunk, lake, update, G }
 *
 * perch = { pos, dir, kind, group, r, line, k }（line、k：在哪根枝條的哪個位置）
 *   kind: branch 枝條 / top 樹梢 / low 矮枝 / sill 窗沿 / fruit 果枝
 */
import * as THREE from 'three';
import { seeded, smooth } from '../core/util.js';
import { WIN } from '../core/window.js';
import { barkMat, leafTex, leafMat, canvasTex, softTex, Wood, Foliage, wind } from './flora.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);
export const G = -1.0; // 地面高度

export function createParkScene({ low = false } = {}) {
  const group = new THREE.Group(), R = seeded(20), perches = [], EYE = v3(0, 1.55, 1.4);
  const add = (geo, mat, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; group.add(m); return m; };

  /* ---------- 步道與湖的位置（其他東西要避開） ---------- */
  const path = new THREE.CatmullRomCurve3([[-3.6, -1], [-1.7, -4.4], [.6, -7.8], [1.7, -11.5], [.4, -16], [-.6, -21], [2.4, -28], [9, -37]].map(p => v3(p[0], G, p[1])));
  const pathPts = path.getSpacedPoints(160), PW = .78;
  const pathDist = (x, z) => { let m = 1e9; for (const p of pathPts) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); };
  const lake = { c: v3(-10.5, G + .03, -23), rx: 7.5, rz: 4.6, r(a) { return 1 + .12 * Math.sin(a * 2 + 1) + .07 * Math.sin(a * 3); } };
  const inLake = (x, z, k = 1) => { const dx = (x - lake.c.x) / lake.rx, dz = (z - lake.c.z) / lake.rz; return Math.hypot(dx, dz) < lake.r(Math.atan2(dz, dx)) * k; };

  /* ---------- 草地 ---------- */
  const grassTex = canvasTex(512, 512, (x) => {
    x.fillStyle = '#6f8c42'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 15000; i++) { const X = R() * 512, Y = R() * 512, l = 4 + R() * 9, c = [['58,86,34'], ['126,156,72'], ['96,124,54'], ['158,160,92']][Math.floor(R() * 3.3)]; x.strokeStyle = `rgba(${c},${.25 + R() * .4})`; x.lineWidth = .7 + R(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (R() - .5) * 6, Y - l); x.stroke(); }
  }, true); grassTex.repeat.set(70, 70);
  { const g = new THREE.PlaneGeometry(160, 160, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = .5 + .25 * Math.sin(x * .55 + Math.sin(z * .4)) + .25 * Math.sin(z * .8 + x * .21); const near = inLake(x, z, 1.15) ? .75 : 1; c.push((.8 + n * .28) * near, (.84 + n * .16) * near, (.72 + n * .2) * near); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = add(g, new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 1 }), false); m.position.set(0, G, -40); }

  /* ---------- 步道 ---------- */
  { const tex = canvasTex(256, 512, (x) => {
      x.fillStyle = '#8d8474'; x.fillRect(0, 0, 256, 512);
      for (let r = 0; r < 12; r++) for (let k = -1; k < 4; k++) { const w = 74, X = k * w + (r % 2) * 37 + 4, Y = r * 42.66 + 2, s = 150 + R() * 40; x.fillStyle = `rgb(${s + 16},${s + 2},${s - 16})`; x.beginPath(); x.roundRect(X, Y, w - 5, 38, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(X + 3, Y + 2, w - 12, 3); }
      for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${R() < .5 ? '50,44,36' : '240,230,210'},.12)`; x.fillRect(R() * 256, R() * 512, 2, 2); }
      for (const e of [0, 236]) { const l = x.createLinearGradient(e ? 256 : 0, 0, e ? 226 : 30, 0); l.addColorStop(0, 'rgba(78,96,44,.95)'); l.addColorStop(1, 'rgba(78,96,44,0)'); x.fillStyle = l; x.fillRect(e ? 226 : 0, 0, 30, 512); }
    }, true);
    const p = [], uv = [], ix = [], N = 120, t = v3(); for (let i = 0; i <= N; i++) { const P = path.getPointAt(i / N); path.getTangentAt(i / N, t); const nx = -t.z, nz = t.x; for (const s of [-1, 1]) { p.push(P.x + nx * s * PW, G + .012, P.z + nz * s * PW); uv.push((s + 1) / 2, i / N * 14); } if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a, a - 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); add(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .92, side: THREE.DoubleSide }), false); }

  /* ---------- 湖（反射天色＋細波） ---------- */
  const wu = { sky: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, t: wind };
  { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = lake.r(-a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * lake.rx, Math.sin(a) * r * lake.rz); }
    const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: wu, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 w; uniform vec3 sky,deep,sunC; uniform float t;
        void main(){ float a=sin(w.x*3.1+w.z*9.+t*1.1)+sin(w.x*-2.3+w.z*14.-t*1.6)+sin(w.x*7.+w.z*5.+t*.8); float k=.62+.12*a*(.45+.55*sin(w.x*.9+sin(w.z*1.7+t*.3)*2.));
        vec3 c=mix(deep,sky,clamp(k,0.,1.)); c+=sunC*smoothstep(2.35,2.9,a)*.35; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` })); m.position.copy(lake.c); group.add(m);
    // 岸邊石與水草
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.3, 1), new THREE.MeshStandardMaterial({ color: 0x8d897c, roughness: 1 }), 34), o = new THREE.Object3D();
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + R() * .1, r = lake.r(a) * 1.02; o.position.set(lake.c.x + Math.cos(a) * r * lake.rx, G, lake.c.z + Math.sin(a) * r * lake.rz); o.scale.set(.7 + R(), .4 + R() * .5, .7 + R()); o.rotation.y = R() * 6; o.updateMatrix(); rock.setMatrixAt(i, o.matrix); } group.add(rock); }

  /* ---------- 樹 ---------- */
  const bark = barkMat(R, '#75685a'), bark2 = barkMat(R, '#5f5143'), wood = new Wood(), wood2 = new Wood();
  const figLeaf = new Foliage(R), camLeaf = new Foliage(R), shrub = new Foliage(R), bloom = new Foliage(R), fruits = [], stems = [];
  /** 主枝：放樣＋登錄停棲點 */
  const limb = (W, pts, r0, r1, o = {}) => {
    const c = W.tube(pts.map(p => v3(...p)), r0, r1, 22, 9), n = o.n || 0; for (let k = 0; k <= 1; k += .03) stems.push([c.getPointAt(k), r0 + (r1 - r0) * Math.pow(k, .85)]);
    const line = { len: c.getLength(), at(k) { const r = r0 + (r1 - r0) * Math.pow(k, .85); return { pos: c.getPointAt(k).add(v3(0, r * .92, 0)), dir: c.getTangentAt(k), r }; } };
    for (let i = 0; i < n; i++) { const k = (o.from ?? .4) + ((o.to ?? .97) - (o.from ?? .4)) * (n > 1 ? i / (n - 1) : 0); perches.push({ ...line.at(k), kind: o.kind || 'branch', group: o.group, line, k }); }
    return c;
  };
  /** 細枝與末端葉叢 */
  const twigs = (W, F, c, n, len, size, from = .35, bare = 0) => {
    for (let i = 0; i < n; i++) { const k = from + (1 - from) * R(), P = c.getPointAt(k), a = R() * 6.283, d = v3(Math.cos(a), -.45 + R() * 1.1, -.35 - R() * .8).normalize(), L = len * (.6 + R() * .7), E = P.clone().addScaledVector(d, L), M = P.clone().lerp(E, .5).add(v3(0, -.05, 0));
      W.tube([P, M, E], .014, .004, 4, 4); if (R() > bare) for (let q = 0; q < 3; q++) F.add(P.clone().lerp(E, .55 + q * .24).add(v3((R() - .5) * .14, (R() - .5) * .14, (R() - .5) * .14)), P.clone().add(v3(0, -.4, 0)), size * (.8 + R() * .5), .85 + R() * .25); }
  };
  /** 樹梢：凸出樹冠的細枝，頂端可停 */
  const spire = (W, F, P, tip, group) => { const a = v3(...P), b = v3(...tip); W.tube([a, a.clone().lerp(b, .5).add(v3(.06, 0, 0)), b], .035, .012, 8, 6); perches.push({ pos: b.clone().add(v3(0, .01, 0)), dir: v3(1, 0, .2).normalize(), kind: 'top', group, r: .012 }); };

  // 雀榕（右，近景主角）：果實直接長在枝幹上
  { wood.tube([v3(5.0, G - .1, -7.6), v3(4.8, .1, -7.4), v3(4.5, 1.2, -7.2), v3(4.5, 2.4, -7.2)], .5, .3, 20, 18, .7);
    for (const s of [[4.55, -6.95, 4.25], [5.3, -7.2, 5.0], [4.9, -7.0, 4.75]]) wood.tube([v3(s[2], 1.7, -7.0), v3(s[0], .5, s[1]), v3(s[0] + .05, G - .05, s[1] + .1)], .05, .07, 10, 6); // 氣根
    const B = [
      limb(wood, [[4.5, .9, -7.1], [2.9, 1.55, -6.3], [1.2, 1.72, -5.8], [-.35, 1.62, -5.5]], .17, .035, { n: 9, from: .32, group: 'fig1', kind: 'fruit' }),
      limb(wood, [[4.5, 1.5, -7.2], [3.3, 2.5, -6.6], [2.2, 3.1, -6.3], [1.0, 3.3, -6.2]], .15, .03, { n: 6, from: .42, group: 'fig2', kind: 'fruit' }),
      limb(wood, [[4.5, 1.8, -7.2], [5.8, 2.5, -6.7], [7.4, 2.9, -6.4]], .15, .035, { n: 4, from: .4, group: 'fig3', kind: 'fruit' }),
      limb(wood, [[4.5, 2.2, -7.2], [4.4, 3.4, -7.3], [4.0, 4.5, -7.2]], .2, .05), limb(wood, [[4.5, 2.2, -7.2], [5.6, 3.4, -7.6], [6.5, 4.3, -7.6]], .16, .04),
      limb(wood, [[4.6, 1.0, -7.0], [4.5, 1.35, -5.9], [3.9, 1.5, -4.9], [3.0, 1.42, -4.3]], .1, .025, { n: 5, from: .5, group: 'fig6', kind: 'fruit' })];
    B.forEach((c, i) => twigs(wood, figLeaf, c, [26, 24, 18, 14, 14, 18][i], .5, .44, .35));
    for (const b of [[3.0, 4.0, -7.2, 1.15], [4.4, 4.7, -7.6, 1.3], [5.8, 4.2, -7.8, 1.25], [7.0, 3.6, -7.2, 1.05], [1.6, 3.9, -7.0, .8], [5.6, 2.9, -8.0, .9]]) figLeaf.blob(v3(b[0], b[1], b[2]), b[3], low ? 110 : 190, .5);
    [[2.4, 4.3, -6.8, 2.3, 5.35, -6.7], [3.6, 5.0, -7.1, 3.5, 6.1, -7.0], [4.8, 5.5, -7.3, 4.9, 6.3, -7.2], [1.3, 3.9, -6.6, .95, 4.8, -6.5], [6.4, 4.7, -7.3, 6.5, 5.7, -7.1]].forEach((s, i) => spire(wood, figLeaf, s.slice(0, 3), s.slice(3), 'figtop'));
    for (const c of [B[0], B[1], B[2], B[5]]) for (let i = 0; i < 44; i++) { const k = .22 + R() * .76, P = c.getPointAt(k), a = R() * 6.283, r = .03 + .1 * (1 - k); fruits.push(P.clone().add(v3(Math.cos(a) * r * .5, Math.sin(a) * r - .02, Math.sin(a * 2) * r * .4))); }
    for (let i = 0; i < 46; i++) { const c = B[[0, 1, 2, 5][i % 4]], P = c.getPointAt(.4 + R() * .6); bloom.add(P.clone().add(v3((R() - .5) * .6, (R() - .3) * .5, (R() - .5) * .5)), P, .3, 1.05); } }

  // 樟樹（左）：粗直樹幹給小啄木，附樹洞
  const trunkC = new THREE.CatmullRomCurve3([v3(-4.6, G - .1, -7), v3(-4.55, .3, -7), v3(-4.6, 1.5, -7.05), v3(-4.8, 3.0, -7.2)]);
  const trunkR = k => .4 + (.24 - .4) * Math.pow(k, .85);
  const trunk = { hole: { h: .57, a: .28 }, at(h, a) { const P = trunkC.getPointAt(h), n = v3(Math.sin(a), 0, Math.cos(a)); return { pos: P.clone().addScaledVector(n, trunkR(h) * 1.03), n }; } };
  { wood2.tube(trunkC, .4, .24, 22, 18, .55);
    const B = [
      limb(wood2, [[-4.75, 2.2, -7.1], [-3.6, 2.5, -6.7], [-2.4, 2.72, -6.4], [-1.5, 2.68, -6.3]], .13, .03, { n: 6, from: .4, group: 'cam1' }),
      limb(wood2, [[-4.7, 1.9, -7.1], [-5.6, 2.3, -6.4], [-6.6, 2.5, -5.9]], .12, .03, { n: 4, from: .4, group: 'cam2' }),
      limb(wood2, [[-4.8, 2.9, -7.2], [-4.4, 3.9, -7.3], [-3.7, 4.7, -7.3]], .18, .04), limb(wood2, [[-4.8, 2.9, -7.2], [-5.5, 3.9, -7.4], [-6.2, 4.8, -7.5]], .17, .04)];
    B.forEach((c, i) => twigs(wood2, camLeaf, c, [22, 16, 16, 16][i], .5, .42, .4));
    for (const b of [[-3.6, 4.4, -7.6, 1.15], [-5.0, 4.9, -7.9, 1.3], [-6.3, 4.3, -7.6, 1.2], [-2.6, 3.9, -7.2, .75], [-7.2, 3.5, -7.0, .9]]) camLeaf.blob(v3(b[0], b[1], b[2]), b[3], low ? 110 : 190, .46);
    [[-2.9, 4.3, -7.0, -2.5, 5.2, -6.9], [-4.1, 5.2, -7.3, -4.0, 6.2, -7.2], [-5.4, 5.7, -7.4, -5.5, 6.5, -7.3]].forEach(s => spire(wood2, camLeaf, s.slice(0, 3), s.slice(3), 'camtop'));
    // 左側一根光禿枯枝：伯勞、大卷尾愛站的制高點
    const c = limb(wood2, [[-4.7, 2.5, -7.1], [-3.4, 3.2, -6.5], [-2.2, 3.55, -6.1], [-1.55, 4.0, -6.0]], .07, .016); perches.push({ pos: c.getPointAt(1).add(v3(0, .012, 0)), dir: v3(.8, 0, .4).normalize(), kind: 'top', group: 'snag', r: .012 });
    const h = trunk.at(trunk.hole.h, trunk.hole.a), hm = new THREE.Mesh(new THREE.CircleGeometry(.105, 24), new THREE.MeshBasicMaterial({ color: 0x120c08 })); hm.position.copy(h.pos).addScaledVector(h.n, .012); hm.lookAt(hm.position.clone().add(h.n)); hm.scale.y = 1.2; group.add(hm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.115, .022, 8, 26), new THREE.MeshStandardMaterial({ color: 0x8a6b4c, roughness: 1 })); rim.position.copy(hm.position); rim.quaternion.copy(hm.quaternion); rim.scale.y = 1.2; group.add(rim); }

  // 窗前橫枝：麻雀排排站的地方
  { const c = limb(wood2, [[-3.7, 3.15, -2.2], [-2.3, 2.66, -2.6], [-1.2, 2.32, -2.85], [0, 2.1, -3.0], [1.15, 2.13, -3.1]], .055, .017, { n: 13, from: .4, to: .985, group: 'front' });
    twigs(wood2, camLeaf, c, 16, .34, .24, .08, .1); twigs(wood2, camLeaf, c, 3, .25, .2, .9); }

  // 灌叢與矮枝：斑文鳥、赤腹鶇
  const bushes = [[-2.9, -5.6, .62, 'bushL'], [3.1, -5.2, .6, 'bushR'], [-6.4, -5.2, .8], [6.4, -5.0, .8], [-3.6, -11.5, .8], [4.3, -12, .85], [-7.4, -13, .9], [7.6, -11, 1]];
  for (const [x, z, r, name] of bushes) {
    (name === 'bushR' || !name ? shrub : shrub).blob(v3(x, G + r * .55, z), r, low ? 90 : 150, .34, .75);
    if (name) { const s = name === 'bushL' ? 1 : -1;
      limb(wood2, [[x - .1, G, z + .1], [x + s * .15, G + .75, z + .25], [x + s * .7, G + 1.12, z + .35], [x + s * 1.5, G + 1.2, z + .4]], .035, .012, { n: 6, from: .5, kind: 'low', group: name });
      limb(wood2, [[x, G, z], [x - s * .3, G + .9, z + .15], [x - s * .95, G + 1.42, z + .15]], .03, .012, { n: 4, from: .6, kind: 'low', group: name + '2' }); }
    for (let i = 0; i < (name ? 9 : 5); i++) { const a = R() * 6.28; bloom.add(v3(x + Math.cos(a) * r * .8, G + r * (.8 + R() * .35), z + Math.abs(Math.sin(a)) * r * .8), v3(x, G, z), .26, 1); }
  }

  // 窗沿
  for (let i = 0; i < 5; i++) perches.push({ pos: v3(-.6 + i * .32, WIN.bottom, -.17), dir: v3(1, 0, 0), kind: 'sill', group: 'sill', r: 0 });

  // 被別的枝幹擋住的停棲點不用，再清出葉間視線、合成
  { const eye = v3(0, 1.62, 0), ab = v3(), ap = v3(); for (let y = G; y < 2.6; y += .1) { stems.push([v3(-4.6, y, -7), .38], [v3(4.65, y, -7.2), .4]); }
    const ok = perches.filter(p => { ab.copy(p.pos).sub(eye); ab.y += .12; const L2 = ab.lengthSq(); return !stems.some(([q, r]) => { ap.copy(q).sub(eye); const k = ap.dot(ab) / L2; return k > 0 && k < .95 && ap.addScaledVector(ab, -k).length() < r * k + .07; }); }); perches.length = 0; perches.push(...ok); }
  const pts = perches.map(p => p.pos.clone().add(v3(0, .12, 0))); for (const f of [figLeaf, camLeaf, shrub, bloom]) f.clear(pts, EYE, .09);
  add(wood.build(), bark); add(wood2.build(), bark2);
  add(figLeaf.build(), leafMat(leafTex(R, { n: 24, len: 56, wid: .46, cols: ['#4f8038', '#6fa04a', '#3f6b2f', '#87ad52'] })));
  const camTex = leafTex(R, { n: 34, len: 42, wid: .42, cols: ['#4a7434', '#668f40', '#385c2a', '#8aa04c'] }); add(camLeaf.build(), leafMat(camTex));
  add(shrub.build(), leafMat(leafTex(R, { n: 40, len: 34, wid: .5, cols: ['#3f6d31', '#5a8a3e', '#2f5526'] }), .012));
  add(bloom.build(), leafMat(leafTex(R, { n: 16, len: 34, flower: { p: .75, col: '#f3a9b8' } }), .02), false);
  { const f = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshStandardMaterial({ roughness: .5 }), fruits.length), o = new THREE.Object3D(), c = new THREE.Color(), cs = [0xc6413a, 0xd9685a, 0xe39a8c, 0xa93438];
    fruits.forEach((p, i) => { o.position.copy(p); o.scale.setScalar(.75 + R() * .5); o.updateMatrix(); f.setMatrixAt(i, o.matrix); f.setColorAt(i, c.set(cs[i % 4])); }); group.add(f); }

  /* ---------- 遠方樹群：三種樹形 × 實例化 ---------- */
  { const protos = [0, 1, 2].map(k => { const W = new Wood(), F = new Foliage(R), H = 3.2 + k * .5; W.tube([v3(0, 0, 0), v3(.1, H * .4, 0), v3(0, H * .85, 0)], .24, .1, 6, 7);
      const n = 6 + k; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = i === 0 ? 0 : 1.0 + R() * .5; F.blob(v3(Math.cos(a) * r, H * (.5 + R() * .58), Math.sin(a) * r), 1.05 + R() * .4, low ? 44 : 70, .85); } return [W.build(), F.build()]; });
    const spots = []; let guard = 0; const want = low ? 50 : 84;
    while (spots.length < want && guard++ < 4000) { const z = -13 - Math.pow(R(), .8) * 46, x = (R() * 2 - 1) * (9 + -z * .95); if (pathDist(x, z) < 2.4 || inLake(x, z, 1.25)) continue;
      const kx = x / (z - 1.5), lx = lake.c.x / (lake.c.z - 1.5); if (z > lake.c.z - 4 && Math.abs(kx - lx) < .22) continue; if (z > -19 && Math.abs(x) < 4.5) continue; if (spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.3)) continue; spots.push([x, z]); }
    const mats = [['#4a7a3a', '#6c9a48', '#375f2c'], ['#5e8a3c', '#84a84e', '#48702f'], ['#41703c', '#5a8c4c', '#2f5630']].map(c => leafMat(leafTex(R, { n: 44, len: 30, cols: c }), .035));
    protos.forEach(([w, f], k) => { const S = spots.filter((_, i) => i % 3 === k), a = new THREE.InstancedMesh(w, bark2, S.length), b = new THREE.InstancedMesh(f, mats[k], S.length), o = new THREE.Object3D(), c = new THREE.Color();
      S.forEach((s, i) => { o.position.set(s[0], G, s[1]); o.rotation.y = R() * 6.28; const q = .95 + R() * .7; o.scale.set(q, q * (.9 + R() * .3), q); o.updateMatrix(); a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); const l = .86 + R() * .25; b.setColorAt(i, c.setRGB(l * (.95 + R() * .12), l, l * .95)); });
      a.castShadow = b.castShadow = true; b.receiveShadow = false; group.add(a, b); }); }

  // 林緣灌木帶：遮住地平線，讓遠景有層次
  { const F = new Foliage(R); F.blob(v3(0, .5, 0), 1.1, low ? 60 : 90, .62, .7); F.blob(v3(1.1, .4, .2), .8, low ? 30 : 50, .55, .7); F.blob(v3(-1.0, .45, -.1), .85, low ? 30 : 50, .55, .7);
    const N = 74, I = new THREE.InstancedMesh(F.build(), leafMat(leafTex(R, { n: 40, len: 36, cols: ['#4a7440', '#5f8c48', '#3a6034'] })), N), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0, tries = 0;
    while (i < N) { const belt = i < 50, z = belt ? -36 - R() * 12 : -15 - R() * 18, x = belt ? (i / 49 * 2 - 1) * 46 + R() * 2 : (R() * 2 - 1) * (7 - z * .8); if (tries++ < 900 && (pathDist(x, z) < 1.8 || inLake(x, z, 1.35) || (!belt && z > lake.c.z && Math.abs(x / (z - 1.5) - lake.c.x / (lake.c.z - 1.5)) < .24))) { if (belt) { o.scale.setScalar(0); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i++, c.set(0xffffff)); } continue; }
      const q = belt ? 1.7 + R() * 1.3 : .8 + R() * .7; o.position.set(x, G - .1, z); o.rotation.y = R() * 6.28; o.scale.set(q * 1.2, q, q); o.updateMatrix(); I.setMatrixAt(i, o.matrix); const l = .8 + R() * .3; I.setColorAt(i++, c.setRGB(l, l, l * .95)); } group.add(I); }

  /* ---------- 草叢、落葉、小花 ---------- */
  { const p = [], c = [], ix = []; for (let k = 0; k < 7; k++) { const a = R() * 6.28, r = R() * .06, h = .06 + R() * .085, lx = (R() - .5) * .07, lz = (R() - .5) * .07, X = Math.cos(a) * r, Z = Math.sin(a) * r, w = .006, b = p.length / 3, q = R() * 3.14; p.push(X - Math.cos(q) * w, 0, Z - Math.sin(q) * w, X + Math.cos(q) * w, 0, Z + Math.sin(q) * w, X + lx, h, Z + lz); const g = .85 + R() * .3; c.push(.17 * g, .28 * g, .07 * g, .17 * g, .28 * g, .07 * g, .42 * g, .55 * g, .17 * g); ix.push(b, b + 1, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uW = wind; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x+=position.y*.35*sin(uW*1.7+instanceMatrix[3].x*1.3+instanceMatrix[3].z);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
    const N = low ? 5000 : 13000, I = new THREE.InstancedMesh(g, m, N), o = new THREE.Object3D(); let i = 0;
    while (i < N) { const z = -1.6 - Math.pow(R(), 1.35) * 17, x = (R() * 2 - 1) * (3.5 - z * .85); if (pathDist(x, z) < PW - .05) continue; o.position.set(x, G, z); o.rotation.y = R() * 6.28; o.scale.setScalar(.75 + R() * .7); o.updateMatrix(); I.setMatrixAt(i++, o.matrix); } I.receiveShadow = true; I.frustumCulled = false; group.add(I);
    const ls = new THREE.Shape(); ls.moveTo(0, -.04); ls.quadraticCurveTo(.028, 0, 0, .045); ls.quadraticCurveTo(-.028, 0, 0, -.04); const lg = new THREE.ShapeGeometry(ls, 5); lg.rotateX(-Math.PI / 2);
    const L = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), 420), cl = new THREE.Color(), cs = [0xb98a3c, 0x9c6230, 0xc9a650, 0x7e5a34, 0xa8502c];
    for (let k = 0; k < 420; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 3.4, t = k % 2 ? [4.2, -6.6] : [-4.3, -6.4]; o.position.set(t[0] + Math.cos(a) * r, G + .03 + R() * .03, t[1] + Math.sin(a) * r); o.rotation.set((R() - .5) * .7, R() * 6.28, (R() - .5) * .7); o.scale.setScalar(.8 + R() * .8); o.updateMatrix(); L.setMatrixAt(k, o.matrix); L.setColorAt(k, cl.set(cs[k % 5])); } L.receiveShadow = true; group.add(L);
    const D = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 7, 5), new THREE.MeshStandardMaterial({ roughness: .8 }), 260); for (let k = 0; k < 260; k++) { let x, z; const q = k % 9, cx = [-1.2, 2.6, -3.4, 4, 0, -6, 6, 3, -2][q], cz = [-8, -8.5, -9, -10, -12, -9, -9.5, -6.6, -13][q]; do { x = cx + (R() - .5) * 2.4; z = cz + (R() - .5) * 1.6; } while (pathDist(x, z) < PW); o.position.set(x, G + .09 + R() * .05, z); o.rotation.set(0, 0, 0); o.scale.set(1, .6, 1); o.updateMatrix(); D.setMatrixAt(k, o.matrix); D.setColorAt(k, cl.set([0xffffff, 0xf4cf4a, 0xf6f0ff][k % 3])); } group.add(D); }

  /* ---------- 長椅與路燈 ---------- */
  { const m = new THREE.MeshStandardMaterial({ color: 0x8a5f3c, roughness: .7 }), k = new THREE.MeshStandardMaterial({ color: 0x2e3634, roughness: .5, metalness: .4 }), b = new THREE.Group(); b.position.set(3.35, G, -12.2); b.rotation.y = -.75; group.add(b);
    const bx = (w, h, d, x, y, z, mt, rx = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); q.position.set(x, y, z); q.rotation.x = rx; q.castShadow = q.receiveShadow = true; b.add(q); };
    for (let i = 0; i < 4; i++) bx(1.5, .035, .095, 0, .44, -.17 + i * .115, m); for (let i = 0; i < 3; i++) bx(1.5, .1, .03, 0, .58 + i * .125, -.27 - i * .03, m, -.2); for (const s of [-.62, .62]) { bx(.05, .44, .05, s, .22, .16, k); bx(.05, .92, .05, s, .46, -.27, k, -.1); bx(.05, .04, .5, s, .41, 0, k); } }
  const lampG = new THREE.Group(); lampG.position.set(-1.5, G, -12.6); group.add(lampG);
  const iron = new THREE.MeshStandardMaterial({ color: 0x26302d, roughness: .5, metalness: .5 }), bulb = new THREE.MeshBasicMaterial({ color: 0xffffff });
  { const po = new THREE.Mesh(new THREE.LatheGeometry([[.12, 0], [.12, .08], [.06, .2], [.035, .35], [.03, 2.5], [.06, 2.54], [.03, 2.6]].map(a => new THREE.Vector2(...a)), 16), iron); po.castShadow = true; lampG.add(po); const gl = new THREE.Mesh(new THREE.SphereGeometry(.15, 20, 14), bulb); gl.position.y = 2.74; lampG.add(gl); const cp = new THREE.Mesh(new THREE.ConeGeometry(.2, .12, 20), iron); cp.position.y = 2.93; lampG.add(cp); }
  const lampL = new THREE.PointLight(0xffb866, 0, 11, 1.5); lampL.position.set(-1.5, G + 2.6, -12.5); group.add(lampL);
  const haloM = new THREE.SpriteMaterial({ map: softTex(128, 128, x => { const l = x.createRadialGradient(64, 64, 2, 64, 64, 64); l.addColorStop(0, 'rgba(255,214,150,.9)'); l.addColorStop(.25, 'rgba(255,190,110,.3)'); l.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = l; x.fillRect(0, 0, 128, 128); }, [255, 200, 128]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), halo = new THREE.Sprite(haloM); halo.position.set(-1.5, G + 2.74, -12.45); halo.scale.setScalar(2); group.add(halo);

  /* ---------- 給鳥用的地面取點 ---------- */
  const solid = [[5, -7.4, .9], [-4.6, -7, .75], [3.35, -12.2, 1], [-1.5, -12.6, .3], ...bushes.map(b => [b[0], b[1], b[2] + .1])];
  const hides = [...bushes.map(b => [v3(b[0], G + b[2] * .55, b[1]), b[2] * 1.02]), ...[0, .5, 1, 1.5].flatMap(h => [[v3(-4.6, G + h, -7), .5], [v3(4.8, G + h, -7.3), .65]])], s1 = v3(), s2 = v3();
  const seen = (x, z) => { s1.set(x, G + .16 - 1.62, z); const L2 = s1.lengthSq(); return !hides.some(([c, r]) => { s2.copy(c); s2.y -= 1.62; const k = s2.dot(s1) / L2; return k < .98 && s2.addScaledVector(s1, -k).length() < r; }); };
  const groundPoint = (kind = 'ground', near, rad = 1.6) => {
    for (let i = 0; i < 40; i++) {
      let x, z; if (near) { const a = Math.random() * 6.283, r = .3 + Math.random() * rad; x = near.x + Math.cos(a) * r; z = near.z + Math.sin(a) * r; }
      else if (kind === 'path') { const p = path.getPointAt(.16 + Math.random() * .22); x = p.x + (Math.random() - .5) * PW * 1.3; z = p.z; } else { z = -4.7 - Math.random() * 5; x = (Math.random() * 2 - 1) * (1.1 - z * .42); }
      if (z > -4.0 || z < -11.5 || Math.abs(x) > 1.4 - z * .5 || !seen(x, z)) continue; if (solid.some(s => Math.hypot(s[0] - x, s[1] - z) < s[2])) continue;
      if (!near && kind === 'ground' && pathDist(x, z) < PW) continue; return v3(x, G + .015, z);
    } return near ? near.clone() : v3(0, G + .015, -6.5);
  };

  const amb = new THREE.Color();
  const water = { y: lake.c.y, over: (x, z) => inLake(x, z), gate: () => v3(lake.c.x - lake.rx * .55, lake.c.y, lake.c.z - .6), point() { for (let i = 0; i < 20; i++) { const x = lake.c.x + (.1 + Math.random() * .7) * lake.rx, z = lake.c.z + (Math.random() * 1.2 - .45) * lake.rz; if (inLake(x, z, .84)) return v3(x, lake.c.y, z); } return lake.c.clone(); } };
  return { id: 'park', shade: { kind: 'broad', cover: .45 }, group, perches, groundPoint, trunk, water, landKinds: ['ground', 'path'], heightAt: () => G + .015, G,
    update(T, time) { wind.value = time; wu.sky.value.copy(T.hor).lerp(T.zen, .45); wu.deep.value.copy(T.hill).multiplyScalar(.55); wu.sunC.value.copy(T.glow); lampL.intensity = T.lamp * 14; bulb.color.setRGB(.75, .75, .7).lerp(amb.setRGB(3, 2.1, 1.1), T.lamp); haloM.opacity = T.lamp * .75; } };
}
