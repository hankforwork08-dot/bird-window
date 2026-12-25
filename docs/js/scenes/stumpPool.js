/**
 * 樹樁水池：半截斷木，切面中間朽成淺盆、積著雨水，小鳥會進去洗澡。
 * 自己用一組亂數，加進場景時不會牽動其他植物的位置。洗澡的流程在 core/bath.js
 *   回傳 pool：y 水面高度、depth 水深、spots 池中站位、rims 盆緣落腳處
 */
import * as THREE from 'three';
import { seeded, smooth, lerp } from '../core/util.js';
import { canvasTex, barkMat, bladeMat, clump, instanced, wind } from './flora.js';
import { mossy } from './terrain.js';
import { fronds } from './treeKit.js';
const V = THREE.Vector3, PI = Math.PI, TAU = PI * 2;

export function createStumpPool({ x: cx, z: cz, heightAt, r = .5, h = .56, inner = .37, low = false, seed = 31 }) {
  const group = new THREE.Group(), R = seeded(seed), base = heightAt(cx, cz), top = base + h, waterY = top - .042, depth = .022, na = low ? 72 : 120;
  const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), noise = a => .5 + .3 * Math.sin(a * 23 + 1) + .2 * Math.sin(a * 41 + 2), shards = [[-2.72, .035, .16], [-2.4, .1, .2], [-2.2, .15, .12], [-1.98, .085, .17], [-1.7, .11, .11], [-1.52, .05, .2]];
  /** 外緣、內緣半徑與切面高度都隨角度變化；背側留著折斷時撕裂的木片（不擋住水面） */
  const ro = a => r * (1 + .035 * Math.sin(a * 3 + 1) + .025 * Math.sin(a * 5 + 2) + .012 * Math.sin(a * 11)), ri = a => inner * (1 + .05 * Math.sin(a * 2 + .6) + .035 * Math.sin(a * 5 + 1)), rootAt = a => Math.pow(.5 + .5 * Math.sin(a * 5 + .7), 2);
  const jag = a => .05 * (1 - smooth(.4, 1.3, gap(a, -2.05))) + shards.reduce((m, [c, t, w]) => Math.max(m, t * Math.pow(Math.max(0, 1 - gap(a, c) / w), .8)), 0) + .012 * noise(a * 1.3) - .012 * Math.sin(a);
  /** 沿角度放樣：rows 是 (a) → [半徑, 高度, 明暗]，uv 依外牆或切面不同 */
  const loft = (rows, uvOf, flip) => { const p = [], uv = [], c = [], ix = []; rows.forEach((f, j) => { for (let i = 0; i <= na; i++) { const a = i / na * TAU, [d, y, l = 1] = f(a), x = Math.cos(a) * d, z = Math.sin(a) * d; p.push(cx + x, y, cz + z); uv.push(...uvOf(a, d, y, x, z)); c.push(l, l, l); if (i && j) { const q = j * (na + 1) + i, o = q - na - 1; flip ? ix.push(o - 1, q - 1, o, o, q - 1, q) : ix.push(o - 1, o, q - 1, q - 1, o, q); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    const n = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const s = j * (na + 1), e = s + na, v = new V().fromBufferAttribute(n, s).add(new V().fromBufferAttribute(n, e)).normalize(); n.setXYZ(s, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); } return g; }; // 接縫處法線接平
  const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o); return o; };

  /* ---------- 樹皮外牆：底部板根外張、長著青苔 ---------- */
  const N = 14, bark = barkMat(R, '#6b5a4a'); bark.vertexColors = true; mossy(bark, .55);
  mesh(loft(Array.from({ length: N + 1 }, (_, j) => a => { const k = j / N, y0 = heightAt(cx + Math.cos(a) * r * 1.3, cz + Math.sin(a) * r * 1.3) - .06, flare = Math.exp(-k * 5.5) * (.12 + .3 * rootAt(a)), rib = .02 * Math.sin(a * 23 + Math.sin(k * 5 + a * 3)) * (1 - k * .4); return [ro(a) * (1 + (flare + rib) * (1 - k ** 6)) * (1 + .03 * (1 - k)), lerp(y0, top + jag(a), k), .72 + .3 * smooth(0, .35, k)]; }), (a, d, y) => [a / TAU * 3, (y - base) * .9], true), bark);

  /* ---------- 切面：年輪、放射狀裂紋，靠水的一圈被浸得較深 ---------- */
  const S = 512, cut = canvasTex(S, S, x => { const m = S / 2, u = m / (r * 1.12); x.fillStyle = '#ab9270'; x.fillRect(0, 0, S, S);
    for (let q = 4; q < m * 1.1; q += 3 + R() * 4) { x.strokeStyle = `rgba(${R() < .7 ? '92,64,38' : '226,204,164'},${.16 + R() * .3})`; x.lineWidth = .8 + R() * 1.8; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, w = q * ro(a) / r; x[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * w, m + Math.sin(a) * w); } x.stroke(); }
    for (let i = 0; i < 46; i++) { const a = R() * TAU, s = u * inner * .96, e = u * r * (.86 + R() * .2); x.strokeStyle = `rgba(58,38,22,${.25 + R() * .4})`; x.lineWidth = .7 + R() * 1.8; x.beginPath(); x.moveTo(m + Math.cos(a) * s, m + Math.sin(a) * s); x.lineTo(m + Math.cos(a + .03) * e, m + Math.sin(a + .03) * e); x.stroke(); }
    const l = x.createRadialGradient(m, m, u * inner * .9, m, m, u * inner * 1.22); l.addColorStop(0, 'rgba(48,32,18,.85)'); l.addColorStop(1, 'rgba(48,32,18,0)'); x.fillStyle = l; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { const a = R() < .6 ? 2.6 + R() * 1.5 : R() * TAU, d = u * r * (.84 + R() * .2); x.fillStyle = `rgba(${70 + R() * 40},${96 + R() * 36},${36 + R() * 20},${.25 + R() * .4})`; x.beginPath(); x.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 2 + R() * 7, 0, 7); x.fill(); } });
  const wood = new THREE.MeshStandardMaterial({ map: cut, vertexColors: true, roughness: .92, side: THREE.DoubleSide }), planar = (a, d, y, x, z) => [.5 + x / (r * 2.24), .5 - z / (r * 2.24)];
  mesh(loft([a => [ro(a), top + jag(a), .92], a => [ro(a) - .012, top + jag(a) + .004, 1.02], a => [lerp(ro(a), ri(a), .55), top + jag(a) * .72, 1], a => [ri(a) + .014, top + jag(a) * .34, .94], a => [ri(a), top + jag(a) * .2 - .012, .8], a => [ri(a) * .97, waterY - .012, .5], a => [ri(a) * .8, waterY - .05, .34], () => [.001, waterY - .062, .3]], planar, true), wood);

  /* ---------- 積水：倒映天空與背後的樹影，微微晃動 ---------- */
  const col = () => ({ value: new THREE.Color() }), wu = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zen: col(), hor: col(), tree: col(), bed: col(), sunC: col(), sunD: { value: new V(0, 1, 0) }, t: wind, c: { value: new THREE.Vector2(cx, cz) } };
  const wm = new THREE.ShaderMaterial({ uniforms: wu, transparent: true, fog: true, depthWrite: false,
    vertexShader: `varying vec3 w; varying float vFogDepth; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 mv=viewMatrix*p; vFogDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 w; uniform vec3 zen,hor,tree,bed,sunC,sunD; uniform vec2 c; uniform float t; uniform vec3 fogColor; uniform float fogNear,fogFar; varying float vFogDepth;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y); }
      float H(vec2 p){ return n(p*9.+vec2(t*.35,t*.2))*.6+n(p*21.-vec2(t*.5,-t*.3))*.4; }
      void main(){
        vec2 p=w.xz; float e=.012,a=H(p),dx=(H(p+vec2(e,0.))-a)/e,dz=(H(p+vec2(0.,e))-a)/e; vec3 N=normalize(vec3(-dx*.006,1.,-dz*.006));
        vec3 v=normalize(w-cameraPosition),r=reflect(v,N); float F=.2+.8*pow(1.-max(dot(-v,N),0.),3.);
        vec3 sky=mix(hor,zen,clamp(r.y*1.3,0.,1.)); float far=(c.y-p.y)*1.5+.34*n(vec2(p.x*13.,3.))-.02; vec3 refl=mix(sky,tree,smoothstep(.3,.5,far)*.8);
        float d=length(p-c); vec3 col=mix(mix(bed*1.5,bed,smoothstep(${(inner * .98).toFixed(3)},${(inner * .55).toFixed(3)},d)),refl,clamp(F*1.35+.05,0.,.74)); col+=sunC*pow(max(dot(r,sunD),0.),160.)*1.4;
        col=mix(col,fogColor,smoothstep(fogNear,fogFar,vFogDepth)); gl_FragColor=vec4(col,.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const water = new THREE.Mesh(new THREE.CircleGeometry(inner * 1.1, 48).rotateX(-PI / 2), wm); water.position.set(cx, waterY, cz); water.renderOrder = 1; group.add(water);
  { const g = new THREE.CircleGeometry(.02, 6).rotateX(-PI / 2), I = instanced(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), 7); for (let i = 0; i < 7; i++) { const a = 3.3 + R() * 1.6, d = inner * (.72 + R() * .18); I.put(cx + Math.cos(a) * d, waterY + .002, cz + Math.sin(a) * d, R() * 6, 1.5, 1, .45, [[.62, .4, .16], [.5, .46, .16], [.4, .24, .12]][i % 3]); } I.renderOrder = 2; group.add(I); } // 漂在水邊的落葉

  /* ---------- 腳邊的蕨、草與小菇，讓樹樁像本來就長在那裡 ---------- */
  { const F = fronds(R, 9, .3, .5, .05, ['#5f7a38', '#6f8a42', '#50682f']); F.mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; /* 背面也照正面受光，葉子才不會發黑 */ for (const [a, d, s] of [[2.75, 1.32, 1], [.25, 1.34, .8], [-2.4, 1.3, 1.05]]) { const o = new THREE.Mesh(F.geo, F.mat), x = cx + Math.cos(a) * r * d, z = cz + Math.sin(a) * r * d; o.position.set(x, heightAt(x, z) - .01, z); o.rotation.y = R() * 6; o.scale.setScalar(s); o.castShadow = true; group.add(o); }
    const T = instanced(clump(R, 9, .2, .1, '#5c6430', '#a8a45c', 0, .006), bladeMat(.4), 34); for (let i = 0; i < 34; i++) { const a = R() * TAU, d = r * (1.2 + .3 * rootAt(a) + R() * .22), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, s = .6 + R() * .7; T.put(x, heightAt(x, z) - .005, z, R() * 6, s, s, s, [.95, .95, .85]); } T.receiveShadow = true; group.add(T);
    const cap = instanced(new THREE.SphereGeometry(.036, 14, 8, 0, TAU, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, side: THREE.DoubleSide }), 7); for (let i = 0; i < 7; i++) { const a = 1.0 + (i % 4) * .13 + R() * .06, y = .14 + Math.floor(i / 2) * .06 + R() * .02, k = y / h, s = .7 + R() * .6; cap.put(cx + Math.cos(a) * ro(a) * (1.03 + Math.exp(-k * 5.5) * (.12 + .3 * rootAt(a))), base + y, cz + Math.sin(a) * ro(a) * (1.03 + Math.exp(-k * 5.5) * (.12 + .3 * rootAt(a))), 0, s, s * .45, s, [.5, .27, .11]); } cap.castShadow = true; group.add(cap); }

  const at = (a, d, y) => new V(cx + Math.cos(a) * d, y, cz + Math.sin(a) * d), floor = waterY - depth;
  const pool = { y: waterY, depth, c: new V(cx, waterY, cz), spots: [new V(cx, floor, cz), ...[.35, 1.95, 3.5, 5.0].map(a => at(a, inner * .54, floor))].map(pos => ({ pos })), rims: [-.35, .3, .95, 1.6, 2.25, 2.9, 3.5].map(a => { const d = lerp(ro(a), ri(a), .5); return { pos: at(a, d, top + jag(a) * .7) }; }) };
  /** 地面取點要避開的範圍：[中心, 擋視線半徑, 佔地半徑] */
  const block = [new V(cx, base + h * .4, cz), r * .8, r * 1.3];
  return { group, pool, block, update(T) { wu.zen.value.copy(T.zen); wu.hor.value.copy(T.hor); wu.tree.value.setHex(0x33483a).multiply(T.sky).multiplyScalar(.8 * T.hemi); wu.bed.value.setHex(0x3f3120).multiply(T.sky).multiplyScalar(.6 * T.hemi); wu.sunC.value.copy(T.sunCol).multiplyScalar(T.sunI * .3); wu.sunD.value.copy(T.sun).setZ(-Math.abs(T.sun.z) - .5).normalize(); } };
}
