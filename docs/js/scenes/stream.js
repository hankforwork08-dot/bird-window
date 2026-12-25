/**
 * 溪流場景（只管長相與可停的位置；出沒規則在 streamRules.js）
 *
 * 地面取點種類
 *   beach 石灘 / shallow 淺水 / mud 泥灘與草叢邊 / grass 岸邊草地
 * 停棲點種類
 *   rock 小石 / bigrock 大石 / over 水面上低枝 / reed 芒草桿 / branch、top 樹 / sill 窗沿
 */
import * as THREE from 'three';
import { seeded, smooth, clamp, lerp } from '../core/util.js';
import { WIN } from '../core/window.js';
import { barkMat, leafTex, leafMat, canvasTex, softTex, Wood, Foliage, wind, forest, thicket, bladeMat, clump, instanced } from './flora.js';
import { createFlow } from './flow.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

export function createStreamScene({ low = false } = {}) {
  const group = new THREE.Group(), R = seeded(77), perches = [], G = -1.0, WY = G - .1, EYE = v3(0, 1.62, 0);
  const add = (g, m, cast = true, recv = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; group.add(o); return o; };

  /* ---------- 河道：中心線＋寬度 ---------- */
  const course = new THREE.CatmullRomCurve3([[17, -4.6], [10, -5.6], [4.4, -6.9], [.4, -8.8], [-2.4, -12], [-1.6, -16.5], [1.8, -21], [2.2, -27], [-2, -35], [-9, -46]].map(p => v3(p[0], 0, p[1])));
  const N = 260, cp = course.getSpacedPoints(N), halfW = k => lerp(2.1, 1.75, smooth(.1, .45, k)) + .35 * Math.sin(k * 23) + 1.4 * smooth(.62, .9, k);
  /** 回傳 {d 離岸距離(負=水中), k 沿河位置, s 左右} */
  const probe = (x, z) => { let m = 1e9, j = 0; for (let i = 0; i <= N; i += 4) { const q = (cp[i].x - x) ** 2 + (cp[i].z - z) ** 2; if (q < m) { m = q; j = i; } } const a = Math.max(0, j - 4), b = Math.min(N, j + 4); for (let i = a; i <= b; i++) { const q = (cp[i].x - x) ** 2 + (cp[i].z - z) ** 2; if (q < m) { m = q; j = i; } } const n = cp[Math.min(N, j + 1)], p = cp[Math.max(0, j - 1)], cr = (n.x - p.x) * (z - cp[j].z) - (n.z - p.z) * (x - cp[j].x); return { d: Math.sqrt(m) - halfW(j / N), k: j / N, s: Math.sign(cr) }; };
  const bump = (x, z) => Math.sin(x * 1.7 + z) * .5 + Math.sin(z * 2.3 - x * .8) * .5;
  /** 近岸（窗戶這側）是平緩石灘，對岸有一段泥灘 */
  const beachW = q => q.s > 0 ? 1.7 + .5 * Math.sin(q.k * 31) : .75 + .55 * Math.sin(q.k * 27 + 1);
  const heightAt = (x, z, q = probe(x, z)) => q.d < 0 ? WY - .02 - .34 * smooth(0, 1.7, -q.d) + bump(x * 2, z * 2) * .012 : WY - .02 + .14 * smooth(0, beachW(q) + .5, q.d) + .16 * smooth(1.5, 6, q.d) * (.5 + .5 * bump(x * .3, z * .3));

  /* ---------- 地形：草地／礫石／泥地依離水距離混合 ---------- */
  const grassT = canvasTex(512, 512, x => { x.fillStyle = '#6f8a44'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const X = R() * 512, Y = R() * 512, l = 4 + R() * 10; x.strokeStyle = `rgba(${[['58,84,34'], ['122,150,70'], ['94,120,54'], ['166,158,92']][Math.floor(R() * 3.6)]},${.25 + R() * .4})`; x.lineWidth = .7 + R(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (R() - .5) * 6, Y - l); x.stroke(); } }, true);
  const gravelT = canvasTex(512, 512, x => { x.fillStyle = '#6d675b'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const r = 3 + Math.pow(R(), 3) * 20, X = R() * 512, Y = R() * 512, t = 96 + R() * 96, w = R() * 16, an = R() * 3, f = .6 + R() * .35; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { if (X + dx < -30 || X + dx > 542 || Y + dy < -30 || Y + dy > 542) continue; x.fillStyle = 'rgba(30,26,20,.45)'; x.beginPath(); x.ellipse(X + dx + 1.5, Y + dy + 2, r, r * f, an, 0, 7); x.fill(); x.fillStyle = `rgb(${t + w},${t + w * .4},${t - w * .7})`; x.beginPath(); x.ellipse(X + dx, Y + dy, r, r * f, an, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,245,.12)'; x.beginPath(); x.ellipse(X + dx - r * .2, Y + dy - r * .22, r * .55, r * f * .5, an, 0, 7); x.fill(); } } }, true);
  { const nx = low ? 130 : 200, nz = low ? 130 : 200, p = [], uv = [], sp = [], col = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const b = j / nz, z = -1 - 13 * b - 66 * b * b * b, u = i / nx * 2 - 1, W = 12 + (-z) * 1.05, x = u * W * (.6 + .4 * Math.abs(u)), q = probe(x, z), y = heightAt(x, z, q), bw = beachW(q);
      p.push(x, y, z); uv.push(x * .42, z * .42); const g = 1 - smooth(bw * .75, bw * 1.15 + .25, q.d + bump(x * 1.6, z * 1.6) * .22), mud = q.s < 0 && q.d > -.5 ? smooth(.1, .3, q.k) * (1 - smooth(.42, .5, q.k)) * g : 0; sp.push(g, mud);
      const n = .92 + .1 * bump(x * .5, z * .45), wet = q.d < .22 ? .62 : lerp(.66, 1, smooth(.2, .7, q.d)); const w = g > .3 ? wet : 1; col.push(n * w, n * w, n * w * .97); if (i && j) { const a = j * (nx + 1) + i; ix.push(a - nx - 2, a - nx - 1, a - 1, a - 1, a - nx - 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('splat', new THREE.Float32BufferAttribute(sp, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix.reverse()); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: grassT, vertexColors: true, roughness: 1, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.gT = { value: gravelT }; s.vertexShader = 'attribute vec2 splat; varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=splat;'); s.fragmentShader = 'uniform sampler2D gT; varying vec2 vS;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec3 gv=texture2D(gT,vMapUv*1.15).rgb; vec3 mu=mix(gv*vec3(.5,.42,.32),vec3(.15,.11,.075),.72); diffuseColor.rgb=mix(diffuseColor.rgb,mix(gv,mu,vS.y),smoothstep(.25,.75,vS.x+(gv.r-.3)*.35));'); };
    if (g.attributes.normal.getY(5) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); }
    add(g, m, false); }

  /* ---------- 石頭 ---------- */
  const stone = seed => { const g = new THREE.IcosahedronGeometry(1, low ? 2 : 3), p = g.attributes.position, v = new V(), r = seeded(seed), f = [r() * 9, r() * 9, r() * 9]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + .16 * Math.sin(v.x * 2.4 + f[0]) + .12 * Math.sin(v.z * 3.1 + f[1]) + .05 * Math.sin(v.x * 7 + v.y * 6 + f[2]); p.setXYZ(i, v.x * k, Math.min(v.y * k, .86 + .05 * Math.sin(v.x * 3 + f[1])), v.z * k); } g.computeVertexNormals(); { const n = g.attributes.normal, H = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(q => q.toFixed(3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i); (H.get(k) || H.set(k, new V()).get(k)).add(v.fromBufferAttribute(n, i)); } for (let i = 0; i < p.count; i++) { v.copy(H.get(key(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); } } return g; };
  const stoneT = canvasTex(256, 256, x => { x.fillStyle = '#9b968a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${R() < .5 ? '58,54,46' : '214,210,198'},${.05 + R() * .16})`; const r = 1 + R() * 5; x.beginPath(); x.arc(R() * 256, R() * 256, r, 0, 7); x.fill(); } });
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneT, roughness: .82 }); stoneM.onBeforeCompile = s => { // 水線以下濕而深，頂端帶一點青苔
    s.vertexShader = 'varying vec3 wP;varying float wN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 q4=vec4(transformed,1.); vec3 n3=objectNormal;\n #ifdef USE_INSTANCING\n q4=instanceMatrix*q4; n3=mat3(instanceMatrix)*n3;\n #endif\n wP=(modelMatrix*q4).xyz; wN=normalize(n3).y;');
    s.fragmentShader = 'varying vec3 wP;varying float wN;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float h=wP.y-(${WY.toFixed(3)}); diffuseColor.rgb*=mix(.42,1.,smoothstep(.02,.13,h)); float mo=smoothstep(.35,.8,wN+.25*sin(wP.x*9.)*sin(wP.z*11.))*smoothstep(.12,.3,h); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.2,.075),mo*.5);`); };
  const kinds = [1, 2, 3].map(stone), foam = [];
  const S = [[], [], []], boulder = (x, z, s, h, o = {}) => { const k = S.length && Math.floor(R() * 3), y = o.y ?? heightAt(x, z); S[k].push([x, y, z, R() * 6.28, s, h, s * (.75 + R() * .4), .8 + R() * .35]); const top = y + h * .84; if (probe(x, z).d < .15) foam.push([x, z, s]); if (o.kind) perches.push({ pos: v3(x, top, z), dir: null, kind: o.kind, group: 'r' + perches.length, r: .01 }); };
  for (const [x, z, s, h] of [[1.5, -7.6, .3, .46], [-.4, -8.9, .27, .42], [2.8, -8.0, .32, .5], [-1.6, -10.6, .3, .47], [4.6, -6.6, .26, .42], [-3.2, -12.6, .34, .5], [.4, -10.0, .24, .4], [-1.2, -14.8, .36, .54]]) boulder(x, z, s, h, { kind: 'rock', y: WY - .2 });
  for (const [x, z, s, h] of [[-1.75, -8.6, .62, .74], [3.7, -9.1, .7, .86], [-3.9, -10.3, .6, .72], [.7, -13.0, .72, .84]]) boulder(x, z, s, h, { kind: 'bigrock', y: WY - .16 });
  for (let i = 0; i < (low ? 90 : 170); i++) { const k = .06 + R() * .8, c = course.getPointAt(k), q = halfW(k) * (.82 + R() * .75), t = course.getTangentAt(k), sg = R() < .62 ? 1 : -1, x = c.x - t.z * q * sg, z = c.z + t.x * q * sg; if (z > -3) continue; const s = .07 + Math.pow(R(), 2.6) * .42; boulder(x, z, s, s * (.5 + R() * .45)); }
  { const P = instanced(kinds[1].clone(), stoneM, low ? 500 : 1300); let g = 0; while (P.count < (low ? 500 : 1300) && g++ < 20000) { const z = -3.4 - Math.pow(R(), 1.3) * 14, x = (R() * 2 - 1) * (2.5 - z * .8), q = probe(x, z), bw = beachW(q); if (q.d < -.7 || q.d > bw * 1.1) continue; const s = .018 + Math.pow(R(), 3) * .075, l = .62 + R() * .6; P.put(x, heightAt(x, z, q) + s * .2, z, R() * 6, s, s * .62, s * (.7 + R() * .5), [l, l * .97, l * .9]); } P.receiveShadow = true; group.add(P);
    kinds.forEach((k, i) => { const I = instanced(k, stoneM, S[i].length); for (const s of S[i]) I.put(s[0], s[1], s[2], s[3], s[4], s[5], s[6], [s[7], s[7] * .98, s[7] * .94]); I.castShadow = I.receiveShadow = true; group.add(I); }); }

  /* ---------- 水面：流動波紋、天空與林影反射、淺處透見河床、石邊白沫 ---------- */
  const flow = createFlow({ course, halfW, y: WY, foam }); group.add(flow.mesh);

  /* ---------- 樹與水邊低枝 ---------- */
  const bark = barkMat(R, '#6b5f52'), wood = new Wood(), cane = new Wood(), leafA = new Foliage(R), leafB = new Foliage(R), stems = [];
  const limb = (pts, r0, r1, o = {}) => { const c = wood.tube(pts.map(p => v3(...p)), r0, r1, 22, 9), n = o.n || 0; for (let k = 0; k <= 1; k += .03) stems.push([c.getPointAt(k), r0 + (r1 - r0) * Math.pow(k, .85)]); for (let i = 0; i < n; i++) { const k = (o.from ?? .4) + ((o.to ?? .97) - (o.from ?? .4)) * (n > 1 ? i / (n - 1) : 0), P = c.getPointAt(k), r = r0 + (r1 - r0) * Math.pow(k, .85); perches.push({ pos: P.add(v3(0, r * .92, 0)), dir: c.getTangentAt(k), kind: o.kind || 'branch', group: o.group, r }); } return c; };
  const twigs = (F, c, n, len, size, from = .35, droop = 0) => { for (let i = 0; i < n; i++) { const k = from + (1 - from) * R(), P = c.getPointAt(k), a = R() * 6.283, d = v3(Math.cos(a), -.35 + R() * .95 - droop, -.3 - R() * .8).normalize(), L = len * (.6 + R() * .7), E = P.clone().addScaledVector(d, L), M = P.clone().lerp(E, .5).add(v3(0, .04, 0)); wood.tube([P, M, E], .013, .004, 4, 4); for (let q = 0; q < 3; q++) F.add(P.clone().lerp(E, .55 + q * .24).add(v3((R() - .5) * .14, (R() - .5) * .14, (R() - .5) * .14)), P.clone().add(v3(0, -.4, 0)), size * (.8 + R() * .5), .85 + R() * .25); } };
  // 右岸前景：斜向溪面的老樹，低枝就懸在水上
  { wood.tube([v3(6.9, G - .2, -5.0 - 5.2), v3(6.7, .2, -10), v3(6.1, 1.5, -9.7), v3(5.6, 2.8, -9.6)], .42, .24, 20, 16, .7); for (let y = G; y < 2.8; y += .1) stems.push([v3(6.7 - Math.max(0, y) * .4, y, -9.9), .36]);
    const B = [limb([[6.4, .7, -9.9], [5.0, .75, -9.0], [3.4, .32, -8.2], [2.1, .06, -7.7]], .15, .028, { n: 7, from: .45, kind: 'over', group: 'over1' }), limb([[6.0, 1.7, -9.7], [4.4, 2.3, -9.1], [2.7, 2.2, -8.6], [1.3, 1.75, -8.3]], .14, .026, { n: 6, from: .45, group: 'st1' }), limb([[5.7, 2.6, -9.6], [6.9, 3.5, -9.4], [8.2, 3.7, -9.0]], .15, .035, { n: 3, group: 'st2' }), limb([[5.6, 2.7, -9.6], [5.0, 3.8, -9.8], [4.3, 4.6, -9.8]], .16, .04), limb([[5.7, 2.6, -9.6], [6.3, 3.9, -10], [6.6, 5.0, -10]], .16, .04)];
    B.forEach((c, i) => twigs(leafA, c, [10, 22, 20, 18, 18][i], .5, .42, [.72, .4, .35, .35, .35][i], i === 1 ? .35 : 0));
    for (const b of [[3.8, 4.0, -9.8, 1.1], [5.2, 4.7, -10.2, 1.35], [6.8, 4.6, -10.3, 1.3], [8.2, 4.0, -9.8, 1.1], [2.5, 3.3, -9.3, .75], [7.2, 3.1, -10.4, 1]]) leafA.blob(v3(b[0], b[1], b[2]), b[3], low ? 110 : 190, .48);
    for (const [a, t] of [[[4.0, 4.7, -9.5], [3.7, 5.7, -9.4]], [[5.4, 5.6, -9.9], [5.5, 6.5, -9.8]]]) { wood.tube([v3(...a), v3(...t)], .03, .012, 6, 6); perches.push({ pos: v3(...t), dir: v3(1, 0, .2).normalize(), kind: 'top', group: 'sttop', r: .012 }); } }
  // 左岸：樹從窗邊伸進畫面
  { wood.tube([v3(-6.6, G - .2, -8), v3(-6.4, .5, -7.9), v3(-6.0, 2, -7.8), v3(-5.7, 3, -7.8)], .34, .2, 18, 14, .6);
    const B = [limb([[-6.2, 1.2, -7.9], [-5.0, 1.2, -8.2], [-3.9, .72, -8.8], [-3.0, .36, -9.3]], .1, .022, { n: 5, from: .5, kind: 'over', group: 'over2' }), limb([[-5.9, 2.2, -7.8], [-4.5, 2.7, -7.4], [-3.1, 2.75, -7.1], [-2.0, 2.45, -6.9]], .12, .024, { n: 6, from: .4, group: 'st3' }), limb([[-5.7, 2.9, -7.8], [-5.0, 3.9, -7.9], [-4.4, 4.7, -7.9]], .15, .04)];
    B.forEach((c, i) => twigs(leafB, c, [9, 26, 20][i], .5, .4, [.75, .3, .35][i], i === 1 ? .5 : 0)); for (const b of [[-4.6, 4.3, -8.2, 1.15], [-6.0, 4.7, -8.4, 1.35], [-7.3, 4.0, -8.1, 1.15], [-3.4, 3.7, -7.8, .8]]) leafB.blob(v3(b[0], b[1], b[2]), b[3], low ? 110 : 180, .46); }

  /* ---------- 芒草、香蒲、水生植物、岸草 ---------- */
  const reeds = [[-3.3, -6.1, 1.15], [-4.3, -6.7, 1.3], [-2.75, -6.75, .8], [4.9, -10.4, 1.25], [2.2, -11.6, 1.25], [3.1, -12.2, 1.4], [1.35, -12.6, 1.0], [-5.1, -12.2, 1.35], [-4.9, -14.2, 1.4], [7.4, -7.9, 1.2], [8.6, -8.2, 1.35], [2.0, -16.5, 1.3], [-4.6, -17.5, 1.4], [4.6, -20.5, 1.5], [-6.3, -10.6, 1.4], [6.2, -3.4, 1.0]].filter(r => probe(r[0], r[1]).d > .05), cover = [];
  { const kinds3 = [0, 1, 2].map(() => clump(R, 74, 1.15, .62, '#3f5a26', '#a5ad5c', 7, .011)), m = bladeMat(.11), I = kinds3.map(k => { const i = instanced(k, m, 40); i.castShadow = true; group.add(i); return i; });
    reeds.forEach(([x, z, s], i) => { const y = heightAt(x, z) - .03; for (let k = 0; k < 2; k++) { const l = .85 + R() * .3; I[(i + k) % 3].put(x + (R() - .5) * .5 * k, y, z + (R() - .5) * .4 * k, R() * 6.28, s, s * (.95 + R() * .15), s, [l, l, l]); } cover.push(v3(x, y, z - .15));
      if (z > -13) for (let k = 0; k < 3; k++) { const a = -1.15 + k * 1.15, px = x + Math.sin(a) * .34 * s, pz = z + Math.cos(a) * .3 * s, h = s * (.92 + R() * .22), top = v3(px + Math.sin(a) * .1, y + h, pz + .06); cane.tube([v3(x + Math.sin(a) * .1, y, z + .1), v3(px, y + h * .6, pz), top.clone().add(v3(Math.sin(a) * .04, .16, .02))], .009, .005, 6, 5); perches.push({ pos: top, dir: v3(Math.sin(a), .3, .3).normalize(), kind: 'reed', group: 'reed' + i, r: .006 }); } });
    // 岸邊長草與草坪
    const T = low ? 3200 : 8200, tuft = [clump(R, 9, .2, .1, '#47632a', '#93a653', 0, .006), clump(R, 12, .42, .26, '#445f28', '#a3a75a', 0, .007)], gm = bladeMat(.5), A = instanced(tuft[0], gm, T), B = instanced(tuft[1], gm, low ? 260 : 620); let g = 0;
    while (A.count < T && g++ < 60000) { const z = -2 - Math.pow(R(), 1.25) * 18, x = (R() * 2 - 1) * (4 - z * .9), q = probe(x, z), bw = beachW(q); if (q.d < bw * .85 + R() * .5) continue; const s = .7 + R() * .7, y = heightAt(x, z, q); if (q.d < bw + 1.3 && B.count < (low ? 260 : 620) && R() < .16) B.put(x, y, z, R() * 6, s, s * (.7 + R() * .6), s, [1, 1, .95]); A.put(x, y, z, R() * 6.28, s, s, s, [.9 + R() * .2, .9 + R() * .2, .85]); } A.receiveShadow = B.receiveShadow = true; group.add(A, B);
    // 浮葉：緩水灣
    const lp = new THREE.Shape(); lp.absarc(0, 0, 1, .25, 6.03, false); lp.lineTo(0, 0); const lg = new THREE.ShapeGeometry(lp, 14); lg.rotateX(-Math.PI / 2); const LP = instanced(lg, new THREE.MeshStandardMaterial({ roughness: .4, side: THREE.DoubleSide }), 60); for (const [cx, cz, n] of [[-4.0, -11.4, 24], [-3.2, -15.3, 18], [3.2, -20, 14]]) for (let i = 0, t = 0; i < n && t < 200; t++) { const x = cx + (R() - .5) * 1.7, z = cz + (R() - .5) * 1.5; if (probe(x, z).d > -.12) continue; const s = .07 + R() * .09; LP.put(x, WY + .012 + R() * .006, z, R() * 6, s, s, s, [.2 + R() * .12, .34 + R() * .12, .12]); i++; } LP.receiveShadow = true; group.add(LP); }

  /* ---------- 灌叢、樹林 ---------- */
  const near = [[-5.5, -9.8, .6], [5.9, -11.6, .7], [7.6, -11.4, .8], [-7.6, -9.4, .8], [8.8, -10.2, .7]], items = near.map(b => [b[0], G - .1, b[1], b[2]]);
  for (let i = 0; i < 52; i++) { const x = (i / 51 * 2 - 1) * 50 + R() * 2, z = -40 - R() * 14; if (probe(x, z).d > .8) items.push([x, G - .1, z, 1.7 + R() * 1.4]); }
  for (let i = 0, t = 0; i < 34 && t < 600; t++) { const z = -14 - R() * 24, x = (R() * 2 - 1) * (6 - z * .8), q = probe(x, z); if (q.d < 1.2) continue; items.push([x, G - .08, z, .6 + R() * .8]); i++; }
  group.add(thicket(R, items, low)); const spots = [];
  for (let t = 0; spots.length < (low ? 48 : 82) && t < 5000; t++) { const z = -13 - Math.pow(R(), .85) * 44, x = (R() * 2 - 1) * (9 - z * .95), q = probe(x, z); if (q.d < 2.3 || (z > -22 && Math.abs(x) < 6.5) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 2.3)) continue; spots.push([x, z, 1 + R() * .7]); }
  group.add(forest(R, spots, G - .05, bark, low));

  for (let i = 0; i < 5; i++) perches.push({ pos: v3(-.6 + i * .32, WIN.bottom, -.17), dir: v3(1, 0, 0), kind: 'sill', group: 'sill', r: 0 });
  { const ab = v3(), ap = v3(), ok = perches.filter(p => { ab.copy(p.pos).sub(EYE); ab.y += .12; const L2 = ab.lengthSq(); return !stems.some(([q, r]) => { ap.copy(q).sub(EYE); const k = ap.dot(ab) / L2; return k > 0 && k < .95 && ap.addScaledVector(ab, -k).length() < r * k + .06; }); }); perches.length = 0; perches.push(...ok); const pts = perches.map(p => p.pos.clone().add(v3(0, .12, 0))); leafA.clear(pts, v3(0, 1.55, 1.4), .09); leafB.clear(pts, v3(0, 1.55, 1.4), .09); }
  add(wood.build(), bark); add(cane.build(), new THREE.MeshLambertMaterial({ color: 0x8d9150 })); add(leafA.build(), leafMat(leafTex(R, { n: 34, len: 44, wid: .34, cols: ['#4a7434', '#6b9242', '#385c2a', '#93a552'] }))); add(leafB.build(), leafMat(leafTex(R, { n: 38, len: 52, wid: .22, cols: ['#5a8238', '#7fa04a', '#456a2c', '#a0ad5a'] }), .045));

  /* ---------- 薄霧 ---------- */
  const fogT = softTex(256, 128, x => { for (let i = 0; i < 26; i++) { const X = 50 + R() * 156, Y = 46 + R() * 36, r = 20 + R() * 26, l = x.createRadialGradient(X, Y, 0, X, Y, r); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 256, 128); } }), mists = [];
  for (let i = 0; i < 15; i++) { const c = course.getPointAt(.14 + i * .05), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogT, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.position.set(c.x, WY + .32 + R() * .2, c.z); m.scale.set(5.5 + R() * 4, 1.0 + R() * .7, 1); m.renderOrder = 2; m.userData = { x: c.x, s: R() * 9 }; group.add(m); mists.push(m); }

  /* ---------- 給鳥的取點 ---------- */
  const blocks = [...near.map(b => [v3(b[0], G + b[2] * .5, b[1]), b[2] * .95]), ...reeds.map(r => [v3(r[0], G + r[2] * .5, r[1]), .42 * r[2]]), ...S.flat().filter(s => s[4] > .3).map(s => [v3(s[0], s[1] + s[5] * .4, s[2]), s[4] * .95])], a1 = v3(), a2 = v3();
  const seen = (x, y, z) => { a1.set(x, y + .2, z).sub(EYE); const L2 = a1.lengthSq(); return !blocks.some(([c, r]) => { a2.copy(c).sub(EYE); const k = a2.dot(a1) / L2; return k > 0 && k < .985 && a2.addScaledVector(a1, -k).length() < r; }); };
  const free = (x, z) => !blocks.some(([c, r]) => Math.hypot(c.x - x, c.z - z) < r + .12);
  const FIT = { beach: q => q.d > .06 && q.d < beachW(q) * .9 && q.s > 0, shallow: q => q.d < -.1 && q.d > -.62, mud: q => q.d > -.06 && q.d < beachW(q) + .35 && (q.s < 0 || q.k > .2), grass: q => q.d > beachW(q) + .3 && q.d < 6 };
  const groundPoint = (kind = 'beach', nr, rad = 1.5) => { const f = FIT[kind] || FIT.beach; let back;
    for (let i = 0; i < 160; i++) { let x, z; if (nr) { const a = Math.random() * 6.283, r = .25 + Math.random() * rad; x = nr.x + Math.cos(a) * r; z = nr.z + Math.sin(a) * r; } else { z = -4.2 - Math.random() * (kind === 'grass' ? 11 : 9.5); x = (Math.random() * 2 - 1) * (1.1 - z * .5); }
      if (z > -3.9 || Math.abs(x) > 1.4 - z * .52) continue; const q = probe(x, z); if (!f(q) || !free(x, z)) continue; const y = heightAt(x, z, q) + .01; if (!seen(x, y, z)) { back ||= v3(x, y, z); continue; } return v3(x, y, z); } return back || (nr ? nr.clone() : v3(-1, heightAt(-1, -5.5), -5.5)); };
  const clear = (a, b) => { for (let k = .15; k < 1; k += .17) if (!free(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false; return true; };
  /** 游水點：避開石頭與岸 */
  const deep = (x, z) => probe(x, z).d < -.6 && free(x, z);
  const swimPoint = from => { for (let i = 0; i < 90; i++) { let x, z; if (from) { const a = Math.random() * 6.283, r = .5 + Math.random() * 2; x = from.x + Math.cos(a) * r; z = from.z + Math.sin(a) * r; } else { const k = .2 + Math.random() * .22, c = course.getPointAt(k); x = c.x + (Math.random() - .5) * 1.6; z = c.z + (Math.random() - .5) * 1.6; } if (z < -18 || Math.abs(x) > 1.4 - z * .5 || !deep(x, z) || (from && !deep((x + from.x) / 2, (z + from.z) / 2)) || (i < 60 && !seen(x, WY, z))) continue; return v3(x, WY, z); } return from ? from.clone() : v3(-1.9, WY, -11.4); };
  const swimGate = () => { const c = course.getPointAt(.5); return v3(c.x + (Math.random() - .5), WY, c.z); };

  return { id: 'stream', shade: { kind: 'broad', cover: .25 }, group, perches, groundPoint, heightAt: (x, z) => heightAt(x, z) + .01, clear, G, cover, landKinds: ['beach', 'shallow', 'mud', 'grass'], water: { y: WY, point: swimPoint, gate: swimGate }, fishAt: from => { for (let i = 0; i < 40; i++) { const p = swimPoint(); if (p.distanceTo(from) < 4.5) return p; } return swimPoint(); },
    update(T, time) { wind.value = time; flow.update(T);
      for (const m of mists) { m.material.opacity = T.mist * .62; m.visible = T.mist > .02; m.material.color.copy(T.fog).lerp(T.hor, .5); m.position.x = m.userData.x + Math.sin(time * .07 + m.userData.s) * .9; } } };
}
