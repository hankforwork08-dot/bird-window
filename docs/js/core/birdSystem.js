/**
 * 鳥播放系統：依「場景規則＋時段」生成、分配停棲點、群體進退、互動與特殊事件。
 * 規則全部來自 rules 資料；換場景時換一份 rules 與 place 即可。
 */
import * as THREE from 'three';
import { Bird, overWater } from './bird.js';
import { Splash } from './splash.js';
import { ACTIONS } from './behaviors.js';
import { EVENTS } from './events.js';
import { BATH } from './bath.js';
import { HUDDLE } from './huddle.js';
import { BROOD } from './brood.js';
import { rand, randInt, pick, weighted } from './util.js';
const V = THREE.Vector3, VISIT = /predator|fisher|soar/; // 過境的猛禽不算進同時種類數

export class BirdSystem {
  constructor(engine, place, rules) {
    Object.assign(this, { engine, place, rules, birds: [], perches: place.perches, tick: rules.tick, pause: 0, queue: [], on: () => {}, hawk: null });
    this.splash = new Splash(); place.group.add(this.splash.group); this.active = true;
    engine.time.onChange(p => this.active && this.changePeriod(p));
  }
  /** 換場景時收場／再開場：從完全沒有鳥開始，照正常的生成間隔一批一批來 */
  stop() { this.active = false; this.queue.length = 0; for (const b of this.birds) { b.release(); this.engine.scene.remove(b.obj); } this.birds = []; this.hawk = this.osprey = this.wave = this.mobbed = null; if (this.foggy) this.clearFog(); }
  resume() { this.active = true; this.pause = 0; this.tick = this.rules.tick; this.guard = this.quiet = 0; this.waveIn = this.bathIn = undefined; }
  get period() { return this.engine.time.period; }
  count(id) { return this.birds.filter(b => b.id === id && !b.leaving && !b.mom).length; }
  species() { return new Set(this.birds.filter(b => !b.leaving && !VISIT.test(b.rule.special)).map(b => b.id)); }

  /* ---------- 停棲點 ---------- */
  match(p, h) { return h === 'branch' ? p.kind === 'branch' && p.group !== 'front' : p.kind === h || p.group === h || (h === 'camtop' && p.group === 'snag'); }
  freePerch(homes, near, dist = 2.4, size = 0, rule = {}) {
    const bigs = rule.avoid || rule.shy ? this.birds.filter(b => b.rule.big && !b.leaving) : [], calm = p => !bigs.some(b => b.here.distanceTo(p) < 2.2);
    for (const h of [pick(homes), ...homes]) {
      if (this.place.landKinds.includes(h)) { const k = h === 'path' ? 'ground' : h, sp = rule.space || .3; let q; for (let i = 0; i < 9; i++) { q = near && rand() < .8 ? this.place.groundPoint(k, near, 1.5) : this.place.groundPoint(h); if (near && q.y > this.place.heightAt(q.x, q.z) + .1) q = this.place.groundPoint(h); /* 同伴停在高處、底下沒有這種地面時，改到別處落地，不停在半空 */ if (calm(q) && !this.birds.some(b => !b.leaving && !b.mom && b.here.distanceTo(q) < sp)) break; } return { pos: q, kind: h }; }
      if (h === 'water') { let q; for (let i = 0; i < 9; i++) { q = this.place.water.point(near && rand() < .9 ? near : null); if (calm(q) && !this.birds.some(b => !b.leaving && b.here.distanceTo(q) < .6)) break; } return { pos: q, kind: h }; }
      let c = this.perches.filter(p => !p.bird && this.match(p, h) && calm(p.pos) && !this.squeezed(p, size)); if (size > .3) c = c.filter(p => !this.perches.some(q => q !== p && q.bird && q.pos.distanceTo(p.pos) < size * .55));
      if (near) { const n = c.filter(p => p.pos.distanceTo(near) < dist); if (n.length) c = n; } if (c.length) return pick(c);
    } return null;
  }
  gate(pos) { const s = this.entry || (pos.x + rand(-2, 2) > 0 ? 1 : -1); return pos.z > -4 ? new V(s * rand(6, 8), rand(2.5, 4), rand(-5, -3)) : new V(s * rand(12, 17), rand(3, 6.5), pos.z + rand(-7, 1)); }

  /* ---------- 生成 ---------- */
  /** 一次來一群；followers 依 gap 一隻接一隻到 */
  spawn(id, o = {}) {
    const r = this.rules.birds[id]; if (r.special === 'predator') { this.predator(); return null; } if (r.special === 'fisher') { this.fisher(id, r); return null; } if (r.special === 'aerial') return this.aerial(id, r); if (r.special === 'soar') return this.soar(id, r);
    const n = Math.min(randInt(...(o.n || r.group)), r.limit - this.count(id)); if (n <= 0) return null;
    const flock = { id, birds: [], left: rand(...r.stay), night: this.period === '夜晚' && this.rules.sleepers.includes(id) }; if (flock.night) flock.left = rand(35, 55);
    let t = 0, first = null; for (let i = 0; i < n; i++) { if (i === 0) first = this.arrive(id, r, flock, null, o.near); else { t += r.gap ? rand(...r.gap) : rand(.05, .35); this.queue.push({ t, f: () => { if (!flock.gone) this.arrive(id, r, flock, flock.birds[0]); } }); } }
    return first;
  }
  arrive(id, r, flock, lead, near) {
    if (flock.gone || (lead && this.count(id) >= r.limit)) return null; const b = new Bird(id, r, this.place, r.pairs && (flock.birds.length % 2 ? 'female' : 'male')); b.sys = this; b.flock = flock; flock.birds.push(b); this.birds.push(b); this.engine.scene.add(b.obj);
    const W = this.place.water, settled = q => this.settled(q, lead);
    if (r.enter === 'swim') { b.swimming = true; b.dest = { kind: 'water' }; b.pos.copy(W.gate()); b.pos.x += flock.birds.length * .5; b.yaw = 1.4; b.swim(); b.later(3, () => settled(b)); return b; }
    if (r.enter === 'dive') { b.swimming = true; b.dest = { kind: 'water' }; b.pos.copy(W.point()); b.submerge({ enter: true }); b.later(4.5, () => settled(b)); return b; }
    if (r.enter === 'cover') { const q = this.freePerch(r.home, null, 0, b.size, r).pos, c = this.place.cover.reduce((m, p) => p.distanceTo(q) < m.distanceTo(q) ? p : m); let g = this.place.groundPoint(pick(r.home), c, 1.3); if (g.distanceTo(c) > 2.2 || g.distanceTo(c) < .3) g = q; if (lead) g = this.place.groundPoint(pick(r.ground || r.home), lead.pos, r.near || 1.5); b.dest = { kind: r.home[0] }; b.onGround = true; b.pos.copy(c); b.yaw = Math.atan2(g.x - c.x, g.z - c.z); b.go(g, 1.8, settled); if (!lead) this.hatch(b); return b; }
    if (r.airShare && flock.birds.length % 2 === 0 && rand() < r.airShare * 2) return this.aloft(b, flock.birds.length);
    let d; if (r.home[0] === 'trunk') { const f = this.place.trunk.face, h = r.headDown ? rand(.5, .6) : rand(.3, .38), a = f === undefined ? rand(-.35, .7) : f + rand(-.5, .5), q = this.place.trunk.at(h, a); d = { kind: 'trunk', pos: q.pos.clone().addScaledVector(q.n, b.cling), h, a }; }
    else { const H = r.homes?.[this.period] || r.home; d = this.freePerch(flock.night ? r.sleepHome || (H.some(h => !this.place.landKinds.includes(h)) ? H.filter(h => !this.place.landKinds.includes(h)) : H) : H, lead?.here || near, r.near || 2.6, b.size, r) || { pos: this.place.groundPoint(), kind: 'ground' }; }
    if (d.kind === 'water') { d.pos = d.pos.clone(); d.pos.y = W.y - b.rig.hip * b.rig.scale * .4; }
    b.pos.copy(r.file ? flock.from ||= this.gate(d.pos) : lead && !r.gap ? this.gate(d.pos).lerp(lead.flying ? lead.pos : this.gate(d.pos), lead.flying ? .85 : 0) : this.gate(d.pos)); b.yaw = b.pos.x > 0 ? -1.6 : 1.6; b.p.wing = 1;
    b.fly(d, settled); return b;
  }
  /** 就位之後：夜裡睡覺、被點名的先叫一聲 */
  settled(q, lead) {
    if (q.leaving) return; const r = q.rule; if (q.flock.night) q.later(rand(1.5, 5), () => { if (!q.flying && !q.leaving) { q.asleep = true; q.walkTo = q.swimTo = null; q.action = null; q.play('sleep'); } });
    else if (q.called || (r.callFirst && !lead)) { q.called = false; q.next = this.voiceOf(r); q.wait = Math.min(q.wait, .6); } this.crowdCheck(q);
  }
  voiceOf(r) { return Object.keys(r.act).find(a => ACTIONS[a]?.voiced); }
  /** 雨燕：整群繞著溪谷飛，輪流貼近水面掠過，從不停棲 */
  aerial(id, r) {
    if (this.count(id)) return null; const flock = { id, birds: [], left: rand(...r.stay) }, n = randInt(...r.group), side = pick([-1, 1]);
    for (let i = 0; i < n; i++) { const b = new Bird(id, r, this.place); b.sys = this; b.flock = flock; flock.birds.push(b); this.birds.push(b); this.engine.scene.add(b.obj); this.aloft(b, i, side); }
    return flock.birds[0];
  }
  /** 讓一隻鳥一直在天上繞 */
  aloft(b, i = 0, side = b.flock.side ||= pick([-1, 1])) { b.flying = true; b.air = { t: -i * .1, a: rand(-.9, .9) * (b.rule.air ? 3 : 1), r: rand(.75, 1.15), h: rand(-.45, .5), s: rand(6), side }; b.pos.set(side * 16, 6, -20); b.p.wing = 1; b.flight = { to: b.pos }; b.update = dt => this.flyAerial(b, dt); return b; }
  flyAerial(b, dt) {
    const S = b.rule.air || { c: [-.3, 2.75, -11.5], r: [3.7, .45, 4.6], w: 1.25, beat: 62, dip: 1 };
    const A = b.air, W = this.place.airFloor ?? this.place.water?.y ?? this.place.G + .3; A.t += dt; b.age += dt; const t = A.t, w = t * S.w * A.side + A.a, q = new V(S.c[0] + Math.cos(w) * S.r[0] * A.r, S.c[1] + A.h * (S.r[1] / .45) + Math.sin(t * .9 + A.s) * S.r[1], S.c[2] + Math.sin(w) * S.r[2] * A.r + Math.sin(t * .37) * 1.2);
    const dip = S.dip === 0 ? 0 : Math.max(0, Math.sin(t * (S.dip < 1 ? .4 : .62) + A.s) - .72) / .28; q.y += (W + .16 - q.y) * dip * dip * (3 - 2 * dip); if (dip > .96 && !A.d) { A.d = 1; if (overWater(this.place, q.x, q.z)) this.splash.ring(q, W, .18, .6); } if (dip < .1) A.d = 0;
    const inn = Math.min(1, Math.max(0, t / 3.2)); q.lerp(new V(A.side * 17, 6.5, -22), (1 - inn) ** 2); if (b.leaving) { A.o = (A.o || 0) + dt / 3.4; q.lerp(new V(-A.side * 17, 8, -24), Math.min(1, A.o) ** 2); if (A.o >= 1) b.gone = true; }
    const v = q.clone().sub(b.pos), L = v.length() || 1, yaw = Math.atan2(v.x, v.z), d = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); b.yaw += d * Math.min(1, dt * 12); b.pos.copy(q);
    const g = b.p, beat = Math.sin(t * 1.7 + A.s * 3) > -.25; g.wing = 1; g.flap = beat ? Math.sin(t * S.beat + A.s) * .42 + (S.dip < 1 ? .1 : 0) : S.dip < 1 ? .2 : .1; g.bill = b.rule.gape ? .75 : b.env ? b.env() : 0; g.pitch = Math.asin(Math.max(-1, Math.min(1, v.y / L))) * .8; g.roll += (Math.max(-1, Math.min(1, -d * 5)) - g.roll) * Math.min(1, dt * 4); g.legL = g.legR = 1.35; g.tailFan = 1.1;
    if ((b === b.flock.birds.find(q => q.air) && (A.c = (A.c ?? 2.5) - dt) <= 0)) { A.c = rand(4, 7); this.voice?.call(b); } b.apply();
  }
  /* ---------- 離開 ---------- */
  leave(b, delay = 0, panic = false) { if (b.leaving || b.mom) return; /* 雛鳥跟著親鳥走 */ b.leaving = true; const x = b.rule.exit, go = () => { if (b.gone || b.air) return; if (b.rule.special === 'fisher') return; b.asleep = b.scripted = false; b.walkDone = null; if (b.sub && x !== 'dive') { b.sub = null; b.sink = 0; b.obj.visible = true; } if (x === 'dive') return b.sub ? void (b.sub.exit = true, b.scripted = true) : b.submerge({ exit: true }); if (x === 'cover') return b.hide(b.scare, panic || b.scare ? 4.2 : 2); if (b.swimming && !panic && x === 'swim') { b.exitSwim = true; b.action = null; b.swimTo = this.place.water.gate(); return; } if (b.swimming) b.ripple(b.size, .8, true); b.swimming = false; b.hop = b.climbTo = b.swimTo = null; if (x === 'low') { const s = b.pos.x > 0 ? 1 : -1; return b.fly({ pos: new V(s * 13, this.place.G + .9, b.pos.z - 5), kind: 'gone' }, null, { speed: 9, arc: .12 }); } b.fly({ pos: b.rule.file && !panic ? (b.flock.out ||= this.gate(b.pos)) : this.gate(b.pos), kind: 'gone' }, null, { speed: panic ? 8 : 5.6 }); }; delay ? b.later(delay, go) : go(); }
  leaveFlock(f, panic) { f.gone = true; f.birds.forEach((b, i) => this.leave(b, b.rule.file && !panic ? .01 + i * .8 : rand(.01, .45), panic)); }
  /** 全部驚飛 */
  scatter(reason, pause = this.rules.scatterPause) { this.queue.length = 0; this.wave = null; for (const b of this.birds) { if (b.flock) b.flock.gone = true; if (!VISIT.test(b.rule.special)) this.leave(b, rand(.01, .5), true); } this.pause = pause; this.on(reason); }
  changePeriod(p) {
    const w = this.rules.weights[p], N = p === '夜晚', roost = f => this.rules.roost?.includes(f.id);
    for (const f of new Set(this.birds.map(b => b.flock))) if (f && !f.gone && roost(f)) { if (N) { f.roost = true; f.left = Math.max(f.left, 70); f.birds.forEach(b => b.later(rand(1, 6), () => { if (f.roost && !b.flying && !b.leaving) { b.walkTo = b.action = null; b.asleep = true; b.play('sleep'); } })); } else if (f.roost) { f.roost = false; f.birds.forEach(b => b.later(rand(1, 5), () => { b.asleep = false; b.action = null; })); } }
    for (const f of new Set(this.birds.map(b => b.flock))) if (f && !(N && roost(f)) && (!w[f.id] || (this.rules.sleepers.includes(f.id) && (p === '夜晚') !== f.night))) f.left = Math.min(f.left, rand(1, 5)); }

  /* ---------- 規則與互動 ---------- */
  /** 麻雀：同枝超過 10 隻、或地面超過 7 隻 → 一起飛走 */
  crowdCheck(b) {
    const r = b.rule; if (r.special !== 'crowd' || this.guard) return; const on = this.birds.filter(q => q.id === b.id && !q.leaving && !q.flying), br = on.filter(q => b.perch && q.perch?.group === b.perch.group), gr = on.filter(q => q.onGround);
    if (b.perch && br.length > r.branchMax) br.forEach(q => this.leave(q, rand(.01, .3), true)); else if (gr.length > r.groundMax) gr.forEach(q => this.leave(q, rand(.01, .3), true));
  }
  /** 整群起飛，沿同一條弧線翻轉一圈再落下 */
  wheel(f, keep = true) {
    const S = f.birds.filter(b => !b.flying && !b.leaving && !b.asleep && !b.scripted); if (!S.length) return; const s = pick([-1, 1]), h = rand(1.5, 2.3), lead = this.freePerch(f.birds[0].rule.home).pos, loop = [[s * 3.4, h, -10], [s * 1.2, h + .7, -15], [-s * 4, h + .2, -13.5], [-s * 3, h * .7, -9.5]];
    this.voice?.call(S[0]); S.forEach(b => { const o = [rand(-.75, .75), rand(-.35, .35), rand(-.75, .75)], to = this.freePerch(b.rule.home, lead, 2, b.size, b.rule); if (!to) return; const go = () => { if (!b.leaving && !b.flying) b.fly(to, null, { path: loop.map(p => new V(p[0] + o[0], p[1] + o[1], p[2] + o[2])), speed: 6.4, flash: true }); }; keep ? b.later(rand(.01, .3), go) : b.later(rand(.01, .8), go); });
  }
  /** 魚鷹：進場盤旋 → 定點懸停 → 收翅俯衝、腳先入水 → 帶魚離開。灘地的水鳥驚飛一圈後落回 */
  fisher(id = 'osprey', r = this.rules.birds.osprey) {
    if (this.osprey) return this.osprey.b; const b = new Bird(id, r, this.place), W = this.place.water.y, P = new V(rand(-1.6, 1.4), W, -11.7); if (this.place.heightAt(P.x, P.z) > W - .1) P.set(-2.4, W, -11.7); b.sys = this; this.birds.push(b); this.engine.scene.add(b.obj); b.flying = true; b.flight = { to: b.pos }; b.p.wing = 1; b.pos.set(-30, 12, -46);
    this.osprey = { b, t: 0, P, H: P.clone().add(new V(0, 3.6, 0)), lucky: rand() < .85, call: 2 }; b.update = dt => this.flyFisher(b, dt); return b;
  }
  flyFisher(b, dt) {
    const h = this.osprey; h.t += dt; const t = h.t, q = new V(), circ = s => new V(Math.cos(s * .7 + 2.4) * 4.6, 3.3 + Math.sin(s * .6) * .3, -14 + Math.sin(s * .7 + 2.4) * 3.6), T1 = 4.5, T2 = 12, T3 = 14, T4 = 18, T5 = 18.75, T6 = 20.2, g = b.p, ez = k => k * k * (3 - 2 * k);
    let flap = Math.sin(t * 1.1) > .2 ? Math.sin(t * 15) * .45 + .1 : .16, pitch = .08, legs = 1.4, wing = 1, fold = 0;
    if (t < T1) q.set(-30, 12, -46).lerp(circ(0), 1 - (1 - t / T1) ** 1.6); else if (t < T2) q.copy(circ(t - T1)); else if (t < T3) q.copy(circ(T2 - T1)).lerp(h.H, ez((t - T2) / (T3 - T2))); else if (t < T4) { q.copy(h.H); q.y += Math.sin(t * 3) * .07; q.x += Math.sin(t * 1.3) * .06; flap = Math.sin(t * 24) * .6 + .15; pitch = .75; legs = .5; } // 懸停
    else if (t < T5) { const k = (t - T4) / (T5 - T4); q.copy(h.H).lerp(h.P, k * k); wing = .55; fold = 1; flap = .7; pitch = k < .6 ? -1.0 : .5; legs = -.7; g.fast = 1; }
    else if (t < T6) { if (!h.hit) { h.hit = true; this.splash.burst(h.P, h.P.y, 2.4); this.splash.burst(h.P, h.P.y, 1.7); b.prop('catch', h.lucky); } q.copy(h.P); q.y += -.12 + ez((t - T5) / (T6 - T5)) * .5; flap = Math.sin(t * 19) * .8 + .3; pitch = .5; legs = .1; }
    else { const k = (t - T6) / 7; q.copy(h.P).add(new V(0, .38, 0)).lerp(new V(24, 10, -34), k * k * .45 + k * .55); q.y += Math.sin(Math.min(1, k) * 3.14) * 1.2; flap = Math.sin(t * 15) * .55 + .12; legs = .35; }
    b.hovering = t > T2 && t < T5; if (t > 5.5 && !h.scared) { h.scared = true; for (const f of new Set(this.birds.map(o => o.flock))) if (f && !f.gone && this.rules.roost?.includes(f.id)) this.wheel(f, false); }
    const v = q.clone().sub(b.pos), hov = t > T3 && t < T5 + .2; if (!hov && Math.hypot(v.x, v.z) > 1e-4) { const yaw = Math.atan2(v.x, v.z), d = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); b.yaw += d * Math.min(1, dt * 5); g.roll += (Math.max(-.6, Math.min(.6, -d * 3)) - g.roll) * dt * 3; } else { g.roll *= 1 - dt * 4; b.yaw += Math.atan2(Math.sin(.5 - b.yaw), Math.cos(.5 - b.yaw)) * dt * 2; } b.pos.copy(q);
    const e = Math.min(1, dt * 9); g.wing += (wing - g.wing) * e; g.fold += (fold - g.fold) * e; g.pitch += (pitch - g.pitch) * e; g.legL += (legs - g.legL) * e; g.legR = g.legL; g.flap = flap; g.tailFan = hov ? 2 : 1.4; g.lean = .7; g.headPitch = t > T2 && t < T4 ? .7 : .2; g.bill = b.env ? b.env() : 0; if (t > 3 && t < T4 && (h.call -= dt) <= 0) { h.call = 6; this.voice?.call(b); }
    b.age += dt; b.apply(); if (t > T6 + 7) { b.gone = true; this.osprey = null; }
  }
  /** 濃霧：不定時湧入，期間雉類的出現權重提高 */
  updateFog(dt) { const F = this.rules.fog; if (!F) return; this.fogT = (this.fogT ?? rand(18, 40)) - dt; if (this.fogT > 0) return; this.foggy ? this.clearFog() : this.rollFog(); }
  rollFog() { if (this.foggy) { this.fogT = Math.max(this.fogT, 25); return; } this.foggy = true; this.fogT = rand(...this.rules.fog.last); this.place.fogTo = 1; this.on('fog'); }
  clearFog() { this.foggy = false; this.fogT = rand(...this.rules.fog.every); this.place.fogTo = 0; }
  /** 目前時段的權重（濃霧時加權；只在特定月份出現的鳥，其他月份不列入） */
  get weights() { const w = this.rules.weights[this.period], m = new Date().getMonth() + 1, o = {}; for (const id in w) if (!this.rules.birds[id].months || this.rules.birds[id].months.includes(m)) o[id] = w[id] * (this.foggy && this.rules.fog.boost[id] || 1); return o; }
  /** 讓一隻小鳥換地方（被驅趕） */
  shoo(b) { if (b.leaving || b.flying) return; const d = this.guard || rand() < .5 ? this.freePerch(['branch', 'fruit', 'low', ...b.rule.home.filter(h => h !== 'trunk')]) : null; if (d && d.pos.distanceTo(b.pos) > 1.5) b.fly(d); else if (!this.guard) this.leave(b, 0, true); }
  interact() {
    const still = this.birds.filter(b => !b.flying && !b.leaving && !b.scripted);
    for (const b of still) if (b.rule.duet && b.action?.name === 'sing' && b.action.t < .6) for (const q of still) if (q !== b && q.id === b.id && !q.mom && !q.asleep && q.action?.name !== 'sing' && rand() < .5) q.next = 'sing';
    for (const f of new Set(still.map(b => b.flock))) { const r = f && f.birds[0]?.rule; if (r?.wheel && !f.gone && !f.roost && (f.wheelIn = (f.wheelIn ?? rand(...r.wheel)) - .5) <= 0) { f.wheelIn = rand(...r.wheel); this.wheel(f); } }
    for (const f of new Set(still.map(b => b.flock))) { const r = f?.birds[0]?.rule; if (r?.file && !f.gone && !f.night && (f.fileIn = (f.fileIn ?? rand(...r.file)) - .5) <= 0) { f.fileIn = rand(...r.file); this.fileMove(f); } }
    const bigs = still.filter(b => b.rule.big);
    for (const b of still) {
      const s = b.rule.special;
      if (bigs.length && (b.rule.shy || b.rule.avoid) && b.age > 5) { const o = bigs.find(q => q.pos.distanceTo(b.pos) < 1.5); if (o) { if (b.rule.shy) { b.scare = o.pos; if (!this.guard) this.leave(b); else b.go(b.pickStep('walk'), 2.5); } else if (b.sub) { /* 已經在水下 */ } else if (b.swimming) b.submerge(); else { const d = this.freePerch(b.rule.home, null, 0, b.size, b.rule); if (d && b.perch) b.fly(d); } continue; } }
      if (s === 'crowd' && b.onGround && !this.guard) { const o = still.find(q => q.id !== b.id && q.onGround && q.pos.distanceTo(b.pos) < .95); if (o) { still.filter(q => q.id === b.id && q.onGround && q.pos.distanceTo(b.pos) < 2).forEach(q => this.shoo(q)); return; } }
      if (s === 'bully' && rand() < .12) { const o = still.find(q => q.small && q.onGround && q.pos.distanceTo(b.pos) < 3.2); if (o) { b.go(o.pos.clone().lerp(b.pos, .15), 2.6); b.next = 'sing'; return; } const m = still.find(q => q !== b && q.id === b.id && q.pos.distanceTo(b.pos) < 2.4 && !q.walkTo); if (m && !b.walkTo && !b.action) { b.faceTo = Math.atan2(m.pos.x - b.pos.x, m.pos.z - b.pos.z); m.faceTo = b.faceTo + Math.PI; b.play('sing'); m.next = 'sing'; } }
      if (s === 'mob' && b.perch && rand() < .1) { const o = still.find(q => q.small && !q.asleep && q.pos.distanceTo(b.pos) < 5.5); if (o) { const home = b.perch; b.fly({ pos: o.pos.clone().add(new V(0, .35, .2)), kind: 'air' }, () => { this.shoo(o); b.fly(home.bird ? this.freePerch(b.rule.home) || home : home, q => q.next = 'sing'); }, { speed: 7, arc: .3 }); return; } }
      if (s === 'social' && b.perch && !b.asleep && rand() < .16) { const o = still.filter(q => q !== b && q.id === b.id && !q.asleep && q.pos.distanceTo(b.pos) < 2.2).slice(0, 2); if (o.length) { for (const [q, m] of [[b, o[0]], ...o.map(q => [q, b])]) { q.faceTo = Math.atan2(m.pos.x - q.pos.x, m.pos.z - q.pos.z); q.hop = null; q.play('flutter'); q.next = 'sing'; } return; } }
      if (s === 'turf' && !b.asleep && rand() < .14 && this.chase(b, still)) return;
      if (s === 'mobbed' && !this.mobbed && !this.guard && !b.asleep && b.perch && b.age > 7 && rand() < .12) { const gang = still.filter(q => q.small && q.perch && !q.asleep && q.id !== b.id).slice(0, 7); if (gang.length > 1) return this.startMob(b, gang); }
      if (s === 'hole' && b.trunkMode && b.flock.left < 7 && !b.leaving) this.intoHole(b);
    }
  }
  /** 小啄木：爬到洞口、鑽進去 */
  intoHole(b) { const H = this.place.trunk.hole; b.scripted = true; b.action = null; b.climbTo = { h: H.h - .035, a: H.a }; const step = () => { if (b.climbTo) return b.later(.2, step); let k = 0; const inn = () => { k += .05; b.enter = Math.min(1, k); b.h = H.h - .035 + k * .02; b.obj.scale.setScalar(b.rig.scale * (1 - Math.max(0, k - .45) * 1.1)); if (k >= 1) { b.gone = true; } else b.later(.04, inn); }; b.later(.5, inn); }; b.later(.2, step); }

  /* ---------- 獵食者事件 ---------- */
  predator() {
    if (this.hawk) return this.hawk.b; const b = new Bird('goshawk', { tempo: [1, 2], act: { look: 1 } }, this.place); b.sys = this; this.birds.push(b); this.engine.scene.add(b.obj);
    this.hawk = { b, t: 0 }; b.pos.set(-34, 15, -52); b.flying = true; b.update = dt => this.flyHawk(b, dt); b.p.wing = 1; this.pause = 999; return b;
  }
  flyHawk(b, dt) {
    const h = this.hawk; h.t += dt; const t = h.t, C = new V(-.5, 7.6, -19), R = 5.2, w = .95, q = new V();
    const circ = s => new V(C.x + Math.cos(s * w + 2.6) * R, C.y + Math.sin(s * .7) * .5, C.z + Math.sin(s * w + 2.6) * R * .75), T1 = 4, T2 = 23;
    if (t < T1) { const k = t / T1, e = circ(0); q.set(-34, 15, -52).lerp(e, k); q.y += Math.sin(k * 3.14) * 1.5; } else if (t < T2) q.copy(circ(t - T1)); else { const k = (t - T2) / 5; q.copy(circ(T2 - T1)).lerp(new V(30, 17, -48), k * k * .5 + k * .5); }
    if (t > 3.2 && !h.scared) { h.scared = true; this.scatter('hawk', 999); }
    const v = q.clone().sub(b.pos), yaw = Math.atan2(v.x, v.z); const turn = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); if (v.lengthSq() > 1e-8) b.yaw += turn * Math.min(1, dt * 6); b.pos.copy(q);
    const g = b.p, flap = Math.sin(t * .9) > .55 || t < T1 * .7 || t > T2, call = t > T1 && Math.sin(t * 1.4) > .3, shake = t > T1 && Math.sin(t * .55) > .4; b.fan = (b.fan || 1) + ((shake ? 2 : 1.5) - (b.fan || 1)) * dt * 3;
    g.wing = 1; g.flap = flap ? Math.sin(t * 23) * .5 + .12 : .14 + Math.sin(t * 2) * .03; g.pitch = .08; g.roll += ((t > T1 && t < T2 ? -.42 : 0) - g.roll) * dt * 2; g.legL = g.legR = 1.4; g.tailFan = b.fan + (shake ? Math.sin(t * 40) * .1 : 0); g.lean = .9; g.headPitch = .25; g.bill = b.env ? b.env() : call ? .5 + .5 * Math.sin(t * 16) : 0;
    if (t > T1 && t < T2 && (h.c = (h.c ?? .3) - dt) <= 0) { h.c = 5; this.voice?.call(b); } b.age += dt; b.apply(); if (t > T2 + 5) { b.gone = true; this.hawk = null; this.pause = rand(...this.rules.hawkPause); this.on('hawkgone'); }
  }

  /** 使用者點名一種鳥（檢視用）：必要時請最早來的一群讓位，不觸發驚飛 */
  summon(id) {
    const R = this.rules.birds[id]; if (R.special === 'predator') return this.predator(); if (R.special === 'fisher') { this.guard = 25; return this.fisher(id, R); } if (R.special === 'soar') { this.guard = 25; return this.soar(id, R); } if (this.rules.fog?.call.includes(id)) this.rollFog(); const have = this.birds.find(b => b.id === id && !b.leaving && !b.mom); if (have) { this.guard = 25; if (have.flock) have.flock.left = Math.max(have.flock.left, 25); if (have.air) this.voice?.call(have); else if (!have.asleep && !have.scripted) { have.next = this.voiceOf(have.rule); if (!have.flying) have.wait = Math.min(have.wait, .8); } return have; }
    if (this.hawk) return null; const S = this.species(); if (S.size >= this.rules.maxSpecies) { const old = this.birds.find(b => !b.leaving); this.birds.filter(b => b.id === old.id).forEach(b => { b.flock.gone = true; this.leave(b); }); }
    this.pause = 0; this.guard = 25; this.tick = Math.max(this.tick, 6); const b = this.spawn(id); if (b) b.called = true; return b;
  }
  update(dt) {
    this.splash.update(dt, Math.min(1, this.engine.time.cur.hemi)); 
    for (const q of [...this.queue]) if ((q.t -= dt) <= 0) { this.queue.splice(this.queue.indexOf(q), 1); q.f(); }
    this.updateFog(dt); this.updateWave(dt); this.updateBath(dt); this.updateHuddle(dt); this.updateBrood(dt); this.quiet = Math.max(0, (this.quiet || 0) - dt);
    this.guard = Math.max(0, (this.guard || 0) - dt); // 使用者點名後的一小段時間不觸發驚飛或老鷹
    if (this.pause > 0) this.pause -= dt; else if ((this.tick -= dt) <= 0) {
      this.tick = this.rules.tick;
      const w = this.weights; let id = weighted(w); if (this.count(id) >= this.rules.birds[id].limit) id = weighted(w); // 達上限重抽一次
      if (this.count(id) < this.rules.birds[id].limit) { const S = this.species(); if (this.guard && (this.rules.birds[id].special === 'predator' || (!S.has(id) && S.size >= this.rules.maxSpecies))) { /* 略過這次 */ } else if (!VISIT.test(this.rules.birds[id].special) && !S.has(id) && S.size >= this.rules.maxSpecies) this.scatter('crowd'); else this.spawn(id); }
    }
    for (const f of new Set(this.birds.map(b => b.flock))) if (f && !f.gone && (f.left -= dt) <= 0 && !f.birds.some(b => b.scripted)) this.leaveFlock(f);
    if ((this.think = (this.think || 0) - dt) <= 0) { this.think = .5; this.interact(); }
    for (const b of this.birds) {
      if (b.rule.restless && !b.air && !b.leaving && !b.flying && !b.asleep && (b.restIn = (b.restIn ?? rand(...b.rule.restless)) - dt) <= 0) { b.restIn = rand(...b.rule.restless); const d = this.freePerch(b.rule.home, null, 0, b.size, b.rule), s = pick([-1, 1]); if (d) { if (d.kind === 'water') { d.pos.y -= b.rig.hip * b.rig.scale * .4; } b.fly(d, null, { path: [new V(s * rand(2, 4), rand(.8, 2.4), -10), new V(-s * rand(1, 4), rand(1, 2.8), -15)], speed: 5 }); } }
      if (!b.leaving && !b.flying && !b.asleep && !b.scripted && !b.trunkMode && (!b.swimming || b.rule.haul) && b.rule.move && b.action?.name !== 'stab' && (b.moveIn -= b.huddle ? dt * .35 : dt) <= 0 && !b.hop) { b.moveIn = rand(...b.rule.move); const alt = b.rule.alt && b.onGround && rand() < .55; const d = alt ? this.freePerch([b.rule.alt]) : this.freePerch(b.rule.homes?.[this.period] || b.rule.home, b.rule.special === 'social' || b.rule.ground ? null : b.pos, 2.8, b.size, b.rule); if (d) { if (d.kind === 'water') { d.pos = d.pos.clone(); d.pos.y -= b.rig.hip * b.rig.scale * .4; } b.swimTo = null; b.fly(d, q => this.crowdCheck(q)); } }
      b.update(dt);
    }
    if (this.birds.some(b => b.gone)) this.birds = this.birds.filter(b => { if (b.gone) { b.release(); this.engine.scene.remove(b.obj); if (b.flock) b.flock.birds = b.flock.birds.filter(q => q !== b); } return !b.gone; });
  }
  /** 目前畫面裡看得見的鳥，依離畫面中心近遠排序 */
  inView(cam) { const v = new V(), out = []; for (const b of this.birds) { b.center(v); const d = v.distanceTo(cam.position); v.project(cam); if (v.z > 1 || Math.abs(v.x) > .96 || Math.abs(v.y) > .96) continue; const size = b.size / (2 * d * Math.tan(cam.fov * Math.PI / 360)); out.push({ b, size, off: Math.hypot(v.x, v.y) }); } return out.sort((a, b) => a.off - b.off); }
}
Object.assign(BirdSystem.prototype, EVENTS, BATH, HUDDLE, BROOD);
