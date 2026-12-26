/**
 * 程序化鳥模型
 * ------------------------------------------------------------------
 * createBird(id, variant) → THREE.Group，附 rig（可動關節）供動作系統使用。
 * 幾何與貼圖依「鳥種＋性別」快取，同種多隻共用，手機也撐得住。
 *
 * 局部座標：+z 前、+y 上，身體長 = 1；最外層再縮放到真實體長 × 誇張係數。
 */
import * as THREE from 'three';
import { LOOKS, hex, mix, ss } from './looks.js';
import './looks2.js';
import './chicks.js';
import { birdById } from './registry.js';

const V = THREE.Vector3, PI = Math.PI;
const cache = new Map();
const tmpC = new THREE.Color();

/** 把多個小零件合成單一頂點色網格 */
class Builder {
  constructor() { this.p = []; this.c = []; this.i = []; }
  vert(v, col) {
    this.p.push(v.x, v.y, v.z); tmpC.setRGB(col[0], col[1], col[2], THREE.SRGBColorSpace);
    this.c.push(tmpC.r, tmpC.g, tmpC.b); return this.p.length / 3 - 1;
  }
  geo(g, col, m) { // 併入現成幾何；col 可為色或 (v)=>色
    const pos = g.attributes.position, base = this.p.length / 3, v = new V();
    for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k); const c = typeof col === 'function' ? col(v) : col; if (m) v.applyMatrix4(m); this.vert(v, c); }
    if (g.index) for (const k of g.index.array) this.i.push(base + k); else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
    return this;
  }
  /** 一根羽毛：沿 +z 方向、尾端圓、羽軸微凸 */
  feather(len, wid, col, m, { seg = 9, curl = 0, bow = 0, tip = .35 } = {}) {
    const base = this.p.length / 3, v = new V();
    for (let s = 0; s <= seg; s++) {
      const k = s / seg, w = wid * (k < .15 ? .55 + k * 3 : 1) * (k > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((k - 1 + tip) / tip) ** 2)) : 1);
      const c = typeof col === 'function' ? col(k) : col;
      for (let e = -1; e <= 1; e++) {
        v.set(e * w * .5 + bow * k * k * len, (e === 0 ? .006 : 0) + curl * k * k * len, k * len);
        if (m) v.applyMatrix4(m); this.vert(v, e === 0 ? mix(c, [0, 0, 0], .1) : c);
      }
      if (s) { const a = base + (s - 1) * 3; for (let e = 0; e < 2; e++) this.i.push(a + e, a + 3 + e, a + 1 + e, a + 1 + e, a + 3 + e, a + 4 + e); }
    }
    return this;
  }
  /** 沿曲線放樣（喙、冠羽、尾上捲羽） */
  horn(len, w, h, col, m, { curve = 0, seg = 8, rad = 10, pow = 1, duck = false, flare = .4, spoon = false } = {}) {
    const base = this.p.length / 3, v = new V();
    for (let s = 0; s <= seg; s++) {
      const k = s / seg; let rw = w * Math.pow(1 - k, pow) , rh = h * Math.pow(1 - k, pow);
      if (spoon) { rw = w * (1 - .25 * k + ss(.66, .86, k) * 1.5) * (k > .84 ? Math.sqrt(1 - ((k - .84) / .16) ** 2 * .96) : 1); rh = h * (1 - k * .8); }
      if (duck) { rw = w * (.72 + flare * k) * (k > .8 ? Math.sqrt(1 - ((k - .8) / .2) ** 2 * .96) : 1); rh = h * (1 - k * .72); }
      for (let r = 0; r < rad; r++) {
        const a = r / rad * PI * 2;
        v.set(Math.sin(a) * rw, Math.cos(a) * rh - curve * k * k, k * len); if (m) v.applyMatrix4(m);
        this.vert(v, typeof col === 'function' ? col(k) : col);
      }
      if (s) for (let r = 0; r < rad; r++) {
        const a = base + (s - 1) * rad + r, b = base + (s - 1) * rad + (r + 1) % rad; this.i.push(a, b, a + rad, b, b + rad, a + rad);
      }
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}

const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new V(s, s, s) : s);

/** 用函式畫貼圖：fn(u,v)→sRGB */
function paint(w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fn((x + .5) / w, 1 - (y + .5) / h), k = (y * w + x) * 4;
    // 極細的羽絨顆粒，避免塑膠感
    const n = 1 + (Math.sin(x * 12.99 + y * 78.23) * 43758.5 % 1) * .035;
    d[k] = c[0] * 255 * n; d[k + 1] = c[1] * 255 * n; d[k + 2] = c[2] * 255 * n; d[k + 3] = 255;
  }
  cx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

/** 網格面 (nu × nv)，pos(u,v)→V */
function surface(nu, nv, pos) {
  const p = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = pos(i / nu, j / nv); p.push(v.x, v.y, v.z); uv.push(i / nu, j / nv);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

const absAng = u => u <= .5 ? u * 2 : 2 - u * 2;

function buildKit(id, sex) {
  const key = id + ':' + sex; if (cache.has(key)) return cache.get(key);
  let L = LOOKS[id]; if (L[sex]) L = { ...L, ...L[sex] };
  const { R, hr } = L, rough = L.gloss ?? .86, F = L.fly;
  const kit = { L };
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0, side: THREE.DoubleSide, ...o });

  // ---- 身體：蛋形放樣 ----
  const rad = t => R * Math.pow(Math.max(0, Math.sin(PI * Math.pow(t, 1.25))), t < .57 ? .82 : .58);
  const bodyPt = (t, ang, k = 1) => {
    const r = Math.max(rad(t), 0) * k, c = Math.cos(ang);
    return new V(Math.sin(ang) * r * .94, c * r * (c < 0 ? 1.1 : .96) + .12 * (t - .5), t - .5);
  };
  kit.body = surface(32, 26, (u, v) => bodyPt(v * .996 + .002, u * PI * 2));
  kit.bodyMat = std({ map: paint(256, 256, (u, v) => L.body(v, absAng(u))) });

  // ---- 絨羽（雛鳥）：身上一根根往後翹的短毛，輪廓才會毛茸茸 ----
  if (L.fluff) {
    const b = new Builder(), z = new V(), x = new V(), y = new V(), m = new THREE.Matrix4();
    for (let k = 0; k < L.fluff; k++) {
      const t = .05 + .87 * ((k + .5) / L.fluff), ang = k * 2.39996, c = Math.cos(ang), n = new V(Math.sin(ang), c, 0); if (t > .74 && c > .2) continue; // 後頸底下看不到
      z.copy(n).multiplyScalar(.5).add(new V(0, -.12, -.8)).normalize(); x.crossVectors(n, z).normalize(); y.crossVectors(z, x);
      m.makeBasis(x, y, z).setPosition(bodyPt(t, ang, .97)); b.feather(.085 + (k * 7 % 5) * .008, .05, q => mix(L.body(t, absAng(ang / PI / 2 % 1)), [1, 1, 1], q * .1), m, { seg: 3, tip: .7 });
    } kit.fluff = b.build();
  }

  // ---- 頸：上接頭、下埋進身體 ----
  const rb = R * (L.neckR ? L.neckR * 1.2 : .8), rt = hr * (L.neckR ? .82 : .9);
  kit.neck = surface(22, 10, (u, v) => {
    // 底部收圓並埋進胸口，轉頭或抬身時接縫都不會外露
    const a = u * PI * 2, w = Math.max(0, v), r = (rb + (rt - rb) * ss(.1, L.neckR ? .6 : 1, w)) * Math.sqrt(1 - (1 - Math.min(1, v / .42)) ** 2 * .92);
    return new V(Math.sin(a) * r, -.5 * (1 - v) * (1 - v) * (L.neckR ? .35 : 1) + v, -Math.cos(a) * r);
  });
  if (L.sCurve) { // 鷺科：平時 S 形，伸頸時以 morph 拉直
    const P = kit.neck.attributes.position, straight = P.clone(), uv = kit.neck.attributes.uv; for (let i = 0; i < P.count; i++) { const v = uv.getY(i); P.setZ(i, P.getZ(i) + Math.sin(v * PI * 2) * L.sCurve * (v < .5 ? .8 : 1.15)); }
    kit.neck.computeVertexNormals(); kit.neck.morphAttributes.position = [straight];
  }
  kit.neckMat = std({ map: paint(128, 64, (u, v) => L.neck_(v, absAng(u))) });

  // ---- 頭 ----
  kit.head = surface(36, 26, (u, v) => {
    const a = u * PI * 2, b = (v - .5) * PI, y = Math.sin(b), c = Math.cos(b);
    return new V(Math.sin(a) * c * hr * .95, y * hr * .95, -Math.cos(a) * c * hr * 1.06);
  });
  const headFn = (u, v) => {
    const a = u * PI * 2, b = (v - .5) * PI, c = Math.cos(b), x = Math.abs(Math.sin(a) * c), y = Math.sin(b), z = -Math.cos(a) * c;
    let col = L.head(x, y, z); if (L.maleHead && sex !== 'female') col = L.maleHead(col, x, y, z); return col;
  };
  kit.headMat = std({ map: paint(256, 128, headFn) });

  // ---- 眼、上喙、耳羽等（頂點色，合成一件）----
  const hard = new Builder(), fr = L.frontal || 0, er = hr * .148 * (L.eyeR || 1);
  const eDir = new V(.8 - fr * .36, .13 - fr * .06, .58 + fr * .3).normalize();
  const eyeP = new V(eDir.x * hr * .95, eDir.y * hr * .95, eDir.z * hr * 1.06);
  kit.eyeGeo = new THREE.SphereGeometry(er, 16, 12); kit.glintGeo = new THREE.SphereGeometry(er * .3, 8, 6);
  const eyes = new Builder(), glint = new Builder();
  for (const s of [-1, 1]) {
    const P = new V(eyeP.x * s, eyeP.y, eyeP.z), n = new V(eDir.x * s, eDir.y, eDir.z), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), n);
    const at = (d, sc) => new THREE.Matrix4().compose(P.clone().addScaledVector(n, d), q, sc);
    if (L.iris) { // 有色虹膜 + 黑瞳
      eyes.geo(kit.eyeGeo, hex(L.iris), at(-er * (.3 + fr * .12), new V(1.12, 1.12, .8 - fr * .2)));
      eyes.geo(kit.eyeGeo, hex(0x0a0a0c), at(-er * fr * .1 + er * .08, new V(.68, .68, .55 - fr * .1)));
    } else eyes.geo(kit.eyeGeo, hex(0x0b0a0c), at(-er * .32, new V(1, 1, .92)));
    const up = new V(s * -.12, .5, .36).multiplyScalar(er * .75);
    glint.geo(kit.glintGeo, [1, 1, 1], mat4(P.x + n.x * er * .5 + up.x, P.y + n.y * er * .5 + up.y, P.z + n.z * er * .5 + up.z));
    if (L.eyeRing) hard.geo(new THREE.TorusGeometry(er * L.eyeRing[1] * .74, er * .27, 8, 22), hex(L.eyeRing[0]), at(-er * .12, new V(1, 1, 1)));
    else hard.geo(new THREE.TorusGeometry(er * .98, er * .1, 6, 18), hex(0x1c1916), at(-er * .1, new V(1, 1, 1)));
    if (L.brow) hard.horn(er * 2.4, er * .3, er * .3, hex(0x5a5250), mat4(P.x * 1.0, P.y + er * 1.0, P.z - er * 1.0, .28, s * -.45), { pow: .5 });
  }
  const B = L.bill, by = -hr * .1, bz = hr * .9, down = B.down || (id === 'mallard' ? .22 : .1);
  const upCol = B.cere ? k => k < .22 ? hex(B.cere) : hex(B.col) : B.tip ? k => mix(hex(B.col), hex(B.tip), ss(B.tipAt ?? .6, (B.tipAt ?? .6) + .08, k)) : hex(B.col);
  if (L.shield) hard.geo(new THREE.SphereGeometry(1, 16, 12), hex(L.shield), mat4(0, hr * .3, hr * .86, -.5, 0, 0, new V(hr * .32, hr * .5, hr * .22)));
  hard.horn(B.len + hr * .1, B.w, B.h, upCol, mat4(0, by + B.h * .15, bz, down), { curve: B.curve, pow: B.duck ? 1 : .8, duck: B.duck, flare: B.flare, spoon: B.spoon, seg: B.spoon ? 16 : 8 });
  if (L.wattle) for (const s of [-1, 1]) hard.geo(new THREE.SphereGeometry(1, 14, 10), hex(L.wattle), mat4(s * hr * .62, -hr * .28, hr * .42, 0, 0, 0, new V(hr * .3, hr * .62, hr * .42)));
  if (L.bristle) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) hard.horn(.13, .005, .005, hex(0x17161a), mat4(s * .06, by + .03 - k * .02, bz + .01, .1 + k * .06, s * (.25 + k * .1)), { rad: 4, seg: 3 });
  if (L.crest?.type === 'ears') for (const s of [-1, 1]) for (let k = 0; k < 4; k++)
    hard.feather(.19 - k * .025, .1, u => mix(hex(L.crest.col), hex(0x2a1f17), u * .7), mat4(s * (hr * .52 + k * .015), hr * .62, hr * (.28 - k * .1), -1.25, s * .5));
  if (L.crest?.type === 'plume') for (const s of [-1, 1]) hard.feather(L.crest.len || .5, .03, hex(L.crest.col), mat4(s * hr * .12, hr * .42, -hr * .72, L.crest.tilt ?? .75, PI + s * .1), { tip: .9, seg: 10, curl: -.12 });
  // 白耳畫眉的飄逸耳羽：從眼後往後上方散開
  if (L.whisk) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) hard.feather(hr * (1.2 + (k * 3 % 5) * .16), hr * .17, hex(L.whisk), mat4(s * hr * (.9 + k * .008), hr * (.14 + (k - 3) * .05), -hr * .05, .02 + k * .07, PI - s * (.04 + k * .03), s * PI / 2), { tip: .8 });
  kit.hard = hard.build(); kit.eyes = eyes.build(); kit.glint = glint.build();
  kit.hardMat = std({ vertexColors: true, roughness: .42 });
  kit.eyeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08 });
  kit.glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  kit.billLow = new Builder().horn((B.len + hr * .1) * .9, B.w * .86, B.h * .55, B.tip ? upCol : hex(B.lower || B.col), null, { curve: B.curve * (Math.abs(B.curve) > .08 ? .85 : .55), pow: B.duck ? 1 : .8, duck: B.duck, flare: B.flare, spoon: B.spoon, seg: B.spoon ? 16 : 8 }).build();
  kit.billPos = [0, by - B.h * .22, bz, down];

  // ---- 冠羽（可豎起）----
  if (L.crest && !['ears', 'plume'].includes(L.crest.type)) {
    const b = new Builder(), T = L.crest.type, col = hex(L.crest.col), n = { puff: 9, shag: 14, front: 11, back: 7, peak: 15 }[T], cs = L.crest.size || 1, colB = hex(L.crest.under ?? L.crest.col);
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1) - .5, r2 = (k * 7 % 5) / 5;
      if (T === 'puff') b.feather(hr * .62, hr * .4, col, mat4(f * hr * 1.0, hr * (.02 - Math.abs(f) * .3), 0, .42, PI + f * .5));
      if (T === 'shag') b.feather(hr * (.55 + r2 * .25), hr * .26, col, mat4(f * hr * .9, hr * (.14 - Math.abs(f) * .5), (r2 - .4) * hr * .7, -.32 - r2 * .3, PI + f * .7));
      if (T === 'front') b.feather(hr * (.75 + r2 * .3), hr * .15, col, mat4(f * hr * .24, -hr * .15 + r2 * .02, (r2 - .5) * hr * .22, -1.22 - r2 * .25, f * .6), { curl: 0 });
      if (T === 'back') b.feather(hr * (1.0 + r2 * .4) * cs, hr * .22, col, mat4(f * hr * .7, hr * (.12 - Math.abs(f) * .3), hr * .15, L.crest.tilt ?? .62, PI + f * .4));
      // 尖冠：由額頭往後上方收成一個尖
      if (T === 'peak') b.feather(hr * (.75 + r2 * .35) * cs, hr * .24, u => mix(colB, col, ss(.1, .5, u)), mat4(f * hr * .5, -hr * .04 + r2 * .015, (.5 - r2) * hr * .8, -(L.crest.tilt ?? .55) - r2 * .35, PI + f * .25), { curl: .12 });
    }
    kit.crest = b.build();
    const z = L.crest.z; kit.crestPos = [0, Math.sqrt(1 - z * z) * hr * .82, z * hr];
  }

  // ---- 尾 ----
  { const b = new Builder(), T = L.tail, n = T.n;
    for (let k = 0; k < n; k++) {
      const f = n > 1 ? k / (n - 1) * 2 - 1 : 0, o = Math.abs(f);
      let len = T.len, bow = 0, curl = T.arch || 0;
      if (T.shape === 'grad') len *= 1 - o * o * .5; if (T.shape === 'round') len *= 1 - o * .14;
      if (T.shape === 'notch') len *= .9 + o * .1; if (T.shape === 'point') len *= 1 - o * .34;
      if (T.shape === 'fork') { const fk = T.fork ?? .3; len *= 1 - fk + Math.pow(o, T.sharp || 1) * fk; bow = f * Math.pow(o, 2) * .24; curl = .05 * o; }
      const col = q => {
        let c = hex(T.outer && o > .6 ? T.outer : T.col);
        if (T.base) c = mix(hex(T.base), c, ss(.35, .55, q));
        if (T.mid && o < .2) c = hex(T.mid);
        if (T.flash && o > .25) c = mix(hex(T.flash), c, ss(.42, .5, q));
        if (T.bars) c = mix(c, hex(T.bars), T.fine ? ss(.86, .94, Math.sin(q * 58) * .5 + .5) : ss(.35, .6, Math.sin(q * 26 - 1) * .5 + .5));
        if (T.band) c = mix(c, hex(T.band[0]), ss(T.band[1] - .03, T.band[1], q) * (1 - ss(T.band[2], T.band[2] + .03, q)));
        if (T.tip && (o > .3 || T.shape === 'square' || T.tipAll)) c = mix(c, hex(T.tip), ss(T.tipAt ?? .86, (T.tipAt ?? .86) + .07, q)); return mix(c, [0, 0, 0], o * .08);
      };
      b.feather(len, T.w, col, mat4(f * R * .16, -o * .012, 0, 0, PI - f * T.spread), { bow: -bow, curl, seg: T.fine ? 70 : T.bars ? 26 : 12, tip: .22 });
    }
    if (L.vent) for (const s of [-1, 0, 1]) b.geo(new THREE.SphereGeometry(1, 12, 9), hex(L.vent), mat4(s * .085, -.05, -.02, 0, 0, 0, new V(.085, .065, .19)));
    if (L.curl) for (const s of [-1, 1]) b.feather(.2, .035, hex(0x15181a), mat4(s * .02, .03, -.02, -.5, PI + s * .1), { curl: 1.6 });
    kit.tail = b.build(); kit.vcMat = std({ vertexColors: true }); }

  // ---- 收合的翅膀：貼著身體的水滴形殼 ----
  const wingPt = s => (u, v) => {
    const t = .84 - u * (1.02 + (L.tail.len > .5 ? .06 : 0)) * (L.wingK || 1), w = .34 * Math.pow(Math.sin(PI * Math.pow(Math.min(1, u * .97 + .03), .55)), .75);
    const ac = .43 - u * .23, ang = (ac + (v - .5) * w * 1.35) * PI, tt = Math.max(t, .02), base = Math.max(rad(tt), R * .36);
    const lift = base * (1.02 + .1 * Math.sin(PI * v)), c = Math.cos(ang);
    return new V(s * Math.sin(ang) * lift * .95, c * lift + .12 * (t - .5), t - .5);
  };
  kit.foldL = surface(22, 10, wingPt(1)); kit.foldR = surface(22, 10, wingPt(-1));
  kit.wingMat = std({ map: paint(256, 128, L.wing) });

  // 鴛鴦的橙色帆羽：收翅時立在背上
  if (L.sail) { const b = new Builder(), c0 = hex(L.sail), c1 = hex(0xfdf3df), c2 = hex(0x2a2f5a); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.feather(.33 - k * .03, .17, u => mix(mix(c0, c1, ss(.72, .8, u) * (1 - ss(.86, .9, u))), c2, ss(.9, .95, u)), mat4(s * (R * .52 + k * .006), R * .62, .08 - k * .055, -1.12 + k * .13, PI - s * .12, s * 1.35), { tip: .4, curl: -.35 }); kit.sail = b.build(); }

  // ---- 展開的翅膀：內翼(覆羽+次級) / 外翼(初級) ----
  const broad = F.broad || 1, bars = F.bars && hex(F.bars);
  const barred = (c, q) => bars ? mix(c, bars, ss(.55, .75, Math.sin(q * 24) * .5 + .5) * .75) : c;
  for (const s of [1, -1]) {
    const inn = new Builder(), out = new Builder(), sk = F.sickle, wl = sk ? .3 : .62, hl = sk ? .22 : .3, q1 = wl / .62;
    for (let k = 0; k < 7; k++) inn.feather((sk ? .24 : .44) * broad, .125, q => barred(mix(hex(F.sec), [0, 0, 0], .08), q), mat4(s * (.04 + k * .078 * q1), -.004 * k, .06, 0, PI + s * .06), { tip: .25 });
    for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) inn.feather((.27 - r * .1) * broad, .12, q => mix(hex(F.cov), [0, 0, 0], q * .18), mat4(s * (.03 + k * .08 * q1), .014 + r * .012, .1, 0, PI + s * .06), { tip: .4, seg: 5 });
    inn.geo(new THREE.CapsuleGeometry(.034, .46 * q1, 4, 8), hex(F.cov), mat4(s * .28 * q1, .012, .1, 0, 0, PI / 2));
    for (let k = 0; k < 9; k++) {
      const f = k / 8, len = sk ? .26 + f * .78 : (.44 + .3 * Math.sin(f * PI * .62)) * broad;
      const col = q => { let c = barred(hex(F.prim), q); if (F.patch && k < 7) c = mix(c, hex(F.patch), ss(.1, .16, q) * (1 - ss(.42, .5, q))); return c; };
      out.feather(len, F.finger && k > 3 ? .075 : .115, col, mat4(s * f * hl, .002 * k, .06 + f * .04, 0, PI - s * (sk ? .25 + f * .95 : f * 1.28 - .06)), { bow: s * (sk ? -.16 * f : -.08), tip: F.finger ? .2 : .32, seg: bars ? 16 : 9 });
    }
    for (let k = 0; k < 5; k++) out.feather(.2, .11, hex(F.cov), mat4(s * k / 4 * hl * .9, .016, .1, 0, PI - s * k * .22), { tip: .4, seg: 5 });
    out.geo(new THREE.CapsuleGeometry(.026, .28, 4, 8), hex(F.cov), mat4(s * .15, .01, .1, 0, 0, PI / 2));
    kit[s > 0 ? 'inL' : 'inR'] = inn.build(); kit[s > 0 ? 'outL' : 'outR'] = out.build(); kit.wl = wl - .05;
  }

  // ---- 腳 ----
  { const b = new Builder(), lr = .015 * (L.legR || 1), up = L.leg + R * .5, col = hex(L.legCol);
    const thigh = L.body(.4, .8);
    b.geo(new THREE.CylinderGeometry(lr, lr * 1.1, up, 7), col, mat4(0, up / 2, 0));
    if (L.leg > .13) b.geo(new THREE.CylinderGeometry(R * .22, lr * 1.6, R * .55, 9), thigh, mat4(0, L.leg + R * .3, 0));
    for (const a of [-.5, 0, .5, PI]) b.horn((a === PI ? .09 : .14) * (L.toe || 1), lr * .95, lr * .8, hex(L.toeCol ?? L.legCol), mat4(0, lr * .7, 0, .06, a), { pow: .45, rad: 6, seg: 4 });
    if (L.web) { const p = [new V(0, .012, 0), new V(-.075, .008, .13), new V(0, .01, .15), new V(.075, .008, .13)].map(v => b.vert(v, col)); b.i.push(p[0], p[1], p[2], p[0], p[2], p[3]); }
    kit.leg = b.build(); }

  // 真實體長 → 世界尺寸。所有鳥用同一個倍率，彼此的大小比例就等於實際比例
  const cm = L.cm || birdById[id].lengthCm, long = L.long || .82 + L.tail.len + B.len * .6 + (L.neckR ? .3 : 0);
  kit.size = cm / 100 * BIRD_SCALE; kit.scale = kit.size / long; kit.fit = true;
  cache.set(key, kit); return kit;
}

/** 世界單位 1 = 1 公尺；全部的鳥統一放大這個倍數（1 為完全實寸） */
export const BIRD_SCALE = 1.25;
/** 模型從嘴尖到尾端的實際長度（未縮放），用來讓畫面上的體長等於資料表的體長 */
function modelLength(head, crest, parts) {
  const v = new V(), pts = m => { const a = m.geometry.attributes.position, out = []; m.updateWorldMatrix(true, false); for (let i = 0; i < a.count; i++) out.push(v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).clone()); return out; };
  let tip = null; head.traverse(m => { if (m.isMesh && m !== crest) for (const p of pts(m)) if (!tip || p.z > tip.z) tip = p; }); let d = 0; for (const m of parts) for (const p of pts(m)) d = Math.max(d, Math.hypot(p.z - tip.z, p.y - tip.y)); return d;
}

export function createBird(id, variant = 'adult') {
  const kit = buildKit(id, ['female', 'juvenile', 'chick'].includes(variant) && LOOKS[id][variant] ? variant : 'male'), { L } = kit, { R, hr } = L;
  const root = new THREE.Group(), pose = new THREE.Group(), body = new THREE.Group(), neck = new THREE.Group(), head = new THREE.Group();
  const mesh = (g, m, parent, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; parent.add(o); return o; };
  const hip = L.leg + R * .86;
  root.scale.setScalar(kit.scale); root.add(pose); pose.add(body); body.position.y = hip;
  const torso = mesh(kit.body, kit.bodyMat, body); if (kit.fluff) mesh(kit.fluff, kit.vcMat, body, false);
  neck.position.set(0, .09, .27); body.add(neck);
  const neckMesh = mesh(kit.neck, kit.neckMat, neck); neck.add(head);
  mesh(kit.head, kit.headMat, head); mesh(kit.hard, kit.hardMat, head, false); const eyes = mesh(kit.eyes, kit.eyeMat, head, false), glint = mesh(kit.glint, kit.glintMat, head, false);
  const jaw = mesh(kit.billLow, kit.hardMat, head, false); jaw.position.set(...kit.billPos.slice(0, 3)); jaw.rotation.x = kit.billPos[3];
  let crest = null; if (kit.crest) { crest = mesh(kit.crest, kit.vcMat, head, false); crest.position.set(...kit.crestPos); }
  const tail = mesh(kit.tail, kit.vcMat, body); tail.position.set(0, -.03, -.4);
  const folded = [mesh(kit.foldL, kit.wingMat, body, false), mesh(kit.foldR, kit.wingMat, body, false)]; if (kit.sail) folded.push(mesh(kit.sail, kit.vcMat, body));
  const wings = [1, -1].map(s => {
    const sh = new THREE.Group(), el = new THREE.Group(); sh.position.set(s * R * .55, R * .52, .12); body.add(sh); sh.visible = false;
    mesh(s > 0 ? kit.inL : kit.inR, kit.vcMat, sh); el.position.set(s * kit.wl, 0, 0); sh.add(el); mesh(s > 0 ? kit.outL : kit.outR, kit.vcMat, el); return { sh, el, s };
  });
  const legs = [1, -1].map(s => { const g = new THREE.Group(); const m = mesh(kit.leg, kit.vcMat, g, false); g.position.set(s * R * .36, L.leg + R * .5, .02); m.position.y = -(L.leg + R * .5); pose.add(g); return g; });
  root.userData.rig = { L, R, hr, hip, pose, body, torso, neck, neckMesh, head, eyes, glint, jaw, crest, tail, folded, wings, legs, scale: kit.scale, size: kit.size, neckLen: (L.neck + hr * .72) * (L.neckK ?? 1), neckMin: L.neckK ? (L.neck + hr * .72) * .5 : 0 };
  applyPose(root.userData.rig, restPose(L));
  if (kit.fit) { root.scale.setScalar(1); root.updateMatrixWorld(true); kit.scale = kit.size / modelLength(head, crest, [tail, ...folded]); kit.fit = false; root.scale.setScalar(kit.scale); root.userData.rig.scale = kit.scale; }
  return root;
}

/** 靜止姿勢參數。動作系統只改這些數字，不直接碰骨架 */
export const restPose = L => ({
  pitch: L.pitch * PI / 180, roll: 0, y: 0, z: 0, yaw: 0, squash: 0,
  headYaw: 0, headPitch: 0, headRoll: 0, neck: 1, lean: L.lean, bill: 0, crest: 0, throat: 0,
  tailUp: 0, tailYaw: 0, tailFan: 1, wing: 0, flap: 0, fold: 0, legL: 0, legR: 0, hang: 0, sleep: 0,
});

/** 姿勢 → 骨架 */
export function applyPose(r, p) {
  const { L } = r;
  r.pose.position.set(0, p.y, p.z); r.pose.rotation.set(0, p.yaw, p.roll + p.hang * PI);
  r.body.rotation.x = -p.pitch; r.body.position.y = r.hip;
  r.body.scale.set(1 + p.squash * .6, 1 - p.squash, 1 + p.squash * .2);
  if (r.neckMesh.morphTargetInfluences) r.neckMesh.morphTargetInfluences[0] = Math.min(1, Math.max(0, (p.neck - .95) / .55));
  const n = Math.max(r.neckLen * p.neck, r.neckMin); // 縮短脖子的鳥睡覺時不再往下縮，頭才不會陷進身體
  r.neckMesh.scale.set(1 + p.throat * .1, n, 1 + p.throat * .17);
  r.neck.rotation.x = p.pitch + p.lean; r.head.position.y = n;
  r.head.rotation.set(p.headPitch - p.lean, p.headYaw, p.headRoll, 'YXZ');
  r.jaw.rotation.x = .1 + p.bill * .55;
  if (r.crest) r.crest.rotation.x = L.crest.type === 'front' ? -p.crest * .25 : p.crest * .7;
  r.tail.rotation.set(p.tailUp + p.pitch * (L.leg < .13 || L.pitch > 40 ? .12 : .3), p.tailYaw, 0); r.tail.scale.x = p.tailFan;
  const open = p.wing > .12; r.folded.forEach(f => f.visible = !open);
  for (const w of r.wings) {
    w.sh.visible = open; if (!open) continue;
    const k = Math.min(1, p.wing), a = p.flap;
    w.sh.scale.setScalar(.55 + .45 * k);
    w.sh.rotation.set(p.pitch * .75, w.s * (1 - k) * 1.1, w.s * (a * .95 + .08), 'YXZ');
    w.el.rotation.set(0, w.s * (1 - k) * 1.2 + w.s * p.fold * .7, w.s * (a * .45 - .08 + p.fold * -.2));
  }
  r.eyes.scale.y = 1 - .88 * p.sleep; r.glint.visible = p.sleep < .5; r.pose.scale.setScalar(1 + p.sleep * .05);
  r.legs[0].rotation.x = p.legL; r.legs[1].rotation.x = p.legR;
}
