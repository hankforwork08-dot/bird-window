/** 姑婆芋：長葉柄撐起心形大葉，葉面有蠟質光澤與淺色葉脈 */
import * as THREE from 'three';
import { canvasTex, wind, instanced } from './flora.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

/** 右半邊的葉緣，從葉尖到葉柄；葉柄接點在原點，y 往葉尖 */
const EDGE = [[0, 1], [.07, .86], [.19, .68], [.31, .46], [.4, .22], [.435, -.02], [.4, -.22], [.3, -.36], [.18, -.38], [.08, -.27], [.02, -.1], [0, -.03]];
const RIM = [...EDGE, ...EDGE.slice(1, -1).reverse().map(([x, y]) => [-x, y])], RINGS = [.3, .62, .86, 1];

const leafMap = R => canvasTex(512, 512, x => {
  const X = u => 256 + u * 480, Y = v => 500 - (v + .42) * 340; x.fillStyle = '#5c9640'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R() < .5 ? '34,84,34' : '128,172,82'},${.05 + R() * .08})`; x.beginPath(); x.ellipse(R() * 512, R() * 512, 6 + R() * 26, 4 + R() * 12, R() * 3, 0, 7); x.fill(); }
  const vein = (a, b, c, w, al) => { x.lineCap = 'round'; for (const [k, col] of [[2.6, `rgba(28,70,28,${al * .4})`], [1, `rgba(196,220,140,${al})`]]) { x.strokeStyle = col; x.lineWidth = w * k; x.beginPath(); x.moveTo(X(a[0]), Y(a[1])); x.quadraticCurveTo(X(b[0]), Y(b[1]), X(c[0]), Y(c[1])); x.stroke(); } };
  for (const s of [-1, 1]) { vein([0, 0], [s * .12, -.12], [s * .24, -.34], 4, .8); for (let i = 0; i < 8; i++) { const y = .02 + i * .11, w = .46 - i * .047; vein([0, y], [s * w * .55, y + .02], [s * w, y + .13 - (i < 2 ? .1 : 0)], 3.2 - i * .2, .7); for (let k = 1; k < 4; k++) vein([s * w * k * .24, y + .03], [s * w * (k * .24 + .05), y + .07], [s * w * (k * .24 + .02), y + .12], 1, .3); } }
  vein([0, -.03], [0, .5], [0, 1], 6, .95);
});

/** 一株：n 片葉，高度約 1 */
function plant(R, n) {
  const p = [], uv = [], c = [], ix = [], put = (P, u, v, t) => { p.push(P.x, P.y, P.z); uv.push(u, v); c.push(...t); return p.length / 3 - 1; };
  for (let k = 0; k < n; k++) {
    const age = k / (n - 1), a = k * 2.4 + R() * .5, H = .92 - age * .5 + R() * .08, out = .16 + age * .34, L = (.52 + R() * .11) * (1 - age * .22), dir = v3(Math.cos(a), 0, Math.sin(a)), up = v3(0, 1, 0), side = v3(-dir.z, 0, dir.x);
    const top = dir.clone().multiplyScalar(out).setY(H), C = new THREE.QuadraticBezierCurve3(v3(dir.x * .03, 0, dir.z * .03), v3(dir.x * out * .35, H * .72, dir.z * out * .35), top), rows = [];
    for (let s = 0; s <= 6; s++) { const P = C.getPoint(s / 6), w = .021 * (1 - s / 6 * .62), t = .8 + .25 * s / 6; rows.push([0, 1, 2, 3].map(j => { const b = j * 1.571; return put(P.clone().addScaledVector(side, Math.cos(b) * w).addScaledVector(dir, Math.sin(b) * w), .5, .4, [t * 1.15, t * 1.1, t * .8]); })); if (s) for (let j = 0; j < 4; j++) { const q = rows[s - 1], r = rows[s], m = (j + 1) % 4; ix.push(q[j], r[j], r[m], q[j], r[m], q[m]); } }
    // 葉面：往葉尖下垂、沿中脈微折、葉緣起伏
    const tilt = .1 - age * .75 + (R() - .5) * .3, roll = (R() - .5) * .5, f = dir.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt)), nn = up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(dir, -Math.sin(tilt)), sd = side.clone().multiplyScalar(Math.cos(roll)).addScaledVector(nn, Math.sin(roll)), ph = R() * 6, tone = .86 + R() * .26 - age * .08;
    const at = (x, y, e) => top.clone().addScaledVector(sd, x * L).addScaledVector(f, y * L).addScaledVector(nn, L * (.3 * Math.abs(x) - .42 * x * x - .34 * y * Math.abs(y) + .02 * e * Math.sin(ph + y * 13 + x * 5)));
    const mid = put(at(0, 0, 0), .5, (12 + .42 * 340) / 512, [tone, tone, tone]), N = RIM.length; let prev;
    RINGS.forEach((q, r) => { const ring = RIM.map(([x, y]) => put(at(x * q, y * q, q ** 4), .5 + x * q * .9375, (12 + (y * q + .42) * 340) / 512, [tone, tone, tone])); for (let j = 0; j < N; j++) { const m = (j + 1) % N; if (r) ix.push(prev[j], ring[j], ring[m], prev[j], ring[m], prev[m]); else ix.push(mid, ring[j], ring[m]); } prev = ring; });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/** items = [[x, y, z, 高度, 明暗]]，回傳可直接加進場景的群組 */
export function alocasias(R, items) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: leafMap(R), vertexColors: true, side: THREE.DoubleSide, roughness: .48 });
  m.onBeforeCompile = s => { s.uniforms.uW = wind; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float a=uW*1.1+instanceMatrix[3].x*1.3+instanceMatrix[3].z*.8+position.x*2.; transformed+=position.y*position.y*vec3(.022*sin(a),.012*sin(a*1.7+position.z*4.),.014*cos(a*.8)); }'); };
  [8, 7, 6].forEach((n, k) => { const S = items.filter((_, i) => i % 3 === k), I = instanced(plant(R, n), m, S.length); for (const [x, y, z, s, l] of S) I.put(x, y, z, R() * 6.28, s, s, s, [l, l, l]); I.castShadow = I.receiveShadow = true; g.add(I); }); return g;
}
