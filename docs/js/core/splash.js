/** 水花與漣漪：固定數量的漣漪圈與水滴重複使用，不會越積越多 */
import * as THREE from 'three';
const LIFE = 1.7, M = new THREE.Matrix4(); // 一圈漣漪從出現到散掉的秒數
export class Splash {
  /** n 要大於同時存在的漣漪數：夜裡一群琵鷺邊走邊掃水，會同時有七十幾圈。所有漣漪合成一次繪製，數量多也不拖慢手機 */
  constructor(n = 96) {
    this.group = new THREE.Group(); this.k = 0; const g = new THREE.RingGeometry(.8, 1, 36); g.rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), t: LIFE, s: 1, o: 0 }));
    this.fade = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('fade', this.fade);
    const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }); // 每一圈各自的透明度
    rm.onBeforeCompile = s => { s.vertexShader = 'attribute float fade; varying float vFade;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;'); s.fragmentShader = 'varying float vFade;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;'); };
    const m = this.ringMesh = new THREE.InstancedMesh(g, rm, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; this.group.add(m);
    const d = new THREE.SphereGeometry(.016, 6, 5), dm = new THREE.MeshBasicMaterial({ color: 0xe8f4f6, transparent: true, opacity: .85 }); this.drops = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(d, dm); m.visible = false; this.group.add(m); return { m, t: 9, v: new THREE.Vector3() }; });
  }
  /** 用已經散掉的那一圈；萬一全都還在，就用最淡、最接近散掉的，不搶剛出現的 */
  ring(p, y, s = .3, o = .4) { const r = this.rings.reduce((a, b) => b.t > a.t ? b : a); r.t = 0; r.s = s; r.o = o; r.p.set(p.x, y + .012, p.z); }
  burst(p, y, s = 1) { this.ring(p, y, .4 * s, .7); this.ring(p, y, .22 * s, .8); for (let i = 0; i < 12; i++) { const d = this.drops[this.k++ % this.drops.length], a = Math.random() * 6.28, r = .3 + Math.random() * .5; d.t = 0; d.y = y; d.m.position.set(p.x, y + .02, p.z); d.m.scale.setScalar(.6 + Math.random()); d.v.set(Math.cos(a) * r * s, (1 + Math.random() * 1.1) * Math.sqrt(s), Math.sin(a) * r * s); d.m.visible = true; } }
  /** 扒開的落葉 */
  litter(p) { this.lv ||= Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.035, 5), new THREE.MeshLambertMaterial({ color: [0x7a5530, 0x94693a, 0x5a3f26][i % 3], side: THREE.DoubleSide })); m.scale.set(1.5, .7, 1); m.visible = false; this.group.add(m); return { m, v: new THREE.Vector3(), t: 9 }; }); for (let i = 0; i < 3; i++) { const l = this.lv[this.li = ((this.li || 0) + 1) % 14]; l.t = 0; l.y = p.y; l.m.visible = true; l.m.position.copy(p); l.v.set((Math.random() - .5) * .9, .5 + Math.random() * .5, (Math.random() - .5) * .9); } }
  /** 洗沙浴揚起的沙塵與沙粒 */
  dust(p, size) {
    if (!this.dv) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), l = x.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
      this.dv = Array.from({ length: 26 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xdcc59a, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 3; this.group.add(m); return { m, t: 9, v: new THREE.Vector3() }; }); const g = new THREE.SphereGeometry(.0035, 5, 4), gm = new THREE.MeshLambertMaterial({ color: 0xd9bf90 }); this.gv = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(g, gm); m.visible = false; this.group.add(m); return { m, y: 0, v: new THREE.Vector3() }; }); }
    for (let i = 0; i < 2; i++) { const d = this.dv[this.di = ((this.di || 0) + 1) % this.dv.length], a = Math.random() * 6.28; d.t = 0; d.s = size * (.45 + Math.random() * .4); d.m.position.set(p.x + Math.cos(a) * size * .35, p.y + size * .12, p.z + Math.sin(a) * size * .35); d.v.set(Math.cos(a) * .12, .08 + Math.random() * .1, Math.sin(a) * .12); d.m.visible = true; }
    for (let i = 0; i < 4; i++) { const d = this.gv[this.gi = ((this.gi || 0) + 1) % this.gv.length], a = Math.random() * 6.28, r = .25 + Math.random() * .35; d.y = p.y - .01; d.m.position.set(p.x + Math.cos(a) * size * .3, p.y + .02, p.z + Math.sin(a) * size * .3); d.v.set(Math.cos(a) * r, .5 + Math.random() * .6, Math.sin(a) * r); d.m.visible = true; }
  }
  /** 小鳥洗澡潑起的細水珠：大小與高度跟著鳥的體型走，up 為從身上甩出來的高度 */
  spray(p, y, size, n = 3, up = 0) {
    if (!this.sv) { const g = new THREE.SphereGeometry(.0042, 6, 5), m = new THREE.MeshBasicMaterial({ color: 0xeaf5f8, transparent: true, opacity: .8 }); this.sv = Array.from({ length: 48 }, () => { const o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 3; this.group.add(o); return { m: o, y: 0, v: new THREE.Vector3() }; }); }
    for (let i = 0; i < n; i++) { const d = this.sv[this.si = ((this.si || 0) + 1) % this.sv.length], a = Math.random() * 6.28, r = .12 + Math.random() * .3; d.y = up ? p.y - .02 : y; d.m.position.set(p.x + Math.cos(a) * size * .3, (up ? p.y + up : y) + .006, p.z + Math.sin(a) * size * .3); d.m.scale.setScalar(.6 + Math.random() * .8); d.v.set(Math.cos(a) * r, (up ? .25 : .55) + Math.random() * .55, Math.sin(a) * r); d.m.visible = true; }
  }
  update(dt, light = 1) {
    for (const d of this.dv || []) if (d.m.visible) { d.t += dt; const k = d.t / 1.3; if (k >= 1) { d.m.visible = false; continue; } d.m.position.addScaledVector(d.v, dt * (1 - k)); d.m.scale.setScalar(d.s * (.5 + k * 1.3)); d.m.material.opacity = .34 * (1 - k) * Math.min(1, k * 8); d.m.material.color.setRGB(.78, .62, .4).multiplyScalar(.35 + .65 * light); }
    for (const d of this.gv || []) if (d.m.visible) { d.v.y -= 6 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < d.y) d.m.visible = false; }
    for (const d of this.sv || []) if (d.m.visible) { d.v.y -= 5 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < d.y) d.m.visible = false; }
    for (const l of this.lv || []) if (l.m.visible) { l.t += dt; if (l.m.position.y > l.y || l.v.y > 0) { l.v.y -= 2.6 * dt; l.m.position.addScaledVector(l.v, dt); l.m.rotation.set(l.t * 5, l.t * 4, l.t * 3); } else l.m.rotation.set(-1.5, 0, l.t * .01); if (l.t > 4) l.m.visible = false; }
    let n = 0; for (const r of this.rings) if (r.t < LIFE) { r.t += dt; const k = r.t / LIFE; if (k >= 1) continue; const z = r.s * (.2 + k * 1.5); this.ringMesh.setMatrixAt(n, M.makeScale(z, z, z).setPosition(r.p)); this.fade.setX(n++, r.o * (1 - k) * light); }
    this.ringMesh.count = n; if (n) this.ringMesh.instanceMatrix.needsUpdate = this.fade.needsUpdate = true;
    for (const d of this.drops) if (d.m.visible) { d.t += dt; d.v.y -= 6.5 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < d.y) d.m.visible = false; }
  }
}
