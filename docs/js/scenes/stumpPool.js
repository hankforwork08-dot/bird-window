/**
 * 樹樁水池：半截斷木，切面中間朽成淺盆、積著雨水，小鳥會進去洗澡。
 * 自己用一組亂數，加進場景時不會牽動其他植物的位置。洗澡的流程在 core/bath.js
 *   回傳 pool：y 水面高度、depth 水深、spots 池中站位、rims 盆緣落腳處
 */
import * as THREE from 'three';
import { seeded, smooth, lerp } from '../core/util.js';
import { canvasTex, barkMat, bladeMat, clump, instanced, wind, Foliage, leafTex, leafMat } from './flora.js';
import { mossy, stones, scatterStones } from './terrain.js';
import { fronds } from './treeKit.js';
const V = THREE.Vector3, PI = Math.PI, TAU = PI * 2;

export function createStumpPool({ x: cx, z: cz, heightAt, r = .5, h = .5, inner = .37, low = false, seed = 31 }) {
  const group = new THREE.Group(), R = seeded(seed), base = heightAt(cx, cz), top = base + h, waterY = top - .042, depth = .03, na = low ? 72 : 120;
  const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), noise = a => .5 + .3 * Math.sin(a * 23 + 1) + .2 * Math.sin(a * 41 + 2), shards = [[-2.72, .035, .16], [-2.4, .1, .2], [-2.2, .15, .12], [-1.98, .085, .17], [-1.7, .11, .11], [-1.52, .05, .2]];
  /** 外緣、內緣半徑與切面高度都隨角度變化；背側留著折斷時撕裂的木片（不擋住水面） */
  const ro = a => r * (1 + .035 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 5 + 2) + .018 * Math.sin(a * 11) + .01 * Math.sin(a * 19 + 3)), ri = a => inner * (1 + .05 * Math.sin(a * 2 + .6) + .035 * Math.sin(a * 5 + 1)), rootAt = a => Math.pow(.5 + .5 * Math.sin(a * 5 + .7), 2);
  const jag = a => .05 * (1 - smooth(.4, 1.3, gap(a, -2.05))) + shards.reduce((m, [c, t, w]) => Math.max(m, t * Math.pow(Math.max(0, 1 - gap(a, c) / w), .8)), 0) + .02 * noise(a * 1.3) - .014 * Math.sin(a) + .02 * Math.sin(a * 2 + 2.2);
  /** 沿角度放樣：rows 是 (a) → [半徑, 高度, 明暗]，uv 依外牆或切面不同 */
  const loft = (rows, uvOf, flip) => { const p = [], uv = [], c = [], ix = []; rows.forEach((f, j) => { for (let i = 0; i <= na; i++) { const a = i / na * TAU, [d, y, l = 1, moss = 0] = f(a), x = Math.cos(a) * d, z = Math.sin(a) * d; p.push(cx + x, y, cz + z); uv.push(...uvOf(a, d, y, x, z)); c.push(l * (1 - .5 * moss), l * (1 + .06 * moss), l * (1 - .68 * moss)); if (i && j) { const q = j * (na + 1) + i, o = q - na - 1; flip ? ix.push(o - 1, q - 1, o, o, q - 1, q) : ix.push(o - 1, o, q - 1, q - 1, o, q); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const s = j * (na + 1), e = s + na, v = new V().fromBufferAttribute(n, s).add(new V().fromBufferAttribute(n, e)).normalize(); n.setXYZ(s, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); } return g; }; // 接縫處法線接平
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };

  /* ---------- 樹皮外牆：底部板根外張、長著青苔 ---------- */
  const N = 14, bark = barkMat(R, '#75675a'); bark.vertexColors = true; mossy(bark, .85);
  mesh(loft(Array.from({ length: N + 1 }, (_, j) => a => { const k = j / N, y0 = heightAt(cx + Math.cos(a) * r * 1.3, cz + Math.sin(a) * r * 1.3) - .06, flare = Math.exp(-k * 5.5) * (.12 + .3 * rootAt(a)), rib = .02 * Math.sin(a * 23 + Math.sin(k * 5 + a * 3)) * (1 - k * .4); return [ro(a) * (1 + (flare + rib) * (1 - k ** 6)) * (1 + .03 * (1 - k)), lerp(y0, top + jag(a), k), .66 + .36 * smooth(0, .4, k), Math.min(1, (1 - smooth(.05, .5 + .3 * Math.sin(a * 3 + 1), k)) * .8 + smooth(.72, 1, k) * (.35 + .65 * Math.max(0, Math.sin(a * 4 + 2.4))))]; }), (a, d, y) => [a / TAU * 3, (y - base) * .9], true), bark);

  /* ---------- 切面：年輪、放射狀裂紋，靠水的一圈被浸得較深 ---------- */
  const S = low ? 512 : 1024, cut = canvasTex(S, S, x => { const m = S / 2, u = m / (r * 1.12), q0 = S / 512, disc = (X, Y, q, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, q, 0, 7); x.fill(); }; x.fillStyle = '#94866e'; x.fillRect(0, 0, S, S);
    for (let q = u * inner * .9; q < m * 1.1; q += (2 + R() * 4) * q0) { x.strokeStyle = `rgba(${R() < .65 ? '66,52,38' : '196,184,158'},${.12 + R() * .26})`; x.lineWidth = (.7 + R() * 1.8) * q0; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, w = q * ro(a) / r; x[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * w, m + Math.sin(a) * w); } x.stroke(); }
    for (let i = 0; i < 70; i++) { const a = R() * TAU, s = u * inner * (.96 + R() * .15), e = u * r * (.8 + R() * .26); x.strokeStyle = `rgba(44,32,22,${.25 + R() * .45})`; x.lineWidth = (.6 + R() * 2.2) * q0; x.beginPath(); x.moveTo(m + Math.cos(a) * s, m + Math.sin(a) * s); x.lineTo(m + Math.cos(a + .04) * e, m + Math.sin(a + .04) * e); x.stroke(); }
    for (let i = 0; i < 620; i++) { const a = R() < .55 ? 2.3 + R() * 2 : R() * TAU, d = u * r * (.8 + R() * .28); disc(m + Math.cos(a) * d, m + Math.sin(a) * d, (1.5 + R() * 7) * q0, `rgba(${62 + R() * 40},${84 + R() * 34},${30 + R() * 18},${.25 + R() * .45})`); }
    // 池底：細沙、小石子、沉在水裡的落葉
    const l = x.createRadialGradient(m, m, 0, m, m, u * inner * 1.2); l.addColorStop(0, '#a48a5c'); l.addColorStop(.62, '#836b45'); l.addColorStop(.82, 'rgba(74,56,36,.95)'); l.addColorStop(1, 'rgba(60,44,28,0)'); x.fillStyle = l; x.fillRect(0, 0, S, S);
    const at = (k = .84) => { const a = R() * TAU, d = Math.sqrt(R()) * u * inner * k; return [m + Math.cos(a) * d, m + Math.sin(a) * d]; };
    for (let i = 0; i < 5200; i++) disc(...at(), (.4 + R() * 1.2) * q0, `rgba(${R() < .5 ? '52,40,26' : '214,196,156'},${.12 + R() * .3})`);
    for (let i = 0; i < 110; i++) { const [X, Y] = at(), w = (2.5 + R() * R() * 13) * q0, t = 84 + R() * 120; x.save(); x.translate(X, Y); x.rotate(R() * 6); for (const [o, c] of [[1.4 * q0, 'rgba(34,24,14,.5)'], [0, `rgb(${t},${t * .95},${t * .84})`]]) { x.fillStyle = c; x.beginPath(); x.ellipse(o, o, w, w * .72, 0, 0, 7); x.fill(); } x.restore(); }
    for (let i = 0; i < 15; i++) { const [X, Y] = at(), L = (9 + R() * 9) * q0; x.save(); x.translate(X, Y); x.rotate(R() * 6); for (const [o, c] of [[1.6 * q0, 'rgba(30,20,12,.45)'], [0, ['#8a5a2c', '#6d4a26', '#94763a', '#7a3f22'][i % 4]]]) { x.fillStyle = c; x.beginPath(); x.moveTo(-L + o, o); x.quadraticCurveTo(o, -L * .6 + o, L + o, o); x.quadraticCurveTo(o, L * .6 + o, -L + o, o); x.fill(); } x.restore(); } });
  const wood = new THREE.MeshStandardMaterial({ map: cut, vertexColors: true, roughness: .92, side: THREE.DoubleSide }), planar = (a, d, y, x, z) => [.5 + x / (r * 2.24), .5 - z / (r * 2.24)];
  mesh(loft([a => [ro(a), top + jag(a), .92], a => [ro(a) - .012, top + jag(a) + .004, 1.02], a => [lerp(ro(a), ri(a), .55), top + jag(a) * .72, 1], a => [ri(a) + .014, top + jag(a) * .34, .94], a => [ri(a), top + jag(a) * .2 - .012, .8], a => [ri(a) * .98, waterY - .006, .74], a => [ri(a) * .9, waterY - depth * .8, .86], a => [ri(a) * .74, waterY - depth - .004, 1], () => [.001, waterY - depth - .006, 1.06]], planar, true), wood);

  /* ---------- 積水：清澈見底，斜看才帶一層天空的倒影，水底有晃動的光紋 ---------- */
  const col = () => ({ value: new THREE.Color() }), wu = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zen: col(), hor: col(), tree: col(), bed: col(), sunC: col(), sunD: { value: new V(0, 1, 0) }, t: wind, c: { value: new THREE.Vector2(cx, cz) } };
  const wm = new THREE.ShaderMaterial({ uniforms: wu, transparent: true, fog: true, depthWrite: false,
    vertexShader: `varying vec3 w; varying float vFogDepth; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 mv=viewMatrix*p; vFogDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 w; uniform vec3 zen,hor,tree,bed,sunC,sunD; uniform vec2 c; uniform float t; uniform vec3 fogColor; uniform float fogNear,fogFar; varying float vFogDepth;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y); }
      float H(vec2 p){ return n(p*9.+vec2(t*.35,t*.2))*.6+n(p*21.-vec2(t*.5,-t*.3))*.4; }
      void main(){
        vec2 p=w.xz; float e=.012,a=H(p),dx=(H(p+vec2(e,0.))-a)/e,dz=(H(p+vec2(0.,e))-a)/e; vec3 N=normalize(vec3(-dx*.006,1.,-dz*.006));
        vec3 v=normalize(w-cameraPosition),r=reflect(v,N); float F=.03+.97*pow(1.-max(dot(-v,N),0.),4.);
        vec3 sky=mix(hor,zen,clamp(r.y*1.3,0.,1.)); float far=(c.y-p.y)*1.5+.34*n(vec2(p.x*13.,3.))-.02; vec3 refl=mix(sky,tree,smoothstep(.3,.5,far)*.8);
        float ca=pow(1.-abs(n(p*15.+vec2(t*.5,t*.3)+a)*2.-1.),7.)*pow(1.-abs(n(p*11.-vec2(t*.35,-t*.25))*2.-1.),2.);
        float k=clamp(F*.75+.3*smoothstep(.1,.55,far)+.16*smoothstep(.62,.8,n(p*vec2(5.,16.)+vec2(t*.12,0.))),.03,.7); vec3 tint=mix(tree,zen,.45)*vec3(.35,1.1,1.05); float al=.32+.68*k; vec3 col=mix(tint,refl,min(1.,k/al))+sunC*(ca*.05/al+pow(max(dot(r,sunD),0.),160.)*1.4);
        col=mix(col,fogColor,smoothstep(fogNear,fogFar,vFogDepth)); gl_FragColor=vec4(col,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const water = new THREE.Mesh(new THREE.CircleGeometry(inner * 1.1, 48).rotateX(-PI / 2), wm); water.position.set(cx, waterY, cz); water.renderOrder = 1; group.add(water);
  { const g = new THREE.CircleGeometry(.02, 6).rotateX(-PI / 2), I = instanced(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), 7); for (let i = 0; i < 7; i++) { const a = 3.3 + R() * 1.6, d = inner * (.72 + R() * .18); I.put(cx + Math.cos(a) * d, waterY + .002, cz + Math.sin(a) * d, R() * 6, 1.5, 1, .45, [[.62, .4, .16], [.5, .46, .16], [.4, .24, .12]][i % 3]); } I.renderOrder = 2; group.add(I); } // 漂在水邊的落葉

  /* ---------- 樹樁四周：石頭、三種雜草、大小蕨類、小菇。面向窗戶那側只放矮的，不擋水面 ---------- */
  { const spot = (a, d) => { const x = cx + Math.cos(a) * r * d, z = cz + Math.sin(a) * r * d; return [x, heightAt(x, z), z]; }, face = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; // 背面也照正面受光，葉子才不會發黑
    const kinds = [fronds(R, 9, .34, .5, .05, ['#5f7a38', '#6f8a42', '#50682f']), fronds(R, 13, .22, .75, .034, ['#7a9448', '#89a552', '#648040'])]; kinds.forEach(F => { F.mat.onBeforeCompile = face; });
    for (const [a, d, s, k] of [[2.5, 1.5, .95, 0], [3.05, 1.42, 1.2, 0], [-2.5, 1.45, 1.35, 0], [.12, 1.42, 1.1, 0], [-.5, 1.5, 1.3, 0], [1.05, 1.72, .75, 1], [.55, 1.62, 1, 1], [2.05, 1.62, .8, 1], [-.1, 2.1, .9, 1], [2.75, 2.05, .85, 1]]) { const F = kinds[k], o = new THREE.Mesh(F.geo, F.mat), [x, y, z] = spot(a, d); o.position.set(x, y - .015, z); o.rotation.y = R() * 6; o.scale.setScalar(s); o.castShadow = true; group.add(o); }
    const kit = stones(low, { moss: .6, color: '#938f86' }), L = [[.82, 1.62, .13], [1.02, 1.95, .075], [.3, 1.95, .1], [1.75, 1.75, .06], [2.25, 1.85, .09], [-.3, 1.75, .16], [2.9, 1.75, .12], [1.4, 1.6, .05], [.55, 2.2, .05]].map(([a, d, s]) => { const [x, y, z] = spot(a, d); return [x, y - s * .18, z, R() * 6, s, s * (.6 + R() * .3), s * (.8 + R() * .3), .82 + R() * .25]; }); for (let i = 0; i < 16; i++) { const [x, y, z] = spot(R() * 3.6 - .3, 1.4 + R() * .9), s = .014 + R() * .025; L.push([x, y, z, R() * 6, s, s * .7, s, .85 + R() * .25]); } scatterStones(group, kit, L);
    const weed = (geo, n, put) => { const T = instanced(geo, bladeMat(.4), n); for (let i = 0; i < n; i++) put(T, i); T.receiveShadow = true; group.add(T); }, tuft = (T, a, d, s, c) => { const [x, y, z] = spot(a, d); T.put(x, y - .005, z, R() * 6, s, s, s, c); };
    weed(clump(R, 10, .2, .1, '#5c6430', '#a8a45c', 0, .006), 46, T => { const a = R() * TAU; tuft(T, a, 1.18 + .25 * rootAt(a) + R() * .75, .6 + R() * .7, [.95, .95, .85]); }); // 細草
    weed(clump(R, 14, .2, .17, '#49602c', '#86a04c', 0, .013), 13, (T, i) => tuft(T, i * .52 + R() * .3, 1.4 + R() * .6, .65 + R() * .5, [.9, 1, .85])); // 寬葉的莎草
    weed(clump(R, 7, .36, .13, '#6a6a34', '#b8a868', 3, .006), 8, (T, i) => tuft(T, [-2.9, -2.2, -.75, -.3, .1, 2.85, 3.3, -1.1][i], 1.45 + R() * .5, .75 + R() * .3, [.95, .92, .8])); // 抽穗的高草，只在兩側與後方
    const herb = new Foliage(R), bloom = new Foliage(R); for (const [a, d, n] of [[1.25, 1.42, 7], [.72, 1.95, 6], [2.35, 1.5, 7], [-.15, 1.6, 8], [2.0, 2.05, 5], [3.0, 1.95, 6]]) { const [x, y, z] = spot(a, d); for (let i = 0; i < n; i++) { const P = new V(x + (R() - .5) * .2, y + .02 + R() * .055, z + (R() - .5) * .16); herb.add(P, new V(x, y - .12, z), .1, .85 + R() * .3); if (i % 3 === 0) bloom.add(P.clone().add(new V(0, .04, 0)), new V(x, y - .1, z), .055, 1.1); } }
    const leaf = (F, o, sway) => { const m = new THREE.Mesh(F.build(), leafMat(leafTex(R, o), sway)); m.receiveShadow = true; group.add(m); }; leaf(herb, { n: 24, len: 52, wid: .7, cols: ['#5f7f38', '#7a9a48', '#4c6a30'] }, .004); leaf(bloom, { n: 7, len: 30, flower: { p: .9, col: '#efe9dc' } }, .004); // 貼地的闊葉小草與白花
    const cap = instanced(new THREE.SphereGeometry(.03, 14, 8, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide }), 5); for (let i = 0; i < 5; i++) { const a = .62 + (i % 3) * .12 + R() * .05, y = .17 + Math.floor(i / 2) * .05 + R() * .02, k = y / h, d = ro(a) * (1.02 + Math.exp(-k * 5.5) * (.12 + .3 * rootAt(a))), s = .6 + R() * .6; cap.put(cx + Math.cos(a) * d, base + y, cz + Math.sin(a) * d, 0, s, s * .4, s, [.36, .22, .11]); } cap.castShadow = true; group.add(cap); }

  const at = (a, d, y) => new V(cx + Math.cos(a) * d, y, cz + Math.sin(a) * d), floor = waterY - depth;
  const pool = { y: waterY, depth, c: new V(cx, waterY, cz), spots: [new V(cx, floor, cz), ...[.35, 1.95, 3.5, 5.0].map(a => at(a, inner * .54, floor))].map(pos => ({ pos })), rims: [-.35, .3, .95, 1.6, 2.25, 2.9, 3.5].map(a => { const d = lerp(ro(a), ri(a), .5); return { pos: at(a, d, top + jag(a) * .7) }; }) };
  /** 地面取點要避開的範圍：[中心, 擋視線半徑, 佔地半徑] */
  const block = [new V(cx, base + h * .4, cz), r * .8, r * 1.3];
  return { group, pool, block, update(T) { wu.zen.value.copy(T.zen); wu.hor.value.copy(T.hor); wu.tree.value.setHex(0x33483a).multiply(T.sky).multiplyScalar(.8 * T.hemi); wu.bed.value.setHex(0x3f3120).multiply(T.sky).multiplyScalar(.6 * T.hemi); wu.sunC.value.copy(T.sunCol).multiplyScalar(T.sunI * .3); wu.sunD.value.copy(T.sun).setZ(-Math.abs(T.sun.z) - .5).normalize(); } };
}
