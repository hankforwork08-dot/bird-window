/** 植物與材質工具：樹皮、葉叢、草、樹幹放樣。場景只描述「長在哪」 */
import * as THREE from 'three';
const V = THREE.Vector3;
export const wind = { value: 0 };

export function canvasTex(w, h, f, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/**
 * 半透明的柔邊貼圖（霧、水花、燈暈）：只取畫布的透明度，顏色固定用 rgb。
 * iPhone 會在半透明漸層裡混入細微雜訊，換算回原色時溢位，畫面上就出現彩色小點；顏色不經過畫布就不會有。
 */
export function softTex(w, h, f, rgb = [255, 255, 255]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); f(x, w, h);
  const d = new Uint8Array(x.getImageData(0, 0, w, h).data.buffer); for (let i = 0; i < d.length; i += 4) d.set(rgb, i);
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
export function barkMat(R, base = '#6f6152') {
  const f = (bump) => canvasTex(256, 512, (x, w, h) => {
    x.fillStyle = bump ? '#999' : base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const X = R() * w, Y = R() * h, L = 14 + R() * 60, d = R() < .62; x.strokeStyle = bump ? (d ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.3)') : (d ? 'rgba(34,26,18,.3)' : 'rgba(186,172,148,.22)'); x.lineWidth = .8 + R() * 3; const m = (R() - .5) * 12, e = (R() - .5) * 7; for (const dy of [0, -h]) for (const dx of [0, -w]) { x.beginPath(); x.moveTo(X + dx, Y + dy); x.quadraticCurveTo(X + m + dx, Y + dy + L / 2, X + e + dx, Y + dy + L); x.stroke(); } } // 四方連續
    if (!bump) for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${R() < .5 ? '120,140,92' : '168,166,150'},.13)`; x.beginPath(); x.ellipse(40 + R() * (w - 80), 45 + R() * (h - 90), 8 + R() * 22, 10 + R() * 30, 0, 0, 7); x.fill(); }
  }, true);
  const b = f(true); b.colorSpace = THREE.NoColorSpace;
  return new THREE.MeshStandardMaterial({ map: f(false), bumpMap: b, bumpScale: 2.2, roughness: .95 });
}
/** 一小叢葉子的透明貼圖 */
export function leafTex(R, { n = 26, len = 46, wid = .42, cols = ['#4d7a35', '#6a9a44', '#3b642c'], flower } = {}) {
  return canvasTex(256, 256, (x) => {
    x.translate(128, 128);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.283, d = Math.sqrt(R()) * 80, L = len * (.7 + R() * .5), w = L * wid * (.8 + R() * .3);
      x.save(); x.rotate(a); x.translate(0, d * .9); x.rotate((R() - .5) * 1.6);
      if (flower && R() < flower.p) {
        x.fillStyle = flower.col; for (let k = 0; k < 5; k++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, 11, 8, 12, 0, 0, 7); x.fill(); } x.fillStyle = '#e7b63c'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill();
      } else {
        const c = cols[Math.floor(R() * cols.length)]; x.fillStyle = c; x.beginPath(); x.moveTo(0, -L / 2); x.bezierCurveTo(w * .75, -L * .25, w * .6, L * .25, 0, L / 2); x.bezierCurveTo(-w * .6, L * .25, -w * .75, -L * .25, 0, -L / 2); x.fill();
        x.fillStyle = 'rgba(255,255,220,.13)'; x.beginPath(); x.moveTo(0, -L / 2); x.bezierCurveTo(w * .75, -L * .25, w * .6, L * .25, 0, L / 2); x.fill();
        x.strokeStyle = 'rgba(225,235,170,.45)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, -L / 2); x.lineTo(0, L / 2); x.stroke();
      } x.restore();
    }
  });
}
/** 葉叢材質：關閉背面法線翻轉（讓整棵樹像一團受光的體積）、加上風 */
export function leafMat(map, sway = .03) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.uW = wind;
    s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 q=position; 
      #ifdef USE_INSTANCING
        q+=instanceMatrix[3].xyz;
      #endif
      float a=sin(uW*1.1+q.x*.9+q.z*.6)+.5*sin(uW*2.7+q.y*3.1+q.x*2.3); transformed+=vec3(a,.35*a,.6*a)*${sway.toFixed(3)}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  }; return m;
}

/** 收集樹幹管狀幾何 */
export class Wood {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  /** flare 為根部外擴量，fall 越大收得越快 */
  tube(pts, r0, r1, seg = 14, rad = 9, flare = 0, fall = 9) {
    const c = pts.getPointAt ? pts : new THREE.CatmullRomCurve3(pts), base = this.p.length / 3, fr = c.computeFrenetFrames(seg, false), len = c.getLength();
    for (let s = 0; s <= seg; s++) {
      const k = s / seg, P = c.getPointAt(k), r = (r0 + (r1 - r0) * Math.pow(k, .85)) * (1 + flare * Math.exp(-k * fall)) * (s === seg ? .12 : 1); if (s === seg) P.addScaledVector(fr.tangents[s], r1 * .5);
      for (let j = 0; j <= rad; j++) {
        const a = j / rad * Math.PI * 2, n = fr.normals[s].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[s], Math.sin(a)), w = r * (1 + (flare ? .12 * Math.exp(-k * fall * 7 / 9) * Math.sin(a * 5) : 0) + .04 * Math.sin(a * 3 + s));
        this.p.push(P.x + n.x * w, P.y + n.y * w, P.z + n.z * w); this.n.push(n.x, n.y, n.z); this.uv.push(j / rad * Math.max(1, Math.round(r0 * 5)), k * len * .7);
        if (s && j) { const q = base + s * (rad + 1) + j; this.i.push(q - rad - 2, q - rad - 1, q - 1, q - 1, q - rad - 1, q); }
      }
    } return c;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.i); return g; }
}
/** 收集葉叢：先記位置，等停棲點都確定後再剔除會擋住鳥的葉子 */
export class Foliage {
  constructor(R) { this.R = R; this.list = []; }
  add(pos, center, size, tint = 1) { this.list.push({ pos, center, size, tint }); }
  blob(c, r, n, size, sq = .8) { const R = this.R; for (let i = 0; i < n; i++) { const a = R() * 6.283, y = R() * 2 - 1, q = Math.sqrt(1 - y * y), d = r * (.55 + .5 * Math.cbrt(R())); this.add(new V(c.x + Math.cos(a) * q * d, c.y + y * d * sq, c.z + Math.sin(a) * q * d), c, size * (.75 + R() * .5), .62 + .42 * (d / r) * (.55 + .45 * y)); } }
  /** eye 到每個停棲點之間留出視線 */
  clear(perches, eye, rad = .34) {
    const ab = new V(), ap = new V();
    this.list = this.list.filter(l => !perches.some(p => { ab.copy(p).sub(eye); const L2 = ab.lengthSq(); ap.copy(l.pos).sub(eye); const k = ap.dot(ab) / L2; if (k < 0 || k > 1.03) return false; return ap.addScaledVector(ab, -k).length() < rad + l.size * .32; }));
  }
  build() {
    const R = this.R, p = [], n = [], uv = [], c = [], idx = [], q = new THREE.Quaternion(), e = new THREE.Euler(), v = new V(), nn = new V();
    for (const l of this.list) for (let k = 0; k < 2; k++) {
      e.set((R() - .5) * 1.5, R() * 6.28, (R() - .5) * 1.5); q.setFromEuler(e); const b = p.length / 3, h = l.size / 2, t = l.tint * (.88 + R() * .2);
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(x * h, y * h, 0).applyQuaternion(q).add(l.pos); nn.copy(v).sub(l.center).normalize(); nn.y += .35; nn.normalize(); p.push(v.x, v.y, v.z); n.push(nn.x, nn.y, nn.z); uv.push((x + 1) / 2, (y + 1) / 2); c.push(t, t, t * .95); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); return g;
  }
}

const inst = (g, m, n) => { const I = new THREE.InstancedMesh(g, m, n); I.count = 0; const o = new THREE.Object3D(), c = new THREE.Color(); I.put = (x, y, z, ry, sx, sy, sz, tint) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); I.setMatrixAt(I.count, o.matrix); if (tint) I.setColorAt(I.count, c.setRGB(...tint)); I.count++; }; I.frustumCulled = false; return I; };
/** 遠方樹林：spots = [[x,z,scale]]，三種樹形實例化 */
export function forest(R, spots, y, bark, low) {
  const g = new THREE.Group(), cols = [['#4a7a3a', '#6c9a48', '#375f2c'], ['#5e8a3c', '#84a84e', '#48702f'], ['#41703c', '#5a8c4c', '#2f5630']];
  cols.forEach((c, k) => { const W = new Wood(), F = new Foliage(R), H = 3.2 + k * .5, n = 6 + k; W.tube([new V(0, 0, 0), new V(.1, H * .4, 0), new V(0, H * .85, 0)], .22, .09, 6, 7);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = i ? 1 + R() * .5 : 0; F.blob(new V(Math.cos(a) * r, H * (.5 + R() * .58), Math.sin(a) * r), 1.05 + R() * .4, low ? 44 : 70, .85); }
    const S = spots.filter((_, i) => i % 3 === k), a = inst(W.build(), bark, S.length), b = inst(F.build(), leafMat(leafTex(R, { n: 44, len: 30, cols: c }), .035), S.length);
    for (const s of S) { const q = s[2] * (.9 + R() * .3), ry = R() * 6.28, l = .84 + R() * .26; a.put(s[0], y, s[1], ry, q, q, q); b.put(s[0], y, s[1], ry, q, q, q, [l * (.95 + R() * .12), l, l * .95]); } a.castShadow = b.castShadow = true; g.add(a, b); }); return g;
}
/** 灌木帶：items = [[x,y,z,scale]] */
export function thicket(R, items, low, cols = ['#4a7440', '#5f8c48', '#3a6034']) {
  const F = new Foliage(R); F.blob(new V(0, .5, 0), 1.1, low ? 60 : 90, .62, .7); F.blob(new V(1.1, .4, .2), .8, low ? 30 : 50, .55, .7); F.blob(new V(-1, .45, -.1), .85, low ? 30 : 50, .55, .7);
  const I = inst(F.build(), leafMat(leafTex(R, { n: 40, len: 36, cols })), items.length); for (const t of items) { const l = .8 + R() * .3; I.put(t[0], t[1], t[2], R() * 6.28, t[3] * 1.2, t[3], t[3], [l, l, l * .95]); } I.castShadow = true; return I;
}
/** 隨風的草葉材質（頂點色、頂端擺動較大） */
export function bladeMat(sway) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uW = wind; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { float a=uW*1.5+instanceMatrix[3].x*1.1+instanceMatrix[3].z*.7; transformed.x+=position.y*position.y*${sway.toFixed(3)}*(sin(a)+.4*sin(a*2.3)); }`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; return m;
}
/** 一叢葉片：n 片、高 h、散開 spread；plume 為芒花 */
export function clump(R, n, h, spread, base, tip, plume = 0, wid = .012) {
  const p = [], c = [], nn = [], ix = [], C = x => { const k = new THREE.Color(x); return [k.r, k.g, k.b]; }, A = C(base), B = C(tip), P = C('#d9c6a4');
  for (let k = 0; k < n; k++) {
    const pl = k < plume, a = R() * 6.28, H = h * (pl ? 1.05 + R() * .3 : .55 + R() * .5), out = spread * (pl ? .35 : .4 + R() * .8), q = R() * 3.14, w = pl ? wid * .45 : wid * (.7 + R() * .6), r0 = R() * .1 * h, b = p.length / 3, seg = 6;
    for (let s = 0; s <= seg; s++) { const t = s / seg, bend = t * t * out, x = Math.cos(a) * (r0 + bend), z = Math.sin(a) * (r0 + bend), y = H * (t - (pl ? 0 : t * t * .22)), W = pl ? w : w * (1 - t * .92); for (const e of [-1, 1]) { p.push(x + Math.cos(q) * W * e, y, z + Math.sin(q) * W * e); nn.push(0, 1, .25); for (let i = 0; i < 3; i++) c.push(A[i] + (B[i] - A[i]) * t); } if (s) { const i = b + s * 2; ix.push(i - 2, i - 1, i, i, i - 1, i + 1); } }
    if (pl) for (let f = 0; f < 46; f++) { const t = f / 46, x = Math.cos(a) * (r0 + out), z = Math.sin(a) * (r0 + out), y = H - .02 + t * .22 * h, an = R() * 6.28, L = .085 * h * (1 - t * .65), i = p.length / 3; p.push(x, y - .02, z, x + Math.cos(an) * L * .62, y + .055 * h, z + Math.sin(an) * L * .62, x + Math.cos(an) * L * .7, y + .038 * h, z + Math.sin(an) * L * .7); for (let v = 0; v < 3; v++) { nn.push(0, 1, .3); c.push(...P); } ix.push(i, i + 1, i + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
export { inst as instanced };
