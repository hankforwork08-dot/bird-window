/** 窗：牆、木窗框、向外推開的兩扇窗、窗台與小物、窗簾。與場景無關，所有場景共用 */
import * as THREE from 'three';
import { seeded } from './util.js';
import { createShade } from './shade.js';
export const WIN = { w: 3.3, bottom: .6, top: 2.72, bar: 2.32 };

export function createWindow(low) {
  const g = new THREE.Group(), R = seeded(5), h = WIN.top - WIN.bottom, cy = (WIN.top + WIN.bottom) / 2;
  const canvas = (w, hh, f) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // 木紋
  const grain = canvas(512, 128, x => {
    x.fillStyle = '#80664f'; x.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 170; i++) { const y = R() * 128, a = R() * 6; x.strokeStyle = `rgba(${R() < .6 ? '52,38,26' : '190,164,132'},${.06 + R() * .16})`; x.lineWidth = .5 + R() * 1.8; x.beginPath(); for (let k = 0; k <= 512; k += 32) x.lineTo(k, y + Math.sin(k * .012 + a) * 4); x.stroke(); }
  }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const wood = new THREE.MeshStandardMaterial({ map: grain, roughness: .62 });
  const box = (w, hh, d, x, y, z, p = g, m = wood) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.receiveShadow = true; p.add(b);
    if (hh > w) { const uv = b.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * .3); } return b; };

  // 牆：以貼圖模擬窗光在牆面的漸層。牆做得比看得到的範圍大很多，任何螢幕比例都不會看到牆的盡頭
  const wt = canvas(512, 512, x => {
    x.fillStyle = '#b9ada0'; x.fillRect(0, 0, 512, 512); const gr = x.createRadialGradient(256, 256, 60, 256, 256, 330);
    gr.addColorStop(0, 'rgba(255,248,232,.55)'); gr.addColorStop(.5, 'rgba(120,108,98,.25)'); gr.addColorStop(1, 'rgba(24,20,20,.8)'); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${R() < .5 ? '255,250,240' : '50,40,34'},.035)`; x.fillRect(R() * 512, R() * 512, 2, 2); } });
  const sh = new THREE.Shape([[-20, -9], [20, -9], [20, 16], [-20, 16]].map(p => new THREE.Vector2(...p))), ho = new THREE.Path();
  const W2 = WIN.w / 2; ho.moveTo(-W2, WIN.bottom); ho.lineTo(-W2, WIN.top); ho.lineTo(W2, WIN.top); ho.lineTo(W2, WIN.bottom); sh.holes.push(ho);
  const wg = new THREE.ShapeGeometry(sh), uv = wg.attributes.uv, ps = wg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + 6) / 12, (ps.getY(i) - cy) / 8 + .5);
  // 各場景的地面會延伸到牆的這一側；牆一律蓋過先畫好的場景（depthFunc），牆角才不會冒出草地
  const wallMat = new THREE.MeshBasicMaterial({ map: wt, fog: false, depthFunc: THREE.AlwaysDepth }); const wall = new THREE.Mesh(wg, wallMat); wall.position.z = .1; wall.renderOrder = 1; g.add(wall);

  // 窗框
  const f = .09; for (const s of [-1, 1]) { box(f, h, .24, s * (W2 - f / 2), cy, .02); box(.11, h + .24, .05, s * (W2 + .045), cy, .125); }
  box(WIN.w, f, .24, 0, WIN.top - f / 2, .02); box(WIN.w + .42, .13, .06, 0, WIN.top + .06, .13); box(WIN.w - .18, .055, .12, 0, WIN.bar, 0);
  for (const x of [-.55, .55]) box(.035, WIN.top - WIN.bar - .06, .06, x, (WIN.top + WIN.bar) / 2 - .02, 0);
  // 窗台（鳥會停在外側）
  box(WIN.w + .34, .07, .62, 0, WIN.bottom - .035, .02); box(WIN.w + .2, .12, .04, 0, WIN.bottom - .13, .2);

  // 推開的窗扇
  const glass = new THREE.MeshBasicMaterial({ transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, map: canvas(128, 128, x => { const l = x.createLinearGradient(0, 0, 128, 128); l.addColorStop(.0, '#dfeef5'); l.addColorStop(.4, '#dfeef5'); l.addColorStop(.42, '#fff'); l.addColorStop(.55, '#fff'); l.addColorStop(.57, '#d2e4ee'); x.fillStyle = l; x.fillRect(0, 0, 128, 128); }) });
  const sw = .82, shh = WIN.bar - WIN.bottom - .06;
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * (W2 - .1), WIN.bottom + .03 + shh / 2, -.1); p.rotation.y = -s * 1.92 + (s > 0 ? 0 : Math.PI); g.add(p);
    const X = -sw / 2 * (s > 0 ? 1 : -1) * (s > 0 ? 1 : -1); const q = new THREE.Group(); q.position.x = s > 0 ? -sw / 2 : -sw / 2; p.add(q);
    for (const e of [-1, 1]) { box(.055, shh, .045, e * (sw / 2 - .027), 0, 0, q); box(sw, .06, .045, 0, e * (shh / 2 - .03), 0, q); }
    box(sw, .03, .035, 0, 0, 0, q); const gl = new THREE.Mesh(new THREE.PlaneGeometry(sw - .1, shh - .1), glass); q.add(gl);
  }
  // 窗台小物：黃金葛、茶杯、筆記本
  const pot = new THREE.Group(); pot.position.set(1.2, WIN.bottom, .16); g.add(pot);
  const clay = new THREE.MeshStandardMaterial({ color: 0xb4603f, roughness: .9 });
  const pm = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.075, 0], [.1, .14], [.115, .14], [.115, .175], [.095, .175], [.09, .15], [0, .15]].map(a => new THREE.Vector2(...a)), 28), clay); pot.add(pm);
  const lp = new THREE.Shape(); lp.moveTo(0, 0); lp.bezierCurveTo(.05, .0, .055, .06, 0, .115); lp.bezierCurveTo(-.055, .06, -.05, 0, 0, 0);
  const lg = new THREE.ShapeGeometry(lp, 8), lm = [0x5d9440, 0x78ab4c, 0x477d38].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .45, side: THREE.DoubleSide }));
  const st = new THREE.MeshStandardMaterial({ color: 0x5c8a3c });
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.28, r = .04 + R() * .13, y = .2 + R() * .2 - r * .5, m = new THREE.Mesh(lg, lm[i % 3]); m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.rotation.set(-.6 - R() * .7, -a + 1.57 + R(), R() - .5, 'YXZ'); m.scale.setScalar(.8 + R() * .5); pot.add(m);
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .15, 0), new THREE.Vector3(Math.cos(a) * r * .3, y * .9, Math.sin(a) * r * .3), m.position.clone()); pot.add(new THREE.Mesh(new THREE.TubeGeometry(c, 6, .003, 4), st));
  }
  const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.035, 0], [.05, .03], [.053, .09], [.049, .09], [.045, .03], [0, .02]].map(a => new THREE.Vector2(...a)), 28), new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: .35 })); cup.position.set(-1.12, WIN.bottom, .2); g.add(cup);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 8, 18), cup.material); hd.position.set(-1.17, WIN.bottom + .048, .2); g.add(hd);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(.046, 20), new THREE.MeshStandardMaterial({ color: 0x8a5a2a, roughness: .1 })); tea.rotation.x = -Math.PI / 2; tea.position.set(-1.12, WIN.bottom + .076, .2); g.add(tea);
  const bk = new THREE.Group(); bk.position.set(-.82, WIN.bottom, .2); bk.rotation.y = .3; g.add(bk); box(.2, .022, .15, 0, .011, 0, bk, new THREE.MeshStandardMaterial({ color: 0x35564a, roughness: .8 })); box(.194, .014, .145, .002, .02, 0, bk, new THREE.MeshStandardMaterial({ color: 0xefe6d2 })); box(.2, .004, .15, 0, .029, 0, bk, new THREE.MeshStandardMaterial({ color: 0x35564a, roughness: .8 }));
  // 薄窗簾
  const cm = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: .9 });
  const curtains = [-1, 1].map(s => {
    const c = new THREE.PlaneGeometry(.7, 3.6, 48, 10), p = c.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 46 + Math.sin(y) * .6) * .035); p.setX(i, x * (.82 + .16 * Math.cos(y * 1.1))); }
    c.computeVertexNormals(); const m = new THREE.Mesh(c, cm); m.position.set(s * (W2 + .24), 1.35, .27); g.add(m); return m;
  });
  const lamp = new THREE.PointLight(0xffc283, 0, 5, 1.6); lamp.position.set(.6, 2.2, 1.5); g.add(lamp);
  g.traverse(o => { if (o !== wall) o.renderOrder = 2; }); // 窗框、窗簾與窗台小物畫在牆之後
  const shade = createShade(low), lit = new Set(); g.traverse(o => { if (o.material?.isMeshStandardMaterial && o.material !== cm) lit.add(o.material); }); lit.forEach(shade.apply); // 樹影落在窗簾以外的東西上
  return { group: g, update(T, time, trees) { shade.update(T, time, trees); wallMat.color.copy(T.wall).multiplyScalar(1.15); lamp.intensity = T.lamp * 1.1; wood.color.setRGB(1 - T.lamp * .42, 1 - T.lamp * .2, 1 - T.lamp * .05); curtains.forEach((c, i) => c.rotation.y = Math.sin(time * .5 + i * 2) * .02); } };
}
