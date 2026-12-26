/** 一隻鳥：飛行、停棲、步行、游泳與動作播放。不含任何鳥種名稱判斷以外的規則 */
import * as THREE from 'three';
import { createBird, restPose, applyPose } from '../birds/model.js';
import { birdById } from '../birds/registry.js';
import { LOOKS } from '../birds/looks.js';
import { ACTIONS } from './behaviors.js';
import { hushed } from './voice.js';
import { rand, clamp, smooth, weighted, pick } from './util.js';
const V = THREE.Vector3, PI = Math.PI, UP = new V(0, 1, 0), a1 = new V(), a2 = new V();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

let propGeo, fishGeo; const makeProp = kind => {
  if (kind === 'fish' || kind === 'catch') { if (!fishGeo) { fishGeo = new THREE.SphereGeometry(1, 14, 9); const p = fishGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), tail = x < -.55 ? 1 + (-.55 - x) * 3.2 : 1; p.setXYZ(i, x * .085, p.getY(i) * .024 * tail, p.getZ(i) * .015); } fishGeo.computeVertexNormals(); } return new THREE.Mesh(fishGeo, new THREE.MeshStandardMaterial({ color: 0xb9c6c8, roughness: .3, metalness: .2 })); }
  if (kind === 'worm') { propGeo ||= new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-.09, -.05, 0), new V(-.03, .01, .01), new V(.04, -.01, 0), new V(.1, -.09, .01)]), 14, .013, 6); return new THREE.Mesh(propGeo, new THREE.MeshStandardMaterial({ color: 0xc07a72, roughness: .4 })); }
  if (kind === 'crab') { const c = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xa8542e, roughness: .6 }), b = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 7), m); b.scale.set(1.3, .55, 1); c.add(b); for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.005, .008, .09, 4), m), s = i % 2 ? 1 : -1; l.position.set(s * .07, -.02, ((i >> 1) - 1) * .03); l.rotation.z = s * .9; c.add(l); } return c; }
  if (kind === 'stone') return new THREE.Mesh(new THREE.DodecahedronGeometry(.1, 1), new THREE.MeshStandardMaterial({ color: 0x7d766a, roughness: .9 }));
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x6d6259, roughness: 1 }), b = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 9), m); b.scale.set(.75, .75, 1.4); const t = new THREE.Mesh(new THREE.CylinderGeometry(.006, .012, .22, 5), m); t.rotation.x = 1.4; t.position.z = -.22; const h = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), m); h.position.set(0, .01, .13); g.add(b, t, h); return g;
};

/** 這一點底下是不是真的水面（公園是平地，要用湖的範圍判斷） */
export const overWater = (place, x, z) => { const w = place.water; return !!w && (w.over ? w.over(x, z) : place.heightAt(x, z) <= w.y); };
export class Bird {
  constructor(id, rule, scene, sex) {
    this.id = id; this.info = birdById[id]; this.rule = rule; this.place = scene; this.small = this.info.lengthCm <= 18;
    this.sex = sex || (this.info.variants.includes('female') ? (rand() < (rule?.males ?? .5) ? 'male' : 'female') : LOOKS[id].juvenile && rand() < .3 ? 'juvenile' : 'adult');
    this.obj = createBird(id, this.sex); this.rig = this.obj.userData.rig; this.size = this.rig.size; this.L = this.rig.L;
    this.cling = this.rig.scale * .56; this.p = restPose(this.L); this.pos = this.obj.position; this.yaw = 0; this.side = pick([-1, 1]);
    this.lookYaw = this.lookPitch = this.lookRoll = 0; this.action = null; this.wait = rand(.2, 1); this.age = 0; this.seed = rand(10); this.gone = this.flying = this.onGround = this.asleep = false; this.props = {}; this.moveIn = rand(...(rule.move || [99, 99])); this.sink = 0; this.isLand = k => scene.landKinds.includes(k);
  }
  center(out) { return out.copy(this.pos).add(a1.set(0, this.L.trunk ? 0 : this.rig.hip * this.rig.scale * (this.p.hang > .5 ? -1 : 1.1), 0)); }
  get here() { return this.flying && this.flight ? this.flight.to : this.pos; }

  /* ---------- 移動 ---------- */
  apply() { applyPose(this.rig, this.p); this.obj.rotation.set(0, this.yaw, 0); }
  release() { if (this.perch) { this.perch.bird = null; this.perch = null; } }
  /** 飛到某處；dest = perch 或 {pos, kind} */
  fly(dest, done, o = {}) {
    if (rand() < (this.rule.flightCall || 0)) this.sys?.voice?.call(this);
    if (this.props.stone) this.props.stone.visible = false; if (this.props.crab) this.props.crab.visible = false; this.release(); if (dest.group || dest.kind === 'trunk') { dest.bird = this; this.perch = dest; }
    this.dest = dest; const A = this.pos.clone(), B = dest.pos.clone(); if (dest.r !== undefined) B.y -= .01;
    const D = A.distanceTo(B), M = a1.copy(A).lerp(B, .5).clone(); M.y += o.arc ?? clamp(D * .16, .15, 1.4); const c1 = A.clone().lerp(M, .75), c2 = B.clone().lerp(M, .55); c1.y += .25; c2.y += dest.kind === 'gone' ? 0 : .3;
    if (dest.kind === 'sill') c2.set(B.x, B.y + .5, -2.2);
    const v = o.speed || clamp(3.1 + D * .28, 2.2, 7.5) * (this.small ? 1.05 : .95); const c = o.path ? new THREE.CatmullRomCurve3([A, ...o.path, B]) : new THREE.CubicBezierCurve3(A, c1, c2, B); this.flight = { c, flash: o.flash, t: 0, d: Math.max(.32, o.path ? c.getLength() : c1.distanceTo(A) + c2.distanceTo(c1) + B.distanceTo(c2)) / v, to: B, done, land: dest.kind !== 'gone', flare: dest.kind !== 'gone' && !o.dash };
    this.flying = true; this.action = null; this.hop = null; /* 小跳到一半就起飛：不清掉的話，落地後會被拉回原來的高處 */ this.walkTo = null; this.asleep = false; this.prop('worm', false); if (!o.dash) this.prop('fish', !!o.fish); this.swimming = false; this.sink = 0; this.trunkMode = false; this.obj.rotation.set(0, this.yaw, 0);
  }
  settle() {
    const d = this.dest; this.flying = false; this.onGround = this.isLand(d.kind); this.swimming = d.kind === 'water'; this.wetAt = this.age; if (this.swimming) this.ripple(this.size * .9, .8, true); this.trunkMode = d.kind === 'trunk'; this.wait = rand(.15, .7);
    if (d.dir) { const s = pick([-1, 1]); this.faceTo = Math.atan2(d.dir.x, d.dir.z) + s * PI / 2; if (Math.cos(this.faceTo) < 0 && rand() < .92) this.faceTo += PI; this.faceTo += rand(-.8, .8); } // 多半面向窗戶
    else this.faceTo = d.kind === 'ground' || d.kind === 'path' || this.swimming ? this.yaw : pick([-1, 1]) * rand(.35, 1.55); // 露出側面比較好看
    if (this.trunkMode) { this.h = d.h; this.ang = d.a; }
    const f = this.flight.done; this.flight.done = null; f?.(this);
  }
  play(name) { if (this.mom && ACTIONS[name]?.voiced) name = 'look'; /* 雛鳥沒有自己的錄音 */ if (this.props.stone) this.props.stone.visible = false; if (ACTIONS[name]?.voiced && hushed(this.sys?.period, this.id)) name = 'look'; const A = ACTIONS[name]; if (!A) return; this.action = { A, name, t: 0, d: rand(...A.d), voiced: A.voiced }; A.start?.(this); if (A.voiced) this.sys?.voice?.call(this); }
  /** 腳邊或嘴前的漣漪／水花（在水裡才有） */
  ripple(s = .3, o = .4, drops = false, ahead = 0) { const w = this.place.water, fx = this.sys?.splash; if (!fx || !w) return; const p = a2.copy(this.pos); p.x += Math.sin(this.yaw) * ahead; p.z += Math.cos(this.yaw) * ahead; if (!overWater(this.place, p.x, p.z)) return; drops ? fx.burst(p, w.y, s) : fx.ring(p, w.y, s, o); }
  /** 動作進行中慢慢往前挪；走出原本的地面就轉向 */
  creep(g, v, dt, spin = 0) {
    if (spin) this.faceTo = this.yaw + clamp(spin * dt * 9, -.2, .2); const s = v * dt, x = this.pos.x + Math.sin(this.yaw) * s, z = this.pos.z + Math.cos(this.yaw) * s, look = .25, fx = x + Math.sin(this.yaw) * look, fz = z + Math.cos(this.yaw) * look, kinds = this.rule.ground || [];
    const ok = this.swimming ? this.place.heightAt(fx, fz) < this.place.water.y - .12 : kinds.some(k => this.place.ok?.(k, fx, fz)); if (!ok) { this.faceTo = this.yaw + this.side * .12; return; }
    if (this.sys.birds.some(b => b !== this && !b.flying && Math.hypot(b.pos.x - fx, b.pos.z - fz) < this.size * .6)) { this.faceTo = this.yaw + this.side * .08; return; }
    this.pos.x = x; this.pos.z = z; if (!this.swimming) { this.pos.y += (this.floor() - this.pos.y) * (1 - Math.exp(-dt * 12)); this.ph = (this.ph || 0) + dt * v * 15; g.legL = Math.sin(this.ph) * .4; g.legR = -g.legL; } this.wake(dt);
  }
  /** 翻石鷸腳前那顆石頭：k 0.3–0.55 之間被掀翻 */
  pebble(k) { let m = this.props.stone; if (!m) { m = this.props.stone = makeProp('stone'); this.rig.pose.add(m); } m.visible = k < .97 && k > .02; const q = smooth(.32, .56, k); m.position.set(0, .06 + S1(q) * .12, .78 + q * .3); m.rotation.x = q * 2.6; m.scale.set(1.1, .7, 1); }
  leaves() { this.sys?.splash?.litter(a2.copy(this.pos).add(a1.set(-Math.sin(this.yaw) * this.size * .3, 0, -Math.cos(this.yaw) * this.size * .3))); }
  dust() { this.sys?.splash?.dust(this.pos, this.size); }
  /** 在樹樁水池裡潑起的小水珠；n 為 0 時只起漣漪，air 表示從身上甩出來 */
  spray(n, air) { const P = this.place.pool, fx = this.sys?.splash; if (!P || !fx) return; if (n) fx.spray(this.pos, P.y, this.size, n, air ? this.rig.hip * this.rig.scale : 0); if (!air) fx.ring(this.pos, P.y, .06 + this.size * .15, .32); }
  /** 沿地面走／跳到某點 */
  go(to, fast = 1, done = null) { this.walkTo = to; this.fast = fast; this.walkDone = done; this.action = null; }
  prop(kind, on) { let m = this.props[kind]; if (on && !m) { m = this.props[kind] = makeProp(kind); if (kind === 'catch') { m.position.set(0, .02, .12); m.rotation.y = PI / 2; m.scale.setScalar(4); this.rig.pose.add(m); } else if (kind !== 'mouse') { m.position.set(0, kind === 'fish' ? -.02 : -.05, this.rig.hr * .95 + this.L.bill.len * .8); m.scale.setScalar(1.1); this.rig.head.add(m); } else { m.position.set(0, -.12, .1); m.scale.setScalar(1.3); this.rig.pose.add(m); } } if (m) m.visible = on; }

  /** 閒暇時挑下一個動作 */
  think() {
    const r = this.rule; if (this.asleep) return this.play('sleep');
    if (this.riot > 0) { this.riot -= 1; this.next ||= pick(['sing', 'sing', 'flutter', 'tailwag']); }
    if (this.next) { const n = this.next; this.next = null; return this.play(n); }
    if (this.mom) return this.sys.forage(this);
    if (this.huddle) return this.sys.cuddle(this);
    let n = weighted(this.onGround && r.actsAt?.[this.place.zone?.(this.pos.x, this.pos.z)] || r.acts?.[this.sys.period] || r.act); const A = ACTIONS[n];
    if (n === 'hop' || n === 'walk') { if (this.onGround || r.amphib) { this.go(this.pickStep(n)); return; } n = 'sidestep'; }
    if (n === 'sidestep') { if (this.perch?.group && !this.onGround) this.sidestep(); else this.play('look'); return; }
    if (n === 'climb') return this.climb(); if (n === 'swim') return r.amphib ? this.go(this.place.water.point(this.pos)) : this.swim(); if (n === 'submerge') return this.submerge(); if (n === 'wade') return this.wade(); if (n === 'plunge') return this.plunge(); if (n === 'snatch') return this.snatch();
    if (n === 'dash') { const p = this.place.groundPoint(pick(r.ground), this.pos, 2.4); if (this.onGround && this.place.clear(this.pos, p)) { this.go(p, 4.2); this.next = 'dab'; } else this.play('look'); return; } if (n === 'sally' || n === 'mouse') return this.sally(n);
    if (A?.ground && !this.onGround || A?.perch && this.onGround || A?.water && !this.swimming) n = 'look'; this.play(n);
  }
  pickStep(n) { const sp = this.rule.space || .42, kind = pick(this.rule.ground || ['ground']); for (let i = 0; i < 8; i++) { const p = this.place.groundPoint(kind, this.pos, n === 'hop' ? 1.1 : 2.1); if (this.place.clear && i < 7 && !this.place.clear(this.pos, p)) continue; if (!this.sys.birds.some(b => b !== this && !b.mom && !b.flying && b.here.distanceTo(p) < sp)) return p; } return this.place.clear ? this.pos.clone() : this.place.groundPoint(kind, this.pos, 1); }
  sidestep() { const s = this.sys.perches.filter(p => p.group === this.perch.group && !p.bird && p.pos.distanceTo(this.pos) < .62 && !this.sys.squeezed(p, this.size)); if (!s.length) return this.play('look'); const d = pick(s); this.release(); d.bird = this; this.perch = d; this.dest = d; this.hop = { a: this.pos.clone(), b: d.pos.clone(), t: 0, d: .22, h: Math.min(.09, this.size * .3) }; }
  climb() { const F = this.place.trunk.face, a = this.ang + rand(-.5, .45); if (this.rule.headDown) { if (this.h < .35) this.dn = false; else if (this.h > .57 || this.dn === undefined) this.dn = true; } this.climbTo = { h: clamp(this.h + rand(.02, .075) * (this.dn ? -1 : 1), .3, .62), a: F === undefined ? a : clamp(a, F - .75, F + .75) }; }
  swim() { this.swimTo = this.place.water.point(this.pos); }
  /** 小鷿鷈：潛下去，過一會兒從別處冒出來 */
  submerge(o = {}) { this.action = null; this.swimTo = null; this.scripted = true; this.sub = { t: o.enter ? .6 : 0, up: rand(1.8, 3.6), exit: o.exit }; if (o.enter) this.obj.visible = false; }
  updateDive(dt, g) {
    const s = this.sub; s.t += dt; if (s.t < .6) { const k = s.t / .6; g.pitch = .25 * S1(Math.min(1, k * 1.6)) - 1.1 * smooth(.3, 1, k); this.sink = smooth(.35, 1, k) * this.size * .8; if (k > .5 && !s.a) { s.a = 1; this.ripple(this.size * 1.3, .7); } }
    else if (s.t < s.up) { this.obj.visible = false; if (s.exit) this.gone = true; if (s.at) { const k = clamp((s.t - .6) / (s.up - .6)); this.pos.lerpVectors(s.from, s.at, k); this.wake(dt * 2); } }
    else { if (!s.b) { s.b = 1; const p = s.at || this.place.water.point(s.a ? this.pos : null); this.pos.x = p.x; this.pos.z = p.z; this.obj.visible = true; this.yaw = this.faceTo = rand(-1.6, 1.6); this.ripple(this.size * 1.3, .7, true); } const k = clamp((s.t - s.up) / .45); this.sink = (1 - k) * this.size * .8; g.pitch += .3 * (1 - k); if (k >= 1) { this.sub = null; this.sink = 0; this.scripted = false; this.wait = rand(.4, 1.2); s.then?.(); } }
  }
  /** 褐河烏：跳進急流潛下去，在水底逆流走一段，再冒出來飛回石頭 */
  wade() { const home = this.perch; if (!home) return this.play('bob'); const p = this.place.fishAt(this.pos), q = this.place.fishAt(p); p.y = this.place.water.y - this.rig.hip * this.rig.scale * .4;
    this.fly({ pos: p, kind: 'water' }, () => { this.submerge(); Object.assign(this.sub, { from: this.pos.clone(), at: q, up: rand(2.6, 4.2), then: () => { this.fly(home.bird && home.bird !== this ? this.sys.freePerch(this.rule.home, this.pos) || home : home, () => { this.next = 'bob'; }); } }); }, { arc: .2, speed: 4 }); }
  /** 翠鳥：直直俯衝入水，叼魚回枝頭甩打 */
  plunge() {
    const home = this.perch; if (!home) return this.play('look'); const w = this.place.water, p = this.place.fishAt(this.pos), got = rand() < .65; p.y = w.y - .02;
    this.fly({ pos: p, kind: 'air' }, () => { this.ripple(.9, .8, true); this.fly(home.bird && home.bird !== this ? this.sys.freePerch(this.rule.home) || home : home, () => { this.next = got ? 'bash' : 'nod'; }, { speed: 5, fish: got }); }, { arc: .05, speed: 8.5, dash: true });
  }
  /** 紅嘴鷗：飛起來再俯衝到水面搶食 */
  snatch() { const p = this.place.water.point(), up = new V((this.pos.x + p.x) / 2, this.pos.y + rand(1.6, 2.6), (this.pos.z + p.z) / 2 - .5); p.y -= this.rig.hip * this.rig.scale * .4; this.fly({ pos: p, kind: 'water' }, () => { this.next = 'dab'; }, { path: [up], speed: 4.6 }); }
  /** 害羞的水邊鳥：拔腿跑進草叢消失 */
  hide(from, fast = 4.2) { const c = [...this.place.cover].filter(q => q.distanceTo(this.pos) < 9).sort((a, b) => (a.distanceTo(this.pos) - (from ? a.distanceTo(from) : 0)) - (b.distanceTo(this.pos) - (from ? b.distanceTo(from) : 0)))[0] || this.place.cover[0]; this.den = c; this.scripted = true; this.asleep = false; this.hop = this.climbTo = this.swimTo = null; this.go(c.clone(), fast, () => { this.gone = true; }); }
  /** 俯衝捕食再回原位（空中飛蟲或地面老鼠） */
  sally(kind) {
    const home = this.perch; if (!home) return this.play('look'); const g = this.place.groundPoint(this.place.landKinds[0]); const mid = kind === 'mouse' ? g : new V(this.pos.x + rand(-2.2, 2.2), this.pos.y + rand(-1.4, .5), this.pos.z + rand(.4, 2));
    const back = () => this.fly(home.bird && home.bird !== this ? this.sys.freePerch(this.rule.home) || home : home, () => this.next = kind === 'mouse' ? 'freeze' : this.rule.after || 'tailwag');
    if (kind === 'mouse') { this.fly({ pos: g, kind: 'ground' }, () => { this.prop('mouse', true); this.wait = 99; this.later(.9, back); this.later(9, () => this.prop('mouse', false)); }, { arc: -.3, speed: 4 }); } else this.fly({ pos: mid, kind: 'air' }, back, { arc: .2, speed: 6 });
  }
  later(t, f) { (this.timers ||= []).push({ t, f }); }

  /* ---------- 每幀 ---------- */
  update(dt) {
    this.age += dt; const g = restPose(this.L), p = this.p; let rate = 13; const R = this.rule;
    if (this.timers) for (const q of [...this.timers]) if ((q.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(q), 1); q.f(); }
    if ((this.onGround || this.dest?.kind === 'rock' || this.dest?.kind === 'bigrock') && this.L.groundPitch) g.pitch = this.L.groundPitch * PI / 180;
    if (this.flying) this.updateFlight(dt, g); else if (this.sub) { this.updateDive(dt, g); this.pos.y = this.floatY(); } else {
      if (!this.asleep) { if (R.wag) { const q = smooth(-.3, .5, Math.sin(this.age * 1.3 + this.seed)); g.tailUp += Math.sin(this.age * R.wag[1]) * R.wag[0] * q; g.pitch += Math.sin(this.age * R.wag[1]) * .05 * q; } if (R.spread) g.tailFan = 1 + R.spread * Math.max(0, Math.sin(this.age * 2.2 + this.seed)); if (R.cock) g.tailUp += R.cock + .12 * Math.sin(this.age * 2.3); if (R.flick) { const q = Math.max(0, Math.sin(this.age * 7)) * (Math.sin(this.age * .9 + this.seed) > -.1); g.tailUp += (.25 + .5 * q) * R.flick; g.tailFan = 1 + .5 * q; } }
      if (this.hop) { const h = this.hop, k = Math.min(1, (h.t += dt) / h.d); this.pos.lerpVectors(h.a, h.b, k); this.pos.y += S1(k) * h.h; g.wing = h.flap ? .95 * S1(k) : h.h > .15 ? .5 : 0; if (h.flap) { g.flap = Math.sin(this.age * 44) * .7; g.fast = 1; } g.squash = k > .85 ? .12 : -.05; g.pitch += .15 * S1(k); if (k >= 1) this.hop = null; }
      else if (this.walkTo) this.updateWalk(dt, g); else if (this.climbTo) this.updateClimb(dt, g); else if (this.swimTo) this.updateSwim(dt, g);
      else if (this.action) { const a = this.action; a.t += dt; const k = a.t / a.d; if (k >= 1 || (a.voiced && hushed(this.sys?.period, this.id))) { this.action = null; this.wait = this.asleep ? 0 : rand(...(this.rule.tempo || [.5, 2])); } else { this.look(g); a.A.f(g, k, this, a.t, dt); } }
      else { this.look(g); if ((this.wait -= dt) <= 0 && !this.scripted) this.think(); }
      if (this.swimming) { this.pos.y = this.floatY(); this.ride(g); } else if (this.onGround && !this.hop) this.dodge(dt);
      if (this.faceTo !== undefined && !this.trunkMode) { this.yaw += wrap(this.faceTo - this.yaw) * (1 - Math.exp(-dt * 9)); }
      g.squash += Math.sin(this.age * 3.1 + this.seed) * .006 + (this.huddle?.snug ? .05 : 0); // 呼吸；擠在一起時羽毛蓬一點
    }
    if (this.trunkMode && !this.flying) this.clingTrunk(g);
    if (g.fast) rate = 60; if (g.quick) rate = 24; const kk = 1 - Math.exp(-dt * rate), ks = 1 - Math.exp(-dt * 22);
    for (const n in p) p[n] += ((g[n] ?? 0) - p[n]) * (n === 'flap' || n === 'bill' ? 1 : n.startsWith('head') ? (g.still ? 1 - Math.exp(-dt * 5) : ks) : kk);
    applyPose(this.rig, p); if (!this.trunkMode) this.obj.rotation.set(0, this.yaw, 0);
    if (p.hang > .02) this.obj.position.y = (this.perch?.pos.y ?? this.pos.y) - p.hang * (this.perch?.r ?? .02) * 1.9; 
  }
  /** 浮在水上：順著浪面前後、左右傾斜 */
  ride(g) { const W = this.place.water.wave; if (!W) return; const x = this.pos.x, z = this.pos.z, s = Math.sin(this.yaw) * .16, c = Math.cos(this.yaw) * .16; g.pitch += Math.atan((W(x + s, z + c) - W(x - s, z - c)) / .32) * .9; g.roll += Math.atan((W(x + c, z - s) - W(x - c, z + s)) / .32) * .7; }
  /** 站在水邊：浪淹過腿就往岸上跑或拍翅跳起，讓浪從腳下過去 */
  dodge(dt) {
    const w = this.place.water; if (!w?.wave || this.scripted || (this.dodgeIn = (this.dodgeIn || 0) - dt) > 0) return; const crest = w.wave(this.pos.x, this.pos.z), dep = w.y + crest - this.pos.y; if (crest < .04 || dep < this.rig.hip * this.rig.scale * .75) return;
    this.dodgeIn = rand(4.5, 8); this.ripple(this.size * .8, .6, true); this.asleep = false; this.walkTo = null; const up = this.pos.clone(); up.z += rand(.7, 1.3); up.y = this.place.heightAt(up.x, up.z);
    if (this.rule.runner || (this.small && rand() < .6)) { if ((this.rule.ground || []).some(k => this.place.ok(k, up.x, up.z))) return this.go(up, 3); }
    this.action = null; this.hop = { a: this.pos.clone(), b: this.pos.clone(), t: 0, d: rand(.75, 1), h: dep + this.size * .35, flap: true }; }
  floatY() { return this.place.water.y - this.rig.hip * this.rig.scale * .52 - this.sink + (this.place.water.wave?.(this.pos.x, this.pos.z) || 0) * Math.min(1, (this.age - (this.wetAt ?? -9)) / .7) + Math.sin(this.age * 1.7 + this.seed) * .008; }
  look(g) { if (g.still) return; const back = Math.max(0, Math.abs(this.lookYaw) - 1.6); g.headYaw = this.lookYaw - Math.sign(this.lookYaw) * back; g.headPitch += this.lookPitch; g.headRoll = this.lookRoll; }
  updateFlight(dt, g) {
    const f = this.flight; f.t += dt; const k = Math.min(1, f.t / f.d), e = f.flare ? k + (k - k * k) * .25 * k : k; f.c.getPoint(Math.min(1, e), this.pos); f.c.getTangent(Math.min(.98, e), a2);
    const cm = this.info.lengthCm, hz = cm < 16 ? 13 : cm < 27 ? 9 : cm < 40 ? 6 : cm < 56 ? 4.2 : cm < 80 ? 3.2 : 2.5, bound = cm < 16 || !!this.rule.bound; const wave = bound ? Math.sin(f.t * 9 + this.seed) : 1, glide = bound ? wave < -.35 : cm > 28 && Math.sin(f.t * 1.9 + this.seed) < -.3;
    const land = f.flare ? smooth(.8, 1, k) : 0; if (bound) this.pos.y += Math.sin(f.t * 9 + this.seed) * Math.min(.07, this.size * .3) * (1 - land) * smooth(0, .15, k);
    this.yaw += wrap(Math.atan2(a2.x, a2.z) - this.yaw) * (1 - Math.exp(-dt * 11)); const climb = Math.asin(clamp(a2.y / (a2.length() || 1), -1, 1));
    g.wing = glide && bound && !land ? .3 : 1; g.fold = glide && bound ? .8 : 0; g.flap = glide && !land ? (bound ? .1 : .12) : Math.sin(f.t * hz * 2 * PI) * (.78 + land * .2) + .1;
    g.pitch = climb * .75 + .12 + land * .85; g.y = glide ? 0 : -Math.sin(f.t * hz * 2 * PI) * .035; g.legL = g.legR = (1 - land) * 1.35 - land * .35; g.tailFan = 1.25 + land * .9; g.headPitch = -climb * .2; if (this.L.neckR) g.neck = .62; g.lean += .3 * (1 - land); if (this.rule.gape && !land) g.bill = .55 + .35 * Math.sin(f.t * 5); if (this.rule.stiff && !land) { g.flap = Math.sin(f.t * 60) * .16 - .12; g.wing = 1; g.fold = 0; } if (f.flash) g.roll = Math.sin(f.t * 2.6) * 1.05 * (1 - smooth(.8, 1, k)) * smooth(0, .12, k); if (this.L.leg > .4) g.legL = g.legR = (1 - land) * 1.5 - land * .2;
    if (k >= 1) { if (!f.land) { this.gone = true; this.release(); } else this.settle(); }
  }
  updateWalk(dt, g) {
    const d = a1.copy(this.walkTo).sub(this.pos); d.y = 0; const D = d.length(), hop = this.rule.gait === 'hop'; this.faceTo = Math.atan2(d.x, d.z);
    if (D < .06) { this.walkTo = null; this.pos.y = this.floor(); this.wait = rand(...(this.rule.tempo || [.4, 1.4])); if (this.rule.runner && !this.scripted) { this.wait = rand(.15, .7); if (rand() < .6) this.next = 'dab'; } const f = this.walkDone; this.walkDone = null; f?.(this); return; }
    if (hop) { // 跳—停—跳
      if (this.pauseHop > 0) { this.pauseHop -= dt; this.look(g); return; } const step = Math.min(D, this.size * rand(.75, 1.05)); this.hop = { a: this.pos.clone(), b: this.pos.clone().addScaledVector(d.normalize(), step), t: 0, d: .2, h: Math.min(.075, this.size * .28) }; this.pauseHop = rand() < .3 ? rand(.3, 1) : .05; return; }
    const big = this.info.lengthCm > 40, base = this.rule.speed || (big ? .24 : this.id === 'myna' ? .62 : .36), v = (this.swimming ? .4 : base) * (this.swimming ? Math.min(2.2, this.fast) : this.fast); this.pos.addScaledVector(d.normalize(), Math.min(D, v * dt)); this.pos.y += (this.floor() - this.pos.y) * (1 - Math.exp(-dt * 12)); this.wake(dt); if (this.swimming) { g.headPitch += Math.sin(this.age * 5) * .06; g.lean += Math.sin(this.age * 5) * (this.rule.nod ? .22 : .05); return; } this.ph = (this.ph || 0) + dt * v * (big ? 11 : 24); const s = Math.sin(this.ph);
    g.legL = s * .55; g.legR = -s * .55; g.roll = s * .045; g.y += Math.abs(Math.cos(this.ph)) * .015; g.lean += Math.sin(this.ph * 2) * (big ? .1 : .2) + (big ? .15 : 0); g.headPitch -= Math.sin(this.ph * 2) * .12; if (this.rule.nod) g.lean += Math.sin(this.ph) * .2 * this.rule.nod; if (big) g.neck = .95; }
  /** 腳下高度；能游水的鳥在深處改為浮在水面 */
  floor() { const h = this.place.heightAt(this.pos.x, this.pos.z); if (!this.rule.amphib) return h; const f = this.floatY(); this.swimming = f > h; this.onGround = !this.swimming; return Math.max(f, h); }
  wake(dt) { if ((this.wk = (this.wk || 0) - dt) <= 0) { this.wk = .6; this.ripple(this.size * (this.swimming ? .8 : .4), .28); } }
  updateClimb(dt, g) { const c = this.climbTo; const s = dt * .055; this.h += clamp(c.h - this.h, -s, s); this.ang += (c.a - this.ang) * (1 - Math.exp(-dt * 2)); this.ph = (this.ph || 0) + dt * 15; g.y += Math.max(0, Math.sin(this.ph)) * .05; g.legL = Math.sin(this.ph) * .25; g.legR = -g.legL; if (Math.abs(c.h - this.h) < .004) { this.climbTo = null; this.wait = rand(.1, .5); } }
  /** 攀在樹幹上：身體貼近直立、尾羽抵住樹皮 */
  clingTrunk(g) { const { pos, n } = this.place.trunk.at(this.h, this.ang); this.pos.copy(pos).addScaledVector(n, this.enter ? this.cling * 1.2 * (1 - this.enter) - .3 * this.enter : this.cling); this.pos.y += this.cling * .15; if (this.dn) { this.yaw = Math.atan2(n.x, n.z); this.obj.rotation.set(0, this.yaw, 0); g.pitch = -1.38; g.legL += .9; g.legR += .9; g.headPitch -= .55; g.lean -= .2; return; } this.yaw = Math.atan2(-n.x, -n.z); this.obj.rotation.set(0, this.yaw, 0); g.pitch += .28; g.legL -= .95; g.legR -= .95; g.tailUp = -.32; g.lean += .1; }
  updateSwim(dt, g) { const d = a1.copy(this.swimTo).sub(this.pos); d.y = 0; const D = d.length(); if (D < .12) { this.swimTo = null; this.wait = rand(.5, 2.5); if (this.exitSwim) this.gone = true; return; } this.faceTo = this.yaw + clamp(wrap(Math.atan2(d.x, d.z) - this.yaw), -.16, .16); const v = Math.min(.42, D) * (this.exitSwim ? 1.3 : 1); this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; if (Math.abs(wrap(Math.atan2(d.x, d.z) - this.yaw)) < .5) { this.pos.addScaledVector(d.normalize(), v * dt * .35); } this.wake(dt); g.headPitch += Math.sin(this.age * 4) * .05; g.lean += Math.sin(this.age * 4) * .05; }
}
const S1 = k => Math.sin(k * PI);
