/**
 * 森林的樹冠層：巨木的枝幹與層層葉叢，陽光從葉縫透下來。
 *   葉叢   依「從窗邊看出去的方位與仰角」分三層鋪滿，抬頭時才不會露出光禿的樹頂；葉隙固定開在同樣的方位，太陽的位置一定有一個
 *   透光   逆著光看葉子會變成亮黃綠色
 *   光束   落點固定在地上，角度跟著時段走；落點附近的地面有晃動的光斑
 */
import * as THREE from 'three';
import { seeded, smooth } from '../core/util.js';
import { leafTex, leafMat, softTex, Wood, Foliage, wind, instanced } from './flora.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z), DEG = Math.PI / 180;

/** 陽光來的方向：x 跟著時段左右移動，仰角固定在抬頭看得到的高度 */
const sunward = (v, x) => v.set(x * .5, .92, -1).normalize();
/** 光束落在地上的位置：[x, z, 寬] */
const POOLS = [[1.1, -5.2, .3], [-1.3, -5.5, .28], [-.4, -7.4, .5], [1.5, -10, .7], [-2.7, -9.7, .5], [2.7, -13.2, .8], [-.4, -14.6, .8], [-5.4, -11.4, .7], [6, -10.8, .7], [-3.6, -17, 1.1], [3.4, -18, 1.2], [9.5, -15, 1], [-9.8, -15, 1.1], [.6, -22, 1.5]];

/** trees = [[x, 地面高, z, 樹幹半徑, 傾斜]]：近處巨木；tops 為遠處樹幹的頂端；wood 收樹幹與枝幹，跟場景共用樹皮材質 */
export function createCanopy({ trees, tops, wood, bark, heightAt, low, eye }) {
  const group = new THREE.Group(), R = seeded(211), light = { dir: { value: v3(.3, .9, -1).normalize() }, col: { value: new THREE.Color() }, k: { value: 0 } }, spots = [];

  /* ---------- 葉隙 ---------- */
  const suns = [-.78, .42, .8].map(x => sunward(v3(0, 0, 0), x)), look = v3(0, 0, 0);
  /** 這個方位是不是葉隙：太陽附近，以及散落各處的小洞 */
  const gap = (p, s) => { look.copy(p).sub(eye); const d = look.length(); look.divideScalar(d); const a = Math.atan2(look.x, -look.z) / DEG, e = Math.asin(look.y) / DEG; return suns.some(u => u.angleTo(look) < 3.2 * DEG + s * .75 / d) || Math.sin(a * .21 + 1.2) * Math.sin(e * .33 + a * .07) + .45 * Math.sin(a * .47 - e * .39) > .74; };

  /* ---------- 巨木的枝幹 ---------- */
  for (const [x, y, z, r, lean] of trees) {
    const n = 7, a0 = R() * 6.28;
    for (let i = 0; i < n; i++) { const h = 5.2 + i * 1.15 + R() * .5, a = a0 + i * 2.4, L = 2 + R() * 1.3, dx = Math.cos(a), dz = Math.sin(a), X = x + lean * h / 8, e = v3(X + dx * L, y + h + .9 + R() * .5, z + dz * L); if (gap(e, .9)) continue; wood.tube([v3(X, y + h, z), v3(X + dx * L * .5, y + h + .35, z + dz * L * .5), e], r * .24, .025, 8, 7); spots.push([e, .85 + R() * .3], [v3(X + dx * L * .55, y + h + .75, z + dz * L * .55), .7 + R() * .25]); }
  }

  /* ---------- 三層葉叢 ---------- */
  for (const [d0, d1, step, s0, skip, from] of [[8.5, 12, 11, .95, .4, 27], [14, 19, 9, 1.25, .3, 19], [22, 31, 8, 1.8, .2, 13]])
    for (let el = from; el < 62; el += step * .8) for (let az = -66 + R() * step; az < 66; az += step / Math.cos(el * DEG)) {
      if (R() < skip) continue; const a = (az + (R() - .5) * step * .8) * DEG, b = (el + (R() - .5) * step * .7) * DEG, d = d0 + R() * (d1 - d0); spots.push([v3(eye.x + Math.sin(a) * Math.cos(b) * d, eye.y + Math.sin(b) * d, eye.z - Math.cos(a) * Math.cos(b) * d), s0 * (.8 + R() * .5)]); }
  for (let i = spots.length; i--;) if (gap(...spots[i])) spots.splice(i, 1);
  for (const p of tops) spots.push([p, 2 + R() * .6]);
  const kinds = [['#4d7a35', '#6a9a44', '#3b642c'], ['#5c8a38', '#7ea64a', '#48722e'], ['#41703a', '#58884a', '#31582e']];
  kinds.forEach((cols, k) => {
    const F = new Foliage(R), W = new Wood(), S = spots.filter((_, i) => i % 3 === k);
    F.blob(v3(0, 0, 0), 1.05, low ? 46 : 70, .74, .5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(); F.blob(v3(Math.cos(a) * .95, (R() - .5) * .5, Math.sin(a) * .95), .7, low ? 17 : 28, .66, .6); }
    // 一根彎曲的細枝帶幾個分岔，藏在葉子之間
    const c = W.tube([v3(-1.1, -.3, .1), v3(-.4, -.1, -.12), v3(.4, .05, .1), v3(1.15, .28, -.1)], .03, .006, 7, 4); for (let i = 0; i < 4; i++) { const P = c.getPointAt(.2 + i * .2), z = (i % 2 ? 1 : -1) * (.45 + R() * .4); W.tube([P, P.clone().add(v3(.2, .1, z * .5)), P.clone().add(v3(.5, .16, z))], .014, .004, 3, 3); }
    const a = instanced(F.build(), backlit(leafMat(leafTex(R, { n: 74, len: 34, wid: .46, cols }), .03), light), S.length), b = instanced(W.build(), bark, S.length);
    for (const [p, s] of S) { const ry = R() * 6.28, l = .8 + R() * .35; a.put(p.x, p.y, p.z, ry, s, s, s, [l, l, l * .92]); b.put(p.x, p.y, p.z, ry, s, s, s); } group.add(a, b);
  });

  /* ---------- 葉縫後面的太陽 ---------- */
  const disc = (stops) => softTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc([[0, 1], [.09, .9], [.2, .42], [.5, .12], [1, 0]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sun.scale.setScalar(26); sun.renderOrder = 1; group.add(sun);

  // 抬頭時從葉隙散開的光芒
  const SCREEN = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor }; // 濾色混合：疊在亮處也不會一片死白
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...SCREEN, uniforms: { uCol: light.col, uK: light.k, uW: wind }, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uK,uW; varying vec2 vQ; void main(){ float r=length(vQ),a=atan(vQ.y,vQ.x),t=uW*.05; float s=.5+.5*sin(a*9.+t+1.3*sin(a*4.-t*1.7)); s*=.55+.45*sin(a*23.-t*2.+2.*sin(a*5.)); s=mix(.5,mix(s,1.,.22),smoothstep(.05,.25,r)); float k=pow(max(1.-r,0.),1.7); gl_FragColor=vec4(uCol*uK*k*max(s,0.)*.42,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); rays.scale.setScalar(4.6); rays.renderOrder = 3; group.add(rays);

  /* ---------- 光束 ---------- */
  const p = [], q = [], w = [], ix = []; for (const [x, z, wd] of POOLS) for (let j = 0; j < 3; j++) { const X = x + (R() - .5) * wd * 2.2, Z = z + (R() - .5) * wd * 1.6, y = heightAt(X, Z), ph = R() * 9, W = wd * (.35 + R() * .6); for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(X, y, Z); q.push(s, t); w.push(W, ph); } const b = p.length / 3 - 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 2)); g.setIndex(ix);
  const beams = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SCREEN, uniforms: { uDir: light.dir, uCol: light.col, uK: { value: 0 }, uW: wind },
    vertexShader: 'attribute vec2 q,w; uniform vec3 uDir; varying vec2 vQ; varying float vP,vD; void main(){ vec3 P=position+uDir*q.y*15./uDir.y; vec3 s=normalize(cross(uDir,position-cameraPosition)); P+=s*q.x*w.x; vQ=q; vP=w.y; vec4 m=viewMatrix*vec4(P,1.); vD=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uK,uW; varying vec2 vQ; varying float vP,vD; void main(){ float e=1.-vQ.x*vQ.x; float a=e*e*(.72+.28*sin(vQ.x*7.+vP)*sin(vQ.x*13.-vP*2.)); a*=smoothstep(0.,.2,vQ.y)*(1.-smoothstep(.45,1.,vQ.y)); a*=.7+.3*sin(uW*.35+vP*3.); a*=mix(.25,1.,smoothstep(5.,13.,vD)); gl_FragColor=vec4(uCol*vec3(1.1,1.,.78)*a*uK,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  beams.frustumCulled = false; beams.renderOrder = 2; group.add(beams);

  return { group,
    /** 地面的光斑：沿用地形材質，再疊上會隨風晃動的亮點 */
    dapple(ground) {
      const P = ground.geometry.attributes.position, k = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { let m = 0; for (const [x, z, wd] of POOLS) m = Math.max(m, 1 - smooth(wd * .5, wd * 2.6, Math.hypot(P.getX(i) - x, (P.getZ(i) - z) * .8))); k[i] = m; } ground.geometry.setAttribute('pool', new THREE.BufferAttribute(k, 1));
      const spot = softTex(256, 256, x => { for (let i = 0; i < 120; i++) { const r = 5 + R() * 15, X = R() * 256, Y = R() * 256, a = .35 + R() * .6; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { const l = x.createRadialGradient(X + dx, Y + dy, r * .3, X + dx, Y + dy, r); l.addColorStop(0, `rgba(255,255,255,${a})`); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(X + dx - r, Y + dy - r, r * 2, r * 2); } } }); spot.wrapS = spot.wrapT = THREE.RepeatWrapping;
      const m = ground.material, was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); Object.assign(s.uniforms, { tSpot: { value: spot }, uSunC: light.col, uSunK: light.k, uW: wind }); s.vertexShader = 'attribute float pool; varying float vPool;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPool=pool;');
        s.fragmentShader = 'uniform sampler2D tSpot; uniform vec3 uSunC; uniform float uSunK,uW; varying float vPool;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec2 dv=vec2(sin(uW*.7),cos(uW*.9))*.012; float dp=texture2D(tSpot,vMapUv*.31+dv).a*texture2D(tSpot,vMapUv*.17-dv*.7+.3).a; outgoingLight+=diffuseColor.rgb*uSunC*uSunK*(dp*(1.8+4.5*vPool)+.5*vPool);\n#include <opaque_fragment>'); }; m.needsUpdate = true; },
    /** k 為陽光強度 0–1（霧濃、夜晚時為 0） */
    update(T, k) { sunward(light.dir.value, T.sun.x); light.col.value.copy(T.sunCol); light.k.value = k; beams.material.uniforms.uK.value = k * .16; beams.visible = sun.visible = rays.visible = k > .01; rays.position.copy(eye).addScaledVector(light.dir.value, 5.4); rays.lookAt(eye); sun.position.copy(eye).addScaledVector(light.dir.value, 44); sun.material.color.copy(T.sunCol); sun.material.opacity = k * .95; } };
}

/** 逆光時透亮的葉子 */
function backlit(m, light) {
  const was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); Object.assign(s.uniforms, { uSun: light.dir, uSunC: light.col, uSunK: light.k }); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'uniform vec3 uSun,uSunC; uniform float uSunK; varying vec3 vWP;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float th=max(dot(normalize(vWP-cameraPosition),uSun),0.); outgoingLight+=diffuseColor.rgb*vec3(1.15,1.1,.55)*uSunC*uSunK*(.16+.5*pow(th,8.)+1.5*pow(th,60.));\n#include <opaque_fragment>'); }; return m;
}
