/**
 * 樹與林下的共用零件：主枝、細枝、樹梢、針葉樹、落葉貼圖、蕨類、薄霧。
 * 都市、淺山、淺山溪流、高山四個場景都用這一組，場景檔只決定「長在哪」。
 */
import * as THREE from 'three';
import { smooth } from '../core/util.js';
import { WIN } from '../core/window.js';
import { canvasTex, softTex, Wood, instanced } from './flora.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

export function treeKit(group, R, perches, eye = v3(0, 1.62, 0)) {
  const stems = [], K = { stems,
    add(g, m, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; group.add(o); return o; },
    /** 主枝：放樣，並沿線登錄 o.n 個停棲點 */
    limb(W, pts, r0, r1, o = {}) { const c = W.tube(pts.map(p => v3(...p)), r0, r1, o.seg || 22, o.rad || 9), n = o.n || 0; for (let k = 0; k <= 1; k += .03) stems.push([c.getPointAt(k), r0 + (r1 - r0) * Math.pow(k, .85)]);
      for (let i = 0; i < n; i++) { const k = (o.from ?? .4) + ((o.to ?? .97) - (o.from ?? .4)) * (n > 1 ? i / (n - 1) : 0), r = r0 + (r1 - r0) * Math.pow(k, .85); perches.push({ pos: c.getPointAt(k).add(v3(0, r * .92, 0)), dir: c.getTangentAt(k), kind: o.kind || 'branch', group: o.group, r }); } return c; },
    trunk(W, pts, r0, r1, o = {}) { const c = W.tube(pts.map(p => v3(...p)), r0, r1, 20, 16, o.flare ?? .6); for (let k = 0; k <= 1; k += .025) stems.push([c.getPointAt(k), r0 + (r1 - r0) * Math.pow(k, .85)]); return c; },
    /** 細枝與末端葉叢 */
    twigs(W, F, c, n, len, size, from = .35, droop = 0) { for (let i = 0; i < n; i++) { const k = from + (1 - from) * R(), P = c.getPointAt(k), a = R() * 6.283, d = v3(Math.cos(a), -.4 + R() - droop, -.3 - R() * .8).normalize(), L = len * (.6 + R() * .7), E = P.clone().addScaledVector(d, L); W.tube([P, P.clone().lerp(E, .5).add(v3(0, .04, 0)), E], .013, .004, 4, 4); for (let q = 0; q < 3; q++) F.add(P.clone().lerp(E, .55 + q * .24).add(v3((R() - .5) * .14, (R() - .5) * .14, (R() - .5) * .14)), P.clone().add(v3(0, -.4, 0)), size * (.8 + R() * .5), .85 + R() * .25); } },
    /** 凸出樹冠的細枝，頂端可停 */
    spire(W, a, b, g, kind = 'top') { a = v3(...a); b = v3(...b); W.tube([a, a.clone().lerp(b, .5).add(v3(.06, 0, 0)), b], .03, .011, 8, 6); perches.push({ pos: b.clone().add(v3(0, .01, 0)), dir: v3(1, 0, .2).normalize(), kind, group: g, r: .012 }); },
    sill() { for (let i = 0; i < 5; i++) perches.push({ pos: v3(-.6 + i * .32, WIN.bottom, -.17), dir: v3(1, 0, 0), kind: 'sill', group: 'sill', r: 0 }); },
    /** 被樹幹擋住的停棲點不用，並清掉鳥前方的葉子 */
    finish(leaves, rad = .09) { group.updateMatrixWorld(true); const ray = new THREE.Raycaster(), stone = group.children.filter(o => o.isInstancedMesh && o.material.userData.stone); for (const p of perches) if (!p.dir) { ray.set(v3(p.pos.x, p.pos.y + 1.2, p.pos.z), v3(0, -1, 0)); const h = ray.intersectObjects(stone, false)[0]; if (h) p.pos.y = h.point.y; } // 石頭上的點貼齊石面
      const ab = v3(), ap = v3(), ok = perches.filter(p => [.12, .32].every(up => { ab.copy(p.pos).sub(eye); ab.y += up; const L2 = ab.lengthSq(); return !stems.some(([q, r]) => { ap.copy(q).sub(eye); const k = ap.dot(ab) / L2; return k > 0 && k < .95 && ap.addScaledVector(ab, -k).length() < r * k + .05; }); })); perches.length = 0; perches.push(...ok); const pts = perches.map(p => p.pos.clone().add(v3(0, .12, 0))); for (const f of leaves) f.clear(pts, v3(0, 1.55, 1.4), rad); },
  }; return K;
}

/** 可攀爬的樹幹：給啄木鳥、茶腹鳾用。c 為中心線、R0→R1 半徑、hole 為樹洞 */
export const climbable = (c, r0, r1, hole = { h: .57, a: .28 }) => ({ hole, at(h, a) { const P = c.getPointAt(h), n = v3(Math.sin(a), 0, Math.cos(a)); return { pos: P.clone().addScaledVector(n, (r0 + (r1 - r0) * Math.pow(h, .85)) * 1.03), n }; } });
/** 樹洞 */
export function treeHole(group, trunk) { const h = trunk.at(trunk.hole.h, trunk.hole.a), m = new THREE.Mesh(new THREE.CircleGeometry(.095, 24), new THREE.MeshBasicMaterial({ color: 0x120c08 })); m.position.copy(h.pos).addScaledVector(h.n, .02); m.lookAt(m.position.clone().add(h.n)); m.scale.y = 1.2; const r = new THREE.Mesh(new THREE.TorusGeometry(.105, .022, 8, 26), new THREE.MeshStandardMaterial({ color: 0x8a6b4c, roughness: 1 })); r.position.copy(m.position); r.quaternion.copy(m.quaternion); r.scale.y = 1.2; group.add(m, r); }

/** 針葉樹：一層層下垂的橫枝。each(枝條曲線, 高度比) 可用來登錄停棲點 */
export function conifer(R, W, F, base, h, { r = 1.3, levels = 9, per = 7, size = .42, from = .12, trunk = .12, cards = 5, each } = {}) {
  W.tube([base.clone(), base.clone().add(v3(.03, h * .5, 0)), base.clone().add(v3(0, h, 0))], trunk, .012, 10, 8, .3);
  for (let l = 0; l < levels; l++) { const k = l / (levels - 1), y = h * (from + (1 - from) * Math.pow(k, .92)) - .05, L = r * Math.pow(1 - k, .8) + .07, n = Math.max(4, Math.round(per * (1 - k * .4))), a0 = R() * 6.28;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (R() - .5) * .35, q = L * (.85 + R() * .3), P = base.clone().add(v3(0, y, 0)), M = P.clone().add(v3(Math.cos(a) * q * .55, q * .06, Math.sin(a) * q * .55)), E = P.clone().add(v3(Math.cos(a) * q, -q * .16, Math.sin(a) * q)); const c = W.tube([P, M, E], .02 * (1 - k * .5), .005, 5, 4); each?.(c, k, a);
      for (let s = 0; s < cards; s++) { const t = .25 + .8 * s / (cards - 1), p = c.getPointAt(Math.min(1, t)); F.add(p.add(v3((R() - .5) * .12, -.02 + (R() - .5) * .06, (R() - .5) * .12)), P.clone().add(v3(0, -.3, 0)), size * (.75 + R() * .4) * (.6 + .4 * (1 - k)), .72 + .4 * t * (.7 + .3 * R())); } } }
  F.add(base.clone().add(v3(0, h, 0)), base.clone(), size * .5, 1);
}
/** 針葉貼圖：許多小枝，每枝兩側排滿細針 */
export const needleTex = (R, cols = ['#3f6a4a', '#2f5640', '#52805a']) => canvasTex(512, 512, x => { for (let b = 0; b < 46; b++) { const a = R() * 6.28, r = Math.sqrt(R()) * 150, L = 90 + R() * 60; x.save(); x.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); x.rotate(a - 1.57 + (R() - .5) * 1.5); x.strokeStyle = '#54463a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -L * .4); x.lineTo(0, L * .5); x.stroke(); const c = cols[Math.floor(R() * cols.length)]; for (let i = 0; i < 26; i++) { const q = i / 26, y = L * (q * .95 - .42), l = 19 * (1 - q * .55); x.strokeStyle = R() < .25 ? cols[Math.floor(R() * cols.length)] : c; x.lineWidth = 3.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, y); x.lineTo(s * l, y + 9 + R() * 4); x.stroke(); } } x.restore(); } });

const drawLeaves = (R, x, n, cols, s0, s1) => { for (let i = 0; i < n; i++) { const s = s0 + R() * (s1 - s0); x.save(); x.translate(R() * 1024, R() * 1024); x.rotate(R() * 6.28); x.fillStyle = 'rgba(14,9,5,.4)'; x.beginPath(); x.ellipse(2, 3, s, s * .42, 0, 0, 7); x.fill(); x.fillStyle = cols[Math.floor(R() * cols.length)]; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * .62, s, 0); x.quadraticCurveTo(0, s * .62, -s, 0); x.fill(); x.strokeStyle = 'rgba(30,18,8,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore(); } };
export const litterTex = (R, base = '#4a3826', cols = ['#8a6238', '#a07a48', '#6d4c2c', '#b08a52', '#7a5a38', '#94582f', '#7c7440']) => canvasTex(1024, 1024, x => { x.fillStyle = base; x.fillRect(0, 0, 1024, 1024); drawLeaves(R, x, 5000, cols, 9, 25); }, true);
export const trailTex = (R, base = '#7a6448') => canvasTex(1024, 1024, x => { x.fillStyle = base; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${R() < .5 ? '50,38,24' : '180,154,118'},${.08 + R() * .2})`; const r = 1 + R() * 3; x.fillRect(R() * 1024, R() * 1024, r, r); } drawLeaves(R, x, 420, ['#8a6238', '#a07a48', '#6d4c2c'], 8, 18); for (let i = 0; i < 300; i++) { const t = 100 + R() * 70; x.fillStyle = `rgb(${t},${t * .94},${t * .84})`; x.beginPath(); x.ellipse(R() * 1024, R() * 1024, 3 + R() * 8, 2 + R() * 5, R() * 3, 0, 7); x.fill(); } }, true);
export const grassTex = (R, base = '#6f8c42', dark = '58,86,34', light = '136,162,80') => canvasTex(512, 512, x => { x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const X = R() * 512, Y = R() * 512; x.strokeStyle = `rgba(${R() < .5 ? dark : light},${.25 + R() * .4})`; x.lineWidth = .7 + R(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (R() - .5) * 6, Y - 4 - R() * 9); x.stroke(); } }, true);

/** 羽狀複葉（蕨類、樹蕨）：n 片、長 L、拱起 arch */
export function fronds(R, n, L, arch, wid, cols = ['#5f8a38', '#6f9a42', '#507830']) {
  const t = canvasTex(128, 512, x => { x.strokeStyle = '#5b6a34'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 512); x.lineTo(64, 10); x.stroke(); for (let y = 500; y > 8; y -= 13) { const w = 62 * Math.sin(Math.pow((512 - y) / 512, .55) * 3.14) + 2; for (const s of [-1, 1]) { x.fillStyle = cols[Math.floor(R() * cols.length)]; x.beginPath(); x.moveTo(64, y + 5); x.quadraticCurveTo(64 + s * w * .6, y - 9, 64 + s * w, y - 12); x.quadraticCurveTo(64 + s * w * .5, y + 7, 64, y + 7); x.fill(); } } });
  const p = [], uv = [], nn = [], ix = []; for (let k = 0; k < n; k++) { const a = k / n * 6.28 + R() * .4, l = L * (.85 + R() * .3), b = p.length / 3; for (let s = 0; s <= 8; s++) { const q = s / 8, r = l * q * (1 - .12 * q), y = l * (Math.sin(q * 2.5) * arch - q * q * arch * .5); for (const e of [-1, 1]) { p.push(Math.cos(a) * r - Math.sin(a) * wid * e, y, Math.sin(a) * r + Math.cos(a) * wid * e); uv.push(e * .5 + .5, q); nn.push(0, 1, .3); } if (s) { const i = b + s * 2; ix.push(i - 2, i - 1, i, i, i - 1, i + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); return { geo: g, mat: new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide }) };
}
/** 薄霧帶：spots = [[x,y,z,寬,高]]；回傳 update(T, time, 濃度) */
export function mistBand(group, R, spots) {
  const t = softTex(256, 128, x => { for (let i = 0; i < 26; i++) { const X = 50 + R() * 156, Y = 46 + R() * 36, r = 20 + R() * 26, l = x.createRadialGradient(X, Y, 0, X, Y, r); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 256, 128); } });
  const L = spots.map(([x, y, z, w, h]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, fog: false })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.renderOrder = 2; m.userData = { x, s: R() * 9 }; group.add(m); return m; });
  return (T, time, k, sway = 1.2) => { for (const m of L) { m.visible = k > .02; m.material.opacity = k * smooth(3, 8, -m.position.z); m.material.color.copy(T.fog).lerp(T.hor, .4); m.position.x = m.userData.x + Math.sin(time * .06 + m.userData.s) * sway; } };
}
/** 路徑距離（有快取） */
export function pathField(pts, n = 220) { const c = new THREE.CatmullRomCurve3(pts.map(p => v3(p[0], 0, p[1]))), S = c.getSpacedPoints(n), M = new Map(); return { curve: c, d(x, z) { const k = Math.round(x * 20) * 10007 + Math.round(z * 20); let v = M.get(k); if (v === undefined) { v = 1e9; for (const p of S) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < v) v = q; } v = Math.sqrt(v); if (M.size < 90000) M.set(k, v); } return v; } }; }
export { instanced };
/** 遠方山稜：spike > 0 時稜線上長滿針葉樹尖 */
export function ridge(group, z, h, col, seed, { base = -4, spike = 0, amp = .3, wide = 70, y0 = -1 } = {}) { const n = spike ? 420 : 140, p = [], ix = [], nn = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = u * 4 + seed, y = y0 + h * (.45 + amp * Math.sin(a) + amp * .6 * Math.sin(a * 2.3 + 1) + .06 * Math.sin(a * 7)) + (spike ? (i % 2) * spike * (.5 + .5 * Math.abs(Math.sin(i * 12.9))) : Math.sin(i * 2.3) * .16 + Math.sin(i * 5.1) * .12); p.push(u * wide, base, z, u * wide, y, z); nn.push(0, .7, .7, 0, .7, .7); if (i) { const q = i * 2; ix.push(q - 2, q, q - 1, q - 1, q, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); group.add(o); return o; }
